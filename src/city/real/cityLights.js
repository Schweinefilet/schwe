import * as THREE from 'three'
import { plasterUniforms } from '../plaster.js'
import { realUniforms, sharedDetail } from './materials.js'
import { LIGHTS } from './cityLight.js'

// Tokyo from the air after dark is points of light strung along its streets (docs/tokyo/reference.md, 49 and
// 52). These are drawn as points and follow the map: lamps and traffic along the avenues' centre lines (the
// context file's `streets`), lamps in the back streets wherever the ground map has open ground between walls,
// and the lights of the far districts wherever the context map has buildings. Their spacing, colour and the
// number of cars are illustrative. Everything is placed once; the cars move in the vertex shader. Hong Kong's are the same,
// on its relief (waterfront.js).

const hash = (a, b = 0) => {
  const v = Math.sin(a * 12.9898 + b * 78.233) * 43758.5453
  return v - Math.floor(v)
}
// Half the carriageway, and the lanes each way, by class: motorway, trunk and primary, secondary, tertiary.
const HALF = [8.6, 11.5, 9, 5.4]
const LANES = [2, 3, 2, 1]
const SPEED = [17, 11, 9, 7]
const SLOT = 25

// Points whose light is true to distance: a lamp's glare is `size` metres across; under a pixel and a half
// its brightness falls instead of its size.
const glare = /* glsl */ `
  uniform float uScale;
  uniform float uPx;
  varying vec3 vLight;
  void shine(vec4 mv, vec3 light, float size) {
    float px = size * uScale / max(-mv.z, 1.0);
    float drawn = clamp(px, 1.6 * uPx, 5.0 * uPx);
    gl_PointSize = drawn;
    vLight = light * min(1.0, (px * px) / (drawn * drawn));
  }
`
const pointFrag = /* glsl */ `
  uniform sampler2D tBuild;
  uniform float uAfter;
  varying vec3 vLight;
  void main() {
    if (uAfter > 0.5 && texelFetch(tBuild, ivec2(gl_FragCoord.xy), 0).a < 64000.0) discard;
    float r = length(gl_PointCoord - 0.5) * 2.0;
    float core = 1.0 - smoothstep(0.1, 1.0, r);
    vec3 light = vLight * core * core;
    // The target's alpha is the share of a pixel's light that contact shade may take (materials.js): none of a lamp's.
    gl_FragColor = vec4(light, min(1.0, 8.0 * max(light.r, max(light.g, light.b))));
  }
`
// Where a car is. Each instance is a slot of road, not a car: cars pass from slot to slot, and everything
// about one (whether it is there, its colour, its place in the gap) hangs on its own number, so a car keeps
// its identity all along the road and no path has to be looked up.
const drive = /* glsl */ `
  attribute vec3 from;
  attribute vec3 to;
  attribute vec4 slot; // its number, metres from the road's start to \`from\`, speed, lane's own number
  attribute float side; // metres left of the centre line
  uniform float uTime;
  uniform float uLit;
  float carHash(vec2 p) {
    vec3 q = fract(vec3(p.xyx) * vec3(0.1031, 0.1030, 0.0973));
    q += dot(q, q.yzx + 33.33);
    return fract((q.x + q.y) * q.z);
  }
  // Returns the car's number; 'on' is 0 for an empty slot.
  float locate(out vec3 at, out vec2 dir, out float on) {
    float advance = uTime * slot.z / ${SLOT}.0;
    float id = slot.x - floor(advance);
    float s = (slot.x + fract(advance) + 0.6 * (carHash(vec2(id, slot.w + 3.0)) - 0.5)) * ${SLOT}.0 - slot.y;
    vec3 d = to - from;
    float len = length(d.xz);
    dir = d.xz / len;
    on = step(0.0, s) * step(s, len) * step(carHash(vec2(id, slot.w)), clamp(0.3 + 0.75 * uLit, 0.2, 0.78));
    at = from + d * (s / len) + vec3(dir.y, 0.0, -dir.x) * side;
    return id;
  }
`

function roadsOf(streets, expressway) {
  const roads = streets
    .filter((r) => r[0] > 0)
    .map(([c, ...v]) => ({ c, line: Array.from({ length: v.length / 3 }, (_, i) => [v[i * 3], v[i * 3 + 1] / 10 + 0.25, v[i * 3 + 2]]) }))
  // The viaduct as it is built (sumida.js), so its cars stay on the deck.
  if (expressway) roads.push({ c: 0, line: expressway.map(([x, z]) => [x, 18.15, z]) })
  return roads
}

