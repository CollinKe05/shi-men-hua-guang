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
  if(all.length<3)continue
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
