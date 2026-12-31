import {Vector3} from 'three'
import {Heap} from './paving.mjs'

/** The root tree suffices for a walk from the gate. Retain the other
 * corridor, bridge and stair connections for trips starting on campus.
 * Grow a multi-source shortest path forest on the paving to find streets
 * joining separate branches, then keep only walkable, simplified links. */
export function localRoutes({graph,point,level,prev,grid,entriesById,labels,points,put,allows,shorter,nav,eyeHeight}){
 const links=[],seen=new Set(),street=[]
 const pair=(a,b)=>a<b?a+'/'+b:b+'/'+a
 const xy=id=>points[id].slice(1,3)
 const addLink=(a,b,label)=>{
  if(a===b||a===points[b][0]||b===points[a][0])return
  const key=pair(a,b)
  if(seen.has(key))return
  seen.add(key)
  if(!labels.includes(label))labels.push(label)
  links.push([a,b,labels.indexOf(label)])
 }
 const scanned=new Set()
 // Map iteration includes the branch ends registered by the loop itself.
 for(const [id,start] of entriesById){
  let ground=0
  for(const {id:to,label,path} of graph.get(id)??[]){
   if(entriesById.has(to)&&(prev[to]===id||prev[id]===to))continue
   const key=pair(id,to)
   if(scanned.has(key))continue
   scanned.add(key)
   if(to<grid.n&&ground++>0)continue
   if(!allows(path,level(id),level(to),.089)||!allows([...path].reverse(),level(to),level(id),.089))continue
   let k=start
   for(const p of path.slice(1,-1))k=put(k,p,label)
   if(!entriesById.has(to))entriesById.set(to,put(k,point(to),label))
   else addLink(k,entriesById.get(to),label)
  }
 }
 const n=grid.n
 const owner=new Int32Array(n).fill(-1),via=new Int32Array(n).fill(-1)
 const cost=new Float64Array(n).fill(Infinity),heap=new Heap()
 for(const [id,index] of entriesById){
  if(id>=n)continue
  owner[id]=index
  cost[id]=0;heap.push(0,id)
 }
 const crossings=new Map()
 while(heap.data.length){
  const [c,id]=heap.pop()
  if(c!==cost[id]||c>98)continue
  for(const [j,len] of grid.directions){
   const to=id+j
   if(!grid.cost[to]||Math.abs(level(id)-level(to))>.271)continue
   if(Math.abs(j)>1&&j%grid.w!==0){
    const dx=j-Math.sign(j)*grid.w
    if(!grid.cost[id+dx]||!grid.cost[to-dx])continue
   }
   const total=c+len*.5*(grid.cost[id]+grid.cost[to])
   if(total<cost[to]){
    cost[to]=total;via[to]=id;owner[to]=owner[id]
    heap.push(total,to)
   }else if(cost[to]<=c&&owner[to]!==owner[id]){
    // Both sides are settled. Store just the cheapest meeting for a pair.
    const a=owner[id],b=owner[to]
    if(a===points[b][0]||b===points[a][0]||seen.has(pair(a,b)))continue
    const key=pair(a,b),d=total+cost[to]
    const prev=crossings.get(key)
    if(!prev||d<prev.d)crossings.set(key,{id,to,a,b,d})
   }
  }
 }
 function chain(id){
  const route=[]
  while(id!==-1){route.push(id);id=via[id]}
  return route
 }
 for(const {id,to,a,b,d} of crossings.values()){
  const route=[...chain(id).reverse(),...chain(to)]
  const way=[0]
  for(let i=0;i<route.length-1;){
   let k=Math.min(i+52,route.length-1)
   while(k>i+1&&!shorter(route,i,k))k--
   way.push(k);i=k
  }
  const path=way.map(k=>point(route[k]))
  path[0]=xy(a);path[path.length-1]=xy(b)
  // Keep bridges and designated crossings preferable to bare roads.
  const distance=path.slice(1).reduce((l,[x,z],i)=>l+Math.hypot(x-path[i][0],z-path[i][1]),0)
  if(d>Math.max(8,distance*5.8))continue
  const left=level(route[0]),right=level(route.at(-1))
  if(!allows(path,left,right,.076)||!allows([...path].reverse(),right,left,.076))continue
  let k=a
  for(const p of path.slice(1,-1))k=put(k,p,'校园步道')
  addLink(k,b,'校园步道')
  street.push([a,b])
 }
 // Measure actual vertical layers on the compressed model, including
 // intermediate stair landings. Never infer a floor from plan distance.
 const h=[],eye=new Vector3()
 for(const [id,[p,x,z]] of points.entries()){
  if(p<0){h[id]=nav.floorAt(x,z,.112);continue}
  const [,px,pz]=points[p]
  eye.set(px,h[p]+eyeHeight,pz)
  const count=Math.max(1,Math.ceil(Math.hypot(x-px,z-pz)/.081))
  for(let j=0;j<count;j++){
   if(!nav.move(eye,(x-px)/count,(z-pz)/count))throw Error('路线高度不连续 '+p+' → '+id)
  }
  h[id]=eye.y-eyeHeight
 }
 console.log('可选通路',links.length,'其中室外联络',street.length)
 return {links,heights:h.map(v=>Math.round(v*1000))}
}
