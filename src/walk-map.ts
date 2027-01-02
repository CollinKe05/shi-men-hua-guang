import plan from '../model/walkmap.json'
import district from '../model/streets.json'
import {buildings,makeFloor,doorWidth,fromLocal,type Floor,type Point} from './plans'
import {wingDistance,eyeHeight,type StreetPlan} from './navigation'
import type {WalkLocation} from './walkthrough'
import type {WalkingRoute} from './route'
import type {Obstacle} from './interior-kit'

type Foot=Point&{y:number}
type Mark=Point&{text:string}
// Keep a single plan of the current wing's furniture. The WeakMap lets a
// streamed floor and its plan leave memory together.
const layouts=new WeakMap<Obstacle[],Path2D>()
function footprints(items:Obstacle[]){
 const previous=layouts.get(items)
 if(previous)return previous
 const shape=new Path2D()
 for(const o of items){
  const c=Math.cos(o.angle),s=Math.sin(o.angle),w=o.width/2,d=o.depth/2
  shape.moveTo(o.x-c*w+s*d,o.z-s*w-c*d)
  shape.lineTo(o.x+c*w+s*d,o.z+s*w-c*d)
  shape.lineTo(o.x+c*w-s*d,o.z+s*w+c*d)
  shape.lineTo(o.x-c*w-s*d,o.z-s*w+c*d)
  shape.closePath()
 }
 layouts.set(items,shape)
 return shape
}
function surface(items:number[][][][]){
 const p=new Path2D()
 for(const polygon of items)for(const ring of polygon){
  for(let i=0;i<ring.length;i++){
   const [x,z]=ring[i]
   if(!i)p.moveTo(x,z)
   else p.lineTo(x,z)
  }
  p.closePath()
 }
 return p
}
// Road labels use the same centre lines as the model. Project onto
// segments so the name survives a bend or a switch to the expanded map.
const named=[{name:'黄岐大桥',path:district.bridge,width:18.5},...district.axes.filter(a=>a.name)]
function roadMark(p:Point){
 let mark:Mark|undefined,best=Infinity
 for(const {name,width,path} of named)for(let j=1;j<path.length;j++){
  const [a,b]=path[j-1],dx=path[j][0]-a,dz=path[j][1]-b
  const u=Math.min(1,Math.max(0,((p.x-a)*dx+(p.z-b)*dz)/(dx*dx+dz*dz)))
  const x=a+dx*u,z=b+dz*u,d=Math.hypot(x-p.x,z-p.z)-width*.5
  if(d>=best||d>5)continue
  best=d;mark={x,z,text:name}
 }
 return mark
}
export function streetName(p:Point){
 const road=roadMark(p)
 if(road)return road.text
 if(Math.hypot(p.x-district.park[0],p.z-district.park[1])<34)return '河畔花园'
 if(p.x< -198&&p.z<83&&p.z> -203)return '西侧街巷'
 if(Math.hypot(p.x-130,p.z+312)<28||Math.hypot(p.x-63,p.z+371)<24)return '北环路码头'
 if(p.z< -249&&p.x>108&&p.x<230)return '北环路江堤'
 return ''
}
const buildingsList=Object.entries(buildings)
const lowerPath=[[78.17,-55.48],[79.41,-52.62],[93.626,-19.32],[94.81,-16.624]]
const bridges=[
 [[79.16,-77.4],[79.16,-67.23],[76.91,-62.87],[101.93,-4.3],[103.55,-.115],[104.08,7.69],[104.46,23.35],[104.34,35.056]],
 [[97.9,-13.73],[106,-13.15],[118.72,-10.53],[130.9,-14.67],[136,-19.46]]
]
/** The inset is north up, in metres. Static paths are tessellated once.
 * Only nearby room outlines need to be detailed. */
