import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { gunzipSync, inflateSync } from 'node:zlib'
import { getPosition } from 'suncalc'
import * as THREE from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js'
import models from '../src/content/models.json' with { type: 'json' }
import { DRESSED, LANDMARK } from '../scripts/models/hong-kong-landmarks.mjs'
import { KINDS, REPLACED, byteOf, kindOf, landmarks, stand } from '../scripts/models/hong-kong.mjs'
import { hongKongStreets } from '../scripts/models/streets.mjs'
import { CHARTER, CURFEW, classifyHongKong } from '../src/city/hongKong.js'
import { cityClock } from '../src/city/plaster.js'
import { localHour, lookFor } from '../src/city/look.js'
import { framing, nearPlane } from '../src/city/real/camera.js'
import { LIGHTS } from '../src/city/real/cityLight.js'
import { realLookFor } from '../src/city/real/look.js'
import { cloudBase, lowCloudOf } from '../src/city/real/lowCloud.js'
import { BERTHED, FERRIES, ferriesAt } from '../src/city/real/starFerry.js'
import { elevation, gradedGround } from '../src/city/real/terrain.js'
import { fetchCities } from '../src/content/cityWeather.js'
import { localTimeString } from '../src/core/clock.js'

const spec = models['hong-kong']
const [LAT, LON] = spec.center
const city = { id: 'hong-kong', tz: 'Asia/Hong_Kong', lat: LAT, lon: LON, axisBearing: 90 }
const read = (path) => readFileSync(new URL('../' + path, import.meta.url))
const data = read('public/models/hong-kong.glb')
const model = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).parseAsync(data.buffer.slice(data.byteOffset, data.byteOffset + data.byteLength), '')

// Every piece of the shipped model, by its landmark number or kind: bounds in the model's metres.
const pieces = model.then(({ scene }) => {
  scene.updateMatrixWorld(true)
  const mesh = scene.getObjectByProperty('isMesh', true)
  const { position, color } = mesh.geometry.attributes
  const v = new THREE.Vector3()
  const out = { marks: new Map(), kinds: {}, icc: 0 }
  for (let i = 0; i < position.count; i++) {
    v.fromBufferAttribute(position, i).applyMatrix4(mesh.matrixWorld)
    const code = Math.round(color.getW(i) * 255)
    if (Math.hypot(v.x + 544, v.z + 1692) < 45) out.icc = Math.max(out.icc, v.y)
    if (code > 150) { out.kinds[code] = (out.kinds[code] ?? 0) + 1; continue }
    const l = (150 - code) >> 2
    if (!out.marks.has(l)) out.marks.set(l, [])
    out.marks.get(l).push(v.toArray())
  }
  return out
})
const near = (list, [x, z], r) => list.filter((p) => Math.hypot(p[0] - x, p[2] - z) < r)

test('Hong Kong stands seventh, on the clock and the credit it was given', async () => {
  assert.deepEqual(spec, { name: 'Hong Kong', center: [22.288, 114.1655], axisBearing: 90, halfLength: 2500, halfWidth: 2400 })
  assert.equal(Object.keys(models).at(-1), 'hong-kong')
  assert.ok(cityClock['hong-kong'])
  const { asset, scene } = await model
  assert.match(asset.copyright, /Lands Department, © Government of the Hong Kong/)
  assert.match(read('src/ui/CityPanel.jsx').toString(), /href="\/hong-kong-data\.txt"/)
  const notice = read('public/hong-kong-data.txt').toString()
  for (const part of [/Lands Department/, /CSDI/, /DATA\.GOV\.HK/, /owns the intellectual property/, /indemnif/, /ODbL/]) assert.match(notice, part)
  // Nothing in the model stands at an assumed height: one building took its height from its floors.
  const h = scene.userData.heights
  assert.equal(h.floors, 1)
  assert.equal(h.byHand, REPLACED.size)
  assert.ok(h.mapped > 10500 && !h.median)
  // The shipped files are light.
  const bytes = ['.glb', '-ground.png', '-cover.png', '-context.png', '-context.bin', '-context.json'].reduce((n, end) => n + read('public/models/hong-kong' + end).length, 0)
  assert.ok(bytes < 8e6, `${bytes} bytes`)
})

