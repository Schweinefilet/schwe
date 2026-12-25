import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import * as THREE from 'three'
import { FRAMES } from '../src/city/real/camera.js'
import { realLookFor } from '../src/city/real/look.js'
import { LIGHTS, fitPlinth, isNear, lensVeil, lightUniforms, lowSunBalance, nearExposure, shadowPoints } from '../src/city/real/cityLight.js'
import { POOL_FULL, lampPools } from '../src/city/real/cityLights.js'
import { SKYTREE } from '../src/city/real/skytree.js'
import { TOKYO } from '../src/city/real/tokyo.js'
import { DIMMED, SKYTREE_LIGHT, skytreeGlow } from '../src/city/tokyo.js'

const city = { id: 'tokyo', lat: 35.71, lon: 139.81, tz: 'Asia/Tokyo', offset: [120000, 0, 0] }
const view = FRAMES.tokyo
const light = LIGHTS.tokyo
const at = (time) => realLookFor(city, new Date('2026-' + time + ':00Z'), null)
const luma = (c) => 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2]
const real = (file) => readFileSync(new URL('../src/city/real/' + file, import.meta.url), 'utf8')

test('Tokyo is lit as a near city, from settings of its own, and keeps none of its old multipliers', () => {
  assert.ok(isNear('tokyo') && !isNear('new-york'))
  for (const key of ['centre', 'near', 'lamps', 'meter', 'haze', 'film', 'tower', 'halo']) assert.ok(light[key], key)
  const style = real('RealCity.jsx').split('\n').find((l) => l.trim().startsWith('tokyo: {'))
  assert.doesNotMatch(style, /exposure|dayExposure|skyglow/)
})

test('the Tokyo shadow map holds the whole of Skytree, at less than a metre a texel, through the year', () => {
  const { reach, top, wideTop } = light.near
  assert.ok(top >= 634 && wideTop >= 634)
  for (const [frame, aspect] of [[view.wide, 16 / 9], [view.tall, 390 / 844]]) {
    const points = [...shadowPoints(frame, aspect, reach, top), [SKYTREE[0], 0, SKYTREE[1]], [SKYTREE[0], 634, SKYTREE[1]]]
    for (const time of ['11-21T21:40', '11-22T03:00', '11-22T06:55', '06-20T19:50', '06-21T09:30']) {
      const sun = new THREE.DirectionalLight()
      fitPlinth(sun, city, at(time).sunDir, 4096, shadowPoints(frame, aspect, reach, top))
      sun.updateMatrixWorld()
      sun.shadow.updateMatrices(sun)
      assert.ok(lightUniforms.uNearFit.value.w < 1, time + ' texel ' + lightUniforms.uNearFit.value.w)
      for (const point of points) {
        const uv = new THREE.Vector3(...point).add(new THREE.Vector3(...city.offset)).applyMatrix4(sun.shadow.matrix)
        assert.ok(uv.toArray().every((x) => x > 0 && x < 1), time + ' ' + uv.toArray())
      }
      sun.dispose()
    }
  }
})

test('the light volume and the lamp map hold Asakusa, the bridges and Skytree', () => {
  const { span, centre: c, step, lamps } = light
  assert.ok(step < span / 384 && span / 384 < 9)
  for (const [x, z] of [SKYTREE, [-570, 153], [-430, -55], [-1000, 600]]) {
    assert.ok(Math.max(Math.abs(x - c[0]), Math.abs(z - c[1])) < span / 2 - 100, [x, z].join())
    assert.ok(x > lamps.x + 30 && x < lamps.x + lamps.span - 30 && z > lamps.z + 30 && z < lamps.z + lamps.span - 30, 'lamps ' + [x, z].join())
  }
})

