import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync, readdirSync } from 'node:fs'
import { inflateSync } from 'node:zlib'
import * as THREE from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js'
import { getPosition } from 'suncalc'
import models from '../src/content/models.json' with { type: 'json' }
import { localHour } from '../src/city/look.js'
import { terrain } from '../src/city/relief.js'
import { buildingTops } from '../src/city/solids.js'
import { classifySydney } from '../src/city/sydney.js'
import { fetchCities } from '../src/content/cityWeather.js'
import { FRAMES, framing, nearPlane } from '../src/city/real/camera.js'
import { FLEET, fleetAt, wakes } from '../src/city/real/fleet.js'
import { bridgePoint, chords, CROWN, DECK, harbourBridge, SPAN } from '../src/city/real/harbourBridge.js'
import { opera, RADIUS, SAILS, sailSurface } from '../src/city/real/opera.js'

const read = (name) => readFileSync(new URL('../public/models/sydney' + name, import.meta.url))
const { halfLength, halfWidth, center } = models.sydney

// The shipped ground map: 8-bit RGB, no interlacing. Openness, water, roads.
function png(data) {
  const w = data.readUInt32BE(16), h = data.readUInt32BE(20)
  assert.deepEqual([data[24], data[25], data[28]], [8, 2, 0])
  const parts = []
  for (let i = 8; i < data.length; i += data.readUInt32BE(i) + 12) {
    if (data.toString('latin1', i + 4, i + 8) === 'IDAT') parts.push(data.subarray(i + 8, i + 8 + data.readUInt32BE(i)))
  }
  const raw = inflateSync(Buffer.concat(parts)), n = w * 3, out = new Uint8Array(n * h)
  for (let y = 0; y < h; y++) for (let i = 0; i < n; i++) {
    const a = i >= 3 ? out[y * n + i - 3] : 0, b = y ? out[(y - 1) * n + i] : 0, c = y && i >= 3 ? out[(y - 1) * n + i - 3] : 0
    const p = a + b - c, pa = Math.abs(p - a), pb = Math.abs(p - b), pc = Math.abs(p - c)
    const guess = [0, a, b, (a + b) >> 1, pa <= pb && pa <= pc ? a : pb <= pc ? b : c][raw[y * (n + 1)]]
    out[y * n + i] = raw[y * (n + 1) + 1 + i] + guess
  }
  return (x, z, channel) => {
    const u = Math.floor((x / halfLength + 1) * w / 2), v = Math.floor((z / halfWidth + 1) * h / 2)
    return u < 0 || v < 0 || u >= w || v >= h ? null : out[(v * w + u) * 3 + channel]
  }
}
const ground = png(read('-ground.png'))
const wet = (x, z) => ground(x, z, 1) > 128

const model = (async () => {
  const data = read('.glb')
  const gltf = await new GLTFLoader().setMeshoptDecoder(MeshoptDecoder)
    .parseAsync(data.buffer.slice(data.byteOffset, data.byteOffset + data.byteLength), '')
  gltf.scene.updateMatrixWorld()
  const mesh = gltf.scene.children[0]
  mesh.geometry.setAttribute('bake', mesh.geometry.attributes.color)
  const height = terrain(Uint8Array.from(atob(gltf.scene.userData.relief), (c) => c.charCodeAt(0)))
  return { mesh, height, ...buildingTops(mesh.geometry, mesh.matrixWorld, classifySydney, { lightsAbove: 120, axes: true }) }
})()

// Records what a landmark asks the kit for.
function recorder() {
  const boxes = [], beams = [], solids = []
  return {
    boxes, beams, solids,
    box: (x, y, z, w, h, d) => boxes.push([x, y, z, w, h, d]),
    beam: (a, b, w) => beams.push([a, b, w]),
    finish: (_, draw) => draw(),
    solid: (geometry) => solids.push(geometry),
  }
}

