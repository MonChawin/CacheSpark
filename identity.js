// Routing permissions belong to the connector, never to these display labels.
export const connectors={codex:'Codex',grok:'Grok',magnitude:'Magnitude'}
export function label(value,limit=384){
 if(typeof value!=='string')return ''
 const s=value.trim().normalize('NFC')
 if(s.length>limit||/[\p{Cc}\p{Cf}\\<>?#@]|^(?:file:|\/|[a-z]:\/|sk-|Bearer )|:\/\//iu.test(s))return ''
 return s
}
export function identity(agent,model,program){
 return {model:label(model).replace(/^magnitude-local\//,''),program:label(program,80)||connectors[agent]||''}
}
export const traceKey=e=>JSON.stringify([e.program||connectors[e.kind],e.model||''])
// Display grouping only. Keep raw model IDs and accounting keys intact.
export const readKey=e=>JSON.stringify([traceKey(e),e.source||'legacy'])
export function traceGroups(reads,totals=[],catalog=[]){
 const groups=new Map()
 function member(e){
   const program=e.program||connectors[e.kind]
   if(!groups.has(program))groups.set(program,new Map())
   const models=groups.get(program),id=e.model||''
   if(!models.has(id))models.set(id,{kind:e.kind,program,model:id,channels:new Map()})
   return models.get(id)
 }
 // Most recent first. An anonymous read is a channel, not evidence for a model.
 for(const e of reads){
   if(!Object.hasOwn(connectors,e.kind))continue
   const {channels}=member(e),source=e.source||'legacy'
   if(!channels.has(source))channels.set(source,e)
 }
 for(const t of totals)member(t).last=t.last
 for(const m of catalog)member({kind:'magnitude',model:m.id}).ready=m.ready
 for(const kind of ['codex','grok'])if(!groups.has(connectors[kind]))member({kind})
 return groups
}
export const shortName=id=>id.split('/').pop().replace(/-00001-of-\d+(?=\.gguf$)/i,'').replace(/\.gguf$/i,'').replace(/-(?=[a-z0-9])/ig,' ')||id
export function colorOf(id){
 if(/deepseek/i.test(id))return '#518aff'
 if(/muse[-_ ]?glimmer/i.test(id))return '#bd87ff'
 let n=2166136261
 for(const c of id)n=Math.imul(n^c.codePointAt(0),16777619)
 const h=(n>>>0)%360
 return '#'+[0,240,120].map(d=>Math.round(165+87*Math.cos((h+d)*Math.PI/180)).toString(16).padStart(2,'0')).join('')
}
