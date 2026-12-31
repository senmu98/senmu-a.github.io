const q = <T extends HTMLElement = HTMLElement>(s: string) => document.querySelector<T>(s)!
const menu = q('#toggle')
const nav = q('#menu')
function setMenu(open:boolean){
  menu.setAttribute('aria-expanded',String(open))
  nav.classList.toggle('open',open)
}
menu.onclick=()=>setMenu(!nav.classList.contains('open'))
document.addEventListener('click', e=>{
  if(!(e.target as Element).closest('.topbar')) setMenu(false)
})
const theme = q('#mode')
theme.onclick = () => {
  const root = document.documentElement
  root.dataset.mode = root.dataset.mode==='night'?'day':'night'
  try { localStorage.setItem('senmu-mode',root.dataset.mode) } catch {}
}
const dialog = q<HTMLDialogElement>('#search')
const keyword = q<HTMLInputElement>('#keyword')
const results = q('.results')
const resultTitle = q('.result-title')
type Entry = {title:string;path:string;search:string;tag:string;date:string}
let docs: Entry[] = []
function display(){
  const needle = keyword.value.toLowerCase().trim()
  const words = needle.split(/\s+/)
  const hits = docs.filter(d => words.every(w => [d.title,d.tag,d.date,d.search].some(v=>v.toLowerCase().includes(w))))
  if(needle) hits.sort((a,b)=>Number(b.title.toLowerCase().includes(needle))-Number(a.title.toLowerCase().includes(needle)))
  resultTitle.textContent = needle ? (hits.length?'找到 '+hits.length+' 条结果':'没有找到相关内容，试试换个关键词。') : '最近更新'
  results.replaceChildren()
  for(const d of hits.slice(0,needle?hits.length:6)){
    const a = document.createElement('a')
    a.href = d.path
    const title = document.createElement('strong')
    title.textContent = d.title
    const caption = document.createElement('small')
    caption.textContent = [d.tag,d.date].filter(Boolean).join('  ·  ')
    a.append(title,caption)
    results.append(a)
  }
}
async function open(){
  setMenu(false)
  if(!dialog.open)dialog.showModal()
  keyword.focus()
  keyword.select()
  if(!docs.length){
    resultTitle.textContent='正在加载索引…'
    try {
      const res=await fetch(dialog.dataset.index!)
      if(!res.ok)throw Error('index')
      docs=await res.json()
    } catch { resultTitle.textContent='搜索索引暂时无法加载，请稍后重试。'; return }
  }
  display()
}
keyword.oninput=display
q('#find').onclick=open
q('#dismiss').onclick=()=>dialog.close()
dialog.onclick=e=>{if(e.target===dialog)dialog.close()}
document.addEventListener('keydown',e=>{
  const target=(e.target as HTMLElement)
  if(e.key==='Escape'){ setMenu(false); if(dialog.open){e.preventDefault(); dialog.close()} return }
  if(!/INPUT|TEXTAREA/.test(target.tagName) && (e.key==='/' || ((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='k'))){
    e.preventDefault()
    open()
  }
  if(!dialog.open)return
  if(e.key==='Enter' && e.target===keyword)results.querySelector('a')?.click()
  if(['ArrowDown','ArrowUp'].includes(e.key)){
    e.preventDefault()
    const all=[keyword,...results.querySelectorAll('a')]
    all[(all.indexOf(target as HTMLInputElement)+(e.key==='ArrowDown'?1:-1)+all.length)%all.length].focus()
  }
})
for(const pre of document.querySelectorAll<HTMLElement>('.prose pre')){
  const copy=document.createElement('button')
  copy.className='copy'
  copy.textContent='复制'
  copy.onclick=async()=>{
    try {
      await navigator.clipboard.writeText(pre.querySelector('code')?.textContent || '')
      copy.textContent='已复制'
    }catch{copy.textContent='请手动复制'}
    setTimeout(()=>copy.textContent='复制',1600)
  }
  pre.before(copy)
}

