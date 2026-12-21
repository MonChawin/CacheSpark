import {route,tokens} from './memory.mjs'
export async function measure(state,chunks,sem,tests=[]){
 const result=[]
 for(const [q,target,checks] of tests){
   const r=await route(state,chunks,sem,q)
   const fromTarget=r.body.split(/\n\n(?=--- )/).find(part=>part.startsWith('--- '+target+' ---'))||''
   const missing=checks.filter(x=>!fromTarget.toLowerCase().includes(x.toLowerCase()))
   if(!state.files.has(target))continue
   const single=tokens('--- '+target+' ---\n'+state.files.get(target).raw)
   result.push({q,single,before:r.before,after:r.after,ids:r.ids,target,found:r.ids.includes(target),checks,missing})
 }
 return result
}
