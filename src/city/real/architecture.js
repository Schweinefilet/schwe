import { shellMaterial } from './opera.js'
import { EYE_LIGHT } from './london.js'
import { realUniforms } from './materials.js'
import * as THREE from 'three'
import { cityClock, plasterUniforms } from '../plaster.js'
import { SKYTREE_LIGHT } from '../tokyo.js'

const FINISH = {
  matte: { roughness: 0.78 },
  paint: { roughness: 0.5 },
  polished: { roughness: 0.14 },
  metal: { roughness: 0.42, metalness: 0.72 },
  glass: { roughness: 0.1, metalness: 0.82 },
}
// Flat faces for a low cone: smooth normals would round its ridges away.
const facet = (geometry) => {
  const flat = geometry.toNonIndexed()
  geometry.dispose()
  flat.computeVertexNormals()
  return flat
}

export const towerPower = { value: 0 }

// Architectural pieces in local metres. One draw per primitive, with independently
// coloured day materials and night illumination. The meshes participate in both
// shadow and reflection passes. Width, height and depth are full extents.
export function workshop({ tower = false, tokyo = false, plaster = false, landmark = false, custom = null } = {}) {
  const batches = new Map()
  const pose = new THREE.Object3D()
  const up = new THREE.Vector3(0, 1, 0)
  const tint = new THREE.Color()
  const solids = new Map()
  let surface = 'matte'
  function add(shape, colour, glow) {
    const key = surface + ' ' + shape
    if (!batches.has(key)) batches.set(key, { shape, surface, matrices: [], colours: [], lights: [] })
    const { matrices, colours, lights } = batches.get(key)
    pose.updateMatrix()
    matrices.push(...pose.matrix.elements)
    colours.push(...tint.setHex(plaster ? 0xf3f0ea : colour).toArray())
    lights.push(...(glow || [0, 0, 0]))
  }
  function box(x, y, z, w, h, d, colour, angle = 0, glow = null, shape = 'box', tilt = 0) {
    pose.position.set(x, y, z)
    pose.rotation.set(tilt, -angle, 0, 'YXZ')
    pose.scale.set(w, h, d)
    add(shape, colour, glow)
  }
  const delta = new THREE.Vector3()
  function beam(a, b, width, colour, glow = null, depth = width) {
    delta.set(b[0] - a[0], b[1] - a[1], b[2] - a[2])
    pose.position.set(...a).addScaledVector(delta, 0.5)
    pose.scale.set(width, delta.length(), depth)
    pose.quaternion.setFromUnitVectors(up, delta.normalize())
    add('box', colour, glow)
  }
  // A surface other than matte paint for the pieces drawn inside `draw` (FINISH). The studio stays plaster.
  function finish(name, draw) {
    if (!plaster) surface = name
    draw()
    surface = 'matte'
  }
  // One piece of its own shape, already in local metres.
  function solid(geometry, colour, glow = null) {
    const shape = 'solid' + solids.size
    solids.set(shape, geometry)
    pose.position.set(0, 0, 0)
    pose.rotation.set(0, 0, 0)
    pose.scale.set(1, 1, 1)
    add(shape, colour, glow)
  }
  function build(group) {
    for (const batch of batches.values()) {
      const { shape } = batch
      const geometry = custom?.shapes[shape] ? custom.shapes[shape]() : solids.has(shape)
        ? solids.get(shape)
        : shape === 'gem'
          ? facet(new THREE.ConeGeometry(Math.SQRT1_2, 1, 4, 1, true).rotateY(Math.PI / 4))
          : shape === 'ball'
          ? new THREE.SphereGeometry(0.5, 10, 6)
          : shape === 'spire'
            ? new THREE.CylinderGeometry(0.025, 0.5, 1, 8)
            : shape === 'drum'
              ? new THREE.CylinderGeometry(0.5, 0.5, 1, 16)
              : new THREE.BoxGeometry()
      geometry.setAttribute('lamp', new THREE.InstancedBufferAttribute(new Float32Array(batch.lights), 3))
      const m = new THREE.MeshStandardMaterial(FINISH[batch.surface])
      const { surface: shell } = geometry.userData
      // The shadow map draws each shell's far skin, a lid's thickness behind the lit one, so none shades itself.
      if (shell) Object.assign(m, { side: THREE.DoubleSide, shadowSide: THREE.BackSide })
      m.userData.sun = { value: 1 }
      m.userData.landmark = landmark || shape === 'dial'
      m.userData.surface = shell
      m.onBeforeCompile = (shader) => {
        shader.uniforms.uNight = plasterUniforms.uNight
        shader.uniforms.uSnow = plaster ? { value: 0 } : realUniforms.uSnow
        shader.uniforms.uDay = tokyo ? cityClock.tokyo.uDay : cityClock.london.uDay
        if (tokyo) {
          shader.uniforms.uHour = cityClock.tokyo.uHour
          shader.vertexShader =
            'varying float vRise;\n' +
            shader.vertexShader.replace('#include <project_vertex>', 'vRise = (instanceMatrix * vec4(transformed, 1.0)).y;\n#include <project_vertex>')
        }
        shader.fragmentShader =
          'uniform float uSnow, uDay;\n' +
          (tokyo ? `
            uniform float uHour;
            varying float vRise;
            ${SKYTREE_LIGHT}
          ` : EYE_LIGHT) +
          shader.fragmentShader.replace(
            '#include <color_fragment>',
            `#include <color_fragment>
          float up = inverseTransformDirection(normalize(vNormal), viewMatrix).y;
          diffuseColor.rgb = mix(diffuseColor.rgb,vec3(0.78,0.83,0.92),uSnow*smoothstep(0.3,0.94,up));
        `,
          )
        if (tower) {
          Object.assign(shader.uniforms, cityClock.paris, { uTime: plasterUniforms.uTime, uPower: towerPower })
          shader.fragmentShader = 'uniform float uPower, uTime, uHour;\n' + shader.fragmentShader
        }
        shader.uniforms.uDirect = m.userData.sun
        shader.vertexShader =
          'attribute vec3 lamp; varying vec3 vLamp;\n' +
          shader.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vLamp = lamp;')
        shader.fragmentShader =
          'varying vec3 vLamp; uniform float uNight, uDirect;\n' +
          shader.fragmentShader.replace(
            '#include <aomap_fragment>',
            m.userData.shared ? '#include <aomap_fragment>' : `#include <aomap_fragment>
            reflectedLight.indirectDiffuse *= vec3(0.76,0.82,0.91);
            reflectedLight.directDiffuse *= uDirect;
            reflectedLight.directSpecular *= uDirect * 0.25;
            vec3 lamp = vLamp.x < 0.0 ? ${tokyo ? 'towerLight(-vLamp.x, vLamp.y, vRise, up)' : 'rimLight()'} : vLamp;
            ${
              tokyo
                ? `// Floodlit paint keeps its form: the fixtures stand below and to the sides. Lamps themselves do not shade.
            float bulb = smoothstep(0.75, 1.1, max(lamp.r, max(lamp.g, lamp.b)));
            vec3 facing = inverseTransformDirection(normalize(vNormal), viewMatrix);
            float fixture = 0.2 + 1.1 * max(0.0, 0.3 - facing.y) + 0.5 * max(0.0, dot(facing, vec3(-0.78, -0.2, 0.59)));
            if (vLamp.x >= 0.0) lamp *= mix(fixture, 1.0, bulb);`
                : ''
            }
            totalEmissiveRadiance = uNight * (lamp + diffuseColor.rgb * 0.023);
            ${landmark ? 'if (uHour < 12.0) totalEmissiveRadiance *= 0.055;' : ''}
            ${plaster ? 'totalEmissiveRadiance *= 0.52;' : ''}
            ${
              tower
                ? `
              if (uPower < 0.5) totalEmissiveRadiance *= 0.0;
              else if (fract(uHour)<0.08333 && uHour<23.1) {
                float flicker = fract(52.982*fract(dot(floor(gl_FragCoord.xy*0.56),vec2(0.067,0.00583))+floor(uTime*9.0)*0.125));
                totalEmissiveRadiance += vec3(7.0)*step(0.987,flicker)*uNight;
              }
            `
                : ''
            }`,
          )
        custom?.shade(shader, shape, plaster, m.userData.shared)
        if (shell) shellMaterial(shader, shell, plaster, m.userData.shared)
      }
      m.customProgramCacheKey = () => custom ? custom.key + shape + plaster : shell ? 'shell-' + shell + plaster : (tokyo ? 'tokyo-' + plaster + '-' + landmark : tower ? 'ironwork' : 'architecture')
      const mesh = new THREE.InstancedMesh(geometry, m, batch.colours.length / 3)
      mesh.instanceMatrix.array.set(batch.matrices)
      mesh.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(batch.colours), 3)
      mesh.castShadow = mesh.receiveShadow = true
      group.add(mesh)
    }
  }
  return { box, beam, finish, solid, build }
}

