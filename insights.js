import {tr} from './locale.js'
const fmt=n=>Number(n||0).toLocaleString('en-US')
const pct=(a,b)=>a?((1-b/a)*100).toFixed(1)+'%':'–'
export function install({$,data,side,show,choose,post,row,item,brain,info,overview}){
 const title=(name,heading)=>{show(name,'CACHESPARK V3  /  '+heading)}
 const sum=(rows,k)=>rows.reduce((a,r)=>a+r[k],0)
 function stats(){
   title('stats','TOKEN DASHBOARD')
   const {stats:rows,totals,blocked,mode}=data()
   item('h2',tr('คอนเท็กซ์ที่ส่งให้ AI'))
   const chart=(a,b,label)=>{
     const box=item('section','');box.className='meter'
     item('small',label,box)
     item('strong',pct(a,b),box)
     item('p',fmt(a)+' → '+fmt(b)+' tokens',box)
     const bar=item('div','',box)
     item('div','',bar).style.width=Math.min(100,b*100/a)+'%'
   }
   if(rows.length){
     const total=sum(rows,'after'),fields=rows.flatMap(r=>r.checks).length,missing=rows.flatMap(r=>r.missing).length
     chart(sum(rows,'single'),total,tr('ลดลงเทียบกับอ่านไฟล์คำตอบเดียวต่อโจทย์'))
     chart(sum(rows,'before'),total,tr('ลดลงเทียบกับทุกไฟล์ที่คัดเลือกแบบเต็ม'))
     item('p',tr('ทดสอบ')+' '+rows.length+' '+tr('โจทย์ · พบไฟล์เป้าหมาย')+' '+rows.filter(r=>r.found).length+'/'+rows.length+' '+tr('· พบข้อความสำคัญ')+' '+(fields-missing)+'/'+fields)
     item('p',tr('นับเฉพาะเอกสารด้วย o200k_base ไม่รวมแชต คำสั่ง และคำตอบ ไม่ใช่ผลประเมินความถูกต้องของ AI'))
     for(const r of rows){
       const box=item('details','')
       item('summary',r.q,box)
       item('p',tr('ไฟล์เดียว')+' '+fmt(r.single)+' '+tr('· ทุกไฟล์')+' '+fmt(r.before)+' → '+fmt(r.after),box)
       for(const check of r.checks)item('p',(r.missing.includes(check)?'× ':'✓ ')+check,box)
       for(const id of r.ids)row(id,'',()=>choose(id),box)
     }
   }else item('p',mode==='loading'?tr('กำลังวัดจากไฟล์ในเครื่อง…'):tr('Brain นี้ยังไม่มีชุดทดสอบ · ดูยอดใช้งานจริงด้านล่าง'))
   item('h4',tr('การใช้งานรวมตัวอย่าง ·')+' '+fmt(totals.calls)+' '+tr('ครั้ง'))
   if(totals.calls)chart(totals.original,totals.routed,tr('เทียบการอ่านไฟล์เต็ม · ไม่รวมชุดทดสอบ'))
   item('p',tr('ป้องกันการโยงข้ามพาธ')+' '+blocked.length+' '+tr('รายการ'))
   const details=item('details','')
   item('summary',tr('รายการลิงก์ที่ไม่ใช้'),details)
   blocked.forEach(x=>item('p',x,details))
 }
 function ask(){
   title('ask','CONTEXT ROUTER')
   item('h2',tr('คัดข้อมูลตามโจทย์'))
   item('p',tr('ดึงข้อความต้นฉบับพร้อมที่มา ไม่เกิน 1,000 tokens · ประมวลผลในเครื่อง'))
   contextForm(info,{item,post,choose,row}).focus()
 }
 function links(){
   title('ideas','SEMANTIC LINKS')
   const {suggestions,mode}=data()
   item('h2',tr('เส้นความหมายอัตโนมัติ'))
   item('p',tr('เส้นประสีม่วงเป็นการคาดคะเน ไม่เขียนทับ Markdown · เปิดปิดได้ที่ปุ่ม AI ด้านล่าง'))
   item('p',mode==='loading'?tr('กำลังอ่านความหมายในเครื่อง…'):mode==='offline'?tr('โมเดลไม่พร้อมใช้งาน'):tr('MiniLM · เทียบชื่อและเนื้อหาช่วงต้น คะแนนยิ่งสูงยิ่งคล้าย ยังไม่ใช่ลิงก์จริง'))
   for(const {a,b,score,orphan} of suggestions){
     const box=item('section','');box.className='pair'
     const light=item('button','◇ '+score.toFixed(3)+(orphan?' '+tr('· มีโน้ตโดดเดี่ยว'):'')+'  ↗',box)
     light.onclick=()=>{if($('#layer').getAttribute('aria-pressed')==='false')$('#layer').click();overview();brain.highlight(a,'related');brain.highlight(b,'related')}
     row(a,'',()=>choose(a),box);row(b,'',()=>choose(b),box)
   }
 }
 async function cards(){
   title('cards','MEMORY CARDS')
   item('h2',tr('สรุปสะสม'))
   item('p',tr('รวมสำเนาที่ข้อความเหมือนกันไว้ในการ์ดเดียว · ดูสรุปข้ามไฟล์ที่กลุ่มความรู้'))
   const target=item('div','')
   for(const c of await post('/cards',{})){
     const box=item('details','',target)
     item('summary',c.id,box)
     for(const line of c.bullets)item('p',line,box)
     for(const id of c.sources)row(tr('อ่านต้นฉบับ'),id,()=>choose(id),box)
   }
 }
 function topics(){
   title('topics','AUTO ORGANIZE')
   const {topics,mode}=data()
   item('h2',tr('กลุ่มความรู้ ·')+' '+topics.length)
   item('p',mode==='loading'?tr('กำลังจัดกลุ่มในเครื่อง…'):mode==='offline'?tr('ไม่พบโมเดลในเครื่อง'):tr('จับกลุ่มจากความคล้ายกับโน้ตหลัก ≥ 0.64 · คัดข้อความร่วมและตัดคำซ้ำโดยไม่ย้ายไฟล์'))
   if(!topics.length&&mode==='ready')item('p',tr('ยังไม่มีโน้ตที่ใกล้กันพอ'))
   for(const t of topics){
     const box=item('details','');box.className='cluster'
     const top=item('summary',t.title,box)
     item('small',t.ids.length+' '+tr('โน้ต ·')+' '+t.summary.length+' '+tr('ข้อความ'),top)
     for(const b of t.summary){
       item('p',b.line,box)
       for(const src of b.sources)row('↗ '+src,'',()=>choose(src),box)
     }
     item('h4',tr('สมาชิกทั้งหมด'),box)
     for(const id of t.ids)row(id,'',()=>choose(id),box)
   }
 }
 function access(){
   title('access','LOCAL  /  MCP')
   const g=data()
   item('h2',tr('สิทธิ์ความจำ AI'))
   item('p',g.brain+' '+tr('· ประมวลผลในเครื่อง'))
   item('p',tr('ให้สิทธิ์เฉพาะแอปที่ไว้ใจได้ ข้อความที่ส่งให้ AI อาจออกจากเครื่องตามการตั้งค่าของแอปนั้น ชื่อผู้เรียกเป็นป้ายกำกับ ไม่ใช่การยืนยันตัวตน'))
   for(const agent of ['codex','grok']){
     item('h4',agent==='codex'?'Codex':'Grok')
     const field=item('select','');field.setAttribute('aria-label',agent)
     for(const [value,label] of [['off',tr('ไม่อนุญาต')],['read',tr('ค้นและอ่านบริบท')],['write',tr('อ่านและบันทึกความจำเพิ่ม')]])item('option',label,field).value=value
     field.value=g.permissions[agent]||'off'
     field.onchange=async()=>{
       field.disabled=true
       const level=field.value
       try{
         const r=await post('/permission',{agent,level})
         if(!r.ok)throw Error()
         g.permissions[agent]=level
       }catch{field.value=g.permissions[agent]||'off';item('p',tr('บันทึกสิทธิ์ไม่สำเร็จ'))}
       finally{field.disabled=false}
     }
     const button=item('button',tr('คัดลอกการตั้งค่า MCP ·')+' '+agent)
     button.className='run'
     button.onclick=async()=>{
       const config=await post('/client',{agent})
       if(!config.mcpServers||data().brainKey!==g.brainKey)return
       try{await navigator.clipboard.writeText(JSON.stringify(config,null,2));button.textContent=tr('คัดลอกแล้ว')}
       catch{item('pre',JSON.stringify(config,null,2))}
     }
   }
   item('p',tr('เชื่อมผ่าน stdio · เปิด CacheSpark ไว้ขณะใช้งาน ข้อมูลที่ AI ขอจดเก็บในฐานข้อมูลของ Brain นี้ ลบได้จากหน้าโน้ต ไม่แก้ Markdown'))
 }
 $('#topics').onclick=topics;$('#access').onclick=access
 $('#metrics').onclick=stats;$('#router').onclick=ask;$('#suggest').onclick=links;$('#cards').onclick=cards
 return ()=>{
   const g=data()
   $('#topicCount').textContent=g.mode==='loading'?'…':g.topics.length
   if(side()==='topics')topics()
   if(side()==='access')for(const field of info.querySelectorAll('select'))field.value=g.permissions[field.getAttribute('aria-label')]||'off'
   $('#suggestCount').textContent=g.mode==='loading'?'…':g.suggestions.length
   $('#cardsCount').textContent=g.cardCount
   if(side()==='stats'||(!side()&&location.hash==='#report'))stats()
   if(side()==='ideas')links()
   if(side()==='cards')cards()
 }
}
export function contextForm(where,{item,post,choose,row},seed=''){
   const form=item('form','',where),field=item('textarea','',form)
   field.value=seed;field.placeholder=tr('เช่น ถ่ายดาวกี่ภาพ เว้นกี่วินาที')
   field.maxLength=300;field.required=true;field.minLength=2
   const go=item('button',tr('คัดบริบท'),form);go.className='run'
   const result=item('div','',where)
   form.onsubmit=async e=>{
     e.preventDefault()
     go.disabled=true;result.textContent=tr('กำลังค้นหา…')
     try{
       const r=await post('/context',{q:field.value})
       if(!r.body){result.textContent=tr('ไม่พบข้อมูล หรือดัชนีเพิ่งเปลี่ยน ลองอีกครั้ง');return}
       result.replaceChildren()
       item('h4','Source '+fmt(r.before)+' → MD '+fmt(r.agentTokens)+' → MCP '+fmt(r.after)+' tokens · '+pct(r.before,r.after),result)
       item('p',tr('เทียบกับอ่านเต็ม')+' '+r.ids.length+' '+tr('ไฟล์ ·')+' '+r.model,result)
       for(const id of r.ids)row(id,'',()=>choose(id),result)
       const copy=item('button',tr('คัดลอกพร้อมแหล่งที่มา'),result)
       copy.onclick=async()=>{await navigator.clipboard.writeText(r.body);copy.textContent=tr('คัดลอกแล้ว')}
       item('pre',r.body,result)
     }catch{result.textContent=tr('เชื่อมต่อไม่ได้')}finally{go.disabled=false}
   }
   return field
}
