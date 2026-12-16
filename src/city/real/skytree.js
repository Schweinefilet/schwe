import { LatheGeometry, Vector2 } from 'three'

// Tokyo Skytree, replacing Overture's shaft and two drums, which share a centre. The published figures are in
// docs/tokyo/reference.md: 634 m, a triangle 68 m a side at the foot that becomes a circle below the first
// deck, the central column to 375 m, floors at 340, 345 and 350 m and from 445 to 451.2 m. The sections of
// the members, the decks' profiles and the mast's collars are read off the photographs (63, 65, 67, 119).
export const SKYTREE = [698, -5]
const [X, Z] = SKYTREE
const tau = Math.PI * 2
const steel = 0xe9eef2
const brace = 0xd2dae1
const inner = 0x9aa5b0

// Equal arc samples along a triangular perimeter, blended into a circle.
// The three 2.3 m corner pipes draw in faster than the intermediate uprights.
export function nodeAt(i, h) {
  const turn = tau / 3
  const a = Math.floor(i / 6) * turn - 1.64
  const t = (i % 6) / 6
  const f = Math.min(1, h / 315)
  const r = h < 315 ? 18.2 + 3 * (1 - f) : 18.2 - (h - 315) * 0.052
  const coord = (fn) => (1 - f) * (68 / Math.sqrt(3)) * ((1 - t) * fn(a) + t * fn(a + turn)) + f * r * fn(a + t * turn)
  return [X + coord(Math.cos), h, Z + coord(Math.sin)]
}

