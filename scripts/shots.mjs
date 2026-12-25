#!/usr/bin/env node
// Screenshots of a city at noon, golden hour, night and in rain (and, for Paris, overcast), for comparing
// against the reference photographs (docs/reference.md, docs/paris/reference.md). Works against the dev server or a production build (`npm run preview`):
// the moment is fixed by replacing Date (fixClock) and the weather by answering Open-Meteo's request
// with a fixture, so nothing dev-only is needed. Reduced motion stops the camera's drift, so runs match.
//
//   node scripts/shots.mjs [--city new-york|london|paris|tokyo] [--url http://localhost:4173/] [--out docs/shots]
//        [--tag final] [--size 1920x1080] [--only noon,night,late-night] [--query fx=-taa] [--settle 20000] [--headed]
//        [--jpeg]
//
// --out defaults to docs/shots for New York and docs/paris/shots for Paris.
//
// Runs in headless Chromium by default; --headed uses a window (under xvfb-run on a machine without a
// display). The image is what matters here, not the frame rate (scripts/bench.mjs measures that).

import { createRequire } from 'node:module'
import fs from 'node:fs'
import { getTimes } from 'suncalc'
import path from 'node:path'

// Playwright is not a dependency of the site: any installed copy will do (resolved through NODE_PATH too).
const { chromium } = createRequire(import.meta.url)('playwright')

const arg = (name, fallback) => {
  const i = process.argv.indexOf(`--${name}`)
  return i > 0 ? process.argv[i + 1] : fallback
}
const URL_ = arg('url', 'http://localhost:5173/')
const CITY = arg('city', 'new-york')
const OUT = arg('out', CITY === 'new-york' ? 'docs/shots' : `docs/${CITY}/shots`)
const TAG = arg('tag', '')
const [W, H] = arg('size', '1920x1080').split('x').map(Number)
const ONLY = arg('only', '')
const HEADED = process.argv.includes('--headed')
const JPEG = process.argv.includes('--jpeg') // smaller files for the many stage shots
const EXTRA = arg('query', '')

