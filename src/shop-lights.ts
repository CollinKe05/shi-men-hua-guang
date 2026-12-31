import * as T from 'three'

export type Shop={x:number;z:number;nx:number;nz:number;half:number;seed:number}
type Row={shops:Shop[];items:T.Matrix4[]}
const size=256,span=128,step=span/size
const wrap=(n:number,base:number)=>((n%base)+base)%base

// Use small integer arithmetic on both sides. GPU fract(sin()) and JS
// Math.sin() would disagree about which shops are open on some devices.
export const addressGLSL='dot(floor(uvOrigin.xz),vec2(7.,13.))'
export const tenantsGLSL=`
 float address=floor(shopUV.w+.5)+column*31.;
 float a=mod(address,251.);
 float k=a*a+address;
 vec3 dice=mod(k*vec3(17.,43.,31.)+vec3(13.,7.,17.),vec3(97.,83.,61.))/vec3(97.,83.,61.);
`
function lightChannel(seed:number,x:number,z:number){
 const address=seed+Math.floor(x)*7+Math.floor(z)*13
 const k=wrap(address,251)**2+address
 if(wrap(k*17+13,97)<26)return -1
 return wrap(k*43+7,83)<71?0:1
}

/** Two-channel window spill for the walkable ground. Texels stay on a
 * fixed world grid across moves. The 20 m margin permits up to 14 m of
 * movement without rebuilding, regardless of camera rotation or time. */
export class ShopLights{
 private rows:Row[]=[]
 private pixels=new Uint8Array(size*size*2)
 readonly center=new T.Vector2()
 readonly map=new T.DataTexture(this.pixels,size,size,T.RGFormat)
 private ready=false
 constructor(){
  this.map.minFilter=this.map.magFilter=T.LinearFilter
  this.map.needsUpdate=true
 }
 add(shops:Shop[],items:T.Matrix4[]){
  if(shops.length)this.rows.push({shops,items})
 }
 update(eye:T.Vector3,dark:number){
  if(dark<.005||eye.y>48)return
  if(this.ready&&Math.max(Math.abs(eye.x-this.center.x),Math.abs(eye.z-this.center.y))<14)return
  this.center.set(Math.round(eye.x/step)*step,Math.round(eye.z/step)*step)
  this.pixels.fill(0)
  for(const {items,shops} of this.rows)for(const item of items){
   const m=item.elements,x=m[12]-this.center.x,z=m[14]-this.center.y
   if(Math.abs(x)>96||Math.abs(z)>96)continue
   for(const s of shops){
    const ch=lightChannel(s.seed,m[12],m[14])
    if(ch<0)continue
    const px=x+m[0]*s.x+m[8]*s.z,pz=z+m[2]*s.x+m[10]*s.z
    const nx=m[0]*s.nx+m[8]*s.nz,nz=m[2]*s.nx+m[10]*s.nz
    const length=Math.hypot(nx,nz)
    const half=s.half*Math.hypot(m[0]*s.nz-m[8]*s.nx,m[2]*s.nz-m[10]*s.nx)
    this.spill(px,pz,nx/length,nz/length,half,ch)
   }
  }
  this.ready=true
  this.map.needsUpdate=true
 }
 private spill(x:number,z:number,nx:number,nz:number,half:number,channel:number){
  const u=(x+span/2)/step-.5,v=(z+span/2)/step-.5
  const radius=(half+5.5)/step
  const endX=Math.min(size,u+radius),endZ=Math.min(size,v+radius)
  for(let j=Math.max(0,Math.ceil(v-radius));j<endZ;j++){
   for(let i=Math.max(0,Math.ceil(u-radius));i<endX;i++){
    const dx=(i-u)*step,dz=(j-v)*step,depth=nx*dx+nz*dz
    if(depth<-.3||depth>5.3)continue
    const edge=Math.max(0,Math.abs(nx*dz-nz*dx)-half*.79)
    const r=depth*depth*.036+edge*edge*.146
    if(r>=1)continue
    const index=(j*size+i)*2+channel
    this.pixels[index]=Math.min(255,this.pixels[index]+Math.round(198*(1-r)**2/(1+r*3)))
   }
  }
 }
 bind(shader:T.WebGLProgramParametersWithUniforms){
  shader.uniforms.shopLight={value:this.map}
  shader.uniforms.shopCenter={value:this.center}
  shader.fragmentShader='uniform sampler2D shopLight; uniform vec2 shopCenter;\n'+shader.fragmentShader
 }
}

export const shopSpillGLSL=`
 if(districtDark>=.005 && range<46. && streetPoint.y<.16){
  vec2 lightUv=(streetPoint.xz-shopCenter)/${span.toFixed(1)}+.5;
  vec2 spill=texture2D(shopLight,lightUv).rg;
  vec3 lamps=spill.x*vec3(1.,.559,.219)+spill.y*vec3(.544,.774,.956);
  outgoingLight+=diffuseColor.rgb*lamps*.69*districtDark*(1.-smoothstep(32.,46.,range));
 }
`
