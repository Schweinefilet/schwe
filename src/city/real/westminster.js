// Positions fitted to the OSM / Overture model and river mask. Positive Z south.
const tau = Math.PI * 2
const white = 0xe7e6df
const iron = 0x3b434a
const ashlar = 0xb59d77
const gold = [0.28, 0.16, 0.063]
const lamp = [5, 3.1, 1.45]

function eye({ box, beam }) {
  const rim = [-1, 0, 0] // dynamic colour from the London clock
  const hub = (r, a, side) => {
    const s = r * Math.sin(a)
    return [-1294 + side * 0.992 - s * 0.127, 72 + r * Math.cos(a), 515 + s * 0.992 + side * 0.127]
  }
  for (let i = 0; i < 128; i++) {
    const a = (i * tau) / 128,
      b = ((i + 1) * tau) / 128
    for (const s of [-1, 1]) {
      beam(hub(60, a, s * 1.65), hub(60, b, s * 1.65), 0.88, white, rim)
      beam(hub(60, a, s * 1.65), hub(57.6, (a + b) / 2, 0), 0.38, white, rim)
      beam(hub(60, b, s * 1.65), hub(57.6, (a + b) / 2, 0), 0.38, white, rim)
    }
    beam(hub(57.6, a, 0), hub(57.6, b, 0), 0.46, white, rim)
    if (i % 4) continue
    for (const s of [-1, 1]) beam(hub(2, a, s * 5), hub(58, a + s * 0.075, 0), 0.19, white, [0.31, 0.07, 0.08])
    const pod = hub(63, a, 0)
    beam(hub(60, a, 0), pod, 1.5, white, rim)
    box(...pod, 8, 4.3, 4.2, 0x405363, 0.127, [0.18, 0.28, 0.39], 'ball')
    for (const dx of [-2, 2]) box(pod[0] + dx, pod[1], pod[2] + dx * 0.127, 0.6, 4.1, 4.1, white, 0.127, rim, 'drum')
    box(pod[0], pod[1] - 1.5, pod[2], 6.2, 0.7, 3.5, white, 0.127, rim)
  }
  beam(hub(0, 0, -9), hub(0, 0, 13), 4.9, white, rim)
  for (const s of [-1, 1]) {
    beam(hub(0, 0, 9), [-1260, 3, 516 + s * 20], 3.35, white, [0.46, 0.48, 0.6])
    for (let i = 0; i < 3; i++) beam(hub(0, 0, 11), [-1232, 2, 516 + s * (9 + i * 3)], 0.28, white)
  }
  box(-1288, 2, 514, 26, 4, 61, iron, -1.44)
  box(-1288, 4, 514, 27, 0.9, 62, white, -1.44, [0.32, 0.37, 0.44])
}

