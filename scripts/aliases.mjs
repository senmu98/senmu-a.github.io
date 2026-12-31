// Also serve old VuePress article URLs, e.g. /docs/deeply/react-core.html.
import { readdir, copyFile } from 'node:fs/promises'
import { join } from 'node:path'
for(const file of await readdir('src/writing',{recursive:true})){
  if(!file.endsWith('.md')) continue
  const page=join('dist',file.slice(0,-3))
  await copyFile(join(page,'index.html'), page+'.html')
}

