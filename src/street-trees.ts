import * as T from 'three'
import {unpack} from './geometry'

type Crown={parts:T.InstancedMesh[];count:number;mid:number;buffer:Float32Array}
const matrix=new T.Matrix4(),size=new T.Vector3(),axis=new T.Vector3()

// A single contact pass for nearby trunks. Street trees stand in flush
// grates while trees in lawns have a soft soil edge.
function treeBases(capacity:number,night:{value:number}){
 const material=new T.ShaderMaterial({
  uniforms:{night},
  transparent:true,depthWrite:false,toneMapped:false,
  vertexShader:`
   varying vec2 offset;
   varying float paved;
   void main(){
    vec3 base=instanceMatrix[3].xyz;
    float level=base.y+.044;
    paved=1.-step(.001,abs(level-.074));
    base.y=level+.006-.012*paved;
    offset=position.xy;
    gl_Position=projectionMatrix*modelViewMatrix*vec4(base+vec3(offset.x,0.,-offset.y),1.);
   }
  `,
  fragmentShader:`
   uniform float night;
   varying vec2 offset;
   varying float paved;
   void main(){
    float r=length(offset);
    float spread=1.-smoothstep(.12,1.34,r);
    float aa=max(.003,fwidth(r));
    float disk=1.-smoothstep(.46-aa,.46+aa,r);
    float bands=smoothstep(.22,.33,r)*(1.-smoothstep(.38,.409,r));
    float t=r>.1?atan(offset.y,offset.x):0.;
    float slots=smoothstep(-.12,.32,sin(t*27.))*bands*(1.-smoothstep(.009,.032,aa));
    vec3 metal=mix(vec3(.026,.035,.035),vec3(.126,.145,.132),slots);
    metal+=.071*smoothstep(.416,.433,r);
    vec3 tint=mix(vec3(.016,.009,.004),metal,disk*paved);
    tint*=mix(vec3(1.),vec3(.12,.155,.21),night);
    float alpha=max(.35*spread*spread,disk*mix(.31,.86,paved));
    gl_FragColor=vec4(tint,alpha);
    #include <colorspace_fragment>
   }
  `
 })
 const mesh=new T.InstancedMesh(new T.PlaneGeometry(2.7,2.7),material,capacity)
 mesh.name='行道树根部';mesh.userData.proxy=mesh.userData.tree=true
 mesh.visible=false;mesh.count=0;mesh.frustumCulled=false
 return mesh
}

/** A pollarded roadside tree uses the same bark, crown and individual leaf
 * sprays as a camphor in the grounds. Their quantized parts share an origin.
 * Lift the lowest branches, keeping the base and overall height fixed. */
function roadside(source:T.BufferGeometry,foot:T.Vector3,trunk:boolean){
 const g=unpack(source,true)
 const {position:p,normal:n,color:c}=g.attributes
 const uv=trunk?new T.BufferAttribute(new Float32Array(p.count*2),2):null
 for(let i=0;i<p.count;i++){
  const y=Math.max(-1,p.getY(i)-foot.y-1)
  let x=p.getX(i)-foot.x,z=p.getZ(i)-foot.z
  // The whitewashed ring in landscape.py was vertical and tapered more
  // steeply than the inclined trunk. Keep the upper rim outside the bark.
  if(trunk&&c.getX(i)>.48&&y>-.9){
   x=x*1.25+.036*(y+1)
   z=z*1.25-.034*(y+1)
  }
  const h=y+1+.21*(1-y*y)
  p.setXYZ(i,x,h,z)
  uv?.setXY(i,4.8*x+3.1*z,h*1.32)
  axis.fromBufferAttribute(n,i)
  axis.y/=1-.42*y
  axis.normalize()
  n.setXYZ(i,axis.x,axis.y,axis.z)
 }
 if(uv)g.setAttribute('uv',uv)
 g.computeBoundingBox()
 g.computeBoundingSphere()
 return g
}

/** Keep the original placements as the only collision bodies. Close and
 * middle levels share a draw for the trunk and crown. Only the close
 * instances at the start of the buffer also draw leaves and tree wells. */
