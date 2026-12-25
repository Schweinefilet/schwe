#!/usr/bin/env node
// A city's maquette for the site, from the Overture Maps extract scripts/models/fetch.py wrote
// (data/models/<city>-{buildings,water,infra}.json):
//
//   public/models/<city>.glb          every building and building part on the plinth, raised from its
//                                     outline to its mapped height with its mapped roof shape, and the
//                                     bridges as slabs. COLOR_0: r = ambient occlusion baked per vertex,
//                                     g = a per-building random number (the night windows' seed),
//                                     b = what it does after dark (1 windows, 0.5 floodlit, 0 neither).
//   public/models/<city>-ground.png   the plinth's top, one texel per two grid cells each way: r = ambient
//                                     occlusion on the ground, g = water, b = the avenues (Tokyo): the
//                                     distance to the kerb, 16 m to the full range, half on the kerb.
//
// The model's frame: metres, x east, y up, z south, about the city's centre in src/content/models.json.
// The plinth is that file's rectangle (halfLength along axisBearing, halfWidth across); a building is on
// it when its outline's centre is.
//
// Heights: the mapped height, else (Tokyo) PLATEAU's survey (plateau.py), else mapped floors x FLOOR_M, else the median of the city's known heights
// (a model needs some height for a building nobody has measured; the README of the data says which).
// OpenStreetMap's Simple 3D Buildings rule: an outline with parts is drawn by its parts alone.
//
//   node scripts/models/build.mjs --city new-york

import { readFile, writeFile, mkdir } from 'node:fs/promises'
import zlib from 'node:zlib'
import { Document, NodeIO } from '@gltf-transform/core'
import { EXTMeshoptCompression, KHRMeshQuantization } from '@gltf-transform/extensions'
import { meshopt, quantize, reorder } from '@gltf-transform/functions'
import { MeshoptEncoder } from 'meshoptimizer'
import { Earcut } from 'three/src/extras/Earcut.js'

const arg = (name, fallback = null) => {
  const i = process.argv.indexOf(`--${name}`)
  return i >= 0 ? process.argv[i + 1] : fallback
}
const CITY = arg('city')
const SPECS = JSON.parse(await readFile(new URL('../../src/content/models.json', import.meta.url), 'utf8'))
const spec = SPECS[CITY]
if (!spec) {
  console.error(`usage: node scripts/models/build.mjs --city <${Object.keys(SPECS).join('|')}>`)
  process.exit(1)
}

const RAD = Math.PI / 180
const FLOOR_M = 3.2
const MIN_AREA = 8 // m²: sheds and kiosks below this are left off
const SIMPLIFY_M = 0.4
const WATER_DROP = 5 // the water's surface below the land, for the ground's occlusion at the quays
const TALL = 50 // walls taller than this get a ring of vertices at MID, so the street's shade stays low
const MID = 22
const BRIDGE = { top: 9, thick: 2.5 } // bridge outlines carry no height: a deck this far above the plinth
const [LAT0, LON0] = spec.center
const L = spec.halfLength
const W = spec.halfWidth
const BETA = spec.axisBearing * RAD
const CELL = Math.max(2, (2 * L) / 4096) // the ground map's long side stays within a phone's texture size
const GW = Math.round((2 * L) / CELL)
const GH = Math.round((2 * W) / CELL)

// lon/lat → the plinth's frame: u along its axis, v to the right of it, metres from the centre.
const M_LAT = 110540
const M_LON = 111320 * Math.cos(LAT0 * RAD)
const sinB = Math.sin(BETA)
const cosB = Math.cos(BETA)
const toUV = ([lon, lat]) => {
  const e = (lon - LON0) * M_LON
  const n = (lat - LAT0) * M_LAT
  return [e * sinB + n * cosB, e * cosB - n * sinB]
}
// The plinth's frame → the model's (x east, z south).
const toXZ = (u, v) => [u * sinB + v * cosB, -(u * cosB - v * sinB)]

const load = async (kind) => JSON.parse(await readFile(new URL(`../../data/models/${CITY}-${kind}.json`, import.meta.url), 'utf8'))
const mecca = CITY === 'mecca'
// Hong Kong's buildings and their levels are the Lands Department's (hong-kong.py), not Overture's.
const lands = CITY === 'hong-kong' ? await import('./hong-kong.mjs') : null
const { keepBuilding, surfaceRoad } = await import('./mecca.mjs')
const relief = mecca || lands || CITY === 'sydney' ? zlib.gunzipSync(await readFile(new URL(`./${CITY}-relief.gz`, import.meta.url))) : null
const { GRADED, graded, terrain } = await import('../../src/city/relief.js')
const groundLevel = GRADED[CITY] ? graded(new Int16Array(Uint8Array.from(relief).buffer), GRADED[CITY]) : relief ? terrain(relief) : () => 0
const [sourceBuildings, rawWater, rawInfra] = await Promise.all([load(lands ? 'lands' : 'buildings'), load('water'), load('infra')])

// ---------------------------------------------------------------------------------------------------
// Outlines
const rawBuildings = mecca ? sourceBuildings.filter(keepBuilding) : sourceBuildings

const polygonsOf = (g) => (g.type === 'Polygon' ? [g.coordinates] : g.type === 'MultiPolygon' ? g.coordinates : [])