// The same vertices without the triangles whose flags `drop` picks: what only the plaster model draws.
function without(src, drop) {
  const g = new THREE.BufferGeometry()
  for (const [key, value] of Object.entries(src.attributes)) g.setAttribute(key, value)
  const a = src.index.array, top = src.attributes.top
  const ix = new Uint32Array(a.length)
  let n = 0
  for (const { start, count, materialIndex } of src.groups) {
    const first = n
    for (let j = start; j < start + count; j += 3) {
      if (drop(top.getY(a[j]))) continue
      ix[n++] = a[j]
      ix[n++] = a[j + 1]
      ix[n++] = a[j + 2]
    }
    g.addGroup(first, n - first, materialIndex)
  }
  g.userData.ownsIndex = true
  g.setIndex(new THREE.BufferAttribute(ix.slice(0, n), 1))
  return g
}

// Tokyo also replaces the shaft and hall in the studio. Share the immutable vertex
// buffers with the studio and retain the plain / landmark material split.
export function cityGeometry(mesh, { id, halfLength, halfWidth }, image) {
  const src = mesh.geometry
  if (id === 'hong-kong') return without(src, (flags) => (flags & 31) === 14 && flags >> 5 === 3)
  // (Only the river cities' solids carry their centres: London's, Paris's and Tokyo's.)
  if (id === 'new-york' || !src.userData.centres) return src
  const canvas = document.createElement('canvas')
  const w = (canvas.width = image.width),
    h = (canvas.height = image.height)
  const ctx = canvas.getContext('2d')
  ctx.drawImage(image, 0, 0)
  const mask = ctx.getImageData(0, 0, w, h).data
  const centres = src.userData.centres
  const london = id === 'london'
  const g = new THREE.BufferGeometry()
  for (const [key, value] of Object.entries(src.attributes)) g.setAttribute(key, value)
  const { top, bake } = src.attributes
  const a = src.index.array
  const ix = new Uint32Array(a.length)
  let n = 0
  for (const { start, count, materialIndex } of src.groups) {
    const first = n
    for (let j = start; j < start + count; j += 3) {
      const v = a[j]
      const lm = top.getY(v) & 31
      if (id === 'tokyo' && (lm === 1 || lm === 3 || lm === 5)) continue
      if ((london && lm === 12) || (id === 'paris' && lm === 1)) continue
      const x = centres[v * 2],
        z = centres[v * 2 + 1]
      if (bake.getZ(v) > 0.75 && top.getX(v) < 22) {
        const u = Math.floor(((x / halfLength + 1) * w) / 2),
          row = Math.floor(((z / halfWidth + 1) * h) / 2)
        if (u >= 0 && u < w && row >= 0 && row < h && mask[(row * w + u) * 4 + 1] > 80) continue
        // Small kiosks at the feet of the tower inherit the district median.
        if (id === 'paris' && top.getX(v) > 15) {
          if ((x + 1868) ** 2 + (z - 82) ** 2 < 140 ** 2) continue
          if (x < -2130 && z < 0 && z > -340 && Math.abs(top.getX(v) - 19.3) < 0.6) continue
          // Some floating pontoons have their centre a few metres inland.
          if (x < -1300 && u >= 2 && u < w - 2 && row >= 2 && row < h - 2) {
            const p = (row * w + u) * 4 + 1
            if (Math.max(mask[p - 8], mask[p + 8], mask[p - w * 8], mask[p + w * 8]) > 128) continue
          }
        }
      }
      if (london && x > -1310 && x < -1240 && z > 445 && z < 585 && Math.abs(bake.getY(v) - 0.1294) < 0.001) continue
      ix[n++] = v
      ix[n++] = a[j + 1]
      ix[n++] = a[j + 2]
    }
    g.addGroup(first, n - first, materialIndex)
  }
  g.userData.ownsIndex = true
  g.setIndex(new THREE.BufferAttribute(ix.subarray(0, n), 1))
  return g
}

