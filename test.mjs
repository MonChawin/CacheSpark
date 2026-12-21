import {convert} from './document.mjs'
import assert from 'node:assert/strict'
import {DatabaseSync} from 'node:sqlite'
import {upgrade,usage,saveRoute} from './usage.mjs'
import {identity,traceGroups,readKey,traceKey} from './identity.js'
import {parseAnswer} from './magnitude.mjs'
import fs from 'node:fs'
import path from 'node:path'
import os from 'node:os'
import {once} from 'node:events'
import {setTimeout as sleep} from 'node:timers/promises'
import {Client} from '@modelcontextprotocol/sdk/client/index.js'
import {StdioClientTransport} from '@modelcontextprotocol/sdk/client/stdio.js'

{
 const auto={kind:'codex',program:'Codex',model:'gpt-6.3-astra',source:'auto',id:'one.md'}
 const mcp={kind:'codex',source:'mcp',id:'two.md'}
 const grouped=traceGroups([mcp,auto,{...auto,id:'old.md'},{kind:'open'}])
 assert.deepEqual([...grouped.keys()],['Codex','Grok'])
 const codex=grouped.get('Codex')
 assert.equal(codex.get('').channels.get('mcp'),mcp)
 assert.equal(codex.get(auto.model).channels.get('auto'),auto)
 assert.notEqual(traceKey(auto),traceKey(mcp))
 const tagged={...auto,source:'mcp'}
 assert.notEqual(readKey(auto),readKey(tagged))
 const many=Array.from({length:500},(_,i)=>({...auto,model:'vendor/m-'+i}))
 const all=traceGroups([auto,tagged,...many,{...auto,program:'Other'}],[{...auto,last:42}],[{id:'local/test',ready:true}])
 assert.equal(all.get('Codex').size,501)
 assert.equal(all.get('Codex').get(auto.model).channels.size,2)
 assert.equal(all.get('Other').size,1)
 assert.equal(all.get('Magnitude').get('local/test').channels.size,0)
 console.log('PASS: grouped program traces, anonymous reads, independent channels and 500 model IDs')
}
const root=fs.mkdtempSync(path.join(os.tmpdir(),'cachespark-local-'))
process.env.CACHESPARK_DATA=path.join(root,'settings')
process.env.CACHESPARK_PORT='18966'
delete process.env.CACHESPARK_ROOT
delete process.env.ATLAS_ROOT
const {promptHook}=await import('./brain.mjs')
const {start}=await import('./server.mjs')
const {origin,secret}=await import('./settings.mjs')
let localCalls=0
const server=start(()=>root,async(model,q,body,valid)=>{
 localCalls++
 assert(valid())
 assert.equal(model,'test/ready')
 assert.equal(q,'rainfall gauge')
 assert.match(body,/rain gauge/)
 return localCalls===1?{error:'busy'}:{answer:'test answer'}
})
await once(server,'listening')
let key
const get=async()=>fetch(origin+'/graph',{headers:{'x-cachespark-key':secret}}).then(r=>r.json())
const post=(url,data)=>fetch(origin+url,{method:'POST',headers:{origin,'content-type':'application/json'},body:JSON.stringify({key,...data})})
async function waitFor(predicate){
 for(let n=0;n<160;n++){
   const g=await get()
   if(g.mode==='ready'&&predicate(g))return g
   await sleep(150)
 }
 throw Error('Timed out waiting for index')
}
const client=new Client({name:'cachespark-test',version:'1'})
async function test(){
 const reply=(content,finish_reason='stop')=>parseAnswer('m',{model:'m',choices:[{finish_reason,message:{content,reasoning_content:'hidden'}}]})
 assert.deepEqual(reply(null,'length'),{error:'limit'})
 assert.deepEqual(reply('  '),{error:'empty'})
 assert.deepEqual(reply('partial','length'),{answer:'partial',truncated:true})
 assert.deepEqual(reply([{type:'reasoning',text:'hidden'},{type:'text',text:'answer'}]),{answer:'answer',truncated:false})
 assert.deepEqual(parseAnswer('m',{model:'another'}),{error:'changed'})
 console.log('PASS: local model output, missing and truncated answers, model changes')
 const old=new DatabaseSync(':memory:')
 old.exec("CREATE TABLE activity(seq INTEGER PRIMARY KEY,ts INTEGER,kind TEXT,id TEXT,prev TEXT); CREATE TABLE savings(ts INTEGER,actor TEXT,original INTEGER,routed INTEGER,docs INTEGER); INSERT INTO savings VALUES(0,'codex',100,40,1)")
 upgrade(old);upgrade(old)
 for(let i=0;i<500;i++)saveRoute(old,'magnitude',{before:160,after:80,ids:['one','two']},identity('magnitude','provider/model-'+i))
 const many=usage(old)
 assert.equal(many.models.length,500)
 assert.equal(many.calls,501)
 assert.equal(many.original-many.routed,40060)
 assert.equal(many.agents.codex.calls,1)
 old.close()
 console.log('PASS: legacy migration, 500 distinct model IDs, one count per retrieval')
 assert.equal(await (await fetch(origin+'/health')).text(),'CacheSpark V3')
 for(const file of ['/','/cachespark.svg','/favicon.ico']){
   const resp=await fetch(origin+file,{headers:{origin}})
   assert.equal(resp.status,200)
   if(file==='/')assert.match(await resp.text(),/<title>CacheSpark V3<\/title>/)
   else assert.match(resp.headers.get('content-type'),/^image\//)
 }
 const first=await get()
 key=first.brainKey
 assert(first.welcome&&!first.nodes.length)
 assert.equal((await fetch(origin+'/graph')).status,403)
 assert.equal((await post('/brain',{action:'create',name:'../outside'})).status,400)
 const name='Brain ทดสอบ'
 assert((await post('/brain',{action:'create',name})).ok)
 const active=await get()
 assert.equal(active.brain,name)
 assert.equal(active.brainKey,active.vaultKey)
 assert(fs.existsSync(path.join(root,name,'.cachespark','brain.json')))
 key=active.brainKey
 const setup=await (await post('/routing',{agent:'codex'})).json()
 assert.deepEqual(setup.hook,promptHook(setup.runtime,setup.script,key))
 const sample=promptHook("D:\\Node Tools\\node.exe","D:\\Ada's folder\\auto.mjs",key,true)
 assert.equal(sample.hooks.UserPromptSubmit[0].hooks[0].command,
   "& 'D:/Node Tools/node.exe' 'D:/Ada''s folder/auto.mjs' codex "+key+" --hook")
 assert.equal((await (await post('/routing',{agent:'grok'})).json()).hook,undefined)
 console.log('PASS: scoped Codex hook template and PowerShell quoting')
 const write=(file,body)=>fs.writeFileSync(path.join(root,name,file),body)
 const note='# Cloud cover\nRainfall is measured by a rain gauge in millimetres at the weather station.'
 write('cloud.md',note);write('copy.md',note)
 write('weather.md','# Cloud cover\nRainfall is measured by a rain gauge in millimetres in the garden.')
 write('field.md','# Field guide\nA quick guide to reading the garden instruments. [[weather]]')
 write('secret.md','not indexed')
 const g=await waitFor(g=>g.nodes.length===4)
 assert.equal(g.edges.length,1)
 assert(g.topics.length>0&&g.suggestions.length>0)
 assert(g.suggestions.every(e=>!g.edges.some(([a,b])=>[a,b].includes(e.a)&&[a,b].includes(e.b))))
 assert(g.topics.every(t=>t.summary.length))
 const cards=await (await post('/cards',{})).json()
 assert(cards.some(c=>c.sources.length===2))
 console.log('PASS: blank, create, limits, watcher, links, similarity, clusters, source-preserving consolidation')
 const agent='codex'
 for(const asset of ['locale.js','appearance.js','neuron.js']){
   const response=await fetch(origin+'/'+asset,{headers:{origin}})
   assert.equal(response.status,200)
 }
 const transport=new StdioClientTransport({command:process.execPath,args:[path.resolve(import.meta.dirname,'mcp.mjs'),agent,key],env:{...process.env}})
 await client.connect(transport)
 const recall=()=>client.callTool({name:'cachespark_recall',arguments:{question:'rainfall gauge'}})
 const save=()=>client.callTool({name:'cachespark_remember',arguments:{fact:'Use the garden rain gauge to measure rainfall each morning.'}})
 const permit=async level=>assert((await post('/permission',{agent,level})).ok)
 assert((await recall()).isError)
 await permit('read')
 assert.match((await recall()).content[0].text,/rainfall/i)
 assert((await save()).isError)
 const second=new Client({name:'second-client',version:'1'})
 await second.connect(new StdioClientTransport({command:process.execPath,args:[path.resolve(import.meta.dirname,'mcp.mjs'),'grok',key],env:{...process.env}}))
 const other=()=>second.callTool({name:'cachespark_recall',arguments:{question:'garden'}})
 assert((await other()).isError)
 assert((await post('/permission',{agent:'grok',level:'read'})).ok)
 const [a,b]=await Promise.all([recall(),other()])
 assert(!a.isError&&!b.isError)
 const {history}=await get()
 for(const kind of ['codex','grok'])assert(history.some(row=>row.kind===kind))
 const {hook,question}=await import('./auto.mjs')
 const ev={cwd:path.join(root,name),hook_event_name:'UserPromptSubmit',prompt:'How is rainfall measured at the weather station?'}
 assert.equal(question('password=abc12345'),'')
 assert.deepEqual(await hook({...ev,cwd:root},agent,key),{})
 assert.deepEqual(await hook({...ev,prompt:'thanks for the work'},agent,key),{})
 assert.match((await hook(ev,agent,key)).hookSpecificOutput.additionalContext,/rain gauge/)
 const auto=await get()
 assert.equal(auto.history[0].source,'auto')
 assert.equal(auto.totals.agents.codex.calls,3)
 assert.equal(auto.totals.agents.grok.calls,1)
 assert.equal(auto.totals.days[0].codex.calls,3)
 assert.equal((await post('/recall',{id:'cloud.md',agent,source:'full'})).status,403)
 // Async subprocess: the local HTTP service runs in this process.
 const {promisify}=await import('node:util')
 const exec=promisify((await import('node:child_process')).execFile)
 const runFull=id=>exec(process.execPath,[path.join(import.meta.dirname,'auto.mjs'),agent,key,'--full',id],{cwd:ev.cwd,windowsHide:true})
 await assert.rejects(runFull('../outside.md'))
 await assert.rejects(runFull('secret.md'))
 const full=await runFull('cloud.md')
 assert.equal(full.stdout,'--- cloud.md ---\n'+note)
 const check=await get()
 assert.equal(check.history[0].source,'full')
 assert.equal(check.totals.full,1)
 assert.equal(check.totals.calls,4)
 await post('/context',{q:'rainfall gauge'})
 const counted=await get()
 assert.equal(counted.totals.preview.calls,1)
 assert.equal(counted.totals.calls,4)
 console.log('PASS: automatic MCP hook, scope, full vs routed reads, preview isolation, daily agent totals')
 const tagged=(model,program)=>client.callTool({name:'cachespark_recall',arguments:{question:'rainfall gauge'},
   _meta:{'cachespark/model':model,'cachespark/program':program}})
 const id='lab/vendor/Custom-4096:Q6'
 await tagged(id,'Editor A')
 await tagged(id,'Editor B')
 await tagged('__proto__','Agent C')
 const taggedGraph=await get()
 assert.equal(taggedGraph.totals.models.find(m=>m.model===id).calls,2)
 assert.equal(taggedGraph.totals.traces.filter(t=>t.model===id).length,2)
 assert.equal(taggedGraph.history[0].program,'Agent C')
 assert.equal(taggedGraph.history[0].model,'__proto__')
 assert.equal(taggedGraph.totals.calls,7)
 assert(!(await post('/permission',{agent:'magnitude',level:'write'})).ok)
 const direct=()=>fetch(origin+'/magnitude',{method:'POST',headers:{origin,'content-type':'application/json','sec-fetch-site':'same-origin'},
   body:JSON.stringify({key,action:'ask',q:'rainfall gauge',model:'test/ready'})})
 assert.equal((await direct()).status,403)
 assert.equal(localCalls,0)
 await post('/permission',{agent:'magnitude',level:'read'})
 assert.equal((await (await direct()).json()).error,'busy')
 assert.equal((await get()).totals.calls,7)
 assert.equal((await (await direct()).json()).answer,'test answer')
 const localGraph=await get()
 assert.equal(localGraph.history[0].source,'direct')
 assert.equal(localGraph.history[0].model,'test/ready')
 assert.equal(localGraph.totals.agents.magnitude.calls,1)
 await post('/permission',{agent:'magnitude',level:'off'})
 assert.equal((await direct()).status,403)
 assert.equal(localCalls,2)
 console.log('PASS: arbitrary model IDs, distinct programs and read-only Magnitude')
 await second.close()
 console.log('PASS: two concurrent MCP clients, independent permissions, both traces')
 assert.deepEqual(convert('<base href="https://example.org/"><a href="cloud.md">Remote</a>').links,[])
 assert.deepEqual(convert('<a href="field.md" hidden>Hidden</a>').links,[])
 const html='<h1 onclick="bad()">Weather</h1><script>bad()</script><style>bad()</style><p hidden>bad()</p><form>bad()</form><img src="https://invalid.example/track"><p>Calibrate the hygrometer every 27 days using the reference instrument.</p><a href="cloud.md?track=bad">Cloud data</a><a href="cloud.md#top">Again</a><a href="https://invalid.example/weather.md">Remote</a><a href="secret.md">Excluded</a>'
 write('run.html',html)
 write('alone.htm','<p>Standalone note without any explicit internal links.</p>')
 write('field.md','# Field guide\n[[weather]] [Report](run.html#weather)')
 const run=await waitFor(g=>g.nodes.length===6&&g.edges.length===3)
 assert(run.edges.some(([a,b])=>a==='run.html'&&b==='cloud.md'))
 assert(run.edges.some(([a,b])=>a==='field.md'&&b==='run.html'))
 assert(!run.edges.flat().includes('alone.htm'))
 const doc=await (await post('/document',{id:'run.html'})).json()
 assert.doesNotMatch(doc.html,/bad\(|<script|onclick|invalid.example/)
 assert.doesNotMatch(doc.markdown,/bad\(|track=/)
 assert.match(doc.markdown,/^# Weather/)
 assert(doc.agent<doc.source)
 const q='How often do we calibrate the hygrometer?'
 const preview=await (await post('/context',{q})).json()
 const answer=await client.callTool({name:'cachespark_recall',arguments:{question:q}})
 assert.equal(answer.content[0].text,preview.body)
 assert.match(preview.body,/27 days/)
 assert.equal(fs.readFileSync(path.join(root,name,'run.html'),'utf8'),html)
 assert(!fs.existsSync(path.join(root,name,'run.md')))
 write('run.html','<h1>Updated</h1><a href="alone.htm">New link</a>')
 await waitFor(g=>g.edges.some(([a,b])=>a==='run.html'&&b==='alone.htm')&&g.edges.length===3)
 for(const id of ['run.html','alone.htm'])fs.unlinkSync(path.join(root,name,id))
 await waitFor(g=>g.nodes.length===4&&g.edges.length===1)
 console.log('PASS: live HTML create/update/delete, mixed links, orphan, safe reader, original preserved, preview equals stdio')
 await permit('write')
 const item=JSON.parse((await save()).content[0].text)
 assert(item.created)
 assert(!JSON.parse((await save()).content[0].text).created)
 await waitFor(g=>g.nodes.length===5)
 await permit('off')
 await assert.rejects(runFull('cloud.md'))
 assert((await save()).isError)
 assert((await post('/forget',{id:item.id})).ok)
 await waitFor(g=>g.nodes.length===4)
 assert.equal(fs.readFileSync(path.join(root,name,'cloud.md'),'utf8'),note)
 await permit('read')
 assert((await post('/brain',{action:'home'})).ok)
 assert((await recall()).isError)
 assert.deepEqual((await get()).permissions,{})
 await multi()
 console.log('PASS: real stdio MCP, denied/read/write/revoke, dedup, forget, unchanged Markdown, cross-Brain isolation')
}
try{await test();await client.close();process.exit(0)}
catch(e){console.error(e);await client.close();process.exit(1)}
async function multi(){
 const visible=(await get()).brainKey
 const bridge=path.resolve(import.meta.dirname,'plugins/cachespark/bridge.mjs')
 const {spawn}=await import('node:child_process')
 const A=path.join(root,'project A'),B=path.join(root,'project B')
 const headers={'content-type':'application/json','x-cachespark-key':secret}
 const req=(url,data,ui=false)=>fetch(origin+url,{method:'POST',headers:ui?{'content-type':'application/json',origin,'sec-fetch-site':'same-origin'}:headers,body:JSON.stringify(data)})
 const connect=data=>req('/connect',data,true)
 const status=cwd=>req('/project',{action:'status',cwd}).then(r=>r.json())
 const ask=(cwd,session_id,prompt='What is the maximum attachment size?')=>new Promise((resolve,reject)=>{
   const p=spawn(process.execPath,[bridge,'--hook'],{cwd,windowsHide:true})
   let body=''
   p.stdout.on('data',d=>body+=d)
   p.on('error',reject)
   p.on('close',code=>code?reject(Error('hook')):resolve(body.trim()))
   p.stdin.end(JSON.stringify({hook_event_name:'UserPromptSubmit',cwd,session_id,prompt}))
 })
 const nav={'sec-fetch-site':'cross-site','sec-fetch-mode':'navigate','sec-fetch-dest':'document'}
 assert.equal((await fetch(origin+'/graph',{headers:nav})).status,403)
 const unlinked=path.join(root,'unlinked')
 fs.mkdirSync(unlinked)
 const prompt=JSON.parse(await ask(unlinked,'thread-new'))
 assert.match(prompt.systemMessage,/#connect=/)
 const invitation=await status(unlinked)
 assert((await connect({action:'cancel',ticket:invitation.ticket})).ok)
 assert.equal(await ask(unlinked,'thread-new'),'{}')
 assert(!fs.existsSync(path.join(unlinked,'.cachespark')))
 const sid='thread-one',sid2='thread-two'
 for(const [folder,num] of [[A,74],[B,29]]){
   fs.mkdirSync(folder)
   fs.writeFileSync(path.join(folder,'rule.md'),'Maximum attachment size is '+num+' megabytes for the entire message.')
   const {ticket}=await status(folder)
   assert(ticket)
   assert(!fs.existsSync(path.join(folder,'.cachespark')))
   assert(!(await req('/connect',{ticket,action:'connect'})).ok)
   assert.equal((await (await connect({action:'preview',ticket})).json()).root,folder)
   assert((await connect({action:'connect',ticket})).ok)
   assert(!(await connect({action:'connect',ticket})).ok)
 }
 const [x,y]=await Promise.all([ask(A,sid),ask(B,sid2)])
 assert.match(x,/74 megabytes/);assert.doesNotMatch(x,/29 megabytes/)
 assert.match(y,/29 megabytes/);assert.doesNotMatch(y,/74 megabytes/)
 assert.equal((await get()).brainKey,visible)
 const mcp=new Client({name:'test-project',version:'1'})
 await mcp.connect(new StdioClientTransport({command:process.execPath,args:[bridge],env:{...process.env}}))
 const tool=(threadId,args={})=>mcp.callTool({name:'cachespark_project_recall',arguments:{question:'attachment size',...args},_meta:{threadId}})
 assert.match((await tool(sid)).content[0].text,/74 megabytes/)
 assert.match((await tool(sid2)).content[0].text,/29 megabytes/)
 assert((await tool(sid,{cwd:B})).isError)
 assert((await tool('not-bound')).isError)
 assert.equal(await ask(A,sid,'skip recall attachment size'),'{}')
 fs.writeFileSync(path.join(B,'rule.md'),'Maximum attachment size is 88 megabytes for this message.')
 assert.match((await tool(sid2)).content[0].text,/88 megabytes/)
 const nested=path.join(A,'nested')
 fs.mkdirSync(nested)
 assert.equal((await status(nested)).key,(await status(A)).key)
 fs.mkdirSync(path.join(nested,'.git'))
 fs.writeFileSync(path.join(nested,'rule.md'),'Maximum attachment size is 999 megabytes for this message.')
 assert((await status(nested)).ticket)
 assert.doesNotMatch(await ask(A,sid),/999 megabytes/)
 assert((await connect({action:'unlink',id:(await status(A)).key})).ok)
 assert((await tool(sid)).isError)
 assert.match((await tool(sid2)).content[0].text,/88 megabytes/)
 await mcp.close()
 console.log('PASS: per-thread plugin MCP + AUTO, consent, two simultaneous projects, live edit, nested repo, unbound, revoke')
}
