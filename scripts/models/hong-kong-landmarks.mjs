// Hong Kong's landmarks, modelled by hand and written into the city's own model file, so that both renderers, the shadows, the
// baked occlusion and the light volume all have them. Positions, footprints and main levels are the Lands Department's
// (REPLACED holds each solid's id); the forms are drawn from photographs (docs/hong-kong/reference.md). Metres east and
// north of the model's centre, levels above the sea.
//
// Each solid is a closed, connected piece: { l, sub, seed, verts: [[x, y, z]], tris: [[a, b, c]] } with x east and z south.
// `l` is its landmark number (LANDMARK), which the shaders draw it by.

export const LANDMARK = {
  boc: 1, ifc: 2, hsbc: 3, hkcec: 4, plaza: 5, center: 6, ckc: 7, jardine: 8, tamar: 9, lippo: 10, hopewell: 11, exchange: 12,
  gold: 13, white: 14, steel: 15, shell: 16, pierRoof: 17, pierWall: 18, wheel: 19, henderson: 20, granite: 21, aia: 22, pla: 23, legco: 24,
}
const L = LANDMARK

// Mapped solids that keep their outline and levels and only take a landmark's surface: id -> [landmark, sub].
export const DRESSED = new Map([
  ['1103127201', [L.ckc, 0]],
  ['1103124226', [L.exchange, 0]],
  ['1103123897', [L.exchange, 0]],
  ['1103123470', [L.exchange, 1]],
  ['1103126968', [L.gold, 0]],
  ['1103126642', [L.granite, 0]],
  ['1103126040', [L.aia, 0]],
])
// Mapped solids drawn by hand instead.
export const REPLACED = new Map([
  ['1103127344', 'Bank of China Tower'], ['1103128019', 'Bank of China Tower'], ['1103122766', 'Two IFC'], ['1103122978', 'One IFC'],
  ['1103126706', 'HSBC Main Building'], ['1103124251', 'Convention and Exhibition Centre'], ['1103126797', 'Central Plaza'],
  ['1103123390', 'The Center'], ['1103124531', 'Jardine House'], ['1810069947', 'Central Government Offices'],
  ['1810069946', 'Legislative Council'], ['1103127459', 'Lippo Centre'], ['1103127279', 'Lippo Centre'], ['1103130383', 'Hopewell Centre'],
  ['1910246290', 'The Henderson'], ['1103125735', 'PLA Forces building'], ['1103121430', 'Star Ferry pier'], ['1103121660', 'Star Ferry pier'],
  ['1103120788', 'Central piers'], ['1103120829', 'Central piers'], ['1103120897', 'Central piers'], ['1103121045', 'Central piers'],
  ['1103121206', 'Central piers'],
])

const D = Math.PI / 180
// A frame turned `deg` anticlockwise of east about (e, n): (a along, b to its left) -> [e, n].
const frame = (e, n, deg) => {
  const c = Math.cos(deg * D), s = Math.sin(deg * D)
  return (a, b) => [e + a * c - b * s, n + a * s + b * c]
}
const mean = (ring) => ring.reduce((m, p) => [m[0] + p[0] / ring.length, m[1] + p[1] / ring.length], [0, 0])
const scaled = (ring, k, c = mean(ring)) => ring.map((p) => [c[0] + (p[0] - c[0]) * k, c[1] + (p[1] - c[1]) * k])
const turning = (ring) => ring.reduce((a, p, i) => { const q = ring[(i + 1) % ring.length]; return a + p[0] * q[1] - q[0] * p[1] }, 0)
// Points evenly along a closed ring.
function around(ring, n, offset = 0) {
  const seg = ring.map((p, i) => { const q = ring[(i + 1) % ring.length]; return Math.hypot(q[0] - p[0], q[1] - p[1]) })
  const total = seg.reduce((a, b) => a + b, 0)
  return Array.from({ length: n }, (_, k) => {
    let d = (((k + offset) / n) * total) % total, i = 0
    while (d > seg[i]) d -= seg[i++]
    const p = ring[i], q = ring[(i + 1) % ring.length], t = d / (seg[i] || 1)
    const len = seg[i] || 1
    return { p: [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t], along: [(q[0] - p[0]) / len, (q[1] - p[1]) / len] }
  })
}

