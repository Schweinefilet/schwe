import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js'
import { BufferAttribute } from 'three'
import { tokyoTops } from '../src/city/tokyo.js'
import { skytree, nodeAt, SKYTREE } from '../src/city/real/skytree.js'
import { asahi } from '../src/city/real/sumida.js'
import { roofField } from '../src/city/real/detail.js'
import { localHour } from '../src/city/look.js'
import { fetchCities } from '../src/content/cityWeather.js'
import models from '../src/content/models.json' with { type: 'json' }
import { TOKYO } from '../src/city/real/tokyo.js'
import { NIGHTS } from '../src/city/plaster.js'

const read = (name) => readFileSync(new URL('../public/models/tokyo' + name, import.meta.url))
test('Tokyo production GLB resolves the three tower parts, hall, offices and both road decks', async () => {
  const data = read('.glb')
  const { scene } = await new GLTFLoader()
    .setMeshoptDecoder(MeshoptDecoder)
    .parseAsync(data.buffer.slice(data.byteOffset, data.byteOffset + data.byteLength), '')
  scene.updateMatrixWorld()
  const mesh = scene.children[0]
  const g = mesh.geometry
  g.setAttribute('bake', g.attributes.color)
  const { tops, centres, peaks, kinds } = tokyoTops(g, mesh.matrixWorld)
  const landmarks = new Map()
  for (let i = 0; i < tops.length; i += 2) {
    const id = tops[i + 1]
    if (!id) continue
    if (!landmarks.has(id)) landmarks.set(id, new Set())
    landmarks.get(id).add([centres[i], centres[i + 1], Math.round(tops[i])].join(','))
  }
  assert.deepEqual(
    [...landmarks.keys()].sort((a, b) => a - b),
    [1, 2, 3, 4, 5, 32],
  )
  assert.deepEqual(landmarks.get(32), new Set(['-368,-12,9', '-506,191,9']))
  assert.equal(landmarks.get(1).size, 3)
  assert.equal(peaks.filter((p) => Math.hypot(p.x - 698, p.z + 5) < 25).length, 1)
  assert.deepEqual(peaks.filter((p) => Math.hypot(p.x + 139, p.z + 65) < 40), [{ x: -156, y: 84.75, z: -77 }])
  assert.ok(Math.abs(peaks[0].y - 634) < 0.5)
  g.setAttribute('top', new BufferAttribute(tops, 2))
  g.setAttribute('kind', new BufferAttribute(kinds, 4, true))
  const { texture, ridges } = roofField(mesh, 'tokyo')
  // Most small houses carry a pitched roof; nothing over four storeys does.
  assert.ok(ridges.length > 8000, `${ridges.length} pitched roofs`)
  assert.equal(texture.image.data[511 * 1024 + 599], 254)
  const meta = JSON.parse(read('-context.json'))
  const buf = read('-context.bin')
  assert.equal(buf.length, meta.towers * 24)
  for (let i = 0; i < buf.length; i += 24) {
    const x = buf.readFloatLE(i),
      z = buf.readFloatLE(i + 4)
    assert.ok(Math.abs(x) > 2190 || Math.abs(z) > 1540, 'duplicate context tower')
  }
})

test('Skytree rises from a 68 m triangle to a round truss, two viewing levels and 634 m tip', () => {
  const p = nodeAt(0, 0),
    q = nodeAt(6, 0)
  assert.ok(Math.abs(Math.hypot(q[0] - p[0], q[2] - p[2]) - 68) < 0.001)
  for (let i = 0; i < 18; i++) {
    const [x, , z] = nodeAt(i, 315)
    assert.ok(Math.abs(Math.hypot(x - SKYTREE[0], z - SKYTREE[1]) - 18.2) < 0.001)
  }
  let peak = 0,
    braces = 0
  const decks = []
  const groups = new Set()
  const solids = []
  skytree({
    finish(name, draw) {
      groups.add(name)
      draw()
    },
    solid(geometry, colour, glow) {
      geometry.computeBoundingBox()
      const { min, max } = geometry.boundingBox
      assert.ok([...min, ...max].every(Number.isFinite))
      assert.equal(glow?.length ?? 3, 3)
      solids.push(geometry)
      if (max.x - min.x > 36) decks.push((max.y + min.y) / 2)
      geometry.dispose()
    },
    box(x, y, z, w, h, d) {
      assert.ok([x, y, z, w, h, d].every(Number.isFinite))
      peak = Math.max(peak, y + h / 2)
      if (w > 39) decks.push(y)
    },
    beam(a, b) {
      assert.ok(a.concat(b).every(Number.isFinite))
      if (a[1] !== b[1] && a[0] !== b[0]) braces++
    },
  })
  assert.equal(peak, 634)
  assert.ok(braces > 800)
  assert.ok(decks.some((h) => Math.abs(h - 347) < 5) && decks.some((h) => Math.abs(h - 448) < 6))
  assert.ok(solids.length >= 10 && groups.has('glass') && groups.has('paint'))
  assert.doesNotMatch(TOKYO.ground + TOKYO.facade + NIGHTS.tokyo.frag, /rimLight|parisNight|londonNight|reflectedEye/i)
})