function signedArea(ring) {
  let a = 0
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) a += ring[j][0] * ring[i][1] - ring[i][0] * ring[j][1]
  return a / 2
}

function centroid(ring) {
  let x = 0
  let y = 0
  let a = 0
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const f = ring[j][0] * ring[i][1] - ring[i][0] * ring[j][1]
    x += (ring[j][0] + ring[i][0]) * f
    y += (ring[j][1] + ring[i][1]) * f
    a += f
  }
  return Math.abs(a) < 1e-9 ? ring[0] : [x / (3 * a), y / (3 * a)]
}

// Douglas-Peucker on a closed ring (first point not repeated).
function simplify(ring, tol) {
  if (ring.length <= 4) return ring
  const keep = new Uint8Array(ring.length)
  // Anchor on the two points farthest apart-ish: the first and the one farthest from it.
  let far = 0
  let best = -1
  for (let i = 1; i < ring.length; i++) {
    const d = (ring[i][0] - ring[0][0]) ** 2 + (ring[i][1] - ring[0][1]) ** 2
    if (d > best) {
      best = d
      far = i
    }
  }
  keep[0] = keep[far] = 1
  const walk = (a, b) => {
    // a → b going forward round the ring
    const n = ring.length
    const [ax, ay] = ring[a]
    const [bx, by] = ring[b % n]
    const dx = bx - ax
    const dy = by - ay
    const len = Math.hypot(dx, dy) || 1e-9
    let worst = -1
    let at = -1
    for (let i = a + 1; i < b; i++) {
      const p = ring[i % n]
      const d = Math.abs((p[0] - ax) * dy - (p[1] - ay) * dx) / len
      if (d > worst) {
        worst = d
        at = i
      }
    }
    if (worst > tol) {
      keep[at % n] = 1
      walk(a, at)
      walk(at, b)
    }
  }
  walk(0, far)
  walk(far, ring.length)
  const out = ring.filter((_, i) => keep[i])
  return out.length >= 3 ? out : ring
}

// A GeoJSON polygon → rings in the plinth's frame: outer counter-clockwise, holes clockwise, closed
// points dropped, simplified. Null when it is too small to draw.
function prepare(poly, minArea = MIN_AREA) {
  const rings = []
  for (let k = 0; k < poly.length; k++) {
    let ring = poly[k].map(toUV)
    if (ring.length > 1 && Math.hypot(ring[0][0] - ring.at(-1)[0], ring[0][1] - ring.at(-1)[1]) < 1e-6) ring = ring.slice(0, -1)
    ring = ring.filter((p, i) => i === 0 || Math.hypot(p[0] - ring[i - 1][0], p[1] - ring[i - 1][1]) > 0.05)
    if (ring.length < 3) {
      if (k === 0) return null
      continue
    }
    ring = simplify(ring, SIMPLIFY_M)
    const a = signedArea(ring)
    if (k === 0 && Math.abs(a) < minArea) return null
    if (k > 0 && Math.abs(a) < 4) continue
    if (a > 0 !== (k === 0)) ring.reverse()
    rings.push(ring)
  }
  return rings.length ? rings : null
}

const onPlinth = ([u, v], margin = 12) => Math.abs(u) <= L - margin && Math.abs(v) <= W - margin

// ---------------------------------------------------------------------------------------------------
// The height field: the ground map's grid, each cell the top of what stands on it

const field = new Float32Array(GW * GH)
const water = new Uint8Array(GW * GH)
const gx = (u) => (u + L) / CELL
const gy = (v) => (v + W) / CELL

// Even-odd scanline fill of rings (plinth frame) over the grid.
function fill(rings, each) {
  let lo = Infinity
  let hi = -Infinity
  for (const ring of rings)
    for (const p of ring) {
      lo = Math.min(lo, gy(p[1]))
      hi = Math.max(hi, gy(p[1]))
    }
  const y0 = Math.max(0, Math.floor(lo))
  const y1 = Math.min(GH - 1, Math.ceil(hi))
  const xs = []
  for (let y = y0; y <= y1; y++) {
    const yc = y + 0.5
    xs.length = 0
    for (const ring of rings)
      for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
        const ya = gy(ring[j][1])
        const yb = gy(ring[i][1])
        if (ya <= yc === yb <= yc) continue
        const xa = gx(ring[j][0])
        const xb = gx(ring[i][0])
        xs.push(xa + ((yc - ya) / (yb - ya)) * (xb - xa))
      }
    xs.sort((a, b) => a - b)
    for (let k = 0; k + 1 < xs.length; k += 2) {
      const x0 = Math.max(0, Math.ceil(xs[k] - 0.5))
      const x1 = Math.min(GW - 1, Math.floor(xs[k + 1] - 0.5))
      for (let x = x0; x <= x1; x++) each(y * GW + x)
    }
  }
}

for (const w of rawWater) {
  if (w.subtype === 'human_made' || w.class === 'swimming_pool' || w.class === 'wastewater' || w.class === 'fountain') continue
  for (const poly of polygonsOf(w.geometry)) {
    const rings = prepare(poly, 400)
    if (rings) fill(rings, (i) => (water[i] = 1))
  }
}
const piers = []
const bridges = []
for (const f of rawInfra) {
  for (const poly of polygonsOf(f.geometry)) {
    const rings = prepare(poly, 30)
    if (!rings) continue
    if (f.subtype === 'pier') {
      piers.push(rings)
      fill(rings, (i) => (water[i] = 0))
    } else if (f.class !== 'bridge_support') bridges.push(rings)
  }
}
for (let i = 0; i < field.length; i++) field[i] = water[i] ? -WATER_DROP : 0

