import * as THREE from 'three'
import { centre } from './eiffel.js'
import { SKYTREE } from './skytree.js'
import { skytreeGlow } from '../tokyo.js'
import { LAMPS } from '../hongKong.js'

// Shared photographic light. The ny prefix on shader functions is historical.
// Keep the roof field in model metres, the shadow transforms in world metres.
export const LIGHTS = {
  'new-york': { centre: [0, 0], span: 8192, step: 9, grid: true, street: 'nyStreet(vModel.xz)' },
  london: {
    centre: [-1295, 642], span: 2560, step: 3.5, grid: false, street: 'ldStreet(pc.xz)',
    near: { reach: 2150, top: 160, wide: 8300, wideTop: 350 },
    lamps: { x: -2304, z: -512, least: 4 },
    meter: { key: 4.85, low: 0.9, deck: 1.13, rain: 0.44, snow: 0.62, fog: 0.12 },
    haze: { fog: 0.21, rain: 0.11, cover: 0.23 },
    // Slope variance the resolved waves carry, and how much snow lies on a roof.
    waves: 0.024, snow: 1.4,
  },
  // The lens stands 260 m over Passy. The volume and the lamps cover the near city from the Trocadéro to the
  // Invalides; the shadow map reaches past the tower's own shadow on the right bank.
  paris: {
    centre: [-1660, 20], span: 2560, step: 3.5, grid: false, street: 'paStreet(pc.xz)',
    near: { reach: 2150, top: 330, wide: 8300, wideTop: 350 },
    lamps: { x: -2560, z: -1100, least: 2, most: 30 },
    // Colour balance under a low sun (lowSunBalance).
    balance: [1.03, 1, 1.0],
    // The lit tower as four sources up its axis: their heights and strengths, and how wide each is.
    tower: { at: centre, heights: [30, 85, 165, 250], power: [15000, 10000, 6000, 3000], size: [48, 26, 14, 9] },
    meter: { key: 4.85, glare: 2.1, low: 0.75, deck: 1.1, rain: 0.2, snow: 0.62, fog: 0.12 },
    haze: { fog: 0.21, rain: 0.11, cover: 0.1 },
    waves: 0.024, snow: 1.4, carpet: 0.012, liteShafts: 5, veil: 0.07, glare: 1,
    // How rough a wet surface is: zinc laid in seams and worn paving pond in places, not in sheets.
    film: { roof: 'mix(0.26, 0.62, vnoise(pc.xz / 6.0))', piece: '0.44' },
  },
  // The lens stands 222 m over Komagata. The volume covers the near city from the Asakusa bank to the blocks behind Skytree.
  tokyo: {
    centre: [-250, 100], span: 3072, step: 4, grid: false, street: 'tkGlow(pc.xz)',
    // Its height texture holds 2.5 m steps, for a tower of 634 m (detail.js).
    roof: 637.5,
    near: { reach: 2400, top: 650, wide: 9500, wideTop: 650 },
    // One map in colour, from the lamps that are drawn (cityLights.js): metres across, and pixels.
    lamps: { x: -1350, z: -1250, span: 2816, size: 1408, liteSize: 1024 },
    balance: [1.045, 0.985, 1.02],
    // Skytree's floodlight thrown back by its steel: from the foot, the middle of the shaft and the two decks. The colour
    // is the night's (skytreeGlow). `hollow`: the height texture has a solid tower there, for reflections; the light must not.
    tower: { at: SKYTREE, heights: [40, 150, 345, 452], power: [16000, 15000, 14000, 7000], size: [34, 24, 28, 18], glow: skytreeGlow, hollow: 40 },
    meter: { key: 4.1, glare: 2.3, low: 0.75, dusk: 0.8, deck: 1.0, rain: -0.12, snow: 0.62, fog: 0.12 },
    haze: { fog: 0.21, rain: 0.11, cover: 0.1, low: -0.12, from: 2700 },
    waves: 0.024, snow: 1.4, carpet: 0.012, liteShafts: 5, veil: 0.05, glare: 1, columns: true,
    // Stray light inside a lens keeps the deepest shade off black by day, as the city's glow does by night.
    stray: 0.003,
    // The lit tower's halo: its height, and how much the air scatters when it is clear, in rain and in fog.
    halo: { height: 600, clear: 0.02, rain: 0.17, fog: 0.4 },
    film: { roof: 'mix(0.2, 0.6, vnoise(pc.xz / 5.0))', piece: '0.44' },
  },
  // The lens hangs 100 m over Farm Cove (a phone's 205 m). The volume and the lamps cover the Opera House, the bridge, the
  // Rocks and the towers behind the gardens. The near shadow map reaches past the arch, the second to the slab's west edge.
  sydney: {
    centre: [-420, 100], span: 3072, step: 4, grid: false, street: 'quayGlow(pc.xz)',
    // Hills to 93 m: the height texture's second channel holds the land, and heights are counted from it.
    relief: 102,
    // A mapped waterline, chop and wakes, and mirrored buildings on a phone too. `coast`: the lens stands low over it.
    harbour: true, coast: true,
    // (The harbour lies along the lower side of the map's box, just inside it: the two maps change over within that margin,
    // or a low sun's shadows stand at half strength over all the water.)
    near: { reach: 1700, top: 290, wide: 4600, wideTop: 330, edge: 18 },
    lamps: { x: -1560, z: -1330, span: 2816, size: 1408, liteSize: 1024, deck: [49, 9] },
    balance: [1.03, 0.995, 1.0],
    // The floodlit shells and the lit foyers, thrown back at what stands round them: wide sources over the east and west
    // flanks, the forecourt and the north foyers.
    tower: {
      points: [[56, 30, -4], [-70, 27, 6], [-14, 24, 122], [-6, 19, -62]],
      power: [2600, 900, 900, 1900], size: [30, 30, 26, 24], glow: () => ({ tint: [1, 0.83, 0.62], power: 1 }), water: true,
    },
    meter: { key: 4.1, glare: 2.0, low: 0.75, dusk: 0.6, deck: 1.0, rain: 0, snow: 0.5, fog: 0.12 },
    haze: { fog: 0.95, rain: 0.2, cover: 0.1, low: -0.2, from: 2300 },
    // How far the waves spread a mirrored ray, up and down and sideways: from 100 m up over open water a hanger or a
    // lamp is smeared past telling, where a river's bank a street away is not.
    smear: [0.06, 0.022],
    // Higher than any roof or spire: a mirrored ray that has climbed past it is given up.
    ceiling: 325,
    sky: {
      AZURE: [0.36, 1.1, 2.05], AZURE_HIGH: [0.18, 1.02, 2.55], AZURE_GAIN: 1.4, PALE: [1.26, 1.62, 1.84],
      // White and amber lamps in equal parts under the cloud. Fog off the sea takes the bridge at 900 m (photograph 14-1).
      GLOW_DECK: [0.078, 0.07, 0.066], DECK: [0.027, 0.0265, 0.0285], FOG: [350, 2700], NEAREST: 300, TALLER: 4.5, SPENT: 1,
    },
    waves: 0.05, snow: 1.4, carpet: 0.012, liteShafts: 5, veil: 0.05, glare: 1, columns: true, stray: 0.0065,
    film: { roof: 'mix(0.2, 0.6, vnoise(pc.xz / 5.0))', piece: '0.44' },
  },
  // The lens hangs 190 m over the north halls, half its field to either side. The volume and the lamps cover the mosque, the
  // clock tower and the hotels round them; ridges stand to 650 m beyond, and valleys fall 110 m below the court.
  mecca: {
    centre: [0, 150], span: 3072, step: 4, grid: false, street: 'haramGlow(pc.xz)',
    // Heights are kept in metres, above and below the court, as half floats (metreField in detail.js).
    roof: 1, relief: 1, hills: true, coast: true,
    near: { reach: 1350, top: 603, low: -40, wide: 6500, wideTop: 700, edge: 60 },
    // `pools`: the volume's lamps are read from this map: the lit marble itself is what lights the galleries (haram.js).
    lamps: { x: -1408, z: -900, span: 2816, size: 1408, liteSize: 1024, pools: true },
    balance: [1.02, 1.025, 0.98],
    // Three of the clock's four faces and its crown, green.
    tower: {
      points: [[-68.3, 447.5, 455], [-105, 447.5, 482.6], [-32, 447.5, 482.6], [-68.3, 512, 482.6]],
      power: [6400, 5400, 5400, 1700], size: [20, 18, 18, 13], glow: () => ({ tint: [0.05, 1, 0.42], power: 1 }),
    },
    halo: { at: [-68.3, 482.6], height: 447.5, clear: 0.01, rain: 0.09, fog: 0.22, orb: true },
    meter: { key: 4.1, glare: 1.4, low: 0.75, dusk: 0.6, deck: 1.0, rain: 0, snow: 0.5, fog: 0.12 },
    haze: { fog: 0.6, rain: 0.2, cover: 0.1, low: -0.2, from: 2300 },
    // A desert sky: paler and dustier than Tokyo's.
    sky: { WASH: [0.89, 1.025], KNEE: 0.62, MOST: 1.7, AZURE_HIGH: [0.3, 1.06, 2.15], PALE: [1.16, 1.32, 1.42], GLOW_DECK: [0.074, 0.067, 0.062], DECK: [0.027, 0.026, 0.027] },
    waves: 0.024, snow: 1.4, carpet: 0.012, liteShafts: 5, veil: 0.05, glare: 1, stray: 0.004,
    // The share of the picture a clean lens spreads: at Tokyo's, white marble all round the Kaaba turns its cloth grey.
    bloom: 0.013,
    film: { roof: 'mix(0.3, 0.6, vnoise(pc.xz / 5.0))', piece: 'mix(0.52, 0.13, smoothstep(0.42, 0.66, cNoise(vPiece.xz / 9.0) * 0.7 + cNoise(vPiece.xz / 2.7) * 0.3))' },
  },
  'hong-kong': {
    // The lens hangs over the harbour off Tsim Sha Tsui. The volume and the lamps cover the north shore of the island from Wan
    // Chai to Sheung Wan and the slope behind it.
    centre: [-350, 950], span: 3072, step: 4, grid: false, street: 'quayGlow(pc.xz)',
    // Heights in metres, above the sea, as half floats (metreField in detail.js): the Peak is 552 m, past what 8 bits hold.
    roof: 1, relief: 1, hills: true, steep: true, harbour: true, coast: true,
    near: { reach: 3300, top: 560, low: 0, wide: 9000, wideTop: 950, edge: 18 },
    lamps: { ...LAMPS, size: 1408, liteSize: 1024 },
    balance: [1.03, 0.995, 1.0],
    meter: { key: 4.1, glare: 2.0, low: 0.75, dusk: 0.6, deck: 1.0, rain: 0, snow: 0.5, fog: 0.12, lamps: 0.75 },
    haze: { fog: 0.6, rain: 0.02, cover: 0.1, low: -0.06, from: 1500 },
    smear: [0.06, 0.022],
    // The water's two mirrored rays after dark (WATER_STREAKS in materials.js), and their strengths.
    streaks: { lean: ['0.3', '0.22', 'clamp(uWindSpeed * 0.04 + 0.04 * uWetness, 0.12, 0.2)'], first: '0.54', second: '1.5 * (1.0 + 0.9 * uWetness)' },
    // Cloud on the hills (lowCloud.js): nothing nearer than the first of these metres, all of it past the second.
    lowCloud: [1250, 2300],
    // Thin clouds are lifted to the brightness of the sky behind them as a whole. Colour by colour, white took the sky's blue and
    // turned violet at its edges.
    whiteCloud: true,
    // Antialiasing for small bright windows (steadier in pipeline.js).
    steady: { jitter: 0.7, box: 2.6, keep: 0.85, past: [0.12, 0.42] },
    // Higher than any mast: a mirrored ray that has climbed past it is given up.
    ceiling: 500,
    sky: { AZURE: [0.42, 1.06, 1.95], AZURE_HIGH: [0.24, 1.02, 2.4], AZURE_GAIN: 1.2, PALE: [1.16, 1.42, 1.62], WASH: [0.72, 1.06], KNEE: 0.42, MOST: 0.8, GLOW_DECK: [0.106, 0.09, 0.09], DECK: [0.031, 0.028, 0.03], NEAREST: 900, SPENT: 1, TALLER: 3 },
    waves: 0.05, snow: 1.4, carpet: 0.012, liteShafts: 5, veil: 0.05, glare: 1, stray: 0.005,
    film: { roof: 'mix(0.2, 0.6, vnoise(pc.xz / 5.0))', piece: '0.44' },
  },
}
// What an open sky is made of (horizon.js). Tokyo's, from its winter photographs; a city's `sky` replaces what differs.
const OPEN_SKY = {
  AZURE: [0.4, 1.03, 2.2], // the blue's hue under a low or middling sun
  AZURE_HIGH: [0.2, 1.1, 2.36], // and with the sun well up,
  AZURE_GAIN: 1.5,
  PALE: [1.36, 1.62, 1.68], // how much brighter the horizon is then
  DUSK: [0.95, 1.16, 1.1],
  GLOW: [0.04, 0.043, 0.056], // the city's light on clear night air, at the horizon
  ZENITH: [0.0045, 0.0075, 0.015], // and overhead
  GLOW_DECK: [0.098, 0.077, 0.062], // on the underside of a cloud deck, low
  DECK: [0.036, 0.031, 0.028], // and overhead
  KNEE: 0.5, // where the glow round the sun begins to roll off
  MOST: 0.95, // and how far above that it gets
  FOG: [1300, 3600], // metres over which fog takes the scene
  TALLER: 0, // how much farther up the evening's glow reaches
  SPENT: 0, // 1: thin clouds go out with the sun
  WASH: [0.4, 0.94], // from how far off the sun its glare begins to take the blue, and where it is all gone
  NEAREST: 1450, // nothing closer meets the horizon's air
}
export const skySettings = (id) => Object.entries({ ...OPEN_SKY, ...LIGHTS[id]?.sky })
  .map(([k, v]) => `#define SKY_${k} ${Array.isArray(v) ? `vec${v.length}(${v.map(f).join(', ')})` : f(v)}\n`).join('') + (LIGHTS[id]?.halo?.orb ? '#define HALO_ORB\n' : '') + (LIGHTS[id]?.whiteCloud ? '#define SKY_WHITE_CLOUD\n' : '')
