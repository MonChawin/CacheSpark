import {sessionFolder,identify,review,projects,background,connected,link,disconnect} from './projects.mjs'
import {upgrade,usage,saveRoute} from './usage.mjs'
import {identity,connectors} from './identity.js'
import {discover,complete} from './magnitude.mjs'
import {documentPath,reader} from './document.mjs'
import http from 'node:http'
import {solve} from './physics.mjs'
import {semanticIndex} from './semantics.mjs'
import {tokens,route,prepare,consolidate,strength} from './memory.mjs'
import {measure} from './benchmark.mjs'
import fs from 'node:fs'
import path from 'node:path'
import {DatabaseSync} from 'node:sqlite'
import {watch} from 'chokidar'
import {scan,search,allowed} from './indexer.mjs'
import {initBrain,pick,promptHook} from './brain.mjs'
import {home,initial,empty,save,port,secret} from './settings.mjs'
import {organize,combine,addNotes,initNotes,remember} from './organize.mjs'
const dir=import.meta.dirname,host='127.0.0.1:'+port
const first=fs.existsSync(initial)&&fs.statSync(initial).isDirectory()?initial:empty
let {base,brain,brainKey}=initBrain(first),watcher,picking=false,topics=[]
const agents=Object.keys(connectors)
let localJob=null
function permissions(){
 return Object.fromEntries(db.prepare('SELECT * FROM permissions').all().map(r=>[r.agent,r.level]))
}
function can(agent,write=false){
 const level=permissions()[agent]
 return level==='write'||(!write&&level==='read')
}
let db,insert
function openDatabase(){
 db?.close()
 db=new DatabaseSync(path.join(home,brainKey+'.sqlite'))
 initNotes(db)
db.exec('CREATE TABLE IF NOT EXISTS activity (seq INTEGER PRIMARY KEY AUTOINCREMENT, ts INTEGER, kind TEXT, id TEXT, prev TEXT)')
upgrade(db)
insert=db.prepare('INSERT INTO activity(ts,kind,id,prev,source,model,program) VALUES(?,?,?,?,?,?,?)')
}
openDatabase()
function history(){return db.prepare('SELECT * FROM activity ORDER BY seq DESC LIMIT 60').all()}
let state=addNotes(db,scan(new Map(),base)),timer,sem,chunks,cards,stats=[],mode='loading',generation=0
function weights(){return strength(db.prepare('SELECT * FROM activity ORDER BY seq DESC LIMIT 300').all())}
function totals(){return usage(db)}
function intelligence(){
 return {brainKey,vaultKey:brainKey,linked:connected(brainKey),mode,topics,permissions:permissions(),suggestions:sem?.suggestions||[],cardCount:cards.length,stats,totals:totals(),blocked:state.blocked}
}
async function rebuild(){
 const turn=++generation
 sem=null;topics=[];mode='loading';stats=[]
 state.positions=solve(state)
 const originals=consolidate(db,state)
 cards=combine(state,originals);chunks=prepare(state,originals)
 try{
   const vectors=await semanticIndex(db,state,()=>turn===generation)
   if(turn!==generation)return
   sem=vectors;mode='ready'
   topics=organize(state,sem,originals)
   if(state.scope.tests?.length){
     publish('intelligence',intelligence())
     const results=await measure(state,chunks,sem,state.scope.tests)
     if(turn!==generation)return
     stats=results
   }
 }catch(err){if(turn!==generation)return;mode=sem?'benchmark-error':'offline';console.error(err.message)}
 publish('intelligence',intelligence())
}
const clients=new Set()
function record(kind,id,prev='',source='local',who={}){
  insert.run(Date.now(),kind,id,prev,source,who.model||'',who.program||'')
  db.exec('DELETE FROM activity WHERE seq <= (SELECT MAX(seq)-300 FROM activity)')
}
function snapshot(){return {...intelligence(),weights:weights(),brain,vault:brain,brainKey,positions:state.positions,welcome:base===empty,home:base===first,nodes:state.nodes,edges:state.edges,history:history()}}
function event(type,data){return 'event: '+type+'\ndata: '+JSON.stringify(data)+'\n\n'}
function publish(type,data){const msg=event(type,data);for(const c of clients)c.write(msg)}
function update(){
 const old=state.files,next=addNotes(db,scan(old,base),old),removed=new Set([...old.keys()].filter(id=>!next.files.has(id)))
 const changes=[]
 for(const [id,f] of next.files){
   if(old.get(id)===f)continue
   const prev=!old.has(id)&&f.ino?[...removed].find(x=>old.get(x).ino===f.ino):null
   if(prev)removed.delete(prev)
   changes.push({kind:prev?'move':old.has(id)?'edit':'add',id,prev})
 }
 for(const id of removed)changes.push({kind:'delete',id})
 if(!changes.length)return
 state=next
 rebuild()
 for(const c of changes)record(c.kind,c.id,c.prev||'')
 publish('graph',{...snapshot(),changes})
}
const staticFiles={'/locale.js':'locale.js','/appearance.js':'appearance.js','/':'index.html','/cachespark.svg':'cachespark.svg','/favicon.ico':'CacheSpark.ico','/insights.js':'insights.js','/screen.css':'screen.css','/main.js':'main.js','/neuron.js':'neuron.js','/three.module.js':'node_modules/three/build/three.module.js','/three.core.js':'node_modules/three/build/three.core.js','/controls.js':'node_modules/three/examples/jsm/controls/OrbitControls.js','/icons.js':'node_modules/lucide/dist/umd/lucide.min.js'}
staticFiles['/identity.js']='identity.js'
const server=http.createServer(async(req,res)=>{
 const fail=(n=404)=>{res.writeHead(n);res.end()}
 res.setHeader('Cache-Control','no-store')
 res.setHeader('Content-Security-Policy',"default-src 'self'; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; media-src 'self' blob:; frame-ancestors 'none'; object-src 'none'; base-uri 'none'")
 const browser=!!req.headers['sec-fetch-site']||!!req.headers.origin
 const local=!browser&&req.headers['x-cachespark-key']===secret
 const landing=req.method==='GET'&&req.url==='/'&&req.headers['sec-fetch-mode']==='navigate'&&req.headers['sec-fetch-dest']==='document'
 if(req.headers.host!==host||(req.headers.origin&&req.headers.origin!=='http://'+host)||(!landing&&req.headers['sec-fetch-site']==='cross-site'))return fail(403)
 const url=req.url.split('?')[0]
 if(url==='/health')return res.end('CacheSpark V3')
 if(!local&&!landing&&!['same-origin','none'].includes(req.headers['sec-fetch-site'])&&req.headers.origin!=='http://'+host)return fail(403)
 if(!local&&['/events','/graph'].includes(url)&&req.headers['sec-fetch-site']!=='same-origin')return fail(403)
 if(req.method==='POST'&&!local&&req.headers.origin!=='http://'+host)return fail(403)
 const json=x=>{res.writeHead(200,{'Content-Type':'application/json; charset=utf-8'});res.end(JSON.stringify(x))}
 try{
  if(req.method==='GET'){
    if(url==='/events'){
      res.writeHead(200,{'Content-Type':'text/event-stream','Connection':'keep-alive'})
      res.write(event('graph',snapshot()));clients.add(res);res.on('close',()=>clients.delete(res));return
    }
    if(url==='/graph')return json(snapshot())
    if(!Object.hasOwn(staticFiles,url))return fail()
    const bytes=fs.readFileSync(path.join(dir,staticFiles[url]))
    if(url==='/favicon.ico')res.setHeader('Content-Type','image/x-icon')
    else if(url==='/cachespark.svg')res.setHeader('Content-Type','image/svg+xml')
    else res.setHeader('Content-Type',(url==='/'?'text/html':url.endsWith('css')?'text/css':'text/javascript')+'; charset=utf-8')
    res.end(bytes);return
  }
  if(req.method!=='POST'||req.headers['content-type']!=='application/json')return fail(403)
  let raw=''
  req.setEncoding('utf8')
  for await(const part of req){raw+=part;if(raw.length>4096)return fail(413)}
  let {q,id,log,agent,key,action,name,level,text,source,cwd,ticket,session,model,program}=JSON.parse(raw)
  const direct=url==='/magnitude'&&!local&&req.headers['sec-fetch-site']==='same-origin'
  if(url==='/project'&&local){
    if(action==='bind'){
      sessionFolder(session,cwd,identity('codex',model).model)
      return json({ok:true})
    }
    if(session){
      const binding=sessionFolder(session)
      cwd=binding.root
      model=model||binding.model
    }
    if(['auto','status'].includes(action)){
      const status=identify(cwd,action)
      if(status.key!==brainKey)status.legacy=false
      return json(status)
    }
    if(action!=='recall'||!key||identify(cwd,'recall').key!==key||
      !['auto','mcp'].includes(source)||typeof q!=='string'||q.trim().length<2||q.length>300)return fail(403)
    if(key!==brainKey)return json(await background(key,q.trim(),source,identity('codex',model,program)))
    agent='codex'
  }
  if(url==='/connect'&&!local&&req.headers['sec-fetch-site']==='same-origin'){
    if(action==='list')return json(projects())
    if(action==='unlink'){
      disconnect(id)
      publish('intelligence',intelligence())
      return json({ok:true})
    }
    if(action==='link'&&key!==brainKey)return fail(409)
    const result=action==='link'?link(base):review(ticket,action)
    if(result.ok){
      if(action==='connect'&&!picking)update()
      publish('intelligence',intelligence())
    }
    return json(result)
  }
  if(key!==brainKey)return fail(409)
  if(direct){
    if(action==='list')return json({models:await discover().catch(()=>[])})
    if(action!=='ask'||!can('magnitude')||!identity('magnitude',model).model)return fail(403)
    if(localJob)return json({error:'busy'})
    agent='magnitude';program='Magnitude'
  }
  if(url==='/routing'&&!local&&agents.includes(agent)&&agent!=='magnitude'){
    const runtime=process.execPath,script=path.join(dir,'auto.mjs')
    return json({runtime,script,server:path.join(dir,'mcp.mjs'),key:brainKey,
      hook:agent==='codex'?promptHook(runtime,script,brainKey):undefined})
  }
  if(url==='/client'&&!local&&agents.includes(agent)){
    return json({mcpServers:{['cachespark-'+agent]:{command:process.execPath,args:[path.join(dir,'mcp.mjs'),agent,brainKey]}}})
  }
  if(url==='/permission'&&!local&&agents.includes(agent)&&['off','read','write'].includes(level)){
    if(agent==='magnitude'&&level==='write')return fail(403)
    if(agent==='magnitude'&&level==='off')localJob?.abort()
    if(agent==='codex'&&level==='off'&&connected(key))disconnect(key)
    db.prepare('INSERT OR REPLACE INTO permissions VALUES(?,?)').run(agent,level)
    publish('intelligence',intelligence())
    return json({ok:true})
  }
  if(url==='/remember'&&local&&can(agent,true)&&typeof text==='string'){
    const saved=remember(db,text,agent)
    if(saved.created)update()
    return json(saved)
  }
  if(url==='/forget'&&!local&&state.nodes.some(n=>n.id===id&&n.agent)){
    db.prepare('DELETE FROM notes WHERE id=?').run(id)
    db.prepare('DELETE FROM activity WHERE id=?').run(id)
    update()
    return json({ok:true})
  }
  if(url==='/recall'){
    if(!local||!can(agent))return fail(403)
    if(req.headers.origin||req.headers['sec-fetch-site']||key!==brainKey||!agents.includes(agent)||!state.files.has(id))return fail(403)
    const full=source==='full'&&/\.md$/i.test(id)
    if(full){
      const size=tokens('--- '+id+' ---\n'+state.files.get(id).raw)
      const who=identity(agent,model,program)
      db.prepare('INSERT INTO full_reads(ts,actor,size,model,program) VALUES(?,?,?,?,?)').run(Date.now(),agent,size,who.model,who.program)
    }
    record(agent,id,'',full?'full':'legacy',identity(agent,model,program))
    if(full)publish('intelligence',intelligence())
    const items=history()
    publish('recall',{brainKey,vaultKey:brainKey,entry:items[0],history:items,weights:weights()})
    return json({ok:true})
  }
  if(url==='/brain'||url==='/vault'){
    if(req.headers.origin!=='http://'+host||picking||key!==brainKey||!['open','create','home'].includes(action))return fail(403)
    if(action==='create'&&(!name||typeof name!=='string'))return fail(400)
    picking=true
    try{
      const selected=action==='home'?first:await chooseFolder(action==='create')
      if(!selected)return json({cancelled:true})
      const info=initBrain(selected,action==='create'?name:'')
      const next=scan(new Map(),info.base)
      clearTimeout(timer)
      await watcher.close()
      localJob?.abort()
      base=info.base;brain=info.brain;brainKey=info.brainKey;state=next
      save('last.json',{root:base})
      openDatabase()
      addNotes(db,state)
      rebuild()
      observe()
      publish('graph',snapshot())
      return json({ok:true})
    }finally{picking=false}
  }
  if(url==='/cards')return json(cards)
  if((direct||url==='/context'||(url==='/project'&&local))&&typeof q==='string'&&q.trim().length>1&&q.length<=300){
    const client=local||direct
    const who=client?identity(agent,model,program):{model:'',program:''}
    if(client&&!can(agent))return fail(403)
    const turn=generation
    const result=await route(state,chunks,sem,q.trim())
    if(turn!==generation||key!==brainKey||(client&&!can(agent))||(url==='/project'&&!connected(key)))return fail(409)
    if(result.ids.length){
      if(direct){
        if(localJob)return json({error:'busy'})
        const job=localJob=new AbortController()
        res.once('close',()=>job.abort())
        const valid=()=>!job.signal.aborted&&key===brainKey&&turn===generation&&can('magnitude')
        try{
          const response=await askLocal(who.model,q.trim(),result.body,valid,job.signal)
          if(!valid())return json({error:'changed'})
          if(response.error)return json({error:response.error,status:response.status})
          result.answer=response.answer
          result.truncated=!!response.truncated
        }catch(err){return json({error:err.name==='TimeoutError'?'timeout':job.signal.aborted?'changed':'offline'})}finally{localJob=null}
      }
      saveRoute(db,client?agent:'preview',result,who)
      if(client)for(const id of result.ids){
        record(agent,id,'',direct?'direct':source==='auto'?'auto':source==='mcp'?'mcp':'route',who)
        const items=history()
        publish('recall',{brainKey,vaultKey:brainKey,entry:items[0],history:items,weights:weights()})
      }
      publish('intelligence',intelligence())
    }
    return json(result)
  }
  if(url==='/search'&&typeof q==='string')return json(search(state,q.slice(0,100)))
  if((url==='/note'||(url==='/document'&&!local))&&state.files.has(id)){
    if(log){record('open',id);publish('timeline',history());publish('weights',weights())}
    if(url==='/document'){
      const f=state.files.get(id),markdown=f.markdown??f.raw
      return json({html:reader(f),markdown,source:tokens(f.raw),agent:tokens(markdown)})
    }
    return json(id.startsWith('.memory/')?state.files.get(id).lines:state.files.get(id).lines.slice(0,5).map(x=>x.slice(0,220)))
  }
  fail()
 }catch{fail(400)}
})
function observe(){
 const scope=state.scope
 watcher=watch(base,{ignoreInitial:true,followSymlinks:false,ignored:(s,stat)=>{
   const rel=path.relative(base,s).replaceAll('\\','/')
   return !!rel&&(!allowed(rel,scope)||(stat?.isDirectory()&&!allowed(rel+'/check.md',scope))||(stat?.isFile()&&!documentPath(rel)))
 }}).on('all',()=>{clearTimeout(timer);timer=setTimeout(update,180)}).on('error',()=>console.warn('watch fallback'))
}
let chooseFolder=pick,askLocal=complete
export function start(chooser=pick,localCompletion=complete){
 chooseFolder=chooser
 askLocal=localCompletion
 server.listen(port,'127.0.0.1',()=>{
   rebuild()
   observe()
   setInterval(()=>publish('weights',weights()),60000)
   setInterval(update,12000)
   setInterval(()=>{for(const c of clients)c.write(': ping\n\n')},15000)
 })
 return server
}
if(import.meta.main)start()