// The HK1980 Grid by the Survey and Mapping Office's own formulae ("Explanatory Notes on Geodetic Datums in Hong Kong"): a transverse
// Mercator on the International 1910 ellipsoid, after its few-second shift from WGS84. The build uses pyproj (EPSG:2326).
function grid(lat, lon) {
  const rad = Math.PI / 180
  const phi = (lat + 5.5 / 3600) * rad, lam = (lon - 8.8 / 3600) * rad
  const phi0 = (22 + 18 / 60 + 43.68 / 3600) * rad, lam0 = (114 + 10 / 60 + 42.8 / 3600) * rad
  const a = 6378388, e2 = 6.722670022e-3
  const arc = (p) => a * ((1 - e2 / 4 - 3 * e2 ** 2 / 64) * p - 3 / 8 * (e2 + e2 ** 2 / 4) * Math.sin(2 * p) + 15 / 256 * e2 ** 2 * Math.sin(4 * p))
  const nu = a / Math.sqrt(1 - e2 * Math.sin(phi) ** 2), rho = a * (1 - e2) / (1 - e2 * Math.sin(phi) ** 2) ** 1.5
  const psi = nu / rho, t = Math.tan(phi), d = lam - lam0, c = Math.cos(phi)
  return [
    836694.05 + nu * (d * c + d ** 3 / 6 * c ** 3 * (psi - t ** 2)),
    819069.8 + arc(phi) - arc(phi0) + nu * Math.sin(phi) * (d ** 2 / 2 * c),
  ]
}

test('the government grid and the model’s frame meet at the centre and at its corners', () => {
  const [E, N] = grid(LAT, LON)
  assert.ok(Math.abs(E - 835096) < 2 && Math.abs(N - 816567) < 2, `${E}, ${N}`)
  // The model takes a degree for a fixed number of metres. Across 2.5 km that strays from the survey's by less than its walls.
  for (const [x, z] of [[2400, 2300], [-2400, 2300], [2400, -2300], [-2400, -2300]]) {
    const [e, n] = grid(LAT - z / 110540, LON + x / (111320 * Math.cos((LAT * Math.PI) / 180)))
    assert.ok(Math.hypot(e - E - x, n - N + z) < 6, `${x}, ${z}: ${e - E - x}, ${n - N + z}`)
  }
})

test('the landmarks stand where the survey has them, once each, and at their heights', async () => {
  const { marks } = await pieces
  // [number, x, z, half width, main roof or crown, tallest mast], from the brief's measured table and the layer's top heights.
  for (const [name, l, x, z, r, top] of [
    ['Two IFC', LANDMARK.ifc, -642, 297, 45, 408], ['Bank of China', LANDMARK.boc, -413, 990, 45, 367], ['HSBC', LANDMARK.hsbc, -621, 876, 50, 181],
    ['Central Plaza', LANDMARK.plaza, 836, 866, 45, 381], ['The Center', LANDMARK.center, -1114, 379, 45, 346], ['Convention Centre', LANDMARK.hkcec, 780, 534, 170, 70],
    ['Cheung Kong Center', LANDMARK.ckc, -513, 937, 45, 289],
  ]) {
    const here = near(marks.get(l), [x, z], r)
    // (Fins, trusses and masts are pieces of their own, in white, steel or shell.)
    const height = [here, ...[LANDMARK.white, LANDMARK.steel, LANDMARK.shell].map((m) => near(marks.get(m), [x, z], r))].flat().reduce((m, p) => Math.max(m, p[1]), 0)
    assert.ok(Math.abs(height - top) < 9, `${name}: ${height} m for ${top}`)
    const [e, n] = [0, 2].map((k) => here.map((p) => p[k])).map((q) => (Math.min(...q) + Math.max(...q)) / 2)
    assert.ok(Math.hypot(e - x, n - z) < (name === 'Convention Centre' ? 70 : 20), `${name} at ${Math.round(e)}, ${Math.round(n)}`)
  }
  // The International Commerce Centre keeps its mapped outline (it is behind the lens), at 490 m.
  const { icc, kinds } = await pieces
  assert.ok(Math.abs(icc - 490) < 4, `${icc}`)
  assert.equal(Object.keys(kinds).length, 6)
  // What is drawn by hand is not also drawn from the map, and nothing is dressed twice.
  for (const id of DRESSED.keys()) assert.ok(!REPLACED.has(id))
})

