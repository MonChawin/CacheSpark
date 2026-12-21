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
export const shortName=id=>id.split('/').pop().replace(/-00001-of-\d+(?=\.gguf$)/i,'').replace(/\.gguf$/i,'').replace(/-(?=[a-z0-9])/ig,' ')||id
export function colorOf(id){
 if(/deepseek/i.test(id))return '#518aff'
 if(/muse[-_ ]?glimmer/i.test(id))return '#bd87ff'
 let n=2166136261
 for(const c of id)n=Math.imul(n^c.codePointAt(0),16777619)
 const h=(n>>>0)%360
 return '#'+[0,240,120].map(d=>Math.round(165+87*Math.cos((h+d)*Math.PI/180)).toString(16).padStart(2,'0')).join('')
}
