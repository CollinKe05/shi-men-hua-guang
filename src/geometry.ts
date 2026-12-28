import * as T from 'three'

/** Float attributes for CPU BVH construction, including decoded signed normals and colours. */
export function unpack(geom:T.BufferGeometry,discardTangents=false){
 const result=new T.BufferGeometry()
 for(const key of ['position','normal','color','uv','tangent']){
  if(key==='tangent'&&discardTangents)continue
  const src=geom.getAttribute(key)
  if(!src)continue
  const n=key==='color'?3:src.itemSize
  const floats=new Float32Array(n*src.count)
  for(let i=0;i<src.count;i++){
   floats[n*i]=src.getX(i);floats[n*i+1]=src.getY(i)
   if(n>2)floats[n*i+2]=src.getZ(i)
   if(n>3)floats[n*i+3]=src.getW(i)
  }
  result.setAttribute(key,new T.BufferAttribute(floats,n))
 }
 if(geom.index)result.setIndex(geom.index.clone())
 return result
}
/** Bake each GPU batch once when exporting or building a tracing scene.
 * This retains per-seat colours and normals in applications without instancing. */
export function flatten(mesh:T.InstancedMesh,ids?:number[]){
 const input=mesh.geometry,base=input.getAttribute('position'),normal=input.getAttribute('normal')
 const tint=input.getAttribute('color'),uv=input.getAttribute('uv')
 const amount=ids?.length??mesh.count
 const verts=base.count*amount,ic=input.index?.count??base.count
 const geom=new T.BufferGeometry()
 const pos=new T.BufferAttribute(new Float32Array(verts*3),3)
 const norm=new T.BufferAttribute(new Float32Array(verts*3),3)
 const rgb=new T.BufferAttribute(new Float32Array(verts*3),3)
 const tex=new T.BufferAttribute(new Float32Array(verts*2),2)
 const indices=new (verts>65535?Uint32Array:Uint16Array)(amount*ic)
 const mat=new T.Matrix4(),nm=new T.Matrix3(),v=new T.Vector3(),c=new T.Color()
 for(let i=0;i<amount;i++){
  const k=ids?ids[i]:i
  mesh.getMatrixAt(k,mat);nm.getNormalMatrix(mat)
  if(mesh.instanceColor)mesh.getColorAt(k,c)
  for(let j=0;j<base.count;j++){
   const p=i*base.count+j
   v.fromBufferAttribute(base,j).applyMatrix4(mat);pos.setXYZ(p,v.x,v.y,v.z)
   v.fromBufferAttribute(normal,j).applyNormalMatrix(nm);norm.setXYZ(p,v.x,v.y,v.z)
   if(tint)rgb.setXYZ(p,c.r*tint.getX(j),c.g*tint.getY(j),c.b*tint.getZ(j))
   else rgb.setXYZ(p,c.r,c.g,c.b)
   if(uv)tex.setXY(p,uv.getX(j),uv.getY(j))
  }
  for(let j=0;j<ic;j++)indices[i*ic+j]=i*base.count+(input.index?input.index.getX(j):j)
 }
 geom.setAttribute('position',pos);geom.setAttribute('normal',norm);geom.setAttribute('color',rgb)
 if(uv)geom.setAttribute('uv',tex)
 geom.setIndex(new T.BufferAttribute(indices,1));return geom
}
