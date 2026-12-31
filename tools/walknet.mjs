/** Compress the raster and the campus floor plans into a small walking graph.
 * The viewer can follow the gate tree directly or route from its current position. */
import {readFileSync,writeFileSync} from 'node:fs'
import {Vector3} from 'three'
import {campus,source} from '../tests/scene.mjs'
import {Paving,Heap} from './paving.mjs'
import {footways} from './footways.mjs'
import {localRoutes} from './local-routes.mjs'
import {streetRoutes} from './streetnet.mjs'

const json=p=>JSON.parse(readFileSync('model/'+p+'.json','utf8'))
const {nav,buildings,fromLocal,gates,eyeHeight}=await campus()
const {makeFloor,entries,walkToClass}=await source("export * from './src/plans.ts';export * from './src/route.ts'")
const grid=new Paving(json('walkmap'),buildings)
gates.wanted=true;gates.tick(1)
console.time('室外采样')
grid.evaluate(nav)
console.timeEnd('室外采样')
const delta=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1])
const walk=new Vector3()
function allows(path,start,end,step=.093){
 const [x,z]=path[0],y=nav.floorAt(x,z,start)
 if(y===null)return false
 walk.set(x,y+eyeHeight,z)
 for(const pt of path.slice(1)){
  const dx=pt[0]-walk.x,dz=pt[1]-walk.z,n=Math.ceil(Math.hypot(dx,dz)/step)
  for(let k=0;k<n;k++)if(!nav.move(walk,dx/n,dz/n))return false
 }
 return Math.abs(walk.y-eyeHeight-end)<.182
}
console.time('接入楼栋')
const plan=footways({nav,buildings,fromLocal,makeFloor,entries,source:walkToClass().result[0]},json('routes'),allows,grid)
const {graph,root,doors,vertices,segments,warnings,crossings}=plan
console.timeEnd('接入楼栋')
console.log('房间',Object.keys(doors).length,'走廊',segments.length,'接缝异常',warnings.length,warnings.slice(0,13))
const n=grid.n+vertices.length
const prev=new Int32Array(n),cost=new Float64Array(n),excluded=new Set()
const selected=new Map()
const point=id=>id<grid.n?grid.point(id):vertices[id-grid.n].p
const level=id=>id<grid.n?grid.level[id]:vertices[id-grid.n].h
function solve(){
 prev.fill(-1);cost.fill(Infinity);cost[root.id]=0
 const todo=new Heap()
 todo.push(0,root.id)
 while(todo.data.length){
  const [c,id]=todo.pop()
  if(c>cost[id])continue
  if(id<grid.n){
   for(const [j,len] of grid.directions){
    const to=id+j
    if(!grid.cost[to]||Math.abs(grid.level[id]-grid.level[to])>.274)continue
    const weight=c+len*(grid.cost[id]+grid.cost[to])*.5
    if(weight>=cost[to]||excluded.has(id*n+to))continue
    if(Math.abs(j)>1&&j%grid.w!==0){
     const shift=j-Math.sign(j)*grid.w
     if(!grid.cost[id+shift]||!grid.cost[to-shift])continue
    }
    cost[to]=weight;prev[to]=id
    todo.push(weight,to)
   }
  }
  for(const {id:to,cost:weight} of graph.get(id)??[]){
   const value=c+weight
   if(value>=cost[to]||excluded.has(id*n+to))continue
   prev[to]=id;cost[to]=value
   todo.push(value,to)
  }
 }
 selected.clear()
 const missed=[]
 for(const [key,{id}] of Object.entries({...doors,...crossings})){
  if(!Number.isFinite(cost[id])){missed.push(key);continue}
  for(let k=id;k!==root.id&&!selected.has(k);k=prev[k]){
   const i=prev[k]
   if(i<0)throw Error('未连接 '+k)
   const route=graph.get(i)?.find(e=>e.id===k)
   selected.set(k,route??{label:'校园步道',path:[point(i),point(k)]})
  }
 }
 return missed
}
const verified=new Set()
let missing=[]
for(let round=0;round<20;round++){
 missing=solve()
 const bad=[]
 for(const [id,e] of selected){
  const i=prev[id]
  if(i>=grid.n||id>=grid.n||verified.has(i*n+id))continue
  if(allows(e.path,level(i),level(id),.076)&&allows([...e.path].reverse(),level(id),level(i),.076)){
   verified.add(i*n+id);verified.add(id*n+i)
  }else{
   excluded.add(i*n+id);excluded.add(id*n+i);bad.push([i,id])
  }
 }
 console.log('道路复核',round+1,'选中',selected.size,'移除不可通行段',bad.length)
 if(!bad.length)break
 if(round===19)throw Error('未能收敛')
}
const lost=segments.filter(([s,w,id])=>!Number.isFinite(cost[id])).map(([s,w])=>s+' · '+w)
console.log('缺少接入走廊',lost.length,lost.slice(0,23),'未到达房间',missing.length,missing.slice(0,24))
if(warnings.length||missing.length||lost.length)process.exitCode=1
const summary={}
for(const [,e] of selected)summary[e.label]=(summary[e.label]??0)+1
console.log('经过的桥',Object.keys(summary).filter(t=>t.includes('桥')))
// Collapse shared approaches only after re-walking the proposed straight
// line. A turn at the edge of a wall or the lip of a step is mandatory.
const users=new Map()
for(const [id] of selected)users.set(prev[id],(users.get(prev[id])??0)+1)
const entriesById=new Map(),points=[],labels=[],destinations={}
function put(parent,p,label){
 if(!labels.includes(label))labels.push(label)
 if(parent>=0&&delta(p,points[parent].slice(1,3))<.002)return parent
 const xy=p.map(t=>+t.toFixed(5))
 points.push([parent,...xy,labels.indexOf(label)])
 return points.length-1
}
entriesById.set(root.id,put(-1,root.p,'石门校门'))
function shorter(chain,head,k){
 const left=point(chain[head]),right=point(chain[k])
 const d=delta(left,right),dx=right[0]-left[0],dz=right[1]-left[1]
 if(!d||d>36)return false
 for(let i=head+1;i<k;i++){
  const p=point(chain[i])
  if(Math.abs((p[0]-left[0])*dz-(p[1]-left[1])*dx)>d*.738)return false
 }
 const a=level(chain[head]),b=level(chain[k])
 return allows([left,right],a,b,.045)&&allows([right,left],b,a,.045)
}
function compile(id){
 if(entriesById.has(id))return entriesById.get(id)
 const e=selected.get(id)
 const chain=[id]
 if(id<grid.n){
  while(prev[chain.at(-1)]<grid.n){
   const p=prev[chain.at(-1)]
   chain.push(p)
   if(users.get(p)>1||entriesById.has(p))break
  }
 }
 let parent
 if(chain.length>1){
  chain.reverse()
  parent=compile(chain[0])
  for(let i=0;i<chain.length-1;){
   let k=Math.min(i+52,chain.length-1)
   while(k>i+1&&!shorter(chain,i,k))k--
   parent=put(parent,point(chain[k]),e.label)
   i=k
  }
 }else{
  parent=compile(prev[id])
  for(const p of e.path.slice(1))parent=put(parent,p,e.label)
 }
 entriesById.set(id,parent)
 return parent
}
if(!process.exitCode){
 for(const [key,value] of Object.entries(doors))destinations[key]=compile(value.id)
 for(const node of Object.values(crossings))compile(node.id)
 // The same compressed paths are rechecked in tests, with furniture
 // present. Avoid shipping the full construction and diagnostic records.
 const local=localRoutes({graph,point,level,prev,grid,entriesById,labels,points,put,allows,shorter,nav,eyeHeight})
 const streetStart=streetRoutes({nav,eyeHeight,points,put,labels,...local},json('streets'))
 const bytes=JSON.stringify({points,labels,destinations,...local,streetStart})
 writeFileSync('model/directions.json',bytes+'\n')
 console.log('共享节点',points.length,'路径数据',Buffer.byteLength(bytes),'B')
}
