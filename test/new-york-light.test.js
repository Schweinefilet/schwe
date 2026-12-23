import assert from 'node:assert/strict'
import test from 'node:test'
import {
  LAYERS, SPECTRAL, clearSky, domeMeter, fitBox, irradiance, layerAt, layerHeight, lowSun, nightSky, nyExposure,
  plinthPoints, printStops, project, skyScale, softIrradiance, sphere, toRgb, twilightTint, viewPoints,
} from '../src/city/real/newYorkLight.js'
import { NIGHT_EXPOSURE, realLookFor } from '../src/city/real/look.js'
import { mieFor, sunAt } from '../src/city/real/atmosphere.js'
import models from '../src/content/models.json' with { type: 'json' }

const near = (a, b, tolerance, message) => assert.ok(Math.abs(a - b) <= tolerance, `${message ?? ''} ${a} is not within ${tolerance} of ${b}`)
const luma = (c) => 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2]

test('three wavelengths become sRGB with white kept white', () => {
  for (const v of toRgb([1, 1, 1])) near(v, 1, 1e-9)
  for (const row of SPECTRAL) near(row.reduce((a, b) => a + b), 1, 1e-9)
  // A twilight sky whose green the ozone took is not purple: red no longer stands a third above green.
  const [r, g, b] = toRgb([0.38, 0.285, 0.573])
  assert.ok(r / g < 1.05, `red over green ${r / g}`)
  assert.ok(b > g)
  assert.ok(toRgb([0, 0, 1]).every((v) => v >= 0), 'never negative')
})

test('twilight turns blue, and noon is left alone', () => {
  assert.deepEqual(twilightTint(20), [1, 1, 1])
  const [r, , b] = twilightTint(-4)
  assert.ok(r < 0.8 && b > 1)
})

test("the clear sky follows the IES formula and is only ever turned down", () => {
  assert.equal(clearSky(-1), 0)
  // 0.8 + 15.5 sqrt(sin 30) = 11.76 klux
  near(clearSky(30) * 0.32, 11.76, 0.01)
  assert.equal(skyScale(30, [1, 1, 1], 0), 1)
  const k = skyScale(29, [45, 47, 58], 0)
  assert.ok(k >= 0.7 && k < 1)
  assert.equal(skyScale(29, [45, 47, 58], 1), 1, 'not under cloud')
  near(skyScale(0.02, [4, 4, 4], 0), skyScale(-0.02, [4, 4, 4], 0), 0.01, 'no step at the horizon')
})

test('the sun keeps some light to the horizon, and no more once it is up', () => {
  const E = (alt) => toRgb(sunAt(alt, 120, mieFor(30000)).E)
  const rise = lowSun(E(0.5), 0.5, mieFor(30000).ext)
  assert.ok(luma(rise) > luma(E(0.5)))
  assert.ok(rise[0] > rise[1] && rise[1] > rise[2], 'a warm light')
  assert.deepEqual(lowSun(E(20), 20, mieFor(30000).ext), E(20))
  assert.deepEqual(lowSun([0, 0, 0], -2, 0.1), [0, 0, 0])
  // Brighter all the way up, with no step.
  let last = 0
  for (let alt = -0.4; alt < 12; alt += 0.1) {
    const v = luma(lowSun(E(alt), alt, mieFor(30000).ext))
    assert.ok(v >= last - 1.5, `falls at ${alt}`)
    assert.ok(v - last < 4, `jumps at ${alt}`)
    last = v
  }
})

test('the meter answers to what faces the lens', () => {
  const view = { bearing: 37, elevation: 8.2 }
  const sun = (az, alt) => ({ sunTrue: [Math.sin(az * Math.PI / 180) * Math.cos(alt * Math.PI / 180), Math.sin(alt * Math.PI / 180), -Math.cos(az * Math.PI / 180) * Math.cos(alt * Math.PI / 180)], sunLight: [40, 40, 40], sunThrough: 1 })
  const m = (az, alt) => domeMeter(sun(az, alt), [10, 10, 10], view.bearing, view.elevation)
  assert.ok(m(217, 6) > 49, 'a low sun behind the lens reads nearly in full')
  assert.ok(m(127, 6) < m(217, 6), 'from the side, about half')
  assert.ok(m(37, 6) > m(127, 6), 'into the sun the lit air counts')
  assert.equal(domeMeter({ ...sun(217, 6), sunThrough: 0 }, [10, 10, 10], 37, 8.2) > 9.9, true)
})

test('exposure stays in range and moves smoothly through a day', () => {
  const city = { ...models['new-york'], id: 'new-york', lat: 40.7128, lon: -74.006, tz: 'America/New_York' }
  const view = { bearing: 37, elevation: 8.2 }
  let last = null
  for (let t = Date.parse('2026-11-22T10:00:00Z'); t < Date.parse('2026-11-23T02:00:00Z'); t += 60000) {
    const l = realLookFor(city, new Date(t), null)
    const sky = [1, 1, 1].map(() => (l.alt > 3 ? clearSky(l.alt) : clearSky(3) * Math.exp(0.56 * Math.max(-15, l.alt - 3))))
    const e = nyExposure(l, sky, view, NIGHT_EXPOSURE)
    assert.ok(e > 0.005 && e <= NIGHT_EXPOSURE, `${new Date(t).toISOString()} ${e}`)
    if (last) assert.ok(Math.abs(Math.log2(e / last)) < 0.45, `steps ${Math.log2(e / last)} stops at ${new Date(t).toISOString()}`)
    last = e
  }
})

