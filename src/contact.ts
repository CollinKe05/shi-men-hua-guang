import * as T from 'three'
import type {Point} from './plans'

export interface Footprint extends Point {
 width:number;depth:number;angle:number;grounded?:boolean
 elevation?:number;opacity?:number;reach?:number
}

/** One indexed draw for soft ground contact under desks, bed frames and chairs.
 * Do not feed these raster-only shadows back into Cycles or the light tracer. */
export function contacts(objects:Footprint[],outdoors=false){
 const positions:number[]=[],edges:number[]=[],index:number[]=[]
 for(const p of objects){
  const a=Math.cos(p.angle),b=Math.sin(p.angle),w=p.width*.5,d=p.depth*.5
  if(Math.max(w,d)>5.5&&Math.min(w,d)>.75)continue
  const outer=p.grounded?.09:.24,strength=p.opacity??(p.grounded?.28:.183)
  const first=positions.length/3
  for(const sx of [-1,1])for(const sz of [-1,1]){
   const u=(w+outer)*sx,v=(d+outer)*sz
   positions.push(p.x+a*u-b*v,p.elevation??.018,p.z+b*u+a*v)
   edges.push(u/outer,v/outer,w/outer,d/outer,strength)
   if(outdoors)edges.push(p.reach??75)
  }
  index.push(first,first+1,first+2,first+1,first+3,first+2)
 }
 const geom=new T.BufferGeometry()
 geom.setAttribute('position',new T.Float32BufferAttribute(positions,3))
 const attr=new T.InterleavedBuffer(new Float32Array(edges),outdoors?6:5)
 geom.setAttribute('edge',new T.InterleavedBufferAttribute(attr,4,0))
 geom.setAttribute('opacity',new T.InterleavedBufferAttribute(attr,1,4))
 if(outdoors)geom.setAttribute('reach',new T.InterleavedBufferAttribute(attr,1,5))
 geom.setIndex(index)
 const mat=new T.ShaderMaterial({
   depthWrite:false,transparent:true,toneMapped:false,
   polygonOffset:true,polygonOffsetUnits:-1,polygonOffsetFactor:-1,
   vertexShader:`
    varying vec4 shape;
    varying float density;
    attribute vec4 edge;
    attribute float opacity;
    ${outdoors?'attribute float reach;':''}
    void main(){
     shape=edge;density=opacity;
     vec4 at=modelViewMatrix*vec4(position,1.);
     ${outdoors?'density*=1.-smoothstep(.69*reach,reach,length(at.xyz));':''}
     gl_Position=projectionMatrix*at;
    }`,
   fragmentShader:`
    varying vec4 shape;
    varying float density;
    void main(){
     vec2 offset=abs(shape.xy)-shape.zw;
     float dist=length(max(offset,0.))+min(max(offset.x,offset.y),0.);
     float fade=1.-smoothstep(-.84,.988,dist);
     gl_FragColor=vec4(.019,.011,.006,fade*density);
     #include <colorspace_fragment>
    }`
 })
 const mesh=new T.Mesh(geom,mat)
 mesh.name='地面接触阴影';mesh.userData.rasterOnly=true;mesh.renderOrder=2
 return mesh
}
