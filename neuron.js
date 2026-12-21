import * as T from 'three'
import {OrbitControls} from './controls.js'
const V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z),TAU=2*Math.PI
function seed(s){let n=45;for(const c of s)n=Math.imul(n^c.charCodeAt(0),16777619);return ()=>((n=Math.imul(n,1664525)+1013904223|0)>>>0)/4294967296}
const randVec=r=>V(r()-.5,r()-.5,r()-.5).normalize()
const ice=[.64,.81,1],blue=[.22,.57,1],silver=[.91,.97,1]
let theme
const toneOf=hex=>[1,3,5].map(i=>(parseInt(hex.slice(i,i+2),16)/255)**1.65)
export function appearance(next){
 theme=next
 for(const key of ['codex','grok'])colors[key]=toneOf(next[key])
}
const rgb=(color,k)=>color.map(x=>x*k)
const reduced=matchMedia('(prefers-reduced-motion:reduce)').matches
const fixed=new URLSearchParams(location.search).get('t')
const camera=new T.PerspectiveCamera(43,1,.04,150)
const renderer=new T.WebGLRenderer({antialias:true,alpha:true,premultipliedAlpha:true,powerPreference:'high-performance'})
const scene=new T.Scene(),surface=renderer.domElement
document.querySelector('#stage').append(surface)
const controls=new OrbitControls(camera,surface)
controls.enableDamping=true;controls.dampingFactor=.09;controls.minDistance=.8;controls.maxDistance=55
controls.autoRotateSpeed=.065
let dist,playing=!reduced&&fixed===null,showLabels=true,time=Number(fixed)||0,fly,now=0,view=[],markers=[],particles,signals=[],focus
const labels=document.querySelector('#markers')
function resize(){
 camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix()
 renderer.setPixelRatio(Math.min(devicePixelRatio,1.65));renderer.setSize(innerWidth,innerHeight)
 dist=Math.max(11.15,19.5/camera.aspect)
 if(!camera.position.length())camera.position.z=dist;else home()
}
resize();window.addEventListener('resize',resize)
function buffer(coords,colors){
 const geo=new T.BufferGeometry()
 geo.setAttribute('position',new T.Float32BufferAttribute(coords,3))
 geo.setAttribute('color',new T.Float32BufferAttribute(colors,3))
 return geo
}
const blend={transparent:true,blendEquationAlpha:T.AddEquation,blendSrcAlpha:T.ZeroFactor,blendDstAlpha:T.OneFactor,blendSrc:T.OneFactor,blendDst:T.OneFactor,depthWrite:false,blending:T.CustomBlending,vertexColors:true}
function sprites(points){
 const geo=buffer(points.xyz,points.colors)
 geo.setAttribute('size',new T.Float32BufferAttribute(points.sizes,1))
 geo.setAttribute('soft',new T.Float32BufferAttribute(points.soft,1))
 const obj=new T.Points(geo,new T.ShaderMaterial({...blend,uniforms:{scale:{value:1},clock:{value:0}},
 vertexShader:`
 attribute float size,soft;
 varying vec3 tint;
 varying float blur;
 uniform float scale,clock;
 void main(){
   vec4 pos=modelViewMatrix*vec4(position,1.);
   gl_Position=projectionMatrix*pos;
   float px=scale*size/max(.05,-pos.z);
   gl_PointSize=clamp(px,1.25,900.);
   blur=soft;
   float pulse=.92+.08*sin(clock*1.6+position.x*18.+position.y*9.);
   tint=color*pulse*min(1.,px/1.2);
 }`,
 fragmentShader:`
 varying vec3 tint;
 varying float blur;
 void main(){
   vec2 uv=gl_PointCoord*2.-1.;
   float d=dot(uv,uv);
   if(d>1.) discard;
   float light=mix(exp(-4.8*d),exp(-6.*sqrt(d)),blur);
   gl_FragColor=vec4(tint*light*(1.-smoothstep(.68,1.,d)),0.);
 }`}))
 obj.frustumCulled=false;scene.add(obj);return obj
}
function group(){return {xyz:[],colors:[],sizes:[],soft:[],add(p,s,c,k,b=0){this.xyz.push(...p);this.sizes.push(s);this.colors.push(...rgb(c,k));this.soft.push(b)}}}
function buildGraph(){
 const dust=group(),lines=[],col=[],tubes=[],tone=[],indices=[]
 function line(a,b,c,k,end=k){lines.push(...a,...b);col.push(...rgb(c,k),...rgb(c,end))}
 function twig(p,dir,len,depth,r,light,c){
   let v=dir.clone(),a=p
   const steps=depth*3+4
   for(let i=1;i<=steps;i++){
     v.addScaledVector(randVec(r),.31).normalize()
     const b=a.clone().addScaledVector(v,len/steps),k=light*(1-.8*i/steps)
     line(a,b,c,k)
     if(r()<.33)dust.add(b,.017+r()*.033,c,k*2)
     if(depth&&i===Math.ceil(steps*.5))twig(b,v.clone().addScaledVector(randVec(r),1.2).normalize(),len*.56,depth-1,r,k*1.05,c)
     a=b
   }
   dust.add(a,.026,c,light)
 }
 function cell(n,detail){
   const {p,size:s,light:k,id}=n,r=seed(id),c=n.color||ice
   dust.add(p,s*13,c,k*.54,1);dust.add(p,s*6,c,k*.32,1);dust.add(p,s*2.5,c,k*.34)
   dust.add(p,s*1.4,c,k*.56)
   const lobes=Array.from({length:6},()=>randVec(r))
   for(const l of lobes)dust.add(p.clone().addScaledVector(l,s*.5),s*1.08,c,k*.17)
   const N=detail?Math.floor(1900*s+78):30
   for(let i=0;i<N;i++){
     const d=randVec(r),q=d.clone().multiplyScalar(s*(.68+r()*.28+.1*Math.sin(5*d.x+d.y*3)))
     const a=p.clone().add(q)
     dust.add(a,(.009+s*.09)*(.7+r()*1.7),r()<.9?c:silver,k*(.085+r()*.42))
     if(i%4===0)dust.add(p.clone().addScaledVector(q,1.1+r()**2*2.4),.011+r()*.023,c,k*r()*.48)
     if(i%6===0)line(a,a.clone().addScaledVector(randVec(r),s*.22),c,k*.34)
   }
   if(detail)for(let j=0;j<(n.root?26:10);j++){
     const dir=randVec(r)
     twig(p,dir,(.26+r()**2*1.15)*(n.root?1.55:.76),2,r,k*(.17+r()*.31),c)
   }
 }
 // Bundled dendritic segment. Tube normals are transported along the curve.
 function branch(a,b,dir,w0,w1,k,r,c,detail=true){
   c=toneOf(theme.fibre)
   const delta=b.clone().sub(a),len=delta.length(),unit=delta.clone().normalize()
   const bend=unit.clone().cross(randVec(r)).normalize(),up=bend.clone().cross(unit)
   const curve=[a]
   const sign=r()>.5?1:-1
   for(let i=1;i<7;i++){
     const t=i/7,f=Math.sin(t*Math.PI)*len
     const v=a.clone().lerp(b,t).addScaledVector(bend,f*(sign*.085+Math.sin(t*TAU)*.044))
       .addScaledVector(up,f*(.07*Math.cos(t*Math.PI)+.018*r()))
     if(dir)v.addScaledVector(dir.clone().sub(unit),len*t*(1-t)**3)
     curve.push(v)
   }
   curve.push(b)
   const path=new T.CatmullRomCurve3(curve).getPoints(Math.max(7,Math.floor(len*(detail?19:4))))
   let v=bend,prev,axis=unit
   for(let i=0;i<path.length;i++){
     const p=path[i],t=i/(path.length-1)
     if(i&&i<path.length-1)p.addScaledVector(randVec(r),.006*r())
     const w=(w1+(w0-w1)*(1-t)**4)*(1+r()*.17)
     if(i)line(prev,p,c,k*(detail?.19:.26))
     if(detail){
       if(i<path.length-1)axis=path[i+1].clone().sub(p).normalize()
       const u=axis.clone().cross(v).normalize();v=u.clone().cross(axis)
       const start=tubes.length/3
       for(let j=0;j<6;j++){
         const theta=j*TAU/6
         tubes.push(...p.clone().addScaledVector(v,Math.cos(theta)*w).addScaledVector(u,Math.sin(theta)*w))
         tone.push(...rgb(c,k*(.079+.06*Math.sin(theta))))
         const x=start+j,y=start+(j+1)%6
         if(i)indices.push(x-6,x,y,y,y-6,x-6)
       }
       dust.add(p,.32+w*6,c,k*.085,1)
       if(r()<.19){
         const tip=p.clone().addScaledVector(randVec(r),w+.025+r()*.055)
         line(p,tip,c,k*.37);dust.add(tip,.024+r()*.02,c,k*.63)
       }
       if(i&&r()<.045)twig(p,axis.clone().addScaledVector(randVec(r),1.25).normalize(),.2+r()*.42,1,r,k*.43,c)
     }
     prev=p
   }
   return {path,axis}
 }
 function finish(){
   const g=buffer(tubes,tone);g.setIndex(indices)
   scene.add(new T.Mesh(g,new T.MeshBasicMaterial({...blend,side:T.DoubleSide})))
   scene.add(new T.LineSegments(buffer(lines,col),new T.LineBasicMaterial(blend)))
   sprites(dust)
 }
 return {cell,branch,finish,dust}
}

