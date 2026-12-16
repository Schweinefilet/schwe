// Build an offline contact sheet. Read only the review captures and the existing
// source register. Nothing here is imported into the application or copied to dist.
import fs from 'node:fs'
import { createHash } from 'node:crypto'
import { execFileSync } from 'node:child_process'
import { setTimeout as delay } from 'node:timers/promises'

const out = 'review/atlas'
fs.mkdirSync(out + '/ref', {recursive:true})
const refs = {}
const studies = {}
for (const city of ['london','paris']) {
  refs[city] = []
  const lines = fs.readFileSync('docs/'+city+'/reference.md','utf8').split('\n')
  for (const row of lines.filter(line=>/^\| \d\d-/.test(line))) {
    const [name,condition,,date,credit,source] = row.split('|').slice(1).map(v=>v.trim())
    const file = city + name.slice(0,2) + '.jpg'
    refs[city].push({file,condition,date,credit,source})
  }
  studies[city] = fs.readdirSync(out+'/studies/'+city).filter(name=>/^noon-angle\d+\.jpg$/.test(name)).sort()
}
refs.paris.push({file:'paris13.jpg', condition:'Ironwork under a cloud deck', date:'2011-10-08 15:43', credit:'Ed Webster, CC BY 2.0', source:'https://commons.wikimedia.org/wiki/File:Eiffel_Tower_2,_Paris_8_October_2011.jpg'})
if (fs.existsSync('data/refs/paris/c008.jpg')) fs.copyFileSync('data/refs/paris/c008.jpg',out+'/ref/paris13.jpg')
for (const {file,source} of Object.values(refs).flat()) {
  const path = out+'/ref/'+file
  if (fs.existsSync(path)) continue
  if (!process.argv.includes('--download')) throw Error('Missing '+file+' • use --download to retrieve thumbnails from Commons')
  const base = source.split('File:')[1]
  const hash = createHash('md5').update(decodeURIComponent(base)).digest('hex')
  const url = 'https://upload.wikimedia.org/wikipedia/commons/thumb/'+hash[0]+'/'+hash.slice(0,2)+'/'+base+'/960px-'+base
  await delay(12000)
  const bytes=execFileSync('curl',['--fail','--location','--silent','--show-error',url],{maxBuffer: 6*1024*1024})
  fs.writeFileSync(path,bytes)
}
const template = fs.readFileSync('scripts/atlas.html','utf8')
fs.writeFileSync(out+'/index.html', template.replace('/* MANIFEST */ {}',()=>JSON.stringify({refs,studies}).replaceAll('<','\\u003c')))
