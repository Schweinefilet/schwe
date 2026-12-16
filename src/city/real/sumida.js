import { BufferGeometry, Float32BufferAttribute } from 'three'

// Local x,z from Overture 2026-10-21.0. The deck outlines are in the GLB.
// Sample the two shorelines independently, preserving the bend at Azuma.
const west = [
  [-898, 860],
  [-774, 600],
  [-667, 360],
  [-569, 180],
  [-451, 0],
  [-418, -60],
  [-354, -120],
  [-270, -240],
  [-150, -360],
  [-86, -420],
  [35, -580],
]
const east = [
  [-754, 860],
  [-638, 600],
  [-524, 360],
  [-470, 240],
  [-389, 120],
  [-306, 0],
  [-222, -120],
  [-138, -180],
  [-70, -240],
  [42, -360],
  [90, -420],
  [216, -580],
]
export const expressway = [
  [-1159, 1600],
  [-1120, 1530],
  [-1005, 1384],
  [-866, 1172],
  [-767, 965],
  [-712, 800],
  [-603, 599],
  [-536, 455],
  [-454, 261],
  [-268, -25],
  [-179, -132],
  [-25, -236],
  [13, -269],
  [220, -506],
  [394, -720],
  [500, -884],
  [537, -973],
  [669, -1570],
]
const railway = [
  [-430, -190],
  [-365, -277],
  [-333, -294],
  [-297, -299],
  [-264, -293],
  [-241, -276],
  [-125, -192],
  [-86, -167],
  [323, -24],
  [465, -23],
  [630, -65],
]
const amber = [1.6, 0.88, 0.29]
const white = [1.4, 1.56, 1.64]
const concrete = 0x9c9e9f

// A local frame along a segment. Use shared endpoints for the cap, kerb and rail.
function run(points, draw) {
  for (let i = 1; i < points.length; i++) {
    const [x, z] = points[i - 1]
    const dx = points[i][0] - x,
      dz = points[i][1] - z
    const length = Math.hypot(dx, dz)
    draw((s, y, d = 0) => [x + (s * dx - d * dz) / length, y, z + (s * dz + d * dx) / length], length, Math.atan2(dz, dx), i)
  }
}

