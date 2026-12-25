import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import * as THREE from 'three'
import models from '../src/content/models.json' with { type: 'json' }
import { FRAMES } from '../src/city/real/camera.js'
import { LIGHTS, fitPlinth, isNear, lightGLSL, lightUniforms, shadowPoints, skySettings } from '../src/city/real/cityLight.js'
import { metreField } from '../src/city/real/detail.js'
import { lampsOf, roadLamps, shine } from '../src/city/real/haram.js'
import { realLookFor } from '../src/city/real/look.js'
import { MECCA } from '../src/city/real/mecca.js'
import { KAABA, massing, minarets, precinct } from '../src/city/real/precinct.js'

const city = { id: 'mecca', lat: 21.4225, lon: 39.8262, tz: 'Asia/Riyadh', offset: [250000, 0, 0], ...models.mecca }
const light = LIGHTS.mecca
const at = (time) => realLookFor(city, new Date('2026-' + time + ':00Z'), null)
const real = (file) => readFileSync(new URL('../src/city/real/' + file, import.meta.url), 'utf8')
const SIZE = 1024, CELL = 8
const cell = (x, z) => Math.floor(z / CELL + SIZE / 2) * SIZE + Math.floor(x / CELL + SIZE / 2)
const site = new THREE.Group()
precinct(site, false)

test('Mecca is lit as a near city, from settings of its own, and keeps none of its old multipliers', () => {
  assert.ok(isNear('mecca'))
  for (const key of ['centre', 'near', 'lamps', 'meter', 'haze', 'film', 'tower', 'sky', 'relief', 'halo', 'balance']) assert.ok(light[key], key)
  const style = real('RealCity.jsx').split('\n').find((l) => l.trim().startsWith('mecca: {'))
  assert.doesNotMatch(style, /exposure|dayExposure|skyglow/)
  assert.doesNotMatch(real('materials.js'), /bounce \*= 1\.55/)
  for (const key of ['light', 'detail', 'banks', 'seen', 'wet']) assert.ok(MECCA[key], key)
})

test('heights below the court and above 510 m survive the field', () => {
  const roofs = new Float32Array(SIZE * SIZE).fill(-1e4)
  roofs[cell(400, 400)] = 603
  roofs[cell(-800, 0)] = -62
  const land = (x, z) => (x < -600 ? -108.4 : z > 3000 ? 655.2 : 0)
  const field = metreField(roofs, land, { solids: [{ x: 100, z: 100, w: 40, d: 20, a: 0.3, top: 36.7 }] })
  const read = (x, z) => [0, 1].map((k) => THREE.DataUtils.fromHalfFloat(field.image.data[cell(x, z) * 2 + k]))
  assert.deepEqual(read(400, 400), [603, 0])
  assert.ok(Math.abs(read(-800, 0)[0] + 62) < 0.1 && Math.abs(read(-800, 0)[1] + 108.4) < 0.1, 'a roof in a valley')
  assert.ok(Math.abs(read(-800, 800)[0] + 108.4) < 0.1, 'open ground is its own height, not nought')
  assert.ok(Math.abs(read(0, 3200)[1] - 655.2) < 0.5, 'a ridge over the old 510 m ceiling')
  assert.ok(Math.abs(read(100, 100)[0] - 36.7) < 0.1, 'a solid the mesh leaves out')
  assert.equal(light.roof, 1)
  assert.equal(light.relief, 1)
  assert.match(lightGLSL('mecca'), /ROOF_SCALE 1\.0/)
})

test('the mosque stands in the height field, its court open to the sky', () => {
  const field = metreField(new Float32Array(SIZE * SIZE).fill(-1e4), () => 0, massing(site.children))
  const top = (x, z) => THREE.DataUtils.fromHalfFloat(field.image.data[cell(x, z) * 2])
  assert.ok(top(-40, -260) > 30, 'the north hall ' + top(-40, -260))
  assert.ok(top(30, 20) < 1, 'the court ' + top(30, 20))
})

test('the clock is above the light volume, and light there is still finite', () => {
  // The volume's layers stop at 346 m over the land and clamp above it; the dial is at 447 m.
  assert.ok(light.tower.points.every(([, y]) => y > 346))
  assert.equal(light.tower.points.length, light.tower.power.length)
  const glsl = lightGLSL('mecca')
  assert.match(glsl, /TOWER_TINT/)
  assert.match(glsl, /nyUp\(vec3 p\)/)
  const { tint } = light.tower.glow()
  assert.ok(tint[1] > 2 * tint[0] && tint[1] > 2 * tint[2], 'green')
  assert.ok(Math.hypot(light.halo.at[0] - light.tower.points[0][0], light.halo.at[1] - light.tower.points[1][2]) < 1)
  assert.ok(light.halo.clear < light.halo.rain && light.halo.rain < light.halo.fog)
})

