import * as THREE from 'three'
import { plasterUniforms } from '../plaster.js'
import { FLEET, wakes } from './fleet.js'
import { bridgePoint } from './harbourBridge.js'

// Sydney's lamps as light. The lamps stand where they are drawn: the ones painted on the ground (sydneyGround in
// ../sydney.js, whose cells and hashes are repeated here), and the ones that are pieces of the seawall, the podium and the
// bridge. From one list come the pools they throw (lampPools in cityLights.js) and their columns on the harbour.

const fract = (v) => v - Math.floor(v)
const step = (a, b, v) => {
  const t = Math.min(1, Math.max(0, (v - a) / (b - a)))
  return t * t * (3 - 2 * t)
}
// hash21 of plaster.js.
export function hash21(x, y) {
  let a = fract(x * 0.1031), b = fract(y * 0.103), c = fract(x * 0.0973)
  const d = a * (b + 33.33) + b * (c + 33.33) + c * (a + 33.33)
  a += d; b += d; c += d
  return fract((a + b) * c)
}
// quayStreet of ../sydney.js: sodium in some streets, warm white in others.
const street = (x, z) => {
  const k = hash21(Math.floor(x / 135), Math.floor(z / 135))
  return [1, 0.56 + 0.26 * k, 0.23 + 0.35 * k]
}

// `read(x, z, channel, metres)`: the ground map (r openness, g water, b roads), averaged over a square, 0 to 1.
// `street`: the colour of the lamps there; `quay`: that of the ones on the harbour's edge.
export function paintedLamps(read, { x: x0, z: z0, span }, { colour = street, quay = [1, 0.6, 0.29] } = {}) {
  const lamps = []
  const each = (size, visit) => {
    for (let i = Math.floor(x0 / size); i * size < x0 + span; i++) for (let j = Math.floor(z0 / size); j * size < z0 + span; j++) visit(i, j)
  }
  each(24, (i, j) => {
    const x = (i + 0.35 + 0.3 * hash21(i, j)) * 24
    const z = (j + 0.35 + 0.3 * hash21(i + 7.1, j + 7.1)) * 24
    const open = read(x, z, 0)
    const on = step(0.25, 0.4, open) * (1 - step(0.9, 0.98, open)) * (1 - step(0.62, 0.78, read(x, z, 0, 8))) * (1 - read(x, z, 1))
    if (on > 0.1) lamps.push({ x, z, up: 7, rgb: colour(x, z).map((v) => v * 15 * on) })
  })
  // Along the mapped roads, one in each 30 m square.
  each(30, (i, j) => {
    const x = (i + 0.35 + 0.3 * hash21(i + 3.7, j + 3.7)) * 30
    const z = (j + 0.35 + 0.3 * hash21(i + 9.2, j + 9.2)) * 30
    const on = step(0.2, 0.6, read(x, z, 2)) * (1 - read(x, z, 1))
    if (on > 0.1) lamps.push({ x, z, up: 8, rgb: colour(x, z).map((v) => v * 16 * on) })
  })
  // On the harbour's edge, where broad water lies within a few metres.
  each(20, (i, j) => {
    if (hash21(i, j) < 0.25) return
    const x = (i + 0.5) * 20
    const z = (j + 0.5) * 20
    if (read(x, z, 1) > 0.5) return
    let near = 0
    for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) near = Math.max(near, read(x + 6 * a, z + 6 * b, 1) * read(x + 40 * a, z + 40 * b, 1))
    const on = step(0.3, 0.8, near) * step(0.34, 0.72, hash21(Math.floor(x / 18), Math.floor(z / 18)))
    if (on > 0.1) lamps.push({ x, z, up: 5, quay: true, rgb: quay.map((v) => v * 11 * on) })
  })
  return lamps
}

// Reads the ground map: `read(x, z, channel, metres)`, as above.
export function groundReader(image, half) {
  const canvas = document.createElement('canvas')
  const w = (canvas.width = image.width), h = (canvas.height = image.height)
  const ctx = canvas.getContext('2d', { willReadFrequently: true })
  ctx.drawImage(image, 0, 0)
  const px = ctx.getImageData(0, 0, w, h).data
  return (x, z, channel, metres = 0) => {
    const u = ((x + half[0]) / (2 * half[0])) * w
    const v = ((z + half[1]) / (2 * half[1])) * h
    const r = Math.round((metres / (4 * half[0])) * w)
    let sum = 0, n = 0
    for (let j = -r; j <= r; j++) for (let i = -r; i <= r; i++) {
      const a = Math.floor(u) + i, b = Math.floor(v) + j
      if (a < 0 || b < 0 || a >= w || b >= h) continue
      sum += px[(b * w + a) * 4 + channel]
      n++
    }
    return n ? sum / n / 255 : 0
  }
}