export function landmarks(outline, triangulate) {
  const solids = []
  const masses = [] // { ring: [[e, n]], top }: what stands in the height field the occlusion is baked from
  let seed = 7
  const add = (l, sub, verts, tris) => {
    solids.push({ l, sub, seed: ((seed * 37) % 251) / 250, verts: verts.map(([e, n, y]) => [e, y, -n]), tris })
    return solids.at(-1)
  }
  // A tower of rings with the same number of corners, one above the other: [[level, ring], ...], bottom first. `tops`: each
  // corner's own level for the last ring.
  const loft = (l, sub, sections, { floor = false, tops = null } = {}) => {
    const flip = turning(sections[0][1]) < 0
    const S = sections.map(([y, r]) => [y, flip ? [...r].reverse() : r])
    if (tops && flip) tops = [...tops].reverse()
    const n = S[0][1].length
    const verts = [], tris = []
    S.forEach(([y, r], k) => r.forEach((p, i) => verts.push([p[0], p[1], tops && k === S.length - 1 ? tops[i] : y])))
    for (let k = 0; k + 1 < S.length; k++)
      for (let i = 0; i < n; i++) {
        const j = (i + 1) % n, a = k * n + i, b = k * n + j
        tris.push([a, b, b + n], [a, b + n, a + n])
      }
    // A lid's triangles, anticlockwise from above.
    const lid = (r) => triangulate(r).map(([a, b, c]) => (turning([r[a], r[b], r[c]]) > 0 ? [a, b, c] : [a, c, b]))
    const top = (S.length - 1) * n
    for (const t of lid(S.at(-1)[1])) tris.push(t.map((i) => top + i))
    if (floor) for (const [a, b, c] of lid(S[0][1])) tris.push([a, c, b])
    return add(l, sub, verts, tris)
  }
  // A convex solid from its corners' faces, each face turned to look away from the middle.
  const hull = (l, sub, verts, faces) => {
    const m = verts.reduce((s, v) => s.map((x, i) => x + v[i] / verts.length), [0, 0, 0])
    const tris = []
    for (const f of faces)
      for (let i = 1; i + 1 < f.length; i++) {
        const [a, b, c] = [f[0], f[i], f[i + 1]].map((k) => verts[k])
        const u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], w = [c[0] - a[0], c[1] - a[1], c[2] - a[2]]
        const out = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]]
        const away = out[0] * (a[0] - m[0]) + out[1] * (a[1] - m[1]) + out[2] * (a[2] - m[2]) > 0
        tris.push(away ? [f[0], f[i], f[i + 1]] : [f[0], f[i + 1], f[i]])
      }
    return add(l, sub, verts, tris)
  }
  const BOX = [[0, 1, 2, 3], [4, 5, 6, 7], [0, 1, 5, 4], [1, 2, 6, 5], [2, 3, 7, 6], [3, 0, 4, 7]]
  // A square bar from p to q ([e, n, y]), `w` across at p and `w2` at q.
  const bar = (l, sub, p, q, w, w2 = w) => {
    const d = [q[0] - p[0], q[1] - p[1], q[2] - p[2]], len = Math.hypot(...d)
    const k = d.map((x) => x / len)
    const flat = Math.hypot(k[0], k[1])
    const s = flat > 0.05 ? [-k[1] / flat, k[0] / flat, 0] : [1, 0, 0]
    const t = [k[1] * s[2] - k[2] * s[1], k[2] * s[0] - k[0] * s[2], k[0] * s[1] - k[1] * s[0]]
    const end = (c, h) => [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([a, b]) => c.map((x, i) => x + (s[i] * a + t[i] * b) * (h / 2)))
    return hull(l, sub, [...end(p, w), ...end(q, w2)], BOX)
  }
  const box = (l, sub, at, a0, a1, b0, b1, y0, y1) => {
    const ring = [at(a0, b0), at(a1, b0), at(a1, b1), at(a0, b1)]
    return hull(l, sub, [...ring.map((p) => [...p, y0]), ...ring.map((p) => [...p, y1])], BOX)
  }
  // A curved sheet from a grid of points [e, n, y], `thick` deep: roofs.
  const sheet = (l, sub, grid, thick) => {
    const R = grid.length, C = grid[0].length
    const verts = [...grid.flat(), ...grid.flat().map(([e, n, y]) => [e, n, y - thick])], under = R * C
    const tris = []
    const at = (r, c) => r * C + c
    // Which way the grid turns decides which way is up.
    const [p, q, s] = [grid[0][0], grid[0][1], grid[1][0]]
    const up = (q[0] - p[0]) * (s[1] - p[1]) - (q[1] - p[1]) * (s[0] - p[0]) > 0
    const face = (a, b, c) => tris.push(up ? [a, b, c] : [a, c, b])
    for (let r = 0; r + 1 < R; r++)
      for (let c = 0; c + 1 < C; c++) {
        face(at(r, c), at(r, c + 1), at(r + 1, c + 1))
        face(at(r, c), at(r + 1, c + 1), at(r + 1, c))
        face(under + at(r, c), under + at(r + 1, c + 1), under + at(r, c + 1))
        face(under + at(r, c), under + at(r + 1, c), under + at(r + 1, c + 1))
      }
    const rim = []
    for (let c = 0; c < C; c++) rim.push(at(0, c))
    for (let r = 1; r < R; r++) rim.push(at(r, C - 1))
    for (let c = C - 2; c >= 0; c--) rim.push(at(R - 1, c))
    for (let r = R - 2; r > 0; r--) rim.push(at(r, 0))
    rim.forEach((a, i) => { const b = rim[(i + 1) % rim.length]; face(a, under + a, under + b); face(a, under + b, b) })
    return add(l, sub, verts, tris)
  }
  const mass = (ring, top) => masses.push({ ring, top })

  // ------------------------------------------------------------------------------------------------- Bank of China Tower
  // A square cut along its diagonals into four shafts, each with a glass roof rising from its outer wall to the middle. The
  // structure repeats every 52 m, corner to corner: the outer walls end at 75, 127, 179 and 283 m, north, west, east and
  // south, measured from photographs against the mapped top (the drawings' 17th, 31st, 43rd and 70th floors agree).
  {
    seed = 11
    const NW = [-424.7, -932], NE = [-371.6, -945.7], SE = [-387, -998.3], SW = [-438.8, -984.8]
    const c = mean([NW, NE, SE, SW])
    const foot = 23, half = 26
    for (const [p, q, eave] of [[NW, NE, 75], [SW, NW, 127], [NE, SE, 179], [SE, SW, 283]]) {
      hull(L.boc, 0, [[...p, foot], [...q, foot], [...c, foot], [...p, eave], [...q, eave], [...c, eave + half]], [[0, 1, 4, 3], [1, 2, 5, 4], [2, 0, 3, 5], [3, 4, 5]])
      mass([p, q, c], eave)
    }
    // The bracing, for the plaster model alone (part 3): the photographic view draws it in the glass, where a line thinner than
    // a pixel can be averaged exactly.
    const rod = (p, q) => bar(L.white, 3, p, q, 2)
    for (const [p, q, eave] of [[NW, NE, 75], [SW, NW, 127], [NE, SE, 179], [SE, SW, 283]]) {
      for (let y = foot; y < eave; y += 52) { rod([...p, y], [...q, y + 52]); rod([...q, y], [...p, y + 52]) }
      for (const k of [p, q]) rod([...k, foot], [...k, eave])
      rod([...p, eave], [...q, eave])
      for (const k of [p, q]) rod([...k, eave], [...c, eave + half])
    }
    // Above its neighbours a shaft shows its inner walls: half a cross.
    for (const [k, from] of [[NE, 75], [SE, 179], [SW, 127]]) for (let y = from; y < 283; y += 52) { rod([...k, y], [...c, y + 26]); rod([...c, y + 26], [...k, y + 52]) }
    loft(L.boc, 1, [[4, scaled([NW, NE, SE, SW], 1.045)], [foot, scaled([NW, NE, SE, SW], 1.045)]])
    const at = frame(...c, -14.5)
    for (const a of [-7.5, 7.5]) {
      const m = at(a, -5)
      bar(L.white, 0, [...m, 296], [...m, 316], 2.2)
      bar(L.white, 0, [...m, 316], [...m, 367], 1.7, 1.1)
      bar(L.white, 0, [...at(a, -5), 316], [...at(-a, -5), 303], 1.2)
    }
    bar(L.white, 0, [...at(-7.5, -5), 316], [...at(7.5, -5), 316], 1.4)
  }

  // ------------------------------------------------------------------------------------------------- Two and One IFC
  // The mapped outline, drawn in a little at each setback, then a crown of white fins that lean in over the roof.
  const ifc = (id, steps, crown, fins) => {
    const ring = outline(id), c = mean(ring)
    const s = []
    for (const [y, k] of steps) s.push([y, scaled(ring, k, c)])
    loft(L.ifc, 0, s)
    mass(ring, steps.at(-2)[0])
    for (const { p, along } of around(ring, fins, 0.5)) {
      const out = [p[0] - c[0], p[1] - c[1]]
      const w = 0.75, verts = []
      crown.forEach(([y, k, deep]) => {
        for (const [d, t] of [[k, -w], [k, w], [k - deep, w], [k - deep, -w]]) verts.push([c[0] + out[0] * d + along[0] * t, c[1] + out[1] * d + along[1] * t, y])
      })
      // Not convex along its length: segment by segment.
      for (let i = 0; i + 1 < crown.length; i++) hull(L.white, 1, verts.slice(i * 4, i * 4 + 8), BOX)
    }
  }
  seed = 23
  ifc('1103122766', [[27, 1], [286, 1], [287, 0.955], [336, 0.945], [337, 0.9], [366, 0.875], [381, 0.79], [390, 0.68]], [[352, 0.925, 0.05], [374, 0.89, 0.07], [390, 0.8, 0.09], [401, 0.66, 0.1], [406.9, 0.52, 0.08]], 44)
  seed = 24
  ifc('1103122978', [[31, 1], [148, 1], [149, 0.955], [174, 0.945], [175, 0.9], [186, 0.86], [193, 0.76]], [[166, 0.96, 0.05], [182, 0.92, 0.07], [194, 0.81, 0.09], [202.4, 0.66, 0.08]], 32)

  // ------------------------------------------------------------------------------------------------- HSBC
  // Three slabs side by side, stepped, hung from ladder masts by trusses two storeys deep; the ground is open under them.
  {
    seed = 31
    const at = frame(-613.4, -851.6, -15.4), W = 34, deep = 26.5, open = 14
    const slabs = [[9.4, deep, 151], [-9.4, 9.4, 172], [-deep, -9.4, 138]]
    for (const [b0, b1, top] of slabs) {
      box(L.hsbc, 0, at, -W + 9, W - 9, b0 + 0.8, b1 - 0.8, open, top)
      mass([at(-W, b0), at(W, b0), at(W, b1), at(-W, b1)], top)
      // The service towers at each end, in grey metal.
      for (const s of [-1, 1]) box(L.steel, 1, at, ...(s < 0 ? [-W, -W + 9] : [W - 9, W]), b0 + 1.6, b1 - 1.6, 2, top - (s < 0 ? 5 : 11))
    }
    const levels = [57, 92, 124, 151, 172]
    for (const [k, face] of [[0, 1], [2, -1]]) {
      const [b0, b1, top] = slabs[k], b = face > 0 ? b1 + 0.8 : b0 - 0.8
      for (const s of [-1, 1]) {
        const m = s * 18.5
        for (const d of [-2.1, 2.1]) bar(L.steel, 0, [...at(m + d, b), 2], [...at(m + d, b), top + 7], 1.5)
        for (let y = 8; y < top + 6; y += 7.8) bar(L.steel, 0, [...at(m - 2.1, b), y], [...at(m + 2.1, b), y], 1.1)
      }
      for (const y of levels) {
        if (y > top + 1) continue
        for (const s of [-1, 1])
          for (const drop of [0, 4.4]) {
            bar(L.steel, 0, [...at(s * 16.4, b), y + 6.5 - drop], [...at(0, b), y - 1.5 - drop], 1.45)
            bar(L.steel, 0, [...at(s * 20.6, b), y + 6.5 - drop], [...at(s * W, b), y - drop], 1.45)
          }
      }
      bar(L.steel, 0, [...at(0, b), open], [...at(0, b), top - 2], 0.9)
    }
    // The round deck on the tallest slab, and the maintenance cranes.
    const c = at(15, -2), disc = (r) => Array.from({ length: 20 }, (_, i) => [c[0] + r * Math.cos((i * Math.PI) / 10), c[1] + r * Math.sin((i * Math.PI) / 10)])
    loft(L.steel, 1, [[172, disc(8)], [175, disc(8)], [175.5, disc(12.5)], [179.6, disc(12.5)]])
    bar(L.steel, 0, [...at(-20, 8), 176], [...at(-9, 13), 177], 2)
    bar(L.steel, 0, [...at(-18.5, 9), 151], [...at(-18.5, 9), 177], 2.4)
  }

  // ------------------------------------------------------------------------------------------------- Convention and Exhibition Centre
  // The new wing on its island: a glass prow under shell roofs like a bird's back, a high one along the middle and two pairs
  // of wings beside it; then the older halls to the south, on whose roof the hotels stand.
  {
    seed = 41
    const ring = outline('1103124251')
    // a: east of the axis; b: south of the prow.
    const at = frame(775, -385, 178 + 180), P = (a, b) => at(a, -b)
    // The roof shells: across t = -1..1, back s = 0..1.
    const shell = (place, { long, half, crown, edge, lean, bow = 2.2 }, cols = 16, rows = 12) => {
      const lerp = (a, s) => { const x = s * (a.length - 1), i = Math.min(a.length - 2, Math.floor(x)); const f = x - i; return a[i] + (a[i + 1] - a[i]) * (f * f * (3 - 2 * f) * 0.5 + f * 0.5) }
      const grid = []
      for (let r = 0; r <= rows; r++) {
        const s = r / rows, row = []
        for (let c = 0; c <= cols; c++) {
          const t = (c / cols) * 2 - 1, arch = 1 - Math.abs(t) ** bow
          const w = lerp(half, s), y = lerp(edge, s) + (lerp(crown, s) - lerp(edge, s)) * arch
          const [a, b] = place(t * w, s * long - lean * arch * (1 - s) ** 2)
          row.push([...P(a, b), y])
        }
        grid.push(row)
      }
      sheet(L.shell, 0, grid, 1.7)
      return grid
    }
    // Glass under a shell's front: a bowed wall that follows its underside.
    const wall = (place, { half, crown, edge, bow = 2.2 }, set, y0, bulge) => {
      const n = 14, front = [], tops = []
      for (let i = 0; i <= n; i++) {
        const t = (i / n) * 2 - 1
        front.push(P(...place(t * half[0] * 0.93, set - bulge * (1 - t * t))))
        tops.push(edge[0] + (crown[0] - edge[0]) * (1 - Math.abs(t * 0.93) ** bow) - 2.4)
      }
      const back = [P(...place(half[1] * 0.8, set + 46)), P(...place(-half[1] * 0.8, set + 46))]
      const low = Math.min(crown[1], crown.at(-1)) - 4
      loft(L.hkcec, 0, [[y0, [...front, ...back]], [y0 + 1, [...front, ...back]]], { tops: [...tops, low, low] })
    }
    const turned = (a0, b0, deg) => { const c = Math.cos(deg * D), s = Math.sin(deg * D); return (a, b) => [a0 + a * c - b * s, b0 + a * s + b * c] }
    const main = { long: 178, half: [47, 43, 35, 28, 25, 23], crown: [69, 66, 59, 53, 51, 50], edge: [31, 36, 40, 42, 43, 43], lean: 15 }
    const straight = (a, b) => [a, b + 14]
    shell(straight, main, 22, 18)
    wall(straight, main, 16, 14, 10)
    for (const s of [-1, 1]) {
      const low = { long: 86, half: [33, 30, 24, 18], crown: [47, 48, 47, 44], edge: [26, 30, 34, 36], lean: 9 }
      const lowAt = turned(s * 60, 44, s * 34)
      shell(lowAt, low, 14, 10)
      wall(lowAt, low, 9, 12, 5)
      const high = { long: 74, half: [31, 28, 22, 16], crown: [57, 57, 54, 50], edge: [37, 40, 42, 43], lean: 8 }
      const highAt = turned(s * 52, 104, s * 58)
      shell(highAt, high, 14, 10)
      wall(highAt, high, 9, 26, 3)
    }
    // The terraces under the glass: the mapped outline, in steps.
    const north = ring.filter((p) => p[1] > -585), c = [776, -478]
    loft(L.hkcec, 1, [[1.6, north], [15, north], [15.5, scaled(north, 0.965, c)], [27, scaled(north, 0.955, c)]])
    mass(north, 27)
    mass([P(-46, 14), P(46, 14), P(26, 178), P(-26, 178)], 52)
    const south = [...ring.filter((p) => p[1] < -575)]
    loft(L.hkcec, 2, [[2, south], [54.7, south]])
    mass(south, 54.7)
  }

  // ------------------------------------------------------------------------------------------------- Central Plaza
  // A triangle with its corners cut, one of them toward the harbour; a glass pyramid in an open frame, and a needle.
  {
    seed = 47
    const c = [831, -878]
    const tri = (r, cut) => [90, 210, 330].flatMap((d) => {
      const turn = d - 2
      const v = [r * Math.cos(turn * D), r * Math.sin(turn * D)], t = [-Math.sin(turn * D), Math.cos(turn * D)]
      const inR = r - cut * 0.5 * Math.sqrt(3)
      return [-0.5, 0.5].map((s) => [c[0] + (v[0] / r) * inR + t[0] * cut * s, c[1] + (v[1] / r) * inR + t[1] * cut * s])
    })
    loft(L.plaza, 0, [[2, tri(46, 14)], [40, tri(46, 14)], [40.5, tri(43, 13)], [262, tri(43, 13)], [262.5, tri(39, 14)], [271, tri(39, 14)]])
    mass(tri(43, 13), 271)
    loft(L.plaza, 1, [[271, tri(31, 9)], [283, tri(31, 9)], [309, tri(3.4, 1.6)]])
    // The frame's three posts, leaning in to the needle's foot.
    for (const d of [90, 210, 330]) {
      const at = (r, y) => [c[0] + r * Math.cos((d - 2) * D), c[1] + r * Math.sin((d - 2) * D), y]
      for (const s of [-1, 1]) {
        const off = ([e, n, y]) => [e - s * 5 * Math.sin((d - 2) * D), n + s * 5 * Math.cos((d - 2) * D), y]
        bar(L.steel, 0, off(at(33, 271)), off(at(33, 286)), 1.5)
        bar(L.steel, 0, off(at(33, 286)), at(3, 311), 1.4)
      }
    }
    bar(L.steel, 0, [...c, 306], [...c, 331], 5, 3.4)
    bar(L.white, 0, [...c, 331], [...c, 379.4], 2, 0.9)
    // The podium the mapped outline shows around it.
    loft(L.plaza, 2, [[2, outline('1103126797')], [28, outline('1103126797')]])
  }

  // ------------------------------------------------------------------------------------------------- The Center
  // Two squares, one turned through half a right angle, on a base that stands on legs.
  {
    seed = 53
    const c = [-1109.6, -374.4], turn = -33.4
    const star = (r, dent) => Array.from({ length: 16 }, (_, i) => {
      const k = i % 2 ? dent : 1
      return [c[0] + r * k * Math.cos((turn + 45 + i * 22.5) * D), c[1] + r * k * Math.sin((turn + 45 + i * 22.5) * D)]
    })
    const dent = 0.7654 // where the two squares' sides cross
    loft(L.center, 1, [[5, star(29.6, 0.93)], [38, star(29.6, 0.93)]])
    loft(L.center, 0, [[38, star(29.7, dent)], [276, star(29.7, dent)], [276.5, star(24.5, dent)], [287, star(24.5, dent)], [287.5, star(18, dent)], [293, star(18, dent)], [298.3, star(8, dent)]])
    mass(star(29.7, dent), 280)
    bar(L.white, 0, [...c, 297], [...c, 318], 3.6, 2)
    bar(L.white, 0, [...c, 318], [...c, 346], 1.6, 0.9)
  }

  // ------------------------------------------------------------------------------------------------- Jardine House
  {
    seed = 59
    const ring = outline('1103124531')
    loft(L.jardine, 0, [[2, ring], [172.5, ring]])
    loft(L.jardine, 1, [[172.5, scaled(ring, 0.985)], [180.7, scaled(ring, 0.86)]])
    mass(ring, 175)
  }

  // ------------------------------------------------------------------------------------------------- Tamar
  // The Central Government Offices: two wings and the block that bridges them, a door left open to the north.
  {
    seed = 61
    const at = frame(-14, -812, -15.6)
    box(L.tamar, 0, at, -58, -26, -24, 24, 3, 125.1)
    box(L.tamar, 0, at, 24, 57, -24, 24, 3, 125.1)
    box(L.tamar, 0, at, -26, 24, -24, 24, 83, 125.1)
    mass([at(-58, -24), at(-26, -24), at(-26, 24), at(-58, 24)], 125)
    mass([at(24, -24), at(57, -24), at(57, 24), at(24, 24)], 125)
    // The council's high block, and its round chamber toward the water.
    const ring = outline('1810069946')
    const tall = ring.filter((p) => p[1] < -688), low = ring.filter((p) => p[1] >= -692)
    loft(L.legco, 0, [[4, tall], [83.3, tall]])
    loft(L.legco, 1, [[4, low], [24, low]])
    mass(tall, 83.3)
    mass(low, 24)
  }

  // ------------------------------------------------------------------------------------------------- Lippo Centre
  // Eight-sided towers with rooms that step out and in up their height, like koalas on a trunk.
  for (const [id, base, top, first] of [['1103127459', 15.2, 186, 0], ['1103127279', 15.2, 172.1, 1]]) {
    seed = 67 + first
    const full = outline(id), c = mean(around(full, 64).map((q) => q.p))
    // Eight even corners from the mapped outline's size.
    const r = 23, turn = 8
    const ring = (k) => Array.from({ length: 8 }, (_, i) => [c[0] + r * k * Math.cos((turn + 22.5 + i * 45) * D), c[1] + r * k * Math.sin((turn + 22.5 + i * 45) * D)])
    loft(L.lippo, 0, [[base, ring(0.84)], [top - 4, ring(0.84)], [top - 3.5, ring(0.7)], [top, ring(0.7)]])
    mass(ring(0.9), top - 4)
    const zones = 4, tall = (top - 4 - base - 14) / zones
    for (let z = 0; z < zones; z++)
      for (let f = 0; f < 8; f += 2) {
        const i = (f + z + first) % 8, A = ring(0.8), B = ring(1.06)
        const y0 = base + 12 + z * tall + (f % 4 ? 5 : 0), y1 = y0 + tall * 0.78
        loft(L.lippo, 0, [[y0, [A[i], B[i], B[(i + 1) % 8], A[(i + 1) % 8]]], [y1, [A[i], B[i], B[(i + 1) % 8], A[(i + 1) % 8]]]], { floor: true })
      }
  }

  // ------------------------------------------------------------------------------------------------- Hopewell Centre
  {
    seed = 71
    const c = [627.5, -1473], ring = (r) => Array.from({ length: 40 }, (_, i) => [c[0] + r * Math.cos((i * Math.PI) / 20), c[1] + r * Math.sin((i * Math.PI) / 20)])
    loft(L.hopewell, 0, [[54, ring(22.6)], [196, ring(22.6)]])
    loft(L.hopewell, 1, [[196, ring(21)], [201, ring(21)], [201.5, ring(24.4)], [208, ring(24.4)], [208.5, ring(17)], [218.9, ring(17)]])
    mass(ring(22.6), 205)
  }

  // ------------------------------------------------------------------------------------------------- The Henderson
  // Four curved volumes that swell and draw in, no two floors alike.
  {
    seed = 73
    const ring = outline('1910246290'), c = mean(ring)
    loft(L.henderson, 0, [[5, 0.9], [14, 0.9], [32, 0.97], [62, 1.02], [92, 0.99], [122, 1.02], [150, 0.98], [166, 0.88], [173.8, 0.74]].map(([y, k]) => [y, scaled(ring, k, c)]))
    mass(ring, 165)
  }

  // ------------------------------------------------------------------------------------------------- The barracks' tower
  {
    seed = 79
    const ring = outline('1103125735'), c = mean(ring)
    loft(L.pla, 0, [[26, 0.52], [33, 0.52], [43, 1], [104.6, 1]].map(([y, k]) => [y, scaled(ring, k, c)]))
    mass(ring, 104.6)
  }

  // ------------------------------------------------------------------------------------------------- The Central piers
  // Cream walls under pitched roofs of green sheet, on their mapped outlines; the Star Ferry's has the clock tower.
  {
    // A roof pitched along the outline's long side.
    const pier = (ring, wall, top) => {
      let best = null
      ring.forEach((p, i) => { const q = ring[(i + 1) % ring.length], d = Math.hypot(q[0] - p[0], q[1] - p[1]); if (!best || d > best.d) best = { d, k: [(q[0] - p[0]) / d, (q[1] - p[1]) / d] } })
      const { k } = best
      const A = ring.map((p) => p[0] * k[0] + p[1] * k[1]), B = ring.map((p) => -p[0] * k[1] + p[1] * k[0])
      const [a0, a1, b0, b1] = [Math.min(...A), Math.max(...A), Math.min(...B), Math.max(...B)]
      const at = (a, b) => [a * k[0] - b * k[1], a * k[1] + b * k[0]]
      const rect = [at(a0, b0), at(a1, b0), at(a1, b1), at(a0, b1)]
      loft(L.pierWall, 0, [[1.4, rect], [wall, rect]])
      mass(rect, wall + 1.5)
      const m = (b0 + b1) / 2, hip = Math.min((b1 - b0) / 2, (a1 - a0) / 5), o = 1.6
      const eave = [at(a0 - o, b0 - o), at(a1 + o, b0 - o), at(a1 + o, b1 + o), at(a0 - o, b1 + o)].map((p) => [...p, wall - 0.4])
      hull(L.pierRoof, 0, [...eave, [...at(a0 + hip, m), top], [...at(a1 - hip, m), top]], [[0, 1, 5, 4], [1, 2, 5], [2, 3, 4, 5], [3, 0, 4], [0, 1, 2, 3]])
      return at
    }
    seed = 83
    for (const [id, wall, top] of [['1103121430', 10.5, 14.8], ['1103121660', 11, 15.6], ['1103120788', 7.6, 11.1], ['1103120829', 7.6, 11.4], ['1103120897', 8.4, 12.9], ['1103121045', 8.4, 12.6], ['1103121206', 8.4, 12.6]]) pier(outline(id), wall, top)
    const at = frame(-456, -130, 67)
    box(L.pierWall, 0, at, -3.2, 3.2, -3.2, 3.2, 8, 24)
    const t = (r, y) => [at(-r, -r), at(r, -r), at(r, r), at(-r, r)].map((p) => [...p, y])
    hull(L.pierRoof, 0, [...t(4, 24), [...at(0, 0), 30]], [[0, 1, 4], [1, 2, 4], [2, 3, 4], [3, 0, 4], [0, 1, 2, 3]])
  }

  // ------------------------------------------------------------------------------------------------- The Observation Wheel
  // 60 m of white steel by the piers, facing the water. Its published coordinates; its cabins stand still.
  {
    seed = 89
    const at = frame(-393, -297, -20), hub = 34, R = 28.5, n = 28
    const on = (r, k, b) => [...at(r * Math.cos((k / n) * 2 * Math.PI), b), hub + r * Math.sin((k / n) * 2 * Math.PI)]
    for (const b of [-1.5, 1.5]) for (let k = 0; k < n; k++) bar(L.wheel, 0, on(R, k, b), on(R, k + 1, b), 1.05)
    for (let k = 0; k < n; k += 2) bar(L.wheel, 0, on(2, k, 0), on(R, k, 0), 0.62)
    for (let k = 0; k < n; k++) {
      const [e, nn, y] = on(R + 2, k, 0), c = frame(e, nn, -20)
      box(L.wheel, 1, c, -1.1, 1.1, -1.1, 1.1, y - 1.4, y + 1.1)
    }
    for (const b of [-5.5, 5.5]) for (const s of [-1, 1]) bar(L.wheel, 0, [...at(s * 15, b * 1.7), 3], [...at(0, b * 0.35), hub], 1.6, 1.2)
    bar(L.wheel, 0, [...at(0, -3), hub], [...at(0, 3), hub], 3.4)
  }

  return { solids, masses }
}
