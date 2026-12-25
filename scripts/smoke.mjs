// Browser integration tests. Use the development server for Three's GPU resource counters.
import assert from 'node:assert/strict'
import { createRequire } from 'node:module'
import { PerspectiveCamera, Vector3, MathUtils } from 'three'
import { framing } from '../src/city/real/camera.js'
import { SAILS, sailSurface } from '../src/city/real/opera.js'
import { bridgePoint, chords } from '../src/city/real/harbourBridge.js'
import { SKYTREE } from '../src/city/real/skytree.js'
import { fixClock, fixtureRoutes } from './shots.mjs'

const { chromium } = createRequire(import.meta.url)('playwright')
const url = process.argv[2] || 'http://localhost:5173/'
const browser = await chromium.launch({ channel: process.env.CHROME_CHANNEL || undefined, args: ['--ignore-gpu-blocklist'] })
const errors = []
const at = '2026-11-22T17:00:00Z'
async function open(query, { motion = 'reduce', failure = false, touch = false, city = 'new-york' } = {}) {
  const page = await browser.newPage({
    reducedMotion: motion,
    viewport: touch ? { width: 390, height: 844 } : { width: 1280, height: 800 },
    hasTouch: touch,
    isMobile: touch,
    deviceScaleFactor: touch ? 3 : 1,
  })
  page.on('pageerror', (e) => {
    if (failure && e.message.includes('Could not load /models/' + city + '.glb')) return
    errors.push(e.message)
  })
  page.on('console', (m) => {
    if (m.type() === 'error' && !failure) errors.push(m.text())
  })
  await fixClock(page, at)
  await fixtureRoutes(page, at, 'rain')
  if (failure) await page.route('**/models/*.glb', (route) => route.abort())
  await page.goto(url + '?' + query + '#' + city)
  await page.waitForSelector('.loader.is-done', { state: 'attached' })
  if (!failure) await page.waitForSelector('canvas')
  return page
}
async function select(page, name) {
  await page.getByRole('button', { name, exact: true }).click()
  await page.waitForFunction((name) => document.querySelector('h1')?.textContent === name && !document.querySelector('.is-veiled'), name)
}
async function swipe(page, x, y, dx, dy) {
  const cdp = await page.context().newCDPSession(page)
  try {
    for (let i = 0; i <= 10; i++) {
      await cdp.send('Input.dispatchTouchEvent', {
        type: i ? 'touchMove' : 'touchStart',
        touchPoints: [{ x: x + dx * i / 10, y: y + dy * i / 10 }],
      })
      await page.waitForTimeout(22)
    }
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] })
  } finally {
    await cdp.detach()
  }
}

async function checkTokyoCredit(page, width, height) {
  const credit = page.locator('.credit a[href="https://www.mlit.go.jp/plateau/"]')
  assert.equal(await credit.innerText(), 'PLATEAU')
  const rects = await page.evaluate(() => {
    const range = document.createRange()
    range.selectNodeContents(document.querySelector('.credit'))
    return [...range.getClientRects(), document.querySelector('.cities').getBoundingClientRect()].map(r => r.toJSON())
  })
  const { at, fov, bearing, elevation, distance } = framing('tokyo', width / height)
  const camera = new PerspectiveCamera(fov, width / height, 35, 120000)
  const focus = new Vector3(at[0], at[1], -at[2])
  for (const yaw of [-1.65, 0, 1.65]) for (const pitch of [-0.18, 0.18]) {
    camera.position.setFromSphericalCoords(distance, MathUtils.degToRad(90 - elevation - pitch), -MathUtils.degToRad(bearing + yaw)).add(focus)
    camera.lookAt(focus)
    camera.updateMatrixWorld()
    const tip = new Vector3(SKYTREE[0], 634, SKYTREE[1]).project(camera)
    const x = width * (1 + tip.x) / 2
    const y = height * (1 - tip.y) / 2
    assert.ok(!rects.some(r => r.left < x + 3 && r.right > x - 3 && r.top < y + 3 && r.bottom > y - 3), `Skytree obscured at ${width} × ${height}`)
  }
}

