import * as T from 'three'
import {WebGLPathTracer} from 'three-gpu-pathtracer'
import {flatten,unpack} from './geometry'
import {Denoise} from './denoise'
import type {Room} from './plans'

interface Options {
 scene:T.Scene;camera:T.Camera;focus:T.Vector3;campus:T.Group;floor?:T.Group;
 walkthrough?:T.Group;
 room?:Room;software:boolean;mobile:boolean;integrated:boolean;fine:boolean;daylight:T.Texture;light:T.DirectionalLight;
 lamp:T.PointLight;epoch:string;background:T.Texture|T.Color;night:number
}
type Report=(sample:number,total:number,phase?:string)=>void

/** Cold shader compilation can outlast a minute on integrated graphics.
 * Count only time in the foreground, even when the browser suspends RAF. */
export class TraceStartup{
 private elapsed=0
 private since:number|null=null
 visible(now:number,active:boolean){
  if(this.since!==null)this.elapsed+=now-this.since
  this.since=active?now:null
 }
 status(now:number,compiling:boolean){
  const ms=this.elapsed+(this.since===null?0:now-this.since)
  if(ms>=120000)throw Error('光追启动超时')
  const seconds=Math.floor(ms/5000)*5
  return (compiling?'正在编译光追着色器':'正在计算首个采样')+(seconds?' · '+seconds+' 秒':'')
 }
}

function normalizeColors(g:T.BufferGeometry){
 const attr=g.getAttribute('color')
 if(attr&&attr.itemSize===3){
  const rgba=new Float32Array(attr.count*4)
  for(let i=0;i<attr.count;i++){
   rgba[i*4]=attr.getX(i);rgba[i*4+1]=attr.getY(i);rgba[i*4+2]=attr.getZ(i);rgba[i*4+3]=1
  }
  g.setAttribute('color',new T.BufferAttribute(rgba,4))
 }
}
function makeScene(o:Options){
 const result=new T.Scene(),center=o.focus
 result.environment=o.daylight
 result.environmentIntensity=(o.room?1.16:.918)*(1-o.night*.57)
 result.background=o.background
 const sun=o.light.clone();sun.target=o.light.target.clone()
 sun.intensity=o.light.intensity*(o.room?.938:1.286)
 result.add(sun,sun.target)
 const bounds=new T.Box3(),pt=new T.Vector3(),world=new T.Matrix4(),memo=new Map<T.MeshStandardMaterial,T.MeshStandardMaterial>()
 const radius=o.room?Math.max(12,Math.hypot(o.room.depth,o.room.width)):Math.min(780,Math.max(82,o.camera.position.distanceTo(center)*2.6))
 function gather(root:T.Group){
  if(!root.visible)return
  root.updateMatrixWorld(true)
  root.traverseVisible(object=>{
   if(!(object instanceof T.Mesh)||!(object.material instanceof T.MeshStandardMaterial))return
   const instanced=object instanceof T.InstancedMesh,source=object.geometry
   if(!source.boundingBox)source.computeBoundingBox()
   let geom:T.BufferGeometry
   if(instanced){
    if(!object.count)return
    const included:number[]=[]
    for(let i=0;i<object.count;i++){
     object.getMatrixAt(i,world);world.premultiply(object.matrixWorld)
     pt.setFromMatrixPosition(world)
     if(o.room&&root===o.floor){
      const dx=pt.x-o.room.x,dz=pt.z-o.room.z,c=Math.cos(o.room.angle),s=Math.sin(o.room.angle)
      if(Math.abs(dx*c+dz*s)>o.room.width/2+.08||Math.abs(dz*c-dx*s)>o.room.depth/2+o.room.corridor+.1)continue
     }
     if(root===o.floor||pt.distanceToSquared(center)<radius**2)included.push(i)
    }
    if(!included.length)return
    geom=flatten(object,included)
   }else{
    if(root===o.floor&&o.room&&object.userData.room&&object.userData.room!==o.room.number)return
    bounds.copy(source.boundingBox!).applyMatrix4(object.matrixWorld)
    if(root!==o.floor&&bounds.distanceToPoint(center)>radius)return
    geom=unpack(source)
   }
   normalizeColors(geom)
   let material=memo.get(object.material)
   if(!material){
    material=object.material.clone() as T.MeshStandardMaterial
    if(material.name==='水面'){
     const water=new T.MeshPhysicalMaterial()
     T.MeshStandardMaterial.prototype.copy.call(water,material)
     water.ior=1.333;water.metalness=.033;water.roughness=.089
     water.transmission=.53;water.transparent=false;water.opacity=1
     material=water
    }
    material.vertexColors=!!geom.getAttribute('color')
    if(material.name==='lamp')material.emissiveIntensity=1.22
    if(material.name==='window'){
     material.emissive.set(0xcceaff);material.emissiveIntensity=1.45
    }
    memo.set(object.material,material)
   }
   const m=new T.Mesh(geom,material)
   m.matrixAutoUpdate=false;m.matrix.copy(object.matrixWorld)
   result.add(m)
  })
 }
 if(o.floor)gather(o.floor)
 else{
  gather(o.campus)
  if(o.walkthrough)gather(o.walkthrough)
 }
 if(o.room){
   const r=o.room,h=o.focus.y-1.64+r.height
   const light=new T.RectAreaLight(0xfff0df,2.54,r.width*.65,r.depth*.65)
   light.position.set(r.x,h-.355,r.z)
   light.rotation.order='YXZ';light.rotation.y=-r.angle;light.rotation.x=-Math.PI/2
   result.add(light)
 }
 result.updateMatrixWorld(true)
 return result
}

