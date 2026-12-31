import * as T from 'three'

type SetOfTrees={detailed:T.InstancedMesh;proxy:T.InstancedMesh|null;matrices:T.Matrix4[];centers:T.Vector3[];radius:number;cut:number}
const sample=new T.Vector3(),tmp=new T.Sphere(),vp=new T.Matrix4(),view=new T.Frustum()

// Kapoks have bare branches and individual red blossoms. Preserve the
// branch triangles and sample the real flower tips instead of producing a
// solid red crown. All tests are relative to the signed local mesh frame.
function kapok(source:T.BufferGeometry){
 const pos=source.getAttribute('position'),rgb=source.getAttribute('color'),ix=source.index!
 source.computeBoundingBox()
 const h=source.boundingBox!.max.y-source.boundingBox!.min.y
 const points:number[]=[],colors:number[]=[],indices:number[]=[]
 const a=new T.Vector3(),b=new T.Vector3(),c=new T.Vector3()
 const kept=new Map<number,number>()
 function keep(i:number){
  let key=kept.get(i)
  if(key===undefined){
   key=points.length/3;kept.set(i,key)
   points.push(pos.getX(i),pos.getY(i),pos.getZ(i))
   colors.push(rgb.getX(i),rgb.getY(i),rgb.getZ(i))
  }
  indices.push(key)
 }
 const minEdge=(h*.092)**2
 for(let i=0;i<ix.count;i+=3){
  const u=ix.getX(i),v=ix.getX(i+1),w=ix.getX(i+2)
  a.fromBufferAttribute(pos,u);b.fromBufferAttribute(pos,v);c.fromBufferAttribute(pos,w)
  if(Math.max(a.distanceToSquared(b),b.distanceToSquared(c),c.distanceToSquared(a))<minEdge)continue
  keep(u);keep(v);keep(w)
 }
 const clusters:T.Vector3[]=[],petal=new T.OctahedronGeometry()
 const shape=petal.getAttribute('position')
 for(let i=0;i<pos.count;i+=3){
  const red=rgb.getX(i)
  if(red<.325||red<rgb.getY(i)*2.44)continue
  a.fromBufferAttribute(pos,i)
  if(clusters.some(p=>a.distanceToSquared(p)<(h*.049)**2))continue
  clusters.push(a.clone())
  const r=h*(.019+.009*((i*7)%19)/19)
  for(let j=0;j<shape.count;j++){
   indices.push(points.length/3)
   points.push(a.x+shape.getX(j)*r,a.y+shape.getY(j)*r*.812,a.z+shape.getZ(j)*r)
   colors.push(red,rgb.getY(i),rgb.getZ(i))
  }
 }
 petal.dispose()
 const out=new T.BufferGeometry()
 out.setAttribute('position',new T.Float32BufferAttribute(points,3))
 out.setAttribute('color',new T.Float32BufferAttribute(colors,3))
 out.setIndex(indices);out.computeVertexNormals();out.computeBoundingSphere()
 return out
}

/** Each proxy is generated in its original mesh's quantized local frame. */
function canopy(source:T.BufferGeometry,partName:string){
 source.computeBoundingBox()
 const bounds=source.boundingBox!,dims=bounds.getSize(new T.Vector3()),center=bounds.getCenter(new T.Vector3())
 const attr=source.getAttribute('position'),rgb=source.getAttribute('color')
 const color=new T.Color(0,0,0),base=new T.Vector3()
 let n=0,k=0
 for(let i=0;i<attr.count;i++){
  if(attr.getY(i)>center.y){
   color.r+=rgb.getX(i);color.g+=rgb.getY(i);color.b+=rgb.getZ(i);n++
  }
  if(attr.getY(i)<=bounds.min.y+.002){base.add(sample.fromBufferAttribute(attr,i));k++}
 }
 base.divideScalar(Math.max(k,1));color.multiplyScalar(1/Math.max(1,n))
 const verts:number[]=[],tints:number[]=[],indices:number[]=[]
 const count=(source.index?.count??attr.count)/3
 const crown=partName==='树冠',stemOnly=!crown&&count<350
 const bush=crown&&count<350
 function part(p:T.BufferGeometry,c:T.Color){
  const {position}=p.attributes,start=verts.length/3
  for(let i=0;i<position.count;i++){
   verts.push(position.getX(i),position.getY(i),position.getZ(i))
   const f=.92+.20*(position.getY(i)-center.y)/dims.y
   tints.push(c.r*f,c.g*f,c.b*f)
  }
  if(p.index)for(let i=0;i<p.index.count;i++)indices.push(start+p.index.getX(i))
  else for(let i=0;i<position.count;i++)indices.push(start+i)
  p.dispose()
 }
 if(!crown){
  const height=dims.y*(stemOnly?.79:.699)
  const stem=new T.CylinderGeometry(dims.y*.019,dims.y*.036,height,5,1,true)
  part(stem.translate(base.x,base.y+height*.5,base.z),new T.Color('#786550'))
 }
 const seeds=stemOnly?0:bush?1:5
 for(let i=0;i<seeds;i++){
  const a=2.4*i,dx=i?.198*Math.cos(a):0,dz=i?.201*Math.sin(a):0
  const r=i?.236+.041*Math.cos(a*3):bush?.481:.355
  const y=(bush?0:i?.073+.052*Math.cos(a):.222)-(crown&&!bush?.132:0)
  const tint=color.clone().multiplyScalar(i?1+.16*Math.sin(a):1.171)
  const blob=new T.IcosahedronGeometry(1,0)
  blob.scale(dims.x*r,dims.y*(bush?.501:crown?.365:.297),dims.z*r)
  blob.translate(center.x+dims.x*dx,center.y+dims.y*y,center.z+dims.z*dz)
  part(blob,tint)
 }
 const out=new T.BufferGeometry()
 out.setAttribute('position',new T.Float32BufferAttribute(verts,3))
 out.setAttribute('color',new T.Float32BufferAttribute(tints,3))
 out.setIndex(indices);out.computeVertexNormals();out.computeBoundingSphere()
 return out
}

