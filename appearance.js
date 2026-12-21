import {tr} from './locale.js'
import {colorOf,shortName} from './identity.js'

const defaults=()=>({cell:'#bedaff',fibre:'#b3d5ff',current:'#70ccff',enabled:true,
  codex:'#26ddff',grok:'#ff8333',models:Object.create(null),brightness:36,byFolder:false,groups:Object.create(null)})
const palette=['#5fe2cd','#ffbe76','#b9a1ff','#83bbff','#fe97bb','#c4ef72']
const valid=color=>/^#[a-f0-9]{6}$/i.test(color)
function load(id){
 const state=defaults()
 try{
   const saved=JSON.parse(localStorage.getItem(id))
   if(!saved)return state
   for(const k of ['cell','fibre','current','codex','grok'])if(valid(saved[k]))state[k]=saved[k]
   for(const k of ['enabled','byFolder'])if(typeof saved[k]==='boolean')state[k]=saved[k]
   if(Number.isFinite(saved.brightness))state.brightness=Math.max(0,Math.min(80,saved.brightness))
   for(const [k,v] of Object.entries(saved.groups||{}))if(valid(v))state.groups[k]=v
   for(const [k,v] of Object.entries(saved.models||{}))if(valid(v))state.models[k]=v
 }catch{}
 return state
}
let database
async function media(id,file){
 database??=new Promise((resolve,reject)=>{
   const req=indexedDB.open('CacheSpark.appearance',1)
   req.onupgradeneeded=()=>req.result.createObjectStore('background')
   req.onsuccess=()=>resolve(req.result)
   req.onerror=()=>reject(req.error)
 })
 const db=await database
 return new Promise((resolve,reject)=>{
   const tx=db.transaction('background',file===undefined?'readonly':'readwrite')
   const store=tx.objectStore('background')
   const req=file===undefined?store.get(id):file?store.put(file,id):store.delete(id)
   tx.oncomplete=()=>resolve(req.result)
   tx.onabort=()=>reject(tx.error)
 })
}

