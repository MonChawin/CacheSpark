import {forceSimulation,forceManyBody,forceLink,forceCollide,forceX,forceY,forceZ} from 'd3-force-3d'
// Fixed cooling schedule. Only confirmed pairs exert attraction, never suggestions.
export function solve(state){
 const nodes=state.nodes.map(({id})=>({id,degree:0})),map=new Map(nodes.map(n=>[n.id,n]))
 const seen=new Set(),links=[]
 for(const [a,b] of state.edges){
   const k=[a,b].sort().join('\n')
   if(a===b||seen.has(k))continue
   seen.add(k);links.push({source:a,target:b});map.get(a).degree++;map.get(b).degree++
 }
 if(!nodes.length)return {}
 const sim=forceSimulation(nodes,3).stop()
   .force('repel',forceManyBody().strength(-5).distanceMin(1))
   .force('pair',forceLink(links).id(d=>d.id).distance(e=>5+Math.sqrt(Math.max(e.source.degree,e.target.degree))*.65).strength(.32))
   .force('avoid',forceCollide(d=>1.3+.22*Math.sqrt(d.degree)).iterations(2))
   .force('x',forceX().strength(.033)).force('y',forceY().strength(.05)).force('z',forceZ().strength(.062))
 sim.tick(140)
 const extent=['x','y','z'].map(k=>Math.max(1,...nodes.map(n=>Math.abs(n[k]))))
 // Smooth radial magnification keeps dense hubs readable without moving isolated notes inwards.
 return Object.fromEntries(nodes.map(n=>{
   const [x,y,z]=[n.x/extent[0],n.y/extent[1],n.z/extent[2]]
   const lens=1+.86*Math.exp(-2.4*(x*x+y*y+z*z))
   return [n.id,[7*x*lens,4.35*y*lens,3.2*z*lens]]
 }))
}