test('Sydney decodes with its offices, its old quarter and no second copy of either landmark', async () => {
  const { tops, centres, peaks, kinds } = await model
  const buildings = new Map()
  let offices = 0, rocks = 0
  for (let i = 0; i < tops.length; i += 2) {
    buildings.set(centres[i] + ',' + centres[i + 1], tops[i])
    if (tops[i + 1] & 1) rocks++
    if (kinds[i * 2]) offices++
  }
  assert.ok(buildings.size > 9000, `${buildings.size} buildings`)
  assert.ok(offices > 1000 && rocks > 1000)
  // The mapped opera house roof and the pylons' solid blocks would stand inside the drawn ones.
  for (const [key, top] of buildings) {
    const [x, z] = key.split(',').map(Number)
    assert.ok(!(x > -66 && x < 45 && z > -45 && z < 105 && top > 3), `mapped block in the Opera House at ${key}`)
    for (const s of [-282, 282]) for (const side of [-20, 20]) {
      const [px, , pz] = bridgePoint(s, side, 0)
      assert.ok(!(Math.hypot(x - px, z - pz) < 12 && top > 50), `mapped block in a pylon at ${key}`)
    }
  }
  // The tallest is in the city centre, and nothing is taller than the tallest really is.
  const tallest = peaks.reduce((a, b) => (b.y > a.y ? b : a))
  assert.ok(tallest.y > 220 && tallest.y < 420 && tallest.z > 370, JSON.stringify(tallest))
})

test('heights are not one flat median, and no building stands in open water', async () => {
  const { tops, centres } = await model
  const heights = new Map()
  for (let i = 0; i < tops.length; i += 2) heights.set(centres[i] + ',' + centres[i + 1], tops[i])
  const count = new Map()
  let afloat = 0
  for (const [key, h] of heights) {
    assert.ok(Number.isFinite(h) && h > 0 && h < 420)
    const r = Math.round(h * 2) / 2
    count.set(r, (count.get(r) ?? 0) + 1)
    const [x, z] = key.split(',').map(Number)
    // Wharves stand over the water's edge: open water is wet 30 m away on every side.
    if (wet(x, z) && [[30, 0], [-30, 0], [0, 30], [0, -30]].every(([a, b]) => wet(x + a, z + b))) afloat++
  }
  assert.ok(Math.max(...count.values()) < heights.size * 0.3, 'one height for too many buildings')
  assert.ok(count.size > 120, `${count.size} different heights`)
  assert.ok(afloat < heights.size * 0.002, `${afloat} buildings afloat`)
})

test('the harbour is connected water where it is water, and dry land where it is land', () => {
  for (const [name, x, z] of [['under the arch', -427, -499], ['Sydney Cove', -330, 200], ['Farm Cove', 230, 250], ['the channel', 200, -420]]) assert.ok(wet(x, z), name)
  for (const [name, x, z] of [['the forecourt', -10, 180], ['Dawes Point', -600, -130], ['the Botanic Garden', -100, 700], ['Milsons Point', -250, -900]]) assert.ok(!wet(x, z), name)
})

test('the land rises from the harbour and lies flat beside it and at the slab edge', async () => {
  const { height } = await model
  let peak = 0
  for (let x = -2100; x <= 2100; x += 25) for (let z = -2500; z <= 2500; z += 25) {
    const h = height(x, z)
    assert.ok(h >= 0 && h < 95)
    peak = Math.max(peak, h)
    if (Math.abs(x) === 2100 || Math.abs(z) === 2500) assert.equal(h, 0)
  }
  assert.ok(peak > 60, `${peak} m`)
  for (const [x, z] of [[-427, -499], [-330, 200], [230, 250]]) assert.ok(height(x, z) < 1.5)
  assert.ok(height(-800, 250) > 15, 'Observatory Hill')
})

test('every Opera House shell is cut from one sphere and they rise to 67 m on their podium', () => {
  for (const row of SAILS) {
    const { at, c } = sailSurface(row)
    for (const t of [0, 0.3, 0.7, 1]) for (const f of [0, 0.4, 1]) assert.ok(Math.abs(at(t, f).distanceTo(c) - RADIUS) < 1e-6)
    assert.ok(Math.abs(at(0.5, 1).x) < 1e-6, 'the two halves do not meet on the ridge')
  }
  for (const lite of [false, true]) {
    const kit = recorder()
    opera(kit, lite)
    const bounds = new THREE.Box3()
    const surfaces = new Set()
    for (const g of kit.solids) {
      const { array } = g.attributes.position
      assert.ok(array.every(Number.isFinite) && g.attributes.uv.array.every(Number.isFinite), g.userData.surface)
      g.computeBoundingBox()
      bounds.union(g.boundingBox)
      surfaces.add(g.userData.surface)
    }
    assert.ok(Math.abs(bounds.max.y - 67) < 0.5, `${bounds.max.y} m`)
    assert.ok(bounds.max.z - bounds.min.z > 170 && bounds.max.z - bounds.min.z < 215 && bounds.max.x - bounds.min.x < 160)
    assert.deepEqual([...surfaces].sort(), ['ceramic', 'curtain', 'podium', 'vault'])
    assert.ok(kit.boxes.concat(kit.beams.flat(1)).flat().every(Number.isFinite))
  }
})

