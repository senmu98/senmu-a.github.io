function initDigest(root: HTMLElement) {
  const get = <T extends HTMLElement=HTMLElement>(selector:string) => root.querySelector<T>(selector)!
  const all = <T extends HTMLElement=HTMLElement>(selector:string) => [...root.querySelectorAll<T>(selector)]
  const pressed = (el:HTMLElement, on:boolean) => el.setAttribute('aria-pressed', String(on))
  const input = get<HTMLInputElement>('.query input')
  const rows = all('.issue-row')
  const groups = all('[data-section]')
  const filters = all('[data-group]')
  const withCode = root.querySelector<HTMLButtonElement>('.code-filter')
  const sourceFilter = root.querySelector<HTMLSelectElement>('.source-filter')
  const archive = root.querySelector<HTMLDetailsElement>('details')
  const {unit, label:kind} = root.dataset
  const savedOnly = get('.saved-filter')
  const empty = get('.empty')
  const modal = get<HTMLDialogElement>('.reader')
  const previous = get<HTMLButtonElement>('[data-step="-1"]')
  const next = get<HTMLButtonElement>('[data-step="1"]')
  const saveButton = get('[data-reader-save]')
  const key = 'senmu:' + root.dataset.kind + ':' + root.dataset.date
  let group = ''
  let onlySaved = false
  let onlyCode = false
  let restoreFold: boolean | undefined
  let current = ''
  let reading: HTMLElement[] = []
  let saved = new Set<string>()
  try {
    const stored = JSON.parse(localStorage.getItem(key) || '[]')
    if (Array.isArray(stored)) saved = new Set(rows.filter(row=>stored.includes(row.id)).map(row=>row.id))
  } catch { /* In private mode, the reading list lasts for this visit. */ }

  function updateSaved() {
    get('[data-total]').textContent = String(saved.size)
    for (const btn of all('[data-bookmark]')) pressed(btn, saved.has(btn.dataset.bookmark!))
    pressed(saveButton, saved.has(current))
    get('[data-reader-save] span').textContent = saved.has(current) ? '已加入待读' : '稍后阅读'
  }
  function filter() {
    const words = input.value.toLowerCase().trim().split(/\s+/)
    const active = !!group || onlySaved || onlyCode || !!input.value.trim()
    if (archive) {
      if (active && restoreFold === undefined) restoreFold = archive.open
      archive.open = active || (restoreFold ?? archive.open)
      if (!active) restoreFold = undefined
    }
    let total = 0
    for (const section of groups) {
      const name = section.dataset.section!
      let count = 0
      for (const row of section.querySelectorAll<HTMLElement>('.issue-row')) {
        const text = (row.textContent + ' ' + name).toLowerCase()
        const matchesSource = !sourceFilter?.value || [...row.querySelectorAll<HTMLElement>('[data-source]')].some(el=>el.dataset.source===sourceFilter.value)
        row.hidden = !matchesSource || (!!group && group !== name) || (onlySaved && !saved.has(row.id)) || (onlyCode && !row.dataset.code) || !words.every(w=>text.includes(w))
        if (!row.hidden) count++
      }
      section.hidden = !count
      section.querySelector('.group-title span')!.textContent = String(count).padStart(2,'0')+' '+unit
      total += count
    }
    filters.forEach(btn=>pressed(btn, btn.dataset.group === group))
    pressed(savedOnly,onlySaved)
    if (withCode) pressed(withCode, onlyCode)
    get('[data-matches]').textContent = total === rows.length ? '' : '找到 ' + total + ' '+unit
    empty.hidden = total > 0
    get('.empty p').textContent = onlySaved && !saved.size ? '本期还没有待读，点击书签即可收藏。' : '没有符合条件的'+kind+'。'
  }
  function reset() {
    input.value = ''
    if (sourceFilter) sourceFilter.value = ''
    group = ''
    onlySaved = false
    onlyCode = false
    filter()
  }
  function toggle(id:string) {
    if (saved.has(id)) saved.delete(id)
    else saved.add(id)
    try { localStorage.setItem(key, JSON.stringify([...saved])) } catch { /* In-memory fallback */ }
    updateSaved()
    if (onlySaved) filter()
  }
  function read(index:number) {
    const row = reading[index]
    if (!row) return
    current = row.id
    const source = row.querySelector<HTMLAnchorElement>('.origin a')!
    get('[data-progress]').textContent = (index+1) + ' / ' + reading.length
    const section = row.closest<HTMLElement>('[data-section]')!.dataset.section
    get('[data-reader-label]').textContent = [current.replace(/^paper-/,''), section, source.textContent?.trim()].join('  /  ')
    get('#reading-title').textContent = row.querySelector('h3 a')!.textContent
    const body = row.querySelector('.item-body')!.cloneNode(true) as HTMLElement
    const files = body.querySelector('.paper-files')
    if (files) {
      files.prepend(source.cloneNode(true))
      const code = row.querySelector('.code-link')
      if (code) files.append(code.cloneNode(true))
    } else get<HTMLAnchorElement>('[data-original]').href = source.href
    get('[data-reader-body]').replaceChildren(body)
    previous.disabled = index === 0
    next.disabled = index === reading.length-1
    updateSaved()
    if (!modal.open) modal.showModal()
    get('.reader-scroll').scrollTop = 0
  }
  function step(delta:number) {
    read(reading.findIndex(row=>row.id === current) + delta)
  }
  input.oninput = filter
  if (sourceFilter) sourceFilter.onchange = filter
  for (const btn of filters) btn.onclick = () => {
    group = btn.dataset.group!
    filter()
  }
  if (withCode) withCode.onclick = () => { onlyCode = !onlyCode; filter() }
  savedOnly.onclick = () => { onlySaved = !onlySaved; filter() }
  get('[data-reset]').onclick = reset
  for (const btn of all('[data-view]')) btn.onclick = () => {
    root.classList.toggle('compact',btn.dataset.view === 'compact')
    all('[data-view]').forEach(b=>pressed(b, b===btn))
  }
  for (const btn of all('[data-bookmark]')) btn.onclick = () => toggle(btn.dataset.bookmark!)
  for (const link of all<HTMLAnchorElement>('[data-read]')) link.onclick = event => {
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return
    event.preventDefault()
    reading = link.closest('.issue-row') ? rows.filter(row=>!row.hidden) : rows
    read(reading.findIndex(row=>row.id===link.dataset.read))
  }
  const priority = root.querySelector<HTMLAnchorElement>('a[href="#group-blue"]')
  if (priority) priority.onclick = reset
  saveButton.onclick = () => toggle(current)
  previous.onclick = () => step(-1)
  next.onclick = () => step(1)
  get('[data-exit]').onclick = () => modal.close()
  modal.onclick = e => {
    if (e.target===modal && e.clientX < modal.getBoundingClientRect().left) modal.close()
  }
  modal.onkeydown = e => {
    e.stopPropagation()
    if (e.key==='ArrowLeft') step(-1)
    if (e.key==='ArrowRight') step(1)
  }
  const label = get('[data-copy] span')
  const copyText = label.textContent
  let timer: number
  get('[data-copy]').onclick = async () => {
    try {
      await navigator.clipboard.writeText(get('[data-brief]').textContent!)
      label.textContent = '已复制'
    } catch { label.textContent = '浏览器未允许复制' }
    clearTimeout(timer)
    timer = window.setTimeout(()=>{ label.textContent = copyText },2200)
  }
  function followPaper() {
    const target = document.getElementById(location.hash.slice(1))
    if (!target || !root.contains(target) || !target.matches('.issue-row, [data-section]')) return
    if (target.closest('[hidden]')) reset()
    if (archive?.contains(target)) archive.open = true
    target.scrollIntoView({behavior:'instant'})
  }
  updateSaved()
  root.classList.add('ready')
  if (root.dataset.kind === 'papers') {
    window.addEventListener('hashchange',followPaper)
    followPaper()
  }
}

const digest = document.querySelector<HTMLElement>('.digest')
if (digest) initDigest(digest)