function release(scene:T.Scene|null){
 const materials=new Set<T.Material>()
 scene?.traverse(o=>{if(o instanceof T.Mesh){o.geometry.dispose();materials.add(o.material)}})
 materials.forEach(m=>m.dispose());scene?.clear()
}

/** Stationary-camera rendering. No accumulation is combined across view or floor changes. */
export class RayPreview{
 private engine:WebGLPathTracer
 private denoise:Denoise
 private subset:T.Scene|null=null
 private handle=0
 private lastKey=''
 private startup?:TraceStartup
 private visibility=()=>this.startup?.visible(performance.now(),!document.hidden)
 private endStartup(){
  document.removeEventListener('visibilitychange',this.visibility)
  this.startup=undefined
 }
 private current=0
 private oldError:T.WebGLRenderer['debug']['onShaderError']
 hasImage=false
 constructor(private renderer:T.WebGLRenderer){
  this.oldError=renderer.debug.onShaderError
  this.denoise=new Denoise(renderer)
  const engine=this.engine=new WebGLPathTracer(renderer)
  engine.dynamicLowRes=false;engine.renderDelay=0;engine.fadeDuration=0;engine.minSamples=1
  engine.bounces=3;engine.transmissiveBounces=2;engine.filterGlossyFactor=.49
  engine.rasterizeScene=false;engine.multipleImportanceSampling=true;engine.renderToCanvas=false
 }
 render(options:Options,report:Report,fail:(error:unknown)=>void){
  this.pause()
  const engine=this.engine,renderer=this.renderer,small=options.software||options.mobile||options.integrated
  const fine=options.fine
  const limit=fine?(options.software?24:small?48:96):(options.software?8:small?12:24)
  const size=renderer.getDrawingBufferSize(new T.Vector2())
  // Keep every GPU dispatch bounded, even on 4K screens.
  const budget=fine?(options.software?136000:small?358000:1480000):(small?82400:483000)
  engine.renderScale=Math.min(1,Math.sqrt(budget/(size.x*size.y)))
  engine.textureSize.setScalar(options.software?256:small?384:768)
  engine.tiles.setScalar(small&&!fine?1:small?3:2)
  engine.bounces=options.software||small&&!fine?2:fine&&options.room?4:3
  const key=options.epoch+'/'+options.focus.toArray().map(x=>Math.round(x*2)).join('/')+'/'+
    options.camera.position.toArray().map(x=>Math.round(x/3)).join('/')+'/'+
    (options.floor?'level':options.camera.quaternion.toArray().map(v=>v.toFixed(2)).join('/'))
  report(0,limit)
  let broken=''
  renderer.debug.onShaderError=(gl,program,vs,fs)=>{
   broken=gl.getProgramInfoLog(program)||gl.getShaderInfoLog(fs)||gl.getShaderInfoLog(vs)||'GLSL'
  }
  this.denoise.prepare(options.scene,options.camera)
  if(this.lastKey!==key){
   const next=makeScene(options)
   const previous=this.subset;this.subset=next
   try{engine.setScene(next,options.camera)}finally{release(previous)}
   this.lastKey=key
  }else engine.setCamera(options.camera)
  this.current=0
  this.startup=new TraceStartup()
  document.addEventListener('visibilitychange',this.visibility)
  this.visibility()
  let phase=''
  const nextSample=()=>{
   try{
    if(document.hidden){this.handle=requestAnimationFrame(nextSample);return}
    if(renderer.getContext().isContextLost())throw Error('WebGL 上下文已丢失')
    engine.renderSample()
    if(broken)throw Error(broken)
    const count=Math.min(limit,Math.floor(engine.samples+.00001))
    if(this.startup){
     if(count)this.endStartup()
     else{
      // The JS getter is available in 0.0.27 but missing from its d.ts.
      const next=this.startup.status(performance.now(),'isCompiling' in engine&&!!engine.isCompiling)
      if(next!==phase){phase=next;report(0,limit,phase)}
     }
    }
    if(count!==this.current){
     this.denoise.display(engine.target,count)
     if(broken)throw Error(broken)
     this.current=count;this.hasImage=count>0;report(count,limit)
    }
    if(count<limit)this.handle=requestAnimationFrame(nextSample)
    else renderer.debug.onShaderError=this.oldError
   }catch(error){fail(error)}
  }
  this.handle=requestAnimationFrame(nextSample)
 }
 pause(){
  cancelAnimationFrame(this.handle);this.endStartup();this.hasImage=false
  this.renderer.debug.onShaderError=this.oldError
 }
 dispose(){
  this.pause();this.engine.dispose();this.denoise.dispose();release(this.subset);this.subset=null
 }
}
