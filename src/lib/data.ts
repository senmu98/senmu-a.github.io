import matter from 'gray-matter'
import { parseNews, type Issue as NewsIssue, type NewsLabels } from './news'
import { parsePapers, type PaperIssue } from './papers'

export type Issue = NewsIssue | PaperIssue

export const href = (path = '') => import.meta.env.BASE_URL.replace(/\/?$/, '/') + path.replace(/^\/+/, '')
export const github = 'https://github.com/senmu98'
export const intro = '森木的个人博客，记录前端开发、AI 论文和每周所学。'
export const sections = {
  notes: '技术笔记', weekly: '周记', papers: 'AI 论文', news: 'AI 资讯', about: '关于我',
} as const
export type Section = keyof typeof sections
export const nav = { home: '首页', ...sections }
export type Post = {
  slug: string; title: string; date: string; section: Section; body: string
  issue?: Issue
  tag: string; minutes: number; summary: string; search: string; path: string
}

const notes = import.meta.glob('../writing/**/*.md', { query: '?raw', eager: true, import: 'default' }) as Record<string,string>
const daily = import.meta.glob('../../imports/{papers/*.md,news/*.txt}', { query: '?raw', eager: true, import: 'default' }) as Record<string,string>
const labels = import.meta.glob('../../imports/news/*_labels.json', { eager: true, import: 'default' }) as Record<string, NewsLabels>
const undated: Record<string,string> = {
  // First public commits of the two posts with no front matter.
  'docs/deeply/serverless': '2025-03-15', 'docs/interview/otherInfo': '2025-03-16',
}
const topics: [RegExp,string][] = [
  [/typescript|challenge/i, 'TypeScript'], [/react/i, 'React'], [/algorithm|数据结构/, '算法与数据结构'],
  [/perf|Optimzation|Moniter/, '性能优化'], [/interview/, '面试'], [/browser/, '浏览器'],
  [/deeply/, '前端架构'], [/tips/, 'JavaScript'],
]
function textOf(s: string) {
  return s.replace(/!\[[^\]]*\]\([^)]+\)/g,'').replace(/\[([^\]]+)\]\([^)]+\)/g,'$1')
    .replace(/<[^>\n]+>|[`#*>_~]/g,' ').replace(/\s+/g,' ').trim()
}
function article(slug:string,title:string,date:string,body:string,section:Section): Post {
  const tag = section === 'notes' ? (topics.find(([regex])=>regex.test(slug))?.[1] || '前端开发') : sections[section]
  const search = textOf(body)
  const summary = textOf(body.replace(/```[\s\S]*?```/g,'').replace(/^#+\s*(前言|目录|今日概览|概念)\s*$/gm,'')).slice(0,110)
  const minutes = Math.max(1,Math.ceil(search.replace(/\s+/g,'').length / 480))
  return {slug, path:href(slug + '/'), title, date, body, tag, section, minutes, summary, search}
}
const entries = Object.entries(notes).map(([key,raw]) => {
  const slug = key.split('/writing/')[1].slice(0,-3)
  const {data,content} = matter(raw)
  const date = data.date instanceof Date ? data.date.toISOString().slice(0,10) : String(data.date || undated[slug] || '').replaceAll('/','-')
  if (!/^\d{4}-\d\d-\d\d$/.test(date)) throw Error('文章日期缺失 ' + slug)
  const title = slug.endsWith("challenge-3") ? "TypeScript 类型体操 · UnionToIntersection 等九题" : data.title || content.match(/^# (.+)/m)?.[1] || slug.split('/').at(-1)
  const section = slug === 'blogs/other/about' ? 'about' : slug.startsWith('records/weekly/') ? 'weekly' : 'notes'
  return article(slug, title, date, data.title ? content : content.replace(/^# .+[\r\n]+/,''), section)
})
for(const [key,raw] of Object.entries(daily)){
  const match = /imports\/(papers|news)\/(\d{4}-\d\d-\d\d)(?:\.md|_community_brief\.txt)$/.exec(key)
  if(!match) throw Error('不支持的日报文件名 ' + key)
  const section = match[1] as 'papers'|'news'
  const date = match[2]
  const body = section === 'news' ? raw : raw.replace(/^# .+[\r\n]+/,'')
  const post = article(section+'/'+date, (section === 'papers' ? 'Hugging Face 论文日报' : 'AI 资讯简报') + ' · '+date, date, body, section)
  post.issue = section === 'news' ? parseNews(body,date,labels[key.replace('_community_brief.txt','_labels.json')]) : parsePapers(raw,date)
  if (post.issue) {
    post.title = (section === 'news' ? 'AI 资讯日报' : 'AI 论文选读') + ' · ' + date
    if (post.issue.lead) post.summary = post.issue.lead.slice(0,110)
    if ('listUrl' in post.issue) {
      post.search += ' ' + post.issue.groups.flatMap(g=>g.items.map(item=>item.arxiv)).join(' ')
    } else {
      const terms = post.issue.groups.flatMap(g=>g.items.flatMap(({labels})=>labels ? [...labels.sources,...labels.topics] : []))
      post.search += ' ' + [...new Set(terms)].join(' ')
    }
  } else console.warn('日报使用原文排版',key)
  entries.push(post)
}
export const posts = entries.sort((a,b)=>b.date.localeCompare(a.date) || a.slug.localeCompare(b.slug))
export const bySection = (section:Section)=>posts.filter(p=>p.section===section)
export const featured = [
  { id:'docs/deeply/react-core', image:'react', label:'React', title:'React 底层架构', desc:'从一次状态更新出发，拆解 Fiber、调度器与渲染过程。' },
  { id:'records/typescript-challenge/challenge-3', image:'crane', label:'TypeScript', title:'TypeScript 类型体操', desc:'用九道练习理解条件类型、联合转交叉和模板字符串。' },
  { id:'docs/deeply/micro-frontend', image:'village', label:'前端架构', title:'微前端架构', desc:'从 iframe 到模块联邦，梳理应用拆分、隔离与通信。' },
].map(x=>({...x, post:posts.find(p=>p.slug===x.id)!}))
export const reading = {
  papers:[
    ['SWE-agent', '智能体如何浏览代码、修改文件并运行测试？', 'arXiv · 2405.15793', 'https://arxiv.org/abs/2405.15793'],
    ['SWE-bench', '用真实 GitHub 问题评估模型修复代码的能力。', 'arXiv · 2310.06770', 'https://arxiv.org/abs/2310.06770'],
    ['WebArena', '在可复现的网站环境中，测试智能体完成多步任务的能力。', 'arXiv · 2307.13854', 'https://arxiv.org/abs/2307.13854'],
  ],
  news:[
    ['为编程智能体设计工程环境', '让代码仓库、运行工具和反馈机制更容易被智能体使用。', 'OpenAI · 2026.02.11', 'https://openai.com/index/harness-engineering/'],
    ['智能体的上下文工程', '长任务里，哪些信息值得一直留在上下文中？', 'Anthropic · 2025.09.29', 'https://www.anthropic.com/research/effective-context-engineering-for-ai-agents'],
    ['构建有效的智能体', '从可组合的工作流出发，思考什么时候需要自主决策。', 'Anthropic · 2024.12.19', 'https://www.anthropic.com/research/building-effective-agents'],
  ],
}
