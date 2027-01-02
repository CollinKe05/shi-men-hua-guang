import * as T from 'three'
import {atmosphereGLSL} from './atmosphere'
import {batchShared} from './batch'
import {StreetTrees} from './street-trees'
import {streetKit} from './curb-kit'
import {streetCurbs} from './street-curbs'
import {contacts,type Footprint} from './contact'
import curbside from '../model/curbside.json'
import {markWindows,shadeWindows,glassLighting,signAtlas} from './street-fronts'
import {ShopLights,shopSpillGLSL} from './shop-lights'
import {pavingMaps,separatePaving,shadePaving} from './street-paving'

type Row={mesh:T.InstancedMesh;proxy?:T.InstancedMesh;items:T.Matrix4[];tree:boolean;car:boolean;detail:boolean;reach:number;cut:number}
const eye=new T.Vector3(),focus=new T.Vector3(),ball=new T.Sphere(),vp=new T.Matrix4(),view=new T.Frustum()

/** Reuse the local quantized coordinate frame. Only trees and parked cars
 * change shape with distance. Roofs and individual windows stay legible. */
function simplified(g:T.BufferGeometry,tree:boolean){
 if(!g.boundingBox)g.computeBoundingBox()
 const size=g.boundingBox!.getSize(new T.Vector3()),c=g.boundingBox!.getCenter(new T.Vector3())
 const pos=g.getAttribute('position'),color=g.getAttribute('color')
 const rgb=new T.Color(0,0,0)
 let n=0
 for(let i=0;i<pos.count;i++){
  const h=(pos.getY(i)-c.y)/size.y
  if(tree?h<.04:h<-.278||h>.105)continue
  rgb.r+=color.getX(i);rgb.g+=color.getY(i);rgb.b+=color.getZ(i);n++
 }
 rgb.multiplyScalar((tree?1.04:1.18)/Math.max(n,1))
 const pts:number[]=[],colors:number[]=[],ix:number[]=[]
 const add=(part:T.BufferGeometry,x:number,y:number,z:number,w:number,h:number,d:number,tint:T.Color)=>{
  const q=part.getAttribute('position'),first=pts.length/3
  for(let i=0;i<q.count;i++){
   pts.push(c.x+size.x*(x+w*q.getX(i)),c.y+size.y*(y+h*q.getY(i)),c.z+size.z*(z+d*q.getZ(i)))
   const k=1+q.getY(i)*.249
   colors.push(tint.r*k,tint.g*k,tint.b*k)
  }
  const count=part.index?.count??q.count
  for(let i=0;i<count;i++)ix.push(first+(part.index?.getX(i)??i))
  part.dispose()
 }
 if(tree){
  add(new T.CylinderGeometry(.53,.93,1,4,1,true),0,-.286,0,.046,.428,.046,new T.Color('#625443'))
  add(new T.IcosahedronGeometry(1,0),0,.122,0,.539,.422,.551,rgb)
 }else{
  add(new T.BoxGeometry(),0,-.104,0,.994,.563,.91,rgb)
  add(new T.BoxGeometry(),-.066,.329,0,.643,.338,.803,new T.Color('#586b75'))
 }
 const out=new T.BufferGeometry()
 out.setAttribute('position',new T.Float32BufferAttribute(pts,3));out.setAttribute('color',new T.Float32BufferAttribute(colors,3))
 out.setIndex(ix);out.computeVertexNormals();out.computeBoundingSphere()
 return out
}

/** Culling rewrites only the draw lists. Collision uses the complete set of
 * placements, including buildings behind the camera, until the layer is off. */
