import { readFile, writeFile, readdir, mkdir } from 'node:fs/promises'
import { join } from 'node:path'
import { keepNewsIds, newsLabels } from './news-import.mjs'

const args=process.argv.slice(2)
if(args[0]==='--')args.shift()
const [kind,dir,...options]=args
const names={papers:/^\d{4}-\d\d-\d\d\.md$/,news:/^\d{4}-\d\d-\d\d_community_brief\.txt$/}
const replace=options.includes('--replace')
const metadata=options.includes('--metadata')
if(!Object.hasOwn(names,kind)||!dir||(metadata&&kind!=='news')||options.some(o=>!['--replace','--metadata'].includes(o)))throw Error('pnpm run import <papers|news> <folder> [--replace] [--metadata]')
const target=join('imports',kind)
await mkdir(target,{recursive:true})
const files=(await readdir(dir,{withFileTypes:true})).filter(f=>f.isFile()).map(f=>f.name)
const briefs=files.filter(name=>names[kind].test(name))
if(!briefs.length)throw Error('目录中没有符合格式的日报')
for(const name of briefs){
  const file=join(target,name)
  const previous=await readFile(file,'utf8').catch(e=>{if(e.code!=='ENOENT')throw e})
  if(previous!==undefined&&!replace){console.log('跳过已存在的文件',name);continue}
  const date=name.slice(0,10)
  let text=await readFile(join(dir,name),'utf8')
  if(!text.trim())throw Error('文件为空 '+name)
  let labels
  if(metadata){
    const ledger=date+'_public.json'
    if(!files.includes(ledger))throw Error('缺少公开文件 '+ledger)
    labels=newsLabels(text,date,JSON.parse(await readFile(join(dir,ledger),'utf8')))
  }
  if(kind==='news'&&previous)text=keepNewsIds(previous,text,date)
  await writeFile(file,text,{flag:replace?'w':'wx'})
  if(labels)await writeFile(join(target,date+'_labels.json'),JSON.stringify(labels,null,2)+'\n')
  console.log('导入',name)
}
