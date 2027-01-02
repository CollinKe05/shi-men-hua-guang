import * as T from 'three'
import {MeshBVH,CENTER} from 'three-mesh-bvh'
import {hinges,entries,buildings,toLocal,fromLocal,type Point,type Wing,type Room} from './plans'
import type {Obstacle} from './interior-kit'

export type StreetPlan={homes:Obstacle[];cars:Obstacle[];curb:Obstacle[]}
type Gate={node:T.Group;sign:number;closed:number;origin:Point;length:number;amount:number}
export const eyeHeight=1.64
const entryAngle=.766
const wings=Object.values(buildings).flatMap(b=>b.wings)
export function wingDistance(p:Point,w:Wing){
 const q=toLocal(w,p.x,p.z)
 return Math.hypot(Math.max(0,Math.abs(q.x)-w.width/2),Math.max(0,Math.abs(q.z)-w.depth/2))
}
export function enclosingWing(eye:T.Vector3,radius=.29){
 return wings.find(w=>eye.y<(w.last*w.height+1.02+radius)&&
   eye.y>Math.max(w.first-1,Number(w.openBase))*w.height-radius&&wingDistance(eye,w)<radius)
}
// Keep an orbit camera outside closed building bodies when zooming or panning.
// Continue along the same target-to-eye direction to avoid changing the bearing.
export function clipOrbit(eye:T.Vector3,focus:T.Vector3){
 eye.y=Math.max(.66,eye.y)
 let block=enclosingWing(eye,.6)
 if(!block)return
 const dir=eye.clone().sub(focus).normalize()
 for(let i=0;i<14&&block;i++){
  const p=toLocal(block,eye.x,eye.z)
  const unit=toLocal(block,block.x+dir.x,block.z+dir.z)
  const leave=(u:number,d:number,half:number)=>Math.abs(d)>1e-5?(half+.65-u*Math.sign(d))/Math.abs(d):Infinity
  const top=dir.y>1e-5?(block.height*block.last+1.75-eye.y)/dir.y:Infinity
  const step=Math.min(leave(p.x,unit.x,block.width*.5),leave(p.z,unit.z,block.depth*.5),top)
  if(!Number.isFinite(step)||step<0)break
  eye.addScaledVector(dir,step)
  block=enclosingWing(eye,.6)
 }
 if(block)eye.y=Math.max(eye.y,block.last*block.height+2)
}
export class Gates{
 leaves:Gate[]=[]
 wanted=false
 constructor(campus:T.Group){
  campus.updateMatrixWorld(true)
  for(const part of hinges){
   const leaf=campus.getObjectByName(part.name)
   if(!leaf||!leaf.parent)throw new Error('缺少可动部件 '+part.name)
   const pivot=new T.Group()
   pivot.name='铰链_'+part.name
   const [x,z]=part.origin
   pivot.position.set(x,0,z)
   leaf.parent.add(pivot);pivot.attach(leaf)
   this.leaves.push({node:pivot,sign:part.sign,closed:part.angle,origin:{x,z},length:part.length,amount:0})
  }
 }
 private angle(g:Gate,t:number){return (1.467-g.closed)*t*t*(3-2*t)}
 intersects(p:Point,t?:number){
  return this.leaves.some(g=>{
   const a=entryAngle+g.sign*(g.closed+this.angle(g,t??g.amount))
   const q=toLocal({...g.origin,angle:a},p.x,p.z)
   return Math.abs(q.z)<.29&&q.x*g.sign>-.25&&q.x*g.sign<g.length+.25
  })
 }
 tick(dt:number,person?:Point){
  if(person&&this.leaves.some(g=>Math.hypot(g.origin.x-person.x,g.origin.z-person.z)<3.8))this.wanted=true
  if(!this.leaves.length||this.leaves[0].amount===Number(this.wanted))return false
  const val=T.MathUtils.clamp(this.leaves[0].amount+(this.wanted?1:-1)*dt*1.44,0,1)
  if(person&&this.intersects(person,val))return false
  for(const g of this.leaves){g.amount=val;g.node.rotation.y=-g.sign*this.angle(g,val)}
  return true
 }
}
function collect(root:T.Object3D){
 // Store each decoded vertex just once, with a compact triangle index. Do
 // not build a second, unindexed 9-number array for every campus triangle.
 type Body={x:number;z:number;radius:number;foliage:boolean;street:boolean;width:number;depth:number;angle:number}
 const district=root.children.find(l=>l.name.startsWith('13'))
 const lots:StreetPlan={homes:[],cars:[],curb:[]}
 const hard:T.Mesh[]=[],nearby:T.Mesh[]=[],liquid:T.Mesh[]=[],items=new Map<number,Body[]>()
 const inst=new T.Matrix4(),v=new T.Vector3(),xAxis=new T.Vector3(),zAxis=new T.Vector3()
 const cell=(x:number,z:number)=>Math.floor(x/5)*8192+Math.floor(z/5)
 root.updateMatrixWorld(true)
 root.traverse(o=>{
  if(!(o instanceof T.Mesh)||o.userData.proxy||o.userData.facade)return
  const name=o.material.name
  if(['羽毛','鱼鳞','枝叶','树冠','花瓣','光伏','鎏金','透光窗'].includes(name))return
  if(o instanceof T.InstancedMesh){
   if(o.name.startsWith('灌丛')||o.name.startsWith('花灌木')||o.userData.proxy)return
   const foliage=name==='植被'||o.userData.tree===true
   const bench=o.userData.curb||/长凳|木凳|近邻住宅|街边车辆|树池|绿篱/.test(o.name)
   const index=o.userData.curb?lots.curb:o.name.includes('近邻住宅')?lots.homes:o.name.includes('街边车辆')?lots.cars:undefined
   if(!o.geometry.boundingBox)o.geometry.computeBoundingBox()
   const bounds=o.geometry.boundingBox!
   for(let i=0;i<(o.userData.transforms?.length??o.userData.feet?.length??o.count);i++){
    if(o.userData.transforms)inst.copy(o.userData.transforms[i])
    else o.getMatrixAt(i,inst)
    inst.premultiply(o.matrixWorld)
    v.setFromMatrixPosition(inst)
    const p=o.userData.feet?.[i]??v
    const item={x:p.x,z:p.z,radius:foliage?.462:.319,foliage,street:o.userData.district===true,width:0,depth:0,angle:0}
    if(bench){
     bounds.getCenter(v).applyMatrix4(inst)
     xAxis.setFromMatrixColumn(inst,0);zAxis.setFromMatrixColumn(inst,2)
     item.x=v.x;item.z=v.z;item.angle=Math.atan2(xAxis.z,xAxis.x)
     item.width=xAxis.length()*(bounds.max.x-bounds.min.x)
     item.depth=zAxis.length()*(bounds.max.z-bounds.min.z)
     item.radius=Math.hypot(item.width,item.depth)/2+.227
     index?.push(item)
    }
    const key=cell(item.x,item.z)
    const cells=Math.ceil(item.radius/5)
    for(let dx=-cells;dx<=cells;dx++)for(let dz=-cells;dz<=cells;dz++){
     const id=key+8192*dx+dz
     if(!items.has(id))items.set(id,[])
     items.get(id)!.push(item)
    }
   }
   return
  }
  for(let p:T.Object3D|null=o;p;p=p.parent)if(p.name.startsWith('铰链_'))return
  let local=false
  for(let p:T.Object3D|null=o;p;p=p.parent)if(p===district){local=true;break}
  ;(name==='水面'?liquid:local?nearby:hard).push(o)
 })
 function tree(objects:T.Mesh[]){
  const count=objects.reduce((n,o)=>n+o.geometry.attributes.position.count,0)
  const capacity=objects.reduce((n,o)=>n+(o.geometry.index?.count??o.geometry.attributes.position.count),0)
  const index=new Uint32Array(capacity),xyz=new Float32Array(count*3)
  let offset=0,k=0
  for(const object of objects){
   const geom=object.geometry,pos=geom.attributes.position,ids=geom.index
   for(let i=0;i<pos.count;i++){
    v.fromBufferAttribute(pos,i).applyMatrix4(object.matrixWorld)
    v.toArray(xyz,(offset+i)*3)
   }
   for(let i=0;i<(ids?.count??pos.count);i+=3){
    const a=offset+(ids?ids.getX(i):i),b=offset+(ids?ids.getX(i+1):i+1),c=offset+(ids?ids.getX(i+2):i+2)
    if(Math.max(xyz[3*a+1],xyz[3*b+1],xyz[3*c+1])<.008)continue
    index[k++]=a;index[k++]=b;index[k++]=c
   }
   offset+=pos.count
  }
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.BufferAttribute(xyz,3))
  geo.setIndex(new T.BufferAttribute(index.subarray(0,k),1))
  return new MeshBVH(geo,{strategy:CENTER,maxDepth:56})
 }
 function street(x:number,z:number,vegetation:boolean){
  return items.get(cell(x,z))?.some(p=>{
   if(p.street&&!district?.visible||p.foliage&&!vegetation||(x-p.x)**2+(z-p.z)**2>p.radius*p.radius)return false
   if(!p.width)return true
   const q=toLocal(p,x,z)
   return Math.max(0,Math.abs(q.x)-p.width/2)**2+Math.max(0,Math.abs(q.z)-p.depth/2)**2<.221**2
  })??false
 }
 const neighbors=nearby.length?tree(nearby):undefined
 return {world:tree(hard),get surroundings(){return district?.visible?neighbors:undefined},wet:tree(liquid),street,lots}
}