test('the Harbour Bridge spans 503 m to a 134 m crown, its deck and pylons where they are mapped', () => {
  assert.equal(SPAN, 503)
  assert.equal(chords(0)[1], CROWN)
  const [low, high] = chords(SPAN / 2)
  assert.ok(low < DECK && high > DECK, 'the arch does not pass through its own deck')
  for (const [s, x, z] of [[-282, -558, -251], [282, -297, -747]]) {
    const p = bridgePoint(s, 0, 0)
    assert.ok(Math.hypot(p[0] - x, p[2] - z) < 4)
  }
  const kit = recorder()
  harbourBridge(kit, false)
  let top = 0
  for (const [a, b, w] of kit.beams) {
    assert.ok([...a, ...b, w].every(Number.isFinite) && Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]) > 0)
    top = Math.max(top, a[1], b[1])
  }
  assert.ok(top >= CROWN && top < CROWN + 3)
  // Hangers: upright members from the deck to the lower chord, in pairs, across the middle of the span.
  const hangers = kit.beams.filter(([a, b]) => a[1] === DECK - 2 && a[0] === b[0] && a[2] === b[2])
  assert.ok(hangers.length >= 34 && hangers.length % 2 === 0, `${hangers.length} hangers`)
  const pylons = kit.solids.find((g) => g.userData.surface === 'granite')
  pylons.computeBoundingBox()
  assert.ok(Math.abs(pylons.boundingBox.max.y - 89) < 0.5)
})

test('the fleet keeps to navigable water, and a still harbour is a still picture', () => {
  for (let t = 0; t < 2400; t += 2) {
    fleetAt(t, wakes)
    FLEET.forEach((boat, i) => {
      const { x, y: z, z: hx, w: hz } = wakes[i]
      assert.ok(Math.hypot(hx, hz) <= 1.0001)
      const inside = ground(x, z, 1)
      assert.ok(inside === null || inside > 128, `${boat.kind} ${i} aground at ${x.toFixed()},${z.toFixed()}, ${t} s`)
    })
  }
  const a = fleetAt(40, wakes).slice(), p = wakes.map((v) => v.toArray())
  assert.deepEqual([fleetAt(40, wakes).slice(), wakes.map((v) => v.toArray())], [a, p])
})

test('the midday sun stands in the north, high in December and low in June', () => {
  const noonAt = (iso) => {
    const { altitude, azimuth } = getPosition(new Date(iso), ...center) // degrees, from north through east
    return [altitude, (azimuth + 360) % 360]
  }
  const [winter, north] = noonAt('2026-06-21T02:00Z')
  const [summer] = noonAt('2026-12-21T01:55Z')
  assert.ok(Math.abs(winter - 32.7) < 1.5, `${winter}`)
  assert.ok(Math.abs(summer - 79.5) < 1.5, `${summer}`)
  assert.ok(north < 5 || north > 355, `${north}`)
})