// The sets. New York's clocks are on EST (UTC-5) in late November; sunset on 22 November is 16:31,
// so golden hour is 15:50 (the sun about 5.5 degrees up).
export const SHOTS = [
  { name: 'noon', at: '2026-11-22T17:00:00Z', wx: 'clear' },
  { name: 'golden', at: '2026-11-22T20:50:00Z', wx: 'clear' },
  { name: 'night', at: '2026-11-23T01:00:00Z', wx: 'clear' },
  { name: 'rain', at: '2026-11-22T19:00:00Z', wx: 'rain' },
]
// Paris is on CET (UTC+1); on 22 November the sun is highest at 12:37 (21 degrees) and sets at 17:03. Golden
// hour is 16:15 (5.8 degrees, behind the lens's right shoulder: the view looks east-north-east); night is
// 21:20, after the Eiffel Tower's hourly sparkle; the overcast morning is 10:30.
// London is on GMT; on 22 November the sun is highest at 11:47 (18.5 degrees) and sets at 16:03. Golden hour
// is 15:10 (5.8 degrees, behind the landscape view's right shoulder: it looks east-north-east).
export const SHOTS_BY_CITY = {
  'new-york': SHOTS,
  mecca: [
    // (At sunrise and sunset the sun reaches the clock over the ridges, and the court is still, or already, in their shade.)
    ['sunrise','04:12'], ['morning','05:36'], ['noon','09:16'], ['afternoon','11:40'],
    ['golden','14:14'], ['sunset','14:33'], ['twilight','15:02'], ['night','18:38'],
    ['overcast','09:16','overcast'], ['rain','08:32','rain'], ['night-rain','18:38','heavy'],
    ['fog','05:35','fog'], ['summer','09:24','clear','06-21'], ['summer-golden','15:28','clear','06-21'],
    // The sun straight overhead, 28 May; two in the morning; and the snow that never comes.
    ['zenith','09:18','clear','05-28'], ['late-night','23:00','clear','12-16'], ['snow','09:16','snow'],
  ].map(([name,time,wx='clear',day='12-17'])=>({name,at:`2026-${day}T${time}:00Z`,wx})),
  // Sun heights in docs/hong-kong/goal.md, section 7. Rain and low cloud are a summer's and a spring's.
  'hong-kong': [
    ['sunrise', '12-20T23:20'], ['morning', '12-21T01:00'], ['noon', '12-21T04:21'], ['afternoon', '12-21T07:30'], ['golden', '12-21T09:15'],
    ['sunset', '12-21T09:38'], ['blue-hour', '12-21T10:05'], ['night', '12-21T12:30'], ['late-night', '12-21T18:00'],
    ['overhead', '07-10T04:26'], ['summer-noon', '06-21T04:25'], ['summer-golden', '06-21T10:35'], ['summer-morning', '06-20T22:40'],
    ['overcast', '12-21T04:21', 'overcast'], ['rain', '06-21T06:00', 'rain'], ['night-rain', '06-21T12:45', 'heavy'], ['fog', '03-10T02:00', 'fog'],
    ['low-cloud', '03-10T02:00', 'low-cloud'], ['low-cloud-night', '03-10T12:30', 'low-cloud'], ['peak-cap', '03-10T06:30', 'peak-cap'], ['snow', '12-21T04:21', 'snow'],
  ].map(([name, at, wx = 'clear']) => ({ name, at: `2026-${at}:00Z`, wx })),
  sydney: [
    // (Just clear of the hills: at 18:47 the sun is still behind them and nothing in the picture is lit by it.)
    { name: 'sunrise', at: '2026-12-15T18:55:00Z', wx: 'clear' },
    { name: 'winter-sunset', at: '2026-06-21T06:40:00Z', wx: 'clear' },
    { name: 'equinox', at: '2026-03-20T07:45:00Z', wx: 'clear' },
    { name: 'late-night', at: '2026-12-15T16:00:00Z', wx: 'clear' },
    { name: 'noon', at: '2026-12-16T01:00:00Z', wx: 'clear' },
    { name: 'golden', at: '2026-12-16T08:36:00Z', wx: 'clear' },
    { name: 'twilight', at: '2026-12-16T09:21:00Z', wx: 'clear' },
    { name: 'night', at: '2026-12-16T11:00:00Z', wx: 'clear' },
    { name: 'overcast', at: '2026-12-16T01:00:00Z', wx: 'overcast' },
    { name: 'rain', at: '2026-12-16T03:00:00Z', wx: 'rain' },
    { name: 'night-rain', at: '2026-12-16T11:00:00Z', wx: 'rain' },
    { name: 'fog', at: '2026-12-15T20:00:00Z', wx: 'fog' },
    { name: 'snow', at: '2026-12-16T01:00:00Z', wx: 'snow' },
    { name: 'winter', at: '2026-06-21T02:00:00Z', wx: 'clear' },
  ],
  tokyo: [
    { name: 'sunrise', at: '2026-11-21T21:40:00Z', wx: 'clear' },
    { name: 'june', at: '2026-06-20T19:50:00Z', wx: 'clear' }, // the sun behind Skytree
    { name: 'late-night', at: '2026-11-21T18:00:00Z', wx: 'clear' }, // the projectors dimmed
    { name: 'noon', at: '2026-11-22T03:00:00Z', wx: 'clear' },
    { name: 'golden', at: '2026-11-22T06:55:00Z', wx: 'clear' },
    { name: 'twilight', at: '2026-11-22T07:53:00Z', wx: 'clear' },
    { name: 'night', at: '2026-11-22T11:00:00Z', wx: 'clear' },
    { name: 'overcast', at: '2026-11-22T02:00:00Z', wx: 'overcast' },
    { name: 'rain', at: '2026-11-22T04:00:00Z', wx: 'rain' },
    { name: 'iki', at: '2026-11-23T11:00:00Z', wx: 'clear' },
    { name: 'miyabi', at: '2026-11-24T11:00:00Z', wx: 'clear' },
    { name: 'night-rain', at: '2026-11-22T11:00:00Z', wx: 'rain' },
    { name: 'fog', at: '2026-11-22T03:00:00Z', wx: 'fog' },
    { name: 'snow', at: '2026-11-22T03:00:00Z', wx: 'snow' },
  ],
  london: [
    { name: 'noon', at: '2026-11-22T12:00:00Z', wx: 'clear' },
    { name: 'overcast', at: '2026-11-22T10:30:00Z', wx: 'overcast' },
    { name: 'golden', at: '2026-11-22T15:10:00Z', wx: 'clear' },
    { name: 'night', at: '2026-11-22T20:00:00Z', wx: 'clear' },
    { name: 'rain', at: '2026-11-22T13:30:00Z', wx: 'rain' },
  ],
  paris: [
    { name: 'noon', at: '2026-11-22T11:50:00Z', wx: 'clear' },
    { name: 'overcast', at: '2026-11-22T09:30:00Z', wx: 'overcast' },
    { name: 'golden', at: '2026-11-22T15:15:00Z', wx: 'clear' },
    { name: 'night', at: '2026-11-22T20:20:00Z', wx: 'clear' },
    { name: 'rain', at: '2026-11-22T12:30:00Z', wx: 'rain' },
  ],
}

