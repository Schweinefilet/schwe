import assert from 'node:assert/strict'
import test from 'node:test'
import * as THREE from 'three'
import { FRAMES } from '../src/city/real/camera.js'
import { realLookFor } from '../src/city/real/look.js'
import { LIGHTS, fitPlinth, isNear, lensVeil, lightUniforms, lowSunBalance, nearExposure, shadowPoints } from '../src/city/real/cityLight.js'
import { lampMap } from '../src/city/real/london.js'
import { HERITAGE_OFF, PARIS_GLOW } from '../src/city/real/paris.js'
import { centre } from '../src/city/real/eiffel.js'

const city = { id: 'paris', lat: 48.8584, lon: 2.2945, tz: 'Europe/Paris', offset: [80000, 0, 0] }
const view = FRAMES.paris
const light = LIGHTS.paris
const at = (time) => realLookFor(city, new Date('2026-' + time + ':00Z'), null)

test('Paris is lit as a near city, from settings of its own', () => {
  assert.ok(isNear('paris') && isNear('london') && isNear('tokyo') && !isNear('new-york') && !isNear('sydney'))
  for (const key of ['centre', 'near', 'lamps', 'meter', 'haze', 'film', 'tower']) assert.ok(light[key], key)
  assert.equal(LIGHTS.london.tower, undefined)
})

test('the Paris shadow map holds half-metre detail and the whole tower through the year', () => {
  const { reach, top } = light.near
  assert.ok(top >= 330)
  for (const [frame, aspect] of [[view.wide, 16 / 9], [view.tall, 390 / 844]]) {
    const points = [...shadowPoints(frame, aspect, reach, top), [centre[0], 0, centre[1]], [centre[0], 330, centre[1]]]
    for (const time of ['11-22T07:25', '11-22T11:50', '11-22T15:15', '06-21T04:20', '06-21T19:15']) {
      const sun = new THREE.DirectionalLight()
      fitPlinth(sun, city, at(time).sunDir, 4096, shadowPoints(frame, aspect, reach, top))
      sun.updateMatrixWorld()
      sun.shadow.updateMatrices(sun)
      assert.ok(lightUniforms.uNearFit.value.w < 0.7, time + ' texel ' + lightUniforms.uNearFit.value.w)
      for (const point of points) {
        const uv = new THREE.Vector3(...point).add(new THREE.Vector3(...city.offset)).applyMatrix4(sun.shadow.matrix)
        assert.ok(uv.toArray().every((x) => x > 0 && x < 1), time + ' ' + uv.toArray())
      }
      sun.dispose()
    }
  }
})

test('the light volume and the lamp map reach from the Trocadéro to the Invalides', () => {
  const { span, centre: c, step, lamps } = light
  assert.ok(step < span / 384 && span / 384 < 7)
  for (const [x, z] of [centre, [-2350, -330], [-560, 330]]) {
    assert.ok(Math.max(Math.abs(x - c[0]), Math.abs(z - c[1])) < span / 2 - 100, [x, z].join())
    assert.ok(x > lamps.x + 30 && x < lamps.x + 2018 && z > lamps.z + 30 && z < lamps.z + 2018, 'lamps ' + [x, z].join())
  }
})

test('the lit tower is a source on its own axis, strongest low down, falling off with distance', () => {
  const { at: where, heights, power, size } = light.tower
  assert.deepEqual(where, centre)
  for (let i = 1; i < 4; i++) assert.ok(heights[i] > heights[i - 1] && power[i] < power[i - 1] && size[i] < size[i - 1])
  assert.ok(heights[3] < 276)
  const ground = (r) => power.reduce((n, p, i) => n + (p * heights[i]) / Math.hypot(r, heights[i]) / (r * r + heights[i] ** 2 + size[i] ** 2), 0)
  assert.ok(ground(60) > 4 * ground(300) && ground(300) > 8 * ground(1000))
})

test('Paris’s fainter street lamps make pools, and the tower’s own beams do not', () => {
  const geometry = new THREE.BufferGeometry()
  geometry.setAttribute('lamp', new THREE.InstancedBufferAttribute(new Float32Array([2.3, 1.5, 0.6, 2.7, 1, 0.2]), 3))
  const mesh = new THREE.InstancedMesh(geometry, new THREE.MeshBasicMaterial(), 2)
  const { x, z } = light.lamps
  mesh.setMatrixAt(0, new THREE.Matrix4().makeTranslation(x + 401, 8, z + 401))
  mesh.setMatrixAt(1, new THREE.Matrix4().makeTranslation(x + 1201, 120, z + 1201))
  const map = lampMap({ children: [mesh] }, light.lamps)
  const px = map.image.data
  assert.ok(px[200 * 1024 + 200] > 150)
  assert.equal(px[600 * 1024 + 600], 0)
  map.dispose()
  mesh.material.dispose()
  mesh.dispose()
  geometry.dispose()
})

test('the Paris meter holds a sun in the frame down, and lets go of it smoothly once it has climbed out', () => {
  const sky = [12, 12, 12]
  const meter = (l, m = light.meter) => nearExposure(l, sky, view.wide, 1.15, m)
  const june = at('06-21T04:20')
  assert.ok(meter(june) < 0.8 * meter(june, { ...light.meter, glare: 0.7 }))
  const high = at('06-21T06:30')
  assert.equal(meter(high), meter(high, { ...light.meter, glare: 0.7 }))
  // A minute at a time through the morning, the exposure never jumps: a step would be a visible flash.
  let last = null
  for (let i = 0; i < 180; i++) {
    const e = meter(realLookFor(city, new Date(Date.UTC(2026, 5, 21, 4, i)), null))
    if (last) assert.ok(Math.abs(Math.log2(e / last)) < 0.16, i + ' ' + Math.log2(e / last))
    last = e
  }
  assert.equal(nearExposure(at('11-22T20:20'), [0, 0, 0], view.wide, 1.15, light.meter), 1.15)
  const grey = { ...at('11-22T11:50'), cover: 1, sunThrough: 0 }
  assert.ok(meter({ ...grey, rain: 0.6 }) < meter(grey) && meter({ ...grey, snow: 0.6 }) > meter(grey))
})

test('Paris’s low sun is not pushed toward magenta, and its monuments are out by one', () => {
  const [r, g, b] = lowSunBalance([1.03, 1, 0.99], 3, light.balance)
  assert.ok(g >= b && r > g)
  assert.equal(HERITAGE_OFF, 1)
  assert.ok(PARIS_GLOW.includes('smoothstep(0.98, 1.00, uHour)'))
})

test('only a sun standing in the frame veils the picture', () => {
  assert.ok(lensVeil(at('06-21T04:15'), view.wide, light.veil) > 0.03)
  for (const time of ['06-21T11:50', '11-22T07:25', '11-22T11:50', '11-22T15:15', '11-22T20:20']) assert.ok(lensVeil(at(time), view.wide, light.veil) < 0.002, time)
  assert.equal(lensVeil(at('06-21T04:15'), FRAMES.london.wide, LIGHTS.london.veil), 0)
})