test('Sydney keeps its own clock through daylight saving and into tomorrow', () => {
  // cities.js reads its JSON the bundler's way, so Node reads the file instead.
  const source = readFileSync(new URL('../src/city/cities.js', import.meta.url), 'utf8')
  assert.match(source, /sydney: \{\s+tz: 'Australia\/Sydney'/)
  assert.deepEqual(Object.keys(models), ['new-york', 'london', 'paris', 'tokyo', 'sydney', 'mecca', 'hong-kong'])
  const city = { tz: 'Australia/Sydney' }
  assert.equal(localHour(city, new Date('2026-12-16T01:00Z')), 12) // AEDT, +11
  assert.equal(localHour(city, new Date('2026-06-21T02:00Z')), 12) // AEST, +10
  assert.equal(localHour(city, new Date('2026-12-15T13:30Z')), 0.5)
  // The clocks go back at 3 am on the first Sunday in April: two thirty happens twice.
  assert.equal(localHour(city, new Date('2026-04-04T15:30Z')), 2.5)
  assert.equal(localHour(city, new Date('2026-04-04T16:30Z')), 2.5)
})

test('the fifth batch entry drives Sydney, and its absence leaves the other four alone', async (t) => {
  const cities = Object.entries(models).map(([id, { center: [lat, lon] }]) => ({ id, lat, lon }))
  assert.equal(cities[4].id, 'sydney')
  let calls = 0, readings = 5
  t.mock.method(globalThis, 'fetch', async (url) => {
    const u = new URL(url)
    calls++
    assert.equal(u.searchParams.get('latitude').split(',').length, 7)
    assert.equal(u.searchParams.get('latitude').split(',')[4], '-33.8568')
    assert.equal(u.searchParams.get('longitude').split(',')[4], '151.2153')
    if (u.hostname.startsWith('air-quality')) return Response.json(Array(5).fill({ current: { us_aqi: 28 } }))
    return Response.json(Array.from({ length: readings }, (_, i) => ({ current: { time: '2026-12-17T07:00', weather_code: 61 + i }, timezone_abbreviation: i === 4 ? 'GMT+11' : 'X' })))
  })
  const all = await fetchCities(cities)
  assert.equal(calls, 2)
  assert.equal(all.sydney.current.code, 65)
  assert.equal(all.sydney.current.time, '2026-12-17T07:00')
  assert.equal(all.sydney.air.usAqi, 28)
  readings = 4
  const four = await fetchCities(cities)
  assert.equal(four.sydney, null)
  assert.equal(four.tokyo.current.code, 64)
})

test('shells, arch and pylons stay in frame at every shape of window, through the whole drift', () => {
  const pylons = [-296, 296].flatMap((s) => [-28, 28].map((x) => bridgePoint(s, x, 89)))
  const points = [...SAILS.flatMap((row) => {
    const { at, world } = sailSurface(row)
    return [world(at(0, 1), 1), world(at(1, 1), 1), world(at(0, 0), 1), world(at(0, 0), -1)]
  }), ...pylons, bridgePoint(0, -15, CROWN), bridgePoint(0, 15, CROWN)]
  let last
  for (let aspect = 0.45; aspect < 2.5; aspect += 0.05) {
    const f = framing('sydney', aspect)
    if (last) assert.ok(Math.abs(f.bearing - last.bearing) < 4.5 && Math.abs(f.fov - last.fov) < 5, `jump at ${aspect}`)
    last = f
    const camera = new THREE.PerspectiveCamera(f.fov, aspect, nearPlane('sydney'), 120000)
    const focus = new THREE.Vector3(f.at[0], f.at[1], -f.at[2])
    for (const yaw of [-1.65, 0, 1.65]) for (const pitch of [-0.18, 0.18]) {
      camera.position.setFromSphericalCoords(f.distance, THREE.MathUtils.degToRad(90 - f.elevation - pitch), -THREE.MathUtils.degToRad(f.bearing + yaw)).add(focus)
      camera.lookAt(focus)
      camera.updateMatrixWorld()
      for (const point of points) {
        const p = new THREE.Vector3(...point).project(camera)
        assert.ok(Math.abs(p.x) < 0.985 && p.y < 0.55 && p.y > -0.45 && Math.abs(p.z) < 1, [aspect.toFixed(2), yaw, point.map(Math.round), p.x.toFixed(2), p.y.toFixed(2)].join(' '))
      }
      // The lens itself hangs over open water, clear of every mast.
      assert.ok(camera.position.y > 60)
    }
  }
  assert.notDeepEqual(FRAMES.sydney.wide, FRAMES.sydney.tall)
})

test("the towers beyond the slab do not repeat the slab's, and Sydney's shaders stay out of the other cities", () => {
  const { towers } = JSON.parse(read('-context.json'))
  const buf = read('-context.bin')
  assert.equal(buf.length, towers * 24)
  for (let i = 0; i < buf.length; i += 24) {
    assert.ok(Math.abs(buf.readFloatLE(i)) > halfLength - 15 || Math.abs(buf.readFloatLE(i + 4)) > halfWidth - 15)
  }
  for (const file of readdirSync(new URL('../src/city/real/', import.meta.url))) {
    if (!/^(tokyo|london|paris|clouds|atmosphere)\.js$/.test(file)) continue
    assert.doesNotMatch(readFileSync(new URL('../src/city/real/' + file, import.meta.url), 'utf8'), /sydney|uWakes|harbour/i, file)
  }
})