// ---------------------------------------------------------------------------------------------------
// Buildings: which to draw, how tall

// Tokyo's surveyed heights (plateau.py), for the buildings the map has none for: {id: metres}.
const survey = mecca ? await load('residual') : CITY === 'tokyo' ? await load('plateau') : {}
// Many of Sydney's heights are modelled estimates that contradict the same building's mapped floors (a
// 15-storey block at 12.5 m). Under two metres a storey, over four or more, the two cannot both be true: the
// floors were counted by a person, so they decide.
const contradicted = (b) => (mecca || CITY === 'sydney') && b.num_floors >= 4 && b.height < b.num_floors * 2
const heightOf = (b) => (contradicted(b) ? null : b.height) ?? survey[b.id] ?? (b.num_floors ? b.num_floors * FLOOR_M + (b.roof_height ?? 0) : null)
const known = rawBuildings.map(heightOf).filter((h) => h > 0).sort((a, b) => a - b)
const MEDIAN = known[known.length >> 1]
// Tokyo takes the finer grain context.mjs already uses: the median of the mapped heights in the building's
// own 1 km cell (25 or more of them), else the city's. The model and its surroundings then agree at the edge.
const firstXZ = (g) => {
  let c = g.coordinates
  while (Array.isArray(c[0])) c = c[0]
  return [(c[0] - LON0) * M_LON, -(c[1] - LAT0) * M_LAT]
}
const cellOf = (b) => firstXZ(b.geometry).map((v) => Math.floor(v / 1000)).join()
const cellKnown = new Map()
if (mecca || CITY === 'tokyo' || CITY === 'sydney')
  for (const b of rawBuildings) {
    const h = heightOf(b)
    if (!(h > 0)) continue
    const k = cellOf(b)
    if (!cellKnown.has(k)) cellKnown.set(k, [])
    cellKnown.get(k).push(h)
  }
const cellMedian = new Map([...cellKnown].filter(([, v]) => v.length >= 25).map(([k, v]) => [k, v.sort((a, b) => a - b)[v.length >> 1]]))

function hash01(str) {
  let h = 2166136261
  for (let i = 0; i < str.length; i++) h = Math.imul(h ^ str.charCodeAt(i), 16777619)
  return ((h >>> 0) % 251) / 250
}

// After dark: 1 a building with windows, 0.5 a structure that is floodlit instead (models.json `floodlit`,
// by name: the Eiffel Tower), 0 one with neither (`unlit`, and every bridge).
const nameById = new Map(rawBuildings.filter((b) => b.name).map((b) => [b.id, b.name]))
const FLOODLIT = new Set(spec.floodlit ?? [])
const UNLIT = new Set(spec.unlit ?? [])
const litOf = (b) => {
  const names = [b.name, nameById.get(b.building_id)]
  return names.some((n) => FLOODLIT.has(n)) ? 0.5 : names.some((n) => UNLIT.has(n)) ? 0 : 1
}

