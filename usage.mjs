import {identity,traceKey} from './identity.js'
// Preserve old read signals as unclassified. A legacy signal alone proves no saving.
export function upgrade(db){
 if(!db.prepare('PRAGMA table_info(activity)').all().some(c=>c.name==='source')){
   db.exec("ALTER TABLE activity ADD COLUMN source TEXT NOT NULL DEFAULT 'legacy'")
 }
 db.exec('CREATE TABLE IF NOT EXISTS full_reads(ts INTEGER,actor TEXT,size INTEGER); CREATE TABLE IF NOT EXISTS savings(ts INTEGER,actor TEXT,original INTEGER,routed INTEGER,docs INTEGER)')
 for(const table of ['activity','full_reads','savings']){
   const columns=db.prepare('PRAGMA table_info('+table+')').all()
   for(const k of ['model','program'])if(!columns.some(c=>c.name===k))
     db.exec("ALTER TABLE "+table+" ADD COLUMN "+k+" TEXT NOT NULL DEFAULT ''")
 }
}
export function saveRoute(db,actor,result,who){
 db.prepare('INSERT INTO savings(ts,actor,original,routed,docs,model,program) VALUES(?,?,?,?,?,?,?)')
   .run(Date.now(),actor,result.before,result.after,result.ids.length,who.model,who.program)
}
const counts=()=>({calls:0,original:0,routed:0,full:0,fullTokens:0})
export function usage(db){
 const rows=db.prepare(`SELECT date(ts/1000,'unixepoch','localtime') day,actor,model,program,max(ts) last,
    count(*) calls,sum(original) original,sum(routed) routed,0 AS "full",0 fullTokens
    FROM savings GROUP BY day,actor,model,program
    UNION ALL SELECT date(ts/1000,'unixepoch','localtime') day,actor,model,program,max(ts),
    0,0,0,count(*),sum(size) FROM full_reads GROUP BY day,actor,model,program ORDER BY day DESC,last DESC`).all()
 const clients=()=>({codex:counts(),grok:counts(),magnitude:counts()})
 const all=counts(),preview=counts(),agents=clients(),days=new Map(),traces=new Map(),models=new Map()
 function add(bucket,row){for(const k of Object.keys(all))bucket[k]+=row[k]}
 for(const row of rows){
   if(row.actor==='preview'){add(preview,row);continue}
   if(!Object.hasOwn(agents,row.actor))continue
   if(!days.has(row.day))days.set(row.day,{day:row.day,...clients()})
   const who=identity(row.actor,row.model,row.program),id=traceKey(who)
   if(!traces.has(id))traces.set(id,{...who,kind:row.actor,last:row.last,...counts()})
   add(traces.get(id),row)
   if(who.model){
     if(!models.has(who.model))models.set(who.model,{model:who.model,...counts()})
     add(models.get(who.model),row)
   }
   add(days.get(row.day)[row.actor],row)
   add(agents[row.actor],row)
   add(all,row)
 }
 return {...all,agents,preview,days:[...days.values()],traces:[...traces.values()],models:[...models.values()]}
}
