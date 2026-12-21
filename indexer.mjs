import {convert,documentPath} from './document.mjs'
import fs from 'node:fs'
import path from 'node:path'
const p=path.posix
import {initial,profile} from './settings.mjs'
export function allowed(id,scope={}){
  const bits=id.split('/')
  if(bits.some(name=>/^[._]|backup|^node_modules$|^(?:output|build|saved|intermediate|binaries|assets|media|sources|downloads|third.party|vendor|venv|private)$|secret|credential|password|api[-_ ]?key|token|api\./i.test(name)))return false
  if(scope.roots&&bits.length>1&&!scope.roots.includes(bits[0]))return false
  const subs=scope.children?.[bits[0]]
  if(Array.isArray(subs)&&bits.length>2&&!subs.includes(bits[1]))return false
  return true
}
export const key=s=>s.normalize('NFC').toLowerCase()
function target(raw,wiki=false){
 let v=raw.trim().split(/[?#]/)[0]
 try{v=decodeURIComponent(v).replaceAll('\\','/')}catch{return null}
 if(!v||/^(?:[a-z][a-z0-9+.-]*:|\/\/)/i.test(v)||(!wiki&&!documentPath(v)))return null
 return [documentPath(v)?v:v+'.md',wiki]
}
function extract(text){
 const clean=text.replace(/^(?:\x60{3,}|~~~)[^\n]*\n[\s\S]*?^(?:\x60{3,}|~~~).*$/gm,'').replace(/<!--[\s\S]*?-->|[\x60][^\x60\n]*[\x60]/g,'')
 const targets=[]
 for(const m of clean.matchAll(/\[\[([^\]\n|#]+)(?:[|#][^\]\n]*)?\]\]|\]\(\s*(?:<([^>]+)>|((?:[^()\n]|\([^()\n]*\))+))\s*\)/g)){
   const entry=target((m[1]||m[2]||m[3]).trim().replace(/\s+["'].*["']$/,''),!!m[1])
   if(entry)targets.push(entry)
 }
 return {targets,heading:clean.match(/^#\s+(.+)$/m)?.[1].trim().slice(0,90),lines:clean.replace(/\[([^\]]+)\]\([^\n)]*\)/g,'$1').split(/\r?\n/).map(x=>x.trim().replace(/^[#> *-]+/,'')).filter(x=>x.length>3&&!/bearer |password|access.token|api.key|secret|sk-|https?:\/\/\S+\?|[A-Za-z0-9_+=\/-]{64,}|รหัสผ่าน/i.test(x))}
}
export function scan(old=new Map(),base=initial){
 const scope=profile(base)
 const files=new Map(), names=new Map(), ids=new Map()
 function visit(rel){
   let entries
   try{entries=fs.readdirSync(path.join(base,rel),{withFileTypes:true})}catch{return}
   for(const f of entries){
     const id=rel?rel+'/'+f.name:f.name
     if(!allowed(id,scope)||f.isSymbolicLink())continue
     if(f.isDirectory()){
       if(fs.existsSync(path.join(base,id,'.git'))||fs.existsSync(path.join(base,id,'.cachespark')))continue
       if(allowed(id+"/check.md",scope))visit(id)
       continue
     }
     if(!f.isFile()||!documentPath(id))continue
     try{
       const file=path.join(base,id),s=fs.lstatSync(file)
       if(!s.isFile()||s.size>3*1024**2)continue
       const rev=[s.ino,s.mtimeMs,s.ctimeMs,s.size].join(':')
       let item=old.get(id)
       if(item?.rev!==rev){
         const raw=fs.readFileSync(file,'utf8')
         if(raw.includes('\0'))continue
         const html=/\.html?$/i.test(id),converted=html?convert(raw):null
         const markdown=converted?.markdown??raw,parsed=extract(markdown)
         if(html)parsed.targets=converted.links.map(v=>target(v)).filter(Boolean)
         item={id,rev,ino:s.ino,time:s.mtimeMs,raw,html,markdown,...parsed}
       }
       files.set(id,item);ids.set(key(id),id)
       const name=key(f.name)
       if(!names.has(name))names.set(name,[])
       names.get(name).push(id)
     }catch{}
   }
 }
 visit('')
 const nodes=[],edges=[],blocked=new Set()
 for(const {id,time,targets,heading} of files.values()){
    const group=id.includes('/')?id.split('/')[0]:'โฟลเดอร์หลัก'
    const stem=files.has(id.slice(0,-p.extname(id).length)+'.md')&&!/\.md$/i.test(id)?p.basename(id):p.parse(id).name
    const name=(names.get(key(p.basename(id))).length>1?p.basename(p.dirname(id))+' / ':'')+stem
    nodes.push({id,name,group,time,heading:heading||stem})
    const out=new Set()
    for(const [v,wiki] of targets){
      const absolute=ids.get(key(p.normalize(v.replace(/^\//,''))))
      const relative=ids.get(key(p.join(p.dirname(id),v)))
      // Relative document paths are never silently retried against the Brain root.
      let dest=wiki?(absolute||relative):v.startsWith('/')?absolute:relative
      if(!wiki&&!dest&&absolute)blocked.add(id+' → '+v)
      if(!dest&&wiki){
        const choices=(names.get(key(p.basename(v)))||[]).filter(x=>key(x).endsWith('/'+key(v)))
        if(choices.length===1)dest=choices[0]
      }
      if(dest&&dest!==id)out.add(dest)
    }
    for(const dest of out)edges.push([id,dest])
 }
 return {scope,files,nodes,edges,blocked:[...blocked]}
}
export function search(state,q){
 const query=key(q.trim()),words=query.split(/\s+/).filter(Boolean)
 if(!words.length)return []
 return state.nodes.map(n=>{
   const title=key(n.name+' '+n.heading),at=key(n.id)
   let score=title.includes(query)?30:at.includes(query)?12:0, best=0, snippet=''
   for(const w of words)if(title.includes(w))score+=4
   for(const line of state.files.get(n.id).lines){
     const l=key(line)
     const points=words.reduce((a,w)=>a+Number(l.includes(w)),0)+(l.includes(query)?5:0)
     if(points>best){
       best=points
       const i=Math.max(0,l.indexOf(words.find(w=>l.includes(w)))-50)
       snippet=(i?'…':'')+line.slice(i,i+190)+(i+190<line.length?'…':'')
     }
   }
   return {id:n.id,score:score+best,snippet}
 }).filter(r=>r.score>0).sort((a,b)=>b.score-a.score).slice(0,30)
}