// In Sydney the roof parts have no heights and the pylon parents include solid
// 89 m walls across the roadway. Both renderers use the same open replacements.
const replaced = new Set(['Sydney Opera House', 'Sydney Harbour Bridge - North Pylons', 'Sydney Harbour Bridge - South Pylons'])
// Three canopies mapped along the podium's west wall, without heights: the median would stand brick blocks there.
const CANOPIES = new Set(['00f82aab-8674-49a5-820b-f01120a9cb7c', '26399fc7-363b-4c29-915f-f42184c77c3e', 'a40c751d-22af-4eb4-90d8-421864a54b5a'])
let solids = []
let assumed = 0, local = 0, mapped = 0, surveyed = 0, floors = 0, inWater = 0, overruled = 0
// Sydney: an outline whose parts all lack heights would vanish (the rule below draws its parts alone). Those
// stand whole instead.
const drawnParts = new Set(rawBuildings.filter((b) => b.kind === 'building_part' && heightOf(b) > 0).map((b) => b.building_id))
for (const b of lands ? [] : rawBuildings) {
  if (CITY === 'sydney' && (CANOPIES.has(b.id) || replaced.has(nameById.get(b.building_id ?? b.id)))) continue
  if (b.kind === 'building' && b.has_parts && ((!mecca && CITY !== 'sydney') || drawnParts.has(b.id))) continue
  let top = heightOf(b)
  if (!(top > 0)) {
    // A part without a height takes nothing from us: only whole buildings get the median.
    if (b.kind === 'building_part') continue
    top = cellMedian.get(cellOf(b)) ?? MEDIAN
  }
  const base = Math.max(0, b.min_height ?? (b.min_floor ? b.min_floor * FLOOR_M : 0))
  if (top - base < 0.3) continue
  for (const poly of polygonsOf(b.geometry)) {
    const rings = prepare(poly)
    if (!rings || !onPlinth(centroid(rings[0]))) continue
    if (mecca || CITY === 'tokyo' || CITY === 'sydney') {
      const [u, v] = centroid(rings[0])
      if (water[Math.floor(gy(v)) * GW + Math.floor(gx(u))]) {
        inWater++
        continue
      }
    }
    if (!(heightOf(b) > 0)) cellMedian.has(cellOf(b)) ? local++ : assumed++
    else if (contradicted(b)) overruled++
    else if (b.height != null) mapped++
    else if (survey[b.id]) surveyed++
    else floors++
    const level = groundLevel(...centroid(rings[0]))
    // Extend the foundation down the slope without tilting the roof.
    const foot = mecca && !base ? Math.min(level,...rings[0].map(p => groundLevel(...p)))-1 : level && !base ? rings[0].reduce((lo, p) => Math.min(lo, groundLevel(...p)), level) : level
    solids.push({
      rings,
      base: base + foot,
      top: top + level,
      height: top,
      shape: b.roof_shape ?? 'flat',
      roofH: b.roof_height ?? null,
      direction: b.roof_direction ?? null,
      orientation: b.roof_orientation ?? null,
      seed: hash01(b.building_id ?? b.id),
      lit: litOf(b),
    })
  }
}
let landsCounts = null
if (lands) {
  const structures = []
  let canopies = 0, byHand = 0
  for (const b of rawBuildings) {
    const rings = prepare(b.geometry.coordinates)
    if (!rings || !onPlinth(centroid(rings[0]))) continue
    if (lands.REPLACED.has(b.id)) byHand++
    // Canopies and shelters mostly, with neither a level nor a count of floors: a city's median would stand a block there.
    else if (!b.level && !b.num_floors) canopies++
    else {
      const [cu, cv] = centroid(rings[0])
      if (b.level) mapped++
      else floors++
      const level = b.level ?? [groundLevel(cu, cv), groundLevel(cu, cv) + b.num_floors * FLOOR_M]
      structures.push({ ...b, rings, level, cu, cv, size: lands.area(rings[0]) })
    }
  }
  const stood = lands.stand(structures, groundLevel)
  landsCounts = { ...stood.counts, canopies, byHand }
  solids = stood.solids.map((s) => ({ rings: s.rings, base: s.base, top: s.top, height: s.top - s.ground, shape: 'flat', roofH: null, direction: null, orientation: null, seed: hash01(s.id), lit: 1, kind: lands.kindOf(s, s.top, s.ground), ...lands.dressOf(s.id) }))
  console.log('Hong Kong', landsCounts, 'kinds', Object.fromEntries(Object.entries(lands.KINDS).map(([k, v]) => [k, solids.filter((s) => s.kind === v).length])))
}
// Hong Kong's landmarks (hong-kong-landmarks.mjs): closed meshes, and the plain masses that stand for them in the height field.
const handMade = lands?.landmarks(
  (id) => prepare(rawBuildings.find((b) => b.id === id).geometry.coordinates)[0].map(([u, v]) => [u, -v]),
  (ring) => { const t = triangulate([ring]); return Array.from({ length: t.length / 3 }, (_, i) => [t[i * 3], t[i * 3 + 1], t[i * 3 + 2]]) }
)
for (const m of handMade?.masses ?? [])
  fill([m.ring.map(([e, n]) => [e, -n])], (i) => {
    if (m.top > field[i]) field[i] = m.top
  })
for (const s of solids) {
  const eave = s.shape === 'flat' ? s.top : s.top - (s.roofH ?? 0) / 2
  fill(s.rings, (i) => {
    if (eave > field[i]) field[i] = eave
  })
}

// ---------------------------------------------------------------------------------------------------
// Ambient occlusion from the height field: how much sky a point sees, 0..1

const STEPS = [2.5, 5, 10, 20, 40, 80]
const heightAt = (u, v) => {
  const x = Math.floor(gx(u))
  const y = Math.floor(gy(v))
  return x < 0 || y < 0 || x >= GW || y >= GH ? 0 : field[y * GW + x]
}
const RING8 = [...Array(8).keys()].map((k) => [Math.cos((k * Math.PI) / 4 + 0.2), Math.sin((k * Math.PI) / 4 + 0.2)])
const FAN = [-70, -45, -22, 0, 22, 45, 70].map((d) => d * RAD)

function skyOver(u, v, h, dirs) {
  let sum = 0
  for (const [dx, dy] of dirs) {
    let tan = 0
    for (const d of STEPS) {
      const t = (heightAt(u + dx * d, v + dy * d) - h) / d
      if (t > tan) tan = t
    }
    sum += 1 - tan / Math.sqrt(1 + tan * tan)
  }
  return sum / dirs.length
}
// At a wall: the half of the sky its outward normal (nx, ny) faces.
function skyAtWall(u, v, h, nx, ny) {
  const dirs = FAN.map((a) => [nx * Math.cos(a) - ny * Math.sin(a), nx * Math.sin(a) + ny * Math.cos(a)])
  return skyOver(u + nx * 1.6, v + ny * 1.6, h, dirs)
}

// ---------------------------------------------------------------------------------------------------
// Mesh

const pos = []
const col = []
const idx = []
let vcount = 0
let lit = 1 // the solid being built
let kindByte = 255 // and, in Hong Kong, what kind of building it is (hong-kong.mjs)
function vert(u, v, h, ao, seed) {
  const [x, z] = toXZ(u, v)
  pos.push(x, h, z)
  col.push(Math.round(Math.min(1, Math.max(0, ao)) * 255), Math.round(seed * 255), Math.round(lit * 255), kindByte)
  return vcount++
}
const tri = (a, b, c) => a !== b && b !== c && a !== c && idx.push(a, b, c)
// In the plinth's frame a counter-clockwise ring seen from above has its outside to the right of travel;
// the model's z points south, which the triangle order below accounts for.
const quad = (a, b, c, d) => {
  tri(a, b, c)
  tri(a, c, d)
}