// Local layout uses polar sectors and recursive forks. Forks are not notes.
function local(g,root,others){
 const r=seed(root.id),center=V(-.38,.12,.15)
 root.p=center;root.size=.265;root.light=1.36;root.root=true;view=[root]
 g.cell(root,true)
 const sectors=Math.min(others.length,9,Math.ceil(Math.sqrt(others.length)*1.52))
 const order=[0,4,7,2,5,1,8,3,6].filter(i=>i<sectors)
 const count=Math.min(34,others.length)
 const groups=Array.from({length:sectors},()=>[])
 others.slice(0,count).sort((a,b)=>a.id.localeCompare(b.id)).forEach((n,i)=>groups[Math.floor(i*sectors/count)].push(n))
 function fork(p,items,dir,thick,k,prefix){
   if(!items.length)return
   if(items.length===1){
     const n=items[0]
     const {path}=g.branch(p,n.p,dir,thick,.006,k,r,ice)
     n.path=prefix.concat(path);pathsByPair.push({a:root.id,b:n.id,path:n.path});g.cell(n,true);view.push(n);return
   }
   const mid=items.reduce((v,n)=>v.add(n.p),V()).multiplyScalar(1/items.length)
   const to=mid.clone().sub(p).normalize()
   const point=p.clone().lerp(mid,.36+r()*.1).addScaledVector(randVec(r),.21)
   const w=thick>.04?.019:.012
   const {path,axis}=g.branch(p,point,dir,thick,w,k,r,ice)
   const split=Math.ceil(items.length/2)
   for(const part of [items.slice(0,split),items.slice(split)])
     fork(point,part,axis.clone().lerp(to,.18),w*1.6,k*.91,prefix.concat(path))
 }
 groups.forEach((group,j)=>{
   const sector=order[j],angle=(sector+.14)*TAU/sectors
   const depth=[-.8,1.2,-1.3,-1,.75,-1.6,.9,-.4,1.5][sector]
   group.forEach((n,i)=>{
     const a=angle+((i+.45)/group.length-.5)*TAU/sectors*.87
     const len=[.95,.57,.78,1.06][i%4]*(.91+r()*.16)
     const z=depth+r()*1.6-.8
     n.p=V(Math.cos(a)*5.44*len,Math.sin(a)*3.18*len,z)
     n.size=(i===0?.158:i===1?.108:.042)+r()*.054
     n.light=.50+r()*.37+z*.09
   })
   fork(center,group,null,.074,.78+depth*.18,[])
 })
 // Remaining direct neighbours sit in a deeper layer; reveal the full set in overview.
 for(let i=count;i<others.length;i++){
   const n=others[i],a=i*2.4,rad=.4+r()*.95
   n.p=V(Math.cos(a)*9*rad,Math.sin(a)*5.4*rad,-4-r()*6)
   n.size=.055+r()*.11;n.light=.14+r()*.22
   n.path=g.branch(center,n.p,null,0,0,.075,r,ice,false).path
   pathsByPair.push({a:root.id,b:n.id,path:n.path});g.cell(n,false);view.push(n)
 }
}
// Semantic paths never enter the agent signal or reinforcement routes.
function inferred(pairs){
 const lookup=new Map(view.map(n=>[n.id,n]))
 const points=[],tones=[]
 for(const {a,b,score} of pairs){
   const x=lookup.get(a),y=lookup.get(b)
   if(!x||!y)continue
   const v=y.p.clone().sub(x.p)
   const mid=x.p.clone().lerp(y.p,.5).addScaledVector(v.clone().cross(randVec(seed(a+b))).normalize(),Math.min(1,v.length()*.2))
   const curve=new T.QuadraticBezierCurve3(x.p,mid,y.p)
   const steps=Math.max(8,Math.ceil(v.length()*12))
   const contrast=focus?1.05:Math.min(.63,.27+Math.max(0,score-.6)*.9)*Math.min(1,4/Math.max(1,v.length()))
   const shade=rgb([.65,.29,1],contrast*score)
   for(let i=0;i<steps;i++){
     points.push(...curve.getPoint(i/steps),...curve.getPoint((i+.58)/steps))
     tones.push(...shade,...shade)
   }
 }
 if(points.length)scene.add(new T.LineSegments(buffer(points,tones),new T.LineBasicMaterial(blend)))
}
function overview(g,nodes,edges){
 const r=seed('cachespark'),byId=new Map(nodes.map(n=>[n.id,n]))
 const sorted=[...nodes].sort((a,b)=>b.degree-a.degree)
 for(const n of sorted){
   n.p=V(...n.xyz)
   n.size=.052+.017*Math.sqrt(n.degree);n.light=n.degree?.55:.36
   g.cell(n,n.degree>=8)
 }
 const seen=new Set()
 for(const [a,b] of edges){
   const x=byId.get(a),y=byId.get(b),id=[a,b].sort().join('|')
   if(!x||!y||seen.has(id))continue
   seen.add(id)
   const direct=Math.min(x.degree,y.degree)<=3
   const path=g.branch(x.p,y.p,null,.02,.004,direct?.27:.12,r,x.color||ice,false).path
   pathsByPair.push({a,b,path})
   if(!x.routes)x.routes=[]
   if(!y.routes)y.routes=[]
   if(x.routes.length<12)x.routes.push(path.slice().reverse())
   if(y.routes.length<12)y.routes.push(path)
   if(!x.path)x.path=path
   if(!y.path)y.path=path
 }
 view=sorted
}
// One strip per real route. Arc length keeps the electric kinks small on long fibres.
function current(paths,color,accentMode=false){
 const xyz=[],along=[],offset=[],dir=[],idx=[]
 for(const {path,phase,speed} of paths){
   const points=path.filter((p,i)=>!i||p.distanceToSquared(path[i-1])>1e-9)
   if(points.length<2)continue
   const arc=[0]
   for(let i=1;i<points.length;i++)arc.push(arc[i-1]+points[i].distanceTo(points[i-1]))
   for(let i=0;i<points.length;i++){
     const v=points[Math.min(i+1,points.length-1)].clone().sub(points[Math.max(0,i-1)]).normalize()
     const j=xyz.length/3
     for(const side of [-1,1]){
       xyz.push(...points[i]);dir.push(...v)
       along.push(arc[i]/arc.at(-1),side);offset.push(phase,speed,arc.at(-1))
     }
     if(i)idx.push(j-2,j-1,j,j,j-1,j+1)
   }
 }
 if(!idx.length)return null
 const geom=new T.BufferGeometry()
 geom.setIndex(idx)
 for(const [name,array,d] of [['position',xyz,3],['tangent3',dir,3],['coord',along,2],['rate',offset,3]])geom.setAttribute(name,new T.Float32BufferAttribute(array,d))
 // A read is painted over the ambient fibres. Additive mixing alone turns
 // even a saturated model color white in the busiest parts of the graph.
 const material=new T.ShaderMaterial({...blend,vertexColors:false,side:T.DoubleSide,
   ...(accentMode?{blendSrc:T.SrcAlphaFactor,blendDst:T.OneMinusSrcAlphaFactor,depthTest:false}:{}),
   uniforms:{tint:{value:color},clock:{value:0},power:{value:1},accentMode:{value:accentMode?1:0},height:{value:innerHeight}},
   vertexShader:`
     attribute vec3 tangent3;
     attribute vec2 coord;
     attribute vec3 rate;
     uniform float accentMode,height;
     varying vec2 v;
     varying vec3 params;
     void main(){
       vec4 p=modelViewMatrix*vec4(position,1.);
       vec3 axis=mat3(modelViewMatrix)*tangent3;
       vec2 across=normalize(vec2(-axis.y,axis.x)+vec2(.00001));
       float pixel=2.*max(.05,-p.z)/(height*projectionMatrix[1][1]);
       p.xy+=across*coord.y*mix(.133,12.*pixel,accentMode);
       gl_Position=projectionMatrix*p;
       v=coord;params=rate;
     }`,
   fragmentShader:`
     varying vec2 v;
     varying vec3 params;
     uniform vec3 tint;
     uniform float clock,power,accentMode;
     float hash(float x){
       x=fract(x*.1031);
       x*=x+33.33;
       return fract(x*(x+x))*2.-1.;
     }
     float zig(float x,float tick){
       float k=floor(x)+tick*37.;
       return mix(hash(k),hash(k+1.),fract(x));
     }
     float strand(float d,float width){
       float aa=clamp(.55*fwidth(d),.015,.62);
       return (1.-smoothstep(max(0.,width-aa),width+aa,abs(d)))*min(1.,1.55*width/aa);
     }
     void main(){
       float len=params.z;
       float span=clamp(.78/len,.055,.28);
       float front=fract(clock*params.y+params.x)*2.1;
       float t=(front-v.x)/span;
       float pulse=smoothstep(0.,.07,t)*(1.-smoothstep(.72,1.,t));
       float x=v.x*len*12.+params.x*59.;
       float beat=clock*9.+params.x*13.;
       float tick=floor(beat);
       float bend=mix(zig(x,tick),zig(x,tick+1.),smoothstep(.42,1.,fract(beat)));
       if(accentMode>.5){
         // Two fronts on long paths, with staggered timing on neighbouring branches.
         float cycles=clamp(len*.38,1.,2.);
         float lag=fract(clock*.78+params.x-v.x*cycles);
         float packet=smoothstep(0.,.035,lag)*(1.-smoothstep(.10,.46,lag));
         float ridge=v.y-(.055+.18*packet)*bend;
         float wire=strand(ridge,.090+.056*packet);
         float leader=strand(ridge,.052)*packet;
         float branch=strand(ridge+.43*lag*3.+.08*zig(x*1.7,tick),.046)*packet;
         float halo=exp(-abs(ridge)*3.8)*(1.-smoothstep(.64,1.,abs(v.y)));
         float alpha=clamp(.92*wire+.76*branch+halo*(.46+.84*packet),0.,1.);
         vec3 ink=mix(tint*(.78+.52*packet),vec3(1.),.80*leader);
         gl_FragColor=vec4(ink,alpha*power);
         return;
       }
       float d=v.y-.48*bend-.13*zig(2.3*x,tick);
       float arc=1.44*strand(d,.066)+.55*exp(-abs(d)*6.);
       float split=clamp((t-.25)*2.3,0.,1.);
       float fork=strand(d+split*(.58+.18*zig(x*1.6,tick)),.046)*sin(split*3.141593);
       float spark=(arc+.82*fork)*pulse*(1.06+.16*sin(beat*2.4));
       vec3 light=mix(tint,vec3(1.),.12)*spark;
       gl_FragColor=vec4(light*power*(1.-smoothstep(.78,1.,abs(v.y))),0.);
     }`
 })
 material.forceSinglePass=true
 const obj=new T.Mesh(geom,material)
 if(accentMode){obj.renderOrder=8;obj.frustumCulled=false}
 scene.add(obj);return obj
}
const colors={related:[.86,.25,1],codex:[.012,.77,1],grok:[1,.21,.024]}
const live=new Map()
function removeGlow(k){
 const item=live.get(k)
 if(!item)return
 for(const o of [item.wave,item.glow])if(o){scene.remove(o);o.geometry.dispose();o.material.dispose()}
 live.delete(k)
}
export function highlight(id,who,ts=Date.now(),ink){
 const n=view.find(v=>v.id===id)
 if(!n||(!ink&&!Object.hasOwn(colors,who)))return false
 if(fixed!==null)return true
 const color=ink?[1,3,5].map(i=>parseInt(ink.slice(i,i+2),16)/255):colors[who],key=who+':'+id
 removeGlow(key)
 if(live.size>=16)removeGlow(live.keys().next().value)
 const paths=who==='related'?[]:n.root?view.filter(v=>v.path).slice(0,9).map(v=>v.path.slice().reverse()):n.routes||[n.path].filter(Boolean)
 const offset=seed(who+':'+id)()
 const wave=theme.enabled&&current(paths.map((path,i)=>({path,phase:offset+i*.115,speed:.83})),color,true)
 const pts=group()
 pts.add(n.p,Math.max(1.5,n.size*14),color,2.1,1)
 pts.add(n.p,Math.max(.55,n.size*5),color,.96)
 live.set(key,{wave,glow:sprites(pts),born:performance.now()-Math.max(0,Date.now()-ts)})
 return true
}
let pathsByPair=[],reinforced=null
export function reinforce(weights){
 if(reinforced){scene.remove(reinforced);reinforced.geometry.dispose();reinforced.material.dispose();reinforced=null}
 const coords=[],colors=[],idx=[]
 for(const {a,b,path} of pathsByPair){
   const heat=focus?Math.min(1,(weights[a]||0)*.18+(weights[b]||0)*.82):Math.min(1,((weights[a]||0)+(weights[b]||0))*.48)
   if(heat<.01)continue
   let prev
   for(let i=0;i<path.length;i++){
     const p=path[i]
     if(prev&&prev.distanceToSquared(p)<1e-10)continue
     const tangent=(path[i+1]||p).clone().sub(prev||p).normalize()
     let v=V(0,0,1).cross(tangent)
     if(v.lengthSq()<.001)v=V(1,0,0)
     v.normalize();const u=tangent.clone().cross(v)
     const start=coords.length/3
     for(let j=0;j<5;j++){
       const r=.005+.020*heat,theta=TAU*j/5
       coords.push(...p.clone().addScaledVector(u,Math.sin(theta)*r).addScaledVector(v,Math.cos(theta)*r))
       colors.push(...rgb(toneOf(theme.fibre),heat*.24))
       const k=start+j,l=start+(j+1)%5
       if(prev)idx.push(k-5,k,l,l,l-5,k-5)
     }
     prev=p
   }
 }
 if(!coords.length)return
 const geo=buffer(coords,colors);geo.setIndex(idx)
 reinforced=new T.Mesh(geo,new T.MeshBasicMaterial({...blend,side:T.DoubleSide}))
 scene.add(reinforced)
}
export function render(data,rootId,edges,choose,keep=false,changed=[],pairs=[]){
 for(const o of [...scene.children]){scene.remove(o);o.geometry.dispose();o.material.dispose()}
 pathsByPair=[];reinforced=null;live.clear();beacon=null
 labels.replaceChildren();signals=[];markers=[];focus=rootId
 for(const n of data)n.color=toneOf(theme.byFolder&&Object.hasOwn(theme.groups,n.group)?theme.groups[n.group]:theme.cell)
 const g=buildGraph(),r=seed('dust'),root=data.find(n=>n.id===rootId)
 if(root)local(g,root,data.filter(n=>root.adj.has(n.id)))
 else overview(g,data,edges)
 if(root){
   const near=pairs.filter(e=>e.a===root.id||e.b===root.id)
   near.forEach(({a,b},i)=>{
     const n=data.find(n=>n.id===(a===root.id?b:a))
     if(!n||view.includes(n))return
     const angle=(i+.25)*TAU/near.length
     n.p=V(3.6*Math.cos(angle),2.55*Math.sin(angle),1.45)
     n.size=.144;n.light=.95;view.push(n);g.cell(n,true)
   })
   inferred(near)
 }else inferred(pairs)
 for(let i=0;i<5300;i++){
   const p=V((r()-.5)*28,(r()-.5)*17,r()*17-12)
   g.dust.add(p,.009+r()**3*.036,ice,.04+r()**4*.33)
   if(i%23===0)g.dust.add(p,.07+r()*.35,blue,.05+r()*.07,1)
 }
 g.finish()
 for(const n of view){
   if(n.path&&n.light>.41&&(focus||n.degree>=4))signals.push({path:n.path,phase:r(),speed:.37+r()*.24})
 }
 particles=theme.enabled&&current(signals,toneOf(theme.current))
 const ranked=[...view].sort((a,b)=>b.size*b.light-a.size*a.light)
 for(const n of ranked.slice(0,12)){
   const el=document.createElement('button'),span=document.createElement('span')
   el.className='marker'+(n.root?' primary':'');el.title=n.id
   span.textContent=n.id==='HANDOFF.md'?'HANDOFF':n.name
   el.append(span);el.onclick=()=>choose(n.id)
   labels.append(el);markers.push({el,n})
 }
 if(!keep)home()
 flash(changed);draw(0)
}
export function home(){fly={pos:V(0,0,dist*(focus?1:1.37)),target:V(),start:performance.now()}}
export function zoom(k){fly={pos:camera.position.clone().sub(controls.target).multiplyScalar(k).add(controls.target),target:controls.target.clone(),start:performance.now()}}
let beacon,blinkStart
export function flash(ids){
 if(beacon){scene.remove(beacon);beacon.geometry.dispose();beacon.material.dispose();beacon=null}
 const targets=view.filter(n=>ids.includes(n.id))
 if(!targets.length||reduced||fixed!==null)return
 const pts=group()
 for(const n of targets){
   pts.add(n.p,Math.max(1,n.size*14),[.25,1,.64],1.1,1)
   if(n.path)for(const v of n.path)pts.add(v,.17,[.21,1,.58],.63,1)
 }
 blinkStart=performance.now();beacon=sprites(pts)
}
export function tags(){showLabels=!showLabels;labels.hidden=!showLabels;return showLabels}
export function clearLive(){for(const k of live.keys())removeGlow(k)}
export function toggle(){playing=!playing;return playing}
export function moving(){return playing}
controls.addEventListener('start',()=>fly=null)
function draw(dt){
 if(fly){
   const f=reduced||fixed!==null?1:1-Math.exp(-dt*7)
   camera.position.lerp(fly.pos,f);controls.target.lerp(fly.target,f)
   if(performance.now()-fly.start>1100||f===1)fly=null
 }
 controls.autoRotate=playing&&!fly;controls.update(dt)
 camera.updateMatrixWorld()
 if(particles){
   particles.material.uniforms.clock.value=time
   particles.material.uniforms.power.value=live.size ? .12 : 1
 }
 for(const o of scene.children)if(o.isPoints){
   o.material.uniforms.scale.value=surface.height*.5*camera.projectionMatrix.elements[5]
   o.material.uniforms.clock.value=time
 }
 for(const [key,{wave,glow,born}] of live){
   const age=(performance.now()-born)/1000
   if(age>14){removeGlow(key);continue}
   const power=Math.min(1,(14-age)*.33)
   glow.material.uniforms.scale.value*=power
   if(wave){
      wave.material.uniforms.height.value=innerHeight
      wave.material.uniforms.clock.value=playing?age:1
      wave.material.uniforms.power.value=power
   }
 }
 if(beacon){
   const elapsed=(performance.now()-blinkStart)/2300
   if(elapsed>1)flash([])
   else beacon.material.uniforms.scale.value*=1.18-elapsed
 }
 const occupied=[]
 for(const {el,n} of markers){
   const v=n.p.clone().project(camera)
   const x=(v.x+1)*innerWidth/2+9,y=(1-v.y)*innerHeight/2+12+n.size*innerHeight*.084
   const hide=v.z>1||v.z<0||x<Math.min(165,innerWidth*.2)||x>innerWidth-142||y<(innerWidth<850?175:85)||y>innerHeight-135||occupied.length>=(innerWidth<850?2:5)||occupied.some(p=>Math.abs(x-p.x)<190&&Math.abs(y-p.y)<75)
   el.hidden=hide
   if(!hide){occupied.push({x,y});el.style.transform='translate('+Math.round(x)+'px,'+Math.round(y)+'px)'}
 }
 renderer.render(scene,camera)
}
function frame(ms){
 if(document.hidden)return
 const dt=Math.min(.075,Math.max(0,(ms-now)/1000));now=ms
 if(playing)time+=dt
 draw(dt)
}
renderer.setAnimationLoop(frame)
export function interact(choose){
 const tip=document.querySelector('#tip')
 let start
 function pick(e){
   let hit=null,d=Infinity
   for(const n of view){
     const p=n.p.clone().project(camera)
     if(p.z>1||p.z<0)continue
     const len=Math.hypot((1+p.x)*innerWidth/2-e.clientX,(1-p.y)*innerHeight/2-e.clientY)
     const size=Math.max(10,n.size*innerHeight*1.35/n.p.distanceTo(camera.position))
     if(len<size&&len/size<d){d=len/size;hit=n}
   }
   return hit
 }
 surface.onpointerdown=e=>{tip.hidden=true;start=V(e.clientX,e.clientY)}
 surface.onpointermove=e=>{
   if(e.buttons)return
   const n=pick(e)
   surface.style.cursor=n?'pointer':'grab';tip.hidden=!n
   if(n){tip.textContent=n.id;tip.style.left=Math.min(e.clientX+15,innerWidth-300)+'px';tip.style.top=e.clientY-46+'px'}
 }
 surface.onpointerleave=()=>tip.hidden=true
 surface.onclick=e=>{
   const n=pick(e)
   if(n&&start?.distanceTo(V(e.clientX,e.clientY))<6){tip.hidden=true;choose(n.id)}
 }
}
window.addEventListener('pagehide',e=>{
 if(e.persisted)return
 renderer.setAnimationLoop(null);controls.dispose()
 for(const o of scene.children){o.geometry.dispose();o.material.dispose()}
 renderer.dispose()
})
