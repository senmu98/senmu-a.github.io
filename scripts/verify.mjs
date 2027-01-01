import { readdir, readFile, stat } from 'node:fs/promises'
import { join } from 'node:path'
import assert from 'node:assert/strict'
import { parseNews } from '../src/lib/news.ts'
import { keepNewsIds, newsLabels } from './news-import.mjs'
import { parsePapers } from '../src/lib/papers.ts'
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
// The issue must remain navigable even with client-side filtering disabled.
const sample = 'AI 日报 · 2026-12-31\r\n今日速览\r\n导读\r\n优先读\r\n[N001] 标题\r\n摘要\r\nhttps://example.org/\r\n'
const parse = text => parseNews(text,'2026-12-31')
assert.equal(parse(sample)?.groups[0].items[0].title,'标题')
assert.equal(parse(sample + '值得追问\n问题 [N002]\n推论'),undefined)
assert.equal(parse(sample.replace('https://example.org/','javascript:alert(1)')),undefined)
assert.equal(parse(sample + '[N001] 重复\n副本\nhttps://example.org/'),undefined)
assert.equal(parse('旧版简报'),undefined)
const date = '2026-12-31'
const replacement = sample.replace('N001','N002')+'[N001] 新内容\n摘要\nhttps://example.org/new\n值得追问\n问题 [N002] [N001]\n依据'
const revised = keepNewsIds(sample,replacement,date)
assert.deepEqual(parse(revised).questions[0].refs,['N001','N003'])
assert.equal(keepNewsIds(revised,replacement,date),revised)
const ledger = {date,items:[{id:'N001',headline:'标题',primary_url:'https://example.org/',primary_source:'示例 RSS',sources:[{name:'示例'}],focus_hits:['前端'],analysis:'不导入'}]}
const labels = newsLabels(sample,date,ledger)
assert.deepEqual(labels,{'https://example.org/':{sources:['示例'],topics:['前端']}})
assert.throws(()=>newsLabels(sample,date,{...ledger,date:'2026-12-30'}))
assert.throws(()=>newsLabels(sample.replace('标题','另一条'),date,ledger))
const newsFiles = (await readdir('imports/news')).filter(n=>n.endsWith('_community_brief.txt')).sort().reverse()
for (const name of newsFiles) {
  const date = name.slice(0,10)
  const brief = await read('imports/news/'+name)
  const issue = parseNews(brief,date)
  const url = 'news/'+date+'/'
  const html = await read('dist/'+url+'index.html')
  assert(local.has(base+url))
  if (!issue) {
    assert(html.includes('class="prose"'))
    continue
  }
  const ids = issue.groups.flatMap(g=>g.items.map(item=>item.id))
  assert.deepEqual(ids,Array.from(brief.matchAll(/^\[(N\d+)\]\s/gm),m=>m[1]))
  const targets = [html]
  if (name===newsFiles[0]) targets.push(await read('dist/news/index.html'))
  const metadata = await read('imports/news/'+date+'_labels.json').then(JSON.parse).catch(e=>{
    if(e.code!=='ENOENT')throw e
  })
  const channels = new Set(issue.groups.flatMap(g=>g.items.flatMap(item=>metadata?.[item.url]?.sources??[])))
  for (const doc of targets) {
    assert.equal(doc.includes('class="source-filter"'),channels.size>1)
    assert.equal((doc.match(/class="issue-row"/g)||[]).length,ids.length)
    for (const id of ids) assert(doc.includes('id="'+id+'"'))
    for (const q of issue.questions) for(const ref of q.refs) assert(doc.includes('href="#'+ref+'"'))
    assert.equal((doc.match(/<h1[\s>]/g)||[]).length,1)
  }
}
// Match the original links, reading notes and deep links on both paper routes.
const sampleArchive = [
  '建议阅读 10–15 分钟 · [当日收录 1 篇](https://huggingface.co/papers/date/2026-12-30)',
  '## 其余归档 · 1 篇', '<details>', '<summary>展开全部论文与原文链接</summary>',
  '- **论文** · 仅有题录 · [arXiv](https://arxiv.org/abs/2612.12345) · [PDF](https://arxiv.org/pdf/2612.12345) · [HF](https://huggingface.co/papers/2612.12345)',
  '</details>',
].join('\r\n')
const parsePaperSample = text => parsePapers(text,'2026-12-30')
assert.equal(parsePaperSample(sampleArchive)?.groups[0].items[0].id,'paper-2612.12345')
assert.equal(parsePaperSample(sampleArchive.replace('收录 1','收录 3')),undefined)
assert.equal(parsePaperSample(sampleArchive.replace('/pdf/2612.12345','/pdf/2612.67890')),undefined)
assert.equal(parsePaperSample('旧论文列表'),undefined)
const paperFiles = (await readdir('imports/papers')).filter(n=>n.endsWith('.md')).sort().reverse()
for (const name of paperFiles) {
  const date = name.slice(0,10)
  const raw = await read('imports/papers/'+name)
  const issue = parsePapers(raw,date)
  const path = 'papers/'+date+'/'
  const doc = await read('dist/'+path+'index.html')
  const record = search.find(d=>d.path===base+path)
  assert(record)
  if (!issue) {
    assert(doc.includes('class="prose"'))
    continue
  }
  const all = issue.groups.flatMap(g=>g.items)
  assert.equal(parsePapers(raw.replace('https://arxiv.org/abs/', 'javascript:'),date),undefined)
  const targets = [doc]
  if (name===paperFiles[0]) targets.push(await read('dist/papers/index.html'))
  for (const html of targets) {
    assert.equal((html.match(/<h1[\s>]/g)||[]).length,1)
    assert.equal((html.match(/class="issue-row"/g)||[]).length,all.length)
    for (const [i,group] of issue.groups.entries()) {
      assert(html.includes('id="section-'+(i+1)+'"'))
      if (group.name==='其余归档') assert(html.includes('<details>'))
    }
    for (const paper of all) {
      assert(html.includes('id="'+paper.id+'"'))
      assert(record.search.includes(paper.arxiv))
    }
    for (const [,url] of raw.matchAll(/\[(?:arXiv|PDF|HF|代码|当日收录 [0-9]+ 篇)\]\((https:\/\/[^)]+)\)/g)) {
      assert(html.includes('href="'+url.replaceAll('&','&amp;')+'"'),url)
    }
  }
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