test('the shadow map holds the court, the tower and its crescent all year, the sun overhead included', () => {
  const { reach, top, low } = light.near
  for (const [frame, aspect] of [[FRAMES.mecca.wide, 16 / 9], [FRAMES.mecca.tall, 390 / 844]]) {
    for (const time of ['12-17T05:36', '12-17T09:16', '12-17T14:14', '05-28T09:15', '05-28T09:18', '05-28T09:20', '06-21T15:28']) {
      const sun = new THREE.DirectionalLight()
      fitPlinth(sun, city, at(time).sunDir, 4096, shadowPoints(frame, aspect, reach, top, low))
      sun.updateMatrixWorld()
      sun.shadow.updateMatrices(sun)
      const { w: texel } = lightUniforms.uNearFit.value
      assert.ok(texel > 0 && texel < 1, `${time}: ${texel} m a texel`)
      for (const [x, y, z] of [[KAABA[0], 0, KAABA[1]], [KAABA[0], 14, KAABA[1]], [-68, 602, 482], [-68, 0, 482]]) {
        const p = new THREE.Vector3(x, y, z).add(new THREE.Vector3(...city.offset)).applyMatrix4(sun.shadow.matrix)
        assert.ok(p.toArray().every((v) => v > 0 && v < 1), `${time}: ${[x, y, z]} at ${p.toArray()}`)
      }
    }
  }
})

test('the lamps that light the mosque are the ones that are drawn', () => {
  const lamps = lampsOf(site)
  const rings = lamps.filter(({ roof, reach }) => roof && reach > 100)
  assert.ok(rings.length >= minarets.length)
  for (const { x, z } of rings) assert.ok(minarets.some(([a, b]) => Math.hypot(a - x, b - z) < 1), `a ring at ${[x, z]}`)
  assert.ok(lamps.some(({ flood }) => flood) && lamps.some(({ roof, flood }) => !roof && !flood))
  assert.ok(lamps.every(({ power, h }) => power > 0 && h > 0))
})

test('light falls off from a lamp, stays on its own surface, and the projectors stay in the court', () => {
  const map = { x: -200, z: -200, span: 400 }
  const read = (sum, x, z, k) => sum[(Math.floor(z + 200) * 400 + Math.floor(x + 200)) * 4 + k]
  const base = { x: 0, z: 0, y: 20, h: 10, power: 10, rgb: [1, 0.5, 0.25], reach: 80 }
  const ground = shine([base], map, 400)
  assert.ok(read(ground, 0, 0, 0) > read(ground, 15, 0, 0) && read(ground, 15, 0, 0) > read(ground, 40, 0, 0) && read(ground, 40, 0, 0) > 0)
  assert.equal(read(ground, 90, 0, 0), 0)
  assert.ok(Math.abs(read(ground, 5, 5, 1) / read(ground, 5, 5, 0) - 0.5) < 1e-6)
  assert.equal(read(ground, 0, 0, 3), 0)
  const roof = shine([{ ...base, roof: true }], map, 400)
  assert.ok(read(roof, 0, 0, 3) > 0 && read(roof, 0, 0, 0) === 0)
  const flood = shine([{ ...base, flood: true, reach: 190 }], map, 400)
  assert.ok(read(flood, 5, 5, 0) > 0)
  assert.equal(read(flood, 150, 0, 0), 0, 'nothing beyond the arcades')
})

test('road lamps stand on roads only, and always in the same places', () => {
  const road = (x, z) => (Math.abs(z) < 20 ? 1 : 0)
  const map = { x: -300, z: -300, span: 600 }
  const lamps = roadLamps(road, map)
  assert.ok(lamps.length > 15 && lamps.every(({ z }) => Math.abs(z) < 20))
  assert.deepEqual(roadLamps(road, map), lamps)
})

test('the clock, the cloth and the hotels’ windows come through the shared material', () => {
  const compiled = site.children.filter((m) => m.isInstancedMesh).map((m) => {
    m.material.userData.shared = true
    const { vertexShader, fragmentShader, uniforms } = THREE.ShaderLib.physical
    const shader = { vertexShader, fragmentShader, uniforms: { ...uniforms } }
    m.material.onBeforeCompile(shader)
    return shader.fragmentShader
  })
  const own = compiled.filter((s) => s.includes('#define KIT_OWN 1.'))
  assert.equal(own.filter((s) => s.includes('clockFace(vUnit.xy')).length, 1, 'the dial keeps its light and its hands')
  assert.ok(compiled.some((s) => s.includes('material.specularColor *= .2;')), 'the cloth has hardly any sheen')
  assert.ok(compiled.every((s) => !s.includes('undefined')))
  // Paint that stood in for lamplight goes; bulbs, the dial and the windows stay.
  assert.match(MECCA.detail(), /totalEmissiveRadiance = uNight\*lamp\*keep/)
})

test('Mecca’s sky and halo are its own: the other cities’ settings do not change', () => {
  assert.match(skySettings('mecca'), /HALO_ORB/)
  for (const id of ['london', 'paris', 'tokyo', 'sydney']) {
    assert.doesNotMatch(skySettings(id), /HALO_ORB/, id)
    assert.equal(LIGHTS[id].bloom, undefined, id)
  }
  assert.match(skySettings('tokyo'), /SKY_WASH vec2\(0\.40*, 0\.940*\)/)
})