export class StreetTrees{
 private types:Crown[]=[]
 private limit:number
 private capacity:number
 private leavesSq:number
 readonly radiusSq:number
 constructor(root:T.Group,layer:T.Object3D,compact:boolean,night:{value:number},grain?:T.Texture){
  this.limit=compact?30:60
  this.capacity=compact?56:112
  this.leavesSq=(compact?32:50)**2
  this.radiusSq=(compact?65:90)**2
  const plants=root.children.find(item=>item.name.startsWith('09'))
  if(!plants)return
  let bark:T.MeshStandardMaterial|undefined
  for(const name of ['香樟1','香樟4']){
   const template=plants.children.filter((o):o is T.InstancedMesh=>
    o instanceof T.InstancedMesh&&(o.name===name||o.name.startsWith(name+'_')))
   const trunk=template.find(o=>(o.material as T.Material).name==='植被')
   if(!trunk||template.length!==3||!trunk.userData.feet?.length)continue
   // The lowest vertex of the inclined trunk is off-centre. Locate the
   // axis using the white cylinder, shared by all three mesh parts.
   const {position,color}=trunk.geometry.attributes
   const base=new T.Box3()
   for(let i=0;i<position.count;i++)if(color.getX(i)>.48)base.expandByPoint(axis.fromBufferAttribute(position,i))
   if(base.isEmpty())continue
   const foot=base.getCenter(new T.Vector3())
   foot.y=base.min.y
   if(!bark){
    bark=(trunk.material as T.MeshStandardMaterial).clone()
    if(grain){
     bark.map=grain
     bark.color.setRGB(1.34,1.36,1.43)
    }
   }
   const parts:T.InstancedMesh[]=[]
   for(const m of template){
    const mesh=new T.InstancedMesh(roadside(m.geometry,foot,m===trunk),m===trunk?bark:m.material,this.capacity)
    mesh.name='街边近景_'+m.name
    mesh.userData.proxy=true
    mesh.userData.tree=true
    mesh.userData.nearOnly=(m.material as T.Material).name==='枝叶'
    mesh.castShadow=true;mesh.receiveShadow=true
    mesh.frustumCulled=false;mesh.visible=false;mesh.count=0
    if(parts.length)mesh.instanceMatrix=parts[0].instanceMatrix
    else mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
    layer.add(mesh)
    parts.push(mesh)
   }
   const bases=treeBases(this.limit,night)
   bases.userData.nearOnly=true
   bases.instanceMatrix=parts[0].instanceMatrix
   parts.push(bases);layer.add(bases)
   this.types.push({parts,count:0,mid:0,buffer:new Float32Array(this.capacity*16)})
  }
 }
 begin(){for(const row of this.types)row.count=row.mid=0}
 add(foot:T.Vector3,placement:T.Matrix4,distanceSquared:number){
  if(!this.types.length||!foot)return false
  // Stable per tree, including when rows are culled or a camera is mirrored.
  const seed=Math.abs(Math.round(foot.x*37+foot.z*193))
  const row=this.types[seed%this.types.length]
  const near=distanceSquared<this.leavesSq&&row.count<this.limit
  if(!near&&row.mid===this.capacity-this.limit)return false
  const r=axis.setFromMatrixColumn(placement,1).length()
  const spread=r*(.69+(seed%19)*.0041)
  matrix.makeRotationY(seed*.24173)
  matrix.scale(size.set(spread,Math.max(r,2.82),spread))
  matrix.setPosition(foot.x,foot.y-.044,foot.z)
  if(near)row.parts[0].setMatrixAt(row.count++,matrix)
  else matrix.toArray(row.buffer,16*row.mid++)
  return true
 }
 finish(){
  for(const {parts,count,mid,buffer:queued} of this.types){
   for(const m of parts){m.count=m.userData.nearOnly?count:count+mid;m.visible=m.count>0}
   if(!count&&!mid)continue
   const buffer=parts[0].instanceMatrix
   if(mid)buffer.array.set(queued.subarray(0,mid*16),count*16)
   buffer.clearUpdateRanges();buffer.addUpdateRange(0,(count+mid)*16);buffer.needsUpdate=true
  }
 }
}