test('hand-made pieces are closed but for the ground they stand on, and face outwards', async () => {
  const { scene } = await model
  scene.updateMatrixWorld(true)
  const mesh = scene.getObjectByProperty('isMesh', true)
  const { position, color } = mesh.geometry.attributes, index = mesh.geometry.index
  const v = new THREE.Vector3(), key = [], level = []
  for (let i = 0; i < position.count; i++) {
    v.fromBufferAttribute(position, i).applyMatrix4(mesh.matrixWorld)
    key.push(v.toArray().map((n) => Math.round(n * 20)).join())
    level.push(v.y)
  }
  const edges = new Map(), seen = new Set()
  for (let t = 0; t < index.count; t += 3) {
    const corner = [0, 1, 2].map((k) => index.getX(t + k))
    const code = Math.round(color.getW(corner[0]) * 255)
    if (code > 150) continue
    seen.add((150 - code) >> 2)
    for (let k = 0; k < 3; k++) {
      const p = corner[k], q = corner[(k + 1) % 3]
      if (key[p] === key[q]) continue
      const name = `${code}|${key[p]}|${key[q]}`
      edges.set(name, { n: (edges.get(name)?.n ?? 0) + 1, p, q })
    }
  }
  for (const [name, { n, p, q }] of edges) {
    const [code, from, to] = name.split('|')
    if ((edges.get(`${code}|${to}|${from}`)?.n ?? 0) !== n) assert.ok(Math.abs(level[p] - level[q]) < 0.06, `a gap in landmark ${(150 - code) >> 2} at ${level[p]} m`)
  }
  for (const l of [1, 2, 3, 4, 5, 6, 8, 9, 10, 11, 17, 18, 19, 20, 24]) assert.ok(seen.has(l), `landmark ${l}`)
  // Which way they face, before they are packed. (The build hands over the mapped outlines, which are not in the repository: an
  // eight-sided one stands in for each, and the two pieces cut out of an outline by its corners mean nothing without it.)
  const ring = Array.from({ length: 8 }, (_, i) => [34 * Math.cos((i * Math.PI) / 4 + 0.2), 26 * Math.sin((i * Math.PI) / 4 + 0.2)])
  const { solids } = landmarks(() => ring, (r) => THREE.ShapeUtils.triangulateShape(r.map((p) => new THREE.Vector2(...p)), []))
  assert.ok(solids.length > 500, `${solids.length} pieces`)
  for (const { l, sub, verts, tris } of solids) {
    if ((l === LANDMARK.hkcec && sub === 2) || (l === LANDMARK.legco && !sub)) continue
    const foot = Math.min(...verts.map((p) => p[1]))
    const at = verts.map(([x, y, z]) => new THREE.Vector3(x, y - foot, z))
    assert.ok(tris.reduce((sum, [a, b, c]) => sum + at[a].dot(at[b].clone().cross(at[c])), 0) > 0, `landmark ${l}.${sub} is inside out`)
  }
})

