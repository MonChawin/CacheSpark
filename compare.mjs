import assert from 'node:assert/strict'
import path from 'node:path'
import fs from 'node:fs'
import os from 'node:os'
import {DatabaseSync} from 'node:sqlite'
import {prepare,consolidate,route} from './memory.mjs'
import {semanticIndex} from './semantics.mjs'

// Isolate settings and database from the active Brain.
process.env.CACHESPARK_DATA=fs.mkdtempSync(path.join(os.tmpdir(),'cachespark-compare-'))
const {scan}=await import('./indexer.mjs')
const state=scan(new Map(),path.join(import.meta.dirname,'examples','Signal'))
const db=new DatabaseSync(':memory:')
const mdEdges=state.edges.filter(pair=>pair.every(id=>id.endsWith('.md')))
assert.equal(mdEdges.length,1)
assert.deepEqual(state.edges.map(p=>p.join(' → ')).sort(),[
 'Release.md → Support.md','Release.md → Upload.html','Upload.html → checks/Network.htm','checks/Network.htm → Support.md'
])
console.log('Signal: 2 Markdown files, 1 link →',state.nodes.length,'documents,',state.edges.length,'resolved links')
const chunks=prepare(state,consolidate(db,state))
const sem=await semanticIndex(db,state)
assert(sem,'Run npm run model before comparing')
const cases=[
 ['How many upload retries are allowed after a timeout?',/3 times, reusing the original idempotency key/],
 ['What is the maximum attachment size?',/Maximum attachment size.*24 MiB/],
 ['Where do pending items stay when the device goes offline?',/local queue until connectivity returns/],
 ['How quickly should urgent reports be escalated?',/on-call engineer within 15 minutes/]
]
const rows=[]
for(const [q,fact] of cases){
 const r=await route(state,chunks,sem,q)
 assert.match(r.body,fact,q)
 assert(r.after<=r.budget)
 rows.push({question:q,source:r.before,markdown:r.agentTokens,mcp:r.after,files:r.ids.join(', ')})
}
console.table(rows)
const total=k=>rows.reduce((sum,r)=>sum+r[k],0)
const savings=(a,b)=>((1-total(b)/total(a))*100).toFixed(1)+'%'
console.log('Tokens per retrieval, summed:',total('source'),'→',total('markdown'),'→',total('mcp'))
console.log('Source → MD:',savings('source','markdown'),'Source → MCP:',savings('source','mcp'),'MD → MCP:',savings('markdown','mcp'))
console.log('Expected excerpts present:',rows.length,'/',cases.length)
db.close()
