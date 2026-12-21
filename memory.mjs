import {encode} from 'gpt-tokenizer/encoding/o200k_base'
import {dot} from './semantics.mjs'
export const tokens=s=>encode(s).length
const segmenter=new Intl.Segmenter('th',{granularity:'word'})
function words(q,terms=[]){
 const set=new Set([...segmenter.segment(q.toLowerCase())].filter(x=>x.isWordLike&&x.segment.length>=2&&!/^(และ|ได้|ของ|อย่างไร|การ|กับ|ใน|หรือ|the|for|from|and|how|what|is|to)$/.test(x.segment)).map(x=>x.segment))
 for(const [en,...aliases] of terms.map(t=>t.split(' ')))if(aliases.some(w=>q.includes(w)))set.add(en)
 return [...set].slice(0,32)
}
export function digest(file){
 const lines=file.lines.filter(x=>x.length>=12&&!x.includes('---')&&!x.includes('http'))
 const weight=x=>Number(/ผ่าน|แก้|สรุป|บันทึก|verify|verified|test|fixed|complete|approved|ห้าม|ข้อจำกัด|ต้อง|refund|only|preserve|must/i.test(x))*2+Number(/\d/.test(x))
 return [...new Set(lines)].sort((a,b)=>weight(b)-weight(a)).slice(0,3).map(l=>l.length>380?l.slice(0,380)+'…':l)
}
export function consolidate(db,state){
 db.exec('CREATE TABLE IF NOT EXISTS memory(id TEXT PRIMARY KEY, rev TEXT, bullets TEXT, updated INTEGER); CREATE TABLE IF NOT EXISTS savings(ts INTEGER, actor TEXT, original INTEGER, routed INTEGER, docs INTEGER)')
 const get=db.prepare('SELECT rev,bullets FROM memory WHERE id=?')
 const put=db.prepare('INSERT OR REPLACE INTO memory VALUES(?,?,?,?)')
 const cards=[]
 for(const f of state.files.values()){
   if(/(^|\/)before\//i.test(f.id))continue
   const old=get.get(f.id),bullets=old?.rev===f.rev?JSON.parse(old.bullets):digest(f)
   if(old?.rev!==f.rev)put.run(f.id,f.rev,JSON.stringify(bullets),Date.now())
   if(bullets.length)cards.push({id:f.id,bullets,time:f.time})
 }
 for(const {id} of db.prepare('SELECT id FROM memory').all())if(!state.files.has(id))db.prepare('DELETE FROM memory WHERE id=?').run(id)
 return cards.sort((a,b)=>b.time-a.time)
}
function parts(f){
 if(f.chunks)return f.chunks
 const chunks=[]
 let heading=''
 for(const l of f.lines){
   if(l.length<32){heading=l;continue}
   for(let i=0;i<l.length;i+=600)chunks.push({text:l.slice(i,i+600),heading})
 }
 if(!chunks.length&&f.lines.length)chunks.push({text:f.lines.join(' ').slice(0,500),heading:''})
 return f.chunks=chunks
}
export function prepare(state,cards){
 const chunks=[],highlights=new Set(cards.flatMap(c=>c.bullets))
 for(const f of state.files.values()){
   if(/(^|\/)before\/|^(AGENTS|CLAUDE)\.md$/i.test(f.id))continue
   for(const p of parts(f)){
     chunks.push({...p,id:f.id,source:(f.id+' '+f.heading).toLowerCase(),lower:p.text.toLowerCase(),boost:(/^20_Wiki\//.test(f.id)?1.55:/^(00_Product|01_Design|02_Tech)\//.test(f.id)?1.2:/^(HANDOFF|03_Build)/.test(f.id)?.74:1)*(highlights.has(p.text)?1.08:1)})
   }
 }
 return chunks
}
export async function route(state,chunks,sem,q,budget=1000){
 const keys=words(q,state.scope?.terms),query=sem?await sem.query(q):null
 const relevance=new Map()
 if(query)for(const [id,v] of sem.vec)relevance.set(id,Math.max(0,dot(v,query)))
 const weights=keys.map(k=>Math.log(1+chunks.length/(3+chunks.reduce((s,x)=>s+Number(x.lower.includes(k)),0))))
 const ranked=[]
 for(const p of chunks){
   let value=0,hits=0
   for(let i=0;i<keys.length;i++){
     const k=keys[i],w=weights[i]
     if(p.lower.includes(k)){value+=w;hits++}
     if(p.heading.toLowerCase().includes(k))value+=.26*w
     if(p.source.includes(k))value+=.28*w
   }
   const passage=query?Math.max(0,dot(query,sem.passages.get(p.text))):0
   const semantic=Math.max(relevance.get(p.id)||0,passage)
   if(!hits&&semantic<.52&&passage<.39)continue
   const score=(value*(.8+.2*Math.min(hits,6))+semantic*6+Math.max(0,passage-.2)*36)*p.boost
   ranked.push({...p,score})
 }
 ranked.sort((a,b)=>b.score-a.score)
 const chosen=new Map(),seen=new Set()
 function report(){return [...chosen].map(([id,lines])=>'--- '+id+' ---\n'+lines.join('\n')).join('\n\n')}
 for(const p of ranked.slice(0,90)){
   if(chosen.size>=3&&!chosen.has(p.id)||seen.has(p.lower)||p.score<ranked[0].score*.38)continue
   if(/^20_Wiki\//.test(ranked[0].id)&&p.id!==ranked[0].id&&p.score<ranked[0].score*.62)continue
   if(/^20_Wiki\//.test(ranked[0].id)&&!/^(20_Wiki|00_Product)\//.test(p.id)&&!/([A-Z]{2}[-_ ]?R|ตรวจ|รายงาน|เทสต์|ผลทดสอบ|ตัวอย่าง|เคส|review|test)/i.test(q))continue
   const selected=chosen.get(p.id)||[]
   if(selected.length>=4)continue
   chosen.set(p.id,[...selected,p.text])
   if(tokens(report())>budget){
     if(selected.length)chosen.set(p.id,selected);else chosen.delete(p.id)
     continue
   }
   seen.add(p.lower)
 }
 // Keep numbered conclusions together when a fix report is retrieved.
 for(const [id,selected] of chosen){
   if(!/FIX|DECISIONS|SUMMARY/i.test(id))continue
   const steps=state.files.get(id).lines.filter(l=>/^\d+[.)] /.test(l))
   if(steps.length<2||steps.length>6||!steps.some(l=>selected.includes(l)))continue
   chosen.set(id,[...new Set([...steps,...selected])])
   while(tokens(report())>budget){
     const spare=[...chosen.keys()].reverse().find(other=>other!==id&&chosen.get(other).length>1)
     if(!spare){chosen.set(id,selected);break}
     chosen.get(spare).pop()
   }
 }
 const ids=[...chosen.keys()]
 const body=report()
 const full=ids.map(id=>'--- '+id+' ---\n'+state.files.get(id).raw).join('\n\n')
 const agent=ids.map(id=>'--- '+id+' ---\n'+(state.files.get(id).markdown??state.files.get(id).raw)).join('\n\n')
 return {ids,body,agentTokens:tokens(agent),before:tokens(full),after:tokens(body),budget,model:sem?'MiniLM + keywords':'keywords'}
}
export function strength(history,now=Date.now()){
 const result=new Map()
 for(const e of history)if(['open','codex','grok','magnitude'].includes(e.kind)){
   const w=2**(-Math.max(0,now-e.ts)/(7*86400000))
   result.set(e.id,(result.get(e.id)||0)+w)
 }
 return Object.fromEntries([...result].map(([id,w])=>[id,+(1-Math.exp(-w/4)).toFixed(3)]))
}
