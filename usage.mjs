// Preserve old read signals as unclassified. A legacy signal alone proves no saving.
export function upgrade(db){
 if(!db.prepare('PRAGMA table_info(activity)').all().some(c=>c.name==='source')){
   db.exec("ALTER TABLE activity ADD COLUMN source TEXT NOT NULL DEFAULT 'legacy'")
 }
 db.exec('CREATE TABLE IF NOT EXISTS full_reads(ts INTEGER,actor TEXT,size INTEGER)')
}
const counts=()=>({calls:0,original:0,routed:0,full:0,fullTokens:0})
export function usage(db){
 const rows=db.prepare(`SELECT date(ts/1000,'unixepoch','localtime') day,actor,
    count(*) calls,sum(original) original,sum(routed) routed,0 AS "full",0 fullTokens
    FROM savings GROUP BY day,actor
    UNION ALL SELECT date(ts/1000,'unixepoch','localtime') day,actor,
    0,0,0,count(*),sum(size) FROM full_reads GROUP BY day,actor ORDER BY day DESC`).all()
 const all=counts(),preview=counts(),agents={codex:counts(),grok:counts()},days=new Map()
 function add(bucket,row){for(const k of Object.keys(bucket))bucket[k]+=row[k]}
 for(const row of rows){
   if(row.actor==='preview'){add(preview,row);continue}
   if(!Object.hasOwn(agents,row.actor))continue
   if(!days.has(row.day))days.set(row.day,{day:row.day,codex:counts(),grok:counts()})
   add(days.get(row.day)[row.actor],row)
   add(agents[row.actor],row)
   add(all,row)
 }
 return {...all,agents,preview,days:[...days.values()]}
}