// What the maps of pools and columns are made from. `shore`: the lamps with water before them toward the lens.
export const lampList = (lamps, read, height, [ex, ez]) => ({
  at: lamps.flatMap(({ x, up, z }) => [x, up, z]),
  light: lamps.flatMap(({ rgb }) => rgb),
  shore: lamps.filter(({ x, z, quay }) => {
    if (!quay) return false
    const dx = ex - x, dz = ez - z
    const l = Math.hypot(dx, dz)
    return [14, 30, 60].some((d) => read(x + (dx / l) * d, z + (dz / l) * d, 1) > 0.5)
  }).map((l) => ({ ...l, y: l.y ?? l.up + height(l.x, l.z) })),
})

export function harbourLamps(image, group, height, settings) {
  const read = groundReader(image, settings.half)
  const lamps = paintedLamps(read, settings.map)
  for (const mesh of group.children) {
    const lamp = mesh.geometry.attributes.lamp
    if (!lamp || mesh.material.userData.moves) continue
    const poses = mesh.instanceMatrix.array
    for (let i = 0; i < mesh.count; i++) {
      const rgb = [lamp.getX(i), lamp.getY(i), lamp.getZ(i)]
      const [x, y, z] = poses.slice(i * 16 + 12, i * 16 + 15)
      // Bulbs: the seawall's, the parapet's and the deck's. Not the markers along the arch, nor windows.
      if (rgb[0] < 1.5 || rgb[1] < 1 || y > 64) continue
      const deck = y > 40
      lamps.push({ x, z, up: deck ? y : Math.min(y - height(x, z), 6), y, quay: true, rgb: rgb.map((v) => v * (deck ? 1 : 1.5)) })
    }
  }
  // The pylons' projectors spill on the ground and the water at their feet.
  for (const s of [-282, 282]) for (const x of [-20, 20]) for (const [a, b] of [[-14, 0], [14, 0], [0, -20], [0, 20]]) {
    const [px_, , pz] = bridgePoint(s + b, x + a, 0)
    lamps.push({ x: px_, z: pz, up: 9, rgb: [15, 8.6, 3.8] })
  }
  return lampList(lamps, read, height, settings.lens)
}

// Each shore lamp's glitter on the harbour, drawn as one strip from under the lamp toward the lens. A facet mirrors the lamp
// when it leans half way between the sight line's slope and the lamp's; how many lean so is Cox and Munk's distribution of
// slopes (1954). Seen this low the strip is long and narrow. Worked out per lamp and not by searching the bank from every
// pixel of water, it stays joined to its lamp and costs a fraction of the search.
export const MASTS = { star: [9.5, 6, -6], freshwater: [18, 17, -17], ferry: [10.5, 5], taxi: [2.9, -2], yacht: [16.1, 0.8], cat: [6.5, 4, -10], lighter: [12, -13], launch: [4, -1], junk: [6, 0] }