test('a solid’s byte says what it is, and says it again on the way back', () => {
  for (const kind of Object.values(KINDS)) assert.equal(classifyHongKong({ seed: 9, code: byteOf({ kind }) }).flags, 0)
  const seen = new Set(Object.values(KINDS).map((kind) => classifyHongKong({ seed: 9, code: byteOf({ kind }) }).kind[0]))
  assert.equal(seen.size, 6)
  for (const l of Object.values(LANDMARK)) for (const sub of [0, 1, 2, 3]) {
    const { flags } = classifyHongKong({ seed: 9, code: byteOf({ l, sub }) })
    assert.deepEqual([flags & 31, flags >> 5], [l, sub])
  }
  const tall = { type: 'Tower', num_floors: 60, size: 600 }
  assert.equal(kindOf({ ...tall, name: 'SOMETHING COURT' }, 190, 20), KINDS.flats)
  assert.equal(kindOf({ ...tall, name: 'TRADE CENTRE', num_floors: 40, size: 2000 }, 190, 20), KINDS.office)
  assert.equal(kindOf({ type: 'Podium', size: 4000 }, 30, 5), KINDS.podium)
  assert.equal(kindOf({ type: 'Tower', num_floors: 2, size: 200 }, 300, 292), KINDS.villa)
})

test('a tower stands on its podium, a podium on the lowest ground along its walls, and no roof is buried', () => {
  const box = (u, v, r) => [[[u - r, v - r], [u + r, v - r], [u + r, v + r], [u - r, v + r]]]
  const slope = (u) => 40 + u * 0.3
  const { solids, counts } = stand([
    { id: 'deck', type: 'Podium', rings: box(0, 0, 40), level: [45, 60], cu: 0, cv: 0 },
    { id: 'tower', type: 'Tower', rings: box(0, 0, 15), level: [60, 200], on: ['deck'], cu: 0, cv: 0 },
    { id: 'alone', type: 'Tower', rings: box(300, 0, 15), level: [150, 260], on: ['gone'], cu: 300, cv: 0 },
    { id: 'hut', type: 'Tower', rings: box(-100, 0, 5), level: [2, 5], cu: -100, cv: 0 },
  ], slope)
  const by = Object.fromEntries(solids.map((s) => [s.id, s]))
  assert.deepEqual([by.tower.base, by.tower.top], [60, 200])
  assert.equal(by.deck.base, slope(-40) - 1)
  assert.equal(by.deck.top, 60)
  assert.equal(by.alone.base, slope(285) - 1, 'nothing is drawn under it: down to the street')
  assert.equal(by.hut.top, slope(-100) + 3)
  assert.deepEqual(counts, { onPodium: 1, onGround: 3, hidden: 0, raised: 1 })
})

test('the relief is the shipped grid, the harbour is level, and the ridge has its summits', async () => {
  const { scene } = await model
  const bytes = gunzipSync(read('scripts/models/hong-kong-relief.gz'))
  assert.deepEqual(Buffer.from(scene.userData.relief, 'base64'), bytes)
  const h = elevation(scene)
  const summit = (x, z, r = 160) => {
    let top = 0
    for (let i = -r; i <= r; i += 10) for (let j = -r; j <= r; j += 10) top = Math.max(top, h(x + i, z + j))
    return top
  }
  // Official spot heights, metres above the Principal Datum, 1.3 m below the sea the model counts from. The knots are 25 and
  // 50 m apart and the survey's cells are smoothed, so a summit loses a few metres.
  assert.ok(Math.abs(summit(-2066, 1340) - 551) < 10, `the Peak ${summit(-2066, 1340)}`)
  for (const [x, z] of [[100, -500], [600, 0], [-400, -300], [0, -900]]) assert.ok(Math.abs(h(x, z)) < 0.6, `water at ${x}, ${z}: ${h(x, z)}`)
  for (const depth of [0, 160]) {
    const g = gradedGround('hong-kong', h, depth)
    const p = g.attributes.position
    for (let i = 0; i < p.count; i += 97) if (!depth || p.getY(i) !== -depth / 2) assert.ok(Math.abs(p.getY(i) - depth / 2 - h(p.getX(i), p.getZ(i))) < 1e-3)
    g.dispose()
  }
})

