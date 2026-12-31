import { readFile, writeFile, readdir, mkdir } from 'node:fs/promises'
import { join } from 'node:path'

// Import only the explicitly selected public Markdown and text exports.
const args=process.argv.slice(2)
if(args[0]==='--')args.shift()
const [kind,dir,option]=args
const names={papers:/^\d{4}-\d\d-\d\d\.md$/,news:/^\d{4}-\d\d-\d\d_community_brief\.txt$/}
if(!Object.hasOwn(names,kind)||!dir||(option&&option!=='--replace'))throw Error('pnpm run import <papers|news> <folder> [--replace]')
const target=join('imports',kind)
await mkdir(target,{recursive:true})
const files=(await readdir(dir,{withFileTypes:true})).filter(f=>f.isFile()&&names[kind].test(f.name))
if(!files.length)throw Error('目录中没有符合格式的日报')
for(const {name} of files){
  const text=await readFile(join(dir,name),'utf8')
  if(!text.trim())throw Error('文件为空 '+name)
  try {
    await writeFile(join(target,name),text,{flag:option==='--replace'?'w':'wx'})
    console.log('导入',name)
  } catch(e) {
    if(e.code!=='EEXIST')throw e
    console.log('跳过已存在的文件',name)
  }
}