// Outward normals at a ring's corners (the mean of its two edges'), for where to sample the sky.
function cornerNormals(ring) {
  const n = ring.length
  const edge = ring.map((p, i) => {
    const q = ring[(i + 1) % n]
    const dx = q[0] - p[0]
    const dy = q[1] - p[1]
    const len = Math.hypot(dx, dy) || 1
    return [dy / len, -dx / len]
  })
  return ring.map((_, i) => {
    const a = edge[(i + n - 1) % n]
    const b = edge[i]
    const x = a[0] + b[0]
    const y = a[1] + b[1]
    const len = Math.hypot(x, y)
    return len < 1e-3 ? b : [x / len, y / len]
  })
}

function triangulate(rings) {
  const flat = []
  const holes = []
  for (let k = 0; k < rings.length; k++) {
    if (k > 0) holes.push(flat.length / 2)
    for (const p of rings[k]) flat.push(p[0], p[1])
  }
  return Earcut.triangulate(flat, holes, 2)
}

// The minimum-area bounding rectangle of a ring: centre, long axis, half extents.
function orientedBox(ring) {
  let best = null
  for (let i = 0; i < ring.length; i++) {
    const p = ring[i]
    const q = ring[(i + 1) % ring.length]
    const len = Math.hypot(q[0] - p[0], q[1] - p[1])
    if (len < 0.5) continue
    const ax = (q[0] - p[0]) / len
    const ay = (q[1] - p[1]) / len
    let a0 = Infinity
    let a1 = -Infinity
    let b0 = Infinity
    let b1 = -Infinity
    for (const r of ring) {
      const a = r[0] * ax + r[1] * ay
      const b = -r[0] * ay + r[1] * ax
      a0 = Math.min(a0, a)
      a1 = Math.max(a1, a)
      b0 = Math.min(b0, b)
      b1 = Math.max(b1, b)
    }
    const area = (a1 - a0) * (b1 - b0)
    if (!best || area < best.area) best = { area, ax, ay, a: (a0 + a1) / 2, b: (b0 + b1) / 2, ha: (a1 - a0) / 2, hb: (b1 - b0) / 2 }
  }
  if (!best) return null
  const c = [best.a * best.ax - best.b * best.ay, best.a * best.ay + best.b * best.ax]
  return best.ha >= best.hb
    ? { c, axis: [best.ax, best.ay], half: best.ha, across: best.hb }
    : { c, axis: [-best.ay, best.ax], half: best.hb, across: best.ha }
}

const RIDGED = new Set(['gabled', 'hipped', 'half_hipped', 'gambrel', 'saltbox', 'mansard', 'round'])
const POINTED = new Set(['pyramidal', 'cone', 'dome', 'onion'])

