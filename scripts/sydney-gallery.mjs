// Local review only. Regenerate from scripts/sydney-review.sh or existing captures.
import fs from 'node:fs'
import { createHash } from 'node:crypto'
import { execFileSync } from 'node:child_process'
import { setTimeout as pause } from 'node:timers/promises'

const out = 'review/sydney'
fs.mkdirSync(out + '/ref', { recursive: true })
const exists = (path) => fs.existsSync(out + '/' + path)
const figure = (path, title, caption = '') =>
  exists(path)
    ? `<figure><a href="${path}"><img loading="lazy" src="${path}" alt="${title}"></a><figcaption>${caption || title}</figcaption></figure>`
    : ''
const photos = []
const refs = fs.readFileSync('docs/sydney/reference.md', 'utf8')
for (const row of refs.matchAll(/^\| ([\d-]+) \| \[(.+?)\]\((.+?)\) \| (.+?) \| \[(.+?)\]\((.+?)\) \| (.+?) \|$/gm)) {
  const [, id, title, source, author, license, terms, use] = row
  const path = 'ref/' + id + '.jpg'
  if (!exists(path) && process.argv.includes('--download')) {
    const file = source.split('File:')[1]
    const hash = createHash('md5').update(decodeURIComponent(file)).digest('hex')
    const url = `https://upload.wikimedia.org/wikipedia/commons/thumb/${hash[0]}/${hash.slice(0, 2)}/${file}/960px-${file}`
    await pause(9000)
    fs.writeFileSync(out + '/' + path, execFileSync('curl', ['-fsSL', '--retry', '2', url], { maxBuffer: 8 * 1024 * 1024 }))
  }
  const caption = `<a href="${source}">${title}</a><br>${author} · <a href="${terms}">${license}</a><br>${use}`
  photos.push(figure(path, title, caption) || '<p>' + caption + '</p>')
}
const conditions = {
  noon: 'Midday',
  sunrise: 'Sunrise',
  golden: 'Golden hour',
  twilight: 'Blue hour',
  night: 'Night',
  overcast: 'Overcast',
  rain: 'Rain',
  'night-rain': 'Night rain',
  fog: 'Fog',
  snow: 'Snow (imagined)',
  winter: 'Winter noon',
  'noon-studio': 'Plaster by day',
  'night-studio': 'Plaster after dark',
}
const pairs = Object.entries(conditions)
  .map(
    ([key, name]) =>
      `<article><h2>${name}</h2><div class="pair">${figure('final/' + key + '.jpg', name + ' · 1440 × 900')}${figure('final/' + key + '-phone.jpg', name + ' · 390 × 844')}</div></article>`,
  )
  .join('')
const all = (dir) => (exists(dir) ? fs.readdirSync(out + '/' + dir).filter((f) => f.endsWith('.jpg')).sort() : [])
const studies = {
  A: 'South-east, over the gardens’ point', B: 'East, close', C: 'From the north shore', D: 'East, higher', E: 'Far east, over the open harbour', F: 'East, low over Farm Cove', G: 'Around the chosen view', P: 'Portrait, first round', Q: 'Portrait, second round',
}
const first = ['noon', 'twilight', 'night', 'rain']
  .filter((key) => exists('first/' + key + '.jpg'))
  .map((key) => `<article><h2>${conditions[key]}</h2><div class="split">${figure('first/' + key + '.jpg', 'First working version')}${figure('final/' + key + '.jpg', 'Now')}</div></article>`)
  .join('')
const compare = ['new-york', 'london', 'paris', 'tokyo']
  .flatMap((city) =>
    ['noon', 'night'].map(
      (key) =>
        `<article><h2>${city.replace('-', ' ')} · ${key}</h2><div class="split">${['before', 'after'].map((v) => figure(v + '/' + city + '/' + key + '.jpg', v === 'before' ? '8ec9feb' : 'Five cities')).join('')}</div></article>`,
    ),
  )
  .join('')