export function lampColumns({ shore }, groundMap, city, fleet = FLEET, course = wakes) {
  const boats = fleet.flatMap(({ kind }, i) => MASTS[kind].slice(1).map((ahead) => ({ i, y: MASTS[kind][0], ahead })))
  const n = shore.length + boats.length
  const at = new Float32Array(n * 3)
  const light = new Float32Array(n * 3)
  shore.forEach((l, i) => {
    at.set([l.x, l.y, l.z], i * 3)
    light.set(l.rgb, i * 3)
  })
  boats.forEach((b, k) => light.set([5, 4.1, 3], (shore.length + k) * 3))
  const geometry = new THREE.InstancedBufferGeometry()
  const rows = 9
  const strip = [], index = []
  for (let k = 0; k < rows; k++) {
    strip.push(-1, k / (rows - 1), 0, 1, k / (rows - 1), 0)
    if (k) index.push(k * 2 - 2, k * 2 - 1, k * 2, k * 2 - 1, k * 2 + 1, k * 2)
  }
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(strip, 3))
  geometry.setIndex(index)
  const where = new THREE.InstancedBufferAttribute(at, 3).setUsage(THREE.DynamicDrawUsage)
  geometry.setAttribute('at', where)
  geometry.setAttribute('light', new THREE.InstancedBufferAttribute(light, 3))
  geometry.instanceCount = n
  const uniforms = {
    uGround: { value: groundMap },
    uHalf: { value: new THREE.Vector2(city.halfLength, city.halfWidth) },
    uOrigin: { value: new THREE.Vector3(...city.offset) },
    uNight: plasterUniforms.uNight,
    uTime: plasterUniforms.uTime,
    uSlope: { value: 0.1 }, // the spread of the facets' slopes
  }
  const material = new THREE.ShaderMaterial({
    uniforms,
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    blending: THREE.CustomBlending,
    blendSrc: THREE.OneFactor,
    blendDst: THREE.OneFactor,
    blendSrcAlpha: THREE.ZeroFactor,
    blendDstAlpha: THREE.OneFactor,
    vertexShader: /* glsl */ `
      attribute vec3 at;
      attribute vec3 light;
      uniform vec3 uOrigin;
      uniform float uSlope;
      varying vec3 vLight;
      varying vec4 vPath; // metres from the lens, from the lamp, off the line, the lamp's height
      varying vec2 vAt;
      void main() {
        vec3 eye = cameraPosition - uOrigin;
        vec2 to = at.xz - eye.xz;
        float D = length(to);
        vec2 fwd = to / D;
        float most = 4.4 * uSlope;
        // (It falls off as the square of the distance: past REACH there is nothing left to see, only pixels to fill.)
        float x0 = min(max(D - REACH, eye.y / (most + 0.02)), D - 2.0);
        float x1 = max(x0 + 1.0, D - at.y / (eye.y / D + most));
        // Rows closer together toward the lamp, where the brightness changes fastest.
        float x = mix(x1, x0, position.y * position.y);
        float r = D - x;
        float wide = 0.7 + 2.0 * uSlope * r * eye.y / x;
        float side = position.x * 1.7 * wide;
        vAt = eye.xz + fwd * x + vec2(-fwd.y, fwd.x) * side;
        vPath = vec4(x, r, side, at.y);
        vLight = light;
        gl_Position = projectionMatrix * viewMatrix * vec4(vAt.x + uOrigin.x, 0.25, vAt.y + uOrigin.z, 1.0);
      }`,
    fragmentShader: /* glsl */ `
      uniform sampler2D uGround;
      uniform vec2 uHalf;
      uniform vec3 uOrigin;
      uniform float uNight, uTime, uSlope;
      varying vec3 vLight;
      varying vec4 vPath;
      varying vec2 vAt;
      float hash21(vec2 p) { vec3 q = fract(vec3(p.xyx) * vec3(0.1031, 0.1030, 0.0973)); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
      float vnoise(vec2 p) {
        vec2 i = floor(p), f = fract(p);
        f = f * f * (3.0 - 2.0 * f);
        return mix(mix(hash21(i), hash21(i + vec2(1.0, 0.0)), f.x), mix(hash21(i + vec2(0.0, 1.0)), hash21(i + 1.0), f.x), f.y);
      }
      void main() {
        float water = smoothstep(0.4, 0.6, texture2D(uGround, (vAt + uHalf) / (2.0 * uHalf)).g);
        if (water < 0.01) discard;
        float H = cameraPosition.y - uOrigin.y;
        float view = H / vPath.x;
        float r = max(vPath.y, 0.5);
        float s2 = 2.0 * uSlope * uSlope;
        float lean = 0.5 * (view - vPath.w / r);
        float across = vPath.z / (2.0 * r * view + 1.4 * 0.5 / uSlope);
        float share = exp(-(lean * lean + across * across) / s2) / (3.14159 * s2);
        float rise = view / sqrt(1.0 + view * view);
        float fresnel = 0.02 + 0.98 * pow(1.0 - rise, 5.0);
        // Crests lie across the view and break the strip into dashes, longer apart near the lens; far off they average out.
        float px = length(vec2(dFdx(vPath.x), dFdy(vPath.x)));
        float a = vnoise(vec2(vPath.x / 2.7 + uTime * 0.7, vAt.x / 6.0 + vAt.y / 9.0));
        float b = vnoise(vec2(vPath.x / 9.0 - uTime * 0.3, vAt.y / 13.0 - vAt.x / 17.0));
        float crest = mix(a, 0.5, smoothstep(1.0, 3.0, px)) * mix(b, 0.5, smoothstep(3.5, 9.0, px));
        crest = 0.12 + 13.0 * crest * crest;
        vec3 c = vLight * fresnel * share * crest / (4.0 * rise * (r * r + 260.0)) * (1.0 - smoothstep(0.5, 1.0, r / REACH));
        gl_FragColor = vec4(c * uNight * water * COLUMN, 0.0);
      }`,
    defines: { COLUMN: '1.6', REACH: '95.0' },
  })
  const mesh = new THREE.Mesh(geometry, material)
  mesh.frustumCulled = false
  mesh.renderOrder = 3
  mesh.visible = false
  return {
    mesh,
    count: n,
    lit: false, // (The pipeline shows whatever it is given to draw: by day it is not given these.)
    update(t, { windMs, rain, night }) {
      this.lit = night > 0.004
      if (!this.lit) return
      uniforms.uSlope.value = Math.sqrt(0.0025 + 0.0016 * Math.min(8, windMs) + 0.005 * rain)
      boats.forEach(({ i, y, ahead }, k) => {
        const w = course[i]
        const l = Math.hypot(w.z, w.w) || 1
        at.set([w.x + (w.z / l) * ahead, y, w.y + (w.w / l) * ahead], (shore.length + k) * 3)
      })
      where.needsUpdate = true
    },
    dispose() {
      geometry.dispose()
      material.dispose()
    },
  }
}