// Cities seen from close by, London, Paris and Tokyo: the light is fitted to the near view, and the stonework, roofs, trees and
// boats, the visible sky and the contact shade all share it. New York is seen whole, from 14 km.
export const isNear = (id) => !!LIGHTS[id]?.near

function volumeSettings(id) {
  const { centre, span, step, grid, tower, roof = 510, relief, lamps } = LIGHTS[id]
  const points = tower && (tower.points ?? tower.heights.map((h) => [tower.at[0], h, tower.at[1]]))
  return `
    #define FIELD_CENTRE vec2(${centre[0]}.0, ${centre[1]}.0)
    #define FIELD_SIZE ${span}.0
    #define FIELD_STEP ${step.toFixed(1)}
    #define ROOF_SCALE ${roof.toFixed(1)}
    ${grid ? '#define GRID_WALLS' : ''}
    #define SHADOW_EDGE ${f(LIGHTS[id].near?.edge ?? 120)}
    ${relief ? `#define RELIEF_LAND ${relief.toFixed(1)}` : ''}
    ${!tower ? '' : `
      #define TOWER
      ${tower.hollow ? `#define TOWER_HOLLOW ${tower.hollow.toFixed(1)}` : ''}
      ${tower.glow ? '#define TOWER_TINT' : ''}
      const vec3 TOWER_AT[4] = vec3[4](${points.map((p) => `vec3(${p.map(f).join(', ')})`).join(', ')});
      const vec4 TOWER_I = vec4(${tower.power.map(f).join(', ')});
      const vec4 TOWER_R = vec4(${tower.size.map(f).join(', ')});`}
    ${!lamps?.pools ? '' : `
      #define LAMP_BOX vec3(${f(lamps.x)}, ${f(lamps.z)}, ${f(lamps.span)})`}
  `
}
//
//   1. Colour: the atmosphere is integrated at 680, 550 and 440 nm. Those three numbers are not red, green and
//      blue. SPECTRAL turns them into linear sRGB.
//   2. Balance: the clear sky's strength against the sun, held to the IES clear-sky measurements.
//   3. Shadows: one map fitted to the model or near view, a second for the country in view, both with the
//      receiver's own offset in metres and a penumbra that widens with the blocker's distance.
//   4. Light between buildings: a small volume over the plinth holding, in every direction, how much sky is
//      seen, the sunlight the walls, roofs and streets throw back, and the lamps' light after dark.

// ---------------------------------------------------------------------------------------------------
// 1. Colour

// A least-squares fit (rms 0.012) of three-wavelength radiances to linear sRGB, over 4000 paths of sunlight
// through air (0.05 to 36 air masses, with and without ozone and one Rayleigh scattering), against a 5 nm
// integration with the CIE 1931 observer. White stays white. Without it the twilight sky, whose green the ozone
// takes, reads purple.
const FIT = [
  [0.4927, 0.6021, -0.1308],
  [-0.0434, 1.0437, 0.0025],
  [-0.0475, 0.0987, 0.9545],
]
// Rows scaled so that unattenuated sunlight is exactly (1, 1, 1).
export const SPECTRAL = FIT.map((row) => row.map((v) => v / row.reduce((a, b) => a + b, 0)))
export const toRgb = (s) => SPECTRAL.map((row) => Math.max(0, row[0] * s[0] + row[1] * s[1] + row[2] * s[2]))
const f = (v) => v.toFixed(5)
export const SPECTRAL_GLSL = `vec3 toRgb(vec3 s) { return max(vec3(${SPECTRAL.map((r) => `dot(s, vec3(${r.map(f).join(', ')}))`).join(', ')}), 0.0); }`

const RAD = Math.PI / 180
const smooth = (a, b, v) => {
  const t = Math.min(1, Math.max(0, (v - a) / (b - a)))
  return t * t * (3 - 2 * t)
}
const luma = (c) => 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2]

// ---------------------------------------------------------------------------------------------------
// 2. Balance

// The IES's clear-sky horizontal illuminance from the sky alone, 0.8 + 15.5 sqrt(sin alt) kilolux (IES RP-21,
// "Calculation of Daylight Availability"), in the renderer's units (128 klux = 400).
export const clearSky = (altDeg) => (altDeg <= 0 ? 0 : (0.8 + 15.5 * Math.sqrt(Math.sin((altDeg * Math.PI) / 180))) * (400 / 128))
// How far to turn the computed sky down to meet it. Never up, and never under cloud, which the formula is not for.
export function skyScale(altDeg, irradiance, cover) {
  const want = clearSky(altDeg)
  if (!want) return 1
  const k = Math.min(1, Math.max(0.7, want / Math.max(luma(irradiance), 1e-6)))
  // (Let go of over the last four degrees, where the formula ends in a step.)
  return 1 - (1 - k) * smooth(0, 4, altDeg) * (1 - Math.min(1, cover * 1.5))
}

// What three wavelengths still miss once the sun has gone: the light left has crossed hundreds of kilometres of
// ozone, whose absorption (a broad band from 500 to 700 nm) one sample at 550 nm cannot stand for. Skylight then
// runs along the daylight locus to 12 000 K and bluer; this brings the computed grey-violet onto it.
export const twilightTint = (alt) => {
  const k = smooth(3, -3, alt)
  return [1 - 0.27 * k, 1 + 0.03 * k, 1 + 0.05 * k]
}
// The sun's direct light near the horizon. Integrated at a few steps through a haze that hugs the ground, it goes
// out several minutes before it sets. The IES's clear-sky direct illuminance, 128 klux x exp(-0.21 m) with Kasten
// and Young's air mass m, is the floor, thinned by the reading's haze; its colour is a horizon sun's.
export function lowSun(E, altDeg, mieExt) {
  if (altDeg <= -0.4 || altDeg > 6) return E
  // (To the power 0.93: once the blue and green are gone, the red left is dimmed more slowly than the average.)
  const m = (1 / (Math.sin(Math.max(altDeg, 0) * RAD) + 0.50572 * (Math.max(altDeg, 0) + 6.07995) ** -1.6364)) ** 0.93
  const lux = 400 * Math.exp(-0.21 * m) * Math.min(1, 0.118 / Math.max(mieExt, 1e-6)) * smooth(-0.4, 0.6, altDeg) * smooth(5, 1.5, altDeg)
  const hue = [1.95, 0.8, 0.22]
  return E.map((e, i) => Math.max(e, lux * hue[i]))
}

// Exposure, for a camera rather than for the pavement. A meter lying on level ground reads a low sun as next to
// nothing, and every wall that faces it prints white. A hand meter's dome, held at the subject and pointed at the
// lens, answers to the light on what the lens sees: (1 + cos) / 2 of the sun, and the sky.
export function domeMeter({ sunTrue, sunLight, sunThrough }, sky, bearing, elevation, glare = 0.7) {
  const b = bearing * RAD
  const e = elevation * RAD
  const lens = [-Math.sin(b) * Math.cos(e), Math.sin(e), Math.cos(b) * Math.cos(e)]
  const cos = lens[0] * sunTrue[0] + lens[1] * sunTrue[1] + lens[2] * sunTrue[2]
  // Looking toward the sun (a June morning's stands up the island), the lit air itself fills the frame.
  const into = Math.max(0, -cos)
  return luma(sunLight) * sunThrough * (0.5 + 0.5 * cos + glare * into * into) + luma(sky)
}
// How far below middle grey each light is printed, in stops: a photographer holds a grey day, rain, dusk and dawn
// down, or they all print as the same bright noon. After dark the night's own exposure takes over.
export function printStops({ alt, cover, rain, fog, snow }) {
  const low = smooth(9, 0, alt) * smooth(-5, -0.5, alt)
  const day = smooth(-4, 6, alt)
  return -(1.5 * low * (1 - 0.5 * cover) + day * (0.95 * smooth(0.6, 1, cover) + 0.55 * rain - 0.5 * fog + 0.05 * snow))
}
// The near cities have sky above the subject and the camera almost level.
// Calibrate the dome against their pale walls. Leave room for the low sun
// in glass, while preserving the diffuse light under snow and fog.
export function nearExposure(look, sky, view, most, m = LIGHTS.london.meter) {
  const { alt, cover, rain, snow, fog } = look
  // A sun inside the frame fills it; above the frame's top edge it no longer does.
  const glare = 0.7 + ((m.glare ?? 0.7) - 0.7) * smooth(13, 6, alt)
  const reading = domeMeter(look, sky, view.bearing, view.elevation, glare)
  const low = smooth(11, 0, alt) * smooth(-5, -0.5, alt)
  const deck = smooth(0.56, 1, cover)
  // (m.dusk: the quarter of an hour round the horizon itself, when the sun has gone and the lamps are not yet up.)
  const stops = (1 - deck) * low * m.low + (1 - deck) * (m.dusk ?? 0) * smooth(1.6, -0.4, alt) * smooth(-5, -2, alt) + smooth(-4,6,alt) * (deck * m.deck + rain * m.rain - m.snow*snow - m.fog*fog)
  // (m.lamps: after dark in the rain, exposed for the lights and their columns and not for the lit cloud over them.)
  const lamps = (m.lamps ?? 0) * rain * smooth(-3, -9, alt)
  return Math.min(most, m.key / Math.max(reading, 1e-6)) * 2 ** (lamps - stops)
}

// A lens pointed at the sun scatters some of it over the whole picture, so its deepest shade is not black: the share
// of the frame's light to spread (the bloom's), at most `most`, for a sun low enough to stand in the frame.
export function lensVeil({ alt, sunTrue, sunThrough }, { bearing, elevation }, most = 0) {
  if (!most) return 0
  const b = bearing * RAD
  const e = elevation * RAD
  const into = Math.max(0, Math.sin(b) * Math.cos(e) * sunTrue[0] - Math.sin(e) * sunTrue[1] - Math.cos(b) * Math.cos(e) * sunTrue[2])
  return most * into ** 8 * smooth(13, 6, alt) * smooth(-0.6, 0.4, alt) * sunThrough
}

// ACES turns a bright orange towards yellow-green. Lean the white balance
// against it while the sun is low, and return to the day's setting outside.
export function lowSunBalance(day, alt, low = [1.035, 0.985, 1.045]) {
  const k = smooth(13, 6, alt) * smooth(-3, 1, alt)
  return day.map((v, i) => v + (low[i] - v) * k)
}

// Toward a low sun every metre of haze in front of the subject shines: count less of it there (LIGHTS' haze.low), until
// the sun has climbed well out of the frame.
export const clearNear = (haze, alt) => (haze.low ?? 0) * smooth(38, 16, alt) * smooth(-3, 1, alt)

// The curve's toe sinks open shade under a high sun. Ease the contrast there;
// a grey day keeps more of it, and a low sun and the night keep the setting.
export const easedContrast = (base, { alt, cover, night }) =>
  base + (0.07 * cover - 0.07 * (1 - cover) * smooth(7, 15, alt)) * (1 - night)

const METER = 4.6 // the dome's reading that prints a sunlit pale wall just under white at noon
export const nyExposure = (look, sky, { bearing, elevation }, most) => Math.min(most, METER / Math.max(domeMeter(look, sky, bearing, elevation), 1e-6)) * 2 ** printStops(look)

// The night sky's radiance [r, g, b]: blue where it is clear, as a camera set for the lamps records what is left of
// it, deeper into the night as the windows go out; under cloud the lamps' own light comes back down, amber.
export function nightSky(dark, lit, cover) {
  const late = 1 - smooth(0.1, 0.5, lit)
  return [0, 1, 2].map((i) => dark * ((1 - 0.75 * cover) * ([0.0105, 0.022, 0.043][i] * (1 - late) + [0.0105, 0.0225, 0.0445][i] * late) + cover * [0.0125, 0.0096, 0.0072][i]))
}

// ---------------------------------------------------------------------------------------------------
// 3. Shadows

const UP = new THREE.Vector3(0, 1, 0)

// The tightest box, over the rolls of the light's camera, round `points` ([x, y, z]) seen along `dir`. The texel
// is what matters: the roll that wastes least of the map wins. Returns the camera's axes and extents in metres.
export function fitBox(points, dir) {
  const Z = new THREE.Vector3(...dir).normalize()
  // (Under a sun straight overhead up and the light are one line, and their cross product is noise.)
  const X0 = (Z.y > 0.9985 ? new THREE.Vector3(0, 0, 1).cross(Z).negate() : new THREE.Vector3().crossVectors(UP, Z)).normalize()
  const Y0 = new THREE.Vector3().crossVectors(Z, X0)
  let best = null
  const P = new THREE.Vector3()
  for (let deg = 0; deg < 90; deg += 3) {
    const a = deg * RAD
    const X = X0.clone().multiplyScalar(Math.cos(a)).addScaledVector(Y0, Math.sin(a))
    const Y = new THREE.Vector3().crossVectors(Z, X)
    const b = { x0: Infinity, x1: -Infinity, y0: Infinity, y1: -Infinity, z0: Infinity, z1: -Infinity }
    for (const p of points) {
      P.set(...p)
      for (const [k, axis] of [['x', X], ['y', Y], ['z', Z]]) {
        const v = P.dot(axis)
        b[k + '0'] = Math.min(b[k + '0'], v)
        b[k + '1'] = Math.max(b[k + '1'], v)
      }
    }
    const area = (b.x1 - b.x0) * (b.y1 - b.y0)
    if (!best || area < best.area) best = { ...b, area, X, Y, Z }
  }
  return best
}

const FAR = 30000
// Room toward the sun for casters outside the box: towers a low sun throws in from over the river.
const SUNWARD = 6000

function aim(camera, box, pad) {
  const mx = (box.x0 + box.x1) / 2
  const my = (box.y0 + box.y1) / 2
  const at = new THREE.Vector3().addScaledVector(box.X, mx).addScaledVector(box.Y, my)
  const hx = (box.x1 - box.x0) / 2 + pad
  const hy = (box.y1 - box.y0) / 2 + pad
  Object.assign(camera, { left: -hx, right: hx, top: hy, bottom: -hy, near: FAR - box.z1 - SUNWARD, far: FAR - box.z0 + 200 })
  camera.up.copy(box.Y)
  camera.updateProjectionMatrix()
  return { at, eye: at.clone().addScaledVector(box.Z, FAR), size: [2 * hx, 2 * hy], depth: camera.far - camera.near }
}

export function plinthPoints({ halfLength, halfWidth, axisBearing }, top = 560) {
  const s = Math.sin(axisBearing * RAD)
  const c = Math.cos(axisBearing * RAD)
  const out = []
  for (const u of [-halfLength, halfLength]) for (const v of [-halfWidth, halfWidth]) for (const h of [0, top]) out.push([u * s + v * c, h, -u * c + v * s])
  return out
}

// The ground a view covers, as corner points: where its corner rays land, no farther than `reach`.
export function viewPoints({ at, bearing, elevation, distance, fov }, aspect, reach = 27000, top = 300, low = 0) {
  const el = elevation * RAD
  const eye = distance * Math.sin(el) + at[1]
  const flat = distance * Math.cos(el)
  const out = []
  // (Wider than the frame by the drift.)
  const half = Math.atan(Math.tan((fov / 2) * RAD) * aspect) + 2.2 * RAD
  const b = bearing * RAD
  const ex = at[0] - Math.sin(b) * flat
  const en = at[2] - Math.cos(b) * flat
  for (const down of [el + (fov / 2) * RAD, el - (fov / 2) * RAD]) {
    const r = down > 0.02 ? Math.min(reach, eye / Math.tan(down)) : reach
    for (const side of [-half, half]) {
      const d = r / Math.cos(side)
      for (const h of [low, top]) out.push([ex + Math.sin(b + side) * d, h, -(en + Math.cos(b + side) * d)])
    }
  }
  return out
}

export const lightUniforms = {
  uNearMatrix: { value: new THREE.Matrix4() },
  uWideMatrix: { value: new THREE.Matrix4() },
  uWideMap: { value: null },
  uNearFit: { value: new THREE.Vector4(1, 1, 1, 0) }, // the map's width and height and depth range, metres; w: one texel, metres
  uWideFit: { value: new THREE.Vector4(1, 1, 1, 0) },
  uVolSky: { value: null },
  uVolSun: { value: null },
  uVolLamp: { value: null },
  uLand: { value: null }, // the height texture, whose second channel is the land (Sydney)
  uVolTower: { value: null }, // how much of each of the lit tower's four sources is seen
  uTowerOn: { value: 0 },
  uTowerTint: { value: new THREE.Vector3(1, 1, 1) }, // that night's colour (Tokyo)
  uSunIll: { value: new THREE.Vector3() }, // the sun on the city through the clouds, for the bounce
  uSkyIll: { value: new THREE.Vector3() }, // the sky on level ground
  uAureole: { value: new THREE.Vector3() }, // the glow round the sun, on a surface facing it (atmosphere.js)
  uShores: { value: null }, // the surroundings' map: r is water
  uShoresBox: { value: new THREE.Vector4(0, 1, 0, 1) }, // x0, x1, z0, z1
  uSpecMax: { value: 1e6 }, // the brightest a glint gets, in scene units
}

const BIAS = new THREE.Matrix4().set(0.5, 0, 0, 0.5, 0, 0.5, 0, 0.5, 0, 0, 0.5, 0.5, 0, 0, 0, 1)

// Include both the camera end (upper floors can enter before the ground)
// and the corners at the reach. Fit locally, then move the light with the city.
export function shadowPoints(view, aspect, reach, top, low = 0) {
  return [...viewPoints(view, aspect, 0, top, low), ...viewPoints(view, aspect, reach, top, low)]
}

export function fitPlinth(light, city, dir, size, points = plinthPoints(city)) {
  const { at, eye, size: s, depth } = aim(light.shadow.camera, fitBox(points, dir), 20)
  if (isNear(city.id)) {
    const shift = new THREE.Vector3(...city.offset)
    eye.add(shift)
    at.add(shift)
  }
  light.position.copy(eye)
  light.target.position.copy(at)
  light.target.updateMatrixWorld()
  lightUniforms.uNearMatrix.value = light.shadow.matrix
  lightUniforms.uNearFit.value.set(s[0], s[1], depth, Math.max(...s) / size)
}

// The second map: the towers and the model over all the country the lens sees, at a coarser texel.
export class WideShadow {
  constructor(renderer, meshes, size) {
    this.renderer = renderer
    this.size = size
    this.camera = new THREE.OrthographicCamera()
    this.scene = new THREE.Scene()
    this.material = new THREE.MeshBasicMaterial({ colorWrite: false, side: THREE.DoubleSide })
    for (const m of meshes) {
      // (Land casts from the slopes turned away from the sun, as three draws it into its own map: no acne on the rest.)
      const material = m.userData.land ? (this.land ??= new THREE.MeshBasicMaterial({ colorWrite: false, side: THREE.BackSide })) : this.material
      const copy = m.isInstancedMesh ? new THREE.InstancedMesh(m.geometry, material, m.count) : new THREE.Mesh(m.geometry, material)
      if (m.isInstancedMesh) copy.instanceMatrix = m.instanceMatrix
      copy.frustumCulled = false
      copy.matrixAutoUpdate = false
      m.updateMatrixWorld(true)
      copy.matrix.copy(m.matrixWorld)
      this.scene.add(copy)
    }
    const depthTexture = new THREE.DepthTexture(size, size, THREE.UnsignedIntType)
    depthTexture.compareFunction = THREE.LessEqualCompare
    depthTexture.minFilter = depthTexture.magFilter = THREE.LinearFilter
    this.target = new THREE.WebGLRenderTarget(size, size, { depthTexture })
    lightUniforms.uWideMap.value = depthTexture
  }
  render(points, dir, offset) {
    const { at, eye, size: s, depth } = aim(this.camera, fitBox(points, dir), 40)
    if (offset) {
      const shift = new THREE.Vector3(...offset)
      eye.add(shift)
      at.add(shift)
    }
    this.camera.position.copy(eye)
    this.camera.lookAt(at)
    this.camera.updateMatrixWorld()
    lightUniforms.uWideMatrix.value.copy(BIAS).multiply(this.camera.projectionMatrix).multiply(this.camera.matrixWorldInverse)
    lightUniforms.uWideFit.value.set(s[0], s[1], depth, Math.max(...s) / this.size)
    const r = this.renderer
    const prev = r.getRenderTarget()
    const auto = r.autoClear
    const env = r.shadowMap.needsUpdate
    r.shadowMap.needsUpdate = false
    r.autoClear = true
    r.setRenderTarget(this.target)
    r.render(this.scene, this.camera)
    r.setRenderTarget(prev)
    r.autoClear = auto
    r.shadowMap.needsUpdate = env
  }
  dispose() {
    this.target.depthTexture.dispose()
    this.target.dispose()
    this.material.dispose()
    this.land?.dispose()
    lightUniforms.uWideMap.value = null
  }
}

// ---------------------------------------------------------------------------------------------------
// 4. The volume

export const LAYERS = 8
export const REACH = 8192 // metres across, the roof field's own extent (detail.js)
// Layer k's height: closer together near the street, where the light changes fastest.
const TOP = 4.9 // log2(1 + y / 12) at the last layer, about 346 m
export const layerHeight = (k) => 12 * (2 ** ((k * TOP) / (LAYERS - 1)) - 1)
export const layerAt = (y) => Math.min(1, Math.log2(1 + Math.max(0, y) / 12) / TOP) * (LAYERS - 1)

// Directions spread evenly over the sphere (Fibonacci), so that the sums below are plain means.
export const sphere = (n) =>
  Array.from({ length: n }, (_, i) => {
    const y = 1 - (2 * i + 1) / n
    const r = Math.sqrt(1 - y * y)
    const a = i * Math.PI * (3 - Math.sqrt(5))
    return [r * Math.cos(a), y, r * Math.sin(a)]
  })
// A quantity over directions as L(w) = a + b.w (the first two bands of spherical harmonics; Ramamoorthi and
// Hanrahan 2001), and the light it puts on a surface facing n: pi a + 2 pi / 3 b.n.
export function project(samples) {
  const c = [0, 0, 0, 0]
  for (const [w, v] of samples) {
    c[0] += v / samples.length
    for (let k = 0; k < 3; k++) c[k + 1] += (3 * v * w[k]) / samples.length
  }
  return c
}
export const irradiance = (c, n) => Math.max(0, Math.PI * c[0] + ((2 * Math.PI) / 3) * (c[1] * n[0] + c[2] * n[1] + c[3] * n[2]))

// The same two bands without their fault: a wall that faces away from most of the light gets a little, where the sum
// above goes below nothing and is cut off (Hazel, "Reconstructing Diffuse Lighting from Spherical Harmonic Data", 2017).
export function softIrradiance(c, n) {
  if (c[0] <= 0) return 0
  const len = Math.hypot(c[1], c[2], c[3])
  const k = Math.min(1, len / 3 / c[0])
  const q = 0.5 + (0.5 * (c[1] * n[0] + c[2] * n[1] + c[3] * n[2])) / Math.max(len, 1e-9)
  const p = 1 + 2 * k
  const a = (1 - k) / (1 + k)
  return Math.PI * c[0] * (a + (1 - a) * (p + 1) * q ** p)
}

const RAYS = 32
export const POOLS = 1.5 // the brightest a map of lamp pools holds (haram.js)
const BAKE_FRAG = /* glsl */ `
  precision highp float;
  uniform sampler2D uHeights;
  uniform sampler2DShadow uShadowMap;
  uniform vec3 uFieldOrigin;
  uniform mat4 uNearMatrix;
  uniform vec4 uNearFit;
  uniform vec3 uSun;
  uniform float uY;
  uniform float uWhich; // 0 the sky seen, 1 the sun thrown back, 2 the lamps
  uniform sampler2D uGround;
  uniform vec2 uHalf;
  uniform vec2 uAxis; // the plinth's length axis (x, z)
  varying vec2 vUv;
  const vec3 RAY[${RAYS}] = vec3[${RAYS}](${sphere(RAYS).map((v) => `vec3(${v.map(f).join(', ')})`).join(', ')});
  float roof(vec2 xz) {
    #ifdef TOWER_HOLLOW
      if (distance(xz, TOWER_AT[0].xz) < TOWER_HOLLOW) return 0.0;
    #endif
    return ROOF_SCALE * textureLod(uHeights, xz / ${REACH}.0 + 0.5, 0.0).r;
  }
  float land(vec2 xz) {
    #ifdef RELIEF_LAND
      return RELIEF_LAND * textureLod(uHeights, xz / ${REACH}.0 + 0.5, 0.0).g;
    #else
      return 0.0;
    #endif
  }
  float lit(vec3 p) {
    #ifdef GRID_WALLS
      vec4 c = uNearMatrix * vec4(p, 1.0);
    #else
      vec4 c = uNearMatrix * vec4(p + uFieldOrigin, 1.0);
    #endif
    if (c.x < 0.0 || c.x > 1.0 || c.y < 0.0 || c.y > 1.0 || c.z > 1.0) return 1.0;
    return texture(uShadowMap, vec3(c.xy, c.z - 3.0 / uNearFit.z));
  }
  // The four ways Manhattan's walls face, for a wall met by a ray.
  vec3 wallNormal(vec3 d, vec2 q) {
    #ifndef GRID_WALLS
      // Across a roof edge height increases towards the building.
      vec2 dx = vec2(4.0, 0.0);
      vec2 g = vec2(roof(q-dx)-roof(q+dx), roof(q-dx.yx)-roof(q+dx.yx));
      vec2 n = normalize(dot(g,d.xz) < -0.1 ? g : -d.xz);
      return vec3(n.x, 0.0, n.y);
    #else
    vec2 a = vec2(dot(d.xz, uAxis), dot(d.xz, vec2(-uAxis.y, uAxis.x)));
    return abs(a.x) > abs(a.y) ? vec3(uAxis.x, 0.0, uAxis.y) * -sign(a.x) : vec3(-uAxis.y, 0.0, uAxis.x) * -sign(a.y);
    #endif
  }
  // How bright the ground's lamps are: where the buildings close in on a street, not on water or in parks.
  float street(vec2 xz) {
    vec2 q = vec2(dot(xz, uAxis), dot(xz, vec2(-uAxis.y, uAxis.x)));
    if (any(greaterThan(abs(q), uHalf))) return 0.0;
    vec2 g = textureLod(uGround, q / (2.0 * uHalf) + 0.5, 2.0).rg;
    return (1.0 - g.g) * smoothstep(0.02, 0.5, 1.0 - g.r);
  }
  #ifdef LAMP_BOX
    // What the lamps' pools (uPool) throw back: x from the ground, y from the roofs.
    uniform sampler2D uPool;
    vec2 pools(vec2 xz) {
      vec2 uv = (xz - LAMP_BOX.xy) / LAMP_BOX.z;
      if (any(lessThan(uv, vec2(0.0))) || any(greaterThan(uv, vec2(1.0)))) return vec2(0.0);
      vec4 t = textureLod(uPool, uv, 2.0);
      t *= t;
      return ${f(POOLS)} * 2.3 * 0.55 * vec2(dot(t.rgb, vec3(0.2126, 0.7152, 0.0722)), t.a);
    }
  #endif
  void main() {
    vec2 xz = (vUv - 0.5) * FIELD_SIZE + FIELD_CENTRE;
    float y = uY + 2.0;
    #ifdef RELIEF_LAND
      y += land(xz);
    #endif
    // A cell inside a building borrows the nearest open air: its value is only read from outside.
    vec2 at = xz;
    if (roof(xz) > y) {
      float low = 1e9;
      for (int i = 0; i < 16; i++) {
        float a = float(i) * 0.785398 + (i > 7 ? 0.39 : 0.0);
        vec2 q = xz + vec2(cos(a), sin(a)) * (i > 7 ? 26.0 : 13.0);
        float h = roof(q) + (i > 7 ? 1.0 : 0.0);
        if (h < low) { low = h; at = q; }
        if (h < y) break;
      }
      y = max(y, low + 1.0);
    }
    vec3 o = vec3(at.x, y, at.y);
    #ifdef TOWER
    if (uWhich > 2.5) {
      vec4 seen = vec4(0.0);
      for (int i = 0; i < 4; i++) {
        vec3 to = TOWER_AT[i] - o;
        float open = 1.0;
        for (int k = 0; k < 40; k++) {
          float t = 7.0 * pow(1.13, float(k)) / max(1.0, length(to));
          if (t > 0.97) break;
          vec3 q = o + to * t;
          // A source tens of metres wide: a roof's edge dims it gradually.
          float soft = 1.0 + TOWER_R[i] * t * 0.6;
          open = min(open, smoothstep(-soft, soft, q.y - roof(q.xz)));
        }
        seen[i] = open;
      }
      gl_FragColor = seen;
      return;
    }
    #endif
    vec4 sum = vec4(0.0);
    for (int i = 0; i < ${RAYS}; i++) {
      vec3 d = RAY[i];
      float ground = d.y < 0.0 ? y / -d.y : 1e9;
      float dist = FIELD_STEP;
      float hit = 0.0;
      vec3 q = o;
      float h = 0.0;
      for (int k = 0; k < 12; k++) {
        if (dist > ground) break;
        q = o + d * dist;
        h = roof(q.xz);
        if (h > q.y) {
          hit = 1.0;
          #ifdef RELIEF_LAND
            // Bare hillside, not a wall. (Roofs are kept to two metres.)
            float g = land(q.xz);
            if (g > q.y && h < g + 2.5) { hit = 2.0; q.y = g; }
          #endif
          break;
        }
        dist *= 1.4;
      }
      float v = 0.0;
      if (uWhich < 0.5) v = hit < 0.5 && d.y > 0.0 ? 1.0 : 0.0;
      else {
        if (hit < 0.5 && ground < 900.0) { hit = 2.0; q = o + d * ground; }
        if (uWhich < 1.5) {
          if (hit > 1.5) v = 0.12 * max(uSun.y, 0.0) * lit(q + vec3(0.0, 1.0, 0.0));
          else if (hit > 0.5) {
            // Came down on a roof, or ran into a wall.
            bool top = d.y < 0.0 && h - q.y < -d.y * dist * 0.4;
            vec3 n = top ? vec3(0.0, 1.0, 0.0) : wallNormal(d,q.xz);
            float nl = max(dot(n, uSun), 0.0);
            vec3 s = top ? vec3(q.x, h + 1.0, q.z) : q - d * dist * 0.3 + n * 2.0;
            v = nl > 0.0 ? (top ? 0.22 : 0.27) * nl * lit(s) : 0.0;
          }
          v /= 3.14159265;
        } else {
          // A lamp stands ten metres up and lights the foot of a wall; what climbs past it is the pavement's glow.
          float far = distance(o, q);
          #ifdef LAMP_BOX
            v = hit > 1.5 ? pools(q.xz).x : hit > 0.5 && d.y < 0.0 && h - q.y < -d.y * dist * 0.4 ? pools(q.xz).y : 0.0;
          #else
          v = hit > 1.5 ? street(q.xz) * (0.045 + 1.15 * exp(-far / 17.0)) : 0.0;
          #endif
        }
      }
      sum += vec4(v, 3.0 * v * d) / ${RAYS}.0;
    }
    gl_FragColor = sum;
  }
`

export class LightVolume {
  constructor(renderer, { heights, ground, city, lite, pool = null }) {
    this.renderer = renderer
    this.n = lite ? 256 : 384
    this.strips = 4
    this.queue = 0
    this.dir = null
    const target = () => {
      const t = new THREE.WebGL3DRenderTarget(this.n, this.n, LAYERS, { type: THREE.HalfFloatType, format: THREE.RGBAFormat, depthBuffer: false })
      t.texture.minFilter = t.texture.magFilter = THREE.LinearFilter
      t.texture.wrapS = t.texture.wrapT = t.texture.wrapR = THREE.ClampToEdgeWrapping
      return t
    }
    this.sky = target()
    this.lamp = target()
    this.sun = [target(), target()]
    this.tower = LIGHTS[city.id].tower ? target() : null
    const a = city.axisBearing * RAD
    this.material = new THREE.ShaderMaterial({
      vertexShader: 'varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }',
      fragmentShader: volumeSettings(city.id) + BAKE_FRAG,
      precision: 'highp',
      depthTest: false,
      depthWrite: false,
      uniforms: {
        uHeights: { value: heights },
        uFieldOrigin: { value: new THREE.Vector3(...city.offset) },
        uGround: { value: ground },
        uPool: { value: pool },
        uShadowMap: { value: null },
        uNearMatrix: lightUniforms.uNearMatrix,
        uNearFit: lightUniforms.uNearFit,
        uSun: { value: new THREE.Vector3() },
        uY: { value: 0 },
        uWhich: { value: 0 },
        uHalf: { value: new THREE.Vector2(city.halfLength, city.halfWidth) },
        uAxis: { value: new THREE.Vector2(Math.sin(a), -Math.cos(a)) },
      },
    })
    this.scene = new THREE.Scene()
    this.mesh = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), this.material)
    this.mesh.frustumCulled = false
    this.scene.add(this.mesh)
    this.camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1)
    lightUniforms.uVolSky.value = this.sky.texture
    lightUniforms.uVolLamp.value = this.lamp.texture
    if (this.tower) lightUniforms.uVolTower.value = this.tower.texture
    lightUniforms.uVolSun.value = this.sun[0].texture
  }

  pass(target, which, layer, strip = -1) {
    const r = this.renderer
    const u = this.material.uniforms
    u.uWhich.value = which
    u.uY.value = layerHeight(layer)
    target.scissorTest = strip >= 0
    const h = this.n / this.strips
    if (strip >= 0) target.scissor.set(0, strip * h, this.n, h)
    const prev = r.getRenderTarget()
    const auto = r.autoClear
    r.autoClear = false
    r.setRenderTarget(target, layer)
    r.render(this.scene, this.camera)
    r.setRenderTarget(prev)
    r.autoClear = auto
  }

  // Once a frame, after the shadow map has been drawn. The first call bakes everything; later, when the sun has
  // moved a third of a degree, the bounce is redone a strip a frame into the spare volume and then swapped in.
  update(dir, shadowMap) {
    if (!shadowMap) return
    const u = this.material.uniforms
    u.uShadowMap.value = shadowMap
    if (!this.dir) {
      this.dir = [...dir]
      u.uSun.value.fromArray(dir)
      for (let k = 0; k < LAYERS; k++) {
        this.pass(this.sky, 0, k)
        this.pass(this.sun[0], 1, k)
        this.pass(this.lamp, 2, k)
        if (this.tower) this.pass(this.tower, 3, k)
      }
      return
    }
    if (!this.queue && Math.hypot(...dir.map((v, i) => v - this.dir[i])) > 0.006) {
      this.dir = [...dir]
      u.uSun.value.fromArray(dir)
      this.queue = LAYERS * this.strips
    }
    if (this.queue) {
      this.queue--
      this.pass(this.sun[1], 1, Math.floor(this.queue / this.strips), this.queue % this.strips)
      if (!this.queue) {
        this.sun.reverse()
        lightUniforms.uVolSun.value = this.sun[0].texture
      }
    }
  }

  dispose() {
    for (const t of [this.sky, this.lamp, this.tower, ...this.sun]) t?.dispose()
    this.mesh.geometry.dispose()
    this.material.dispose()
    for (const k of ['uVolSky', 'uVolLamp', 'uVolSun', 'uVolTower']) lightUniforms[k].value = null
  }
}

// ---------------------------------------------------------------------------------------------------
// The land under a point, for a city on hills. (Guarded: a city's lamps read it before the light does.)
export const LAND_GLSL = (relief) => `
  #ifndef LAND
  #define LAND
  uniform sampler2D uLand;
  float nyUp(vec3 p) { return p.y - ${(relief ?? 0).toFixed(1)} * textureLod(uLand, p.xz / ${REACH}.0 + 0.5, 0.0).g; }
  #endif`

// What the materials read. `nyP` is the shaded point (model metres) and `nyN` its facing, set by each material.

export const lightGLSL = (id) => volumeSettings(id) + /* glsl */ `
  // Phones get the same light from fewer samples.
  #ifdef NY_LITE
    #define NY_SEARCH 1
    #define NY_TAPS 3
  #else
    #define NY_SEARCH 2
    #define NY_TAPS 5
  #endif
  uniform mat4 uNearMatrix;
  uniform mat4 uWideMatrix;
  uniform highp sampler2DShadow uWideMap;
  uniform vec4 uNearFit;
  uniform vec4 uWideFit;
  uniform mediump sampler3D uVolSky;
  uniform mediump sampler3D uVolSun;
  uniform mediump sampler3D uVolLamp;
  uniform vec3 uSunIll;
  uniform vec3 uSkyIll;
  uniform vec3 uAureole;
  uniform float uSpecMax;
  vec3 nyP;
  vec3 nyN;
  float nyLit = 1.0;

  // One map, in metres: the point is lifted off its own surface by about a texel, more where the sun grazes it;
  // then a disc of taps as wide as the sun's half-degree makes the shadow's edge at the blocker's distance
  // (the idea of Fernando, "Percentage-Closer Soft Shadows", 2005; the distance found by asking the map again
  // from a fixed distance nearer the sun).
  float nyMap(highp sampler2DShadow map, mat4 m, vec4 fit, vec3 p, vec3 n, float phi, out float inside) {
    float nl = clamp(dot(n, uSunDirW), 0.0, 1.0);
    #ifdef GRID_WALLS
      vec4 c = m * vec4(p + n * fit.w * (0.55 + 0.75 * sqrt(1.0 - nl * nl)), 1.0);
    #else
      vec4 c = m * vec4(uOrigin + p + n * fit.w * (0.28 + 0.64 * sqrt(1.0 - nl * nl)), 1.0);
    #endif
    vec2 e = min(c.xy, 1.0 - c.xy) * fit.xy;
    // (Beyond the map's depth a comparison always fails: under a low sun that is kilometres of country, and it is
    // not in shade.)
    inside = smoothstep(0.0, SHADOW_EDGE, min(min(e.x, e.y), (1.0 - c.z) * fit.z));
    if (inside <= 0.0) return 1.0;
    #ifdef GRID_WALLS
      c.z -= 0.35 / fit.z;
      const float contact = 0.5;
    #else
      c.z -= 0.07 / fit.z;
      const float contact = 0.15;
    #endif
    const float far = 220.0;
    float r1 = 0.0047 * far * 2.0;
    float away = 0.0;
    for (int i = 0; i < NY_SEARCH; i++) away += 1.0 - texture(map, vec3(c.xy + vogelDiskSample(i, NY_SEARCH, phi) * r1 / fit.xy, c.z - far / fit.z));
    float r = max(fit.w * 0.8, mix(contact, 0.0047 * mix(far, 1.6 * far, away / float(NY_SEARCH)), min(1.0, away)));
    float s = 0.0;
    for (int i = 0; i < NY_TAPS; i++) s += texture(map, vec3(c.xy + vogelDiskSample(i, NY_TAPS, phi) * r / fit.xy, c.z));
    return s / float(NY_TAPS);
  }
  float nyShadow(highp sampler2DShadow near) {
    // No sun, or a face turned from it: nothing to look up.
    if (uSunIll.r < 1e-4) return 1.0;
    if (dot(nyN, uSunDirW) < -0.03) return nyLit = 0.0;
    float phi = interleavedGradientNoise(gl_FragCoord.xy) * PI2;
    #ifdef SHADOW_SPIN
      // Turned every frame, so that the frames average the edge: on glitter a fixed pattern shows as dark grains.
      phi += SHADOW_SPIN * 2.39996;
    #endif
    float inside;
    float s = nyMap(near, uNearMatrix, uNearFit, nyP, nyN, phi, inside);
    if (inside < 1.0) {
      float in2;
      float w = nyMap(uWideMap, uWideMatrix, uWideFit, nyP, nyN, phi, in2);
      s = mix(mix(1.0, w, in2), s, inside);
    }
    nyLit = s;
    return s;
  }

  // Held to a brightness, its colour kept.
  vec3 nyHold(vec3 c, float most) { return c * min(1.0, most / max(max(c.r, c.g), max(c.b, 1e-6))); }

  // Height over the ground it stands on.
  #ifdef RELIEF_LAND
    ${LAND_GLSL(LIGHTS[id].relief)}
  #else
    #define nyUp(p) (p).y
  #endif
  // The volume, read a few metres off the surface so a wall does not see its own inside.
  float nyInside(vec3 p) {
    vec2 d = FIELD_SIZE * 0.5 - 40.0 - abs(p.xz - FIELD_CENTRE);
    return smoothstep(0.0, 200.0, min(d.x, d.y));
  }
  vec3 nyVolUv(vec3 p) {
    return vec3((p.xz - FIELD_CENTRE) / FIELD_SIZE + 0.5, (clamp(log2(1.0 + max(nyUp(p), 0.0) / 12.0) / ${TOP}, 0.0, 1.0) * ${LAYERS - 1}.0 + 0.5) / ${LAYERS}.0);
  }
  float nyFacing(vec4 c, vec3 n) { return max(0.0, PI * c.x + 2.0943951 * dot(c.yzw, n)); }
  // softIrradiance above.
  float nySoft(vec4 c, vec3 n) {
    float len = max(length(c.yzw), 1e-7);
    float k = min(1.0, len / max(3.0 * c.x, 1e-7));
    float a = (1.0 - k) / (1.0 + k);
    float p = 1.0 + 2.0 * k;
    return PI * c.x * (a + (1.0 - a) * (p + 1.0) * pow(clamp(0.5 + 0.5 * dot(c.yzw, n) / len, 0.0, 1.0), p));
  }
  // The share of the sky this surface would have in the open that it still sees, with the light that has bounced
  // more than once put back (Jimenez et al. 2016, for a city of albedo 0.22).
  float nySky(vec3 p, vec3 n, float open) {
    vec4 c = texture(uVolSky, nyVolUv(p + n * FIELD_STEP));
    float v = clamp(nyFacing(c, n) / (PI * 0.5 * (1.0 + max(n.y, -0.6))), 0.0, 1.0);
    v = mix(open, v, nyInside(p));
    return v / (1.0 - 0.22 * (1.0 - v));
  }
  vec3 nyBounce(vec3 p, vec3 n) {
    if (uSunIll.r < 1e-4) return vec3(0.0);
    vec4 c = texture(uVolSun, nyVolUv(p + n * FIELD_STEP));
    // Brick, stone and tar send back a little less blue.
    return nySoft(c, n) * nyInside(p) * uSunIll * vec3(1.08, 0.99, 0.88);
  }
  // The brightest, warmest part of a clear sky stands round the sun, and what hides the sun hides most of it. So a
  // shadow loses it too, and what is left there is the blue of the rest.
  vec3 nyShade(vec3 fromSky, vec3 brdf, vec3 n, float lit) {
    return max(fromSky - brdf * uAureole * max(dot(n, uSunDirW), 0.0) * 0.9 * (1.0 - lit), fromSky * 0.25);
  }
  #ifdef TOWER
  // The lit tower's light on a surface: four sources up its axis, each as wide as the lattice there, and what the
  // roofs between leave of them (baked, uWhich 3).
  uniform mediump sampler3D uVolTower;
  uniform float uTowerOn;
  #ifdef TOWER_TINT
    uniform vec3 uTowerTint;
  #endif
  vec3 towerLight(vec3 p, vec3 n) {
    if (uTowerOn < 0.004) return vec3(0.0);
    vec4 seen = mix(vec4(1.0), texture(uVolTower, nyVolUv(p + n * FIELD_STEP)), nyInside(p));
    float sum = 0.0;
    for (int i = 0; i < 4; i++) {
      vec3 to = TOWER_AT[i] - p;
      float r2 = dot(to, to);
      float wide = TOWER_R[i] / sqrt(r2 + TOWER_R[i] * TOWER_R[i]);
      float facing = max(0.0, dot(n, to) * inversesqrt(r2 + 1.0) + 0.4 * wide) / (1.0 + 0.4 * wide);
      sum += seen[i] * TOWER_I[i] * facing / (r2 + TOWER_R[i] * TOWER_R[i]);
    }
    #ifdef TOWER_TINT
      return uTowerTint * sum * uTowerOn;
    #else
      return vec3(1.0, 0.53, 0.17) * sum * uTowerOn;
    #endif
  }
  #endif
  float nyLamps(vec3 p, vec3 n) { return nyFacing(texture(uVolLamp, nyVolUv(p + n * FIELD_STEP)), n) * nyInside(p); }
`

// Dev only: ?view=sun|sky|bounce|vis|shadow|albedo|emit|lamps shows one term by itself (add fx=-aerial,-grade,-bloom).
const VIEWS = import.meta.env?.DEV && {
  sun: 'reflectedLight.directDiffuse + reflectedLight.directSpecular',
  sky: 'reflectedLight.indirectDiffuse + reflectedLight.indirectSpecular - nyBounced',
  bounce: 'nyBounced',
  vis: 'vec3(nySeen) / uViewExp * 0.6',
  shadow: 'vec3(nyLit) / uViewExp * 0.6',
  albedo: 'diffuseColor.rgb / uViewExp',
  gloss: 'reflectedLight.indirectSpecular',
  emit: 'totalEmissiveRadiance',
  lamps: 'vec3(nyLamps(nyP, nyN)) / uViewExp',
}
const asked = import.meta.env?.DEV ? new URLSearchParams(globalThis.location?.search ?? '').get('view') : null
export const VIEW = (asked && VIEWS?.[asked]) || null
export const viewUniform = { value: 1 }

// The changes to three's own lighting code: our shadow in place of its lookup, and glints held to what a lens takes.
export function relight(shader, city = 'new-york') {
  const begin = THREE.ShaderChunk.lights_fragment_begin.replace(/getShadow\( directionalShadowMap\[ i \][^)]*\)/, 'nyShadow( directionalShadowMap[ i ] )')
  if (!begin.includes('nyShadow')) throw new Error('three changed its shadow lookup')
  Object.assign(shader.uniforms, lightUniforms, { uViewExp: viewUniform })
  shader.fragmentShader = shader.fragmentShader.replace('#include <lights_fragment_begin>', begin)
  if (VIEW && (asked !== 'lamps' || isNear(city))) shader.fragmentShader = 'uniform float uViewExp;\n' + shader.fragmentShader.replace('#include <opaque_fragment>', `outgoingLight = ${VIEW};\n#include <opaque_fragment>`)
}