fs.writeFileSync(
  out + '/index.html',
  `<!doctype html>
<html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Sydney from Farm Cove · schwe</title>
<style>
*{box-sizing:border-box}html{background:#10151b;color:#eee;font:16px/1.45 system-ui;scroll-padding-top:5rem}body{max-width:1560px;margin:auto;padding:0 4vw 100px}
nav{position:sticky;top:0;background:#10151bf2;padding:18px 0;display:flex;gap:1.4em;flex-wrap:wrap;border-bottom:1px solid #35404c;font-size:14px}
a{color:#efc082;text-underline-offset:.25em}h1{font:normal clamp(42px,7vw,96px)/1.06 Georgia;margin:.7em 0 .25em}
h2{font-size:1.35rem;font-weight:500;margin:2.6em 0 .75em;text-transform:capitalize}
p,figcaption{color:#a8b7c6;max-width:71ch}figure{margin:0;min-width:0}
img{width:100%;display:block;object-fit:contain;background:#090d12}figcaption{font-size:14px;margin:.6em 0}
.pair,.split,.grid{display:grid;gap:1.25rem;align-items:start}.pair{grid-template-columns:3.46fr 1fr}.split{grid-template-columns:1fr 1fr}.grid{grid-template-columns:repeat(3,1fr)}.grid img{aspect-ratio:1.6}.grid.tall{grid-template-columns:repeat(6,1fr)}.grid.tall img{aspect-ratio:auto}
@media(max-width:760px){.grid,.split{grid-template-columns:1fr}.pair{gap:8px}nav{gap:12px;font-size:13px}}
</style>
<nav><a href="#final">Sydney</a><a href="#season">Summer and winter</a><a href="#close">Close</a><a href="#first">Before and after</a><a href="#photos">Photographs</a><a href="#study">Viewpoints</a><a href="#compare">Other cities</a></nav>
<header id="final"><h1>Sydney from Farm Cove</h1><p>16 December 2026 · Chrome WebGL · Select a view for the original capture. Weather and clocks are fixtures, so the temperatures are not readings. Desktop uses full quality and portrait uses lite. Snow is here because the renderer must answer any weather code, not because Sydney sees it.</p></header>
${pairs}
<h2 id="season">Summer and winter noon</h2><p>The sun stands in the north: 75° high at noon in December, 33° in June.</p>
<div class="split">${figure('final/noon.jpg', '16 December, 12:00 AEDT')}${figure('final/winter.jpg', '21 June, 12:00 AEST')}</div>
<h2 id="close">Close studies</h2><p>Nearer than the site ever goes, to check the construction.</p>
<div class="grid">${all('close').map((f) => figure('close/' + f, f.replace('.jpg', '').replaceAll('-', ' '))).join('')}</div>
<div id="first">${first}</div>
<h2 id="photos">Photographic references</h2><p>Wikimedia Commons · Open a title for the source and an image for its unmodified thumbnail.</p><div class="grid">${photos.join('')}</div>
<h2 id="study">Viewpoints compared</h2>
${Object.entries(studies).map(([key, name]) => { const files = all('studies').filter((f) => f.startsWith('noon-' + key)); return files.length ? `<h2>${key} · ${name}</h2><div class="grid${'PQ'.includes(key) ? ' tall' : ''}">${files.map((f) => figure('studies/' + f, f.slice(5, -4))).join('')}</div>` : '' }).join('')}
<h2>Studio</h2><div class="grid">${all('studio-studies').map((f) => figure('studio-studies/' + f, f.slice(0, -4))).join('')}</div>
<h2 id="compare">The other four cities</h2><p>Same camera, clock and weather on the build before Sydney and on this one.</p>
${compare}
<footer><p>Map data © OpenStreetMap contributors and Overture Maps Foundation, ODbL. Relief adapted from © State of New South Wales (Spatial Services), CC BY. Weather interface by schwe with Open-Meteo attribution. <a href="../../docs/sydney/reference.md">Source register</a></p></footer></html>`,
)
