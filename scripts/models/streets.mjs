#!/usr/bin/env node
// Tokyo's and Hong Kong's avenues as polylines for the photographic view's lamps and traffic, from the centre lines
// fetch.py wrote (OpenStreetMap via Overture Maps, ODbL). They travel inside the context file:
//
//   public/models/<city>-context.json   streets: [[class, x, y, z, x, y, z, ...], ...], the model's frame,
//                                      x and z in metres, y in decimetres. class: 0 motorway, 1 trunk and
//                                      primary, 2 secondary, 3 tertiary.
//
// A road over the Sumida climbs to the decks build.mjs draws (9 m) and down again over RAMP metres: the
// extract carries no road heights, and the decks have none either. Hong Kong's roads follow its relief; a flyover's height
// is not mapped either and is drawn 6 m over the ground, and tunnels are left out.
//
//   node scripts/models/streets.mjs [--city hong-kong]     adds them to the context file (context.mjs does so itself)

import { readFile, writeFile } from 'node:fs/promises'
import { pathToFileURL } from 'node:url'
import { gunzipSync } from 'node:zlib'
import { GRADED, graded } from '../../src/city/relief.js'

const RAMP = 54
const DECK = 9.1
const CLASS = { motorway: 0, trunk: 1, primary: 1, secondary: 2, tertiary: 3 }
const root = new URL('../../', import.meta.url)
const json = async (path) => JSON.parse(await readFile(new URL(path, root), 'utf8'))

// Join the segments of one road end to end, so traffic runs through the junctions.
function joined(roads) {
  const key = (p) => p.map((v) => Math.round(v * 2)).join()
  const ends = new Map()
  const put = (r) => [r.line[0], r.line.at(-1)].forEach((p) => ends.set(key(p), [...(ends.get(key(p)) ?? []), r]))
  roads.forEach(put)
  const heading = (a, b) => Math.atan2(b[1] - a[1], b[0] - a[0])
  const gone = new Set()
  for (const r of roads) {
    if (gone.has(r)) continue
    for (let grown = true; grown; ) {
      grown = false
      for (const tail of [true, false]) {
        const at = tail ? r.line.at(-1) : r.line[0]
        const dir = tail ? heading(r.line.at(-2), at) : heading(r.line[1], at)
        let best = null
        for (const s of ends.get(key(at)) ?? []) {
          if (s === r || gone.has(s) || s.id !== r.id) continue
          const line = key(s.line[0]) === key(at) ? s.line : [...s.line].reverse()
          if (key(line[0]) !== key(at)) continue
          const turn = Math.abs(((heading(line[0], line[1]) - dir + 3 * Math.PI) % (2 * Math.PI)) - Math.PI)
          if (turn < 0.6 && (!best || turn < best.turn)) best = { s, line, turn }
        }
        if (!best) continue
        gone.add(best.s)
        r.line = tail ? [...r.line, ...best.line.slice(1)] : [...best.line.slice(1).reverse(), ...r.line]
        grown = true
      }
    }
  }
  return roads.filter((r) => !gone.has(r))
}

// Drop the points the line does not need.
function plain(run) {
  const keep = [run[0]]
  for (let i = 1; i < run.length - 1; i++) {
    const [a, p, b] = [keep.at(-1), run[i], run[i + 1]]
    const t = Math.hypot(p[0] - a[0], p[2] - a[2]) / (Math.hypot(b[0] - a[0], b[2] - a[2]) || 1)
    if (Math.hypot(p[0] - a[0] - (b[0] - a[0]) * t, p[2] - a[2] - (b[2] - a[2]) * t) > 0.5 || Math.abs(p[1] - a[1] - (b[1] - a[1]) * t) > 0.3) keep.push(p)
  }
  keep.push(run.at(-1))
  return keep
}

export async function tokyoStreets() {
  const spec = (await json('src/content/models.json')).tokyo
  const [lat0, lon0] = spec.center
  const kx = 111320 * Math.cos((lat0 * Math.PI) / 180)
  const toXZ = ([lon, lat]) => [(lon - lon0) * kx, -(lat - lat0) * 110540]
  const inside = ([x, z]) => Math.abs(x) < spec.halfLength - 10 && Math.abs(z) < spec.halfWidth - 10

  const water = []
  for (const w of await json('data/models/tokyo-water.json')) {
    if (w.subtype !== 'river' && w.subtype !== 'canal' && w.subtype !== 'water') continue
    for (const poly of w.geometry.type === 'Polygon' ? [w.geometry.coordinates] : w.geometry.coordinates) water.push(poly.map((r) => r.map(toXZ)))
  }
  const wet = ([x, z]) =>
    water.some((rings) => {
      let odd = false
      for (const r of rings)
        for (let i = 0, j = r.length - 1; i < r.length; j = i++)
          if (r[i][1] > z !== r[j][1] > z && x < ((r[j][0] - r[i][0]) * (z - r[i][1])) / (r[j][1] - r[i][1]) + r[i][0]) odd = !odd
      return odd
    })

  const roads = joined((await json('data/models/tokyo-streets.json')).filter((s) => s.class in CLASS).map((s) => ({ id: `${s.class}|${s.name ?? ''}`, c: CLASS[s.class], line: s.geometry.coordinates.map(toXZ) })))

  const out = []
  for (const { c, line } of roads) {
    // Every 9 m: over water or not, then the height the road needs there.
    const dense = [line[0]]
    for (let i = 1; i < line.length; i++) {
      const n = Math.max(1, Math.ceil(Math.hypot(line[i][0] - line[i - 1][0], line[i][1] - line[i - 1][1]) / 9))
      for (let k = 1; k <= n; k++) dense.push([0, 1].map((a) => line[i - 1][a] + ((line[i][a] - line[i - 1][a]) * k) / n))
    }
    const s = [0]
    for (let i = 1; i < dense.length; i++) s.push(s[i - 1] + Math.hypot(dense[i][0] - dense[i - 1][0], dense[i][1] - dense[i - 1][1]))
    const over = dense.map(wet)
    const spans = []
    for (let i = 0; i < over.length; i++) {
      if (!over[i]) continue
      let j = i
      while (j + 1 < over.length && over[j + 1]) j++
      if (s[j] - s[i] > 90) spans.push([s[i] - 5, s[j] + 5])
      i = j
    }
    const lift = (d) => Math.max(0, ...spans.map(([a, b]) => DECK * Math.min(1, Math.max(0, 1 - Math.max(a - d, d - b, 0) / RAMP))))
    let run = []
    const flush = () => {
      if (run.length > 1 && Math.hypot(run[0][0] - run.at(-1)[0], run[0][2] - run.at(-1)[2]) > 25) {
        const keep = plain(run)
        out.push([c, ...keep.flatMap(([x, y, z]) => [Math.round(x), Math.round(y * 10), Math.round(z)])])
      }
      run = []
    }
    dense.forEach((p, i) => (inside(p) ? run.push([p[0], c === 0 ? 18 : lift(s[i]), p[1]]) : flush()))
    flush()
  }
  return out
}

