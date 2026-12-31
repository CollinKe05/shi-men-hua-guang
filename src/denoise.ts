import * as T from 'three'
import {FullScreenQuad} from 'three/addons/postprocessing/Pass.js'

// Cross-bilateral à trous filter on radiance divided by the reference image.
// At low samples, smooth the illumination term and restore high-resolution
// colour/geometry from a single stable raster frame. Always read from a
// different render target than the one being written.
const vertexShader=/* glsl */`
void main(){
 gl_Position=vec4(position.xy,0.,1.);
}`
const filter=/* glsl */`
uniform sampler2D radiance;
uniform sampler2D reference;
uniform vec2 pixel;
uniform float gap;
uniform float sharpness;
vec3 guide(vec2 uv){
 return sqrt(clamp(texture2D(reference,uv).rgb,0.,2.5));
}
void main(){
 vec2 uv=gl_FragCoord.xy * pixel;
 vec3 origin=guide(uv);
 vec3 sum=vec3(0.);
 float accum=0.;
 for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){
  vec2 at=uv+vec2(float(x),float(y))*gap*pixel;
  vec3 g=guide(at);
  vec3 diff=origin-g;
  float weight=exp(-dot(diff,diff)*sharpness)*((x==0)?2.:1.)*((y==0)?2.:1.);
  vec3 value=texture2D(radiance,at).rgb;
  if(gap<1.5){
   // Demodulate and tame rare very high-energy specular samples.
   value=max(value,vec3(0.)) / (.12 + g*g);
   value*=min(1.,6./max(.001,max(value.x,max(value.y,value.z))));
  }
  sum+=value*weight;
  accum+=weight;
 }
 gl_FragColor=vec4(sum/accum,1.);
}`
const composite=/* glsl */`
uniform sampler2D lightField;
uniform sampler2D reference;
uniform vec2 pixel;
uniform float weight;
void main(){
 vec2 uv=gl_FragCoord.xy*pixel;
 vec3 g=texture2D(reference,uv).rgb;
 vec3 lit=texture2D(lightField,uv).rgb*(.12+min(vec3(2.5),g));
 vec3 c=mix(g,lit,weight);
 gl_FragColor=vec4(c,1.);
 #include <colorspace_fragment>
}`
function fullscreen(shader:string,uniforms:Record<string,T.IUniform>){
 const material=new T.ShaderMaterial({uniforms,vertexShader,fragmentShader:shader,
    depthTest:false,depthWrite:false,toneMapped:false,blending:T.NoBlending})
 return {material,quad:new FullScreenQuad(material)}
}
function frame(depthBuffer=false){
 return new T.WebGLRenderTarget(1,1,{type:T.HalfFloatType,depthBuffer,stencilBuffer:false})
}
export class Denoise{
 private reference=frame(true)
 private a=frame()
 private b=frame()
 private pixel=new T.Vector2()
 private sampleStep=new T.Vector2()
 private pass=fullscreen(filter,{radiance:{value:null},reference:{value:this.reference.texture},
     pixel:{value:this.sampleStep},gap:{value:0},sharpness:{value:12}})
 private present=fullscreen(composite,{lightField:{value:null},reference:{value:this.reference.texture},
     pixel:{value:this.pixel},weight:{value:0}})
 constructor(private renderer:T.WebGLRenderer){}
 prepare(scene:T.Scene,camera:T.Camera){
  const renderer=this.renderer,clear=renderer.getClearColor(new T.Color()),alpha=renderer.getClearAlpha()
  const size=renderer.getDrawingBufferSize(new T.Vector2())
  const scale=Math.min(1,Math.sqrt(3600000/(size.x*size.y)))
  this.reference.setSize(Math.floor(size.x*scale),Math.floor(size.y*scale))
  this.pixel.set(1/size.x,1/size.y)
  const before=renderer.getRenderTarget()
  try{
   renderer.setRenderTarget(this.reference)
   renderer.setClearColor(0xeaf0eb,1)
   renderer.render(scene,camera)
  }finally{
   renderer.setRenderTarget(before);renderer.setClearColor(clear,alpha)
  }
 }
 display(target:T.WebGLRenderTarget,count:number){
  const renderer=this.renderer,{width,height}=target
  this.a.setSize(width,height);this.b.setSize(width,height)
  this.sampleStep.set(1/width,1/height)
  const prior=renderer.getRenderTarget()
  const filter=this.pass.material.uniforms,final=this.present.material.uniforms
  let input=target
  try{
   for(let i=0;i<(count<18?5:4);i++){
    const out=i%2===0?this.a:this.b
    filter.radiance.value=input.texture
    filter.gap.value=1<<i
    filter.sharpness.value=6.5+Math.min(26,Math.sqrt(count)*2.1)+i*2
    renderer.setRenderTarget(out);this.pass.quad.render(renderer)
    input=out
   }
   final.lightField.value=input.texture
   final.weight.value=Math.min(.898,1-1.08/Math.sqrt(count+1))
   renderer.setRenderTarget(null)
   this.present.quad.render(renderer)
  }finally{renderer.setRenderTarget(prior)}
 }
 dispose(){
  for(const t of [this.reference,this.a,this.b])t.dispose()
  for(const pass of [this.pass,this.present]){pass.material.dispose();pass.quad.dispose()}
 }
}
