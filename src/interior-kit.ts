import * as T from 'three'
import {fromLocal,toLocal,type Floor,type Room,type Point} from './plans'
import {contacts,type Footprint} from './contact'

export type Finish='paint'|'iron'|'window'|'cloth'|'lamp'|'wood'|'water'|'stone'|'stucco'|'floor'|'blackboard'
export type SurfaceMap=Map<string,T.MeshStandardMaterial>
export interface Obstacle extends Point {width:number;depth:number;angle:number}
export interface Instance {matrix:T.Matrix4; color:T.Color; room:string}
type Shape='box'|'round'|'oval'
const finishNames:Partial<Record<Finish,string>>={wood:'木材',floor:'地砖',stone:'石材',stucco:'灰泥'}
const sharedGeometry={
 box:new T.BoxGeometry(1,1,1),round:new T.CylinderGeometry(.5,.5,1,12),oval:new T.SphereGeometry(.5,10,8)
}
const colors=new Map<string,T.Color>()
function col(c:string){
  let cl=colors.get(c)
  if(!cl){cl=new T.Color(c);colors.set(c,cl)}
  return cl
}
function material(name:Finish,pbr:SurfaceMap){
 const src=pbr.get(finishNames[name]??'')
 if(src){
  const m=src.clone()
  m.vertexColors=false;m.side=T.FrontSide;m.color.set(0xffffff)
  return m
 }
 const mat=new T.MeshStandardMaterial({color:0xffffff,roughness:.74})
 if(name==='lamp'){mat.emissive.set(0xfff7e4);mat.emissiveIntensity=3.3}
 if(name==='window'){mat.emissive.set(0xb7def1);mat.emissiveIntensity=.63;mat.roughness=.18;mat.metalness=.21}
 if(name==='iron'){mat.roughness=.34;mat.metalness=.41}
 if(name==='water'){
  mat.roughness=.151;mat.metalness=.182
  mat.normalMap=pbr.get('水面')?.normalMap??null
  mat.normalScale.set(.066,.066)
 }
 if(name==='blackboard')mat.roughness=.89
 mat.name=name
 return mat
}

