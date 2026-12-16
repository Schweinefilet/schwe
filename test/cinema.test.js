import { test } from 'node:test'
import assert from 'node:assert/strict'
import * as THREE from 'three'
import { FRAMES, framing } from '../src/city/real/camera.js'
import { roofField } from '../src/city/real/detail.js'
import { renderRatio } from '../src/core/gpuScore.js'
import { realLookFor } from '../src/city/real/look.js'

test('the landmark stays in frame between portrait and landscape, including drift', () => {
  // East, height, south. Same axes as the landmark classifiers.
  const landmarks = {
    'new-york': [-1661, 418, 2133],
    london: [-1295, 72, 515],
    paris: [-1867.6, 276, 81.5],
  }
  for (const [id, point] of Object.entries(landmarks)) {
    assert.deepEqual(framing(id, 0.55).at, FRAMES[id].tall.at)
    assert.deepEqual(framing(id, 1.8).at, FRAMES[id].wide.at)
    for (const aspect of [0.38, 0.46, 0.63, 0.75, 1, 1.25, 1.57, 1.78, 2.4]) {
      const { at, fov, bearing, elevation, distance } = framing(id, aspect)
      for (const drift of [-1, 0, 1]) {
        const camera = new THREE.PerspectiveCamera(fov, aspect, 2000, 120000)
        const focus = new THREE.Vector3(at[0], at[1], -at[2])
        const az = THREE.MathUtils.degToRad(bearing + drift * 1.65)
        const el = THREE.MathUtils.degToRad(elevation + drift * 0.18)
        camera.position.setFromSphericalCoords(distance, Math.PI / 2 - el, -az).add(focus)
        camera.lookAt(focus)
        camera.updateMatrixWorld()
        const p = new THREE.Vector3(...point).project(camera)
        assert.ok(Math.max(Math.abs(p.x), Math.abs(p.y), Math.abs(p.z)) < 1, [id, aspect, p.toArray()].join(' '))
      }
    }
  }
})

function block({ landmark = 0, lit = 1, slope = 0 } = {}) {
  const g = new THREE.BufferGeometry()
  const attr = (data, n) => new THREE.Float32BufferAttribute(data, n)
  g.setAttribute('position', attr([0, 5, 0, 0, 5, 6, 9, 5 + slope, 6, 9, 5, 0], 3))
  g.setAttribute('bake', attr(Array(4).fill([1, 0.6, lit, 1]).flat(), 4))
  g.setAttribute('top', attr(Array(4).fill([10, landmark]).flat(), 2))
  g.setIndex([0, 1, 2, 2, 3, 0])
  const mesh = new THREE.Mesh(g)
  mesh.scale.setScalar(2)
  mesh.position.set(-8, 0, 16)
  mesh.updateMatrixWorld()
  return mesh
}

test('height field decodes the model transform and keeps details on the roof', () => {
  const { texture, fittings, ridges } = roofField(block(), 'london')
  const pixels = texture.image.data
  assert.equal(pixels[514 * 1024 + 512], 5)
  assert.equal(pixels[512 * 1024 + 512], 0)
  assert.equal(fittings.length, 2)
  assert.ok(fittings.every(({ x, z }) => x > -8 && x < 10 && z > 16 && z < 28))
  assert.equal(ridges.length, 1)
  assert.equal(ridges[0].width, 18)
  assert.equal(roofField(block(), 'new-york').ridges.length, 0)
})

test('no procedural additions on landmarks, bridge decks or sloping faces', () => {
  for (const opts of [{ landmark: 15 }, { lit: 0 }, { slope: 2 }]) {
    const { fittings, ridges } = roofField(block(opts), 'paris')
    assert.equal(fittings.length + ridges.length, 0)
  }
})

test('full quality preserves 1080p and caps Retina and 4K buffers', () => {
  assert.equal(renderRatio(1920, 1080, 1, false), 1)
  assert.equal(renderRatio(390, 844, 3, true), 1.5)
  for (const lite of [true, false]) {
    const ratio = renderRatio(3840, 2160, 2, lite)
    assert.ok(3840 * 2160 * ratio ** 2 <= (lite ? 1600000 : 3000000) + 1)
  }
})

test('snow and fog occlude direct light without changing the true solar position', () => {
  const city = { lat: 48.859, lon: 2.32, tz: 'Europe/Paris' }
  const date = new Date('2026-11-22T11:50:00Z')
  const clear = realLookFor(city, date, null)
  for (const code of [73, 45]) {
    const look = realLookFor(city, date, { current: { code, visibilityM: 700, snowCm: 0.6 } })
    assert.deepEqual(look.sunTrue, clear.sunTrue)
    assert.ok(look.mieExt > clear.mieExt)
    assert.equal(look.sunThrough, 0)
    assert.ok(code === 73 ? look.snow > 0 && look.rain === 0 : look.fog > 0)
  }
})
