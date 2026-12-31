import { posts, reading, sections } from '../lib/data'
export function GET(){
  const articles = posts.map(({title,date,tag,path,search})=>({title,date,tag,path,search}))
  for(const section of ['papers','news'] as const) {
    for(const [title,summary,source,path] of reading[section]) articles.push({title,date:source,tag:sections[section],path,search:summary})
  }
  return Response.json(articles)
}
