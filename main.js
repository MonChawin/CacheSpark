import {languageMenu,lang,tr} from './locale.js'
import {installAppearance} from './appearance.js'
import {connectors,traceKey,shortName,readKey,traceGroups} from './identity.js'
languageMenu()
import {install,contextForm} from './insights.js'
import * as brain from './neuron.js'
const $=s=>document.querySelector(s)
let layer=true,graph,map,current='HANDOFF.md',all=false,side='',seq=0,notice,delay,queryId=0
const panel=$('article'),info=$('#info'),hits=$('#hits'),input=$('input')
const post=(path,body)=>fetch(path,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({...body,key:graph?.brainKey})}).then(r=>r.ok?r.json():path==='/magnitude'?{error:'rejected',status:r.status}:[])
function item(t,txt,where=info){
 const el=document.createElement(t);el.textContent=txt;where.append(el);return el
}
function row(title,sub,fn,where=info){
 const el=item('button',title,where);el.className='row'
 if(sub)item('small',sub,el)
 if(fn)el.onclick=fn;else el.disabled=true
 return el
}
function show(type,name){
 panel.classList.toggle('reading',type==='note');seq++;side=type;panel.hidden=false;info.replaceChildren();panel.scrollTop=0;$('#kind').textContent=name
}
function hide(){seq++;side='';panel.hidden=true}
function toast(msg){$('#toast').textContent=msg;$('#toast').hidden=false;clearTimeout(notice);notice=setTimeout(()=>$('#toast').hidden=true,3400)}
function refresh(keep=false,changed=[]){
 const data=graph.nodes.map(n=>({...n,xyz:graph.positions[n.id],adj:new Set(),in:[],out:[]}))
 map=new Map(data.map(n=>[n.id,n]))
 for(const [a,b] of graph.edges){
   map.get(a).adj.add(b);map.get(a).out.push(b)
   map.get(b).adj.add(a);map.get(b).in.push(a)
 }
 data.forEach(n=>n.degree=n.adj.size)
 if(!map.has(current))current=map.has('HANDOFF.md')?'HANDOFF.md':data[0]?.id
 const n=map.get(current)
 $('#count').textContent=data.length;$('#links').textContent=graph.edges.length
 $('#title').textContent=all?graph.brain:n?.id==='HANDOFF.md'?'HANDOFF':n?.name||'–'
 const extras=layer?graph.suggestions.filter(e=>all||e.a===current||e.b===current).length:0
 $('#subtitle').textContent=(all?data.length+' '+tr('โน้ต ·')+' '+graph.edges.length+' '+tr('ลิงก์'):(n?.degree||0)+' '+tr('โน้ตที่เชื่อมโยง'))+(extras?' · '+extras+' '+tr('เส้น AI'):'')
 $('#focus').classList.toggle('active',!all);$('#all').classList.toggle('active',all)
 brain.render(data,all?null:current,graph.edges,choose,keep,changed,layer?graph.suggestions:[])
 brain.reinforce(graph.weights)
 // One call can retrieve multiple files. Restore each route, not just the last chip.
 const active=new Set()
 for(const e of graph.history){
   if(Date.now()-e.ts>=14000||!Object.hasOwn(connectors,e.kind))continue
   const id=traceKey(e)+':'+e.id
   if(!active.has(id))glow(e,e.ts)
   active.add(id)
   if(active.size>=16)break
 }
}
function choose(id){
 if(!map?.has(id))return
 hits.hidden=true;input.value='';queryId++;input.blur()
 current=id;all=false;refresh(false,[id]);details(true)
}
async function details(log){
 const n=map.get(current)
 if(!n){hide();return}
 const keep=!log&&side==='note',tab=keep?$('.viewTabs [aria-pressed=true]')?.textContent:'',seed=keep?$('#info textarea')?.value:''
 show('note','NOTE  /  '+(n.group==='โฟลเดอร์หลัก'?tr(n.group):n.group))
 const s=seq
 item('h2',n.heading);item('p',n.id)
 item('p',tr('น้ำหนักการอ่าน')+' '+Math.round(100*(graph.weights[n.id]||0))+' '+tr('/ 100 · ลดครึ่งทุก 7 วัน'))
 if(n.agent){
   item('p',tr('บันทึกผ่าน MCP ·')+' '+n.agent)
   const forget=item('button',tr('ลบความจำนี้ออกจาก CacheSpark'))
   forget.className='danger'
   forget.onclick=async()=>{
     if(!confirm(tr('ลบความจำนี้จากฐานข้อมูลในเครื่อง?')))return
     if((await post('/forget',{id:n.id})).ok){hide();all=true;refresh()}
   }
 }else{
   const copy=item('button',tr('คัดลอกพาธของโน้ต'))
   copy.className='row'
   copy.onclick=async()=>{
     try{await navigator.clipboard.writeText(n.id);toast(tr('คัดลอกพาธใน Brain แล้ว'))}
     catch{toast(tr('เลือกพาธใต้ชื่อโน้ตเพื่อคัดลอกได้เลย'))}
   }
 }
 const box=item('div','')
 info.insertBefore(box,info.children[2])
 for(const [label,ids] of [[tr('ลิงก์ออก'),n.out],[tr('ลิงก์เข้า'),n.in]]){
   item('h4',label+' · '+ids.length)
   for(const id of ids)row(map.get(id).name,id,()=>choose(id))
 }
 const near=graph.suggestions.filter(p=>p.a===n.id||p.b===n.id)
 if(near.length)item('h4',tr('เส้น AI · วิเคราะห์จากเนื้อหา'))
 for(const p of near){
   const id=p.a===n.id?p.b:p.a
   row(map.get(id).name,tr('ความคล้าย')+' '+p.score.toFixed(3),()=>choose(id))
 }
 const doc=await post('/document',{id:n.id,log})
 if(s!==seq)return
 if(!doc.html){item('p',tr('เชื่อมต่อไม่ได้'),box);return}
 const tabs=item('div','',box);tabs.className='viewTabs'
 const buttons=new Map()
 for(const name of ['Human View','Agent View','MCP View']){
   const b=item('button',name,tabs),body=item('div','',box)
   buttons.set(name,b)
   b.onclick=()=>{
     for(const a of buttons.values())a.setAttribute('aria-pressed',String(a===b))
     for(const child of box.children)child.hidden=child!==tabs&&child!==body
   }
   if(name==='Human View'){
     item('p',tr(doc.markdown.trim()?'โหมดอ่าน · ปิดสคริปต์และสื่อภายนอก':'ไม่พบข้อความในไฟล์'),body)
     const frame=item('iframe','',body)
     frame.title=n.id;frame.setAttribute('sandbox','');frame.srcdoc=doc.html
   }else if(name==='Agent View'){
     const actions=item('div','',body);actions.className='docActions'
     const saving=doc.source?' · '+(100-100*doc.agent/doc.source).toFixed(1)+'%':''
     item('span','Source '+doc.source+' → MD '+doc.agent+' tokens'+saving,actions)
     const copy=item('button',tr('คัดลอก'),actions)
     copy.onclick=async()=>{
       try{await navigator.clipboard.writeText(doc.markdown);toast(tr('คัดลอกแล้ว'))}
       catch{toast(tr('เชื่อมต่อไม่ได้'))}
     }
     const save=item('button','↓ .md',actions)
     save.onclick=()=>{
       const a=document.createElement('a')
       a.download=n.id.split('/').pop().replace(/\.(html?|md)$/i,'')+'.md'
       a.href=URL.createObjectURL(new Blob([doc.markdown],{type:'text/markdown;charset=utf-8'}))
       a.click();setTimeout(()=>URL.revokeObjectURL(a.href),30000)
     }
     item('pre',doc.markdown||tr('ไม่พบข้อความในไฟล์'),body).className='md'
   }else{
     item('p',tr('ค้นทั้ง Brain · ตัวอย่างผลลัพธ์ของ cachespark_recall'),body)
     contextForm(body,{item,post,choose,row},seed)
   }
 }
 buttons.get(tab||'Human View').click()
}
function folders(){
 show('folders','BRAIN  /  FOLDERS')
 for(const group of new Set(graph.nodes.map(n=>n.group))){
   const notes=graph.nodes.filter(n=>n.group===group)
   row((group==='โฟลเดอร์หลัก'?tr(group):group)+' · '+notes.length,'',()=>{
     show('list',group==='โฟลเดอร์หลัก'?tr(group):group);row(tr('← ทุกโฟลเดอร์'),'',folders)
     for(const n of notes)row(n.name,n.id,()=>choose(n.id))
   })
 }
}
const verbs={codex:tr('Codex อ่าน'),grok:tr('Grok อ่าน'),open:tr('เปิดในกราฟ'),edit:tr('แก้ไข'),move:tr('ย้ายหรือเปลี่ยนชื่อ'),delete:tr('ลบ'),add:tr('เพิ่ม')}
const badge=e=>({auto:'⚡ AUTO',mcp:'◆ MCP',route:'◆ ROUTE',direct:'◆ LOCAL',full:'▤ FULL',legacy:'◇'}[e.source]||'')
const eventTitle=e=>[e.model&&shortName(e.model),e.program||verbs[e.kind]||'MCP',badge(e)].filter(Boolean).join(' · ')
function history(){
 show('history','ACTIVITY  /  LOCAL')
 item('p',tr('⚡ อัตโนมัติ · ◆ คัดย่อ · ▤ เต็มไฟล์ · ◇ ไม่ทราบ'))
 item('p',tr('การอ่านผ่านตัวเชื่อม AI การเปิดในกราฟ และการเปลี่ยนไฟล์'))
 const live=graph.history.filter(e=>map.has(e.id)).slice(0,8).reverse()
 if(live.length>1)row(tr('▷ เล่นย้อนหลัง')+' '+live.length+' '+tr('เหตุการณ์'),tr('ฉายบนกราฟปัจจุบัน'),()=>{
   all=true;hide();refresh()
   const token=seq
   live.forEach((e,i)=>setTimeout(()=>{
     if(seq!==token||!all)return
     if(!glow(e))brain.flash([e.id])
     toast(eventTitle(e)+' · '+e.id)
   },1800*i))
 })
 if(!graph.history.length)item('p',tr('ยังไม่มีกิจกรรมตั้งแต่เปิดใช้งาน'))
 for(const e of graph.history){
   row(eventTitle(e)+' · '+new Date(e.ts).toLocaleString(lang),(e.prev?e.prev+' → ':'')+e.id,map.has(e.id)?()=>{
     choose(e.id)
     glow(e)
   }:null)
 }
}
const recent=new Map(),list=$('#traceList')
let available=[],traceFrame
function glow(e,ts){
 return Object.hasOwn(connectors,e.kind)&&brain.highlight(e.id,traceKey(e),ts,theme.ink(e.model,e.kind))
}
function paintTraces(){
 cancelAnimationFrame(traceFrame)
 traceFrame=requestAnimationFrame(()=>{
   const fragment=document.createDocumentFragment()
   const groups=traceGroups([...recent.values()].reverse(),graph.totals.traces,available)
   const focused=document.activeElement?.dataset.read
   let restore
   for(const [program,models] of groups){
     const group=item('div','',fragment)
     group.className='traceGroup'
     const named=[...models.values()].filter(m=>m.model)
     const single=named.length===1?named[0]:null
     const header=item('b',program,group)
     header.title=program
     const tint=(el,m)=>{
       el.classList.add('agent');el.dataset.actor=m.kind;el.dataset.model=m.model
       el.style.setProperty('--ink',theme.ink(m.model,m.kind))
     }
     if(single){
       const label=item('span',' · '+displayModel(single.model),header)
       label.title=single.model
       tint(label,single)
     }else if(!named.length)tint(header,models.get(''))
     for(const m of models.values()){
       const name=m.model?displayModel(m.model):tr('ไม่ระบุรุ่น')
       if(named.length>1){
         const sub=item('div',name,group)
         sub.title=m.model||name;tint(sub,m)
       }
       if(!m.channels.size){
         const status=m.last?new Date(m.last).toLocaleString(lang):
           m.ready===undefined?tr('รอการอ่าน'):m.ready?tr('พร้อม · ยังไม่มีการอ่าน'):tr('ติดตั้งแล้ว · ยังไม่มีการอ่าน')
         item('small',single&&!m.model?name+' · '+status:status,group)
       }
       for(const e of m.channels.values()){
         const when=new Date(e.ts).toLocaleTimeString(lang)
         const el=item('button','',group)
         tint(el,m)
         el.disabled=!map.has(e.id)
         el.dataset.read=readKey(e)
         if(el.dataset.read===focused)restore=el
         el.title=[program,e.model||name,badge(e),e.id,when].join(' · ')
         el.setAttribute('aria-label',el.title)
         item('strong',badge(e)||'◇',el)
         item('span',map.get(e.id)?.name||e.id,el)
         item('time',when,el)
         if(single&&!e.model)item('small',name,el)
         el.onclick=()=>{choose(e.id);glow(e)}
         if(Date.now()-e.ts<14000){
           el.classList.add('hot')
           el.dataset.until=e.ts+14000
         }
       }
     }
   }
   list.replaceChildren(fragment)
   restore?.focus({preventScroll:true})
 })
}
const displayModel=id=>shortName(id).replace(/^gpt\b/i,'GPT').replace(/\b[a-z]/g,c=>c.toUpperCase())
setInterval(()=>{
 for(const el of list.querySelectorAll('.hot'))if(Date.now()>Number(el.dataset.until))el.classList.remove('hot')
},1000)
$('#traceStats').onclick=()=>$('#metrics').click()
document.addEventListener('magnitude-models',e=>showCatalog(e.detail))
async function catalog(){
 const key=graph.brainKey
 const r=await post('/magnitude',{action:'list'}).catch(()=>null)
 if(graph.brainKey!==key||!r?.models)return
 showCatalog(r.models)
}
function showCatalog(models){
 available=models
 paintTraces()
}
function trace(e,signal=true){
 if(!Object.hasOwn(connectors,e.kind))return
 const key=readKey(e)
 recent.delete(key)
 recent.set(key,e)
 paintTraces()
 if(signal){
   list.scrollTo(0,0)
   if(!glow(e)){
      all=true;refresh(false)
   }
   toast(eventTitle(e)+' · '+e.id)
 }
}
const brainPicker=$('#brainPicker')
const ticket=location.hash.match(/^#connect=([a-f0-9]{36})$/)?.[1]
async function reviewProject(){
 const dialog=$('#connectProject')
 window.history.replaceState(null,'','/')
 const {root}=await post('/connect',{action:'preview',ticket}).catch(()=>({}))
 if(!root)return toast(tr('ลิงก์หมดอายุ กรุณาขอลิงก์ใหม่'))
 $('#projectPath').textContent=root
 const allow=$('#allowProject')
 allow.onclick=async()=>{
   allow.disabled=true
   const r=await post('/connect',{action:'connect',ticket}).catch(()=>({}))
   dialog.close()
   toast(tr(r.ok?'เชื่อมแล้ว · ใช้ได้จากแชตโปรเจกต์นี้':'ลิงก์หมดอายุ กรุณาขอลิงก์ใหม่'))
 }
 dialog.oncancel=$('#cancelProject').onclick=()=>{
   dialog.close()
   post('/connect',{action:'cancel',ticket}).catch(()=>{})
 }
 dialog.showModal()
}
if(ticket)reviewProject()
$('#brain').onclick=()=>{
 if(!graph)return
 $('#feedback').textContent=''
 $('#activeBrain').textContent=tr('Brain ปัจจุบัน ·')+' '+graph.brain
 $('#returnHome').hidden=graph.home
 brainPicker.showModal()
}
$('#stay').onclick=$('#dismiss').onclick=()=>brainPicker.close()
async function changeBrain(action){
 const buttons=brainPicker.querySelectorAll('button')
 buttons.forEach(b=>b.disabled=true)
 $('#feedback').textContent=action==='home'?tr('กำลังเปิด…'):tr('เลือกโฟลเดอร์ในหน้าต่าง Windows…')
 try{
   const res=await post('/brain',{action,name:$('#newName').value.trim()})
   if(res.ok){brainPicker.close();$('#newName').value=''}
   else $('#feedback').textContent=res.cancelled?tr('ยกเลิกแล้ว'):tr('เปิดไม่ได้ โปรดตรวจชื่อซ้ำและสิทธิ์ของโฟลเดอร์')
 }catch{$('#feedback').textContent=tr('เชื่อมต่อบริการไม่ได้')}
 finally{buttons.forEach(b=>b.disabled=false)}
}
$('#returnHome').onclick=()=>changeBrain('home')
$('#openBrain').onclick=()=>changeBrain('open')
$('#newBrain').onsubmit=e=>{e.preventDefault();changeBrain('create')}
$('#layer').onclick=()=>{
 layer=!layer;$('#layer').setAttribute('aria-pressed',String(layer));$('#layer').classList.toggle('on',layer)
 refresh(true)
}
function replayRead(ids,model,expanded=true){
 const nodes=ids.map(id=>map.get(id)).filter(Boolean).sort((a,b)=>b.degree-a.degree)
 if(!nodes.length)return
 current=nodes[0].id;all=false
 if(expanded)hide()
 refresh()
 for(const n of nodes)glow({kind:'magnitude',model,program:'Magnitude',id:n.id})
 toast(shortName(model)+' · ◆ LOCAL · '+current)
}
const insights=install({$,data:()=>graph,side:()=>side,show,choose,post,row,item,brain,info,replayRead,overview:()=>{all=true;refresh()}})
const theme=installAppearance({$,brain,show,info,item,hide,data:()=>graph,side:()=>side,toast,refresh})
const stream=new EventSource('/events')
stream.addEventListener('intelligence',e=>{
 const change=JSON.parse(e.data)
 if(graph?.brainKey!==change.brainKey)return
 const redraw=JSON.stringify(graph.suggestions)!==JSON.stringify(change.suggestions)
 Object.assign(graph,change)
 if(redraw){
   refresh(true)
   if(side==='note')details(false)
 }
 insights()
})
function applyWeights(w){if(graph){graph.weights=w;brain.reinforce(w)}}
stream.addEventListener('weights',e=>applyWeights(JSON.parse(e.data)))
stream.addEventListener('graph',e=>{
 const next=JSON.parse(e.data),first=!graph||graph.brainKey!==next.brainKey
 graph=next
 theme(first)
 $('#brainName').textContent=graph.brain
 if(first){
   recent.clear();hide();queryId++;hits.hidden=true;input.value=''
   all=!graph.nodes.some(n=>n.id==='HANDOFF.md');current='HANDOFF.md'
   available=[];list.replaceChildren()
   catalog()
 }
 if(first&&!ticket&&(graph.welcome||['brains','libraries','vaults'].some(k=>new URLSearchParams(location.search).has(k)))&&!brainPicker.open){
   window.history.replaceState(null,'','/')
   $('#brain').click()
 }
 $('#status').textContent='LIVE';$('#status').className='ready'
 for(const c of graph.changes||[])if(c.prev===current)current=c.id
 refresh(!first,(graph.changes||[]).map(c=>c.id))
 insights()
 if(!graph.nodes.length)$('#subtitle').textContent=tr('ยังไม่มีโน้ต · เพิ่มไฟล์ .md / .html / .htm ในโฟลเดอร์นี้')
 const latest=new Map()
 for(const entry of graph.history){
   const key=readKey(entry)
   if(Object.hasOwn(connectors,entry.kind)&&!latest.has(key))latest.set(key,entry)
 }
 for(const entry of [...latest.values()].reverse()){
   const prior=recent.get(readKey(entry))
   if(prior&&prior.seq>=entry.seq)continue
   trace(entry,first&&Date.now()-entry.ts<14000)
 }
 paintTraces()
 if(!first){
   if(side==='note')details(false)
   if(side==='history')history()
   if(side==='folders'||side==='list')folders()
   if(input.value)search()
   const c=graph.changes?.at(-1)
   if(c){
     toast(verbs[c.kind]+' · '+c.id)

   }
 }
})
stream.addEventListener('recall',e=>{
 const data=JSON.parse(e.data)
 if(data.brainKey!==graph?.brainKey)return
 graph.history=data.history;applyWeights(data.weights);trace(data.entry)
 if(side==='history')history()
})
stream.addEventListener('timeline',e=>{graph.history=JSON.parse(e.data);if(side==='history')history()})
stream.onerror=()=>{$('#status').textContent=tr('กำลังเชื่อมใหม่');$('#status').className=''}
async function search(){
 const q=input.value.trim(),id=++queryId
 if(!q){hits.hidden=true;return}
 const result=await post('/search',{q})
 if(id!==queryId)return
 hits.replaceChildren();hits.hidden=false
 if(!result.length)row(tr('ไม่พบโน้ตที่ตรงกัน'),'',null,hits)
 for(const r of result)row(map.get(r.id)?.name||r.id,r.snippet||r.id,()=>choose(r.id),hits).title=r.id
}
input.oninput=()=>{clearTimeout(delay);delay=setTimeout(search,140)}
input.onfocus=search
document.addEventListener('pointerdown',e=>{if(!e.target.closest('#finder')){hits.hidden=true;queryId++;clearTimeout(delay)}})
document.onkeydown=e=>{
 if(e.key==='Escape'&&$('#choices').hidden){hits.hidden=true;input.blur();hide();queryId++}
 if((e.ctrlKey||e.metaKey)&&e.key==='k'){e.preventDefault();input.focus()}
 if(e.key==='Enter'&&e.target===input&&!hits.hidden)hits.querySelector('button')?.click()
}
$('#close').onclick=hide
$('#all').onclick=()=>{all=true;hide();refresh()}
$('#focus').onclick=()=>{if(!all)current='HANDOFF.md';all=false;hide();refresh()}
$('#folders').onclick=()=>side==='folders'?hide():folders()
$('#history').onclick=()=>side==='history'?hide():history()
$('#title').onclick=()=>all?folders():details(true)
$('#full').onclick=()=>document.fullscreenElement?document.exitFullscreen():document.documentElement.requestFullscreen()
$('#reset').onclick=brain.home
$('#plus').onclick=()=>brain.zoom(.72)
$('#minus').onclick=()=>brain.zoom(1.38)
$('#tags').onclick=()=>$('#tags').classList.toggle('on',brain.tags())
function playIcon(){$('#motion').innerHTML='<i data-lucide="'+(brain.moving()?'pause':'play')+'"></i>';lucide.createIcons()}
$('#motion').onclick=()=>{brain.toggle();playIcon();theme.motion()}
brain.interact(choose);playIcon()
