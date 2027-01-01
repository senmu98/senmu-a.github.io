import { parseNews } from '../src/lib/news.ts'

const rows = issue => issue?.groups.flatMap(group=>group.items) ?? []

// Bookmarks and fragment links use the article ID, but the collector numbers each run afresh.
export function keepNewsIds(previous, text, date) {
  const before = rows(parseNews(previous,date))
  const incoming = rows(parseNews(text,date))
  if (!before.length || !incoming.length) return text
  const known = new Map(before.map(item=>[item.url,item.id]))
  const taken = new Set(before.map(item=>item.id))
  let last = Math.max(...[...before,...incoming].map(item=>Number(item.id.slice(1))))
  const ids = new Map()
  for (const {id,url} of incoming) {
    const next = known.get(url) ?? (taken.has(id) ? 'N'+String(++last).padStart(3,'0') : id)
    ids.set(id,next)
  }
  if (new Set(ids.values()).size !== incoming.length) throw Error('资讯原文链接重复')
  return text.replace(/\[(N\d+)\]/g,(match,id)=>ids.has(id) ? '['+ids.get(id)+']' : match)
}

// Only carry public labels for items already included in the reviewed brief.
export function newsLabels(text,date,ledger) {
  const items = rows(parseNews(text,date))
  if (!items.length || ledger.date!==date || !Array.isArray(ledger.items)) throw Error('简报与公开 JSON 日期或格式不符')
  function labels(values) {
    if (!Array.isArray(values) || values.some(v=>typeof v!=='string'||!v.trim()||v.length>64||/[\r\n]/.test(v))) throw Error('无效的来源或主题')
    return [...new Set(values.map(v=>v.trim()))]
  }
  return Object.fromEntries(items.map(({id,url,title})=>{
    const item = ledger.items.find(x=>x.id===id && x.primary_url===url && x.headline===title)
    if (!item) throw Error('公开 JSON 与简报条目不符 '+id)
    const channels = labels([item.primary_source,...(item.sources??[]).map(s=>s.name)])
    const sources = [...new Set(channels.map(name=>name.replace(/ RSS$/i,'')))]
    return [url,{sources, topics:labels(item.focus_hits??[])}]
  }))
}