function scatter(image, w, h) {
  const canvas = document.createElement('canvas')
  canvas.width = w
  canvas.height = h
  const ctx = canvas.getContext('2d', { willReadFrequently: true })
  ctx.drawImage(image, 0, 0, w, h)
  return ctx.getImageData(0, 0, w, h).data
}

// What another city changes (Hong Kong: waterfront.js). `height`: its land, on which the lamps stand; `area`: [x0, z0, x1, z1], the
// part of the model whose back streets the lens can see; `extra`: lamps of its own; `far`: whether districts beyond the model
// show; `drives`: whether traffic runs on the stretch from a to b.
const HERE = { height: null, area: null, extra: [], far: true, drives: (a, b) => Math.max(a[0], b[0]) > -1280 }
export function cityLights({ streets = [], box }, expressway, ground, context, city, lite, own = {}) {
  const { height, area, extra, far, drives } = { ...HERE, ...own }
  const roads = roadsOf(streets, expressway)
  const above = [] // each lamp's height over the ground it lights
  const at = []
  const light = []
  const size = []
  const lamp = (x, y, z, c, gain, s) => {
    at.push(x, y, z)
    light.push(c[0] * gain, c[1] * gain, c[2] * gain)
    size.push(s)
    above.push(x, height ? y - height(x, z) : y, z)
  }
  for (const { x, y, z, rgb } of extra) lamp(x, y, z, rgb, 1, 2.2)
  const SODIUM = [1, 0.56, 0.2]
  const WARM = [1, 0.74, 0.43]
  const LED = [0.8, 0.93, 1]
  // The avenues' lamps, one colour to a road: the older ones are still sodium.
  roads.forEach(({ c, line }, k) => {
    const colour = c === 0 ? WARM : hash(k, 3) < 0.34 ? SODIUM : hash(k, 3) < 0.66 ? WARM : LED
    let left = 14
    for (let i = 1; i < line.length; i++) {
      const [a, b] = [line[i - 1], line[i]]
      const l = Math.hypot(b[0] - a[0], b[2] - a[2])
      const [dx, dz] = [(b[0] - a[0]) / l, (b[2] - a[2]) / l]
      for (; left < l; left += c === 3 ? 27 : 31)
        for (const sign of [-1, 1]) {
          const d = sign * (HALF[c] + 0.8)
          lamp(a[0] + dx * left - dz * d, a[1] + ((b[1] - a[1]) * left) / l + (c === 3 ? 6 : 9), a[2] + dz * left + dx * d, colour, (c === 3 ? 9 : 16) * (0.75 + 0.5 * hash(left, k)), 2.2)
        }
      left -= l
    }
  })
  // The back streets: open ground hemmed in by walls (the ground map's occlusion), off the avenues.
  {
    const w = ground.image.width
    const h = ground.image.height
    const px = scatter(ground.image, w, h)
    const n = lite ? 24000 : 46000
    for (let i = 0; i < n; i++) {
      const u = Math.floor((area ? (area[0] + hash(i, 1) * (area[2] - area[0])) / (2 * city.halfLength) + 0.5 : hash(i, 1)) * w)
      const v = Math.floor((area ? (area[1] + hash(i, 2) * (area[3] - area[1])) / (2 * city.halfWidth) + 0.5 : hash(i, 2)) * h)
      const p = (v * w + u) * 4
      if (px[p] < 62 || px[p] > 196 || px[p + 1] > 8 || px[p + 2] > 60) continue
      const r = hash(i, 5)
      // One light in fourteen is a shop's or a sign's.
      const sign = r < 0.07
      const c = sign ? [[1, 0.12, 0.07], [0.16, 0.85, 0.5], [0.22, 0.45, 1], [1, 0.3, 0.55], [1, 0.8, 0.3]][Math.floor(hash(i, 6) * 5)] : r < 0.4 ? WARM : r < 0.55 ? SODIUM : LED
      const x = ((u + 0.5) / w - 0.5) * 2 * city.halfLength, z = ((v + 0.5) / h - 0.5) * 2 * city.halfWidth
      // Half of them are lit landings and rooms upstairs, which clear the neighbours' roofs.
      const up = sign ? 5 + 8 * hash(i, 8) : hash(i, 9) < 0.45 ? 4.8 : 8.6 + 9 * hash(i, 8) ** 2
      lamp(x, height ? up + height(x, z) : up, z, c, (sign ? 12 : 10) * (0.4 + 1.2 * hash(i, 7) ** 2), 2.1)
    }
  }
  // The far districts: thinner with distance, in the half of the country the lens looks over.
  if (far) {
    const w = 640
    const h = Math.round((w * (box.z1 - box.z0)) / (box.x1 - box.x0))
    const px = scatter(context.image, w, h)
    const n = lite ? 50000 : 120000
    for (let i = 0; i < n; i++) {
      const range = 1500 * (9 ** hash(i, 11))
      const a = ((30 + 78 * hash(i, 12)) * Math.PI) / 180
      const x = -900 + range * Math.sin(a) * 1.05
      const z = 350 - range * Math.cos(a) * 1.05
      if (Math.abs(x) < city.halfLength && Math.abs(z) < city.halfWidth) continue
      const u = Math.floor(((x - box.x0) / (box.x1 - box.x0)) * w)
      const v = Math.floor(((z - box.z0) / (box.z1 - box.z0)) * h)
      if (u < 0 || v < 0 || u >= w || v >= h) continue
      const p = (v * w + u) * 4
      if (px[p + 3] < 6 || px[p + 1] < 50) continue
      const r = hash(i, 13)
      const bright = hash(i, 14) ** 5
      // Over the roofs, whose heights the map holds: a light lower down would be behind the next block.
      const top = 400 * (px[p + 3] / 255) ** 2
      lamp(x, Math.max(8, top) * (0.8 + 0.35 * hash(i, 15)) + 1.5, z, r < 0.34 ? WARM : r < 0.56 ? SODIUM : r < 0.95 ? LED : [1, 0.2, 0.1], (6 + 60 * bright) * Math.min(1.4, 0.4 + range / 6000), 2.8)
    }
  }
  const uniforms = { uNight: plasterUniforms.uNight, uTime: plasterUniforms.uTime, uLit: plasterUniforms.uLit, uScale: { value: 1000 }, uPx: { value: 1 } }
  const additive = { transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneMinusSrcAlphaFactor }
  const lampGeometry = new THREE.BufferGeometry()
  lampGeometry.setAttribute('position', new THREE.Float32BufferAttribute(at, 3))
  lampGeometry.setAttribute('light', new THREE.Float32BufferAttribute(light, 3))
  lampGeometry.setAttribute('size', new THREE.Float32BufferAttribute(size, 1))
  const lampVertex = /* glsl */ `
    attribute vec3 light;
    attribute float size;
    uniform float uNight;
    ${glare}
    void main() {
      vec4 mv = modelViewMatrix * vec4(position, 1.0);
      gl_Position = projectionMatrix * mv;
      shine(mv, light * uNight, size);
    }`
  // The traffic.
  const from = []
  const to = []
  const slot = []
  const side = []
  roads.forEach(({ c, line }, k) => {
    for (const way of [0, 1]) {
      const path = way ? [...line].reverse() : line
      for (let lane = 0; lane < LANES[c]; lane++) {
        let start = 0
        for (let i = 1; i < path.length; i++) {
          const [a, b] = [path[i - 1], path[i]]
          const l = Math.hypot(b[0] - a[0], b[2] - a[2])
          // (In Tokyo, nothing west of the lens.)
          if (drives(a, b)) {
            for (let j = Math.floor((start - 0.35 * SLOT) / SLOT); j * SLOT < start + l + 0.35 * SLOT; j++) {
              from.push(...a)
              to.push(...b)
              slot.push(j, start, SPEED[c] * (0.86 + 0.14 * lane), k * 8 + way * 4 + lane)
              side.push(1.9 + lane * 3.3)
            }
          }
          start += l
        }
      }
    }
  })
  const share = (geometry, Attribute) => {
    geometry.setAttribute('from', new Attribute(new Float32Array(from), 3))
    geometry.setAttribute('to', new Attribute(new Float32Array(to), 3))
    geometry.setAttribute('slot', new Attribute(new Float32Array(slot), 4))
    geometry.setAttribute('side', new Attribute(new Float32Array(side), 1))
    return geometry
  }
  // Bodies: a box and its cabin in one shape. Their lamps are the points below.
  const body = new THREE.InstancedBufferGeometry()
  {
    const lower = new THREE.BoxGeometry(4.6, 0.95, 1.8).translate(0, 0.72, 0)
    const upper = new THREE.BoxGeometry(2.6, 0.62, 1.6).translate(-0.25, 1.48, 0)
    const join = (name, n) => new THREE.BufferAttribute(new Float32Array([...lower.attributes[name].array, ...upper.attributes[name].array]), n)
    body.setAttribute('position', join('position', 3))
    body.setAttribute('normal', join('normal', 3))
    body.setIndex([...lower.index.array, ...[...upper.index.array].map((i) => i + lower.attributes.position.count)])
    lower.dispose()
    upper.dispose()
  }
  share(body, THREE.InstancedBufferAttribute)
  body.instanceCount = side.length
  const paint = new THREE.MeshStandardMaterial({ roughness: 0.4 })
  paint.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, uniforms)
    shader.vertexShader =
      drive +
      'varying vec3 vPaint;\n' +
      shader.vertexShader
        .replace('#include <beginnormal_vertex>', `
          vec3 carAt; vec2 carDir; float carOn;
          float carId = locate(carAt, carDir, carOn);
          vec3 objectNormal = vec3(normal.x * carDir.x - normal.z * carDir.y, normal.y, normal.x * carDir.y + normal.z * carDir.x);`)
        .replace('#include <begin_vertex>', `
          float kind = carHash(vec2(carId, slot.w + 11.0));
          bool van = kind > 0.84;
          vec3 q = position * (van ? vec3(1.5, 1.75, 1.2) : vec3(1.0));
          vec3 transformed = (carAt + vec3(q.x * carDir.x - q.z * carDir.y, q.y, q.x * carDir.y + q.z * carDir.x)) * carOn;
          vPaint = kind < 0.4 || van ? vec3(0.78) : kind < 0.58 ? vec3(0.03, 0.032, 0.04) : kind < 0.72 ? vec3(0.4, 0.42, 0.44) : kind < 0.78 ? vec3(0.04, 0.07, 0.2) : vec3(0.2, 0.06, 0.05);
          vPaint = mix(vPaint, vec3(0.03, 0.04, 0.05), step(1.18, position.y) * step(abs(normal.y), 0.5));`)
    shader.fragmentShader = 'varying vec3 vPaint;\n' + shader.fragmentShader.replace('#include <color_fragment>', 'diffuseColor.rgb = vPaint;')
  }
  paint.userData.sun = { value: 1 }
  paint.userData.placed = true
  sharedDetail(paint, city, lite)
  const cars = new THREE.Mesh(body, paint)
  cars.receiveShadow = true
  // One point per car, white or red according to which end the lens sees.
  const beamGeometry = share(new THREE.BufferGeometry(), THREE.BufferAttribute)
  const beamVertex = /* glsl */ `
    uniform float uNight;
    ${drive}
    ${glare}
    void main() {
      vec3 p; vec2 dir; float on;
      float id = locate(p, dir, on);
      vec4 world = modelMatrix * vec4(p, 1.0);
      float away = smoothstep(-0.2, 0.2, dot(normalize(world.xz - cameraPosition.xz), dir));
      p.y += 0.9;
      p.xz += dir * mix(2.6, -2.6, away);
      vec4 mv = modelViewMatrix * vec4(p, 1.0);
      gl_Position = on > 0.5 ? projectionMatrix * mv : vec4(0.0, 0.0, 2.0, 1.0);
      shine(mv, mix(vec3(15.0, 14.0, 12.0), vec3(12.0, 0.45, 0.15), away) * uNight * (0.6 + 0.8 * carHash(vec2(id, 5.0))), 2.5);
    }`
  // The points read their own attributes; three still wants a vertex count.
  beamGeometry.setDrawRange(0, side.length)

  // The renderer draws the buildings, copies them for the river's reflections, then draws the ground over
  // what is left (pipeline.js). So the lamps are drawn twice: with the buildings, where the copy picks them
  // up, and again after the ground, except over the buildings, which have theirs. Without reflections (phones)
  // the second drawing is the only one.
  const group = new THREE.Group()
  const glow = new THREE.Group()
  const points = [lampGeometry, beamGeometry].flatMap((geometry, i) =>
    [false, true].map((after) => {
      const own = { ...uniforms, tBuild: realUniforms.tBuild, uAfter: { value: after ? 1 : 0 } }
      const o = new THREE.Points(geometry, new THREE.ShaderMaterial({ uniforms: own, vertexShader: i ? beamVertex : lampVertex, fragmentShader: pointFrag, ...additive }))
      o.renderOrder = 2
      ;(after ? glow : group).add(o)
      return { o, after, own }
    }),
  )
  group.add(cars)
  for (const g of [group, glow]) {
    g.position.set(...city.offset)
    for (const o of g.children) o.frustumCulled = false
  }
  return {
    lamps: { at: above, light }, // for the light they throw (lampPools)
    paint,
    group, // with the buildings
    glow, // with the ground
    // scale: pixels a metre covers at a metre's distance; px: the device's pixel ratio.
    update(scale, px, night, reflections) {
      uniforms.uScale.value = scale
      uniforms.uPx.value = px
      for (const { o, after, own } of points) {
        o.visible = night > 0.004 && (after || reflections)
        if (after) own.uAfter.value = reflections ? 1 : 0
      }
    },
    dispose() {
      for (const o of [...group.children, ...glow.children]) {
        o.geometry.dispose()
        o.material.dispose()
      }
    },
  }
}