/** Keep unmodified transforms for collision and all later LOD changes. The
 * alpha-tested leaves are visible only close up. Distant crowns use no alpha. */
export class PlantLOD{
 groups:SetOfTrees[]=[]
 private last=new T.Matrix4()
 private lastBoost?:boolean
 constructor(group:T.Group,small:boolean){
  const simple=new T.MeshStandardMaterial({name:'远景植被',vertexColors:true,roughness:.92,side:T.DoubleSide})
  for(const detailed of [...group.children]){
   if(!(detailed instanceof T.InstancedMesh))continue
   const g=detailed.geometry
   const count=(g.index?.count??g.getAttribute('position').count)/3
   const name=detailed.material.name
   // The four flowering royal poincianas share a single canopy mesh.
   // Keeping its two colours costs less than replacing the flowers by trees.
   if(name==='植被'&&(count===632||count===1044)||/凤凰木|英语角/.test(detailed.name)&&name!=='枝叶')continue
   const cotton=name==='植被'&&count>2500
   const leaves=name==='枝叶'||name==='花瓣',bush=name!=='植被'&&count<350
   const proxy=leaves?null:new T.InstancedMesh(cotton?kapok(g):canopy(g,name),simple,detailed.count)
   if(proxy){
    proxy.name='远景_'+detailed.name;proxy.castShadow=true;proxy.receiveShadow=true
    proxy.userData.proxy=true;proxy.count=0
    group.add(proxy)
   }
   const matrices=[],centers=[]
   g.computeBoundingSphere()
   for(let i=0;i<detailed.count;i++){
    const m=new T.Matrix4();detailed.getMatrixAt(i,m)
    matrices.push(m);centers.push(g.boundingSphere!.center.clone().applyMatrix4(m))
   }
   for(const m of [detailed,proxy])if(m){m.frustumCulled=false;m.instanceMatrix.setUsage(T.DynamicDrawUsage)}
   const cut=name==='花瓣'?57:leaves?(bush?20:33):bush?38:cotton?62:76
   this.groups.push({detailed,proxy,matrices,centers,radius:bush?3:12,cut:cut*(small?.61:1)})
  }
 }
 update(camera:T.Camera,boost=false){
  vp.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse)
  if(boost===this.lastBoost&&this.last.equals(vp))return
  this.last.copy(vp);this.lastBoost=boost
  view.setFromProjectionMatrix(vp)
  for(const {detailed,proxy,matrices,centers,radius,cut} of this.groups){
   let near=0,far=0
   tmp.radius=radius+12
   const threshold=(boost?cut*.72:cut)**2
   for(let i=0;i<matrices.length;i++){
    tmp.center.copy(centers[i])
    if(!view.intersectsSphere(tmp))continue
    if(camera.position.distanceToSquared(tmp.center)<threshold)detailed.setMatrixAt(near++,matrices[i])
    else if(proxy)proxy.setMatrixAt(far++,matrices[i])
   }
   detailed.count=near;if(proxy)proxy.count=far
   for(const m of [detailed,proxy]){
    if(!m)continue
    m.visible=m.count>0
    if(m.visible){
     m.instanceMatrix.clearUpdateRanges();m.instanceMatrix.addUpdateRange(0,m.count*16)
     m.instanceMatrix.needsUpdate=true
    }
   }
  }
 }
}