// Additional scenes are opt-in to keep the original stage comparisons stable.
const extra = {
  'new-york': ['11:56', '21:51', '17:00'],
  london: ['07:35', '16:25', '12:00'],
  paris: ['07:25', '16:25', '11:50'],
}
for (const [id, [rise, dusk, day]] of Object.entries(extra)) {
  const add = (name, at, wx) => SHOTS_BY_CITY[id].push({ name, at: `2026-11-22T${at}:00Z`, wx })
  add('sunrise', rise, 'clear')
  add('twilight', dusk, 'clear')
  // 03:00 local, after the office lights and evening floodlights wind down.
  add('late-night', { 'new-york': '08:00', london: '03:00', paris: '02:00' }[id], 'clear')
  add('snow', day, 'snow')
  add('fog', day, 'fog')
  if (id === 'new-york') add('overcast', day, 'overcast')
}

// Open-Meteo's `current` block for each kind of weather (the fields cityWeather.js reads).
const CURRENT = {
  clear: { weather_code: 0, cloud_cover: 5, rain: 0, showers: 0, snowfall: 0, visibility: 30000, wind_speed_10m: 9, wind_direction_10m: 300, temperature_2m: 9, apparent_temperature: 7, relative_humidity_2m: 52, dew_point_2m: 0, precipitation: 0, pressure_msl: 1021, wind_gusts_10m: 18, uv_index: 2, is_day: 1 },
  // Paris's usual November sky: a low, unbroken deck, dry, the far side of the city in haze.
  overcast: { weather_code: 3, cloud_cover: 100, rain: 0, showers: 0, snowfall: 0, visibility: 15000, wind_speed_10m: 12, wind_direction_10m: 240, temperature_2m: 8, apparent_temperature: 6, relative_humidity_2m: 86, dew_point_2m: 6, precipitation: 0, pressure_msl: 1015, wind_gusts_10m: 24, uv_index: 1, is_day: 1 },
  rain: { weather_code: 63, cloud_cover: 100, rain: 1.1, showers: 0, snowfall: 0, visibility: 12000, wind_speed_10m: 22, wind_direction_10m: 70, temperature_2m: 8, apparent_temperature: 4, relative_humidity_2m: 94, dew_point_2m: 7, precipitation: 1.1, pressure_msl: 1004, wind_gusts_10m: 40, uv_index: 0, is_day: 1 },
}

// The fixtures are a northern November's; Hong Kong's air is warmer and damper.
const HARBOUR = {
  clear: { temperature_2m: 19, apparent_temperature: 18, dew_point_2m: 9, cloud_cover_low: 3 },
  overcast: { temperature_2m: 18, apparent_temperature: 17, dew_point_2m: 11, relative_humidity_2m: 64, cloud_cover_low: 15 },
  rain: { temperature_2m: 27, apparent_temperature: 31, dew_point_2m: 22, cloud_cover_low: 60 },
  heavy: { temperature_2m: 27, apparent_temperature: 32, dew_point_2m: 22, cloud_cover_low: 70 },
  fog: { temperature_2m: 17, apparent_temperature: 17, dew_point_2m: 16.8, cloud_cover_low: 100 },
  'low-cloud': { temperature_2m: 18, apparent_temperature: 18, dew_point_2m: 15.4, cloud_cover_low: 85 },
  'peak-cap': { temperature_2m: 20, apparent_temperature: 20, dew_point_2m: 16.9, cloud_cover_low: 45 },
  snow: { cloud_cover_low: 40, dew_point_2m: -6 },
}

