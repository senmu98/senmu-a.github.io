import MarkdownIt from 'markdown-it'
import sanitize from 'sanitize-html'
import { createHighlighter } from 'shiki'
import { href, type Post } from './data'

const themes = {light:'github-light',dark:'github-dark'}
const highlighter = createHighlighter({themes:Object.values(themes), langs:['js','ts','tsx','vue','html']})
export async function render(post:Post) {
  const engine = await highlighter
  const toc: {text:string; id:string}[] = []
  // Only the paper renderer emits HTML. Keep its anchors and folded notes.
  const paper = post.section==='papers'
  const news = post.section==='news'
  const md = new MarkdownIt({
    linkify:true, html:paper, breaks:news,
    highlight(code, info) {
      const lang = info && engine.getLoadedLanguages().includes(info) ? info : 'text'
      return engine.codeToHtml(code,{lang, themes, defaultColor:false})
    },
  })
  const image = md.renderer.rules.image!
  md.renderer.rules.image = (tokens,idx,opts,env,self)=>{
    const token=tokens[idx]
    const src=token.attrGet('src') || ''
    if (!/^https?:/i.test(src)) token.attrSet('src', href(src.replace(/^.*\.vuepress\/public\//,'')))
    token.attrSet('loading','lazy')
    token.attrSet('referrerpolicy','no-referrer')
    const img = image(tokens,idx,opts,env,self)
    const title = token.attrGet('title')
    return title && /^https?:/i.test(src) ? img.replace('alt="image.png"', 'alt="'+md.utils.escapeHtml(title)+'"') : img
  }
  md.renderer.rules.heading_open = (tokens,i,options,_env,self)=>{
    const token=tokens[i]
    if(token.tag==='h2') {
      const id = 'section-' + (toc.length+1)
      const text = tokens[i+1].content.replaceAll('`','')
      token.attrSet('id',id)
      toc.push({id,text})
    }
    return self.renderToken(tokens,i,options)
  }
  const input = post.body.replace(/^::: tip .+$/gm,'').replace(/^:::$/gm,'')
  let html = news ? input.split(/\r?\n/).map(line=>line.trim()?'<p>'+md.renderInline(line.trim())+'</p>':'').join('') : md.render(input)
  if(paper) html = sanitize(html,{
    allowedTags:[...sanitize.defaults.allowedTags,'details','summary'],
    allowedAttributes:{a:['href','id'], h2:['id']},
    allowedSchemes:['https','http'], allowProtocolRelative:false,
  })
  return {html,toc}
}

