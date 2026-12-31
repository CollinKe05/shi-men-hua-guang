import * as T from 'three'
import {atmosphereGLSL} from './atmosphere'

type Surface={mesh:T.Mesh;box:T.Box3;points:T.Vector3[];height:number}
const up=new T.Vector3(0,1,0)

/** Sample the actual sheet, not the bounding box of the whole curved lake.
 * One reflected view is shared by sheets at the same water level. */
function sheet(mesh:T.Mesh):Surface{
 const box=new T.Box3().setFromObject(mesh)
 const pos=mesh.geometry.attributes.position,idx=mesh.geometry.index
 const point=(i:number)=>new T.Vector3().fromBufferAttribute(pos,idx?idx.getX(i):i).applyMatrix4(mesh.matrixWorld)
 const points:T.Vector3[]=[]
 for(let i=0;i<(idx?.count??pos.count);i+=3){
  const a=point(i),b=point(i+1),c=point(i+2)
  points.push(a,b,c,a.clone().add(b).add(c).multiplyScalar(1/3))
  const n=Math.min(24,Math.floor(Math.max(a.distanceTo(b),a.distanceTo(c),b.distanceTo(c))/10))
  for(let j=1;j<n;j++)points.push(a.clone().lerp(b,j/n),a.clone().lerp(c,j/n),b.clone().lerp(c,j/n))
 }
 return {mesh,box,points,height:Math.round(box.min.y*1000)/1000}
}