CURRENT.heavy = { ...CURRENT.rain, rain: 4, precipitation: 4, weather_code: 65, visibility: 3200 }
CURRENT.snow = { ...CURRENT.overcast, weather_code: 73, snowfall: 0.6, temperature_2m: -1, apparent_temperature: -5, visibility: 5500 }
CURRENT.fog = { ...CURRENT.overcast, weather_code: 45, relative_humidity_2m: 99, visibility: 650 }
CURRENT['low-cloud'] = { ...CURRENT.overcast, cloud_cover: 90, relative_humidity_2m: 85, visibility: 12000 }
CURRENT['peak-cap'] = { ...CURRENT.clear, weather_code: 2, cloud_cover: 48, relative_humidity_2m: 82, visibility: 18000 }

// The fixtures all fall in November, after the end of daylight saving.
function forecast(at, wx, offset, zone) {
  const t = new Date(Date.parse(at) + offset * 3600e3)
  const local = (d) => d.toISOString().slice(0, 16)
  const hours = Array.from({ length: 24 }, (_, i) => local(new Date(t.getTime() + i * 3600e3)))
  const days = Array.from({ length: 7 }, (_, i) => new Date(t.getTime() + i * 86400e3).toISOString().slice(0, 10))
  const c = { ...CURRENT[wx], ...(zone === 'HKT' ? HARBOUR[wx] : {}) }
  const curve = (base) => hours.map((_, i) => base + Math.round(3 * (Math.cos(i * Math.PI / 12) - 1)))
  const one = {
    elevation: 10,
    timezone_abbreviation: zone,
    current: { time: local(t), interval: 900, ...c },
    minutely_15: {
      time: Array.from({ length: 8 }, (_, i) => local(new Date(t.getTime() + i * 900e3))),
      precipitation: [1, 1, 0.9, 0.75, 0.55, 0.3, 0.1, 0].map((v) => v * c.rain),
    },
    hourly: { time: hours, temperature_2m: curve(c.temperature_2m), apparent_temperature: curve(c.apparent_temperature), precipitation_probability: hours.map(() => (c.rain ? 90 : 0)), precipitation: hours.map(() => c.rain * 4), cloud_cover: hours.map(() => c.cloud_cover), relative_humidity_2m: hours.map(() => c.relative_humidity_2m), wind_speed_10m: hours.map(() => c.wind_speed_10m) },
    daily: { time: days, weather_code: days.map(() => c.weather_code), temperature_2m_max: days.map(() => 11), temperature_2m_min: days.map(() => 3), sunrise: days.map((d) => `${d}T06:50`), sunset: days.map((d) => `${d}T16:31`), daylight_duration: days.map(() => 34500), precipitation_sum: days.map(() => (c.rain ? 9 : 0)), precipitation_probability_max: days.map(() => (c.rain ? 90 : 0)), uv_index_max: days.map(() => 2), wind_speed_10m_max: days.map(() => 25) },
  }
  if (zone === 'HKT' || zone === 'AST' || zone === 'JST' || zone === 'AEST' || zone === 'AEDT') {
    const clock = local(t).slice(11)
    const solar = days.map((d) => getTimes(new Date(d + 'T03:00Z'), ...(zone === 'HKT' ? [22.288, 114.1655] : zone === 'AST' ? [21.42249,39.8262] : zone === 'JST' ? [35.71, 139.803] : [-33.8568, 151.2153])))
    const zoned = (d) => local(new Date(+d + offset * 3600e3))
    one.daily.sunrise = solar.map((s) => zoned(s.sunrise))
    one.daily.sunset = solar.map((s) => zoned(s.sunset))
    one.daily.daylight_duration = solar.map((s) => Math.round((s.sunset - s.sunrise) / 1000))
    one.current.is_day = Number(clock >= one.daily.sunrise[0].slice(11) && clock < one.daily.sunset[0].slice(11))
  }
  return one
}

