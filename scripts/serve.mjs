// Preview only built files over loopback. No package installation required.
import { createServer } from 'node:http'
import { readFile, realpath, stat } from 'node:fs/promises'
import { extname, join, sep } from 'node:path'
import { fileURLToPath } from 'node:url'
const root = await realpath(fileURLToPath(new URL('../dist/',import.meta.url)))
const mime = {'.html':'text/html; charset=utf-8','.css':'text/css','.js':'text/javascript','.json':'application/json','.png':'image/png','.jpg':'image/jpeg','.webp':'image/webp','.xml':'application/rss+xml','.svg':'image/svg+xml','.woff2':'font/woff2','.woff':'font/woff'}
const port=Number(process.env.PORT||4321)
const base=new URL(process.env.SITE_URL||'http://localhost/').pathname.replace(/\/?$/,'/')
createServer(async (req,res)=>{
  try {
    if(!['GET','HEAD'].includes(req.method))throw Error()
    const pathname=decodeURIComponent(new URL(req.url,'http://localhost/').pathname)
    if(!pathname.startsWith(base)||/[\\:\0]/.test(pathname)||pathname.split('/').includes('..'))throw Error()
    let file=await realpath(join(root,pathname.slice(base.length)))
    if(file!==root&&!file.startsWith(root+sep))throw Error()
    if((await stat(file)).isDirectory()){
      if(!pathname.endsWith('/')){
        res.writeHead(302,{Location:encodeURI(pathname+'/')})
        return res.end()
      }
      file=await realpath(join(file,'index.html'))
      if(!file.startsWith(root+sep))throw Error()
    }
    const data=await readFile(file)
    res.writeHead(200,{'Content-Type':mime[extname(file)]||'application/octet-stream','Cache-Control':'no-cache','Content-Length':data.length})
    res.end(req.method==='GET'?data:undefined)
  } catch {
    res.writeHead(404,{'Content-Type':'text/html; charset=utf-8'})
    res.end(await readFile(join(root,'404.html')).catch(()=>'404'))
  }
}).listen(port,'127.0.0.1',()=>console.log('http://127.0.0.1:'+port+base))

