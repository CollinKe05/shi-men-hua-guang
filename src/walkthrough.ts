import * as T from 'three'
import {assembleLayout,type LevelBuilder} from './interiors'
import type {SurfaceMap} from './interior-kit'
import {toLocal,buildings,makeFloor,type Point,type Floor,type Wing,type Room} from './plans'
import {eyeHeight,wingDistance,type CampusNav} from './navigation'

interface Sector {
  key:string; name:string; wing:Wing; index:number; floor:number; datum:number; distance:number
}
export interface WalkLocation {
  building:string; storey:number; wing:Wing; point:Point
  room?:Room; area:'房间'|'走廊'|'楼梯'|'门厅'|'架空层'; level:Floor
}
function furnish(floor:Floor,sector:Sector,pbr:SurfaceMap){
 const rooms=floor.rooms.filter(r=>r.block===sector.index)
 const layer=assembleLayout({...floor,rooms},pbr)
 layer.finish()
 layer.cover.visible=true
 layer.group.name=sector.key
 return layer
}

/** Structural slabs, walls, open doors, rails and stairs are always present.
 * Stream only furniture and lighting, one wing at a time. The active collision
 * set follows the same rooms, including the far side of an open doorway. */
export class Walkthrough {
 readonly group=new T.Group()
 private entries=Object.entries(buildings)
 private loaded=new Map<string,LevelBuilder>()
 private visible=new Set<string>()
 private plans=new Map<string,Floor>()
 private last=new T.Vector3(Infinity,Infinity,Infinity)
 private wings=this.entries.flatMap(([name,b])=>b.wings.map((wing,index)=>({name,b,wing,index})))
 private active:LevelBuilder[]=[]
 private max:number
 location:WalkLocation|null=null
 constructor(private pbr:SurfaceMap,private compact=false){
  this.group.name='可步入的校园室内'
  this.group.visible=false
  this.max=compact?5:9
 }
 get count(){return this.active.length}
 get obstacles(){
  const at=this.location
  if(!at?.room)return
  return this.active.find(layer=>layer.level.storey===at.storey&&layer.level.rooms[0]?.wing===at.wing)?.blockers
 }
 plan(name:string,floor:number){
  const key=name+'/'+floor
  let level=this.plans.get(key)
  if(!level){level=makeFloor(name,floor);this.plans.set(key,level)}
  return level
 }
 attach(nav:CampusNav){
  nav.furniture=(point,feet)=>this.blocked(point,feet)
  nav.indoor=(point,feet)=>{
   if(!this.group.visible)return
   const here=this.lookup(point,feet)
   if(here?.area!=='房间'||!here.room)return
   return {building:here.building,room:here.room,elevation:here.level.elevation+.013}
  }
  nav.platform=(point,feet)=>{
   if(!this.group.visible)return
   for(const layer of this.active){
    if(!layer.platforms.length)continue
    const h=feet-layer.level.elevation
    if(h<-.29||h>1.27)continue
    const y=layer.surface(point)
    if(y!==undefined)return y
   }
  }
 }
 blocked(p:Point,feet:number){
  if(!this.group.visible)return false
  for(const layer of this.active){
   const h=feet-layer.level.elevation-.013
   if(h<-.292||h>(layer.platforms.length?1.27:.292))continue
   const w=layer.level.rooms[0]?.wing
   if(w&&wingDistance(p,w)<.26&&layer.blocked(p,.214,feet))return true
  }
  return false
 }
 hide(){
  this.group.visible=false;this.location=null
  this.last.set(Infinity,Infinity,Infinity)
 }
 private lookup(p:Point,feet:number):WalkLocation|null{
  for(const {name,b,index,wing} of this.wings){
   const q=toLocal(wing,p.x,p.z)
   if(Math.abs(q.x)>wing.width/2+.014||Math.abs(q.z)>wing.depth/2+.014)continue
   const f=Math.round((feet-b.base)/wing.height)+1
   if(f<wing.first||f>wing.last)continue
   const front=wing.depth/2-wing.corridor
   const level=this.plan(name,f)
   const stair=wing.stairs.some(x=>Math.abs(x-q.x)<1.765&&q.z<front)
   const inside=q.z<front-.017
   const room=inside&&!stair?level.rooms.find(r=>r.block===index&&Math.abs(r.offset-q.x)<=r.width/2+.002):undefined
   const area=stair?'楼梯':room?.type==='foyer'?'架空层':room?'房间':inside?'门厅':'走廊'
   return {building:name,storey:f,wing,level,point:q,area,room}
  }
  return null
 }
 update(eye:T.Vector3,force=false){
  this.group.visible=true
  const feet=eye.y-eyeHeight
  this.location=this.lookup(eye,feet)
  // A tick may move just a few millimetres. Don't replan the cache every frame.
  if(!force&&this.last.distanceToSquared(eye)<.73**2)return false
  this.last.copy(eye)
  const next:Sector[]=[]
  for(const {name,b,wing,index} of this.wings){
   const distance=wingDistance(eye,wing)
   if(distance>(this.compact?11.3:17.2))continue
   const value=(feet-b.base)/wing.height+1
   for(let floor=Math.max(wing.first,Math.floor(value));floor<=Math.min(wing.last,Math.ceil(value));floor++){
    const height=Math.abs(floor-value)*wing.height
    if(height>wing.height*.84)continue
    const key=name+'/'+index+'/'+floor
    next.push({key,name,wing,index,floor,datum:b.base+(floor-1)*wing.height,distance:distance+height*4.6})
   }
  }
  next.sort((a,b)=>a.distance-b.distance)
  // In a stair well or at a courtyard turn serve both adjacent floors/wings.
  const wanted=next.slice(0,this.compact?3:5)
  const keys=new Set(wanted.map(s=>s.key))
  let changed=false
  for(const key of this.visible){
   if(!keys.has(key)){this.loaded.get(key)!.group.removeFromParent();changed=true}
  }
  this.active=[]
  for(const s of wanted){
   const layer=this.loaded.get(s.key)??furnish(this.plan(s.name,s.floor),s,this.pbr)
   this.loaded.delete(s.key);this.loaded.set(s.key,layer)
   if(!this.visible.has(s.key)){this.group.add(layer.group);changed=true}
   this.active.push(layer)
  }
  this.visible=keys
  while(this.loaded.size>this.max){
   const [key,old]=this.loaded.entries().next().value!
   old.dispose();this.loaded.delete(key)
  }
  if(changed)this.group.updateMatrixWorld(true)
  return changed
 }
 dispose(){
  this.loaded.forEach(l=>l.dispose())
  this.loaded.clear();this.visible.clear();this.active=[];this.group.removeFromParent()
 }
}
