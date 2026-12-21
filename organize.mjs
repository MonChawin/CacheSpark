import {createHash} from 'node:crypto'

// Greedy, bounded star clusters: every member must resemble its actual representative.
export function organize(state,sem,cards){
 const adj=new Map()
 for(const {a,b,score} of sem.similar){
   for(const [id,other] of [[a,b],[b,a]]){
     if(!adj.has(id))adj.set(id,[])
     adj.get(id).push({id:other,score})
   }
 }
 const assigned=new Set(),topics=[],byId=new Map(cards.map(c=>[c.id,c]))
 const order=[...adj].sort((a,b)=>b[1].length-a[1].length||a[0].localeCompare(b[0]))
 for(const [hub,links] of order){
   if(assigned.has(hub))continue
   const others=links.filter(l=>!assigned.has(l.id)).sort((a,b)=>b.score-a.score).slice(0,15)
   if(!others.length)continue
   const ids=[hub,...others.map(l=>l.id)]
   ids.forEach(id=>assigned.add(id))
   const bullets=new Map()
   for(const id of ids)for(const line of byId.get(id)?.bullets||[]){
     const key=line.normalize('NFC').toLowerCase().replace(/\s+/g,' ').trim()
     if(!bullets.has(key))bullets.set(key,{line,sources:[]})
     bullets.get(key).sources.push(id)
   }
   const summary=[...bullets.values()].sort((a,b)=>b.sources.length-a.sources.length).slice(0,4)
   const file=state.files.get(hub)
   topics.push({hub,title:file.heading||hub.split('/').at(-1).replace(/\.md$/,''),ids,summary})
 }
 return topics
}

// Only identical complete bodies (apart from newlines/outer whitespace) are folded.
// Near matches stay separate: even a changed number can reverse a decision.
export function combine(state,cards){
 const groups=new Map()
 for(const card of cards){
   const digest=createHash('sha256').update(state.files.get(card.id).raw.replace(/\r\n/g,'\n').trim()).digest('hex')
   if(!groups.has(digest))groups.set(digest,{...card,sources:[]})
   groups.get(digest).sources.push(card.id)
 }
 return [...groups.values()]
}
export function initNotes(db){
 db.exec('CREATE TABLE IF NOT EXISTS notes (id TEXT PRIMARY KEY, text TEXT, ts INTEGER, agent TEXT); CREATE TABLE IF NOT EXISTS permissions (agent TEXT PRIMARY KEY, level TEXT)')
}
export function addNotes(db,next,old){
 for(const row of db.prepare('SELECT * FROM notes ORDER BY ts DESC').all()){
   const heading=row.text.split('\n')[0].slice(0,72)
   const id=row.id,rev=String(row.ts)
   next.files.set(id,old?.get(id)||{id,rev,time:row.ts,heading,lines:[row.text],raw:row.text,targets:[]})
   next.nodes.push({id,name:heading,heading,group:'AI Memory',time:row.ts,agent:row.agent})
 }
 return next
}
export function remember(db,text,agent){
 text=text.normalize('NFC').trim()
 if(text.length<12||text.length>900||/bearer |password|access.token|api.key|secret|sk-|[A-Za-z0-9_+=\/-]{64,}|รหัสผ่าน/i.test(text))throw Error('Invalid note')
 const id='.memory/'+createHash('sha256').update(text).digest('hex').slice(0,24)+'.md'
 const result=db.prepare('INSERT OR IGNORE INTO notes VALUES(?,?,?,?)').run(id,text,Date.now(),agent)
 return {id,created:!!result.changes}
}