// Extract the upper edge of each vertical wall triangle. Its winding tells
// which side is inside the house, even along a courtyard. Dress the street
// elevation without filling the voids in the roof plan.
export function roofscape(mesh, kit, city, lite) {
  const { box } = kit
  const g = mesh.geometry
  const { position, top, bake } = g.attributes
  const e = mesh.matrixWorld.elements
  const ind = g.index.array
  const x = (i) => position.getX(i) * e[0] + e[12]
  const y = (i) => position.getY(i) * e[5] + e[13]
  const z = (i) => position.getZ(i) * e[10] + e[14]
  const paris = city === 'paris'
  for (let k = 0; k < ind.length; k += 3) {
    let a = ind[k],
      b = ind[k + 1],
      c = ind[k + 2]
    if (bake.getZ(a) < 0.75) continue
    const lm = top.getY(a) & 31
    const gothic = !paris && (lm === 2 || lm === 3)
    if (lm && !gothic) continue
    const east = x(a),
      south = z(a)
    if (paris ? east > -930 || south < -800 || south > 1100 : east > -480 || south < -370) continue
    const h = top.getX(a)
    if (h < 9 || h > 85) continue
    // At least two corners on the eaves and one well below.
    if (y(a) < h - 1) [a, b, c] = [b, c, a]
    else if (y(b) < h - 1) [a, b, c] = [c, a, b]
    if (y(c) > h - 4 || y(a) < h - 0.35 || y(b) < h - 0.35) continue
    const dx = x(b) - x(a),
      dz = z(b) - z(a),
      l = Math.hypot(dx, dz)
    if (l < 3.5 || l > 160) continue
    if (paris && (dz - dx > l * 0.48 || l < 5.5)) continue
    const angle = Math.atan2(dz, dx)
    const seed = bake.getY(a)
    const piece = (u, v, level, w, height, d, colour, glow = null, tilt = 0, shape = 'box') =>
      box(x(a) + (u * dx - v * dz) / l, level, z(a) + (u * dz + v * dx) / l, w, height, d, colour, angle, glow, shape, tilt)
    const slate = paris
      ? seed > 0.78
        ? 0x494853
        : seed > 0.43
          ? 0x787e89
          : 0x696e78
      : seed > 0.74
        ? 0x444751
        : seed > 0.38
          ? 0x5b606b
          : 0x686861
    const trim = gothic ? 0xc1aa87 : 0xbcb4a4
    const bays = Math.max(1, Math.round(l / (gothic ? 5.2 : 3.65)))
    const step = l / bays
    piece(l / 2, 0, h - 0.37, l, 0.68, 0.85, trim)
    piece(l / 2, 0, h - 0.98, l, 0.38, 0.82, 0x5c544d)
    if (gothic) {
      for (let i = 0; i <= bays; i++) {
        const u = i * step
        piece(u, -0.25, h * 0.5, 0.86, h + 1, 1.32, trim, [0.35, 0.17, 0.05])
        piece(u, -0.25, h + 1.1, 1.24, 2.4, 1.24, trim, [0.23, 0.14, 0.08])
        piece(u, -0.25, h + 3.7, 1.1, 4.2, 1.1, 0x957d5a, null, 0, 'spire')
      }
      continue
    }
    const countyHall = !paris && Math.abs(seed - 0.702) < 0.001 && south > 525 && south < 790
    if (!countyHall && (h > 41 || (!paris && seed < 0.22))) {
      piece(l / 2, 0, h + 0.41, l, 1.1, 0.52, slate)
      if (h > 50) for (let i = 0; i < bays; i += 2) piece(i * step, 0, h * 0.52, 0.66, h * 0.97, 0.76, 0x859094)
      continue
    }
    // Folded roof from eave to break, then the shallower upper slope.
    const pitch = paris ? 1.19 : 0.79
    const run = 3.5 * Math.cos(pitch)
    const rise = 3.5 * Math.sin(pitch)
    piece(l / 2, run / 2, h + rise / 2, l + 0.18, 0.35, 3.65, slate, null, -pitch)
    piece(l / 2, run + 1.74, h + rise + 0.4, l, 0.29, 3.72, slate, null, -0.25)
    if (paris) {
      if (h > 16 && l > 7)
        for (const floor of [7.5, h - 3.15]) {
          piece(l / 2, -0.32, floor, l, 0.38, 1.14, trim)
          piece(l / 2, -0.82, floor + 0.75, l, 0.46, 0.13, 0x362e2a)
        }
      if (east > -1320 || south < -490 || (lite && (east > -1550 || south < -335))) continue
    }
    if (lite && l < 7) continue
    for (let i = 0; i < bays; i++) {
      const u = (i + 0.5) * step
      if (paris || seed > 0.55) {
        piece(u, 0.62, h + 0.97, 1.46, 2.03, 1.38, trim)
        piece(u, -0.1, h + 0.99, 1.03, 1.5, 0.18, 0x272931, (seed * 37 + i * 0.37) % 1 < 0.1 ? [0.63, 0.29, 0.094] : null)
        piece(u, 0.69, h + 2.09, 1.84, 0.37, 1.94, 0x464853)
      }
      if ((i % 5 === 1 && seed > 0.24) || (i === 0 && bays === 1 && seed > 0.87)) {
        const stack = h + rise + 1.45
        piece(u, run + 1, stack - 1, 1.46, 3.6, 1.03, paris ? 0xb29b80 : 0x695344)
        for (const off of [-0.42, 0.33]) piece(u + off, run + 1, stack + 1.13, 0.42, 0.91, 0.42, 0x634633)
      }
    }
  }
}
