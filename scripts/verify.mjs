import { readdir, readFile, stat } from 'node:fs/promises'
import { join } from 'node:path'
import assert from 'node:assert/strict'
const read=f=>readFile(f,'utf8')
const base=new URL(process.env.SITE_URL || 'https://senmu98.github.io/').pathname.replace(/\/?$/,'/')
const pages=(await readdir('dist',{recursive:true})).filter(n=>n.endsWith('.html'))
const md=(await readdir('src/writing',{recursive:true})).filter(n=>n.endsWith('.md'))
const search=JSON.parse(await read('dist/search.json'))
const local=new Set(search.map(d=>d.path).filter(x=>x.startsWith('/')))
for(const file of md) {
  const slug=file.slice(0,-3).replaceAll('\\','/')
  assert(local.has(base+slug+'/'), 'Not indexed: '+slug)
  assert.equal(await read('dist/'+slug+'/index.html'),await read('dist/'+slug+'.html'),slug)
}
let links=0
const seen=new Set()
async function check(path,file) {
  assert(path.startsWith(base),'base mismatch: '+path+' from '+file)
  const url=decodeURIComponent(path.slice(base.length).split(/[?#]/)[0])
  const dest=join('dist',url,url===''||url.endsWith('/')?'index.html':'')
  if(!seen.has(dest))assert((await stat(dest)).isFile(),file+' missing '+dest)
  seen.add(dest)
  links++
}
for(const file of pages) {
  const html=await read(join('dist',file))
  assert.match(html,/<h1[\s>]/)
  for(const m of html.matchAll(/<(?:a|img|link|script|dialog)\b[^>]*?\s(?:href|src|data-index)="(\/[^"]*)"/g))await check(m[1],file)
}
for(const file of (await readdir('dist/_astro')).filter(f=>f.endsWith('.css'))){
  for(const m of (await read('dist/_astro/'+file)).matchAll(/url\(["']?(\/[^"')]+)/g))await check(m[1],file)
}
for(const path of local)await check(path,'index')
assert((await read('dist/rss.xml')).includes('<rss version="2.0">'))
console.log({base,markdown:md.length,html:pages.length,searchable:local.size,links})

