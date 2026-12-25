import * as THREE from 'three'
import { court } from './precinct.js'
import { POOLS } from './cityLight.js'
import { hash21 } from './quays.js'

// Mecca's lamps as light. The lamps stand where they are drawn: the lanterns of the arcades, the masts on the edge of the
// court, the rings on the minarets' galleries (precinct.js) and the lamps painted along the roads (valleyRoad in ../mecca.js,
// whose cells are repeated here). From them comes one map of the light they throw: in colour on the ground, and in alpha on
// the mosque's roofs. What the lit marble throws back is in the light volume, which reads this map (LAMP_BOX in cityLight.js).

const within = (ring, x, z) => {
  let odd = false
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const [a, b] = ring[i], [c, d] = ring[j]
    if (b > z !== d > z && x < ((c - a) * (z - b)) / (d - b) + a) odd = !odd
  }
  return odd
}
const step = (a, b, v) => {
  const t = Math.min(1, Math.max(0, (v - a) / (b - a)))
  return t * t * (3 - 2 * t)
}
const WHITE = [1, 0.95, 0.86], WARM = [1, 0.8, 0.54]
export const HARAM = [-90, -90, 330] // the mosque's middle, and how far its white lamps reach before the town's amber ones

// Each lamp: where it stands, its height over what it lights, its power, its colour, and how far it is followed. `roof`: it
// lights a roof, `flood`: a projector on the edge of the court, aimed across it.
export function lampsOf(group) {
  const out = []
  for (const mesh of group.children) {
    const lamp = mesh.geometry.attributes.lamp
    if (!lamp) continue
    const m = mesh.instanceMatrix.array
    for (let i = 0; i < mesh.count; i++) {
      if (lamp.getX(i) < 3) continue
      const [x, y, z] = m.slice(i * 16 + 12, i * 16 + 15)
      const wide = Math.hypot(m[i * 16], m[i * 16 + 1], m[i * 16 + 2])
      if (wide > 5) {
        // A minaret's gallery ring, over the roof it stands in. Those over 100 m light only their own shaft.
        const base = z < -110 && x < 60 ? 36.7 : 21.5
        // (The higher the ring, the stronger its projectors: they are there for the roofs.)
        const h = Math.max(8, y - base)
        if (y < 100) out.push({ x, z, y, h, power: 3.6 * h, rgb: WHITE, reach: 110, roof: true })
      } else if (y > 26 && y < 27) {
        out.push({ x, z, y, h: 5, power: 4.5, rgb: WHITE, reach: 40, roof: true })
        out.push({ x, z, y, h: y, power: 10, rgb: WHITE, reach: 190, flood: true })
      } else out.push(y > 12 && y < 18 || y > 20 ? { x, z, y, h: y, power: 42, rgb: WHITE, reach: 110 } : { x, z, y, h: Math.min(y, 9), power: 7, rgb: WARM, reach: 40 })
    }
  }
  return out
}

// `read(x, z)`: how much of the ground there is main road, 0 to 1.
export function roadLamps(read, { x: x0, z: z0, span }) {
  const out = []
  for (let i = Math.floor(x0 / 28); i * 28 < x0 + span; i++) for (let j = Math.floor(z0 / 28); j * 28 < z0 + span; j++) {
    const x = (i + 0.5) * 28, z = (j + 0.5) * 28
    const on = step(0.21, 0.65, read(x, z))
    if (on < 0.1) continue
    const k = hash21(Math.floor(x / 100), Math.floor(z / 100))
    out.push({ x, z, y: 9, h: 9, power: 13 * on, rgb: [1, 0.5 + 0.38 * k, 0.19 + 0.47 * k], reach: 50 })
  }
  return out
}

// The light of `lamps` on a level surface below them, as four sums a cell.
export function shine(lamps, { x: x0, z: z0, span }, n) {
  const cell = span / n
  const sum = new Float32Array(n * n * 4)
  for (const { x, z, h, power, rgb, reach, roof, flood } of lamps) {
    const u = (x - x0) / cell, v = (z - z0) / cell, r = reach / cell
    const fall = flood ? 1.25 : 1.5
    const end = h * (h * h + reach * reach) ** -fall
    for (let j = Math.max(0, Math.ceil(v - r)); j < Math.min(n, v + r); j++) for (let i = Math.max(0, Math.ceil(u - r)); i < Math.min(n, u + r); i++) {
      const d2 = ((i + 0.5 - u) ** 2 + (j + 0.5 - v) ** 2) * cell * cell
      const e = power * (h * (h * h + d2) ** -fall - end)
      if (e <= 0 || (flood && !within(court, x0 + (i + 0.5) * cell, z0 + (j + 0.5) * cell))) continue
      const p = (j * n + i) * 4
      if (roof) sum[p + 3] += e
      else for (let k = 0; k < 3; k++) sum[p + k] += e * rgb[k]
    }
  }
  return sum
}

export function haramLamps(group, image, height, { map, half, lite }) {
  const canvas = document.createElement('canvas')
  const w = (canvas.width = image.width), h = (canvas.height = image.height)
  const ctx = canvas.getContext('2d', { willReadFrequently: true })
  ctx.drawImage(image, 0, 0)
  const px = ctx.getImageData(0, 0, w, h).data
  const road = (x, z) => {
    const u = Math.floor(((x + half[0]) / (2 * half[0])) * w), v = Math.floor(((z + half[1]) / (2 * half[1])) * h)
    return u < 0 || v < 0 || u >= w || v >= h ? 0 : px[(v * w + u) * 4 + 2] / 255
  }
  const n = lite ? map.liteSize : map.size
  const sum = shine([...lampsOf(group), ...roadLamps(road, map)], map, n)
  const data = new Uint8Array(n * n * 4)
  for (let i = 0; i < data.length; i++) data[i] = Math.min(255, Math.round(255 * Math.sqrt(sum[i] / POOLS)))
  const out = new THREE.DataTexture(data, n, n, THREE.RGBAFormat)
  out.magFilter = THREE.LinearFilter
  out.minFilter = THREE.LinearMipmapLinearFilter
  out.generateMipmaps = true
  out.needsUpdate = true
  return out
}
