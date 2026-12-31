import {entries,fromLocal,makeFloor,type Point,type Room} from './plans'
import tree from '../model/directions.json'

export interface Stop extends Point {label:string;pace:number;pitch:number}
export function walkToClass(){
 const result:Stop[]=[]
 function add(label:string,pace:number,pitch:number,...points:Point[]){
  for(const p of points)result.push({...p,label,pace,pitch})
 }
 const A=(x:number,z:number)=>fromLocal({x:76.5,z:-152.4,angle:.766},x,z)
 const a=makeFloor('天佑楼',2),r=a.rooms.find(r=>r.type==='classroom'&&r.number==='202')!
 const w=r.wing,mid=w.depth/2-w.corridor/2
 const p=(x:number,z=mid)=>fromLocal(w,x,z)
 const hall=w.halls[0][0],stair=w.stairs[0]
 const turn=w.depth/2-w.corridor-.282-Math.ceil(w.height/.354)*.314-.567
 add('石门校门',2.84,-.053,A(0,-94.16),A(0,-81.63))
 add('七彩广场',4.24,-.067,A(-3.92,-79.48),A(-8.47,-75.92),A(-8.47,-64.36),A(-8.49,-38.67))
 add('四友图书馆',3.84,-.077,A(-10.01,-24.66),A(-14.45,-22.72),A(-19.01,-17.65),A(-22.1,-9.41),A(-22.25,8.75))
 add('教学楼前路',3.63,-.064,{x:57.18,z:-147.38},{x:60.51,z:-133.83},p(hall,-w.depth/2-6.71))
 add('天佑楼门厅',2.03,-.117,p(hall,-w.depth/2-2.73),p(hall,-w.depth/2+.87),p(hall))
 add('一层外廊',1.86,-.12,p(stair-.88))
 add('上楼',1.56,.177,p(stair-.88,turn))
 add('转向平台',1.31,-.158,p(stair+.88,turn))
 add('二层外廊',1.56,.177,p(stair+.88))
 add('寻找 202 教室',1.765,-.093,p(r.offset))
 add('走进教室',1.39,-.126,fromLocal(r,0,r.depth/2-.669),fromLocal(r,0,.085))
 return {result,room:r}
}

const distance=(p:Point,q:Point)=>Math.hypot(p.x-q.x,p.z-q.z)
const turn=(d:number)=>Math.atan2(Math.sin(d),Math.cos(d))
export function guidedStop(point:Point,text:string,room?:Room,reverse=false):Stop{
 const entering=text==='走进房间'
 const label=entering?(reverse?'走出房间':room?'进入 '+room.number:'房门'):text
 const stair=/梯|阶/.test(text)
 const fast=!stair&&(text==='校园步道'||/桥|路$|街巷$|河畔花园/.test(text))
 return {x:point.x,z:point.z,label,pace:fast?4.26:stair?1.62:entering?1.4:2.46,
   pitch:stair?.053:fast?-.092:-.133}
}
export function routeTo(building:string,room:Room){
 const end=(tree.destinations as Record<string,number>)[building+'/'+room.number]
 if(!Number.isInteger(end))throw Error('找不到房间路线')
 const result:Stop[]=[]
 let index=end
 while(index>=0){
  const [parent,x,z,labelId]=tree.points[index]
  result.push(guidedStop({x,z},tree.labels[labelId],room))
  index=parent
  if(result.length>tree.points.length)throw Error('路线数据不完整')
 }
 result.reverse()
 return {result,room}
}
export function roomFocus(r:Room){
 const study=['lab','computer','classroom','gym'].includes(r.type)
 return fromLocal(r,study?-r.width*.49:0,-r.depth*.11)
}
/** The guide supplies direction and pace only. It cannot set the camera
 * position or change elevation. The normal walker must accept each step. */
