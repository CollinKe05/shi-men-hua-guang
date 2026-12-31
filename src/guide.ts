import {Vector3} from 'three'
import tree from '../model/directions.json'
import {eyeHeight,type CampusNav} from './navigation'
import {fromLocal,toLocal,type Room,type Point} from './plans'
import {landing} from './landmarks'
import {WalkingRoute,roomFocus,guidedStop,type Stop} from './route'

type Position=Point & {y:number}
type Place={name:string;position:number[];bearing:number;distance:number}
type Edge={from:number;to:number;label:string;length:number}
type Join={edge:Edge;point:Position;along:number;cost:number;access:Position[]}
type State={p:Position;parent?:State;cost:number;i:number;j:number}
type Job={value:number;id:number}

const flat=(a:Point,b:Point)=>Math.hypot(a.x-b.x,a.z-b.z)
const xyz=(v:Position)=>({x:v.x,y:v.y,z:v.z})
const points=tree.points.map(([,x,z],i)=>({x,z,y:tree.heights[i]/1000+eyeHeight}))
const links:Edge[]=[],rows:Edge[][]=points.map(()=>[])
function add(a:number,b:number,label:number){
 const length=flat(points[a],points[b])
 const edge={from:a,to:b,length,label:tree.labels[label]}
 links.push(edge)
 rows[a].push(edge)
 rows[b].push({...edge,from:b,to:a})
}
tree.points.forEach(([a,,,label],i)=>{if(a>=0)add(a,i,label)})
for(const [a,b,label] of tree.links)add(a,b,label)

class Queue{
 jobs:Job[]=[]
 put(value:number,id:number){
  const q=this.jobs
  let n=q.length
  while(n>0){
   const j=(n-1)>>1
   if(q[j].value<=value)break
   q[n]=q[j];n=j
  }
  q[n]={value,id}
 }
 take(){
  const q=this.jobs,r=q[0],v=q.pop()!
  if(q.length){
   let i=0
   while(i*2+1<q.length){
    let j=i*2+1
    if(j+1<q.length&&q[j+1].value<q[j].value)j++
    if(q[j].value>=v.value)break
    q[i]=q[j];i=j
   }
   q[i]=v
  }
  return r
 }
}