// Fixes "now" at this moment: Date.now() and new Date() return it, everything else about Date and every
// timer is left alone (Playwright's own clock would replace requestAnimationFrame, which the benchmark
// times).
export async function fixClock(page, at) {
  await page.addInitScript((ms) => {
    const Real = Date
    class Fixed extends Real {
      constructor(...a) {
        super(...(a.length ? a : [ms]))
      }
      static now() {
        return ms
      }
    }
    window.Date = Fixed
  }, new Date(at).getTime())
}

// Answers Open-Meteo's two requests with the fixture for this moment and weather.
export async function fixtureRoutes(page, at, wx) {
  const sydney = new Intl.DateTimeFormat('en-AU', {timeZone: 'Australia/Sydney', timeZoneName: 'shortOffset'}).formatToParts(new Date(at))
  const offset = Number(sydney.find(p => p.type === 'timeZoneName').value.slice(3))
  const headers = { 'access-control-allow-origin': '*' }
  await page.route(/air-quality-api\.open-meteo\.com/, (r) => r.fulfill({ json: [{}, {}, {}, { current: { us_aqi: 32, pm2_5: 6 } }, { current: { us_aqi: 28, pm2_5: 5 } }, { current: {us_aqi: 44, pm2_5: 7} }, { current: { us_aqi: 57, pm2_5: 14 } }], headers }))
  await page.route(/[^-]api\.open-meteo\.com/, (r) => r.fulfill({ json: [forecast(at, wx, -5, 'EST'), forecast(at, wx, 0, 'GMT'), forecast(at, wx, 1, 'CET'), forecast(at, wx, 9, 'JST'), forecast(at, wx, offset, offset === 11 ? 'AEDT' : 'AEST'), forecast(at,wx,3,'AST'), forecast(at, wx, 8, 'HKT')], headers }))
}

async function main() {
  fs.mkdirSync(OUT, { recursive: true })
  const browser = await chromium.launch({ channel: process.env.CHROME_CHANNEL || undefined, headless: !HEADED, args: ['--ignore-gpu-blocklist', '--enable-gpu-rasterization'] })
  for (const shot of SHOTS_BY_CITY[CITY]) {
    if (ONLY ? !ONLY.split(',').includes(shot.name) : ['sunrise', 'june', 'twilight', 'late-night', 'winter-sunset', 'equinox', 'snow', 'fog', 'iki', 'miyabi', 'zenith', 'overhead', 'summer-noon', 'summer-morning'].includes(shot.name) || (CITY === 'new-york' && shot.name === 'overcast')) continue
    const ctx = await browser.newContext({ viewport: { width: W, height: H }, deviceScaleFactor: 1, reducedMotion: 'reduce' })
    const page = await ctx.newPage()
    const errors = []
    page.on('console', (m) => m.type() === 'error' && errors.push(m.text()))
    page.on('pageerror', (e) => errors.push(e.message))
    await fixClock(page, shot.at)
    await fixtureRoutes(page, shot.at, shot.wx)
    const q = new URLSearchParams(EXTRA)
    if (!q.has('lite')) q.set('lite', '0')
    const url = `${URL_}?${q}#${CITY}`
    await page.goto(url)
    await page.waitForSelector('.loader.is-done', { state: 'attached', timeout: 180000 })
    // Let the look settle (weather eases in) and the shadow map draw.
    await page.waitForTimeout(Number(arg('settle', 9000)))
    if (process.argv.includes('--panel')) {
      await page.locator('.wx-more').click()
      await page.waitForTimeout(900)
    }
    if (await page.locator('.no-model').count()) errors.push('Missing city view')
    if (errors.length) process.exitCode = 1
    const file = path.join(OUT, `${shot.name}${TAG ? `-${TAG}` : ''}.${JPEG ? 'jpg' : 'png'}`)
    await page.screenshot(JPEG ? { path: file, type: 'jpeg', quality: 88 } : { path: file })
    console.log(file, errors.length ? `console errors: ${errors.join(' | ')}` : 'no console errors')
    await ctx.close()
  }
  await browser.close()
}

if (process.argv[1] && import.meta.url.endsWith(path.basename(process.argv[1]))) {
  main().catch((e) => {
    console.error(e)
    process.exit(1)
  })
}