export class District{
 private tables:Row[]=[]
 private prevProjection=new T.Matrix4()
 private prevView=new T.Matrix4()
 private prevTrees?:boolean
 private mirror=false
 private layer?:T.Object3D
 private streetTrees?:StreetTrees
 private haze={value:new T.Color('#c8d6de')}
 private aerial={value:0}
 private night={value:0}
 private shopLights=new ShopLights()
 private contact?:T.Mesh
 readonly totals={buildings:0,trees:0,cars:0}
 constructor(root:T.Group,compact=false,includeCurb=true){
  const layer=root.children.find(l=>l.name.startsWith('13'))
  if(!layer)return
  this.layer=layer
  batchShared(layer)
  const paving=pavingMaps(root),signs=signAtlas()
  let fronts:T.MeshStandardMaterial|undefined
  const seen=new Set<T.Material>()
  const proxies:T.InstancedMesh[]=[]
  layer.traverse(obj=>{
   if(!(obj instanceof T.Mesh))return
   let material=obj.material as T.MeshStandardMaterial
   obj.castShadow=false
   if(material.name!=='街墙')return
   const ground=obj.name.includes('周边地面')
   const facade=obj instanceof T.InstancedMesh&&/^(近邻住宅|街面细部)/.test(obj.name)
   if(facade){
    fronts??=material.clone()
    obj.material=material=fronts
    material.customProgramCacheKey=()=>'district-fronts-v1'
   }
   if(ground){
    separatePaving(obj)
    obj.material=material=material.clone()
    material.customProgramCacheKey=()=>'district-paving-v1'
   }
   if(!seen.has(material)){
    material.onBeforeCompile=shader=>{
     shader.uniforms.districtMist=this.haze
     shader.uniforms.districtAerial=this.aerial
     shader.uniforms.districtDark=this.night
     shader.vertexShader='varying vec3 streetPoint;\n'+shader.vertexShader.replace('#include <project_vertex>',`
      #include <project_vertex>
      vec4 place=vec4(transformed,1.);
      #ifdef USE_INSTANCING
       place=instanceMatrix*place;
      #endif
      streetPoint=(modelMatrix*place).xyz;
     `)
     shader.fragmentShader=atmosphereGLSL+'varying vec3 streetPoint; uniform vec3 districtMist; uniform float districtAerial; uniform float districtDark;\n'+shader.fragmentShader.replace('#include <opaque_fragment>',`
      float range=length(vViewPosition);
      ${facade?glassLighting:''}
      ${ground?shopSpillGLSL:''}
      float rim=edgeAir(streetPoint,range);
      float veil=mix(max(smoothstep(115.,774.,range)*.836,rim),.061,districtAerial);
      outgoingLight=mix(outgoingLight,airTint(districtMist,streetPoint,range),veil);
      #include <opaque_fragment>
     `)
     if(ground){
      shadePaving(shader,paving)
      this.shopLights.bind(shader)
     }
     if(facade)shadeWindows(shader,paving.plasterMap.value,signs)
    }
    seen.add(material)
   }
   if(!(obj instanceof T.InstancedMesh))return
   const tree=/行道树|绿化|绿植/.test(obj.name),car=obj.name.includes('车辆'),house=obj.name.includes('近邻住宅')
   const detail=obj.name.startsWith('街面细部')
   // Only main silhouettes and close-range street furniture participate.
   // Distant proxies, window frames and shutters do not cast extra shadows.
   obj.castShadow=house||car||tree
   if(house)this.totals.buildings+=obj.count
   if(tree)this.totals.trees+=obj.count
   if(car)this.totals.cars+=obj.count
   const items:T.Matrix4[]=[]
   for(let i=0;i<obj.count;i++){
    const matrix=new T.Matrix4()
    obj.getMatrixAt(i,matrix)
    items.push(matrix)
   }
   obj.userData.transforms=items
   if(facade)this.shopLights.add(markWindows(obj),items)
   obj.userData.tree=tree
   obj.userData.facade=detail
   obj.userData.district=true
   const proxy=tree||car?new T.InstancedMesh(simplified(obj.geometry,tree),material,obj.count):undefined
   if(proxy){
    proxy.name='街景远处_'+obj.name;proxy.userData.proxy=true;proxy.receiveShadow=true
    proxy.count=0;proxies.push(proxy)
   }
   for(const m of [obj,proxy])if(m){m.frustumCulled=false;m.instanceMatrix.setUsage(T.DynamicDrawUsage)}
   this.tables.push({mesh:obj,proxy,tree,car,items,detail,reach:tree?8:house||detail?52:5,cut:tree?118:95})
  })
  if(proxies.length)layer.add(...proxies)
  if(includeCurb){
   this.addCurb(layer,curbside.spots,compact)
   layer.add(streetCurbs(curbside.edges,paving.stoneMap.value))
  }
  this.addContacts(layer)
  this.streetTrees=new StreetTrees(root,layer,compact,this.night,paving.stoneMap.value)
 }
 private addContacts(layer:T.Object3D){
  const spots:Footprint[]=[]
  for(const {mesh,items,car,cut} of this.tables){
   if(!car&&!mesh.userData.curb)continue
   const geometry=mesh.geometry
   if(!geometry.boundingBox)geometry.computeBoundingBox()
   const box=geometry.boundingBox!,dims=box.getSize(new T.Vector3())
   const bike=/单车|电动车/.test(mesh.name)
   for(const item of items){
    const e=item.elements,scale=Math.hypot(e[0],e[2]),angle=Math.atan2(e[2],e[0])
    const center=box.getCenter(new T.Vector3()).applyMatrix4(item)
    const elevation=car?(center.y-dims.y*e[5]/2>.105?.126:.076):e[13]+.003
    spots.push({x:center.x,z:center.z,angle,elevation,reach:cut,
     width:dims.x*scale*(car?.93:bike?.86:1),depth:dims.z*Math.hypot(e[8],e[10])*(bike?.61:1),
     opacity:car?.46:bike?.23:.39})
    if(bike)for(const side of [-1,1]){
     const offset=side*(mesh.name.includes('单车')?.544:.557)
     spots.push({x:e[12]+e[0]*offset,z:e[14]+e[2]*offset,width:.23,depth:.126,grounded:true,
      angle,elevation,reach:cut,opacity:.59})
    }
   }
  }
  if(!spots.length)return
  const mesh=this.contact=contacts(spots,true)
  mesh.name='街边设施与车辆接触阴影';mesh.userData.proxy=true
  layer.add(mesh)
 }
 private addCurb(layer:T.Object3D,spots:number[][],compact:boolean){
  const material=new T.MeshStandardMaterial({name:'街边设施',vertexColors:true,roughness:.77,metalness:.08})
  for(const [id,[name,make]] of streetKit.entries()){
   const items=spots.filter(row=>row[0]===id).map(([,x,z,y,yaw])=>
    new T.Matrix4().makeRotationY(-yaw).setPosition(x,y,z))
   if(!items.length)continue
   const mesh=new T.InstancedMesh(make(),material,items.length)
   mesh.name='街边设施_'+name+'_'+id
   mesh.userData={transforms:items,curb:true,district:true}
   mesh.frustumCulled=false
   mesh.visible=false;mesh.count=0
   mesh.receiveShadow=true;mesh.castShadow=true
   mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
   layer.add(mesh)
   this.tables.push({mesh,items,tree:false,car:false,detail:false,reach:2,cut:compact?45:72})
  }
 }
 private setCount(mesh:T.InstancedMesh,count:number){
  mesh.count=count;mesh.visible=count>0
  if(!count)return
  const buffer=mesh.instanceMatrix
  buffer.clearUpdateRanges();buffer.addUpdateRange(0,count*16)
  buffer.needsUpdate=true
 }
 update(camera:T.Camera,enabled:boolean,vegetation:boolean,lighting?:T.Color,dark=0){
  if(!this.layer)return
  this.layer.visible=enabled
  if(!enabled)return
  if(lighting)this.haze.value.copy(lighting)
  this.night.value=dark
  eye.copy(camera.position)
  if(this.contact)this.contact.visible=eye.y<95
  this.shopLights.update(eye,dark)
  this.aerial.value=T.MathUtils.smoothstep(eye.y,167,407)
  view.setFromProjectionMatrix(vp.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse))
  // The mirrored camera sees the virtual image below the waterline.
  const reflection=eye.y<126&&camera instanceof T.PerspectiveCamera
  // Swimmers and sunlight can animate while the camera stays still.
  // Only the haze and lighting uniforms change in that case.
  if(vegetation===this.prevTrees&&reflection===this.mirror&&
   this.prevProjection.equals(camera.projectionMatrix)&&this.prevView.equals(camera.matrixWorldInverse))return
  this.prevProjection.copy(camera.projectionMatrix);this.prevView.copy(camera.matrixWorldInverse)
  this.prevTrees=vegetation;this.mirror=reflection
  const close=this.streetTrees!
  close.begin()
  for(const {mesh,proxy,items,tree,car,detail,reach,cut} of this.tables){
   if(tree&&!vegetation){mesh.visible=false;if(proxy)proxy.visible=false;continue}
   const distance=mesh.userData.curb?cut:detail?159:(tree?443:car?342:785)+this.aerial.value*2600
   if(detail&&eye.y>220){mesh.visible=false;continue}
   let near=0,far=0
   for(let i=0;i<items.length;i++){
    const item=items[i]
    focus.setFromMatrixPosition(item)
    const d2=eye.distanceToSquared(focus)
    if(d2>distance*distance)continue
    if(!view.intersectsSphere(ball.set(focus,reach+4))){
     if(!reflection)continue
     focus.y=-focus.y
     if(!view.intersectsSphere(ball.set(focus,reach+4)))continue
    }
    if(tree&&d2<close.radiusSq&&close.add(mesh.userData.feet[i],item,d2))continue
    if(proxy&&d2>cut*cut)proxy.setMatrixAt(far++,item)
    else mesh.setMatrixAt(near++,item)
   }
   this.setCount(mesh,near)
   if(proxy)this.setCount(proxy,far)
  }
  close.finish()
 }
}