export function installAppearance({$,brain,show,info,item,hide,data,side,toast,refresh}){
 let id,state,url,revision=0,groups=[]
 const wall=$('#wall')
 const motion=()=>{
   const video=wall.querySelector('video')
   if(!video)return
   if(document.hidden||!brain.moving())video.pause()
   else video.play().catch(()=>{})
 }
 document.addEventListener('visibilitychange',motion)
 function clear(){
   wall.querySelector('video')?.pause()
   wall.replaceChildren()
   if(url)URL.revokeObjectURL(url)
   url=null
 }
 window.addEventListener('pagehide',e=>{if(!e.persisted)clear()})
 async function change(file,save){
   const rev=++revision,key=id
   let src,el
   try{
     if(file){
       const video=/^video\/(mp4|webm)$/.test(file.type)
       if((!video&&!/^image\/(png|jpeg|webp|avif)$/.test(file.type))||file.size>100000000)throw Error()
       el=document.createElement(video?'video':'img')
       if(video){el.muted=true;el.loop=true;el.playsInline=true}
       src=URL.createObjectURL(file)
       await new Promise((ok,fail)=>{
         el[video?'onloadeddata':'onload']=ok
         el.onerror=fail
         el.src=src
       })
     }
     if(rev!==revision||key!==id)return
     if(save)try{await media(key,file)}catch{toast(tr('บันทึกในเครื่องไม่สำเร็จ'));return}
     if(rev!==revision||key!==id)return
     clear()
     if(el){wall.append(el);url=src;src=null;motion()}
   }catch{if(key===id)toast(tr('ไฟล์ไม่รองรับหรือเกิน 100 MB'))}
   finally{if(src)URL.revokeObjectURL(src)}
 }
 function apply(redraw=true){
   wall.style.opacity=state.brightness/100
   for(const el of document.querySelectorAll('.agent'))el.style.setProperty('--ink',init.ink(el.dataset.model,el.dataset.actor))
   $('.sourceKey').style.color=state.fibre
   brain.appearance(state)
   if(redraw){
     try{localStorage.setItem(id,JSON.stringify(state))}catch{toast(tr('บันทึกในเครื่องไม่สำเร็จ'))}
     refresh(true)
   }
 }
 function init(first){
   if(first){
     clear()
     id='cachespark.theme.'+data().brainKey
     state=load(id)
     const rev=++revision
     media(id).then(file=>{if(rev===revision&&file)change(file,false)}).catch(()=>toast(tr('บันทึกในเครื่องไม่สำเร็จ')))
   }
   const next=[...new Set(data().nodes.map(n=>n.group))].sort()
   const changed=JSON.stringify(next)!==JSON.stringify(groups)
   groups=next
   for(const group of groups)state.groups[group]??=palette[Object.keys(state.groups).length%palette.length]
   apply(false)
   if(changed&&side()==='appearance')open()
 }
 init.motion=motion
 init.ink=(model,actor)=>model?state.models[model]||colorOf(model):state[actor]||colorOf(actor)
 function open(){
   const scroll=side()==='appearance'?$('article').scrollTop:0
   show('appearance','CACHESPARK  /  STUDIO')
   item('h2',tr('ปรับแต่ง'))
   const area=item('div','')
   area.className='studio'
   function control(label,k,type='color',obj=state){
     const row=item('label','',area)
     item('span',label,row)
     const input=item('input','',row)
     input.type=type
     if(type==='checkbox')input.checked=obj[k]
     else{
       if(type==='range'){input.min=0;input.max=80}
       input.value=obj[k]
     }
     input.onchange=()=>{
       obj[k]=type==='checkbox'?input.checked:type==='range'?input.valueAsNumber:input.value
       apply()
       if(k==='byFolder')open()
     }
     return input
   }
   item('h4',tr('พื้นหลัง'),area)
   const bar=item('div','',area)
   const picker=item('input','',bar)
   picker.type='file';picker.accept='image/png,image/jpeg,image/webp,image/avif,video/mp4,video/webm';picker.hidden=true
   picker.onchange=()=>{const file=picker.files[0];if(file)change(file,true);picker.value=''}
   item('button',tr('ภาพหรือวิดีโอ'),bar).onclick=()=>picker.click()
   item('button',tr('เอาออก'),bar).onclick=()=>change(null,true)
   item('small',tr('ใช้ในเครื่องนี้เท่านั้น · สูงสุด 100 MB'),area)
   const dim=control(tr('ความสว่าง'),'brightness','range')
   dim.oninput=()=>wall.style.opacity=dim.valueAsNumber/100
   item('h4',tr('ตั้งค่าสี'),area)
   control(tr('เส้นประสาท'),'fibre')
   control(tr('เซลล์ประสาท'),'cell').disabled=state.byFolder
   control(tr('กระแสไฟ'),'current')
   control(tr('เปิดกระแสไฟ'),'enabled','checkbox')
   item('h4',tr('สีเมื่ออ่าน'),area)
   control('Codex','codex');control('Grok','grok')
   const ids=new Set([...data().totals.models.map(m=>m.model),...Array.from(document.querySelectorAll('.agent'),el=>el.dataset.model)])
   for(const id of ids)if(id){
     state.models[id]??=colorOf(id)
     control(shortName(id),id,'color',state.models)
   }
   item('h4',tr('สีตามหมวด'),area)
   control(tr('แยกสีตามโฟลเดอร์'),'byFolder','checkbox')
   if(state.byFolder)for(const g of groups)control(g==='โฟลเดอร์หลัก'?tr(g):g,g,'color',state.groups)
   item('button',tr('คืนค่าเริ่มต้น'),area).onclick=()=>{
     state=defaults()
     groups.forEach((g,i)=>state.groups[g]=palette[i%palette.length])
     apply();change(null,true);open()
   }
   $('article').scrollTop=scroll
 }
 $('#appearance').onclick=()=>{if(data())side()==='appearance'?hide():open()}
 return init
}