// The red channel's neighbour: how much of a texel is water.
function waterMask() {
  const png = read('public/models/hong-kong-ground.png')
  const w = png.readUInt32BE(16), h = png.readUInt32BE(20), parts = []
  for (let i = 8; i < png.length; i += png.readUInt32BE(i) + 12) if (png.toString('latin1', i + 4, i + 8) === 'IDAT') parts.push(png.subarray(i + 8, i + 8 + png.readUInt32BE(i)))
  const raw = inflateSync(Buffer.concat(parts)), n = w * 3, out = new Uint8Array(n * h)
  for (let y = 0; y < h; y++) for (let i = 0; i < n; i++) {
    const a = i >= 3 ? out[y * n + i - 3] : 0, b = y ? out[(y - 1) * n + i] : 0, c = y && i >= 3 ? out[(y - 1) * n + i - 3] : 0
    const p = a + b - c, pa = Math.abs(p - a), pb = Math.abs(p - b), pc = Math.abs(p - c)
    out[y * n + i] = raw[y * (n + 1) + 1 + i] + [0, a, b, (a + b) >> 1, pa <= pb && pa <= pc ? a : pb <= pc ? b : c][raw[y * (n + 1)]]
  }
  return (x, z) => {
    const u = Math.floor(((x / spec.halfLength + 1) * w) / 2), v = Math.floor(((z / spec.halfWidth + 1) * h) / 2)
    return u < 0 || v < 0 || u >= w || v >= h ? 1 : out[(v * w + u) * 3 + 1] / 255
  }
}

test('every hull stays on mapped water and clear of every other, for the whole of the timetable', () => {
  const wet = waterMask()
  const at = FERRIES.map(() => new THREE.Vector4()), heads = []
  assert.equal(FERRIES.filter((b) => b.kind === 'junk').length, 1, 'one junk at most')
  for (let t = 0; t < 2464; t += 2) {
    ferriesAt(t, at, heads)
    FERRIES.forEach(({ half, beam, kind }, i) => {
      const s = Math.sin(heads[i]), c = Math.cos(heads[i])
      for (const a of [-1, 0, 1]) for (const b of [-1, 1]) {
        const x = at[i].x + s * a * half + c * b * beam, z = at[i].y + c * a * half - s * b * beam
        assert.ok(wet(x, z) >= 0.5, `${kind} aground at ${t} s: ${Math.round(x)}, ${Math.round(z)}`)
      }
      for (let j = 0; j < i; j++) assert.ok(Math.hypot(at[i].x - at[j].x, at[i].y - at[j].y) > half + FERRIES[j].half + 20, `${kind} and ${FERRIES[j].kind} at ${t} s`)
    })
  }
  // The timetable closes on itself.
  const again = FERRIES.map(() => new THREE.Vector4())
  ferriesAt(0, at)
  ferriesAt(2464, again)
  at.forEach((p, i) => assert.ok(Math.hypot(p.x - again[i].x, p.y - again[i].y) < 0.05))
  for (const { kind, at: [x, z], turn } of BERTHED) for (const a of [-1, 0, 1]) {
    const half = 17
    assert.ok(wet(x + Math.sin(turn) * a * half, z + Math.cos(turn) * a * half) >= 0.5, `${kind} tied up ashore`)
  }
})

test('the sun stands where the brief measured it, and the clock is eight hours ahead all year', () => {
  for (const [at, alt, az] of [
    ['2026-12-20T23:20Z', 3.9, 117], ['2026-12-21T04:21Z', 44.3, 180], ['2026-12-21T09:15Z', 5.4, 242], ['2026-12-21T10:05Z', -4.7, 247],
    ['2026-07-10T04:26Z', 89.4, null], ['2026-06-21T10:35Z', 6.7, 293],
  ]) {
    const sun = getPosition(new Date(at), LAT, LON)
    assert.ok(Math.abs(sun.altitude - alt) < 0.4, `${at}: ${sun.altitude}`)
    if (az != null) assert.ok(Math.abs(sun.azimuth - az) < 1.2, `${at}: ${sun.azimuth}`)
  }
  // In June the noon sun is north of overhead.
  assert.ok(realLookFor(city, new Date('2026-06-21T04:25Z'), null).sunTrue[2] < 0)
  assert.equal(localHour(city, new Date('2026-06-21T04:30Z')), 12.5)
  assert.equal(localHour(city, new Date('2026-12-21T16:30Z')), 0.5)
  assert.equal(localTimeString(city, new Date('2026-12-21T09:15Z')), '17:15')
})

