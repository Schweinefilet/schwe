import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import * as THREE from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js'
import models from '../src/content/models.json' with { type: 'json' }
import { keepBuilding, surfaceRoad } from '../scripts/models/mecca.mjs'
import { elevation, gradedGround } from '../src/city/real/terrain.js'
import { KAABA, minarets, precinct } from '../src/city/real/precinct.js'
import { CLOCK, hotels, clockAngles } from '../src/city/real/abraj.js'
import { framing, nearPlane } from '../src/city/real/camera.js'
import { cityClock } from '../src/city/plaster.js'
import { localHour } from '../src/city/look.js'
import { realLookFor } from '../src/city/real/look.js'
import { localTimeString } from '../src/core/clock.js'
import { fetchCities } from '../src/content/cityWeather.js'

const city = { id: 'mecca', tz: 'Asia/Riyadh', lat: models.mecca.center[0], lon: models.mecca.center[1], axisBearing: 90 }
const read = (path) => readFileSync(new URL('../' + path, import.meta.url))
const data = read('public/models/mecca.glb')
const model = new GLTFLoader()
  .setMeshoptDecoder(MeshoptDecoder)
  .parseAsync(data.buffer.slice(data.byteOffset, data.byteOffset + data.byteLength), '')

test('Mecca registration, map replacement, height provenance and credits', async () => {
  assert.deepEqual(Object.keys(models), ['new-york', 'london', 'paris', 'tokyo', 'sydney', 'mecca', 'hong-kong'])
  assert.deepEqual(models.mecca, { name: 'Mecca', center: [21.42249, 39.8262], axisBearing: 90, halfLength: 2400, halfWidth: 2400 })
  const id = '7b53d903-bc98-4bd7-8b86-1b05b34400c2'
  assert.ok(!keepBuilding({ id }) && !keepBuilding({ building_id: id }) && keepBuilding({ id: 'neighbour' }))
  const { scene, asset } = await model
  assert.match(asset.copyright, /Copernicus WorldDEM-30/)
  assert.equal(scene.userData.datum, 292)
  assert.deepEqual(scene.userData.heights, { mapped: 88, floors: 8, residual: 4317, local: 11669, assumed: 539 })
  const context = JSON.parse(read('public/models/mecca-context.json'))
  assert.equal(context.surveyed, 27791)
  assert.equal(read('public/models/mecca-context.bin').length, context.towers * 24)
})

test('signed relief matches the shipped grid, meshes and construction datum', async () => {
  const { scene } = await model
  const bytes = gunzipSync(read('scripts/models/mecca-relief.gz'))
  assert.deepEqual(Buffer.from(scene.userData.relief, 'base64'), bytes)
  const h = elevation(scene)
  for (const [x, z] of [KAABA, [CLOCK[0], CLOCK[2]]]) assert.equal(h(x, z), 0)
  // The west expansion climbs the slope. Bases extend under the halls.
  for (const [x,z] of minarets) assert.ok(h(x,z)>=0 && h(x,z)<10)
  const sample = (i, j) => bytes.readInt16LE(2 * (381 * j + i)) / 2
  assert.equal(h(-12000, 12000), sample(0, 380))
  assert.equal(h(2400, -6000), sample(270, 50))
  assert.equal(h(2400 + 15, -6000 + 15), 0.5 * sample(270, 50) + 0.25 * (sample(271, 50) + sample(270, 51)))
  for (const depth of [0, 160]) {
    const g = gradedGround('mecca', h, depth)
    const p = g.attributes.position
    for (let i = 0; i < p.count; i += 11) {
      if (depth && p.getY(i) === -depth / 2) continue
      assert.equal(p.getY(i), depth / 2 + h(p.getX(i), p.getZ(i)))
    }
    g.computeBoundingBox()
    assert.ok(g.boundingBox.max.y > 300)
    assert.ok(g.boundingBox.min.y < 0)
    g.dispose()
  }
})

