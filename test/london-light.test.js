import assert from 'node:assert/strict'
import test from 'node:test'
import * as THREE from 'three'
import { FRAMES } from '../src/city/real/camera.js'
import { realLookFor } from '../src/city/real/look.js'
import { LIGHTS, fitPlinth, lightUniforms, lowSunBalance, easedContrast, nearExposure, shadowPoints } from '../src/city/real/cityLight.js'
import { lampMap } from '../src/city/real/london.js'

const city = { id: 'london', lat: 51.508, lon: -0.101, tz: 'Europe/London', offset: [40000, 0, 0] }
const view = FRAMES.london
const at = time => realLookFor(city, new Date('2026-' + time + ':00Z'), null)

test('the London shadow fit translates local receivers once and preserves fine detail through the year', () => {
  for (const [frame, aspect] of [[view.wide, 16/9], [view.tall, 390/844]]) {
    const points = shadowPoints(frame, aspect, 2150, 160)
    for (const time of ['11-22T12:00','11-22T15:10','06-21T04:10','06-21T19:30']) {
      const light = new THREE.DirectionalLight()
      fitPlinth(light, city, at(time).sunDir, 4096, points)
      light.updateMatrixWorld()
      light.shadow.updateMatrices(light)
      assert.ok(lightUniforms.uNearFit.value.w < 0.65)
      for (const point of points) {
        const uv = new THREE.Vector3(...point).add(new THREE.Vector3(...city.offset)).applyMatrix4(light.shadow.matrix)
        assert.ok(uv.toArray().every(x => x > 0 && x < 1), time + ' ' + uv.toArray())
      }
      light.dispose()
    }
  }
})

test('the Westminster light volume encloses the Palace and Eye at a finer pitch than Manhattan', () => {
  const { span, centre, grid, step } = LIGHTS.london
  assert.equal(grid, false)
  assert.ok(step < span / 384 && span / 384 < 7)
  for (const [x,z] of [[-1688,1069],[-1294,515],[-1903,944]]) {
    assert.ok(Math.max(Math.abs(x-centre[0]), Math.abs(z-centre[1])) < span/2-240)
  }
})

test('the London dome meter is bounded, responds to daylight and separates rain from snow', () => {
  const look = at('11-22T12:00')
  const meter = (l, sky) => nearExposure(l, [sky,sky,sky], view.wide, 1.15)
  assert.ok(meter(look, 40) < meter(look, 10))
  assert.equal(meter(at('11-22T23:00'), 0), 1.15)
  const grey = { ...look, cover: 1, sunThrough: 0 }
  assert.ok(meter({...grey, rain: 0.6}, 10) < meter(grey, 10))
  assert.ok(meter({...grey, snow: 0.6}, 10) > meter(grey, 10))
})

test('lamp pools follow the lamp positions, fall off, and exclude lights below street level', () => {
  const geometry = new THREE.BufferGeometry()
  geometry.setAttribute('lamp', new THREE.InstancedBufferAttribute(new Float32Array([5,3,1,5,3,1]), 3))
  const mesh = new THREE.InstancedMesh(geometry, new THREE.MeshBasicMaterial(), 2)
  mesh.setMatrixAt(0, new THREE.Matrix4().makeTranslation(-1569, 8, 791))
  mesh.setMatrixAt(1, new THREE.Matrix4().makeTranslation(-1369, 3, 791))
  const texture = lampMap({children:[mesh]}, LIGHTS.london.lamps)
  const pixel = texture.image.data
  const centre = 651*1024 + 367
  assert.ok(pixel[centre] > pixel[centre+3] && pixel[centre+3] > 0)
  assert.equal(pixel[centre+100], 0)
  texture.dispose()
  mesh.material.dispose()
  mesh.dispose()
  geometry.dispose()
})

test('the low-sun white balance eases in and out and leaves noon and night alone', () => {
  const day = [0.99, 1.01, 1.065]
  for (const alt of [18, 40, 62, -4, -20]) assert.deepEqual(lowSunBalance(day, alt), day)
  const low = lowSunBalance(day, 3)
  assert.ok(low[0] / low[1] > day[0] / day[1])
  for (let alt = -5; alt < 15; alt += 0.1) {
    const a = lowSunBalance(day, alt), b = lowSunBalance(day, alt + 0.1)
    assert.ok(a.every((v, i) => Math.abs(v - b[i]) < 0.003))
  }
})

test('contrast eases for open shade under a high sun, and never after dark', () => {
  const at = (alt, cover, night) => easedContrast(1.1, { alt, cover, night })
  assert.ok(at(18, 0, 0) < at(5, 0, 0))
  assert.equal(at(5, 0, 0), 1.1)
  assert.equal(at(-20, 0.5, 1), 1.1)
  assert.ok(at(18, 1, 0) > 1.1)
})