export class WalkMap{
 private ctx:CanvasRenderingContext2D
 private expanded=false
 private hidden=false
 private streets=[
  [surface(district.land),'#e2e5d7'],[surface(district.water),'#88bfc4'],[surface(district.docks),'#bba88a']
 ] as const
 private layers=[
  [surface(plan.outline),'#d4dfce'],[surface(plan.field),'#d8bd98'],[surface(plan.roads),'#b3beb8'],
  [surface(plan.paths),'#f9f7ef'],[surface(plan.water),'#88bfc4'],[surface(plan.more),'#86ac87']
 ] as const
 private floors=new Map<string,Floor>()
 private last=-Infinity
 private lastAz=NaN
 private lastX=0
 private lastZ=0
 private lastRoom=''
 constructor(private root:HTMLElement,private canvas:HTMLCanvasElement,private refresh:()=>void){
  this.ctx=canvas.getContext('2d')!
  root.querySelector<HTMLButtonElement>('#mapSize')!.onclick=()=>this.expand()
  root.querySelector<HTMLButtonElement>('#mapFold')!.onclick=()=>this.collapse()
 }
 get large(){return this.expanded&&!this.hidden}
 private resize(){
  this.root.classList.toggle('larger',this.expanded&&!this.hidden)
  this.root.classList.toggle('smaller',this.hidden)
  this.root.querySelector('#mapSize')!.setAttribute('aria-expanded',String(this.large))
  this.root.querySelector('#mapFold')!.setAttribute('aria-label',this.hidden?'显示步行小地图':'收起步行小地图')
  this.last=-Infinity
  this.refresh()
 }
 expand(){this.expanded=!this.expanded||this.hidden;this.hidden=false;this.resize()}
 collapse(){this.hidden=!this.hidden;this.expanded=false;this.resize()}
 draw(now:number,p:Foot,az:number,at:WalkLocation|null,guide:WalkingRoute|null,items?:Obstacle[],lots?:StreetPlan){
  if(this.hidden)return
  const g=this.ctx,c=this.canvas
  const width=c.clientWidth,height=c.clientHeight,dpi=Math.min(2,devicePixelRatio)
  if(!width||!height)return
  const key=(at?.building??'')+at?.storey+at?.room?.number+String(guide?.index)+Boolean(lots)
  if(c.width!==Math.round(width*dpi)||c.height!==Math.round(height*dpi)){
   c.width=Math.round(width*dpi);c.height=Math.round(height*dpi)
  }else if(now-this.last<38&&key===this.lastRoom&&Math.abs(az-this.lastAz)<.004&&Math.hypot(p.x-this.lastX,p.z-this.lastZ)<.125)return
  this.last=now;this.lastX=p.x;this.lastZ=p.z;this.lastAz=az;this.lastRoom=key
  const floor=at?.storey??Math.max(1,1+Math.round((p.y-eyeHeight-.3)/3.72))
  const close=Boolean(at)||buildingsList.some(([,b])=>b.wings.some(w=>wingDistance(p,w)<4.5))
  const room=at?.room
  const extent=room?Math.max(room.width,room.depth):0
  const scale=width/(close?(this.large?Math.max(53,extent*1.72):Math.max(29,extent*.79)):(this.large?174:91))
  const cx=width/2,cy=height/2,range=Math.hypot(width,height)/scale*.5
  const screen=(v:Point)=>[cx+(v.x-p.x)*scale,cy+(v.z-p.z)*scale] as const
  const marks:Mark[]=[]
  g.setTransform(dpi,0,0,dpi,0,0)
  g.fillStyle='#edf0e6';g.fillRect(0,0,width,height)
  g.save();g.translate(cx,cy);g.scale(scale,scale);g.translate(-p.x,-p.z)
  function line(path:number[][],width:number,color:string){
   g.lineWidth=width;g.strokeStyle=color;g.beginPath()
   for(const [x,y] of path)g.lineTo(x,y)
   g.stroke()
  }
  g.lineJoin='round';g.lineCap='round'
  if(lots){
   for(const [shape,color] of this.streets){g.fillStyle=color;g.fill(shape,'evenodd')}
   for(const a of district.axes)line(a.path,a.width+4,'#f8f6ed')
   for(const a of district.axes)line(a.path,a.width,'#b3beb8')
   const [x,z]=district.park
   g.fillStyle='#fcf8e9';g.beginPath();g.arc(x,z,18.36,0,Math.PI*2);g.fill()
   g.fillStyle='#a8c594';g.beginPath();g.arc(x,z,15.27,0,Math.PI*2);g.fill()
   g.fillStyle='#88bfc4';g.beginPath();g.arc(x,z,4.7,0,Math.PI*2);g.fill()
  }
  for(const [shape,color] of this.layers){g.fillStyle=color;g.fill(shape,'evenodd')}
  if(lots){
   g.fillStyle='#d2c9bc';g.strokeStyle='#b1a99b';g.lineWidth=.74/scale
   const houses=footprints(lots.homes)
   g.fill(houses);g.stroke(houses)
   g.fillStyle='#859698';g.fill(footprints(lots.cars))
   if(this.large){g.fillStyle='#8e7660';g.fill(footprints(lots.curb))}
   line(district.bridge,18.5,'#fcf7e6');line(district.bridge,15.7,'#a4b1aa')
   if(!close){
    marks.push({x:district.park[0],z:district.park[1],text:'河畔花园'},{x:129,z:-325,text:'码头'},
     {x:62,z:-378,text:'码头'},{x:188,z:-287,text:'水口水道'},{x:270,z:-98,text:'黄岐大桥'})
    for(const a of named)for(let i=1;i<a.path.length;i++){
     const x=(a.path[i-1][0]+a.path[i][0])/2,z=(a.path[i-1][1]+a.path[i][1])/2
     if(Math.hypot(x-p.x,z-p.z)<range)marks.push({x,z,text:a.name})
    }
   }
  }
  const along=(p.x-76.91)*.39281+(p.z+62.87)*.91962
  const across=-(p.x-76.91)*.91962+(p.z+62.87)*.39281
  const overLake=along>7&&along<50&&Math.abs(across)<4.03
  const below=overLake&&p.y-eyeHeight<2.31
  for(const [i,points] of bridges.entries()){
   if(below)g.globalAlpha=.37
   line(points,i?5.3:7.35,'#acafa0');line(points,i?4.6:6.72,'#fff5db')
   g.globalAlpha=1
  }
  if(below){line(lowerPath,3.55,'#367667');line(lowerPath,3.04,'#fff8e7')}
  for(const link of plan.links){
   const high=link.n.includes('天桥')
   if(link.f!==floor&&!high)continue
   line(link.p,high?4.32:2.23,high?'#cbad81':'#9cb39e')
   line(link.p,high?3.79:1.91,'#fff8e7')
  }
  for(const [name,b] of buildingsList){
   let nearest=Infinity,target:Point|null=null
   for(let i=0;i<b.wings.length;i++){
    const w=b.wings[i],d=wingDistance(p,w)
    if(d>range+3)continue
    if(w.first>1&&floor<w.first)continue
    const f=Math.max(w.first,Math.min(w.last,floor))
    if(d<nearest){nearest=d;target=w}
    const W=w.width/2,D=w.depth/2
    g.save();g.translate(w.x,w.z);g.rotate(w.angle)
    g.lineWidth=.87/scale;g.fillStyle=close?'#f3ead7':'#e9ddc5'
    g.fillRect(-W,-D,w.width,w.depth);g.strokeStyle='#a59e88';g.strokeRect(-W,-D,w.width,w.depth)
    if(close){
     const k=name+'/'+f
     if(!this.floors.has(k))this.floors.set(k,makeFloor(name,f))
     const rooms=this.floors.get(k)!.rooms
     const front=D-w.corridor
     g.fillStyle='#fcfaf1';g.fillRect(-W,front,w.width,w.corridor)
     for(const [a,width] of w.halls){g.fillRect(a-width/2,-D,width,D+front)}
     for(const x of w.stairs){
      g.fillStyle='#da9d52';g.fillRect(x-1.71,front-5.85,3.42,5.8)
      g.fillStyle='#fff3ce'
      for(let j=0;j<7;j++)g.fillRect(x-1.52,front-.45-j*.593,3.04,.16)
      g.fillRect(x-.11,front-4.3,.22,4.29)
     }
     for(const room of rooms){
      if(room.block!==i)continue
      const x=room.offset-room.width/2
      const active=name===at?.building&&room.number===at?.room?.number
      g.fillStyle=active?'#9adac0':room.type==='foyer'?'#f6f3e9':'#e1d3b9'
      g.fillRect(x,-D,room.width,D+front)
      g.strokeStyle=active?'#33826e':'#a69e8c';g.strokeRect(x,-D,room.width,D+front)
      g.fillStyle='#fffcf4'
      const door=room.type==='foyer'?room.width-.1:doorWidth(room)
      g.fillRect(room.offset-door/2,front-.22,door,.44)
      if(!active&&room.width*scale>22)marks.push({...room,text:room.number})
     }
    }else{
     g.fillStyle='#f6f0e4';g.fillRect(-W,D-w.corridor,w.width,w.corridor)
    }
    g.restore()
   }
   if(!close&&target)marks.push({...target,text:name})
  }
  if(room&&items){
   g.fillStyle='#34746180'
   g.fill(footprints(items))
  }
  if(guide){
   const linePoints=[[p.x,p.z]]
   let len=0,a:Point=p
   for(let i=guide.index;i<guide.stops.length&&len<range*2.3;i++){
    const b=guide.stops[i]
    len+=Math.hypot(b.x-a.x,b.z-a.z);a=b;linePoints.push([b.x,b.z])
   }
   line(linePoints,5.2/scale,'#fff8e7');line(linePoints,2.66/scale,'#d16029')
  }
  g.restore()
  g.font='600 '+(this.large?12:10)+'px "Microsoft YaHei",sans-serif'
  g.lineJoin='round';g.textAlign='center';g.textBaseline='middle';g.lineWidth=3.3
  const shown=[[cx,cy,12]]
  // Keep the actual doorway visible even from the far end of the dining
  // hall or gym. Clamp only the marker, never the plan or the player.
  if(room&&room.type!=='foyer'){
   const [x,z]=screen(fromLocal(room,0,room.depth/2))
   const dx=x-cx,dz=z-cy,d=Math.hypot(dx,dz)
   const limit=Math.min(1,(cx-14)/Math.max(.01,Math.abs(dx)),
     (cy-(dz<0?33:this.large?37:14))/Math.max(.01,Math.abs(dz)))
   const k=Math.max(0,limit)
   const u=cx+dx*k,v=cy+dz*k
   if(d>15){
    shown.push([u,v,13])
    g.beginPath();g.arc(u,v,8.9,0,Math.PI*2)
    g.fillStyle='#a8471b';g.strokeStyle='#fff8ee';g.lineWidth=2;g.stroke();g.fill()
    g.fillStyle='#fff';g.fillText('门',u,v+.45)
    if(k<1){
     g.save();g.translate(u,v);g.rotate(Math.atan2(dz,dx))
     g.beginPath();g.moveTo(13,0);g.lineTo(8,-4);g.lineTo(8,4);g.closePath()
     g.fillStyle='#a8471b';g.fill();g.restore()
    }
   }
  }
  for(const mark of marks){
   const [x,z]=screen(mark),margin=g.measureText(mark.text).width/2+2
   if(x<margin||x>width-margin||z<8||z>height-8)continue
   if(shown.some(([u,v,r])=>Math.abs(x-u)<margin+r&&Math.abs(z-v)<14))continue
   shown.push([x,z,margin])
   g.strokeStyle='#fffdf1dd';g.strokeText(mark.text,x,z);g.fillStyle='#45635a';g.fillText(mark.text,x,z)
  }
  g.save();g.translate(cx,cy);g.rotate(-az)
  g.beginPath();g.moveTo(0,0);g.arc(0,0,close?32:27,-2.2,-.942);g.closePath()
  g.fillStyle='#17645337';g.fill()
  g.beginPath();g.moveTo(0,-10);g.lineTo(7.4,8);g.lineTo(0,4.8);g.lineTo(-7.4,8);g.closePath()
  g.lineWidth=3.7;g.strokeStyle='#fff';g.stroke();g.fillStyle='#075746';g.fill();g.restore()
  const level=at?floor+'F'+(room?' · '+room.number:''):overLake?(below?'下层步道':'上层桥面'):'北 ↑'
  const tagWidth=Math.max(32,g.measureText(level).width+13)
  g.fillStyle='#164d42';g.beginPath();g.roundRect(5,5,tagWidth,18,5);g.fill()
  g.fillStyle='#fff';g.fillText(level,5+tagWidth/2,14.6)
  if(this.large){
   g.font='600 11px "Microsoft YaHei",sans-serif'
   g.fillStyle='#fffef4f7';g.beginPath();g.roundRect(5,height-25,155,20,6);g.fill()
   g.fillStyle='#c9832a';g.fillRect(13,height-19,8,8);g.fillStyle='#275449'
   g.fillText('楼梯　　浅色通道　　北 ↑',87,height-14)
  }
 }
}