function addSolid(s) {
  lit = s.lit ?? 1
  if (lands) kindByte = lands.byteOf(s)
  const { rings, base, top, seed } = s
  const outer = rings[0]
  let shape = s.shape
  const simple = rings.length === 1
  if ((RIDGED.has(shape) || POINTED.has(shape)) && !simple) shape = 'flat'
  if (RIDGED.has(shape) && outer.length > 16) shape = 'flat'
  let roofH = s.roofH
  if (shape !== 'flat' && roofH == null) {
    const box = orientedBox(outer)
    roofH = Math.min(top - base, shape === 'skillion' ? 0 : (box?.across ?? 3) * (POINTED.has(shape) ? 1 : 0.6))
  }
  if (shape === 'skillion' && (s.direction == null || !roofH)) shape = 'flat'
  if (shape === 'flat') roofH = 0
  roofH = Math.min(roofH, top - base)
  const eave = top - roofH

  // Each eave vertex's height: level, or for a skillion falling along its direction.
  let eaveAt = () => eave
  if (shape === 'skillion') {
    // roof:direction is the compass bearing the roof faces (falls toward).
    const d = s.direction * RAD
    const e = Math.sin(d)
    const n = Math.cos(d)
    const du = e * sinB + n * cosB
    const dv = e * cosB - n * sinB
    let lo = Infinity
    let hi = -Infinity
    for (const p of outer) {
      const t = p[0] * du + p[1] * dv
      lo = Math.min(lo, t)
      hi = Math.max(hi, t)
    }
    eaveAt = (p) => top - roofH * ((p[0] * du + p[1] * dv - lo) / (hi - lo || 1))
  }

  const topIdx = []
  const botIdx = []
  for (const ring of rings) {
    const normals = cornerNormals(ring)
    const n = ring.length
    const bot = []
    const mid = []
    const up = []
    const tall = eave - base > TALL
    for (let i = 0; i < n; i++) {
      const [u, v] = ring[i]
      const [nx, ny] = normals[i]
      const h = Math.max(base + 0.01, eaveAt(ring[i]))
      bot.push(vert(u, v, base, skyAtWall(u, v, base + 1, nx, ny), seed))
      if (tall) mid.push(vert(u, v, base + MID, skyAtWall(u, v, base + MID, nx, ny), seed))
      // Not below 0.45 at the top: a part nested inside a taller outline would otherwise bake a black roof.
      up.push(vert(u, v, h, Math.max(0.45, skyAtWall(u, v, h, nx, ny)), seed))
    }
    for (let i = 0; i < n; i++) {
      const j = (i + 1) % n
      if (tall) {
        quad(bot[i], mid[i], mid[j], bot[j])
        quad(mid[i], up[i], up[j], mid[j])
      } else quad(bot[i], up[i], up[j], bot[j])
    }
    topIdx.push(...up)
    botIdx.push(...bot)
  }

  // An overhang's underside (a part that starts above the ground).
  if (base > 0.5) {
    const t = triangulate(rings)
    for (let i = 0; i < t.length; i += 3) tri(botIdx[t[i]], botIdx[t[i + 1]], botIdx[t[i + 2]])
  }

  const n = outer.length
  // A roof's own points look out from above whatever the height field holds there (their own building's
  // eave included), or a dome inside its drum would bake black.
  const roofSky = (u, v, h) => skyOver(u, v, Math.max(h, heightAt(u, v)) + 0.5, RING8)
  if (shape === 'flat' || shape === 'skillion') {
    const t = triangulate(rings)
    for (let i = 0; i < t.length; i += 3) tri(topIdx[t[i]], topIdx[t[i + 2]], topIdx[t[i + 1]])
    return
  }
  if (POINTED.has(shape)) {
    const [cu, cv] = centroid(outer)
    // Rings from the eave to the apex: straight for a pyramid, a quarter circle for a dome, a bulb for an onion.
    const profile =
      shape === 'dome'
        ? [1, 2, 3, 4, 5].map((k) => [Math.cos((k / 6) * 90 * RAD), Math.sin((k / 6) * 90 * RAD)])
        : shape === 'onion'
          ? [[1.18, 0.18], [1.12, 0.36], [0.8, 0.55], [0.4, 0.72], [0.14, 0.86]]
          : []
    let prev = topIdx
    for (const [r, t] of profile) {
      const h = eave + roofH * t
      const ring = outer.map(([u, v]) => {
        const pu = cu + (u - cu) * r
        const pv = cv + (v - cv) * r
        return vert(pu, pv, h, roofSky(pu, pv, h), seed)
      })
      for (let i = 0; i < n; i++) quad(prev[i], ring[i], ring[(i + 1) % n], prev[(i + 1) % n])
      prev = ring
    }
    const apex = vert(cu, cv, top, roofSky(cu, cv, top), seed)
    for (let i = 0; i < n; i++) tri(prev[i], apex, prev[(i + 1) % n])
    return
  }
  // Ridged roofs: every eave vertex rises to its nearest point on the ridge, a line along the outline's
  // long side (or across it, when mapped so). A hipped roof's ridge stops short of the ends; a gabled
  // one's runs through, which stands its end walls up as gables.
  const box = orientedBox(outer)
  if (!box) return
  let { axis, half, across } = box
  if (s.orientation === 'across') {
    axis = [-axis[1], axis[0]]
    ;[half, across] = [across, half]
  }
  const ridgeHalf = shape === 'hipped' || shape === 'mansard' ? Math.max(0, half - across) : shape === 'half_hipped' ? Math.max(0, half - across / 2) : half
  const onRidge = ([u, v]) => {
    const t = Math.min(ridgeHalf, Math.max(-ridgeHalf, (u - box.c[0]) * axis[0] + (v - box.c[1]) * axis[1]))
    return [box.c[0] + axis[0] * t, box.c[1] + axis[1] * t]
  }
  if (shape === 'mansard') {
    // Steep sides to a flat top a third of the way in.
    const inner = outer.map((p) => {
      const r = onRidge(p)
      return [p[0] + (r[0] - p[0]) * 0.3, p[1] + (r[1] - p[1]) * 0.3]
    })
    const ring = inner.map(([u, v]) => vert(u, v, top, roofSky(u, v, top), seed))
    for (let i = 0; i < n; i++) quad(topIdx[i], ring[i], ring[(i + 1) % n], topIdx[(i + 1) % n])
    const t = triangulate([inner])
    for (let i = 0; i < t.length; i += 3) tri(ring[t[i]], ring[t[i + 2]], ring[t[i + 1]])
    return
  }
  const ridge = outer.map((p) => {
    const [u, v] = onRidge(p)
    return vert(u, v, top, roofSky(u, v, top), seed)
  })
  const same = (i, j) => {
    const a = onRidge(outer[i])
    const b = onRidge(outer[j])
    return Math.hypot(a[0] - b[0], a[1] - b[1]) < 0.05
  }
  for (let i = 0; i < n; i++) {
    const j = (i + 1) % n
    if (same(i, j)) tri(topIdx[i], ridge[i], topIdx[j])
    else quad(topIdx[i], ridge[i], ridge[j], topIdx[j])
  }
}

