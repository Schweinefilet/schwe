import { champ } from './eiffel.js'
import { launch } from './westminster.js'

// The two quay polylines follow the 4 m water mask. Insets are on the land
// side. Small variations in spacing and crown size keep the avenues legible.
const right = [
  [-2590, 455],
  [-2358, 197],
  [-2172, -35],
  [-2062, -177],
  [-1937, -338],
  [-1820, -414],
  [-1595, -506],
  [-1315, -571],
  [-894, -580],
  [-428, -589],
  [-60, -546],
]
const left = [
  [-2417, 548],
  [-2262, 288],
  [-2150, 90],
  [-2054, -26],
  [-1868, -211],
  [-1732, -320],
  [-1550, -409],
  [-1326, -443],
  [-878, -446],
  [-429, -450],
  [-64, -424],
]
const stone = 0xbab09b
const iron = 0x443f36
const warm = [3.6, 1.85, 0.56]
const spill = [0.23, 0.117, 0.042]

function crossings({ box, beam }) {
  for (const [x, z, angle, length, count, width] of [
    [-2045, -89, 0.754, 155, 5, 35],
    [-1690, -394, 1.11, 128, 3, 8],
    [-1328, -510, 1.53, 139, 3, 40],
    [-704, -506, 1.46, 152, 4, 20],
    [-470, -514, 1.57, 155, 1, 39],
    [-30, -484, 1.71, 151, 5, 31],
  ]) {
    const at = (u, y, d = 0) => [x + Math.cos(angle) * u - Math.sin(angle) * d, y, z + Math.sin(angle) * u + Math.cos(angle) * d]
    const span = length / count
    const foot = width === 8
    for (let i = 0; i <= count; i++) {
      const u = i * span - length / 2
      box(...at(u, 3.3), 4.5, 7.3, width, stone, angle)
      for (const s of [-1, 1]) {
        const edge = (s * width) / 2
        box(...at(u, 3.2, edge), 5.2, 7.4, 5.2, stone, angle, spill, 'drum')
        if (i === count) continue
        beam(at(u, 9.6, edge), at(u + span, 9.6, edge), 1.05, stone, spill)
        for (let k = 0; k < 16; k++) {
          const p = (t) => at(u + span * t, 7.1 - 4.7 * (2 * t - 1) ** 2, edge)
          beam(p(k / 16), p((k + 1) / 16), 1.95, stone, spill)
          beam(p(k / 16), at(u + (span * k) / 16, 8, edge), 1.83, stone, spill)
          if (foot) {
            const q = (t) => at(u + span * t, 9 + 6 * Math.sin(Math.PI * t), edge)
            beam(q(k / 16), q((k + 1) / 16), 0.88, iron, spill)
            beam(q(k / 16), at(u + (span * k) / 16, 9, edge), 0.29, iron)
          }
        }
        if (!foot)
          for (let j = 0; j < 2; j++) {
            const b = u + j * span * 0.5
            box(...at(b, 11.4, edge), 0.34, 4.4, 0.34, iron)
            box(...at(b, 14, edge), 0.98, 1.55, 0.98, stone, 0, warm, 'ball')
          }
      }
    }
  }
}