test('cloud lies on the Peak only when the reading has low cloud, a temperature and a dew point', () => {
  assert.equal(cloudBase(18, 15.4).toFixed(1), '325.0')
  assert.equal(cloudBase(20, 21), 0, 'never below the sea')
  const now = new Date('2026-03-10T02:00Z')
  const wx = (c) => ({ current: { code: 3, cloud: 90, mmPerHour: 0, visibilityM: 12000, windKmh: 8, windFromDeg: 90, ...c } })
  assert.deepEqual(lowCloudOf(wx({ tempC: 18, dewPointC: 16, cloudLow: 80 })), [250, 0.8])
  for (const c of [null, wx({}), wx({ tempC: 18, dewPointC: 16 }), wx({ tempC: 18, cloudLow: 80 }), wx({ dewPointC: 16, cloudLow: 80 })]) {
    assert.equal(lowCloudOf(c)[1], 0)
    assert.ok(lowCloudOf(c)[0] > 640, 'over every hill')
    assert.equal(realLookFor(city, now, c).lowCloud[1], 0)
  }
  // Only this city has it, and only it asks the shader for it.
  assert.deepEqual(Object.keys(LIGHTS).filter((id) => LIGHTS[id].lowCloud), ['hong-kong'])
  assert.equal(realLookFor({ ...city, id: 'sydney' }, now, wx({ tempC: 18, dewPointC: 16, cloudLow: 80 })).lowCloud, undefined)
  assert.deepEqual(Object.keys(lookFor(city, now, null)).filter((k) => /cloud/i.test(k)), [])
})

test('the Bank of China, HSBC, the IFC and the ridge stay in frame at every shape of window, through the whole drift', () => {
  const lens = new Set()
  for (let a = 40; a <= 270; a += 2) for (const yaw of [-1.65, 0, 1.65]) for (const pitch of [-0.18, 0.18]) {
    const v = framing('hong-kong', a / 100)
    assert.ok(v.fov <= 59.5 || a < 46, `a lens of ${v.fov} degrees at ${a / 100}`)
    const b = ((v.bearing + yaw) * Math.PI) / 180, e = ((v.elevation + pitch) * Math.PI) / 180, d = v.distance * Math.cos(e)
    const camera = new THREE.PerspectiveCamera(v.fov, a / 100, nearPlane('hong-kong'), 120000)
    camera.position.set(v.at[0] - d * Math.sin(b), v.at[1] + v.distance * Math.sin(e), -v.at[2] + d * Math.cos(b))
    if (!yaw && pitch > 0) lens.add(camera.position.toArray().map((n) => Math.round(n / 40)).join())
    camera.lookAt(v.at[0], v.at[1], -v.at[2])
    camera.updateMatrixWorld()
    const see = (p) => new THREE.Vector3(...p).project(camera)
    for (const [name, p] of [['the Bank of China', [-413, 367, 990]], ['HSBC', [-621, 181, 876]], ['Two IFC', [-642, 408, 297]], ['Mount Gough', [-1000, 470, 2050]]]) {
      const q = see(p)
      assert.ok(Math.abs(q.x) < 0.99 && Math.abs(q.y) < 0.95, `${name} at ${a / 100}: ${q.x.toFixed(2)}, ${q.y.toFixed(2)}`)
    }
    // At 16:9 and wider the Convention Centre and the Peak's summit are in it too, and at 16:10 when the lens is at rest.
    if (a >= 176 || (a >= 160 && !yaw)) for (const p of [[780, 70, 534], [-2066, 552, 1340]]) assert.ok(Math.abs(see(p).x) < 1, `${p} at ${a / 100}`)
  }
  // One place for the lens: a tablet looks from where the desktop and the phone do, not from somewhere between them.
  assert.ok(lens.size < 14, `${lens.size} places`)
})