for (const s of solids) addSolid(s)
// Each corner of a landmark sees the sky from the side its faces look to.
function addMesh({ l, sub, seed, verts, tris }) {
  lit = 1
  kindByte = lands.byteOf({ l, sub })
  const out = verts.map(() => [0, 0, 0])
  for (const [a, b, c] of tris) {
    const [p, q, r] = [verts[a], verts[b], verts[c]]
    const s = [q[0] - p[0], q[1] - p[1], q[2] - p[2]], t = [r[0] - p[0], r[1] - p[1], r[2] - p[2]]
    const n = [s[1] * t[2] - s[2] * t[1], s[2] * t[0] - s[0] * t[2], s[0] * t[1] - s[1] * t[0]]
    for (const i of [a, b, c]) n.forEach((x, k) => (out[i][k] += x))
  }
  const at = verts.map(([x, y, z], i) => {
    const [nx, ny, nz] = out[i], flat = Math.hypot(nx, nz), up = ny / (Math.hypot(flat, ny) || 1)
    const wall = flat > 1e-6 ? skyAtWall(x, z, y, nx / flat, nz / flat) : 1
    const roof = skyOver(x, z, Math.max(y, heightAt(x, z)) + 0.5, RING8)
    const sky = up > 0 ? wall + (roof - wall) * up : wall * (1 + up * 0.6)
    return vert(x, z, y, Math.max(0.4, sky), seed)
  })
  for (const [a, b, c] of tris) tri(at[a], at[b], at[c])
}
for (const s of handMade?.solids ?? []) addMesh(s)
const buildingTris = idx.length / 3

// Bridges: their outlines as decks. Only those over water or wider than a footbridge read at this scale.
if (CITY === 'sydney' || lands) {
  const heights = solids.map(s => s.height).sort((a,b) => a-b)
  console.log(spec.name, 'heights p10/50/90/99/max', [0.1,0.5,0.9,0.99,1].map(p => heights[Math.floor(p*(heights.length-1))]))
  // Quay edges need a visible thickness above the water, including in plaster.
  for (const rings of piers) {
    if (onPlinth(centroid(rings[0]))) addSolid({ rings, base: 0, top: 1.6, shape: 'flat', seed: 0, lit: 0 })
  }
}
let bridgeCount = 0
for (const rings of bridges) {
  // Hong Kong's are the flyovers and footbridges between its buildings, at levels nobody mapped.
  if (lands) break
  if (!onPlinth(centroid(rings[0]), 4) || Math.abs(signedArea(rings[0])) < 150) continue
  const level = groundLevel(...centroid(rings[0]))
  addSolid({ rings, base: level + BRIDGE.top - BRIDGE.thick, top: level + BRIDGE.top, shape: 'flat', seed: 0, lit: 0 })
  bridgeCount++
}

// ---------------------------------------------------------------------------------------------------
// The ground map

const AO_STEP = 2 // occlusion on every other cell each way, spread over the rest
const aw = Math.ceil(GW / AO_STEP)
const ah = Math.ceil(GH / AO_STEP)
const groundAo = new Float32Array(aw * ah)
for (let y = 0; y < ah; y++)
  for (let x = 0; x < aw; x++) {
    const u = (x * AO_STEP + 0.5) * CELL - L
    const v = (y * AO_STEP + 0.5) * CELL - W
    const h = heightAt(u, v)
    // Under a building the ground is never seen; give it its neighbours' shade rather than black.
    groundAo[y * aw + x] = h > 0.5 ? -1 : skyOver(u, v, GRADED[CITY] ? groundLevel(u,v) : h, RING8)
  }
// Cells under a building take the mean of their open neighbours (texture filtering reaches under the walls).
const openAo = (x, y) => {
  let sum = 0
  let n = 0
  for (let dy = -1; dy <= 1; dy++)
    for (let dx = -1; dx <= 1; dx++) {
      const a = groundAo[Math.min(ah - 1, Math.max(0, y + dy)) * aw + Math.min(aw - 1, Math.max(0, x + dx))]
      if (a < 0) continue
      sum += a
      n++
    }
  return n ? sum / n : 0.35
}
// Tokyo's avenues, from their mapped centre lines (fetch.py). Widths by class: the extract has none.
const road = new Uint8Array(aw * ah)
if (mecca || lands || CITY === 'tokyo' || CITY === 'sydney') {
  const HALF = { ...((mecca || lands) && {motorway: 12}), trunk: 13, primary: 12, secondary: 10, tertiary: 6 }
  const T = CELL * AO_STEP
  for (const s of await load('streets')) {
    const half = HALF[s.class]
    if (!half) continue
    const coords = s.geometry.coordinates.map(toUV)
    for (const line of mecca || lands ? surfaceRoad(coords,s.road_flags) : [coords])
    for (let i = 1; i < line.length; i++) {
      const [au, av] = line[i - 1]
      const du = line[i][0] - au
      const dv = line[i][1] - av
      const l2 = du * du + dv * dv || 1e-9
      const reach = half + 8
      const x0 = Math.max(0, Math.floor((Math.min(au, au + du) - reach + L) / T))
      const x1 = Math.min(aw - 1, Math.ceil((Math.max(au, au + du) + reach + L) / T))
      const y0 = Math.max(0, Math.floor((Math.min(av, av + dv) - reach + W) / T))
      const y1 = Math.min(ah - 1, Math.ceil((Math.max(av, av + dv) + reach + W) / T))
      for (let y = y0; y <= y1; y++)
        for (let x = x0; x <= x1; x++) {
          const u = (x + 0.5) * T - L - au
          const v = (y + 0.5) * T - W - av
          const t = Math.min(1, Math.max(0, (u * du + v * dv) / l2))
          const d = Math.hypot(u - t * du, v - t * dv)
          road[y * aw + x] = Math.max(road[y * aw + x], Math.round(255 * Math.min(1, Math.max(0, 0.5 + (half - d) / 16))))
        }
    }
  }
}
const png = Buffer.alloc(ah * (1 + aw * 3))
for (let y = 0; y < ah; y++) {
  const row = y * (1 + aw * 3)
  for (let x = 0; x < aw; x++) {
    const a = groundAo[y * aw + x]
    let wet = 0
    let cells = 0
    for (let dy = 0; dy < AO_STEP; dy++)
      for (let dx = 0; dx < AO_STEP; dx++) {
        const cx = x * AO_STEP + dx
        const cy = y * AO_STEP + dy
        if (cx >= GW || cy >= GH) continue
        wet += water[cy * GW + cx]
        cells++
      }
    const o = row + 1 + x * 3
    png[o] = Math.round((a < 0 ? openAo(x, y) : a) * 255)
    png[o + 1] = Math.round((wet / cells) * 255)
    png[o + 2] = road[y * aw + x]
  }
}

