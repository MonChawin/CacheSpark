import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import os from 'node:os'
import {once} from 'node:events'
import {setTimeout as sleep} from 'node:timers/promises'
import {Client} from '@modelcontextprotocol/sdk/client/index.js'
import {StdioClientTransport} from '@modelcontextprotocol/sdk/client/stdio.js'

const root=fs.mkdtempSync(path.join(os.tmpdir(),'cachespark-local-'))
process.env.CACHESPARK_DATA=path.join(root,'settings')
process.env.CACHESPARK_PORT='18966'
delete process.env.CACHESPARK_ROOT
delete process.env.ATLAS_ROOT
const {start}=await import('./server.mjs')
const {origin,secret}=await import('./settings.mjs')
const server=start(()=>root)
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
 await second.close()
 console.log('PASS: two concurrent MCP clients, independent permissions, both traces')
 await permit('write')
 const item=JSON.parse((await save()).content[0].text)
 assert(item.created)
 assert(!JSON.parse((await save()).content[0].text).created)
 await waitFor(g=>g.nodes.length===5)
 await permit('off')
 assert((await save()).isError)
 assert((await post('/forget',{id:item.id})).ok)
 await waitFor(g=>g.nodes.length===4)
 assert.equal(fs.readFileSync(path.join(root,name,'cloud.md'),'utf8'),note)
 await permit('read')
 assert((await post('/brain',{action:'home'})).ok)
 assert((await recall()).isError)
 assert.deepEqual((await get()).permissions,{})
 console.log('PASS: real stdio MCP, denied/read/write/revoke, dedup, forget, unchanged Markdown, cross-Brain isolation')
}
try{await test();await client.close();process.exit(0)}
catch(e){console.error(e);await client.close();process.exit(1)}