test('tunnel intervals are cut by arc length across polyline bends', () => {
  const line = [
    [0, 0],
    [6, 0],
    [6, 2],
  ]
  assert.deepEqual(surfaceRoad(line), [line])
  assert.deepEqual(surfaceRoad(line, [{ values: ['is_tunnel'] }]), [])
  assert.deepEqual(surfaceRoad(line, [{ values: ['is_tunnel'], between: [0.5, 0.875] }]), [
    [
      [0, 0],
      [4, 0],
    ],
    [
      [6, 1],
      [6, 2],
    ],
  ])
})

test('landmarks and the four local clock faces survive both materials and detail levels', () => {
  assert.equal(minarets.length, 13)
  assert.equal(hotels.length, 6)
  for (const lite of [false, true])
    for (const plaster of [false, true]) {
      const group = new THREE.Group()
      precinct(group, lite, plaster)
      const shape = (name) => group.children.find((m) => m.material.customProgramCacheKey() === 'mecca' + name + plaster)
      const dial = shape('dial')
      assert.equal(dial.count, 4)
      const shader = { ...THREE.ShaderLib.standard, uniforms: {} }
      dial.material.onBeforeCompile(shader)
      assert.equal(shader.uniforms.uHour, cityClock.mecca.uHour)
      assert.match(shader.fragmentShader, /mod\(uHour,12\./)
      const cloth = shape('cloth')
      const m = new THREE.Matrix4()
      cloth.getMatrixAt(0, m)
      const c = new THREE.Vector3().setFromMatrixPosition(m)
      assert.ok(c.distanceTo(new THREE.Vector3(KAABA[0], 7.36, KAABA[1])) < 0.001)
      for (const mesh of group.children) {
        assert.ok(mesh.castShadow && mesh.receiveShadow)
        assert.ok(mesh.instanceMatrix.array.every(Number.isFinite))
        mesh.geometry.dispose()
        mesh.material.dispose()
        mesh.dispose()
      }
    }
})

test('the court, clock and crescent stay inside the drifting camera', () => {
  for (let a = 38; a <= 270; a += 2)
    for (const yaw of [-1.65, 1.65])
      for (const pitch of [-0.18, 0.18]) {
        const v = framing('mecca', a / 100)
        const b = ((v.bearing + yaw) * Math.PI) / 180,
          e = ((v.elevation + pitch) * Math.PI) / 180
        const [x, y, north] = v.at,
          d = v.distance * Math.cos(e)
        const camera = new THREE.PerspectiveCamera(v.fov, a / 100, nearPlane('mecca'), 120000)
        camera.position.set(x - d * Math.sin(b), y + v.distance * Math.sin(e), -north + d * Math.cos(b))
        camera.lookAt(x, y, -north)
        camera.updateMatrixWorld()
        for (const pt of [[KAABA[0], 0, KAABA[1]], CLOCK, [CLOCK[0], 601, CLOCK[2]]]) {
          const p = new THREE.Vector3(...pt).project(camera)
          assert.ok(Math.max(Math.abs(p.x), Math.abs(p.y), Math.abs(p.z)) < 1, JSON.stringify({ a, pt, p }))
        }
      }
})

test('clock hands follow Riyadh minutes across midnight and seasons', () => {
  for (const day of ['06-21', '12-17']) {
    const time = new Date('2026-' + day + 'T18:30Z')
    assert.equal(localTimeString(city, time), '21:30')
    assert.deepEqual(clockAngles(localHour(city, time)), [9.5 * (Math.PI / 6), Math.PI])
    assert.deepEqual(clockAngles(localHour(city, new Date('2026-' + day + 'T21:00Z'))), [0, 0])
    assert.ok(realLookFor(city, time, null).night > 0.99)
  }
})

test('the sixth forecast and air reading fail independently, with no invented weather', async (t) => {
  const cities = Object.entries(models).map(
    ([
      id,
      {
        center: [lat, lon],
      },
    ]) => ({ id, lat, lon }),
  )
  const date = new Date('2026-12-17T09:16Z')
  let fail,
    queries = []
  t.mock.method(console, 'warn', () => {})
  t.mock.method(globalThis, 'fetch', async (url) => {
    const u = new URL(url)
    queries.push(u.searchParams)
    const air = u.hostname.startsWith('air-')
    if (fail === (air ? 'air' : 'forecast')) throw Error('unavailable')
    return Response.json(
      cities.map((_, i) => ({
        current: air ? { pm2_5: 10 + i } : { weather_code: i === 5 ? 65 : 0, visibility: 950, rain: 3, interval: 900 },
      })),
    )
  })
  const { mecca } = await fetchCities(cities)
  assert.equal(queries.length, 2)
  for (const q of queries) {
    assert.equal(q.get('latitude').split(',')[5], '21.42249')
    assert.equal(q.get('longitude').split(',')[5], '39.8262')
    assert.equal(q.get('timezone'), 'auto')
  }
  assert.equal(mecca.air.pm25, 15)
  assert.equal(mecca.current.mmPerHour, 12)
  const wet = realLookFor(city, date, mecca),
    clear = realLookFor(city, date, null)
  assert.ok(wet.wet > clear.wet && wet.mieExt > clear.mieExt)
  fail = 'air'
  assert.equal((await fetchCities(cities)).mecca.current.code, 65)
  fail = 'forecast'
  assert.equal((await fetchCities(cities)).mecca, null)
})

test('no two visible roofs of the precinct and the tower share a height', () => {
  for (const lite of [false, true]) {
    const group = new THREE.Group()
    precinct(group, lite, false)
    const boxes = []
    const m = new THREE.Matrix4(), p = new THREE.Vector3(), q = new THREE.Quaternion(), s = new THREE.Vector3(), e = new THREE.Euler(), c = new THREE.Color()
    for (const mesh of group.children) {
      const key = mesh.material.customProgramCacheKey()
      if (!/(box|hotel|cloth|dial)false$/.test(key)) continue
      for (let i = 0; i < mesh.count; i++) {
        mesh.getMatrixAt(i, m)
        m.decompose(p, q, s)
        e.setFromQuaternion(q)
        if (Math.abs(e.x) > 1e-3 || Math.abs(e.z) > 1e-3) continue
        mesh.getColorAt(i, c)
        boxes.push({ key, x: p.x, z: p.z, bottom: p.y - s.y / 2, top: p.y + s.y / 2, w: s.x, d: s.z, a: e.y, c: c.getHex(), r: Math.hypot(s.x, s.z) / 2 })
      }
    }
    const inside = (P, x, z) => {
      const dx = x - P.x, dz = z - P.z, co = Math.cos(P.a), sn = Math.sin(P.a)
      return Math.abs(dx * co - dz * sn) < P.w / 2 && Math.abs(dx * sn + dz * co) < P.d / 2
    }
    boxes.sort((a, b) => a.top - b.top)
    const fights = []
    for (let i = 0; i < boxes.length; i++)
      for (let j = i + 1; j < boxes.length && boxes[j].top - boxes[i].top < 0.01; j++) {
        const A = boxes[i], B = boxes[j]
        if ((A.c === B.c && A.key === B.key) || Math.hypot(A.x - B.x, A.z - B.z) > A.r + B.r) continue
        const [x, z] = inside(A, B.x, B.z) ? [B.x, B.z] : inside(B, A.x, A.z) ? [A.x, A.z] : []
        if (x === undefined) continue
        const covered = boxes.some((C) => C.bottom <= A.top + 0.01 && C.top > A.top + 0.05 && inside(C, x, z))
        if (!covered) fights.push([A.top, x, z])
      }
    assert.deepEqual(fights, [], 'coplanar roofs (lite ' + lite + ')')
  }
})