function palace({ box, beam }) {
  // The Victoria Tower's crown and flagstaff, and the tiers of the clock belfry.
  for (const [x, z, w, h] of [
    [-1687.8, 1069.2, 20.9, 86],
    [-1633.3, 807, 12.9, 61],
  ]) {
    const victoria = w > 15
    const ang = 0.127
    const post = (u, v, y, size, height, c, light, shape) =>
      box(x + u * Math.cos(ang) - v * Math.sin(ang), y, z + v * Math.cos(ang) + u * Math.sin(ang), size, height, size, c, ang, light, shape)
    for (const a of [-1, 1])
      for (const b of [-1, 1]) {
        const u = a * w * 0.49,
          v = b * w * 0.49
        post(u, v, h / 2, 1.44, h, ashlar, gold)
        post(u, v, h, 2.15, 3.5, ashlar, gold)
        post(u, v, h + 4.1, 1.9, 6.1, iron, gold, 'spire')
        for (let j = 0; j < 5; j++) post(u, v, h - 6 - (j * (h - 10)) / 5, 2, 0.78, 0x967e56)
      }
    for (const y of victoria ? [12, 27, 39, 51, 63, 74, 84, 86] : [12, 28, 44, 47, 49, 60, 62]) {
      post(0, 0, y, w + 1.2, 0.77, 0xe2c596, gold)
      post(0, 0, y - 0.68, w + 1, 0.6, 0x695741)
    }
    if (victoria) {
      for (let j = -5; j <= 5; j++)
        for (const s of [-1, 1]) {
          post(j * 1.86, 10.6 * s, 87, 0.95, 3.3, ashlar, gold)
          post(10.6 * s, j * 1.86, 87, 0.95, 3.3, ashlar, gold)
        }
      post(0, 0, 101, 0.38, 28, iron)
      box(x - 2.4, 112, z, 4.9, 2.8, 0.22, 0x643a42, 0.38)
    } else {
      for (const [y, width] of [
        [63, 12.9],
        [70.6, 9],
        [73, 8.5],
        [79, 7.5],
        [82, 6],
      ]) {
        post(0, 0, y, width, 1, 0xb28b3e, gold)
        post(0, 0, y - 1, width, 1, iron)
      }
      // Slatted belfry and the gilded arrises of the four-sided roof.
      for (const s of [-1, 1])
        for (const t of [-1, 1]) {
          const corner = (u, v, y) => [x + u * Math.cos(ang) - v * Math.sin(ang), y, z + v * Math.cos(ang) + u * Math.sin(ang)]
          beam(corner(6.45 * s, 6.45 * t, 64), corner(4.4 * s, 4.4 * t, 71), 0.48, 0xcea34a, gold)
          beam(corner(3.9 * s, 3.9 * t, 81), corner(0, 0, 96), 0.42, 0xcea34a, gold)
          post(3.81 * s, 3.81 * t, 76, 0.67, 7, ashlar, gold)
          post(3.81 * s, 3.81 * t, 80.8, 0.71, 3.3, 0xc8a44a, gold, 'spire')
          for (let j = 0; j < 4; j++) {
            post((0.55 + j) * s, 4 * t, 76, 0.35, 5.5, ashlar, gold)
            post(4 * s, (0.55 + j) * t, 76, 0.35, 5.5, ashlar, gold)
          }
        }
      post(0, 0, 89, 4.2, 14, 0x78552a, gold, 'spire')
      post(0, 0, 96, 0.43, 3.1, 0xcda749, gold)
    }
  }
  for (let j = 0; j < 5; j++) {
    const z = 851 + 50 * j,
      x = -1629 - (z - 851) * 0.124
    beam([x, 32, z], [x, 50, z], 0.47, ashlar, gold)
  }
}

function crossings({ box, beam }) {
  // Westminster, Golden Jubilee and Waterloo. Keep the mapped road decks.
  for (const [x, z, angle, len, n, width, colour] of [
    [-1440, 791, 0.124, 252, 7, 26, 0x45716a],
    [-1344, 197, 0.42, 304, 5, 44, 0x434541],
    [-1130, -118, 0.94, 330, 5, 26, 0x938a78],
  ]) {
    const at = (u, y, d = 0) => [x + Math.cos(angle) * u - Math.sin(angle) * d, y, z + Math.sin(angle) * u + Math.cos(angle) * d]
    const span = len / n
    for (let i = 0; i <= n; i++) {
      const u = i * span - len / 2
      box(...at(u, 2.5), 5, 7, width + 1, 0x766f60, angle)
      for (const s of [-1, 1]) {
        const edge = (s * width) / 2
        box(...at(u, 3, edge), 5.5, 7, 5.5, 0x958772, angle, null, 'drum')
        if (n === 7) {
          box(...at(u, 10, edge), 1.8, 4, 1.8, colour)
          box(...at(u, 13, edge), 0.8, 4, 0.8, iron)
          box(...at(u, 15, edge), 1, 1.6, 1, white, 0, lamp)
        }
        if (i === n) continue
        beam(at(u, 9.55, edge), at(u + span, 9.55, edge), 1.1, colour, [0.14, 0.19, 0.17])
        for (let k = 0; k < 12; k++) {
          const p = (t) => at(u + span * t, 7.15 - 4 * (2 * t - 1) ** 2, edge)
          beam(p(k / 12), p((k + 1) / 12), 1.4, colour, [0.16, 0.18, 0.13])
        }
        if (width === 44) {
          const tip = at(u + span / 2, 30, s * 15)
          beam(tip, at(u + span / 2, 5, edge), 1.1, white, [0.67, 0.79, 1.2])
          for (let k = 0; k <= 10; k++) beam(tip, at(u + (k * span) / 10, 10, edge), 0.24, white, [0.45, 0.57, 0.8])
        }
      }
      if (i < n && n === 7) {
        const bus = i === 1 || i === 4
        box(...at(u + 12, bus ? 11.3 : 10, 3), bus ? 10 : 4, bus ? 4.4 : 1.65, 2.5, bus ? 0xbf2025 : iron, angle)
        if (bus) for (const y of [10.5, 12.6]) box(...at(u + 12, y, 3), 9, 1, 2.6, iron, angle, [0.6, 0.46, 0.25])
      }
    }
  }
}
export function westminster(kit) {
  eye(kit)
  palace(kit)
  crossings(kit)
}