// The light those lamps throw, as one map in colour over the near city. Red, green and blue: lamps that stand in a street,
// on what is near the ground. Alpha: the lamps on the expressway's deck, 18 m up, which are all one amber. Each is a
// downward source over a level floor. Square roots are stored, so eight bits reach the faint end of a pool.
export const POOL_FULL = 3
export function lampPools({ at, light }, group, lite, settings = LIGHTS.tokyo.lamps) {
  const { x: x0, z: z0, span, size, liteSize } = settings
  const n = lite ? liteSize : size
  const cell = span / n
  const sum = new Float32Array(n * n * 4)
  const reach = 30
  const splat = (x, z, h, rgb, a) => {
    const u = (x - x0) / cell
    const v = (z - z0) / cell
    const r = reach / cell
    if (u < r + 1 || v < r + 1 || u > n - r - 1 || v > n - r - 1) return
    const hh = h * h
    for (let j = Math.ceil(v - r); j < v + r; j++)
      for (let i = Math.ceil(u - r); i < u + r; i++) {
        const d2 = ((i + 0.5 - u) ** 2 + (j + 0.5 - v) ** 2) * cell * cell
        const k = (1 + d2 / hh) ** -1.5 - (1 + (reach * reach) / hh) ** -1.5
        if (k <= 0) continue
        const p = (j * n + i) * 4
        sum[p] += rgb[0] * k
        sum[p + 1] += rgb[1] * k
        sum[p + 2] += rgb[2] * k
        sum[p + 3] += a * k
      }
  }
  for (let i = 0; i < at.length; i += 3) {
    const y = at[i + 1]
    // A lit landing upstairs shows a point, and lights little of the street.
    const k = (y < 6.5 ? 1 : y < 14 ? 0.7 : 0.25) / 16
    if (y > 20) splat(at[i], at[i + 2], 7, [0, 0, 0], 0.5)
    else splat(at[i], at[i + 2], Math.max(5, Math.min(y, 9)), [light[i] * k, light[i + 1] * k, light[i + 2] * k], 0)
  }
  // The lamps that are pieces of the model: the river walls', the bridges'.
  for (const mesh of group.children) {
    const lamps = mesh.geometry.attributes.lamp
    if (!lamps) continue
    const poses = mesh.instanceMatrix.array
    for (let i = 0; i < mesh.count; i++) {
      const [r, g, b] = [lamps.getX(i), lamps.getY(i), lamps.getZ(i)]
      const y = poses[i * 16 + 13]
      if (r < 1.2 || g < 0.8 || y < 5 || y > 26 || b > 0.9) continue
      if (y > 20) splat(poses[i * 16 + 12], poses[i * 16 + 14], 6, [0, 0, 0], 0.55)
      else splat(poses[i * 16 + 12], poses[i * 16 + 14], 5, [r * 0.34, g * 0.34, b * 0.34], 0)
    }
  }
  const data = new Uint8Array(n * n * 4)
  for (let i = 0; i < data.length; i++) data[i] = Math.min(255, Math.round(255 * Math.sqrt(sum[i] / POOL_FULL)))
  const map = new THREE.DataTexture(data, n, n, THREE.RGBAFormat)
  map.magFilter = THREE.LinearFilter
  map.minFilter = THREE.LinearMipmapLinearFilter
  map.generateMipmaps = true
  map.needsUpdate = true
  return map
}
