// Model space in metres, axes parallel to the sides of the Champ de Mars.
// The survey gives the centre and alignment. Section widths follow the 1900
// elevations, with the modern summit aerial. See docs/river-views.md.
// The floodlights and the two opposing beacon beams share the local curfew.
export function illuminated(month, hour) {
  return month === 7 || month === 8 ? hour >= 12 || hour < 1 : hour >= 12 && hour < 23.75
}

export const centre = [-1867.6, 81.5]
const angle = 0.737
const cs = Math.cos(angle),
  sn = Math.sin(angle)
export const champ = (u, h, v) => [centre[0] + cs * u - sn * v, h, centre[1] + sn * u + cs * v]

// Height, outer half-width and inner half-width of the four corner caissons.
export const sections = [
  [4, 60.6, 37],
  [15, 54.5, 33.2],
  [26, 48.9, 29.8],
  [37, 43.5, 26.2],
  [46, 39.2, 23.8],
  [57.6, 35.35, 21.6],
  [69, 31.5, 18.5],
  [80, 28.2, 16.1],
  [91, 25.3, 14],
  [103, 22.4, 11.5],
  [115.7, 19, 9.2],
]
// The paint as the photographs show it under an even sky (docs/paris/lighting.md).
const steel = 0x665a50,
  bronze = 0x766759,
  shadow = 0x312d2c
const filament = [2.7, 1.05, 0.18],
  amber = [0.96, 0.33, 0.065],
  ochre = [0.38, 0.105, 0.018]
const signs = [-1, 1]
const midpoint = (a, b) => a.map((v, i) => (v + b[i]) / 2)

export function eiffel({ box, beam }) {
  function panel(a, b, c, d, w) {
    // Two primary diagonals and the shorter secondary braces in each bay.
    beam(a, c, w, steel, amber)
    beam(b, d, w, bronze, ochre)
    beam(a, b, w * 1.5, steel, ochre)
    const sides = [a, b, c, d, a]
    const m = sides.slice(0, 4).map((p, i) => midpoint(p, sides[i + 1]))
    for (let i = 0; i < 4; i++) beam(m[i], m[(i + 1) % 4], w * 0.52, bronze, amber)
  }

  for (const x of signs)
    for (const z of signs) {
      box(...champ(x * 50, 2.2, z * 50), 25, 4.5, 25, 0xad9980, angle)
      let previous
      for (const [h, out, inside] of sections) {
        const corners = [
          [out, out],
          [out, inside],
          [inside, inside],
          [inside, out],
        ].map(([u, v]) => champ(x * u, h, z * v))
        if (previous) {
          for (let j = 0; j < 4; j++) {
            const k = (j + 1) % 4
            beam(previous[j], corners[j], h > 60 ? 1.18 : 1.5, steel, j === 0 ? filament : amber)
            panel(previous[j], previous[k], corners[k], corners[j], h > 60 ? 0.49 : 0.63)
          }
          // Inclined lift guides run inside the open leg.
          beam(midpoint(previous[0], previous[2]), midpoint(corners[0], corners[2]), 2.8, shadow, ochre)
        }
        previous = corners
      }
    }

  for (const s of signs)
    for (const swap of [true, false]) {
      const side = (u, h, v) => (swap ? champ(s * v, h, u) : champ(u, h, s * v))
      // Deep ornamental arches, concentric ribs with radial lacing, and spandrels.
      const arch = (t, r) => {
        const a = (t - 0.5) * 2.68
        const h = 2 + r * Math.cos(a)
        return side(r * Math.sin(a), h, 58 - h * 0.49)
      }
      for (let i = 0; i < 44; i++) {
        const a = i / 44,
          b = (i + 1) / 44
        const p = arch(a, 37.5),
          q = arch(a, 42)
        beam(p, arch(b, 37.5), 1.12, steel, filament)
        beam(q, arch(b, 42), 0.9, bronze, amber)
        beam(p, q, 0.47, steel, ochre)
        beam(p, arch(b, 42), 0.4, steel, amber)
        if (i >= 10 && i <= 34) beam(q, side(42 * Math.sin((a - 0.5) * 2.68), 52, 36.5), 0.62, steel, ochre)
      }
      for (const [h, half, count] of [
        [48, 38.5, 18],
        [101, 23, 12],
        [115, 18, 6],
      ]) {
        for (let i = 0; i < count; i++) {
          const at = (j, y) => side(half * ((2 * j) / count - 1), h + y, half - 0.26 * y)
          panel(at(i, 0), at(i + 1, 0), at(i + 1, 6), at(i, 6), 0.45)
          beam(at(i, 0), at(i, 6), 0.61, steel, amber)
        }
      }
    }
  // Individual observation decks, shadow lines, enclosed galleries and rails.
  for (const [h, side] of [
    [57.6, 73],
    [115.7, 42],
    [276.1, 17],
  ]) {
    const high = h > 200
    const tall = high ? 6 : 4
    box(...champ(0, h - 2, 0), side, 4, side, steel, angle, ochre)
    box(...champ(0, h, 0), side + 1, 0.9, side + 1, bronze, angle, filament)
    box(...champ(0, h + tall / 2, 0), side - 2, tall, side - 2, shadow, angle, [0.13, 0.069, 0.036])
    box(...champ(0, h + tall, 0), side, 0.71, side, steel, angle, amber)
    for (const s of signs)
      for (let j = -side / 2 + 1; j < side / 2; j += 3.2) {
        for (const [u, v] of [
          [j, s * (side / 2 - 0.7)],
          [s * (side / 2 - 0.7), j],
        ])
          box(...champ(u, h + tall / 2, v), 0.55, tall, 0.55, bronze, angle, filament)
      }
  }

  // Above the second deck the four shafts join. The taper becomes gentler
  // with height. Paired panels leave a visible slot either side of the lifts.
  const half = (y) => 4.96 + 12.45 * ((276.1 - y) / 156.4) ** 1.72
  for (let j = 0; j < 18; j++) {
    const y = 119.7 + (156.4 * j) / 18,
      next = 119.7 + (156.4 * (j + 1)) / 18
    for (const s of signs)
      for (const t of signs) {
        beam(champ(s * half(y), y, t * half(y)), champ(s * half(next), next, t * half(next)), 1.08, steel, filament)
        for (const swap of [true, false]) {
          const at = (a, h) => (swap ? champ(s * half(h), h, a * t * half(h)) : champ(a * t * half(h), h, s * half(h)))
          panel(at(0, y), at(1, y), at(1, next), at(0, next), 0.42)
        }
      }
  }
  box(...champ(0, 198, 0), 3.8, 157, 3.8, shadow, angle, ochre)
  for (const y of [128, 195, 268]) box(...champ(0, y, 0), 2 * half(y), 1.94, 2 * half(y), steel, angle, amber)
  // Lantern, service platforms, communications mast and obstruction lamp.
  for (const [base, h, w, c] of [
    [282, 5, 14, ochre],
    [287, 1, 16, filament],
    [288, 4, 10, amber],
    [292, 5, 7, ochre],
    [297, 3, 4, filament],
    [300, 13, 2.4, ochre],
    [313, 16, 1, ochre],
    [329, 1, 2.3, [4, 0.05, 0.015]],
  ])
    box(...champ(0, base + h / 2, 0), w, h, w, steel, angle, c, 'drum')
}