test('fourth batch entry drives Tokyo after the JST date change and air alone cannot replace a reading', async (t) => {
  const cities = Object.entries(models).map(
    ([
      id,
      {
        center: [lat, lon],
      },
    ]) => ({ id, lat, lon }),
  )
  assert.equal(cities[3].id, 'tokyo')
  assert.equal(localHour({ tz: 'Asia/Tokyo' }, new Date('2026-11-21T21:25Z')), 6 + 25 / 60)
  let calls = 0,
    unavailable = false
  t.mock.method(globalThis, 'fetch', async (url) => {
    const u = new URL(url)
    calls++
    assert.equal(u.searchParams.get('latitude').split(',')[3], '35.71')
    assert.equal(u.searchParams.get('longitude').split(',')[3], '139.803')
    assert.equal(u.searchParams.get('timezone'), 'auto')
    const reading = u.hostname.startsWith('air-quality')
      ? { current: { us_aqi: 42 } }
      : unavailable
        ? null
        : { current: { time: '2026-11-22T06:25', weather_code: 63 }, timezone_abbreviation: 'JST' }
    return Response.json([null, null, null, reading])
  })
  const { tokyo } = await fetchCities(cities)
  assert.equal(calls, 2)
  assert.equal(tokyo.air.usAqi, 42)
  assert.equal(tokyo.current.code, 63)
  assert.equal(tokyo.tzAbbr, 'JST')
  unavailable = true
  assert.equal((await fetchCities(cities)).tokyo, null)
})

test('the avenues lamps and traffic follow are the mapped ones: on the ground, over the river on decks', () => {
  const { streets, box } = JSON.parse(read('-context.json'))
  assert.ok(streets.length > 200)
  let high = 0
  for (const [kind, ...v] of streets) {
    assert.ok([0, 1, 2, 3].includes(kind))
    assert.ok(v.length >= 6 && v.length % 3 === 0)
    for (let i = 0; i < v.length; i += 3) {
      const [x, y, z] = [v[i], v[i + 1] / 10, v[i + 2]]
      assert.ok(x > box.x0 && x < box.x1 && z > box.z0 && z < box.z1)
      assert.ok(kind === 0 ? y === 18 : y >= 0 && y < 9.2) // the expressway rides its own viaduct
      if (kind) high = Math.max(high, y)
    }
  }
  assert.ok(high > 9)
  // Azuma-bashi and Komagata-bashi: a road passes over the middle of each.
  for (const [x, z] of [[-368, -12], [-506, 191]]) {
    const near = streets.some(([, ...v]) => {
      for (let i = 3; i < v.length; i += 3) {
        const [ax, az, bx, bz] = [v[i - 3], v[i - 1], v[i], v[i + 2]]
        const l = (bx - ax) ** 2 + (bz - az) ** 2
        const t = Math.max(0, Math.min(1, ((x - ax) * (bx - ax) + (z - az) * (bz - az)) / l))
        if (Math.hypot(x - ax - t * (bx - ax), z - az - t * (bz - az)) < 9 && v[i - 2] > 60) return true
      }
      return false
    })
    assert.ok(near, `no road over ${x},${z}`)
  }
})

test('the Asahi group stands on its mapped footprints at its real heights', () => {
  let top = 0
  const check = (x, y, z) => {
    assert.ok(x > -275 && x < -105 && z > -110 && z < 90 && y > -1, `stray piece at ${x},${y},${z}`)
    top = Math.max(top, y)
  }
  asahi({
    box: (x, y, z, w, h) => check(x, y + h / 2, z),
    finish: (_, draw) => draw(),
    solid(geometry) {
      const p = geometry.attributes.position
      for (let i = 0; i < p.count; i++) check(p.getX(i), p.getY(i), p.getZ(i))
      geometry.dispose()
    },
  })
  assert.ok(top > 94 && top < 106, `top ${top}`)
})

test('Tokyo and Sydney take the open sky, and its ground map marks the avenues', () => {
  const source = readFileSync(new URL('../src/city/real/RealCity.jsx', import.meta.url), 'utf8')
  assert.deepEqual(source.split('\n').filter(s => s.includes('openSky: true')).map(s => s.trim().split(':')[0].replaceAll("'", '')).sort(), ['hong-kong', 'mecca', 'sydney', 'tokyo'])
  const png = read('-ground.png')
  assert.equal(png.readUInt32BE(16), 1125)
  assert.equal(png[25], 2) // RGB: occlusion, water, avenues
})

test('most of Tokyo stands at a surveyed height: the low city is not one flat median', async () => {
  const data = read('.glb')
  const { scene } = await new GLTFLoader()
    .setMeshoptDecoder(MeshoptDecoder)
    .parseAsync(data.buffer.slice(data.byteOffset, data.byteOffset + data.byteLength), '')
  scene.updateMatrixWorld()
  const mesh = scene.children[0]
  mesh.geometry.setAttribute('bake', mesh.geometry.attributes.color)
  const { tops, centres } = tokyoTops(mesh.geometry, mesh.matrixWorld)
  const heights = new Map()
  for (let i = 0; i < tops.length; i += 2) heights.set([centres[i], centres[i + 1]].join(), Math.round(tops[i] * 2) / 2)
  const count = new Map()
  for (const h of heights.values()) count.set(h, (count.get(h) ?? 0) + 1)
  assert.ok(Math.max(...count.values()) < heights.size * 0.12, 'one height for too many buildings')
  assert.ok(count.size > 90, 'too few different heights')
  const meta = JSON.parse(read('-context.json'))
  assert.ok(meta.surveyed > 380000 && meta.towers > 14000)
})
