// Local review only. Regenerate from scripts/tokyo-review.sh or existing captures.
import fs from 'node:fs'
import { createHash } from 'node:crypto'
import { execFileSync } from 'node:child_process'
import { setTimeout as pause } from 'node:timers/promises'

const out = 'review/tokyo'
fs.mkdirSync(out + '/ref', { recursive: true })
const exists = (path) => fs.existsSync(out + '/' + path)
const figure = (path, title, caption = '') =>
  exists(path)
    ? `<figure><a href="${path}"><img loading="lazy" src="${path}" alt="${title}"></a><figcaption>${caption || title}</figcaption></figure>`
    : ''
const photos = []
const refs = fs.readFileSync('docs/tokyo/reference.md', 'utf8')
for (const row of refs.matchAll(/^\| (\d+) \| \[(.+?)\]\((.+?)\) \| (.+?) \| \[(.+?)\]\((.+?)\) \| (.+?) \|$/gm)) {
  const [, id, title, source, author, license, terms, date] = row
  const path = 'ref/' + id + '.jpg'
  if (!exists(path) && process.argv.includes('--download')) {
    const file = source.split('File:')[1]
    const hash = createHash('md5').update(decodeURIComponent(file)).digest('hex')
    const url = `https://upload.wikimedia.org/wikipedia/commons/thumb/${hash[0]}/${hash.slice(0, 2)}/${file}/960px-${file}`
    await pause(9000)
    const bytes = execFileSync('curl', ['-fsSL', '--retry', '2', url], { maxBuffer: 8 * 1024 * 1024 })
    fs.writeFileSync(out + '/' + path, bytes)
  }
  const caption = `<a href="${source}">${title}</a><br>${author} · <a href="${terms}">${license}</a> · ${date}`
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
  snow: 'Snow',
  'noon-studio': 'Plaster by day',
  'night-studio': 'Plaster after dark',
}
const pairs = Object.entries(conditions)
  .map(
    ([key, name]) =>
      `<article><h2>${name}</h2><div class="pair">${figure('final/' + key + '.jpg', name + ' · 1440 × 900')}${figure('final/' + key + '-phone.jpg', name + ' · 390 × 844')}</div></article>`,
  )
  .join('')
// Keep a small selection of work-in-progress renders in the research notes.
fs.cpSync('docs/tokyo/shots/studies', out + '/studies', { recursive: true, force: false })
const studies = exists('studies') ? fs.readdirSync(out + '/studies').filter((f) => f.endsWith('.jpg')) : []
const early = { 'shinjuku.jpg': 'Shinjuku · west', 'tower.jpg': 'Tokyo Tower · Minato', 'tokyo.jpg': 'Skytree · Sumida' }
const compare = ['new-york', 'london', 'paris']
  .flatMap((city) =>
    ['noon', 'night'].map(
      (key) =>
        `<article><h2>${city.replace('-', ' ')} · ${key}</h2><div class="split">${['before', 'after'].map((v) => figure(v + '/' + city + '/' + key + '.jpg', v === 'before' ? 'ca5b97c' : 'Four cities')).join('')}</div></article>`,
    ),
  )
  .join('')
fs.writeFileSync(
  out + '/index.html',
  `<!doctype html>
<html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Tokyo from the Sumida · schwe</title>
<style>
*{box-sizing:border-box}html{background:#10151b;color:#eee;font:16px/1.45 system-ui;scroll-padding-top:5rem}body{max-width:1560px;margin:auto;padding:0 4vw 100px}
nav{position:sticky;top:0;background:#10151bf2;padding:18px 0;display:flex;gap:1.4em;flex-wrap:wrap;border-bottom:1px solid #35404c;font-size:14px}
a{color:#efc082;text-underline-offset:.25em}h1{font:normal clamp(42px,7vw,96px)/1.06 Georgia;margin:.7em 0 .25em}
h2{font-size:1.35rem;font-weight:500;margin:2.6em 0 .75em;text-transform:capitalize}
p,figcaption{color:#a8b7c6;max-width:71ch}figure{margin:0;min-width:0}
img{width:100%;display:block;object-fit:contain;background:#090d12}figcaption{font-size:14px;margin:.6em 0}
.pair,.split,.grid{display:grid;gap:1.25rem;align-items:start}.pair{grid-template-columns:3.46fr 1fr}.split{grid-template-columns:1fr 1fr}.grid{grid-template-columns:repeat(3,1fr)}.grid img{aspect-ratio:1.6}
@media(max-width:760px){.grid,.split{grid-template-columns:1fr}.pair{gap:8px}nav{gap:12px;font-size:13px}}
</style>
<nav><a href="#final">Tokyo</a><a href="#photos">Photographs</a><a href="#study">Studies</a><a href="#compare">Regression</a></nav>
<header id="final"><h1>Tokyo from the Sumida</h1><p>22 November 2026 · JST · Chrome WebGL · Select a view for the original capture. Weather and clocks are fixed for comparison. Desktop uses full quality and portrait uses lite.</p></header>
${pairs}
<h2>Three evenings</h2><p>Illustrative rotation at 20:00 JST</p>
<div class="grid">${figure('final/night.jpg', '22 November · Nobori')}${figure('final/iki.jpg', '23 November · Iki')}${figure('final/miyabi.jpg', '24 November · Miyabi')}</div>
<h2 id="photos">Photographic references</h2><p>Wikimedia Commons · Open a title for the source and an image for its unmodified thumbnail.</p><div class="grid">${photos.join('')}</div>
<h2 id="study">Camera and construction studies</h2><p>Three mapped plaster studies, then the camera positions compared for the final view, the lamps in three stages, details, and captures of the first version.</p>
<div class="grid">${[...Object.keys(early), ...studies.filter((f) => !early[f]).sort()].map((f) => figure('studies/' + f, early[f] || f.replace('.jpg', '').replaceAll('-', ' '))).join('')}</div>
<h2 id="compare">Regression comparisons</h2><p>Same camera, clock and weather on the previous and current production builds. Temporal sampling can vary.</p>
${compare}
<footer><p>Map data © OpenStreetMap contributors and Overture Maps Foundation · ODbL. Weather interface by schwe with Open-Meteo attribution. <a href="../../docs/tokyo/reference.md">Source register</a></p></footer></html>`,
)
