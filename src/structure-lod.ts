import * as T from 'three'
import {buildings,makeFloor,fromLocal,doorWidth,type Wing} from './plans'
import {wingDistance} from './navigation'

const palette:Record<string,string[]>={
 red:['#b9564b','#f4eada','#bdae9b','#485761'],
 science:['#edcbac','#f6e6ce','#cf846a','#507373'],
 admin:['#db957a','#f7e4c4','#cd785c','#537771'],
 dorm:['#efece2','#fcf7ed','#76a7bc','#546f7b'],
 student:['#e5edf0','#f9f4e8','#8abecb','#557a83'],
 qiyuan:['#f0e2c9','#faf1df','#65a6c6','#517a7d'],
 feihong:['#e5cfa4','#f2dfbf','#558fb1','#488885'],
 faculty:['#d6d4c6','#f4ebdd','#859997','#597780'],
 ming:['#ede9dd','#fcf4e5','#6f9aa7','#486b76'],
 dining:['#eae9e2','#f8f4eb','#aab0ad','#637780']
}
const cache=new Map<string,T.Color>()
function color(hex:string){
 let c=cache.get(hex)
 if(!c){c=new T.Color(hex);cache.set(hex,c)}
 return c
}
// A distance representation rebuilt from the same dimensions and room bays.
// It never supplies collision surfaces. Keep roofs, monuments, custom facades,
// bridges and gardens in their original layers at all viewing distances.
function silhouette(name:string,material:T.MeshStandardMaterial){
 const p:number[]=[],c:number[]=[],indices:number[]=[],light:number[]=[]
 const b=buildings[name]
 for(let f=1;f<=b.floors;f++){
  const plan=makeFloor(name,f)
  for(const [i,w] of b.wings.entries()){
   if(f<w.first||f>w.last)continue
   const [wall,trim,belt,glass]=palette[w.style]??palette.admin
   const W=w.width/2,D=w.depth/2,h=w.height,e=plan.elevation+.013,z=D-w.corridor
   let strength=0
   const col=(x:number,t:number,y:number,hex:string)=>{
    const v=fromLocal(w,x,t),color0=color(hex)
    p.push(v.x,y,v.z);c.push(color0.r,color0.g,color0.b);light.push(strength)
   }
   const quad=(a:number,t:number,x:number,u:number,y:number,H:number,hex:string)=>{
    const j=p.length/3
    if(hex===glass){
     // Choose once per pane, so the light never changes across a window
     // when the distant wall spans a world-space grid boundary.
     const mid=fromLocal(w,(a+x)*.5,(t+u)*.5)
     const u0=Math.sin(mid.x*23.213+mid.z*41.719+f*74.731)*23882.5168
     const pick=u0-Math.floor(u0)
     strength=pick>.91?-.54:pick>.49?.163+.535*pick:0
    }else strength=0
    col(a,t,y,hex);col(x,u,y,hex);col(x,u,y+H,hex);col(a,t,y+H,hex)
    indices.push(j,j+1,j+2,j,j+2,j+3)
   }
   const facade=(x:number,w:number,z:number,y:number,d:number,hex:string)=>quad(x-w/2,z,x+w/2,z,e+y,d,hex)
   const n=p.length/3
   col(-W,-D,e,trim);col(W,-D,e,trim);col(W,D,e,trim);col(-W,D,e,trim)
   indices.push(n,n+2,n+1,n+2,n,n+3)
   const open=f===1&&w.openBase
   if(!open){
    facade(0,2*W,-D,0,h,wall)
    facade(0,2*W,z,0,h,'#dcd5be')
    for(const s of [-1,1]){
     quad(W*s,-D,W*s,z,e,h,wall)
     for(const k of [-1,1]){
      const y=-w.corridor/2+(D+z)*k*.277
      quad((W+.048)*s,y-.77,(W+.048)*s,y+.77,e+.9,h*.47,glass)
     }
    }
    for(const room of plan.rooms){
     if(room.block!==i)continue
     const count=Math.max(1,Math.round((room.width-.32)/3.87)),span=(room.width-.3)/count
     for(let k=0;k<count;k++){
      const x=room.offset+span*(k+.5-count/2)
      facade(x,span*.76,-D-.034,.93,h-1.59,glass)
      facade(x,.071,-D-.065,.93,h-1.59,trim)
     }
     const size=doorWidth(room),sw=(room.width-size)/2
     facade(room.offset,size,z+.048,0,2.36,'#555449')
     for(const s of [-1,1])if(sw>1.6)facade(room.offset+s*(sw+size)*.5,sw-.424,z+.04,1.05,1.36,glass)
    }
   }
   if(!w.corridor)continue
   facade(0,w.width,D,-.22,.22,trim)
   if(f>1){
    facade(0,w.width,D,0,.569,trim)
    facade(0,w.width,D+.051,.553,.199,belt)
    facade(0,w.width,D+.051,1.027,.087,'#818d8b')
   }
   const count=Math.round(w.width/4.15)
   for(let j=0;j<=count;j++){
    const x=(j/count-.5)*(w.width-.32)
    facade(x,.319,D-.075,0,h,trim)
    if(open)facade(x,.457,-D+.071,0,h,wall)
   }
  }
 }
 const geometry=new T.BufferGeometry()
 geometry.setAttribute('position',new T.Float32BufferAttribute(p,3))
 geometry.setAttribute('color',new T.Float32BufferAttribute(c,3))
 geometry.setAttribute('paneLight',new T.Float32BufferAttribute(light,1))
 geometry.setIndex(indices);geometry.computeVertexNormals();geometry.computeBoundingSphere()
 const mesh=new T.Mesh(geometry,material)
 mesh.name='远景_'+name;mesh.userData.proxy=true;mesh.userData.owner=name
 mesh.castShadow=true;mesh.receiveShadow=true
 return mesh
}
type BuildingLOD={wings:Wing[];detail:T.Mesh[];simple:T.Mesh;last:boolean}
export class StructureLOD {
 private entries:BuildingLOD[]=[]
 private evening={value:0}
 setNight(factor:number){this.evening.value=factor}
 constructor(root:T.Group,private compact:boolean){
  const group=root.children.find(g=>g.name.startsWith('10'))
  if(!group)throw Error('可通行楼层缺失')
  const material=new T.MeshStandardMaterial({vertexColors:true,roughness:.896,side:T.DoubleSide})
  material.name='远景立面'
  material.onBeforeCompile=shader=>{
   shader.uniforms.windowDark=this.evening
   shader.vertexShader='attribute float paneLight; varying float vLight;\n'+shader.vertexShader.replace('#include <begin_vertex>',`
    #include <begin_vertex>
    vLight=paneLight;
   `)
   shader.fragmentShader='varying float vLight; uniform float windowDark;\n'+shader.fragmentShader.replace('#include <opaque_fragment>',`
    outgoingLight+=abs(vLight)*windowDark*(vLight<0.?vec3(.729,.884,.999):vec3(1.,.71,.416));
    #include <opaque_fragment>
   `)
  }
  const buckets=new Map<string,T.Mesh[]>()
  group.traverse(o=>{
   if(!(o instanceof T.Mesh)||!o.userData.owner)return
   const name=o.userData.owner as string
   if(!buckets.has(name))buckets.set(name,[])
   buckets.get(name)!.push(o)
  })
  for(const [name,detail] of buckets){
   if(!buildings[name])continue
   const simple=silhouette(name,material)
   group.add(simple)
   this.entries.push({wings:buildings[name].wings,detail,simple,last:false})
  }
 }
 update(camera:T.Camera,walking:boolean,section:boolean){
  if(section)return false
  let changed=false
  for(const entry of this.entries){
   const dist=Math.min(...entry.wings.map(w=>Math.hypot(wingDistance(camera.position,w),
    Math.max(0,camera.position.y-w.height*w.last))))
   const limit=(walking?(this.compact?26:49):(this.compact?74:125))+(entry.last?8:0)
   const near=dist<limit
   if(near!==entry.last)changed=true
   for(const item of entry.detail)item.visible=near
   entry.simple.visible=!near;entry.last=near
  }
  return changed
 }
}