test('the seventh forecast and air reading fail alone, and one request serves every city', async (t) => {
  const cities = Object.entries(models).map(([id, { center: [lat, lon] }]) => ({ id, lat, lon }))
  let calls = [], cut = false
  t.mock.method(console, 'warn', () => {})
  t.mock.method(globalThis, 'fetch', async (url) => {
    const u = new URL(url)
    calls.push(u.searchParams)
    const air = u.hostname.startsWith('air-')
    return Response.json(cities.slice(0, cut && !air ? 6 : 7).map((_, i) => ({
      current: air ? { pm2_5: 10 + i } : { weather_code: 3, temperature_2m: 18, dew_point_2m: 16, cloud_cover: 90, cloud_cover_low: i === 6 ? 85 : 5 },
    })))
  })
  const all = await fetchCities(cities)
  assert.equal(calls.length, 2)
  assert.equal(calls[0].get('latitude').split(',')[6], '22.288')
  assert.equal(calls[0].get('longitude').split(',')[6], '114.1655')
  assert.match(calls[0].get('current'), /cloud_cover,cloud_cover_low/)
  assert.equal(all['hong-kong'].current.cloudLow, 85)
  assert.equal(all['hong-kong'].air.pm25, 16)
  assert.deepEqual(lowCloudOf(all['hong-kong']), [250, 0.85])
  cut = true
  const six = await fetchCities(cities)
  assert.equal(six['hong-kong'], null)
  assert.equal(six.mecca.current.code, 3)
  assert.deepEqual(realLookFor(city, new Date('2026-12-21T04:21Z'), six['hong-kong']).cover, 0, 'unread weather is a clear sky')
})

test('decorative light goes out at the charter’s hours and is back in the evening', () => {
  assert.deepEqual([CHARTER.hours, CHARTER.until], [[22, 23, 24], 7])
  // The shader's own few lines, run as they are.
  const body = CURFEW.slice(CURFEW.indexOf('{') + 1, CURFEW.lastIndexOf('}')).replace(/\bfloat /g, 'let ')
  const curfew = new Function('k', 'own', 'uHour', 'smoothstep', body)
  const at = (k, hour, own = 0.5) => curfew(k, own, hour, (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t) })
  const landmark = 0.7, office = 0, never = 0.9
  for (const [k, last] of [[office, 21.9], [0.4, 22.9], [landmark, 23.9]]) {
    assert.equal(at(k, last), 1)
    assert.equal(at(k, (last + 0.4) % 24), 0)
    assert.equal(at(k, 3), 0)
    assert.equal(at(k, 18.5), 1)
  }
  for (const hour of [19, 22.5, 0.5, 5]) assert.equal(at(never, hour), 1)
  // Nothing goes out between one minute and the next: each fades.
  let most = 0
  for (let h = 21; h < 25; h += 1 / 60) most = Math.max(most, at(landmark, h % 24) - at(landmark, (h + 1 / 60) % 24))
  assert.ok(most > 0 && most < 0.5, `${most}`)
})

test('no brand, lettering or light show in what draws the city', () => {
  for (const file of ['src/city/hongKong.js', 'src/city/real/hongKong.js', 'src/city/real/waterfront.js', 'src/city/real/harbourCraft.js', 'src/city/real/lowCloud.js']) {
    const source = read(file).toString()
    assert.doesNotMatch(source, /CanvasTexture|fillText|TextGeometry|FontLoader|laser|[㐀-鿿]/i, file)
  }
  assert.equal(typeof hongKongStreets, 'function')
})