export class CampusNav {
 private data
 private ray=new T.Ray(new T.Vector3(),new T.Vector3(0,-1,0))
 private envelope=new T.Box3()
 private axis=new T.Line3()
 private s=new T.Vector3()
 private t=new T.Vector3()
 furniture?: (p:Point,foot:number)=>boolean
 indoor?: (p:Point,foot:number)=>{building:string;room:Room;elevation:number}|undefined
 platform?: (p:Point,foot:number)=>number|undefined
 vegetation=true
 constructor(root:T.Group,private gates:Gates){this.data=collect(root)}
 get streetPlan(){return this.data.surroundings?this.data.lots:undefined}
 // Use the same triangle index as footsteps. The district is streamed in
 // batches, so enumerating its visible meshes would miss the street bed.
 streetTarget(ray:T.Ray,far=Infinity){
  return this.data.surroundings?.raycastFirst(ray,T.DoubleSide,0,far)?.point
 }
 private occupied(x:number,y:number,z:number){
  if(this.gates.intersects({x,z}))return true
  if(y<2.81&&this.data.street(x,z,this.vegetation))return true
  if(this.furniture?.({x,z},y))return true
  const r=.221
  this.axis.start.set(x,y+.515,z);this.axis.end.set(x,y+1.555,z)
  this.envelope.min.set(x-r,y+.515-r,z-r);this.envelope.max.set(x+r,y+1.555+r,z+r)
  const hit=(tree:MeshBVH)=>tree.shapecast({
    intersectsBounds:box=>box.intersectsBox(this.envelope),
    intersectsTriangle:tri=>tri.closestPointToSegment(this.axis,this.s,this.t)<r
  })
  return hit(this.data.world)||!!(this.data.surroundings&&hit(this.data.surroundings))
 }
 floorAt(x:number,z:number,foot:number){
  this.ray.origin.set(x,foot+.284,z)
  const school=this.data.world.raycastFirst(this.ray,T.DoubleSide,0,.667)
  const outside=this.data.surroundings?.raycastFirst(this.ray,T.DoubleSide,0,.667)
  const hit=outside&&(!school||outside.distance<school.distance)?outside:school
  const platform=this.platform?.({x,z},foot)
  // Elevated stages can be above the short structural ray. Resolve both
  // sources with identical ascent and descent limits, including side edges.
  const y=Math.max(hit?.point.y??-Infinity,platform??-Infinity)
  if(y<.035||y>foot+.284||y<foot-.383)return null
  if(hit&&y===hit.point.y&&Math.abs(hit.face?.normal.y??0)<.60)return null
  if(this.data.wet.raycastFirst(this.ray,T.DoubleSide,0,Math.max(0,this.ray.origin.y-y+.019)))return null
  return this.occupied(x,y,z)?null:y
 }
 spawn(x:number,z:number,foot=.153){
  for(let r=0;r<27;r+=.568){
   const n=r===0?1:Math.ceil(2*Math.PI*r/.525)
   for(let i=0;i<n;i++){
    const a=2*Math.PI*i/n
    const xx=x+r*Math.cos(a),zz=z+r*Math.sin(a)
    const y=this.floorAt(xx,zz,foot)
    if(y!==null){
     const eye=new T.Vector3(xx,y+eyeHeight,zz)
     if(!enclosingWing(eye))return eye
    }
   }
  }
  return null
 }
 // Choose a spot on the approach to the selected facade. Reject sight lines
 // through walls and places where the neighbouring building would be selected.
 approach(name:string,bearing:number){
  const b=buildings[name],a=bearing*Math.PI/180
  if(!b)return null
  // Prefer a demonstrated approach to the through-lobby or an open gallery.
  // An offered "walk here" start must point at an actual walkable opening.
  for(const entrance of entries.filter(s=>s.name===name).sort((a,b)=>Number(b.priority)-Number(a.priority))){
   const [x,z]=entrance.point,[u,v]=entrance.to
   const dir=new T.Vector3(u-x,0,v-z).normalize()
   for(const extra of [2.8,1.2,0]){
    const px=x-dir.x*extra,pz=z-dir.z*extra
    const y=this.floorAt(px,pz,.17)
    if(y===null)continue
    const eye=new T.Vector3(px,y+eyeHeight,pz),walk=eye.clone()
    const gap=Math.min(...b.wings.map(w=>wingDistance(eye,w)))
    if(enclosingWing(eye)||gap>13.8||wings.some(w=>!b.wings.includes(w)&&wingDistance(eye,w)<=gap+.025))continue
    const n=Math.ceil(Math.hypot(u-px,v-pz)/.101)
    let ok=true
    for(let i=0;i<n;i++)if(!this.move(walk,(u-px)/n,(v-pz)/n)){ok=false;break}
    if(ok)return {eye,az:Math.atan2(-dir.x,-dir.z),entry:true}
   }
  }
  const choices:{cost:number;eye:T.Vector3;az:number;entry?:boolean}[]=[]
  for(const w of b.wings){
   if(w.first!==1)continue
   for(const side of [0,1,2,3]){
    const end=side%2!==0,sign=side<2?1:-1
    const extent=end?w.width:w.depth
    const direction=w.angle+Math.PI-Math.PI*side/2
    const face=1-Math.cos(direction-a)
    for(const fraction of [0,.19,-.19,.32,-.32]){
     const off=fraction*(end?w.depth:w.width)
     for(const gap of [8.7,6.2,3.7,11.6]){
      const d=sign*(extent/2+gap),p=end?fromLocal(w,d,off):fromLocal(w,off,d)
      const y=this.floorAt(p.x,p.z,.15)
      if(y===null)continue
      const eye=new T.Vector3(p.x,y+eyeHeight,p.z)
      if(enclosingWing(eye)||wings.some(o=>!b.wings.includes(o)&&wingDistance(eye,o)<=gap+.04))continue
      const v=end?fromLocal(w,d-sign,off):fromLocal(w,off,d-sign)
      const delta=new T.Vector3(v.x-p.x,0,v.z-p.z).normalize()
      const vision=new T.Ray(eye,delta)
      if(this.data.world.raycastFirst(vision,T.DoubleSide,0,Math.max(.32,gap-1.8)))continue
      const cost=face*6+(end?1.45:0)+Math.abs(fraction)*3+Math.abs(gap-8.7)*.25
      choices.push({cost,eye,az:Math.atan2(-delta.x,-delta.z)})
      break
     }
    }
   }
  }
  return choices.sort((a,b)=>a.cost-b.cost)[0]??null
 }
 move(eye:T.Vector3,dx:number,dz:number){
  const y=this.floorAt(eye.x+dx,eye.z+dz,eye.y-eyeHeight)
  if(y===null)return false
  eye.set(eye.x+dx,y+eyeHeight,eye.z+dz);return true
 }
}
// Limit each sweep so fast movement, large scroll-wheel events and low frame
// rates cannot tunnel through thin railings. Retry on each tangent to slide.
export function slide(dx:number,dz:number,attempt:(x:number,z:number)=>boolean){
 const n=Math.max(1,Math.ceil(Math.hypot(dx,dz)/.107)),x=dx/n,z=dz/n
 for(let i=0;i<n;i++){
  if(!attempt(x,z)){
   const mx=!!x&&attempt(x,0)
   const mz=!!z&&attempt(0,z)
   if(!mx&&!mz)break
  }
 }
}
