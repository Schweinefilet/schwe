import { FERRIES, wakes } from './starFerry.js'
import { groundReader, hash21, lampColumns, lampList, paintedLamps } from './quays.js'

// Hong Kong's lamps as light: the street and quay lamps where they are drawn (hongKongGround in ../hongKong.js, whose cells
// and hashes quays.js repeats), in the colours they are drawn in.
const mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t)
// hkStreet of ../hongKong.js.
export const street = (x, z) => {
  const k = hash21(Math.floor(x / 130), Math.floor(z / 130))
  return k < 0.45 ? mix([1, 0.55, 0.22], [1, 0.66, 0.35], k * 2.2) : mix([1, 0.84, 0.62], [0.9, 0.95, 1], (k - 0.45) * 1.8)
}
// The lamps on the harbour's edge, by the seawall. The streets' own stand along the mapped roads (cityLights.js).
export function harbourfrontLamps(image, height, { map, half, lens }) {
  const read = groundReader(image, half)
  return lampList(paintedLamps(read, map, { colour: street, quay: [1, 0.82, 0.58] }).filter((l) => l.quay), read, height, lens)
}
// What Hong Kong changes in cityLights.js: its relief, the slope the lens looks at, and the seawall's lamps.
export const islandLights = (height, front) => ({
  height,
  area: [-1900, -100, 1700, 2350],
  extra: Array.from({ length: front.at.length / 3 }, (_, i) => ({ x: front.at[i * 3], y: front.at[i * 3 + 1] + height(front.at[i * 3], front.at[i * 3 + 2]), z: front.at[i * 3 + 2], rgb: front.light.slice(i * 3, i * 3 + 3) })),
  far: false,
  drives: (a, b) => Math.min(a[2], b[2]) < 1700 && Math.max(a[0], b[0]) > -1700 && Math.min(a[0], b[0]) < 1500,
})
export const ferryColumns = (lamps, groundMap, city) => lampColumns(lamps, groundMap, city, FERRIES, wakes)