// Small passenger launches and moored barges provide a scale reference.
export function launch({ box }, x, z, angle, l) {
  const at = (u, h, d = 0) => [x + Math.cos(angle) * u - Math.sin(angle) * d, h, z + Math.sin(angle) * u + Math.cos(angle) * d]
  box(x, 0.61, z, l, 1.46, 6.7, iron, angle)
  box(x, 1.42, z, l + 0.2, 0.54, 6.9, white, angle)
  box(x, 2.55, z, l * 0.79, 2.1, 5.9, 0x283744, angle, [0.28, 0.21, 0.14])
  for (let i = -4; i <= 4; i++) box(...at(i * l * 0.083, 2.5), 0.48, 1.94, 6, white, angle)
  box(x, 3.57, z, l * 0.84, 0.43, 6.3, white, angle, [0.1, 0.09, 0.08])
  box(...at(0.28 * l, 4.41), 4, 1.67, 4.6, 0x828787, angle)
  box(...at(0.28 * l, 5.3), 5, 0.35, 4.8, white, angle, lamp)
}

export function thames(kit, trees) {
  const { box, beam } = kit
  // The street between the Abbey and the Palace. Stone edging,
  // iron railings and small pools of light separate road and forecourt.
  const street = (z, y, across = 0) => [-1719 - (z - 980) * 0.124 + across, y, z]
  box(...street(1038, 0.1), 16, 0.22, 223, 0x544f4c, 0.124)
  for (const side of [-1, 1]) {
    beam(street(928, 0.3, side * 8), street(1148, 0.3, side * 8), 0.52, 0xbcae96)
    for (let z = 941; z < 1140; z += 22) {
      box(...street(z, 4.2, side * 9), 0.25, 8.4, 0.25, iron)
      box(...street(z, 8.6, side * 9), 0.94, 1.33, 0.94, iron, 0, lamp, 'ball')
      const bus = side > 0 && z === 1029
      if (!bus && (z + side) % 5 < 3) continue
      box(...street(z, bus ? 2.4 : 1, side * 3), 2.44, bus ? 4.37 : 1.63, bus ? 10.6 : 4.2, bus ? 0xb71c20 : iron, 0.124)
      if (bus) for (const y of [1.7, 3.6]) box(...street(z, y, side * 3), 2.54, 1, 9.8, 0x323c40, 0.124, [0.19, 0.15, 0.105])
    }
  }
  for (let z = 968; z < 1085; z += 4) {
    if (z > 1054 && z < 1075) continue
    const p = (y) => street(z, y, 14)
    box(...p(1.5), 0.58, 3, 0.58, ashlar)
    box(...p(2.92), 0.82, 0.44, 0.82, ashlar)
    box(...p(1.2), 0.22, 2.2, 4, iron, 0.124)
  }
  // The train shed spans at Waterloo, along the approach from the south-west.
  for (let i = 0; i < 7; i++) {
    const x = -919 + i * 21,
      z = 630 + i * 9
    box(x, 9, z, 240, 18, 22, 0x48474a, -1.16)
    for (let j = 0; j < 5; j++) box(x - 47.6 + 4 * j, 11, z + 106 + j * 1.74, 1.3, 14, 1.3, 0x867e70, -1.16)
    for (let j = -2; j <= 2; j++) {
      box(x + j * 4, 21 - 0.82 * j * j, z + j * 1.74, 240, 1.2, 5.1, j % 2 === 0 ? 0x616b71 : 0x96a6a7, -1.16, null, 'box', j * 0.32)
    }
  }
  // County Hall's riverside rotunda and long colonnade.
  box(-1264, 46.6, 661, 33, 4, 33, 0x69665c, 0, null, 'drum')
  box(-1264, 51, 661, 32, 9, 32, 0x546157, 0, null, 'ball')
  for (let j = 0; j < 26; j++) {
    const z = 562 + 7.6 * j,
      x = -1270 - (z - 562) * 0.134
    box(x, 27, z, 1.8, 32, 1.8, 0xccc4ad, 0.13, [0.095, 0.065, 0.047])
    box(x, 43, z, 3, 2, 3, 0xbeb69c, 0.13)
  }
  const banks = [
    [
      [-895, -290],
      [-1170, -180],
      [-1378, 0],
      [-1470, 200],
      [-1530, 440],
      [-1570, 780],
      [-1612, 1130],
      [-1660, 1480],
    ],
    [
      [-690, -45],
      [-888, 1],
      [-1080, 100],
      [-1170, 200],
      [-1260, 400],
      [-1317, 800],
      [-1360, 1160],
      [-1412, 1480],
    ],
  ]
  banks.forEach((bank, side) => {
    for (let i = 1; i < bank.length; i++) {
      const [x, z] = bank[i - 1],
        dx = bank[i][0] - x,
        dz = bank[i][1] - z
      const n = Math.round(Math.hypot(dx, dz) / 15)
      const at = (u, y, d = 0) => [x + (dx * u) / n + (side ? d : -d), y, z + (dz * u) / n]
      beam(at(0, 0.86), at(n, 0.86), 2.65, 0x675e52)
      beam(at(0, 2.29), at(n, 2.29), 0.54, 0xc5b7a4)
      for (let j = 0; j < n; j++) {
        if (j % 2 === 0) {
          box(...at(j, 4.3), 0.36, 6, 0.36, iron)
          box(...at(j, 7.6), 0.97, 1.38, 0.97, white, 0, lamp)
        }
        if (side || at(j, 0)[2] < 740 || at(j, 0)[2] > 1080) {
          const [tx, , tz] = at(j, 0, 9 + Math.sin(j * 37) * 3)
          const w = 12 + 4 * Math.sin(j * 3.7 + i)
          trees.push({ x: tx, y: 8, z: tz, angle: j, width: w, depth: w, height: w * 1.1, shade: j % 3 === 1 ? 0x625431 : 0x374128 })
        }
      }
    }
  })
  for (const args of [
    [-1472, 980, 1.74, 38],
    [-1438, 1154, -1.32, 23],
    [-1376, 1010, 1.4, 20],
    [-1494, 393, 1.88, 43],
    [-1313, 381, 1.77, 32],
    [-1414, 650, -1.44, 33],
    [-1363, 433, 1.79, 39],
    [-1264, 96, 2.15, 42],
    [-1168, 20, 2.15, 33],
    [-1000, -76, -0.49, 38],
    [-907, -178, 2.92, 22],
  ])
    launch(kit, ...args)
}