// Nothing of the interface may cover the shells, the arch or the pylons, at either end of the drift.
async function checkHarbourClear(page, width, height) {
  assert.equal(await page.locator('.credit a[href*="spatial.nsw.gov.au"], .credit a[href*="nsw.gov.au"]').count(), 1, 'NSW credit')
  const rects = await page.evaluate(() => ['.wordmark', '.credit', '.cities', '.wx-corner', '.wx-more'].map((s) => document.querySelector(s).getBoundingClientRect().toJSON()))
  const points = [
    ...SAILS.flatMap((row) => { const { at, world } = sailSurface(row); return [world(at(0, 1), 1), world(at(1, 1), 1), world(at(0, 0), 1), world(at(0, 0), -1)] }),
    ...[-296, 296].flatMap((s) => [-28, 28].flatMap((x) => [bridgePoint(s, x, 0), bridgePoint(s, x, 89)])),
    ...[-200, -100, 0, 100, 200].map((s) => bridgePoint(s, 0, chords(s)[1])),
  ]
  const { at, fov, bearing, elevation, distance } = framing('sydney', width / height)
  const camera = new PerspectiveCamera(fov, width / height, 35, 120000)
  const focus = new Vector3(at[0], at[1], -at[2])
  for (const yaw of [-1.65, 0, 1.65]) for (const pitch of [-0.18, 0.18]) {
    camera.position.setFromSphericalCoords(distance, MathUtils.degToRad(90 - elevation - pitch), -MathUtils.degToRad(bearing + yaw)).add(focus)
    camera.lookAt(focus)
    camera.updateMatrixWorld()
    for (const point of points) {
      const p = new Vector3(...point).project(camera)
      const x = width * (1 + p.x) / 2, y = height * (1 - p.y) / 2
      assert.ok(x > 0 && x < width && !rects.some((r) => r.left < x + 4 && r.right > x - 4 && r.top < y + 4 && r.bottom > y - 4), `landmark obscured at ${width} × ${height}: ${point.map(Math.round)} at ${Math.round(x)},${Math.round(y)}`)
    }
  }
}

// Hong Kong's credit, and nothing of the interface over the IFC's crown, the Bank of China or the Peak.
async function checkIslandClear(page, width, height) {
  assert.equal(await page.locator('.credit a[href="/hong-kong-data.txt"]').count(), 1, 'Lands Department credit')
  const rects = await page.evaluate(() => ['.wordmark', '.credit', '.cities', '.wx-corner', '.wx-more'].map((s) => document.querySelector(s).getBoundingClientRect().toJSON()))
  const { at, fov, bearing, elevation, distance } = framing('hong-kong', width / height)
  const camera = new PerspectiveCamera(fov, width / height, 35, 120000)
  const focus = new Vector3(at[0], at[1], -at[2])
  for (const yaw of [-1.65, 0, 1.65]) for (const pitch of [-0.18, 0.18]) {
    camera.position.setFromSphericalCoords(distance, MathUtils.degToRad(90 - elevation - pitch), -MathUtils.degToRad(bearing + yaw)).add(focus)
    camera.lookAt(focus)
    camera.updateMatrixWorld()
    for (const [label, point] of [['IFC', [-642, 408, 297]], ['IFC foot', [-642, 60, 297]], ['Bank of China', [-413, 367, 990]], ['HSBC', [-621, 181, 876]]]) {
      const p = new Vector3(...point).project(camera)
      const x = width * (1 + p.x) / 2, y = height * (1 - p.y) / 2
      assert.ok(x > 0 && x < width && !rects.some((r) => r.left < x + 4 && r.right > x - 4 && r.top < y + 4 && r.bottom > y - 4), `${label} obscured at ${width} × ${height}: ${Math.round(x)},${Math.round(y)}`)
    }
  }
}

// Every city can be reached from the row, and the chosen one stands in it whole.
async function checkRow(page, width) {
  const faults = await page.evaluate(() => {
    const nav = document.querySelector('.cities'), box = nav.getBoundingClientRect()
    const items = [...nav.querySelectorAll('.cities__item')]
    const chosen = nav.querySelector('[aria-current="true"]').getBoundingClientRect()
    const out = []
    if (chosen.left < box.left - 1 || chosen.right > box.right + 1) out.push('chosen city cut')
    for (const el of items) { const r = el.getBoundingClientRect(); if (r.height < 44 || r.width < 43.9) out.push(`${el.textContent} ${r.width}x${r.height}`) }
    items.slice(1).forEach((el, i) => { if (el.getBoundingClientRect().left < items[i].getBoundingClientRect().right - 0.5) out.push(`${el.textContent} overlaps`) })
    if (nav.scrollWidth > nav.clientWidth + 1 && getComputedStyle(nav).overflowX !== 'auto') out.push('row spills')
    return out
  })
  assert.deepEqual(faults, [], 'city row at ' + width)
}

