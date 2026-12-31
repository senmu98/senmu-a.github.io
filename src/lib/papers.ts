// Read the public Markdown produced by senmu-daily-paper/render_md.py.
// On an unfamiliar or incomplete edition, keep the original Markdown renderer.
const tiers = ['优先读', '值得一看', '其余归档'] as const
export type PaperTier = typeof tiers[number]
export interface Paper {
  id: string
  arxiv: string
  title: string
  url: string
  pdf: string
  hf: string
  code?: string
  basis: string
  reference: string
  summary: string
  topics: string[]
  scores: {label:string; value:number}[]
  notes: {label:string; text:string}[]
}

export interface PaperIssue {
  lead: string
  duration: string
  listUrl: string
  groups: {name: PaperTier; items: Paper[]}[]
}

function paperLinks(line: string) {
  const [evidence, links, extra] = line.split(' · [arXiv](')
  if (!evidence || !links || extra !== undefined) return
  const arxiv = /^https:\/\/arxiv\.org\/abs\/(\d{4}\.\d{4,5}(?:v\d+)?)\)/.exec(links)?.[1]
  if (!arxiv) return
  const url = 'https://arxiv.org/abs/'+arxiv
  const pdf = 'https://arxiv.org/pdf/'+arxiv
  const hf = 'https://huggingface.co/papers/'+arxiv
  const expected = url+') · [PDF]('+pdf+') · [HF]('+hf+')'
  if (!links.startsWith(expected)) return
  const tail = links.slice(expected.length)
  const code = /^ · \[代码\]\((https:\/\/github\.com\/[^\s)]+)\)$/.exec(tail)?.[1]
  if (tail && !code) return
  const [basis,...refs] = evidence.split(' · ')
  return {id:'paper-'+arxiv, arxiv, url, pdf, hf, code, basis, reference:refs.join(' · ')}
}

function parseGroup(lines: string[], tier: PaperTier): Paper[] | undefined {
  const archive = tier === '其余归档'
  let i = 0
  if (archive) {
    if (lines[i++] !== '<details>' || lines[i++] !== '<summary>展开全部论文与原文链接</summary>' ||
        lines.pop() !== '</details>') return
  }
  const items: Paper[] = []
  while (i < lines.length) {
    let title: string, source: string, summary = '', anchor: string | undefined
    if (archive) {
      const entry = /^- \*\*(.+)\*\* · (.+)$/.exec(lines[i++])
      if (!entry) return
      title = entry[1]
      source = entry[2]
      if (lines[i] && !lines[i].startsWith('- **')) summary = lines[i++]
    } else {
      anchor = /^<a id="(paper-[\w.-]+)"><\/a>$/.exec(lines[i++])?.[1]
      if (!anchor || !lines[i]?.startsWith('### ')) return
      title = lines[i++].slice(4)
      source = lines[i++]
      summary = lines[i++]
      if (!title || !source || !summary || summary.startsWith('<a ')) return
    }
    const info = paperLinks(source)
    if (!info || (anchor && info.id !== anchor)) return
    const item: Paper = {...info,title,summary,topics:[],scores:[],notes:[]}
    if (lines[i]?.startsWith('相关方向 · ')) {
      item.topics = lines[i++].slice('相关方向 · '.length).split('、')
    }
    if (tier === '优先读') {
      if (!lines[i]?.startsWith('技术新意 ')) return
      for (const pair of lines[i++].split(' · ')) {
        const score = /^(.+) ([1-5])\/5$/.exec(pair)
        if (!score) return
        item.scores.push({label:score[1],value:Number(score[2])})
      }
      while (lines[i]?.startsWith('- **')) {
        const note = /^- \*\*(.+?)\*\*\s+(.+)$/.exec(lines[i++])
        if (!note) return
        item.notes.push({label:note[1],text:note[2]})
      }
    } else if (tier === '值得一看' && lines[i]?.startsWith('可借鉴之处 · ')) {
      item.notes.push({label:'可借鉴之处',text:lines[i++].slice('可借鉴之处 · '.length)})
    }
    items.push(item)
  }
  return items
}

export function parsePapers(text: string, date: string): PaperIssue | undefined {
  const [intro,...sections] = text.replace(/^# .+[\r\n]+/,'').trim().split(/^## /m)
  const [first,...lead] = intro.trim().split(/\r?\n/)
  const header = /^建议阅读 (.+?) · \[当日收录 (\d+) 篇\]\(([^)]+)\)$/.exec(first)
  if (!header || header[3] !== 'https://huggingface.co/papers/date/'+date || !sections.length) return
  const groups: PaperIssue['groups'] = []
  const ids = new Set<string>()
  for (const section of sections) {
    const [heading,...lines] = section.split(/\r?\n/).map(s=>s.trim()).filter(Boolean)
    const [name,count] = heading?.split(' · ') ?? []
    const tier = tiers.find(t=>t===name)
    if (!tier || groups.some(g=>g.name===tier)) return
    const items = parseGroup(lines,tier)
    if (!items?.length || count !== items.length+' 篇') return
    for (const item of items) {
      if (ids.has(item.id)) return
      ids.add(item.id)
    }
    groups.push({name:tier,items})
  }
  if (ids.size !== Number(header[2])) return
  return {lead:lead.join('\n').trim(), duration:header[1], listUrl:header[3], groups}
}