test('Skytree lights the city in that night’s colour, and next to nothing after midnight', () => {
  const [iki, miyabi, nobori] = [0, 1, 2].map((d) => skytreeGlow(d, 20))
  assert.ok(iki.tint[2] > 2 * iki.tint[0], 'pale blue')
  assert.ok(miyabi.tint[2] > miyabi.tint[1] && miyabi.tint[0] > miyabi.tint[1], 'violet')
  assert.ok(nobori.tint[0] > 2 * nobori.tint[2], 'vermilion')
  const bright = [iki, miyabi, nobori].map((g) => luma(g.tint))
  assert.ok(Math.max(...bright) < 1.8 * Math.min(...bright))
  assert.deepEqual(skytreeGlow(3, 20), iki)
  assert.equal(skytreeGlow(0, 23.9).power, 1)
  assert.equal(skytreeGlow(0, 0.1).power, DIMMED)
  const { at: where, heights, power } = light.tower
  assert.deepEqual(where, SKYTREE)
  assert.ok(heights.every((h, i) => h < 634 && (!i || (h > heights[i - 1] && power[i] < power[i - 1]))))
  // The studio's schedule has not moved: the same three schemes, by the local day.
  assert.match(SKYTREE_LIGHT, /mod\(uDay, 3\.0\)/)
  for (const hue of ['0.05, 0.42, 1.75', '0.6, 0.12, 1.62', '1.9, 0.34, 0.045']) assert.ok(SKYTREE_LIGHT.includes(hue), hue)
})

test('a street lamp pools on its own street in its own colour, and the expressway’s stay on the deck', () => {
  const { x, z, span, size } = light.lamps
  const cell = span / size
  const lamps = { at: [x + 400 * cell, 8, z + 400 * cell, x + 900 * cell, 28, z + 900 * cell], light: [16, 12, 6, 16, 10, 5] }
  const map = lampPools(lamps, { children: [] }, false)
  const px = (i, j) => [...map.image.data.slice((j * size + i) * 4, (j * size + i) * 4 + 4)]
  const [r, g, b, a] = px(400, 400)
  assert.ok(r > g && g > b && b > 40 && a === 0)
  assert.ok(px(400 + Math.round(12 / cell), 400)[0] < r)
  assert.deepEqual(px(440, 400), [0, 0, 0, 0])
  const deck = px(900, 900)
  assert.ok(deck[3] > 40 && deck[0] === 0)
  assert.ok((r / 255) ** 2 * POOL_FULL > 0.5)
  map.dispose()
})

test('the June sun behind Skytree is metered down and up again without a step', () => {
  const sky = [12, 12, 12]
  const meter = (l, m = light.meter) => nearExposure(l, sky, view.wide, 1.15, m)
  const june = at('06-20T19:50')
  assert.ok(meter(june) < 0.8 * meter(june, { ...light.meter, glare: 0.7 }))
  let last = null
  for (let i = 0; i < 180; i++) {
    const e = meter(realLookFor(city, new Date(Date.UTC(2026, 5, 20, 19, 28 + i)), null))
    if (last) assert.ok(Math.abs(Math.log2(e / last)) < 0.2, i + ' ' + Math.log2(e / last))
    last = e
  }
  assert.ok(lensVeil(june, view.wide, light.veil) > 0.02)
  for (const time of ['11-22T03:00', '11-22T06:55', '11-22T11:00']) assert.ok(lensVeil(at(time), view.wide, light.veil) < 0.002, time)
  const [r, g, b] = lowSunBalance([1.01, 1, 0.995], 3, light.balance)
  assert.ok(r > g && b > g)
})

test('only Tokyo’s open sky reads the near city’s air, and its water is grey-green, not blue', () => {
  const [, r, g, b] = TOKYO.ground.match(/WATER_BODY = vec3\(([\d.]+),([\d.]+),([\d.]+)\)/).map(Number)
  assert.ok(b / r < 1.4 && b / r >= 0.9 && g >= r)
  assert.match(real('pipeline.js'), /look\.glare/)
  assert.doesNotMatch(real('pipeline.js'), /look\.paris/)
  assert.match(real('atmosphere.js'), /dot\(bare \+ glow, weight\)/)
})

test('the clean winter azure needs a high sun, and stray light by day is for the four cities with a sky’s breadth of glare', () => {
  const glsl = real('horizon.js')
  const [, lo, hi] = glsl.match(/float high = uOpenSky \* \(1\.0-storm\) \* smoothstep\(([\d.]+),([\d.]+),uWeather\.z\)/).map(Number)
  assert.ok(at('11-22T06:55').alt < lo && at('06-20T19:50').alt < lo, 'golden hour and the June sunrise keep their own sky')
  assert.ok(at('11-22T03:00').alt > hi, 'noon has it in full')
  assert.ok(light.stray > 0 && light.stray < 0.01)
  for (const [id, l] of Object.entries(LIGHTS)) if (!['tokyo', 'sydney', 'mecca', 'hong-kong'].includes(id)) assert.equal(l.stray, undefined, id)
})