async function layout(page, width, height, name = 'New York') {
  await page.setViewportSize({ width, height })
  await page.waitForTimeout(350)
  const faults = await page.evaluate(() => {
    const selectors = ['.wordmark', '.cities', '.wx-corner', '.wx-more', '.credit']
    const rects = selectors.map((s) => document.querySelector(s).getBoundingClientRect())
    const errors = []
    rects.forEach((r, i) => {
      if (r.left < 0 || r.top < 0 || r.right > innerWidth + 1 || r.bottom > innerHeight + 1) errors.push(selectors[i])
      for (let j = 0; j < i; j++) {
        const a = rects[j]
        if (a.right > r.left && a.left < r.right && a.bottom > r.top && a.top < r.bottom) errors.push([selectors[j], selectors[i]])
      }
    })
    return errors
  })
  assert.deepEqual(faults, [], 'overlap or overflow at ' + width + ' ' + JSON.stringify(faults))
  await checkRow(page, width)
  if (name==='Mecca') {
    const rects=await page.evaluate(()=>['.wordmark','.credit','.cities','.wx-corner','.wx-more'].map(s=>document.querySelector(s).getBoundingClientRect().toJSON()))
    const {at,bearing,elevation,distance,fov}=framing('mecca',width/height)
    for(const yaw of [-1.65,1.65]) {
      const camera=new PerspectiveCamera(fov,width/height,35,120000)
      const focus=new Vector3(at[0],at[1],-at[2])
      camera.position.setFromSphericalCoords(distance,MathUtils.degToRad(90-elevation),-MathUtils.degToRad(bearing+yaw)).add(focus)
      camera.lookAt(focus)
      camera.updateMatrixWorld()
      for(const [label,point] of [['Kaaba',[-1.8,0,-2.9]],['spire',[-68,601,482]],['clock',[-68,469,460]]]){
        const p=new Vector3(...point).project(camera)
        const x=width*(1+p.x)/2,y=height*(1-p.y)/2
        assert.ok(!rects.some(r=>r.left<x+4&&r.right>x-4&&r.top<y+4&&r.bottom>y-4),label+' at '+width+' '+x+','+y)
      }
    }
  }
  if (name === 'Tokyo') await checkTokyoCredit(page, width, height)
  if (name === 'Sydney') await checkHarbourClear(page, width, height)
  if (name === 'Hong Kong') await checkIslandClear(page, width, height)
  await page.locator('.wx-more').click()
  await page.waitForSelector('.wx-close:focus')
  assert.ok(await page.locator('.wx-panel').evaluate((p) => p.scrollTop === 0 && p.scrollWidth <= p.clientWidth + 1), 'panel at ' + width)
  const overlap = await page.locator('.wx-panel').evaluate((panel) => {
    const cards = Array.from(panel.children).filter((c) => c.tagName !== 'BUTTON')
    const rects = cards.map((c) => c.getBoundingClientRect())
    return rects.some((r, i) => rects.slice(i + 1).some((a) =>
      a.right > r.left && a.left < r.right && a.bottom > r.top && a.top < r.bottom))
  })
  assert.ok(!overlap, 'forecast cards overlap at ' + width)
  await page.keyboard.press('Shift+Tab')
  await page.waitForSelector('.wx-hours:focus')
  await page.keyboard.press('ArrowRight')
  assert.equal(await page.locator('.wx-hours').getAttribute('aria-valuenow'), '1')
  if (width < 860) {
    await page.locator('.wx-panel').evaluate((p) => { p.scrollTop = p.scrollHeight })
    assert.ok(await page.locator('.wx-panel').evaluate((p) =>
      p.querySelector('.wx-stats').getBoundingClientRect().bottom <= p.getBoundingClientRect().bottom + 1))
  }
  await page.keyboard.press('Escape')
  await page.waitForSelector('.wx-more:focus')
  assert.equal(await page.locator('h1').textContent(), name)
}
try {
  const page = await open('lite=0')
  assert.equal(await page.evaluate(() => performance.getEntriesByType('resource').filter((r) => r.name.includes('/models/')).length), 6)
  for (const size of [[1280, 800], [1024, 680], [768, 1024], [390, 844], [320, 568], [844, 390]]) await layout(page, ...size)
  await page.setViewportSize({ width: 1280, height: 800 })
  const memory = []
  const order = ['London','Paris','Tokyo','Sydney','Mecca','Hong Kong']
  const hongKongMemory = []
  const meccaMemory = []
  const sydneyMemory = []
  for (let i = 0; i < 3; i++) {
    for (const name of [...(i%2 ? [...order].reverse() : order), 'New York']) {
      await select(page, name)
      if (name === 'Hong Kong') {
        await page.waitForTimeout(550)
        hongKongMemory.push(await page.evaluate(() => ({ ...window.__real?.gl.info.memory })))
      }
      if (name === 'Mecca') {
        await page.waitForTimeout(550)
        meccaMemory.push(await page.evaluate(() => ({ ...window.__real?.gl.info.memory })))
      }
      if (name === 'Sydney') {
        await page.waitForTimeout(550)
        sydneyMemory.push(await page.evaluate(() => ({ ...window.__real?.gl.info.memory, heapBytes: performance.memory?.usedJSHeapSize })))
      }
    }
    await page.waitForTimeout(550)
    memory.push(await page.evaluate(() => ({ ...window.__real?.gl.info.memory, heapBytes: performance.memory?.usedJSHeapSize })))
  }
  console.log('After 7, 14 and 21 switches', memory, 'Sydney', sydneyMemory, 'Mecca', meccaMemory, 'Hong Kong', hongKongMemory)
  for (const key of ['textures','geometries']) if (hongKongMemory[0][key]) assert.ok(hongKongMemory[2][key] <= hongKongMemory[0][key]+1,key)
  for (const key of ['textures','geometries']) if (meccaMemory[0][key]) assert.ok(meccaMemory[2][key] <= meccaMemory[0][key]+1,key)
  for (const key of ['textures', 'geometries']) if (sydneyMemory[0][key]) assert.ok(sydneyMemory[2][key] <= sydneyMemory[0][key]+1,key)
  for (const key of ['textures', 'geometries']) if (memory[0][key]) assert.ok(memory[2][key] <= memory[0][key] + 1, key)
  await page.keyboard.press('ArrowLeft')
  await page.waitForFunction(() => location.hash === '#hong-kong' && !document.querySelector('.is-veiled'))
  assert.match(await page.locator('.city-type__meta').textContent(), /01:00/)
  for (const size of [[320,568],[360,740],[375,667],[390,844],[430,932],[480,620],[540,320],[568,320],[667,375],[844,390],[768,1024],[930,760],[931,750],[1024,768],[1180,820],[1280,720],[1440,900],[1920,1080]]) await layout(page,...size,'Hong Kong')
  await page.keyboard.press('ArrowLeft')
  await page.waitForFunction(() => location.hash === '#mecca' && !document.querySelector('.is-veiled'))
  assert.match(await page.locator('.city-type__meta').textContent(), /20:00/)
  assert.equal(await page.getByText('Copernicus DEM').count(),1)
  for (const size of [[320,568],[360,740],[375,667],[390,844],[430,932],[480,620],[540,320],[568,320],[667,375],[844,390],[768,1024],[930,760],[931,750],[1024,768],[1180,820],[1280,720],[1440,900],[1920,1080]]) await layout(page,...size,'Mecca')
  await page.keyboard.press('ArrowLeft')
  await page.waitForFunction(() => location.hash === '#sydney' && !document.querySelector('.is-veiled'))
  for (const size of [[320,568],[360,740],[375,667],[390,844],[430,932],[480,620],[540,320],[568,320],[667,375],[844,390],[768,1024],[930,760],[931,750],[1024,768],[1180,820],[1280,720],[1440,900],[1920,1080]]) await layout(page,...size,'Sydney')
  await page.keyboard.press('ArrowLeft')
  await page.waitForFunction(() => location.hash === '#tokyo' && !document.querySelector('.is-veiled'))
  for (const size of [[320, 568], [360, 740], [390, 844], [540, 320], [568, 320], [667, 375], [844, 390], [768, 1024], [930, 760], [931, 640], [1180, 820], [1440, 900]]) await layout(page, ...size, 'Tokyo')
  await page.keyboard.press('ArrowRight')
  await page.waitForFunction(() => location.hash === '#sydney' && !document.querySelector('.is-veiled'))
  await page.keyboard.press('ArrowRight')
  await page.waitForFunction(() => location.hash === '#mecca' && !document.querySelector('.is-veiled'))
  await page.keyboard.press('ArrowRight')
  await page.waitForFunction(() => location.hash === '#hong-kong' && !document.querySelector('.is-veiled'))
  await page.keyboard.press('ArrowRight')
  await page.waitForFunction(() => location.hash === '#new-york' && !document.querySelector('.is-veiled'))
  await page.close()
  const mobile = await open('lite=1', { motion: 'no-preference', touch: true })
  await mobile.keyboard.press('ArrowRight')
  await mobile.keyboard.press('ArrowRight')
  await mobile.waitForFunction(() => location.hash === '#paris' && document.querySelector('h1')?.textContent === 'Paris' && !document.querySelector('.is-veiled'))
  await swipe(mobile, 300, 380, -165, -10)
  await mobile.waitForFunction(() => location.hash === '#tokyo' && !document.querySelector('.is-veiled'))
  await swipe(mobile, 90, 380, 160, -10)
  await mobile.waitForFunction(() => location.hash === '#paris' && document.querySelector('h1')?.textContent === 'Paris' && !document.querySelector('.is-veiled'))
  await select(mobile, 'Sydney')
  await mobile.locator('.wx-more').tap()
  await mobile.waitForSelector('.wx-close:focus')
  await swipe(mobile, 170, 650, 0, -375)
  await mobile.waitForFunction(() => document.querySelector('.wx-panel')?.scrollTop > 100)
  await mobile.locator('.wx-close').tap()
  await mobile.evaluate(() => { location.hash = '#tokyo' })
  await mobile.waitForFunction(() => document.querySelector('h1')?.textContent === 'Tokyo' && !document.querySelector('.is-veiled'))
  await swipe(mobile, 300, 380, -165, -10)
  await mobile.waitForFunction(() => location.hash === '#sydney' && !document.querySelector('.is-veiled'))
  await swipe(mobile,300,380,-165,-10)
  await mobile.waitForFunction(() => location.hash === '#mecca' && !document.querySelector('.is-veiled'))
  await mobile.locator('.wx-more').tap()
  await mobile.waitForSelector('.wx-close:focus')
  await swipe(mobile,170,650,0,-375)
  await mobile.waitForFunction(() => document.querySelector('.wx-panel')?.scrollTop > 100)
  await mobile.locator('.wx-close').tap()
  await mobile.evaluate(() => { location.hash = '#london' })
  await mobile.waitForFunction(() => document.querySelector('h1')?.textContent === 'London')
  await mobile.goBack()
  await mobile.waitForFunction(() => document.querySelector('h1')?.textContent === 'Mecca')
  // An unread forecast must be disclosed even when the sky can still render.
  await mobile.route('https://api.open-meteo.com/**', (r) => r.fulfill({
    json: [], headers: { 'access-control-allow-origin': '*' },
  }))
  await mobile.reload()
  await mobile.waitForSelector('.wx-note')
  await mobile.getByText(/Weather unavailable/).waitFor()
  assert.equal(await mobile.locator('.wx-more').count(), 0)
  await mobile.close()
  const studio = await open('real=0')
  await select(studio, 'London')
  await select(studio, 'Paris')
  await select(studio, 'Tokyo')
  await select(studio, 'Sydney')
  await select(studio,'Mecca')
  await select(studio,'Hong Kong')
  await studio.waitForTimeout(850)
  await studio.close()
  const travel = await open('real=0&lite=1', { motion: 'no-preference', city: 'paris' })
  await select(travel, 'Tokyo')
  await travel.waitForTimeout(3800)
  assert.equal(await travel.evaluate(() => location.hash), '#tokyo')
  await select(travel, 'Sydney')
  await travel.waitForTimeout(3800)
  assert.equal(await travel.evaluate(() => location.hash), '#sydney')
  await select(travel,'Mecca')
  await travel.waitForTimeout(3800)
  assert.equal(await travel.evaluate(() => location.hash), '#mecca')
  await select(travel,'Hong Kong')
  await travel.waitForTimeout(3800)
  assert.equal(await travel.evaluate(() => location.hash), '#hong-kong')
  await select(travel,'New York')
  await travel.waitForTimeout(3800)
  await travel.close()
  for (const city of ['tokyo', 'sydney', 'mecca', 'hong-kong']) {
  const fallback = await open('lite=1', { failure: true, city })
  await fallback.waitForSelector('.no-model')
  await fallback.locator('.wx-more').click()
  await fallback.waitForSelector('.wx-close:focus')
  await fallback.keyboard.press('Escape')
  await fallback.waitForSelector('.wx-more:focus')
  await select(fallback, 'Paris')
  await fallback.locator('.wx-more').click()
  await fallback.waitForSelector('.wx-panel')
  await fallback.close()
  }
  assert.deepEqual(errors, [])
  console.log('Frame, layout, forecast, switching, plaster and model failure checks passed')
} finally {
  await browser.close()
}
