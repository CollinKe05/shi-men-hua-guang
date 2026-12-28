import {fromLocal,makeFloor,type Point} from './plans'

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
 const turn=w.depth/2-w.corridor-.282-Math.ceil(w.height/.354)*.314-.79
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
/** The guide supplies direction and pace only. It cannot set the camera
 * position or change elevation. The normal walker must accept each step. */
export class ClassWalk{
 private schedule=walkToClass()
 readonly stops=this.schedule.result
 readonly start=this.stops[0]
 private lengths=this.stops.map((p,i)=>i?distance(p,this.stops[i-1]):0)
 readonly total=this.lengths.reduce((a,b)=>a+b,0)
 index=1
 remaining=this.total
 paused=false
 blocked=0
 constructor(public yaw=Math.atan2(this.start.x-this.stops[1].x,this.start.z-this.stops[1].z),public pitch=-.062){}
 step(p:Point,dt:number,move:(dx:number,dz:number)=>void){
  if(this.paused)return
  const t=this.stops[this.index]
  const end=!t
  const target=t??fromLocal(this.schedule.room,-this.schedule.room.width*.49,0)
  const heading=Math.atan2(p.x-target.x,p.z-target.z)
  const delta=turn(heading-this.yaw)
  this.yaw+=Math.sign(delta)*Math.min(Math.abs(delta),dt*2.278,Math.abs(delta)*(1-Math.exp(-dt*7.86)))
  this.pitch+=((t?.pitch??-.062)-this.pitch)*(1-Math.exp(-dt*4.01))
  if(end)return Math.abs(delta)<.023?'arrived':undefined
  const d=distance(t,p)
  const speed=t.pace*Math.max(0,Math.cos(Math.min(Math.PI/2,Math.abs(delta)*1.47)))
  // Slow before the landing so the camera can take the turn comfortably.
  const step=Math.min(d,dt*speed,dt*(.83+d*1.94))
  if(step>1e-5&&d>1e-6){
   move((t.x-p.x)*step/d,(t.z-p.z)*step/d)
   this.blocked=distance(t,p)>d-step*.24?this.blocked+dt:0
  }
  if(this.blocked>1.35)return 'blocked'
  const left=distance(t,p)
  this.remaining=left+this.lengths.slice(this.index+1).reduce((a,b)=>a+b,0)
  if(left<.012)this.index++
 }
}