export function sumida({ box, beam }, trees, lite, streets = []) {
  // The mapped avenues near the lens (the context file's `streets`): markings, crossings, street trees, and
  // the ramps up to the other bridges' decks. The ground map already has their asphalt and pavements.
  const r = (n) => Math.abs(Math.sin(n * 12.9898) * 43758.5453) % 1
  streets.forEach(([c, ...v], road) => {
    if (c === 0) return
    const half = [0, 11.5, 9, 5.4][c]
    let walked = 0
    for (let i = 3; i < v.length; i += 3) {
      const [x, y, z, u, w, q] = v.slice(i - 3, i + 3)
      const l = Math.hypot(u - x, q - z)
      const a = Math.atan2(q - z, u - x)
      const at = (s, h, d = 0) => [x + ((u - x) * s - (q - z) * d) / l, h, z + ((q - z) * s + (u - x) * d) / l]
      const [h0, h1] = [y / 10, w / 10]
      const own = Math.min(Math.hypot((x + u) / 2 + 368, (z + q) / 2 + 12), Math.hypot((x + u) / 2 + 506, (z + q) / 2 - 191)) < 130
      if (Math.abs(h1 - h0) > 1 && !own) {
        const slope = -Math.atan2(h1 - h0, l)
        box(...at(l / 2, (h0 + h1) / 2 - 0.7), half * 2 + 3, 1.5, Math.hypot(l, h1 - h0) + 1, 0x6c6d6f, a - Math.PI / 2, null, 'box', slope)
        for (const side of [-1, 1]) box(...at(l / 2, (h0 + h1) / 2 - 1.2, side * (half + 1.4)), 0.5, 3.6, Math.hypot(l, h1 - h0) + 1, concrete, a - Math.PI / 2, null, 'box', slope)
      }
      const near = Math.max(x, u) > -1200 && Math.min(x, u) < 120 && Math.max(z, q) > -520 && Math.min(z, q) < 900
      if (h0 + h1 < 0.4 && near) {
        if (c < 3)
          for (let s = 6; s < l - 5; s += 11) {
            box(...at(s, 0.1), 5, 0.1, 0.3, 0xe2e0d8, a)
            if (!lite) for (const side of [-1, 1]) box(...at(s, 0.1, side * half * 0.55), 5, 0.1, 0.3, 0xd2d1cb, a)
          }
        for (let s = 55 - (walked % 110); s < l - 4; s += 110)
          if (s > 4) for (let d = -half + 1; d < half; d += 1.25) box(...at(s, 0.12, d), 4, 0.1, 0.6, 0xe6e4de, a)
        // Ginkgos, the city's own tree, late in November.
        if (c < 3 && road % 3 !== 0)
          for (let s = 9; s < l - 6; s += 12)
            for (const side of [-1, 1]) {
              const k = r(road * 7 + s + x * 0.37 + side * 31)
              if (k < 0.36) continue
              const [tx, , tz] = at(s, 0, side * (half + 2.6))
              const width = 3.6 + 2 * k
              trees.push({ x: tx, z: tz, y: 5.2, angle: k * 6, width, depth: width, height: width * 1.45, shade: k > 0.8 ? 0x5d6a2c : k > 0.6 ? 0x9a8430 : 0xb9912f })
            }
      }
      walked += l
    }
  })
  for (const bank of [west, east])
    run(bank, (p, l, a) => {
      const side = bank === east ? 1 : -1
      box(...p(l / 2, 0.8, side * 2), l + 1, 2.3, 5, 0x777976, a)
      box(...p(l / 2, 2, side * 2), l + 1, 0.3, 5, 0xb8b1a3, a)
      box(...p(l / 2, 3.1), l, 0.24, 0.24, 0x42474c, a)
      for (let s = 0; s < l; s += 3) box(...p(s, 2.5), 0.21, 1.3, 0.21, 0x454648)
      for (let s = 6; s < l; s += 21) {
        box(...p(s, 4.3, side), 0.23, 4.8, 0.23, 0x646363)
        box(...p(s, 6.7, side), 0.87, 0.65, 0.87, 0xffeed6, a, amber)
        const [x, , z] = p(s, 0, side * 7)
        if (Math.min(Math.abs(z - 190), Math.abs(z), Math.abs(z + 255)) < 30) continue
        const w = 5 + 2 * Math.cos(x)
        box(x, 2.6, z, 0.37, 5.2, 0.37, 0x514139)
        trees.push({ x, z, y: 5.6, angle: a, width: w, height: w * 1.1, depth: w, shade: s % 2 ? 0x66682e : 0x455026 })
      }
    })

  // Azuma's three vermilion arches and Komagata's blue through arch.
  for (const azuma of [true, false]) {
    const colour = azuma ? 0xa8403c : 0x5f86a6
    const glow = azuma ? [0.46, 0.05, 0.028] : [0.045, 0.16, 0.42]
    const lit = azuma ? [0.74, 0.1, 0.05] : [0.09, 0.3, 0.72]
    run(
      azuma
        ? [
            [-430, -55],
            [-305, 31],
          ]
        : [
            [-570, 153],
            [-443, 229],
          ],
      (p, l, a) => {
        const r = azuma ? 11.7 : 12.8
        for (const k of [0, 1, 2, 3])
          box(...p((k * l) / 3, 3.2), k === 0 || k === 3 ? 8 : 4.6, 6.8, r * 2 + 1, concrete, a, [0.17, 0.17, 0.19])
        for (const side of [-r, r]) {
          box(...p(l / 2, 8, side), l, 2.2, 0.95, colour, a, glow)
          box(...p(l / 2, 10.5, side), l, 0.34, 0.5, colour, a, glow)
          for (let k = 0; k < 3; k++) {
            const above = !azuma && k === 1
            const arch = (t) => p(((k + t) * l) / 3, above ? 9 + 48 * t * (1 - t) : 1.8 + 18 * t * (1 - t), side)
            for (let j = 0; j < 16; j++) {
              beam(arch(j / 16), arch((j + 1) / 16), 1.15, colour, lit)
              const pos = ((k + j / 16) * l) / 3
              beam(arch(j / 16), p(pos, 10.6, side), 0.37, colour, glow)
            }
          }
          for (let i = 0; i <= 8; i++) {
            box(...p((i * l) / 8, 12.4, side), 0.35, 6.2, 0.35, 0x444348)
            box(...p((i * l) / 8, 15.7, side), 1, 1.25, 1, 0xffefd0, a, amber)
          }
        }
        for (const side of [-1, 1]) {
          for (let s = 6; s < l - 3; s += 10) box(...p(s, 9.15, side * 3.3), 4, 0.13, 0.24, 0xe5ded0, a)
        }
        for (const end of [0, l]) {
          // Seat the deck on its abutment and descend to street level.
          const sign = end ? 1 : -1
          box(...p(end, 4.3), 12, 9, 2 * r, 0x797778, a)
          const slope = sign * Math.atan2(8.9, 48)
          box(...p(end + sign * 30, 3.65), r * 1.94, 1.8, 49, 0x656464, a - Math.PI / 2, null, 'box', slope)
          for (const d of [-7, -3.5, 0, 3.5, 7])
            for (let k = 10; k < 54; k += 9)
              box(
                ...p(end + sign * k, 9.14 - ((k - 6) * 8.9) / 48, d),
                d === 0 ? 0.39 : 0.24,
                0.14,
                4.5,
                d === 0 ? 0xe6b359 : 0xe1ded2,
                a - Math.PI / 2,
                null,
                'box',
                slope,
              )
          for (const side of [-r, r])
            box(...p(end + sign * 30, 2, side), 0.65, 5.3, 49, concrete, a - Math.PI / 2, null, 'box', slope)
        }
      },
    )
  }
  // Route 6 and the Tobu line. The mapped rail crossing already has a deck.
  for (const rail of [true, false])
    run(rail ? railway : expressway, (p, l, a, i) => {
      const y = rail ? 9 : 18,
        w = rail ? 10 : 19
      const crossing = rail && i === 6
      if (!crossing) box(...p(l / 2, y - 1.38), l + 2, 2.8, w, rail ? 0x6a6d70 : 0xa3a4a3, a)
      if (!rail) box(...p(l / 2, y + 0.03), l + 2, 0.1, w - 1.4, 0x55575a, a, [0.3, 0.19, 0.085])
      const n = Math.ceil(l / (crossing ? 55 : 35))
      for (let j = 0; j < n; j++) {
        const t = (l * j) / n
        box(...p(t, (y - 3) / 2), 4.4, y - 2.9, rail ? 5 : 4.4, concrete, a)
        box(...p(t, y - 3.7), 4.6, 2, w * 0.86, concrete, a)
      }
      for (const sign of [-1, 1]) {
        const d = (sign * w) / 2
        box(...p(l / 2, y, d), l + 1, 2, 0.6, 0xc4c3bd, a)
        if (crossing) {
          box(...p(l / 2, y + 7, d), l, 0.84, 0.84, 0x617d80, a)
          for (let j = 0; j < 28; j++)
            beam(p((j * l) / 28, y + 7 * (j % 2), d), p(((j + 1) * l) / 28, y + 7 * (1 - (j % 2)), d), 0.73, 0x617d80)
        }
        if (rail) {
          for (const t of [1.5, 3]) box(...p(l / 2, y + 0.18, t * sign), l, 0.25, 0.24, 0xa7a196, a)
        } else {
          for (let s = 10; s < l; s += 32) {
            box(...p(s, y + 3, d), 0.24, 6, 0.24, concrete)
            box(...p(s, y + 6, d), 1.5, 0.68, 0.88, 0xf5eecd, a, amber)
          }
          box(...p(l / 2, y + 0.72, d + sign * 0.33), l, 0.22, 0.17, 0xf7ede2, a, [0.12, 0.085, 0.052])
          for (let s = 4; s < l - 3; s += 13) {
            box(...p(s, y + 0.08, sign * 4.6), 5, 0.12, 0.2, 0xeae2d5, a)
          }
        }
      }
    })
  // Yakatabune, the low roofed dinner boats moored and idling on this reach: paper lanterns along the eaves.
  for (const [x, z, a, n] of [[-634, 392, 2.06, 26], [-566, 330, 2.0, 30], [-521, 262, 2.04, 24], [-452, 78, 2.15, 28], [-398, 52, 2.2, 24], [-338, -110, 2.18, 28], [-250, -196, 2.3, 24], [-690, 560, 2.02, 30], [-30, -420, 2.2, 28]]) {
    const [c, s] = [Math.cos(a), Math.sin(a)]
    const on = (u, h, d, ...rest) => box(x + u * c - d * s, h, z + u * s + d * c, ...rest)
    on(0, 0.8, 0, n, 1.5, 5, 0x8a5a3a, a)
    on(0, 0.35, 0, n + 2, 0.8, 4.2, 0x2a2421, a)
    on(-1, 2.3, 0, n - 7, 1.6, 4.3, 0xe9dfc8, a, [1.9, 1.25, 0.55])
    on(-1, 3.4, 0, n - 5, 0.55, 5.2, 0x4d4038, a)
    for (let u = -n / 2 + 3; u < n / 2 - 4; u += 2)
      for (const side of [-1, 1]) on(u, 2.85, side * 2.7, 0.75, 0.85, 0.75, 0xd2452f, a, [2.6, 0.5, 0.14], 'ball')
  }
  if (!lite) {
    // Landing stage, piles and covered river launch at the Asakusa dock.
    for (let i = 0; i < 5; i++) box(-391 + i * 9, 1.2, -73 - i * 13, 1, 3, 1, 0x383c40)
    box(-378, 1, -98, 65, 1.5, 6, 0x919599, -0.97)
    box(-369, 1.5, -92, 28, 2.9, 7, 0xd1d2cb, -0.97)
    box(-369, 3.5, -92, 23, 1.7, 6, 0x345065, -0.97, [0.28, 0.21, 0.12])
    box(-369, 4.6, -92, 25, 0.6, 7, 0xf2f0e6, -0.97)
  }
}