test('grey weather is printed below a clear day, and night is not held down', () => {
  const at = (o) => printStops({ alt: 28, cover: 0, rain: 0, fog: 0, snow: 0, ...o })
  near(at({}), 0, 1e-9)
  assert.ok(at({ cover: 1 }) < -0.5)
  assert.ok(at({ cover: 1, rain: 1 }) < at({ cover: 1 }))
  near(at({ alt: -12, cover: 1, rain: 1 }), 0, 1e-9)
})

test('the night sky is blue when clear and amber under cloud', () => {
  const clear = nightSky(1, 0.6, 0)
  const cloud = nightSky(1, 0.6, 1)
  assert.ok(clear[2] > clear[1] && clear[1] > clear[0])
  assert.ok(cloud[0] > cloud[1])
  assert.deepEqual(nightSky(0, 0.6, 0.5), [0, 0, 0])
})

test('the shadow map holds the whole plinth at any sun', () => {
  const city = models['new-york']
  const points = plinthPoints(city)
  assert.equal(points.length, 8)
  for (const [az, alt] of [[120, 2], [180, 29], [237, 6], [240, 70]]) {
    const a = az * Math.PI / 180, e = alt * Math.PI / 180
    const dir = [Math.sin(a) * Math.cos(e), Math.sin(e), -Math.cos(a) * Math.cos(e)]
    const b = fitBox(points, dir)
    for (const p of points) {
      const at = (axis) => p[0] * axis.x + p[1] * axis.y + p[2] * axis.z
      assert.ok(at(b.X) >= b.x0 - 1e-6 && at(b.X) <= b.x1 + 1e-6 && at(b.Y) >= b.y0 - 1e-6 && at(b.Y) <= b.y1 + 1e-6)
    }
    // No looser than a box round the plinth's diagonal.
    assert.ok(Math.max(b.x1 - b.x0, b.y1 - b.y0) <= Math.hypot(2 * city.halfLength, 2 * city.halfWidth) + 600)
  }
})

test("the second map covers the country in view, and stops", () => {
  const p = viewPoints({ at: [0, 0, 0], bearing: 37, elevation: 8.2, distance: 13900, fov: 7.8 }, 16 / 9)
  assert.equal(p.length, 8)
  assert.ok(p.flat().every(Number.isFinite))
  assert.ok(Math.max(...p.map((v) => Math.hypot(v[0], v[2]))) < 30000)
})

test("the light volume's layers and their inverse agree", () => {
  assert.equal(layerHeight(0), 0)
  for (let k = 0; k < LAYERS; k++) near(layerAt(layerHeight(k)), k, 1e-9)
  assert.equal(layerAt(-5), 0)
  assert.equal(layerAt(5000), LAYERS - 1)
})

test('two bands of harmonics give the light of an open sky', () => {
  const rays = sphere(256)
  const sky = project(rays.map((w) => [w, w[1] > 0 ? 1 : 0]))
  near(irradiance(sky, [0, 1, 0]), Math.PI, 0.05, 'level ground')
  near(irradiance(sky, [1, 0, 0]), Math.PI / 2, 0.05, 'a wall')
  near(irradiance(sky, [0, -1, 0]), 0, 0.05, 'a soffit')
  near(irradiance(project(rays.map((w) => [w, 1])), [0.6, 0.8, 0]), Math.PI, 0.02, 'light from everywhere')
})

test('light from one side still reaches a wall that faces away from most of it, and is never negative', () => {
  // An even field: both reconstructions agree with pi times the radiance.
  const even = project(sphere(512).map((w) => [w, 1]))
  near(softIrradiance(even, [1, 0, 0]), Math.PI, 0.02)
  // Sunlit ground below, dark above: exact values are pi for a face looking down and pi / 2 for a wall. Two bands
  // cannot hold so hard an edge; the formula comes within a fifth of it.
  const ground = project(sphere(4096).map((w) => [w, w[1] < 0 ? 1 : 0]))
  near(softIrradiance(ground, [0, -1, 0]), Math.PI, Math.PI / 5)
  near(softIrradiance(ground, [1, 0, 0]), Math.PI / 2, Math.PI / 10)
  // A small lit patch: the plain sum is cut off at zero behind it, this is not, and it peaks toward the patch.
  const patch = project(sphere(4096).map((w) => [w, w[0] > 0.9 ? 1 : 0]))
  assert.equal(irradiance(patch, [-1, 0, 0]), 0)
  for (const n of sphere(64)) assert.ok(softIrradiance(patch, n) >= 0)
  assert.ok(softIrradiance(patch, [0, 0, 1]) > 0)
  assert.ok(softIrradiance(patch, [1, 0, 0]) > softIrradiance(patch, [0, 0, 1]))
  assert.equal(softIrradiance([0, 0, 0, 0], [0, 1, 0]), 0)
})