export class WalkingRoute{
 readonly start:Stop
 readonly total:number
 private after:Float64Array
 index=1
 remaining:number
 paused=false
 blocked=0
 yaw:number
 pitch=-.062
 constructor(readonly stops:Stop[],readonly title:string,private focus:Point){
  this.start=stops[0]
  if(stops.length<2)throw Error('已在目的地附近')
  this.after=new Float64Array(stops.length)
  for(let i=stops.length-2;i>=0;i--)this.after[i]=this.after[i+1]+distance(stops[i],stops[i+1])
  this.remaining=this.total=this.after[0]
  this.yaw=Math.atan2(this.start.x-stops[1].x,this.start.z-stops[1].z)
 }
 step(p:Point,dt:number,move:(dx:number,dz:number)=>void){
  if(this.paused)return
  const t=this.stops[this.index]
  const end=!t
  const target=t??this.focus
  const heading=Math.atan2(p.x-target.x,p.z-target.z)
  // The eye anticipates a corner before the feet reach it. Follow the
  // centreline exactly so an early turn cannot cut through a wall or rail.
  const d=distance(p,target),next=this.stops[this.index+1]
  const look=t?Math.min(2.92,t.pace*.67+.34):0
  let ahead=0
  if(next&&d<look){
   const a=Math.atan2(t.x-next.x,t.z-next.z)
   const v=1-d/look
   ahead=turn(a-heading)*v*v*(3-2*v)*.671
  }
  const delta=turn(heading+ahead-this.yaw)
  this.yaw+=Math.sign(delta)*Math.min(Math.abs(delta),dt*2.278,Math.abs(delta)*(1-Math.exp(-dt*7.86)))
  this.pitch+=((t?.pitch??-.062)-this.pitch)*(1-Math.exp(-dt*4.01))
  if(end)return Math.abs(delta)<.023?'arrived':undefined
  const speed=t.pace*Math.max(0,Math.cos(Math.min(Math.PI/2,Math.abs(delta)*1.16)))
  // Slow before the landing so the camera can take the turn comfortably.
  const step=Math.min(d,dt*speed,dt*(.83+d*1.94))
  if(step>1e-5&&d>1e-6){
   move((t.x-p.x)*step/d,(t.z-p.z)*step/d)
   this.blocked=distance(t,p)>d-step*.24?this.blocked+dt:0
  }
  if(this.blocked>1.35)return 'blocked'
  const left=distance(t,p)
  this.remaining=left+this.after[this.index]
  if(left<.003)this.index++
 }
}
export class ClassWalk extends WalkingRoute{
 readonly room:Room
 readonly custom:boolean
 constructor(readonly building='天佑楼',room?:Room){
  const schedule=room?routeTo(building,room):walkToClass()
  super(schedule.result,building+' '+schedule.room.number,roomFocus(schedule.room))
  this.custom=!!room;this.room=schedule.room
 }
}

/** The track-side opening is part of the same route graph as the rooms.
 * End in the open gallery instead of choosing a private dorm room. */
export class DormWalk extends WalkingRoute{
 readonly building='4 号楼'
 constructor(){
  const name='4 号楼'
  const entry=entries.find(e=>e.name===name&&!e.priority)!
  const room=makeFloor(name,1).rooms[0]
  const path=routeTo(name,room).result
  const end=path.findIndex(p=>distance(p,{x:entry.to[0],z:entry.to[1]})<.045)
  if(end<1)throw Error('4 号楼操场侧入口未接入校门路线')
  const stops=path.slice(0,end+1).map(p=>{
   if(p.label!=='校园步道')return p
   const label=p.x>104?'七彩广场':p.x>74?'四友图书馆旁':p.x>15?'教学楼前路':
    p.x>-22?'钟麟湖畔':p.x>-58?'操场南侧步道':'4 号楼前路'
   return {...p,label}
  })
  super(stops,name,{x:entry.to[0]+entry.to[0]-entry.point[0],z:entry.to[1]+entry.to[1]-entry.point[1]})
 }
}