// The four buildings on the east bank, on their mapped footprints (x east, z south).
const TOWER = [[-212, -39], [-234, -7], [-212, 8], [-196, 5], [-189, -4], [-180, -17]]

// Philippe Starck's flame: a drop lying along the hall, its bulb upstream, the tail drawn out and lifted past
// the far end. Rings of radius r round a curved axis.
function flame() {
  const rings = 56,
    sides = 28
  const points = [],
    index = []
  const dir = [-0.573, 0.82] // along the hall, downstream
  for (let i = 0; i <= rings; i++) {
    const t = i / rings
    const s = -19.5 + 44 * t
    const bulb = t < 0.27 ? Math.sqrt(Math.max(0, 1 - (1 - t / 0.27) ** 2)) : 1
    const u = Math.max(0, (t - 0.27) / 0.73)
    const tail = (1 - u) ** 0.94 * (1 - 0.2 * Math.sin(Math.PI * u)) + 0.02
    const r = 7.5 * bulb * tail
    const y = 28.2 + Math.max(r * 0.94, 7 * 0.94 * (1 - t) ** 1.1) + 9.4 * Math.max(0, (t - 0.42) / 0.58) ** 1.7
    for (let k = 0; k < sides; k++) {
      const a = (2 * Math.PI * k) / sides
      const across = r * Math.cos(a)
      points.push(-242 + dir[0] * s - dir[1] * across, y + 0.94 * r * Math.sin(a), 19 + dir[1] * s + dir[0] * across)
      if (i === rings) continue
      const [p, q] = [i * sides + k, i * sides + ((k + 1) % sides)]
      index.push(p, q, p + sides, q, q + sides, p + sides)
    }
  }
  const g = new BufferGeometry()
  g.setAttribute('position', new Float32BufferAttribute(points, 3))
  g.setIndex(index)
  g.computeVertexNormals()
  return g
}