// Only move a probe here. The player's position is exclusively updated by the
// normal walking controls, even at the start, landing and last few centimetres.
function segment(nav:CampusNav,p:Position,q:Point){
 const test=new Vector3(p.x,p.y,p.z)
 const n=Math.max(1,Math.ceil(flat(p,q)/.095))
 const dx=(q.x-p.x)/n,dz=(q.z-p.z)/n
 for(let i=0;i<n;i++)if(!nav.move(test,dx,dz))return
 return xyz(test)
}
const streetEdge=(edge:Edge)=>edge.from>=tree.streetStart||edge.to>=tree.streetStart
function projections(p:Position,streets:boolean){
 const result:Join[]=[]
 for(const edge of links){
  if(!streets&&streetEdge(edge))continue
  const a=points[edge.from],b=points[edge.to]
  const dx=b.x-a.x,dz=b.z-a.z
  const t=Math.max(0,Math.min(1,((p.x-a.x)*dx+(p.z-a.z)*dz)/Math.max(1e-10,edge.length**2)))
  const q={x:a.x+t*dx,z:a.z+t*dz,y:a.y+t*(b.y-a.y)}
  const dy=Math.abs(q.y-p.y),d=flat(p,q)
  // Reject the deck overhead and the storey above a door. Slopes are
  // checked against the actual treads again before accepting a join.
  if(dy>2.12||d>146)continue
  result.push({edge,point:q,along:t*edge.length,cost:d+dy*2.15,access:[]})
 }
 result.sort((a,b)=>a.cost-b.cost)
 return result
}
function matches(hit:Position|undefined,q:Position){
 return !!hit&&Math.abs(hit.y-q.y)<.24
}
const nextFrame=()=>new Promise<void>(resolve=>setTimeout(resolve,0))
// A wing can have many closely spaced doors. In a furnished room the only
// useful target is its own door, not the hallway or the room behind a wall.
// Search in the room's axes using the same furniture and stage footprints as
// the walker, then certify the simplified path against the full 3D scene.
async function leaveRoom(nav:CampusNav,p:Position,cancel?:AbortSignal){
 const inside=nav.indoor?.(p,p.y-eyeHeight)
 if(!inside)return
 const {room,building,elevation}=inside
 const id=(tree.destinations as Record<string,number>)[building+'/'+room.number]
 if(!Number.isInteger(id))return
 const door=endpoint(id),dest=door.point
 if(flat(p,dest)<.96)return
 if(matches(segment(nav,p,dest),dest)){
  door.access=[p,dest]
  return door
 }
 const origin=toLocal(room,p.x,p.z)
 const start:State={p,cost:0,i:0,j:0}
 // For raised platforms the foot height on the *previous* step decides
 // whether the next tread can be reached. Never walk off the high edge.
 function probe(a:Position,b:Point){
  const n=Math.max(1,Math.ceil(flat(a,b)/.093))
  const q=xyz(a)
  for(let t=1;t<=n;t++){
   q.x=a.x+(b.x-a.x)*t/n;q.z=a.z+(b.z-a.z)*t/n
   const foot=q.y-eyeHeight
   const height=nav.platform?.(q,foot)??elevation
   if(height>foot+.284||height<foot-.383||nav.furniture?.(q,height))return
   q.y=height+eyeHeight
  }
  return q
 }
 function simplify(last:State){
  const path:Position[]=[dest]
  for(let a:State|undefined=last;a;a=a.parent)path.push(a.p)
  path.reverse()
  const out=[path[0]]
  for(let i=0;i<path.length-1;){
   let j=path.length-1
   while(j>i&&(!matches(probe(path[i],path[j]),path[j])||
      !matches(segment(nav,path[i],path[j]),path[j])))j--
   if(j===i)return
   out.push(path[j]);i=j
  }
  return out
 }
 let tick=performance.now()
 for(const stride of [.322,.188]){
  const queue=new Queue(),states=[start],best=new Map<number,number>([[0,0]])
  queue.put(0,0)
  while(queue.jobs.length&&states.length<10000){
   if(cancel?.aborted)throw Error('已取消带路。')
   if(performance.now()-tick>12){await nextFrame();tick=performance.now()}
   const node=states[queue.take().id]
   if(node.cost>best.get(node.i*2048+node.j)!)continue
   if(flat(node.p,dest)<2.1&&matches(probe(node.p,dest),dest)){
    const path=simplify(node)
    if(!path)break
    door.access=path
    return door
   }
   for(let u=-1;u<=1;u++)for(let v=-1;v<=1;v++){
    if(!u&&!v)continue
    const i=node.i+u,j=node.j+v,k=i*2048+j
    const cost=node.cost+stride*(u&&v?Math.SQRT2:1)
    if(cost>=(best.get(k)??Infinity)-1e-5)continue
    const x=origin.x+stride*i,z=origin.z+stride*j
    if(Math.abs(x)>room.width/2-.278||Math.abs(z)>room.depth/2-.278)continue
    const q=probe(node.p,fromLocal(room,x,z))
    if(!q)continue
    best.set(k,cost)
    queue.put(cost+flat(q,dest)*1.18,states.length)
    states.push({i,j,cost,p:q,parent:node})
   }
  }
 }
}
async function join(nav:CampusNav,p:Position,cancel?:AbortSignal):Promise<Join>{
 if(cancel?.aborted)throw Error('已取消带路。')
 const indoor=await leaveRoom(nav,p,cancel)
 if(indoor)return indoor
 const candidates=projections(p,!!nav.streetPlan)
 const clear=(a:Position,b:Position)=>matches(segment(nav,a,b),b)
 for(const target of candidates.slice(0,25)){
  if(clear(p,target.point)){target.access=[xyz(p),target.point];return target}
 }
 // A straight line to the aisle can cross a desk. Resolve such starts
 // with a bounded local search, including diagonals and a clearance test.
 // Do not pre-load or mutate other wings while trying candidate steps.
 if(!candidates.length)throw Error('当前位置附近没有接通的步道。')
 const nearby=candidates.slice(0,10)
 const stride=nearby[0].cost>16?.714:.363
 const first:State={p:xyz(p),cost:0,i:0,j:0}
 const todo=new Queue(),states=[first],best=new Map<number,number>([[0,0]])
 todo.put(0,0)
 let tick=performance.now()
 const key=(i:number,j:number)=>i*1024+j
 while(todo.jobs.length&&states.length<5800){
  if(cancel?.aborted)throw Error('已取消带路。')
  if(performance.now()-tick>12){await nextFrame();tick=performance.now()}
  const current=states[todo.take().id]
  if(current.cost>best.get(key(current.i,current.j))!)continue
  for(const goal of nearby){
   if(flat(current.p,goal.point)>2.7||!clear(current.p,goal.point))continue
   const path:Position[]=[goal.point]
   for(let node:State|undefined=current;node;node=node.parent)path.push(node.p)
   path.reverse()
   const out=[path[0]]
   for(let i=0;i<path.length-1;){
    let j=path.length-1
    while(j>i+1&&!clear(path[i],path[j]))j--
    out.push(path[j]);i=j
   }
   goal.access=out
   return goal
  }
  for(let u=-1;u<=1;u++)for(let v=-1;v<=1;v++){
   if(!u&&!v)continue
   const i=current.i+u,j=current.j+v,k=key(i,j)
   const cost=current.cost+stride*(u&&v?Math.SQRT2:1)
   if(cost>82||cost>=(best.get(k)??Infinity)-1e-5)continue
   const q=segment(nav,current.p,{x:p.x+i*stride,z:p.z+j*stride})
   if(!q||Math.abs(q.y-p.y)>2.14)continue
   const h=Math.min(...nearby.map(t=>flat(q,t.point)))
   best.set(k,cost)
   todo.put(cost+h*1.32,states.length)
   states.push({p:q,i,j,parent:current,cost})
  }
 }
 throw Error('附近的通道被挡住了。走到过道或门口可以重新规划。')
}