export class ReflectedWater{
 private sheets:Surface[]=[]
 private camera=new T.PerspectiveCamera()
 private target:T.WebGLRenderTarget
 private projection=new T.Matrix4()
 private frustum=new T.Frustum()
 private plane=new T.Plane()
 private clip=new T.Vector4()
 private far=new T.Vector4()
 private last=-Infinity
 private from=new T.Vector3()
 private direction=new T.Quaternion()
 private focus=new T.Vector3()
 private normal=new T.Vector3()
 private uniforms={
  lakeMist:{value:new T.Color('#c2d2da')},lakeTime:{value:0},lakeHeight:{value:-10},lakeClip:{value:new T.Matrix4()},
  lakeColor:{value:null as T.Texture|null},lakeWaves:{value:null as T.Texture|null}
 }
 private refresh=true
 constructor(root:T.Object3D,private quality:number){
  this.target=new T.WebGLRenderTarget(4,4,{depthBuffer:true,stencilBuffer:false})
  this.target.texture.name='湖岸反射'
  this.uniforms.lakeColor.value=this.target.texture
  const updated=new Set<T.MeshStandardMaterial>()
  root.traverse(m=>{
   if(!(m instanceof T.Mesh)||m.material.name!=='水面')return
   this.sheets.push(sheet(m))
   m.renderOrder=1
   const mat=m.material as T.MeshStandardMaterial
   if(updated.has(mat))return
   updated.add(mat)
   this.uniforms.lakeWaves.value=mat.normalMap
   mat.transparent=true;mat.depthWrite=false;mat.forceSinglePass=true
   mat.metalness=.135;mat.roughness=.152;mat.normalScale.setScalar(.067)
   mat.onBeforeCompile=shader=>{
    Object.assign(shader.uniforms,this.uniforms)
    shader.vertexShader='varying vec3 lakePos;\n'+shader.vertexShader.replace('#include <project_vertex>',`
     #include <project_vertex>
     lakePos=(modelMatrix*vec4(transformed,1.)).xyz;
    `)
    shader.fragmentShader=atmosphereGLSL+`
     uniform vec3 lakeMist;
     varying vec3 lakePos;
     uniform float lakeTime;
     uniform float lakeHeight;
     uniform mat4 lakeClip;
     uniform sampler2D lakeColor;
     uniform sampler2D lakeWaves;
    `+shader.fragmentShader.replace('#include <opaque_fragment>',`
     vec3 eyeRay=normalize(cameraPosition-lakePos);
     float grazing=1.-clamp(eyeRay.y,0.,1.);
     float pond=step(.25,lakePos.y);
     float reflection=.14+.27*grazing+.42*pow(grazing,3.);
     float distWater=length(cameraPosition-lakePos);
     vec3 tintWater=mix(outgoingLight,diffuseColor.rgb,.18);
     if(abs(lakePos.y-lakeHeight)<.018){
      vec2 at=lakePos.xz;
      vec2 w1=texture2D(lakeWaves,at*.086+vec2(.016,-.011)*lakeTime).rg;
      vec2 w2=texture2D(lakeWaves,at.yx*.163+vec2(-.009,.003)*lakeTime).gr;
      vec2 surface=(w1*.66+w2*.34)-.5;
      vec4 clip=lakeClip*vec4(lakePos,1.);
      vec2 uv=clip.xy/max(.001,clip.w)*.5+.5;
      vec2 fringe=min(uv,1.-uv);
      float valid=smoothstep(0.,.031,min(fringe.x,fringe.y))*step(.0,clip.w);
      vec2 ripple=surface*vec2(.019,.057)*mix(1.,.51,pond);
      vec3 reflectionColor=texture2D(lakeColor,clamp(uv+ripple,.001,.999)).rgb;
      float f=valid*reflection*(1.-smoothstep(118.,298.,distWater));
      tintWater=mix(tintWater,reflectionColor*vec3(.846,.948,.982),f);
     }
     // Looking down through the shallow basins reveals the fish. The grazing
     // edge and the far river stay much more reflective than the pond floor.
     float cover=mix(.496,.316,pond)+.375*grazing;
     diffuseColor.a=mix(cover,.896,smoothstep(21.,132.,distWater));
     float rim=edgeAir(lakePos,distWater);
     float viewHigh=smoothstep(167.,407.,cameraPosition.y);
     float veil=max(rim,smoothstep(161.,728.,distWater)*.84)*(1.-viewHigh);
     diffuseColor.a=mix(diffuseColor.a,1.,veil);
     outgoingLight=mix(tintWater,airTint(lakeMist,lakePos,distWater),veil);
     #include <opaque_fragment>
    `)
   }
  })
 }
 setMist(mist:T.Color){this.uniforms.lakeMist.value.copy(mist)}
 freeze(){this.uniforms.lakeTime.value=0}
 invalidate(){this.refresh=true}
 private nearHeight(real:T.PerspectiveCamera){
  this.frustum.setFromProjectionMatrix(this.projection.multiplyMatrices(real.projectionMatrix,real.matrixWorldInverse))
  const eye=real.position
  let best=126**2,h=-10
  for(const body of this.sheets){
   if(!body.mesh.visible||!body.mesh.parent?.visible||eye.y<=body.height+.03||
    body.box.distanceToPoint(eye)**2>=best||!this.frustum.intersectsBox(body.box))continue
   for(const p of body.points){
    const d=p.distanceToSquared(eye)
    if(d<best&&(d<2.6||this.frustum.containsPoint(p))){best=d;h=body.height}
   }
  }
  return h
 }
 render(renderer:T.WebGLRenderer,scene:T.Scene,real:T.Camera,now:number,active:boolean,moving:boolean,dome?:T.Object3D){
  const u=this.uniforms
  u.lakeTime.value=now*.001
  if(!active||!(real instanceof T.PerspectiveCamera)||real.position.y>123){
   u.lakeHeight.value=-10;return false
  }
  const h=this.nearHeight(real)
  if(h<0){u.lakeHeight.value=-10;return false}
  const changed=h!==u.lakeHeight.value||this.refresh
  const shift=real.position.distanceToSquared(this.from)>.0076||1-Math.abs(real.quaternion.dot(this.direction))>.00016
  const delay=moving?[143,86,48][this.quality]:shift?0:[632,358,213][this.quality]
  if(!changed&&now-this.last<delay)return true
  const width=[352,592,928][this.quality]
  const height=Math.max(198,Math.min(1152,Math.round(width/real.aspect)))
  if(this.target.width!==width||this.target.height!==height)this.target.setSize(width,height)
  const cam=this.camera
  cam.position.copy(real.position);cam.position.y=2*h-cam.position.y
  this.normal.set(0,0,-1).applyQuaternion(real.quaternion).reflect(up)
  cam.up.set(0,1,0).applyQuaternion(real.quaternion).reflect(up)
  cam.lookAt(this.focus.copy(cam.position).add(this.normal))
  cam.far=real.far;cam.near=real.near;cam.updateMatrixWorld(true)
  cam.projectionMatrix.copy(real.projectionMatrix)
  u.lakeClip.value.multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse)
  // Replace only the near clipping plane, in reflected camera coordinates.
  // The projected X/Y remain unchanged, including the off-centre POI view.
  this.plane.set(up,-h-.005).applyMatrix4(cam.matrixWorldInverse)
  const n=this.plane.normal
  this.clip.set(n.x,n.y,n.z,this.plane.constant)
  this.far.set(Math.sign(n.x),Math.sign(n.y),1,1).applyMatrix4(real.projectionMatrixInverse)
  this.clip.multiplyScalar(2/this.clip.dot(this.far))
  const e=cam.projectionMatrix.elements
  e[2]=this.clip.x;e[6]=this.clip.y;e[10]=this.clip.z+1;e[14]=this.clip.w
  cam.projectionMatrixInverse.copy(cam.projectionMatrix).invert()
  const saved=renderer.getRenderTarget(),bg=scene.background
  const shadows=renderer.shadowMap.needsUpdate,visibleSky=dome?.visible
  const visible=this.sheets.map(s=>s.mesh.visible)
  try{
   for(const s of this.sheets)s.mesh.visible=false
   renderer.shadowMap.needsUpdate=false
   // When looking down, the main frame has no sky, but the mirror
   // looks up. Its sky still needs the live clouds and solar direction.
   if(dome)dome.visible=true
   else if(bg===null)scene.background=scene.environment
   renderer.setRenderTarget(this.target)
   renderer.render(scene,cam)
  }finally{
   scene.background=bg
   if(dome)dome.visible=visibleSky!
   this.sheets.forEach((s,i)=>s.mesh.visible=visible[i])
   renderer.shadowMap.needsUpdate=shadows
   renderer.setRenderTarget(saved)
  }
  this.from.copy(real.position);this.direction.copy(real.quaternion)
  this.refresh=false;u.lakeHeight.value=h;this.last=now
  return true
 }
 dispose(){this.target.dispose()}
}