export function skytree({ box, beam, finish, solid }) {
  // Negative red hands a piece to the tower's floodlighting (tokyo.js): its gain, then 1 for the shaft
  // inside the lattice, whose colour is the scheme's, or 0 for the steel, which is mostly the trim's.
  const flood = (gain, core = 0) => [-gain, core, 0]
  const white = [1.5, 1.66, 1.85]
  const room = [0.42, 0.36, 0.25]
  const drum = (bottom, top, diameter, colour, glow) => box(X, (bottom + top) / 2, Z, diameter, top - bottom, diameter, colour, 0, glow, 'drum')
  // A body of revolution from [radius, height] pairs, foot first.
  const turned = (points, colour, glow, sides = 48) =>
    solid(new LatheGeometry(points.map(([r, h]) => new Vector2(r, h)), sides).translate(X, 0, Z), colour, glow)

  // The concrete column, then the steel shaft above it.
  drum(0, 375, 8.4, inner, flood(2.1, 1))
  drum(375, 497, 6.4, inner, flood(1.5, 1))

  // The lattice: 18 uprights in 12.5 m lifts up to the first deck, shorter ones above, braced both ways.
  const lifts = []
  for (let h = 0; h < 312; h += 12.5) lifts.push([h, h + 12.5])
  for (let h = 356; h < 438; h += 9.2) lifts.push([h, h + 9.2])
  for (let h = 457; h < 494; h += 9.4) lifts.push([h, h + 9.4])
  lifts.forEach(([h, next], j) => {
    const low = h < 312
    for (let i = 0; i < 18; i++) {
      const main = i % 6 === 0
      const p = (k, y) => nodeAt((i + k + 18) % 18, y)
      const side = low ? 1.28 - h * 0.0012 : 0.72
      beam(p(0, h), p(0, next), main && low ? 2.5 - h * 0.003 : side, steel, flood(main ? 1.15 : 0.6))
      beam(p(0, h), p(1, h), j % 2 ? 0.62 : 0.95, brace, flood(0.42))
      // One diagonal each way between neighbours; the corners carry a second, lighter pair inside.
      beam(p(0, h), p(1, next), low ? 0.86 : 0.55, brace, flood(0.5))
      beam(p(1, h), p(0, next), low ? 0.86 : 0.55, brace, flood(0.5))
      if (low && i % 3 === 0) {
        const q = p(0, h)
        beam(q, [X + (q[0] - X) * 0.3, h, Z + (q[2] - Z) * 0.3], 0.6, inner, flood(0.45, 1))
      }
    }
  })

  // The first deck: a pale cone flaring from the lattice, three glazed storeys, the roof terrace.
  finish('paint', () => {
    turned([[18.4, 306], [19.4, 312], [21.4, 319], [24.6, 327], [27.8, 334.4], [29.4, 338.6]], 0xbfc9d1, flood(0.5))
    turned([[29.2, 338.6], [30.4, 338.6], [30.6, 341], [29.4, 341]], steel, white)
    turned([[29.6, 345.2], [30.7, 345.2], [30.7, 346.1], [29.6, 346.1]], steel, white)
    turned([[29.4, 350.6], [30.8, 350.6], [30.2, 354.2], [27, 355.4], [8, 356.4]], 0xdce3e8, flood(1.1))
  })
  finish('glass', () => turned([[29.6, 341], [30.2, 350.6]], 0x4b5d6c, room))
  // Ribs down the cone keep its curve legible in flat light.
  for (let i = 0; i < 36; i++) {
    const at = (r, h) => [X + r * Math.cos((tau * i) / 36), h, Z + r * Math.sin((tau * i) / 36)]
    beam(at(19.5, 311), at(24.8, 327), 0.34, 0xe2e8ec, flood(0.4))
    beam(at(24.8, 327), at(29.7, 338.5), 0.34, 0xe2e8ec, flood(0.4))
    beam(at(30.4, 341), at(30.9, 350.8), 0.3, 0xdfe5ea, room)
  }
  finish('paint', () => turned([[17.4, 356], [18.6, 356], [18.6, 360.5], [17.4, 361.5]], 0xc9d2d9, flood(0.6)))

  // Broadcast platforms between the decks: shallow rings with racks of antennas, as the photographs show.
  for (let h = 368; h < 436; h += 13) {
    const d = 2 * (18.2 - (h - 315) * 0.052)
    drum(h, h + 1.1, d + 3, 0xd5dde3, flood(0.7))
    for (let i = 0; i < 14; i++) {
      const a = (tau * i) / 14
      box(X + (d / 2 + 1.1) * Math.cos(a), h + 3.1, Z + (d / 2 + 1.1) * Math.sin(a), 0.8, 4, 1.3, steel, a, flood(0.5))
    }
  }

  // The second deck, with the glass tube that climbs round it.
  finish('paint', () => {
    turned([[12.2, 432], [13.6, 437], [16.6, 442], [18.4, 444.4]], 0xbfc9d1, flood(0.55))
    turned([[18.2, 444.4], [19.2, 444.4], [19.2, 445.4], [18.2, 445.4]], steel, white)
    turned([[18.4, 452.6], [19.4, 452.6], [18.6, 455], [6, 457]], 0xdce3e8, flood(1.1))
  })
  finish('glass', () => turned([[18.4, 445.4], [18.6, 452.6]], 0x4b5d6c, room))
  const spiral = (i) => [X + 20.2 * Math.cos((tau * i) / 48), 445 + (i * 6.2) / 48, Z + 20.2 * Math.sin((tau * i) / 48)]
  for (let i = 0; i < 48; i++) beam(spiral(i), spiral(i + 1), 2.1, steel, white)

  // The gain tower: a slim mast with collars, and the damper housing that makes its blunt head.
  drum(494, 500, 17, 0xd5dde3, flood(1))
  drum(500, 512, 9.4, steel, flood(0.9))
  drum(512, 618, 5.8, steel, flood(0.95))
  for (let h = 508; h < 616; h += 9) drum(h, h + 3.4, h < 548 ? 8.6 : 7.2, 0xdfe5ea, flood(1.2))
  drum(618, 632.6, 8.2, 0xd5dde3, flood(1.5))
  drum(616.4, 618.2, 9.2, inner, flood(1))
  drum(632.6, 634, 5, 0xb74a43, [3, 0.04, 0.01])
}