export class LevelBuilder {
 group=new T.Group()
 cover=new T.Group()
 batches=new Map<string,{shape:Shape;finish:Finish;roof:boolean;items:Instance[]}>()
 mats=new Map<Finish,T.MeshStandardMaterial>()
 blockers:Obstacle[]=[]
 private footings:Footprint[]=[]
 activeNumber=''
 originals=new Map<T.InstancedMesh,{matrices:Float32Array,colors:Float32Array}>()
 room!:Room
 ceiling=false
 labels:{t:string;x:number;y:number;z:number;w:number;h:number;angle:number;fg:string;bg:string;room:string}[]=[]
 constructor(public level:Floor,public pbr:SurfaceMap,public world=false){
   this.group.name=level.building+' / '+level.storey+' 层'
   this.group.position.y=level.elevation;this.group.add(this.cover)
   this.cover.name='天花与灯具'
 }
 setRoom(r:Room){this.room=r;this.ceiling=false}
 obstacle(x:number,z:number,width:number,depth:number,yaw=0){
   const c=fromLocal(this.room,x,z)
   this.blockers.push({...c,width,depth,angle:this.room.angle+yaw})
 }
 add(shape:Shape,x:number,y:number,z:number,w:number,h:number,d:number,c:string,finish:Finish,rot=0,solid=false){
   if(Math.min(w,h,d)<=0)return
   const centre=fromLocal(this.room,x,z),angle=this.room.angle+rot
   const matrix=new T.Matrix4().makeRotationY(-angle)
   matrix.scale(new T.Vector3(w,h,d));matrix.setPosition(centre.x,y+h*.5,centre.z)
   const key=shape+finish+this.ceiling
   if(!this.batches.has(key))this.batches.set(key,{shape,finish,roof:this.ceiling,items:[]})
   this.batches.get(key)!.items.push({matrix,color:col(c),room:this.room.number})
   if(solid&&!this.ceiling&&y<1.82&&y+h>.19)this.obstacle(x,z,w,d,rot)
   if(!this.ceiling&&y<.04&&h>.18&&Math.max(w,d)<.231)
     this.footings.push({...centre,width:w,depth:d,angle,grounded:true})
 }
 box(x:number,y:number,z:number,w:number,h:number,d:number,c:string,m:Finish='paint',solid=false,rot=0){
   this.add('box',x,y,z,w,h,d,c,m,rot,solid)
 }
 post(x:number,y:number,z:number,r:number,h:number,c:string,m:Finish='iron',solid=false){
   this.add('round',x,y,z,r*2,h,r*2,c,m,0,solid)
 }
 oval(x:number,y:number,z:number,w:number,h:number,d:number,c:string,m:Finish='paint'){
   this.add('oval',x,y-h/2,z,w,h,d,c,m)
 }
 // Continuous UV scale across all large surfaces. Reuse the embedded campus maps.
 panel(x:number,y:number,z:number,w:number,h:number,d:number,c:string,finish:Finish,scale:number){
   const geom=new T.BoxGeometry(w,h,d)
   const {position,normal,uv}=geom.attributes
   for(let i=0;i<position.count;i++){
    const px=position.getX(i)+x,py=position.getY(i)+y,pz=position.getZ(i)+z
    uv.setXY(i,(Math.abs(normal.getX(i))>.5?pz:px)/scale,(Math.abs(normal.getY(i))>.5?pz:py)/scale)
   }
   geom.setAttribute('color',new T.Float32BufferAttribute(Array.from({length:position.count},()=>col(c).toArray()).flat(),3))
   let m=this.mats.get(finish)
   if(!m){m=material(finish,this.pbr);this.mats.set(finish,m)}
   const mat=m.clone();mat.vertexColors=true
   const mesh=new T.Mesh(geom,mat),centre=fromLocal(this.room,x,z)
   mesh.userData.room=this.room.number
   mesh.rotation.y=-this.room.angle;mesh.position.set(centre.x,y+h/2,centre.z)
   mesh.receiveShadow=true;mesh.castShadow=this.ceiling
   ;(this.ceiling?this.cover:this.group).add(mesh)
 }
 sign(t:string,x:number,y:number,z:number,w:number,h:number,fg='#f6ecd5',bg='#17574e',yaw=0){
   const c=fromLocal(this.room,x,z)
   this.labels.push({t,x:c.x,y,z:c.z,w,h,angle:this.room.angle+yaw,fg,bg,room:this.room.number})
 }
 bakeLabels(){
   if(!this.labels.length||typeof document==='undefined')return
   // One atlas and draw call for all plaques, blackboards and lettering on a floor.
   const canvas=document.createElement('canvas'),n=Math.ceil(Math.sqrt(this.labels.length/3))
   const cols=Math.max(1,Math.min(n,6)),rows=Math.ceil(this.labels.length/cols)
   const tileW=Math.min(640,Math.floor(4096/cols)),tileH=Math.min(128,Math.floor(4096/rows))
   canvas.width=cols*tileW;canvas.height=rows*tileH
   const ctx=canvas.getContext('2d')!,positions:number[]=[],uvs:number[]=[],indices:number[]=[]
   this.labels.forEach(({t,x,y,z,w,h,angle,fg,bg},i)=>{
    const u=i%cols,v=Math.floor(i/cols),cx=u*tileW,cy=v*tileH
    ctx.fillStyle=bg;ctx.fillRect(cx,cy,tileW,tileH)
    const ratio=tileW*h/(tileH*w)
    ctx.save();ctx.translate(cx+tileW*.5,cy+tileH*.51);ctx.scale(ratio,1)
    ctx.font='600 '+Math.floor(tileH*.729)+'px "Microsoft YaHei",sans-serif'
    ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillStyle=fg
    const scale=Math.min(1,tileW*.89/ratio/Math.max(1,ctx.measureText(t).width))
    ctx.scale(scale,scale);ctx.fillText(t,0,0);ctx.restore()
    const px=Math.cos(angle)*w/2,pz=Math.sin(angle)*w/2
    for(const [a,b] of [[-1,-1],[1,-1],[1,1],[-1,1]]){
     positions.push(x+a*px,y+b*h/2,z+a*pz)
     uvs.push((u+.5+.479*a)/cols,1-(v+.5-.472*b)/rows)
    }
    const o=i*4
    indices.push(o,o+1,o+2,o,o+2,o+3)
   })
   const geom=new T.BufferGeometry()
   geom.setAttribute('position',new T.Float32BufferAttribute(positions,3))
   geom.setAttribute('uv',new T.Float32BufferAttribute(uvs,2));geom.setIndex(indices);geom.computeVertexNormals()
   const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace;map.anisotropy=4
   const mat=new T.MeshStandardMaterial({map,roughness:.7,emissiveMap:map,emissive:0x454545})
   const mesh=new T.Mesh(geom,mat);mesh.name='室内标识';mesh.userData.localMap=true;this.group.add(mesh)
 }
 finish(){
   for(const [key,b] of this.batches){
     let mat=this.mats.get(b.finish)
     if(!mat){mat=material(b.finish,this.pbr);this.mats.set(b.finish,mat)}
     const mesh=new T.InstancedMesh(sharedGeometry[b.shape],mat,b.items.length)
     mesh.name=key;mesh.receiveShadow=true;mesh.castShadow=!['window','lamp','water'].includes(b.finish)
     mesh.userData.owners=b.items.map(item=>item.room)
     b.items.forEach((item,i)=>{mesh.setMatrixAt(i,item.matrix);mesh.setColorAt(i,item.color)})
     mesh.computeBoundingBox();mesh.computeBoundingSphere()
     ;(b.roof?this.cover:this.group).add(mesh)
   }
   this.batches.clear()
   this.bakeLabels()
   if(typeof document!=='undefined')this.group.add(contacts([...this.blockers,...this.footings]))
   this.footings.length=0
   this.cover.visible=false
   this.group.updateMatrixWorld(true)
 }
 // Do not submit the contents of dozens of rooms behind closed side walls.
 isolate(room?:Room){
   const selected=room?.number??''
   if(this.activeNumber===selected)return
   this.activeNumber=selected
   this.group.traverse(o=>{
    if(o instanceof T.InstancedMesh&&o.userData.owners){
     if(!this.originals.has(o))this.originals.set(o,{
      matrices:new Float32Array(o.instanceMatrix.array),colors:new Float32Array(o.instanceColor!.array)
     })
     const {matrices,colors}=this.originals.get(o)!
     let n=0
     const ids:string[]=o.userData.owners
     if(selected){
      for(let i=0;i<ids.length;i++)if(ids[i]===selected){
       o.instanceMatrix.array.set(matrices.subarray(i*16,i*16+16),n*16)
       o.instanceColor!.array.set(colors.subarray(i*3,i*3+3),n*3)
       n++
      }
     }else{
      o.instanceMatrix.array.set(matrices);o.instanceColor!.array.set(colors);n=ids.length
     }
     o.count=n;o.visible=!!n;o.instanceMatrix.needsUpdate=true;o.instanceColor!.needsUpdate=true
    }else if(o.userData.room)o.visible=!selected||o.userData.room===selected
   })
 }
 contains(p:Point,r:Room,pad=.14){
   const hit=toLocal(r,p.x,p.z)
   return Math.abs(hit.x)<r.width/2-pad&&hit.z>-r.depth/2+pad&&hit.z<r.depth/2+r.corridor-pad
 }
 roomAt(p:Point){return this.level.rooms.find(r=>this.contains(p,r,-.005))}
 blocked(p:Point,rad=.225){
   if(!this.world&&!this.level.rooms.some(r=>{
    const hit=toLocal(r.wing,p.x,p.z)
    return Math.abs(hit.x)<r.wing.width/2-rad&&Math.abs(hit.z)<r.wing.depth/2-rad
   }))return true
   return this.blockers.some(b=>{
    if(Math.abs(p.x-b.x)+Math.abs(p.z-b.z)>b.width+b.depth+rad*2)return false
    const q=toLocal(b,p.x,p.z)
    return (Math.max(0,Math.abs(q.x)-b.width/2)**2+Math.max(0,Math.abs(q.z)-b.depth/2)**2)<rad*rad
   })
 }
 spawn(r:Room){
   for(const back of [.86,1.35,.58,1.81,2.26,.39]){
    for(const off of [0,.58,-.58,1.02,-1.02]){
     const q=fromLocal(r,off,r.depth/2-back)
     if(this.contains(q,r,.24)&&!this.blocked(q,.29))return q
    }
   }
   throw Error(this.level.building+' '+r.number+' 入口受阻')
 }
 dispose(){
   this.group.removeFromParent()
   this.group.traverse(o=>{
    if(o instanceof T.InstancedMesh)o.dispose()
    else if(o instanceof T.Mesh&&!o.userData.shared){
     o.geometry.dispose()
     if(o.userData.localMap)o.material.map?.dispose()
     o.material.dispose()
    }
   })
   this.mats.forEach(m=>m.dispose());this.mats.clear();this.originals.clear()
 }
}