function endpoint(id:number):Join{
 const edge={from:id,to:id,label:'目的地',length:0}
 return {edge,point:points[id],along:0,cost:0,access:[points[id]]}
}
function shortest(a:Join,b:Join){
 // A trip between two on-campus positions should never leave the
 // grounds for a shortcut through the surrounding road network.
 const streets=streetEdge(a.edge)||streetEdge(b.edge)
 const queue=new Queue(),cost=new Float64Array(points.length).fill(Infinity)
 const prev:(Edge|undefined)[]=new Array(points.length)
 function seed(id:number,dist:number){
  if(dist>=cost[id])return
  cost[id]=dist;queue.put(dist,id)
 }
 seed(a.edge.from,a.along);seed(a.edge.to,a.edge.length-a.along)
 while(queue.jobs.length){
  const {value,id}=queue.take()
  if(value>cost[id])continue
  if(value>Math.max(cost[b.edge.from],cost[b.edge.to]))break
  for(const edge of rows[id]){
   if(!streets&&streetEdge(edge))continue
   const next=value+edge.length*(edge.label==='楼梯'?1.18:1)
   if(next>=cost[edge.to])continue
   prev[edge.to]=edge;seed(edge.to,next)
  }
 }
 let id=cost[b.edge.from]+b.along<cost[b.edge.to]+b.edge.length-b.along?b.edge.from:b.edge.to
 if(!Number.isFinite(cost[id]))throw Error('没有找到连通的步道。')
 const path:Edge[]=[]
 while(prev[id]){
  const edge=prev[id]!
  path.push(edge);id=edge.from
 }
 return {id,path:path.reverse()}
}

export class LocalWalk extends WalkingRoute{
 constructor(stops:Stop[],readonly building:string,readonly room:Room|undefined,aim:Point,readonly finish:Position){
  super(stops,building+(room?' '+room.number:''),aim)
 }
}

export async function planWalk(nav:CampusNav,eye:Vector3,destination:Place,room?:Room,cancel?:AbortSignal){
 const here=xyz(eye),name=destination.name
 const from=await join(nav,here,cancel)
 let to:Join,aim:Point
 if(room){
  const key=name+'/'+room.number
  const id=(tree.destinations as Record<string,number>)[key]
  if(!Number.isInteger(id))throw Error('没有找到这间房的门口。')
  to=endpoint(id);aim=roomFocus(room)
 }else if(name==='石门校门'){
  to=endpoint(0);aim=points[1]
 }else{
  const target=landing(nav,destination)
  if(!target)throw Error('暂时找不到景点旁的落脚位置。')
  to=await join(nav,target.eye,cancel)
  aim={x:target.eye.x-Math.sin(target.az),z:target.eye.z-Math.cos(target.az)}
 }
 if(cancel?.aborted)throw Error('已取消带路。')
 const stops:Stop[]=[]
 const add=(p:Point,label:string,reverse=false)=>{
  if(stops.length&&flat(p,stops.at(-1)!)<.003)return
  stops.push(guidedStop(p,label,room,reverse))
 }
 for(const p of from.access)add(p,from.edge.from===from.edge.to?'走向房门':'接入步道')
 if(from.edge!==to.edge){
  const {id,path}=shortest(from,to)
  add(points[id],from.edge.label,true)
  for(const e of path)add(points[e.to],e.label,e.label==='走进房间'&&e.to!==to.edge.to)
 }
 add(to.point,to.edge.label)
 for(const p of to.access.slice().reverse())add(p,'靠近'+name)
 if(stops.length<2)throw Error('已经在目的地附近。')
 return new LocalWalk(stops,name,room,aim,to.access[0])
}
