import sanitize from 'sanitize-html'
import Turndown from 'turndown'
import {marked} from 'marked'

export const documentPath=id=>/\.(?:md|html?)$/i.test(id)
const tags='main article section header footer aside nav div span h1 h2 h3 h4 h5 h6 p br hr ol ul li dl dt dd table caption thead tbody tfoot tr td th pre code samp kbd blockquote strong b i em mark small u del s sup sub details summary figure figcaption time a img'.split(' ')
const omit='head title script style noscript textarea button select option template iframe object embed svg math audio video canvas form xmp noembed noframes'.split(' ')
const safeImage=src=>/^data:image\/(?:png|jpeg|webp|gif);base64,[a-z0-9+/=]+$/i.test(src)
function clean(source,mode,links){
 const reading=mode==='human'
 const skip=mode==='agent'?['nav','footer']:[]
 return sanitize(source,{
   allowedTags:tags.filter(tag=>!skip.includes(tag)),nonTextTags:[...omit,...skip,'hidden-content'],
   nestingLimit:96,allowProtocolRelative:false,allowedSchemes:['http','https'],
   allowedSchemesByTag:{img:['data']},
   allowedAttributes:{a:reading?[]:['href'],td:['colspan','rowspan'],th:['colspan','rowspan'],img:['alt','src'],ol:['start']},
   transformTags:{'*':(tagName,attribs)=>{
     if(Object.hasOwn(attribs,'hidden')||attribs['aria-hidden']==='true'||/(?:display\s*:\s*none|visibility\s*:\s*hidden)/i.test(attribs.style||'')){
       return {tagName:'hidden-content',attribs:{}}
     }
     if(tagName==='img'&&(!reading||!safeImage(attribs.src||'')))delete attribs.src
     if(tagName==='a'&&attribs.href){
       if(reading)delete attribs.href
       else attribs.href=attribs.href.split('?')[0].trim()
     }
     return {tagName,attribs}
   }},
   exclusiveFilter(frame){
     if(frame.tag==='a'&&frame.attribs.href)links?.add(frame.attribs.href)
     return false
   }
 })
}
const td=new Turndown({headingStyle:'atx',bulletListMarker:'-',codeBlockStyle:'fenced'})
td.addRule('alt',{filter:'img',replacement:(_,n)=>n.getAttribute('alt')||''})
td.addRule('table',{
 filter:'table',
 replacement:(_,node)=>{
   const rows=Array.from(node.rows||[],row=>Array.from(row.cells,cell=>cell.textContent.trim().replace(/\s+/g,' ').replaceAll('|','\\|')))
   if(!rows.length)return ''
   const width=rows.reduce((n,r)=>Math.max(n,r.length),0)
   if(!width||width*rows.length>50000)return '\n\n'+rows.map(r=>r.join(' · ')).join('\n')+'\n\n'
   if(!node.querySelector('tr th'))rows.unshift(Array(width).fill(''))
   rows.splice(1,0,Array(width).fill('---'))
   const caption=node.querySelector('caption')?.textContent.trim()
   return '\n\n'+(caption?caption+'\n\n':'')+rows.map(r=>'| '+r.concat(Array(width-r.length).fill('')).join(' | ')+' |').join('\n')+'\n\n'
 }
})
export function convert(raw){
 const links=new Set()
 // A custom base changes URL resolution. Do not guess at local destinations.
 const customBase=/<base\b[^>]*\bhref\s*=/i.test(raw)
 const html=clean(raw,'links',customBase?null:links)
 const markdown=td.turndown(clean(html,'agent'))
 return {markdown,links:[...links]}
}

// Generate a static reader document, never serve local markup as an app page.
export function reader(file){
 const content=clean(file.html?file.raw:marked.parse(file.raw),'human')
 return `<!doctype html><meta charset="utf-8">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'unsafe-inline'; img-src data:; base-uri 'none'; form-action 'none'">
<style>
:root{color-scheme:dark}body{margin:0;padding:18px 22px;color:#d4e3f3;background:#0b192a;font:15px/1.68 "Segoe UI",sans-serif;overflow-wrap:anywhere}
h1,h2,h3{color:#f5fbff;line-height:1.25;margin:1.2em 0 .45em}h1:first-child,article>:first-child,main>:first-child{margin-top:0}
h1{font-size:26px}h2{font-size:19px}h3{font-size:16px}
small,figcaption,caption{font-size:12px;color:#96b6d1}a,mark{color:#77e5e7;background:none}
table{border-collapse:collapse;width:100%;font-size:14px}td,th{padding:9px 12px;border:1px solid #2b4359;text-align:left}th{background:#163247;color:#97e3ff}
blockquote{border-left:3px solid #56d3bf;padding:8px 14px;background:#102e38;margin:16px 0}
pre,code,kbd{background:#050f1f;border-radius:5px;padding:2px 4px}pre{padding:12px;white-space:pre-wrap}
hr{border:0;border-top:1px solid #284057}img{max-width:100%}ul,ol{padding-left:1.5em}
</style><body>${content}</body>`
}
