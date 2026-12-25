// Hong Kong's buildings come from the Lands Department's Building layer (hong-kong.py), as levels above the sea and not as
// heights above the ground. A tower's base is there the top of its podium; a podium's, or a lone tower's, is the street.

import { DRESSED, REPLACED, landmarks } from './hong-kong-landmarks.mjs'
export { REPLACED, landmarks }
// The fourth byte of a solid's colour says what it is: 255 less 16 times its kind (KINDS), or, for a landmark, 150 less four
// times its number and its part (src/city/hongKong.js reads it back).
export const byteOf = (s) => (s.l ? 150 - s.l * 4 - s.sub : 255 - 16 * (s.kind ?? 0))
export const dressOf = (id) => { const d = DRESSED.get(id); return d ? { l: d[0], sub: d[1] } : {} }

const inside = (ring, u, v) => {
  let odd = false
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const [a, b] = ring[i], [c, d] = ring[j]
    if (b > v !== d > v && u < ((c - a) * (v - b)) / (d - b) + a) odd = !odd
  }
  return odd
}
export const within = (rings, u, v) => inside(rings[0], u, v) && !rings.slice(1).some((r) => inside(r, u, v))
const area = (ring) => {
  let a = 0
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) a += ring[j][0] * ring[i][1] - ring[i][0] * ring[j][1]
  return Math.abs(a / 2)
}
// Points along a ring, corners included, at most `step` metres apart: a long wall can cross a dip its corners miss.
export function along(ring, step = 12) {
  const out = []
  for (let i = 0; i < ring.length; i++) {
    const p = ring[i], q = ring[(i + 1) % ring.length]
    const n = Math.max(1, Math.ceil(Math.hypot(q[0] - p[0], q[1] - p[1]) / step))
    for (let k = 0; k < n; k++) out.push([p[0] + ((q[0] - p[0]) * k) / n, p[1] + ((q[1] - p[1]) * k) / n])
  }
  return out
}

// Where each solid stands. `solids`: { id, rings, level: [base, top], on: [ids below it] }. Roofs keep their measured level.
// The foot of a building on the ground goes a metre under the lowest ground along its walls; that of a tower goes to the
// top of what is under it, or to the ground where nothing of the sort is drawn.
export function stand(solids, ground) {
  const byId = new Map(solids.map((s) => [s.id, s]))
  const counts = { onPodium: 0, onGround: 0, hidden: 0, raised: 0 }
  const out = []
  for (const s of solids) {
    const spots = along(s.rings[0])
    const levels = spots.map(([u, v]) => ground(u, v))
    const [low, high] = [Math.min(...levels), Math.max(...levels)]
    let [base, top] = s.level
    // The ground here is a smoothed grid: a roof it would bury stands a storey clear of it.
    if (top < (low + high) / 2 + 3) {
      top = (low + high) / 2 + 3
      counts.raised++
    }
    const under = (s.on ?? []).map((id) => byId.get(id)).filter((p) => p && spots.filter(([u, v]) => within(p.rings, u, v)).length > spots.length * 0.4)
    const deck = under.length ? Math.max(...under.map((p) => p.level[1])) : null
    if (deck != null && deck > low && deck < top - 2) {
      base = Math.min(base, deck)
      counts.onPodium++
    } else {
      base = Math.min(base, low - 1)
      counts.onGround++
    }
    out.push({ ...s, base, top, ground: (low + high) / 2 })
  }
  // A podium that lies wholly inside the tower drawn over it would only flicker through its walls.
  return {
    counts,
    solids: out.filter((p) => {
      if (p.type !== 'Podium') return true
      const a = area(p.rings[0])
      const covered = out.some((t) => t !== p && t.type === 'Tower' && t.top >= p.top && t.base <= p.top + 0.5 && area(t.rings[0]) > a * 0.96 && along(p.rings[0], 20).every(([u, v]) => within(t.rings, u + (t.cu - u) * 0.02, v + (t.cv - v) * 0.02)))
      if (covered) counts.hidden++
      return !covered
    }),
  }
}

// What a building is, for its facade: the layer gives a name and a count of floors, and height over floors tells an office
// (4 m and more) from flats (3 m and less).
export const KINDS = { podium: 0, office: 1, flats: 2, slab: 3, low: 4, villa: 5 }
const HOME = /\b(COURT|MANSIONS?|GARDENS?|VILLAS?|TERRACE|APARTMENTS?|ESTATE|HEIGHTS|RESIDENCES?|LODGE|HOUSE|QUARTERS|DORMITORY|BLOCK [A-Z0-9]+|CLIFF|PEAK|VIEW|CREST|HARBOURSIDE|CULLINAN|SORRENTO|WATERFRONT|ARCH|MASTERPIECE)\b/i
const WORK = /\b(CENTRE|CENTER|COMMERCIAL|PLAZA|OFFICES?|BANK|HOTEL|INSURANCE|EXCHANGE|FINANC\w*|TRADE|INDUSTRIAL|FACTORY|HEADQUARTERS|GOVERNMENT|HOSPITAL|UNIVERSITY|TOWER \d|SQUARE|STUDIO)\b/i
export function kindOf({ type, name, num_floors: floors, size }, top, ground) {
  const high = top - ground
  if (type === 'Podium') return KINDS.podium
  if (type !== 'Tower') return KINDS.low
  const storey = floors > 3 ? high / floors : null
  const home = HOME.test(name ?? ''), work = WORK.test(name ?? '')
  if (high < 13) return ground > 60 ? KINDS.villa : KINDS.low
  if (work && !home && high > 45) return KINDS.office
  if (high > 78) return home || (storey && storey < 3.45) || size < 700 ? KINDS.flats : KINDS.office
  if (high > 45 && storey > 3.8 && !home) return KINDS.office
  return high < 24 && size > 900 ? KINDS.low : KINDS.slab
}
export { area }