export function asahi({ box, finish, solid }) {
  const a = 0.61
  // The hall: black glass and granite, its walls leaning out as they rise. Small square windows.
  finish('polished', () => {
    for (let k = 0; k < 14; k++) box(-242, 1 + 2 * k, 19, 18.6 + k * 0.5, 2.02, 33 + k * 0.5, 0x15151a, a)
  })
  for (let j = 0; j < 13; j++)
    for (const row of [10, 16.5]) {
      const s = -15 + j * 2.5
      if (Math.sin(j * 7.1 + row) < -0.35) continue
      const out = 9.5 + row * 0.126
      box(-242 - 0.573 * s - 0.82 * out, row, 19 + 0.82 * s - 0.573 * out, 0.34, 0.9, 0.9, 0x5b5a55, a, [1.7, 1.2, 0.6])
    }
  finish('metal', () => solid(flame(), 0xf0b832, [0.72, 0.42, 0.06]))

  // The headquarters: a crown of folded glass over amber walls, the head on the beer.
  // Two tiers of pyramids lean out from every wall, set half a bay apart.
  finish('glass', () => {
    TOWER.forEach(([x, z], i) => {
      const [u, v] = TOWER[(i + 1) % TOWER.length]
      const l = Math.hypot(u - x, v - z)
      const bays = Math.max(2, Math.round(l / 4.1))
      const w = l / bays
      const along = Math.atan2(v - z, u - x)
      // Away from the building's middle.
      const flip = ((v - z) * ((x + u) / 2 + 207) - (u - x) * ((z + v) / 2 + 15)) > 0 ? 1 : -1
      const [nx, nz] = [(flip * (v - z)) / l, (-flip * (u - x)) / l]
      const sign = -Math.sin(along) * nx + Math.cos(along) * nz > 0 ? 1 : -1
      for (const [y, d, half, shade] of [[84.6, 2.1, 0, 0xb6cad6], [91, 3.5, 0.5, 0xe1ebf0]])
        for (let k = 0; k < bays + (half ? 1 : 0); k++) {
          const t = ((half ? k : k + 0.5) * w) / l
          const out = d / 2 + (half ? 1.1 : 0.1)
          box(x + (u - x) * t + nx * out, y, z + (v - z) * t + nz * out, w * 1.04, d, 6.7, shade, along, [0.3, 0.37, 0.44], 'gem', (sign * Math.PI) / 2)
        }
    })
  })
  box(-207, 96.2, -15, 24, 2.6, 20, 0xd5dbde, a + 0.36)
  box(-207, 98.2, -15, 9, 2, 12, 0xc08a2b, a + 0.36)

  // The ward office: a glass cylinder on the river side of a pale granite block that steps down either way.
  // The extract gives its 84.3 m to the three-storey annexe beside it and the office 19 floors and no height;
  // the photographs (67, 119) settle which is which.
  const granite = (z0, z1, h) => box(-131, h / 2, (z0 + z1) / 2, 46, h, z1 - z0, 0xb7b4ae, 0)
  granite(-92, -62, 80)
  granite(-98, -56.5, 63)
  granite(-103, -53, 47)
  for (const [z0, z1, h] of [[-92, -62, 80], [-98, -56.5, 63], [-103, -53, 47]])
    for (let y = 5; y < h - 2; y += 4.1) box(-131, y, (z0 + z1) / 2, 46.4, 1.5, z1 - z0 + 0.4, 0x59626b, 0)
  finish('glass', () => box(-156, 42, -77, 30, 84, 30, 0x88a8bf, 0, [0.03, 0.04, 0.055], 'drum'))
  for (let y = 4.1; y < 83; y += 4.1) box(-156, y, -77, 30.3, 0.36, 30.3, 0xd2dbe0, 0, null, 'drum')
  for (const floor of [3, 4, 7, 8, 12, 15]) box(-156, floor * 4.1 + 2.2, -77, 30.2, 2.3, 30.2, 0x6f8ba0, 0, floor % 3 ? [0.85, 0.95, 1.05] : [1.1, 0.95, 0.7], 'drum')
  box(-156, 84.2, -77, 31, 1.1, 31, 0xdfe4e6, 0, [0.12, 0.15, 0.2], 'drum')
  box(-128, 81.6, -77, 12, 4, 14, 0x9b9a96)
  box(-131, 4.8, -43, 42, 9.6, 15, 0xa9a6a0, 0.45)

  // The apartment tower: white balconies wrap the corners, brown tile and recesses between.
  for (let y = 5; y < 95; y += 3.2) {
    for (const [dx, dz] of [[-14, 0], [14, 0]]) {
      const c = Math.cos(-0.17),
        n = Math.sin(-0.17)
      box(-185 + dx * c - dz * n, y, 50 + dx * n + dz * c, 14.4, 1.2, 42.6, 0xe6e2da, -0.17)
      box(-185 + dx * c - dz * n, y + 1.7, 50 + dx * n + dz * c, 13.6, 0.16, 42, 0x8d8f8f, -0.17)
    }
    box(-185, y, 50, 43.4, 1.05, 14, 0xdcd6cc, -0.17)
    box(-185, y, 50, 41.4, 0.34, 41.4, 0x6d5348, -0.17)
  }
  box(-185, 98, 50, 16, 4.4, 14, 0xd9d6cf, -0.17)
  // Its homes' windows sit behind the balconies, where the model's own wall cannot show them.
  for (let floor = 0; floor < 28; floor++)
    for (let bay = 0; bay < 28; bay++) {
      const r = Math.abs(Math.sin(floor * 12.9898 + bay * 78.233) * 43758.5453) % 1
      if (r > 0.42) continue
      const side = bay % 4
      const t = (Math.floor(bay / 4) - 3) * 5.7
      const [dx, dz] = side === 0 ? [-21.2, t] : side === 1 ? [t, 20.7] : side === 2 ? [21.2, t] : [t, -20.7]
      const [c, n] = [Math.cos(-0.17), Math.sin(-0.17)]
      const g = 0.5 + 1.5 * r
      box(-185 + dx * c - dz * n, 6.7 + floor * 3.2, 50 + dx * n + dz * c, side % 2 ? 2.6 : 0.2, 1.5, side % 2 ? 0.2 : 2.6, 0x2c3034, -0.17, r < 0.1 ? [g, 1.1 * g, 1.25 * g] : [1.5 * g, 0.95 * g, 0.45 * g])
    }
}

