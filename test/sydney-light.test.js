import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import * as THREE from 'three'
import models from '../src/content/models.json' with { type: 'json' }
import { FRAMES } from '../src/city/real/camera.js'
import { LIGHTS, fitPlinth, isNear, lightGLSL, lightUniforms, shadowPoints, skySettings } from '../src/city/real/cityLight.js'
import { landField } from '../src/city/real/detail.js'
import { wakes } from '../src/city/real/fleet.js'
import { bridgePoint, CROWN } from '../src/city/real/harbourBridge.js'
import { realLookFor } from '../src/city/real/look.js'
import { hash21, lampColumns, paintedLamps } from '../src/city/real/quays.js'
import { SYDNEY } from '../src/city/real/sydney.js'

const city = { id: 'sydney', lat: -33.857, lon: 151.215, tz: 'Australia/Sydney', offset: [200000, 0, 0], ...models.sydney }
const light = LIGHTS.sydney
const at = (time) => realLookFor(city, new Date('2026-' + time + ':00Z'), null)
const real = (file) => readFileSync(new URL('../src/city/real/' + file, import.meta.url), 'utf8')

test('Sydney is lit as a near city, from settings of its own, and keeps none of its old multipliers', () => {
  assert.ok(isNear('sydney'))
  for (const key of ['centre', 'near', 'lamps', 'meter', 'haze', 'film', 'tower', 'sky', 'relief', 'smear']) assert.ok(light[key], key)
  const style = real('RealCity.jsx').split('\n').find((l) => l.trim().startsWith('sydney: {'))
  assert.doesNotMatch(style, /exposure|dayExposure|skyglow/)
  for (const key of ['light', 'detail', 'banks', 'glint', 'wet']) assert.ok(SYDNEY[key], key)
})

test('the shadow map holds the shells and the arch through the year, and the water clear of its fading edge', () => {
  const { reach, top, edge } = light.near
  assert.ok(top > CROWN, 'the crown of the arch casts')
  for (const [frame, aspect] of [[FRAMES.sydney.wide, 16 / 9], [FRAMES.sydney.tall, 390 / 844]]) {
    for (const time of ['12-15T19:00', '12-16T01:00', '12-16T08:36', '06-21T02:00', '06-21T06:20', '03-20T07:45']) {
      const sun = new THREE.DirectionalLight()
      fitPlinth(sun, city, at(time).sunDir, 4096, shadowPoints(frame, aspect, reach, top))
      sun.updateMatrixWorld()
      sun.shadow.updateMatrices(sun)
      const [w, h, , texel] = lightUniforms.uNearFit.value.toArray()
      assert.ok(texel < 1, `${time}: ${texel} m a texel`)
      const crown = bridgePoint(0, 0, CROWN)
      for (const [x, y, z] of [[0, 60, 0], [40, 0, 90], crown, [350, 0, 60]]) {
        const p = new THREE.Vector3(x, y, z).add(new THREE.Vector3(...city.offset)).applyMatrix4(sun.shadow.matrix)
        const margin = Math.min(Math.min(p.x, 1 - p.x) * w, Math.min(p.y, 1 - p.y) * h)
        assert.ok(margin > edge && p.z > 0 && p.z < 1, `${time}: ${[x, y, z]} lies ${margin} m inside`)
      }
    }
  }
})

test('heights are counted from the hills, and the open water holds none', () => {
  const size = 1024
  const roofs = new THREE.DataTexture(new Uint8Array(size * size), size, size, THREE.RedFormat)
  const shell = new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute([0, 60, 0, 30, 60, 0, 0, 60, 30], 3))
  const field = landField(roofs, (x) => (x < -100 ? 51 : 0), light.relief, [shell])
  const read = (x, z) => { const p = (Math.floor(z / 8 + size / 2) * size + Math.floor(x / 8 + size / 2)) * 2; return [field.image.data[p] * 2, (field.image.data[p + 1] * light.relief) / 255] }
  assert.deepEqual(read(500, 500), [0, 0])
  assert.ok(Math.abs(read(-500, 0)[0] - 51) <= 2 && Math.abs(read(-500, 0)[1] - 51) < 0.5)
  assert.equal(read(8, 8)[0], 60, 'the shells stand in it')
  assert.match(lightGLSL('sydney'), /nyUp\(vec3 p\)/)
  assert.doesNotMatch(lightGLSL('tokyo'), /RELIEF_LAND \d/)
})

test('the lamps that light the ground are the ones drawn on it', () => {
  // Water to the east of x = -5, a road along z = 100, open paving elsewhere.
  const read = (x, z, channel) => (channel === 1 ? Number(x > -5) : channel === 2 ? Number(x < 0 && Math.abs(z - 100) < 15) : 0.6)
  const lamps = paintedLamps(read, { x: -300, z: -300, span: 600 })
  assert.ok(lamps.length > 50)
  assert.ok(lamps.every(({ x }) => x <= -5), 'none on the water')
  assert.ok(lamps.some(({ quay }) => quay) && lamps.filter(({ quay }) => quay).every(({ x }) => x > -20), 'quay lamps at the edge')
  assert.deepEqual(paintedLamps(read, { x: -300, z: -300, span: 600 }), lamps)
  for (const v of [hash21(3, 5), hash21(-40, 17)]) assert.ok(v >= 0 && v < 1)
})

test('glitter columns hang from their lamps after dark, follow the vessels, and are not drawn by day', () => {
  const shore = [{ x: 10, y: 5, z: 20, rgb: [10, 6, 3] }]
  const columns = lampColumns({ shore }, new THREE.Texture(), city)
  const look = { windMs: 4, rain: 0, night: 0 }
  columns.update(0, look)
  assert.equal(columns.lit, false)
  assert.match(real('RealCity.jsx'), /columns\?\.lit && columns\.mesh/)
  wakes[0].set(100, 200, 3, 4)
  columns.update(0, { ...look, night: 1 })
  assert.equal(columns.lit, true)
  const { array } = columns.mesh.geometry.attributes.at
  assert.deepEqual([...array.slice(0, 3)], [10, 5, 20])
  assert.ok(columns.count > 1 && Math.hypot(array[3] - 100, array[5] - 200) < 60, 'the first vessel’s lamp is on the first vessel')
  columns.dispose()
})

test('the open sky’s settings leave Tokyo as it was, and only the two harbours spin their shadow noise and break up their glitter', () => {
  const [tokyo, sydney] = ['tokyo', 'sydney'].map(skySettings)
  assert.match(tokyo, /SKY_TALLER 0\.0/)
  assert.match(tokyo, /SKY_SPENT 0\.0/)
  assert.match(tokyo, /SKY_NEAREST 1450\.0/)
  assert.notEqual(tokyo, sydney)
  assert.deepEqual(Object.keys(LIGHTS).filter((id) => LIGHTS[id].smear), ['sydney', 'hong-kong'])
  assert.match(real('materials.js'), /LIGHTS\[id\]\.smear \? '#define SHADOW_SPIN uFrame/)
})

test('mirrored rays are given up only above everything that stands round the two harbours, and in no other city', () => {
  const { ceiling, near } = LIGHTS.sydney
  assert.ok(ceiling > near.top && ceiling > 310, 'above the shadow map’s box and the tallest spire in the model, 310 m')
  assert.deepEqual(Object.keys(LIGHTS).filter((id) => LIGHTS[id].ceiling), ['sydney', 'hong-kong'])
})

test('the views of single light terms are for development only', () => {
  assert.match(real('cityLight.js'), /const asked = import\.meta\.env\?\.DEV \?/)
})