// The island's roads, on its relief. The lens looks south from over the harbour: Kowloon's are behind it.
export async function hongKongStreets() {
  const spec = (await json('src/content/models.json'))['hong-kong']
  const [lat0, lon0] = spec.center
  const kx = 111320 * Math.cos((lat0 * Math.PI) / 180)
  const toXZ = ([lon, lat]) => [(lon - lon0) * kx, -(lat - lat0) * 110540]
  const packed = gunzipSync(await readFile(new URL('scripts/models/hong-kong-relief.gz', root)))
  const ground = graded(new Int16Array(packed.buffer.slice(packed.byteOffset, packed.byteOffset + packed.byteLength)), GRADED['hong-kong'])
  const seen = ([x, z]) => Math.abs(x) < spec.halfLength - 10 && z > -330 && z < spec.halfWidth - 10
  // The stretches of a segment that carry a flag, as shares of its length.
  const spans = (s, flag) => (s.road_flags ?? []).filter((f) => f.values?.includes(flag)).map((f) => f.between ?? [0, 1])
  const roads = joined((await json('data/models/hong-kong-streets.json')).filter((s) => s.class in CLASS).map((s) => {
    const line = s.geometry.coordinates.map(toXZ), at = [0]
    for (let i = 1; i < line.length; i++) at.push(at[i - 1] + Math.hypot(line[i][0] - line[i - 1][0], line[i][1] - line[i - 1][1]))
    const on = (list, d) => list.some(([a, b]) => d >= a - 1e-6 && d <= b + 1e-6)
    // Corners every 9 m, each knowing what it is on.
    const fine = []
    for (let i = 0; i < line.length; i++) {
      const n = i ? Math.max(1, Math.ceil((at[i] - at[i - 1]) / 9)) : 1
      for (let k = i ? 1 : 0; k <= (i ? n : 0); k++) {
        const t = k / n, p = i ? line[i - 1].map((v, a) => v + (line[i][a] - v) * t) : line[0]
        const d = i ? (at[i - 1] + (at[i] - at[i - 1]) * t) / at.at(-1) : 0
        fine.push(Object.assign(p, { deck: on(spans(s, 'is_bridge'), d), under: on(spans(s, 'is_tunnel'), d) || on(spans(s, 'is_covered'), d) }))
      }
    }
    return { id: `${s.class}|${s.name ?? ''}|${JSON.stringify(spans(s, 'is_link').length > 0)}`, c: CLASS[s.class], line: fine }
  }))
  const out = []
  for (const { c, line } of roads) {
    // A deck climbs and comes down over RAMP metres.
    const s = [0]
    for (let i = 1; i < line.length; i++) s.push(s[i - 1] + Math.hypot(line[i][0] - line[i - 1][0], line[i][1] - line[i - 1][1]))
    const decks = line.flatMap((p, i) => (p.deck ? [s[i]] : []))
    const lift = (d) => Math.max(0, ...decks.map((e) => 6 * Math.max(0, 1 - Math.abs(d - e) / RAMP)))
    let run = []
    const flush = () => {
      if (run.length > 1 && Math.hypot(run[0][0] - run.at(-1)[0], run[0][2] - run.at(-1)[2]) > 25)
        out.push([c, ...plain(run).flatMap(([x, y, z]) => [Math.round(x), Math.round(y * 10), Math.round(z)])])
      run = []
    }
    line.forEach((p, i) => (seen(p) && !p.under ? run.push([p[0], ground(p[0], p[1]) + lift(s[i]), p[1]]) : flush()))
    flush()
  }
  return out
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const at = process.argv.indexOf('--city')
  const city = at > 0 ? process.argv[at + 1] : 'tokyo'
  const path = new URL(`public/models/${city}-context.json`, root)
  const meta = JSON.parse(await readFile(path, 'utf8'))
  meta.streets = await (city === 'tokyo' ? tokyoStreets : hongKongStreets)()
  const { streets } = meta
  await writeFile(path, JSON.stringify(meta))
  console.log(`${city}: ${streets.length} roads, ${streets.reduce((n, r) => n + (r.length - 1) / 3, 0)} points`)
}