export function seine(kit, trees) {
  const { box, beam } = kit
  let state = 1623
  const rand = () => (state = Math.imul(16807, state) >>> 0) / 4294967296
  function tree(x, z, width = 12) {
    const w = width * (0.69 + rand() * 0.6)
    trees.push({
      x,
      z,
      y: w * 0.63,
      width: w,
      height: w * 1.05,
      depth: w * 0.92,
      angle: rand() * Math.PI,
      shade: [0x545634, 0x6b552e, 0x36462a, 0x4a522d, 0x37422a][Math.floor(rand() * 5)],
    })
    box(x, 3, z, 0.75, 6, 0.75, iron)
  }
  function avenue(path, side = 1, quay = false) {
    for (let i = 1; i < path.length; i++) {
      const [x, z] = path[i - 1],
        dx = path[i][0] - x,
        dz = path[i][1] - z
      const len = Math.hypot(dx, dz)
      const ang = Math.atan2(dz, dx)
      const at = (u, y, d) => [x + (u * dx - dz * d * side) / len, y, z + (u * dz + dx * d * side) / len]
      if (quay) {
        box(...at(len / 2, 0.92, 1), len + 1, 2.22, 4.2, 0x706657, ang)
        box(...at(len / 2, 2.1, 3), len + 1, 0.52, 8, stone, ang)
        box(...at(len / 2, 0.21, 20), len + 2, 0.5, 16, 0x514c48, ang)
        beam(at(0, 2.6, 0), at(len, 2.6, 0), 0.36, 0x625548, spill)
      }
      for (let j = 0; j < len; j += 13) {
        const [px, , pz] = at(j + rand() * 3, 0, quay ? 9 + rand() * 5 : 0)
        if (quay && Math.abs(px + 2045 + (pz + 89) * 0.92) < 32) continue
        if (rand() > 0.06) tree(px, pz, quay ? 13 : 10)
        if (quay && rand() > 0.32) {
          const [tx, , tz] = at(j, 0, 33)
          tree(tx, tz, 13)
        }
        if (quay && rand() > 0.4) {
          const d = rand() < 0.5 ? 16 : 24
          const paint = [0xb3aba1, 0x272c34, 0x59483c, 0xe6e3dd, 0x5d6872][Math.floor(rand() * 5)]
          box(...at(j, 1.03, d), 4.6, 1.09, 1.96, paint, ang)
          box(...at(j, 1.81, d), 2.8, 0.66, 1.82, 0x283240, ang)
          box(...at(j, 2.18, d), 2.4, 0.1, 1.78, paint, ang)
          box(...at(j + (d === 16 ? 2.32 : -2.32), 1.08, d), 0.1, 0.38, 1.7, stone, ang, [3, 2.9, 2.5])
        }
        if (rand() > 0.5) {
          box(...at(j, 4, 3), 0.28, 6, 0.28, iron)
          box(...at(j, 7.1, 3), 0.86, 1.14, 0.86, stone, 0, rand() < 0.35 ? [2.3, 2.1, 1.76] : warm)
        }
      }
    }
  }
  avenue(left, 1, true)
  avenue(right, -1, true)
  // Avenue Montaigne and the approaches to Alma.
  for (const path of [
    [
      [-1387, -576],
      [-1446, -829],
      [-1516, -1099],
    ],
    [
      [-1320, -577],
      [-1128, -848],
      [-991, -1034],
    ],
    [
      [-1500, -402],
      [-1365, -65],
      [-1181, 320],
    ],
  ])
    avenue(path)
  // Allées along the Champ de Mars. Across the bridge the gardens of
  // Trocadéro have a long reflecting pool, gravel paths and rows of trees.
  for (const s of [-1, 1]) {
    for (const offset of [64, 83, 147]) {
      for (let u = 86; u < 930; u += 13) {
        const [x, , z] = champ(u, 0, s * offset)
        tree(x, z, 14)
      }
    }
    for (let u = -605; u < -346; u += 14) {
      const [x, , z] = champ(u, 0, s * 48)
      tree(x, z)
    }
    for (let i = 0; i < 130; i++) {
      const [x, , z] = champ(-360 - rand() * 193, 0, s * (59 + rand() * 130))
      tree(x, z, 15)
    }
    for (let j = 0; j < 5; j++) {
      const [x, , z] = champ(100 + j * 139, 0, s * 65)
      box(x, 0.5, z, 129, 0.8, 24, 0x576138, 0.737)
    }
  }
  // The approaches to the parvis and the two sides of the gardens.
  box(...champ(-103, 0.22, -6), 116, 0.42, 36, 0xb3a18a, 0.737)
  for (const s of [-1, 1]) {
    box(...champ(-99, 0.34, s * 43), 65, 0.6, 36, 0x586037, 0.737)
    for (let i = 0; i < 9; i++) {
      const u = -145 + i * 10
      box(...champ(u, 3.7, s * 18 - 5), 0.24, 7.4, 0.24, iron)
      box(...champ(u, 7.6, s * 18 - 5), 0.91, 1.05, 0.91, stone, 0, warm, 'ball')
      for (const v of [31, 55, 78, 104, 131, 157]) {
        if (v < 60 && rand() < 0.5) continue
        const [x, , z] = champ(u + rand() * 9, 0, s * v + rand() * 13)
        tree(x, z, v < 60 ? 8 : 14)
      }
    }
    for (let i = 0; i < 14; i++) {
      const [x, , z] = champ(-48 + i * 8, 0, s * (78 + rand() * 14))
      tree(x, z, 11)
    }
  }
  box(...champ(-462, 0.38, 0), 168, 0.82, 44, stone, 0.737)
  box(...champ(-462, 0.86, 0), 158, 0.35, 35, 0x507474, 0.737)
  for (const [x, z, a, l] of [
    [-2192, 174, -0.97, 42],
    [-2110, 56, -0.94, 25],
    [-2258, 248, -0.93, 51],
    [-2221, 115, -0.91, 32],
    [-2036, -159, 2.26, 34],
    [-1903, -312, -0.87, 47],
    [-1770, -339, -0.59, 27],
    [-1670, -461, -0.53, 39],
    [-1540, -444, -0.19, 38],
    [-1350, -498, 0, 43],
    [-1134, -463, -0.06, 54],
  ])
    launch(kit, x, z, a, l)
  crossings(kit)
}
