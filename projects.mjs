import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import {randomBytes} from 'node:crypto'
import {DatabaseSync} from 'node:sqlite'
import {home,empty,fingerprint,readJSON,save} from './settings.mjs'
import {initBrain} from './brain.mjs'
import {scan} from './indexer.mjs'
import {initNotes,addNotes} from './organize.mjs'
import {upgrade} from './usage.mjs'
import {prepare,consolidate,route} from './memory.mjs'

// The registry belongs to this user, not to the checkout. A marker alone grants nothing.
const registry='projects.json'
const sessions=new Map()
export function sessionFolder(session,folder){
 if(typeof session!=='string'||session.length<8||session.length>160)throw Error('Missing thread')
 if(folder!==undefined){
   sessions.delete(session)
   const root=canonical(folder)
   if(sessions.size>=512)sessions.delete(sessions.keys().next().value)
   sessions.set(session,root)
 }
 if(!sessions.has(session))throw Error('No project for thread')
 return sessions.get(session)
}
const pending=new Map()
const roots=new Map(Object.entries(readJSON(registry)))
const cache=new Map()
const declined=new Set()
function persist(){save(registry,Object.fromEntries(roots))}
function canonical(cwd){
 if(typeof cwd!=='string'||!path.isAbsolute(cwd)||cwd.startsWith('\\\\'))throw Error('Local folders only')
 const root=fs.realpathSync(cwd)
 if(root.startsWith('\\\\')||!fs.statSync(root).isDirectory()||path.dirname(root)===root||
   root===os.homedir()||root===empty||root===home)throw Error('Invalid project')
 return root
}
const marker=root=>path.join(root,'.cachespark','brain.json')
function valid(key,root){
 try{
   return !!root&&root===canonical(root)&&key===fingerprint(root)&&
     fs.lstatSync(path.dirname(marker(root))).isDirectory()&&fs.lstatSync(marker(root)).isFile()
 }catch{return false}
}
export function connected(key){return valid(key,roots.get(key))}
export function projects(){
 return [...roots].map(([id,root])=>({id,root}))
}
export function disconnect(id){
 if(roots.has(id))declined.add(roots.get(id))
 roots.delete(id);cache.delete(id);persist()
}
function resolveProject(cwd){
 const folder=canonical(cwd)
 for(let root=folder;;root=path.dirname(root)){
   const key=fingerprint(root)
   if(roots.has(key))return valid(key,root)&&roots.get(key)===root?{key,root}:{}
   if(fs.existsSync(path.join(root,'.git'))||fs.existsSync(path.dirname(marker(root)))||path.dirname(root)===root)break
 }
 return {folder}
}
function ticketFor(folder,quiet){
 if(quiet&&declined.has(folder))return {}
 const now=Date.now()
 for(const [token,p] of pending){
   if(p.until<=now)pending.delete(token)
   else if(folder===p.folder)return quiet?{}:{ticket:token}
 }
 if(pending.size>=64)pending.delete(pending.keys().next().value)
 const ticket=randomBytes(18).toString('hex')
 pending.set(ticket,{folder,until:now+900000})
 return {ticket}
}
export function review(ticket,action){
 const p=pending.get(ticket)
 if(!p||p.until<=Date.now()||canonical(p.folder)!==p.folder)throw Error('Expired')
 if(action==='preview')return {root:p.folder}
 pending.delete(ticket)
 if(action==='cancel'){declined.add(p.folder);return {ok:true}}
 if(action!=='connect')throw Error()
 return link(p.folder)
}
export function link(folder){
 const root=canonical(folder)
 const {brainKey:key}=initBrain(root)
 if(!valid(key,root))throw Error('Invalid Brain')
 const db=new DatabaseSync(path.join(home,key+'.sqlite'))
 try{
   initNotes(db)
   db.exec("CREATE TABLE IF NOT EXISTS activity (seq INTEGER PRIMARY KEY AUTOINCREMENT, ts INTEGER, kind TEXT, id TEXT, prev TEXT)")
   upgrade(db)
   db.exec("INSERT INTO permissions VALUES('codex','read') ON CONFLICT(agent) DO UPDATE SET level='read' WHERE level='off'")
 }finally{db.close()}
 declined.delete(root)
 roots.set(key,root);persist()
 for(const [token,p] of pending)if(p.folder===root)pending.delete(token)
 return {ok:true}
}
function legacy(root,key){
 try{
   const file=path.join(root,'.codex','hooks.json')
   if(!fs.lstatSync(file).isFile()||fs.realpathSync(file)!==file||fs.statSync(file).size>65536)return false
   const arr=JSON.parse(fs.readFileSync(file,'utf8')).hooks.UserPromptSubmit
   return arr.some(group=>group.hooks.some(h=>h.command?.includes('auto.mjs')&&h.command.endsWith(' codex '+key+' --hook')))
 }catch{return false}
}
export function identify(cwd,action){
 const {folder,root,key}=resolveProject(cwd)
 if(!key)return folder&&action!=='recall'?ticketFor(folder,action==='auto'):{}
 return {connected:true,key,name:path.basename(root),legacy:action==='auto'&&legacy(root,key)}
}

// Inactive Brains are read on demand. Do not switch the graph or share vectors,
// file maps, usage metrics or permissions between roots.
export async function background(key,q,source){
 const root=roots.get(key)
 if(!valid(key,root))throw Error('Unlinked')
 const db=new DatabaseSync(path.join(home,key+'.sqlite'))
 const canRead=()=>['read','write'].includes(db.prepare("SELECT level FROM permissions WHERE agent='codex'").get()?.level)
 try{
   if(!canRead())throw Error('No permission')
   const next=addNotes(db,scan(cache.get(key),root))
   cache.delete(key)
   cache.set(key,next.files)
   if(cache.size>3)cache.delete(cache.keys().next().value)
   const chunks=prepare(next,consolidate(db,next))
   const result=await route(next,chunks,null,q)
   if(!connected(key)||!canRead())throw Error('Revoked')
   if(result.ids.length){
     db.prepare("INSERT INTO savings VALUES(?,'codex',?,?,?)").run(Date.now(),result.before,result.after,result.ids.length)
     const insert=db.prepare("INSERT INTO activity(ts,kind,id,prev,source) VALUES(?,'codex',?,'',?)")
     for(const id of result.ids)insert.run(Date.now(),id,source)
     db.exec('DELETE FROM activity WHERE seq <= (SELECT MAX(seq)-300 FROM activity)')
   }
   return result
 }finally{db.close()}
}
