import type { APIRoute } from 'astro'
import { href, posts, intro } from '../lib/data'
const xml = (t:string)=>t.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;')
export const GET: APIRoute = ({site}) => {
  const items=posts.filter(p=>p.section!=='about').slice(0,30).map(p=>{
    const url=xml(new URL(p.path,site).href)
    return `<item><title>${xml(p.title)}</title><link>${url}</link><guid>${url}</guid><pubDate>${new Date(p.date).toUTCString()}</pubDate><description>${xml(p.summary)}</description></item>`
  })
  return new Response(`<?xml version="1.0" encoding="UTF-8"?><rss version="2.0"><channel><title>森木 Senmu</title><link>${new URL(href(),site).href}</link><description>${intro}</description>${items.join('')}</channel></rss>`, {headers:{'Content-Type':'application/rss+xml'}})
}