function encodePng(raw, width, height) {
  const chunk = (type, data) => {
    const len = Buffer.alloc(4)
    len.writeUInt32BE(data.length)
    const body = Buffer.concat([Buffer.from(type), data])
    const crc = Buffer.alloc(4)
    crc.writeUInt32BE(zlib.crc32(body))
    return Buffer.concat([len, body, crc])
  }
  const head = Buffer.alloc(13)
  head.writeUInt32BE(width, 0)
  head.writeUInt32BE(height, 4)
  head[8] = 8 // bit depth
  head[9] = 2 // RGB
  return Buffer.concat([
    Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
    chunk('IHDR', head),
    chunk('IDAT', zlib.deflateSync(raw, { level: 9 })),
    chunk('IEND', Buffer.alloc(0)),
  ])
}

// ---------------------------------------------------------------------------------------------------
// Write

const doc = new Document()
const buffer = doc.createBuffer()
const position = doc.createAccessor('position').setType('VEC3').setArray(new Float32Array(pos)).setBuffer(buffer)
const color = doc.createAccessor('color').setType('VEC4').setArray(new Uint8Array(col)).setNormalized(true).setBuffer(buffer)
const indices = doc.createAccessor('indices').setType('SCALAR').setArray(new Uint32Array(idx)).setBuffer(buffer)
const prim = doc.createPrimitive().setAttribute('POSITION', position).setAttribute('COLOR_0', color).setIndices(indices)
const mesh = doc.createMesh('city').addPrimitive(prim)
doc.createScene('city').addChild(doc.createNode('city').setMesh(mesh))
doc.getRoot().getAsset().copyright = lands ? 'Buildings and relief: Lands Department, © Government of the Hong Kong Special Administrative Region (schwe.org/hong-kong-data.txt). Piers: © OpenStreetMap contributors, Overture Maps Foundation (ODbL)' : 'Buildings: © OpenStreetMap contributors, Overture Maps Foundation (ODbL)'
if (relief) {
  doc.getRoot().listScenes()[0].setExtras({ relief: relief.toString('base64'), ...(mecca && { datum: 292, heights: {mapped, floors, residual: surveyed, local, assumed} }), ...(lands && { heights: { mapped, floors, ...landsCounts } }) })
  if (!lands) doc.getRoot().getAsset().copyright += mecca ? '. '+(await readFile(new URL('../../public/mecca-terrain.txt',import.meta.url),'utf8')).split('\n')[2] : '. Relief adapted from © State of NSW (Spatial Services), CC BY'
}
doc.createExtension(KHRMeshQuantization).setRequired(true)
doc.createExtension(EXTMeshoptCompression).setRequired(true).setEncoderOptions({ method: EXTMeshoptCompression.EncoderMethod.QUANTIZE })
await MeshoptEncoder.ready
await doc.transform(reorder({ encoder: MeshoptEncoder }), quantize({ quantizePosition: 16, quantizeColor: 8 }), meshopt({ encoder: MeshoptEncoder, level: 'medium' }))

const outDir = new URL('../../public/models/', import.meta.url)
await mkdir(outDir, { recursive: true })
const io = new NodeIO().registerExtensions([KHRMeshQuantization, EXTMeshoptCompression]).registerDependencies({ 'meshopt.encoder': MeshoptEncoder })
const glb = await io.writeBinary(doc)
await writeFile(new URL(`${CITY}.glb`, outDir), glb)
const groundPng = encodePng(png, aw, ah)
await writeFile(new URL(`${CITY}-ground.png`, outDir), groundPng)

const mb = (n) => `${(n / 1048576).toFixed(2)} MB`
console.log(
  `${CITY}: ${solids.length} solids (${mapped} mapped heights, ${handMade ? `${lands.REPLACED.size} replaced by ${handMade.solids.length} hand-made pieces, ` : ''}${surveyed ? `${surveyed} from ${mecca ? 'DSM residuals' : 'PLATEAU matcher'}, ` : ''}${floors} from floors, ${overruled ? `${overruled} from floors where the mapped height contradicted them, ` : ''}${inWater} excluded on water, ${local} at their square kilometre's median, ${assumed} at the median ${MEDIAN.toFixed(1)} m), ${bridgeCount} bridges, ${piers.length} piers; ` +
    `${vcount} vertices, ${idx.length / 3} triangles (${buildingTris} buildings); glb ${mb(glb.length)}, ground ${aw}x${ah} ${mb(groundPng.length)}`
)
