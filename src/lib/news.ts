// Parse the public text emitted by render_community_brief. Unknown layouts
// fall back to the original plain-text page so no lines silently disappear.
const sections = ['优先读', '工程与研究', '产品与行业', '开源工具'] as const
type Section = typeof sections[number]
export type NewsLabels = Record<string, { sources: string[]; topics: string[] }>
export interface NewsItem {
  id: string
  title: string
  summary: string
  analysis?: string
  experiment?: string
  url: string
  source: string
  labels?: NewsLabels[string]
}
export interface Issue {
  lead: string
  groups: {name: Section; items: NewsItem[]}[]
  questions: {title: string; body: string; refs: string[]}[]
}

function sourceName(url: URL) {
  const host = url.hostname.replace(/^www\./, '')
  if (host === 'github.com') {
    if (url.pathname.startsWith('/electron/electron/')) return 'Electron'
    if (url.pathname.startsWith('/tauri-apps/tauri/')) return 'Tauri'
    return 'GitHub'
  }
  if (host === 'huggingface.co' && url.pathname.startsWith('/papers/')) return 'HF Papers'
  if (host === 'ithome.com') return 'IT之家'
  if (host === 'hellogithub.com') return 'HelloGitHub'
  if (host === 'hub.baai.ac.cn') return '智源社区'
  if (host === 'geekpark.net') return '极客公园'
  if (host === 'arxiv.org') return 'arXiv'
  return host
}

export function parseNews(text: string, date: string, labels?: NewsLabels): Issue | undefined {
  const lines = text.split(/\r?\n/).map(s => s.trim()).filter(Boolean)
  if (!lines[0]?.includes(date) || lines[1] !== '今日速览') return
  const groups: Issue['groups'] = []
  const questions: Issue['questions'] = []
  const ids = new Set<string>()
  let i = 2
  while (i < lines.length && !sections.some(label => label === lines[i])) i++
  const lead = lines.slice(2, i).join('\n')
  if (!lead) return
  while (i < lines.length && lines[i] !== '值得追问') {
    const name = sections.find(label => label === lines[i])
    if (!name || groups.some(g => g.name === name)) return
    i++
    const items: NewsItem[] = []
    while (lines[i]?.startsWith('[')) {
      const match = /^\[(N\d+)\]\s+(.+)$/.exec(lines[i++])
      if (!match || ids.has(match[1])) return
      const [, id, title] = match
      const summary = lines[i++]
      const analysis = lines[i]?.startsWith('为什么值得看 · ') ? lines[i++].slice('为什么值得看 · '.length) : undefined
      const experiment = lines[i]?.startsWith('可以试试 · ') ? lines[i++].slice('可以试试 · '.length) : undefined
      const url = lines[i++]
      if (!summary || !url || !/^https?:\/\/\S+$/i.test(url) || !URL.canParse(url)) return
      const link = new URL(url)
      if (link.username || link.password) return
      ids.add(id)
      items.push({id, title, summary, analysis, experiment, url, source:sourceName(link), labels:labels?.[url]})
    }
    if (!items.length) return
    groups.push({name,items})
  }
  if (!groups.length) return
  if (lines[i] === '值得追问') {
    i++
    while (i < lines.length) {
      const header = /^(.+?)\s+((?:\[N\d+\]\s*)+)$/.exec(lines[i++])
      const body = lines[i++]
      if (!header || !body) return
      const refs = header[2].match(/N\d+/g)!
      if (refs.some(id => !ids.has(id))) return
      questions.push({title:header[1],body,refs})
    }
    if (!questions.length) return
  }
  return {lead, groups, questions}
}
