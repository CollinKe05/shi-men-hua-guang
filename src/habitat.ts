import * as T from 'three'

/** Ellipses, angle and waterline are exported with the mesh. glTF compression
 * may add a separate node transform. Keep that transform in the local frame. */
type Motion=[number,number,number,number,number,number,number,number,number]
type Animal={path:Motion;local:T.Matrix4}
type Flock={mesh:T.InstancedMesh;animals:Animal[];fish:boolean}
const pose=new T.Matrix4()
function place([x,z,rx,rz,a,start,speed,height]:Motion,t:number,fish:boolean){
 const u=start+speed*t,c=Math.cos(u),s=Math.sin(u),ca=Math.cos(a),sa=Math.sin(a)
 const yaw=a+Math.atan2(speed*rz*c,-speed*rx*s)
 const bob=fish?.013*Math.sin(u*3):.006*Math.sin(t*2+start)
 return pose.makeRotationY(-yaw).setPosition(x+ca*rx*c-sa*rz*s,height+bob,z+sa*rx*c+ca*rz*s)
}

export class Habitat{
 private groups:Flock[]=[]
 private clock={value:0}
 constructor(root:T.Group){
  root.updateMatrixWorld(true)
  const layer=root.children.find(g=>g.name.startsWith('12'))
  if(!layer)return
  const byGeometry=new Map<T.BufferGeometry,{animals:Animal[];material:T.MeshStandardMaterial}>()
  for(const child of layer.children){
   const path=child.userData.swim as Motion|undefined
   if(!path)continue
   child.traverse(o=>{
    if(!(o instanceof T.Mesh))return
    const fish=o.material.name==='鱼鳞'
    const local=place(path,0,fish).clone().invert().multiply(o.matrixWorld)
    if(!byGeometry.has(o.geometry))byGeometry.set(o.geometry,{animals:[],material:o.material})
    byGeometry.get(o.geometry)!.animals.push({path,local})
   })
  }
  if(!byGeometry.size)return
  layer.clear()
  for(const [geometry,{animals,material}] of byGeometry){
   const fish=material.name==='鱼鳞'
   if(fish){
    material.roughness=.37
    material.onBeforeCompile=shader=>{
     shader.uniforms.swimClock=this.clock
     shader.vertexShader='uniform float swimClock;\n'+shader.vertexShader.replace('#include <begin_vertex>',`
      #include <begin_vertex>
      #ifdef USE_INSTANCING
       float tail = smoothstep(.12, .96, -position.x);
       transformed.z += tail * sin(swimClock*6.0 + instanceMatrix[3].x*1.9 + position.x*2.0)*.16;
      #endif
     `)
    }
   }
   const mesh=new T.InstancedMesh(geometry,material,animals.length)
   mesh.name=material.name
   mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
   mesh.frustumCulled=false
   mesh.castShadow=false
   mesh.receiveShadow=true
   layer.add(mesh)
   this.groups.push({animals,fish,mesh})
  }
 }
 update(camera:T.Camera,time:number,active:boolean){
  const eye=camera.position
  this.clock.value=time
  let moving=false
  for(const {mesh,fish,animals} of this.groups){
   let n=0
   if(active)for(const a of animals){
    const [x,z]=a.path
    const d=(eye.x-x)**2+eye.y**2+(eye.z-z)**2
    if(d>(fish?44:106)**2)continue
    mesh.setMatrixAt(n++,place(a.path,time,fish).multiply(a.local))
    if(d<(fish?24:64)**2)moving=true
   }
   mesh.count=n
   mesh.visible=n>0
   if(n)mesh.instanceMatrix.needsUpdate=true
  }
  return moving
 }
}