// Outward-facing eaves of mapped vertical walls. A horizontal roof triangle
// cannot qualify because the third point must be at least a storey below.
export function apartments(mesh, { box }, lite) {
  const g = mesh.geometry
  const { position, top, bake } = g.attributes
  const e = mesh.matrixWorld.elements
  const ind = g.index.array
  const x = (i) => position.getX(i) * e[0] + e[12]
  const y = (i) => position.getY(i) * e[5] + e[13]
  const z = (i) => position.getZ(i) * e[10] + e[14]
  for (let k = 0; k < ind.length; k += 3) {
    let a = ind[k],
      b = ind[k + 1],
      c = ind[k + 2]
    if (bake.getZ(a) < 0.75) continue
    const lm = top.getY(a) & 31
    if (lm || x(a) < -1250 || x(a) > (lite ? -110 : 495) || z(a) < -510 || z(a) > 815) continue
    const h = top.getX(a)
    if (h < 7.5 || h > 110) continue
    if (y(a) < h - 1) [a, b, c] = [b, c, a]
    else if (y(b) < h - 1) [a, b, c] = [c, a, b]
    if (y(c) > h - 3 || y(a) < h - 0.35 || y(b) < h - 0.35) continue
    const dx = x(b) - x(a),
      dz = z(b) - z(a),
      length = Math.hypot(dx, dz)
    if (length < 5 || length > 70 || dz < -length * 0.85) continue
    const angle = Math.atan2(dz, dx)
    const seed = bake.getY(a)
    const ledge = (u, v, level, w, height, d, colour, lamp) =>
      box(x(a) + (u * dx - v * dz) / length, level, z(a) + (u * dz + v * dx) / length, w, height, d, colour, angle, lamp)
    ledge(length / 2, 0, h + 0.28, length, 0.64, 0.38, 0xb4b2ad)
    if (seed > 0.53 && length > 7) {
      ledge(2, 0, h + 2.5, 0.16, 5.2, 0.16, 0x848687)
      ledge(2, 0, h + 4.8, 2.1, 0.18, 0.19, 0x909394)
    }
    if (h < 12 && seed > 0.69 && g.attributes.kind.getX(a) > 0.5) {
      ledge(length / 2, 0.73, 3.15, length - 1, 0.52, 1.7, seed > 0.85 ? 0x9e433e : 0x406c70)
      ledge(length / 2, 0.18, 3.91, length - 1, 0.86, 0.49, 0xece3d3, [0.65, 0.57, 0.46])
    }
    if (h > 16 && h < 60 && length > 9 && g.attributes.kind.getX(a) > 0.5 && (seed * 37.7) % 1 > 0.8) {
      // A lit board on the roof's edge: plain colour fields, no brand's mark.
      const w = Math.min(length - 2, 13)
      const hue = [[1.5, 0.16, 0.1], [0.24, 0.62, 1.7], [1.5, 1.42, 1.25], [0.2, 1.1, 0.62], [1.6, 0.9, 0.25]][Math.floor(seed * 991) % 5]
      const day = [0xb8352c, 0x2f62a8, 0xe4e2da, 0x2f8a5c, 0xd99a35][Math.floor(seed * 991) % 5]
      ledge(length / 2, -0.8, h + 3.4, w, 4.4, 0.5, day, hue)
      ledge(length / 2, -0.5, h + 3.4, w * 0.62, 1.2, 0.2, 0xf2efe8, [1.7, 1.65, 1.5])
      for (const k of [-0.35, 0.35]) ledge(length / 2 + k * w, -1.4, h + 1.6, 0.3, 3.4, 0.3, 0x6b6e70)
    }
    if (h < 12 || seed < 0.32) continue
    if (g.attributes.kind.getX(a) > 0.5) {
      if (seed > 0.76) {
        const lamp = seed > 0.86 ? [0.69, 0.1, 0.04] : [0.39, 0.55, 0.79]
        ledge(0.8, 0.4, 8, 1.45, 8, 0.88, seed > 0.86 ? 0xb84332 : 0x3b7b99, lamp)
        for (let j = 0; j < 4; j++) ledge(0.8, 0.9, 5 + j * 1.84, 0.83, 0.66, 0.16, 0xe2dccd, [0.76, 0.76, 0.69])
      }
    } else if (length > 8) {
      for (let j = h - 3.2; j > 3; j -= 3.2) {
        ledge(length / 2, 0.55, j, length - 0.6, 0.32, 1.5, 0xc3bdb7)
        ledge(length / 2, 1.24, j + 0.65, length - 0.6, 0.89, 0.15, seed > 0.64 ? 0x717e81 : 0xa39b8c)
        if (!lite) ledge(length / 2, 1.24, j + 1.18, length - 0.6, 0.12, 0.18, 0xd4cdc2)
      }
    }
  }
}
