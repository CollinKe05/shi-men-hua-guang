import * as T from 'three'

/** Batch shared vegetation and street furniture. Keep the world coordinates of
 * trunk bases before LOD changes the order and count of active instances. */
export function batchShared(layer:T.Object3D){
 const grouped=new Map<T.BufferGeometry,T.Mesh[]>()
 layer.traverse(obj=>{
  if(!(obj instanceof T.Mesh))return
  const members=grouped.get(obj.geometry)
  if(members)members.push(obj)
  else grouped.set(obj.geometry,[obj])
 })
 const toLocal=layer.matrixWorld.clone().invert()
 for(const [g,all] of grouped){
  if(all.length<3&&!/^(近邻住宅|街面细部)/.test(all[0].name))continue
  const batch=new T.InstancedMesh(g,all[0].material,all.length)
  const pos=g.getAttribute('position'),foot=new T.Vector3(),pt=new T.Vector3()
  let min=Infinity,nFoot=0
  for(let i=0;i<pos.count;i++)min=Math.min(min,pos.getY(i))
  for(let i=0;i<pos.count;i++)if(pos.getY(i)<min+.002){foot.add(pt.fromBufferAttribute(pos,i));nFoot++}
  foot.divideScalar(Math.max(1,nFoot))
  batch.name=all[0].name;batch.userData.feet=[]
  all.forEach((obj,i)=>{
   batch.userData.feet.push(foot.clone().applyMatrix4(obj.matrixWorld))
   batch.setMatrixAt(i,toLocal.clone().multiply(obj.matrixWorld));obj.removeFromParent()
  })
  batch.castShadow=true;batch.receiveShadow=true;batch.instanceMatrix.needsUpdate=true;batch.computeBoundingSphere()
  layer.add(batch)
 }
}

type Entry={source:T.Mesh;batch:T.BatchedMesh;index:number;visible:boolean}
export const sourceLayer=1

/** A rendering-only view of opaque, static campus meshes. Keep the original
 * transforms, mesh names and materials intact for physics, picking, floor
 * sections and path tracing. The render group is a sibling of the model.
 * A browser without WEBGL_multi_draw uses the original objects directly. */
export class CampusBatches{
 readonly group=new T.Group()
 private floors:Entry[]=[]
 readonly stats={items:0,batches:0,bytes:0}
 constructor(root:T.Group,compact:boolean){
  root.updateMatrixWorld(true)
  this.group.name='静态建筑合批'
  const groups=new Map<string,T.Mesh[]>()
  // Large meshes already occupy a single draw. Prefer the numerous
  // small components to keep the extra contiguous GPU buffers modest.
  const limit=compact?740:2400
  const budget=(compact?16:36)*1024*1024
  for(const layer of root.children){
   if(!/^(0[1-8]|1[01])/.test(layer.name))continue
   layer.traverseVisible(mesh=>{
    if(!(mesh instanceof T.Mesh)||mesh instanceof T.InstancedMesh||!(mesh.material instanceof T.MeshStandardMaterial))return
    if(mesh.material.transparent||mesh.material.name==='水面'||mesh.material.alphaTest||mesh.material.name==='远景立面')return
    for(let p=mesh.parent;p&&p!==layer;p=p.parent)if(p.name.startsWith('铰链_'))return
    const geo=mesh.geometry as T.BufferGeometry
    if(!geo.index||geo.index.count>limit*3||geo.groups.length||mesh.matrixWorld.determinant()<=0)return
    const format=Object.keys(geo.attributes).sort().map(key=>{
     const a=geo.getAttribute(key)
     return [key,a.array.constructor.name,a.itemSize,+a.normalized].join('/')
    }).join(',')
    const id=[mesh.material.uuid,+mesh.castShadow,+mesh.receiveShadow,format].join(':')
    if(!groups.has(id))groups.set(id,[])
    groups.get(id)!.push(mesh)
   })
  }
  for(const meshes of groups.values()){
   if(meshes.length<5)continue
   const geometry=new Set<T.BufferGeometry>(meshes.map(m=>m.geometry))
   let verts=0,indices=0,bytes=0
   for(const g of geometry){
    verts+=g.getAttribute('position').count;indices+=g.index!.count
    for(const a of Object.values(g.attributes))bytes+=a.count*a.itemSize*a.array.BYTES_PER_ELEMENT
   }
   bytes+=indices*(verts>65535?4:2)
   if(this.stats.bytes+bytes>budget)continue
   const first=meshes[0]
   const batch=new T.BatchedMesh(meshes.length,verts,indices,first.material as T.Material)
   batch.name='合批_'+(first.material as T.Material).name
   batch.receiveShadow=first.receiveShadow;batch.castShadow=first.castShadow
   batch.frustumCulled=false;batch.perObjectFrustumCulled=true;batch.sortObjects=false
   const ids=new Map<T.BufferGeometry,number>()
   for(const g of geometry)ids.set(g,batch.addGeometry(g))
   for(const source of meshes){
    const index=batch.addInstance(ids.get(source.geometry)!)
    batch.setMatrixAt(index,source.matrixWorld)
    source.layers.set(sourceLayer)
    if(source.userData.owner||source.userData.storey)this.floors.push({source,batch,index,visible:true})
   }
   this.group.add(batch)
   this.stats.items+=meshes.length;this.stats.batches++;this.stats.bytes+=bytes
  }
 }
 update(visible:boolean){
  this.group.visible=visible
  if(!visible)return
  for(const entry of this.floors){
   const next=entry.source.visible
   if(next!==entry.visible){
    entry.batch.setVisibleAt(entry.index,next)
    entry.visible=next
   }
  }
 }
}
