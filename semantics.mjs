import {pipeline,env} from '@huggingface/transformers'
import path from 'node:path'
import {createHash} from 'node:crypto'
env.allowRemoteModels=false
env.localModelPath=path.join(import.meta.dirname,'models')+path.sep
let model
async function embed(texts){
 model??=pipeline('feature-extraction','cachespark',{dtype:'q8',session_options:{intraOpNumThreads:4,interOpNumThreads:1}})
 return (await (await model)(texts,{pooling:'mean',normalize:true})).tolist()
}
export function dot(a,b){
 if(!a||!b)return 0
 let s=0
 for(let i=0;i<a.length;i++)s+=a[i]*b[i]
 return s
}
function summary(f){
 return [f.heading||f.id.split('/').at(-1),...f.lines.filter(l=>l.length>5&&!l.includes('---')).slice(0,4)].join(' ').replaceAll('_',' ').slice(0,340)
}
export async function semanticIndex(db,state,valid=()=>true){
 db.exec('CREATE TABLE IF NOT EXISTS vectors(id TEXT PRIMARY KEY, digest TEXT, vec TEXT)')
 const get=db.prepare('SELECT * FROM vectors WHERE id=?'),put=db.prepare('INSERT OR REPLACE INTO vectors VALUES(?,?,?)')
 const vec=new Map(),pending=[]
 for(const f of state.files.values()){
   if(f.html&&!f.lines.length)continue
   if(/(^|\/)before\//i.test(f.id))continue
   const text=summary(f),hash=createHash('sha256').update(text).digest('hex'),old=get.get(f.id)
   if(old?.digest===hash)vec.set(f.id,JSON.parse(old.vec))
   else pending.push({id:f.id,text,hash})
 }
 for(let i=0;i<pending.length;i+=8){
   if(!valid())return
   const batch=pending.slice(i,i+8),values=await embed(batch.map(x=>x.text))
   if(!valid())return
   batch.forEach(({id,hash},j)=>{put.run(id,hash,JSON.stringify(values[j]));vec.set(id,values[j])})
 }
 for(const {id} of db.prepare('SELECT id FROM vectors').all())if(!vec.has(id))db.prepare('DELETE FROM vectors WHERE id=?').run(id)
 // Passage embeddings let Thai queries reach English rules further down the page.
 const passages=new Map(),todo=[]
 db.exec('CREATE TABLE IF NOT EXISTS passages(digest TEXT PRIMARY KEY, vec TEXT)')
 const previous=db.prepare('SELECT vec FROM passages WHERE digest=?')
 const store=db.prepare('INSERT OR REPLACE INTO passages VALUES(?,?)')
 for(const f of state.files.values()){
   if(!/^20_Wiki\//.test(f.id))continue
   for(const line of f.lines){
     if(line.length<32)continue
     const text=line.slice(0,600)
     const hash=createHash('sha256').update(text).digest('hex')
     const hit=previous.get(hash)
     if(hit)passages.set(text,JSON.parse(hit.vec))
     else todo.push({hash,text})
   }
 }
 for(let i=0;i<todo.length;i+=8){
   const batch=todo.slice(i,i+8)
   const values=await embed(batch.map(t=>t.text.slice(0,420)))
   if(!valid())return
   batch.forEach(({hash,text},j)=>{store.run(hash,JSON.stringify(values[j]));passages.set(text,values[j])})
 }
 const keep=new Set([...passages.keys()].map(t=>createHash('sha256').update(t).digest('hex')))
 for(const {digest} of db.prepare('SELECT digest FROM passages').all())if(!keep.has(digest))db.prepare('DELETE FROM passages WHERE digest=?').run(digest)
 const linked=new Set(state.edges.map(e=>e.slice().sort().join('\n')))
 const candidates=[],similar=[],degree=new Set(state.edges.flat())
 const ids=[...vec.keys()].sort()
 for(let i=0;i<ids.length;i++)for(let j=i+1;j<ids.length;j++){
   const a=ids[i],b=ids[j]
   const real=linked.has(a+'\n'+b)
   const score=dot(vec.get(a),vec.get(b))
   if(score>=.64)similar.push({a,b,score})
   if(!real&&score>=.60&&score<.992&&!/\/(AGENTS|CLAUDE)\.md$/i.test(a)&&!/\/(AGENTS|CLAUDE)\.md$/i.test(b))candidates.push({a,b,score:+score.toFixed(3),orphan:!degree.has(a)||!degree.has(b)})
 }
 const counts=new Map(),suggestions=[]
 for(const pair of candidates.sort((x,y)=>Number(y.orphan)-Number(x.orphan)||y.score-x.score)){
   if([pair.a,pair.b].some(id=>counts.get(id)>=2))continue
   suggestions.push(pair)
   for(const id of [pair.a,pair.b])counts.set(id,(counts.get(id)||0)+1)
   if(suggestions.length>=Math.max(70,ids.length))break
 }
 return {vec,passages,similar,suggestions,query:async q=>(await embed([q]))[0]}
}
