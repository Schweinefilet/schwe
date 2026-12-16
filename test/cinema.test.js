import { test } from 'node:test'
import assert from 'node:assert/strict'
import * as THREE from 'three'
import { champ, eiffel, illuminated } from '../src/city/real/eiffel.js'
import { FRAMES, framing, nearPlane } from '../src/city/real/camera.js'
import { roofField } from '../src/city/real/detail.js'
import { renderRatio } from '../src/core/gpuScore.js'
import { realLookFor } from '../src/city/real/look.js'

test('the landmark stays in frame between portrait and landscape, including drift', () => {
  // East, height, south. Same axes as the landmark classifiers.
  const landmarks = {
    'new-york': [-1661, 418, 2133],
    london: [-1295, 72, 515],
    paris: [-1867.6, 276, 81.5],
    tokyo: [698, 634, -5],
  }
  for (const [id, point] of Object.entries(landmarks)) {
    assert.deepEqual(framing(id, 0.55).at, FRAMES[id].tall.at)
    assert.deepEqual(framing(id, 1.8).at, FRAMES[id].wide.at)
    for (const aspect of [0.38, 0.46, 0.63, 0.75, 1, 1.25, 1.57, 1.78, 2.4]) {
      const { at, fov, bearing, elevation, distance } = framing(id, aspect)
      for (const drift of [-1, 0, 1]) {
        const camera = new THREE.PerspectiveCamera(fov, aspect, nearPlane(id), 120000)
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

test('the Paris beacon follows the local floodlight curfew', () => {
  assert.equal(illuminated(11, 23.74), true)
  assert.equal(illuminated(11, 23.75), false)
  assert.equal(illuminated(7, 0.99), true)
  assert.equal(illuminated(8, 1), false)
  assert.equal(illuminated(11, 7), false)
})

test('the tower has four separate footings, open ironwork, three galleries and a 330 m tip', () => {
  const boxes = []
  let braces = 0
  eiffel({
    box(x, y, z, w, h, d) {
      assert.ok([x, y, z, w, h, d].every(Number.isFinite))
      assert.ok(w > 0 && h > 0 && d > 0)
      boxes.push({ x, y, z, w, h })
    },
    beam(a, b, width) {
      assert.ok([...a, ...b, width].every(Number.isFinite))
      assert.ok(width > 0 && a.some((n, i) => n !== b[i]))
      if (a[1] !== b[1]) braces++
    },
  })
  assert.ok(braces > 1500)
  const bases = boxes.filter(({ y }) => y < 4)
  assert.equal(bases.length, 4)
  for (const sign of [-1, 1])
    for (const other of [-1, 1]) {
      const [x, , z] = champ(50 * sign, 0, 50 * other)
      assert.ok(bases.some((b) => b.x === x && b.z === z && b.w === 25))
    }
  for (const y of [57.6, 115.7, 276.1]) assert.ok(boxes.some((b) => b.y === y && b.w >= 17))
  assert.equal(Math.max(...boxes.map((b) => b.y + b.h / 2)), 330)
})

test('the palace towers, Eye and full Eiffel silhouette clear the controls during camera drift', () => {
  const points = {
    london: [
      [-1633, 54, 807],
      [-1294, 135, 515],
      [-1688, 86, 1069],
    ],
    paris: [champ(0, 330, 0), ...[-1, 1].flatMap((x) => [-1, 1].map((z) => champ(x * 62.5, 0, z * 62.5)))],
  }
  for (const [id, landmarks] of Object.entries(points)) {
    for (const aspect of [0.38, 0.46, 0.63, 0.75, 1, 1.25, 1.57, 1.78, 2.4]) {
      const { at, fov, distance, bearing, elevation } = framing(id, aspect)
      const focus = new THREE.Vector3(at[0], at[1], -at[2])
      const camera = new THREE.PerspectiveCamera(fov, aspect, nearPlane(id), 120000)
      for (const da of [-1.65, 1.65])
        for (const de of [-0.18, 0.18]) {
          camera.position
            .setFromSphericalCoords(distance, THREE.MathUtils.degToRad(90 - elevation - de), -THREE.MathUtils.degToRad(bearing + da))
            .add(focus)
          camera.lookAt(focus)
          camera.updateMatrixWorld()
          for (const point of landmarks) {
            const p = new THREE.Vector3(...point).project(camera)
            assert.ok(Math.abs(p.x) < 0.94 && p.y < (aspect < 0.75 ? 0.73 : 0.81) && p.y > -0.74 && Math.abs(p.z) < 1, [
              id,
              aspect,
              p.toArray(),
            ])
          }
        }
    }
  }
})
