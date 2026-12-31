import * as T from 'three'
import type {SunState} from './sun'

/** Ray direction rather than camera position drives the sky, including in
 * the mirrored lake camera and with a nonzero perspective view offset. */
export class SkyView{
 private data={
  clouds:{value:null as T.Texture|null},withClouds:{value:false},sun:{value:new T.Vector3()},
  zenith:{value:new T.Color()},horizon:{value:new T.Color()},mist:{value:new T.Color()},
  warmth:{value:0},night:{value:0},disc:{value:0},cover:{value:0},wind:{value:0}
 }
 private key=''
 private baked?:{key:string;target:T.WebGLRenderTarget;quad:T.Mesh<T.PlaneGeometry,T.ShaderMaterial>}
 readonly dome:T.Mesh<T.SphereGeometry,T.ShaderMaterial>
 constructor(texture:T.Texture|null){
  this.data.clouds.value=texture
  this.data.withClouds.value=!!texture
  if(texture){texture.wrapS=T.RepeatWrapping;texture.needsUpdate=true}
  const material=new T.ShaderMaterial({
   side:T.BackSide,depthWrite:false,depthTest:true,toneMapped:false,
   uniforms:this.data,
   vertexShader:`
    varying vec3 ray;
    void main(){
     ray=position;
     vec4 clip=projectionMatrix*vec4(mat3(viewMatrix)*position,1.);
     gl_Position=clip.xyww;
    }
   `,
   fragmentShader:`
    varying vec3 ray;
    uniform vec3 sun,zenith,horizon,mist;
    uniform float warmth,night,disc,cover,wind;
    uniform sampler2D clouds;
    uniform bool withClouds;
    const float pi=3.14159265359;
    float noise3(vec3 p) {
     p=fract(p*vec3(.1031,.11369,.13787));p+=dot(p,p.yzx+19.19);
     return fract((p.x+p.y)*p.z);
    }
    // Separate neutral cloud edges from the blue sky of the panorama.
    // Desaturating it wholesale would bake the original sun into dusk.
    vec2 layer(float u,float a){
     vec2 uv=vec2(u,.5+a/pi);
     // A wrapped azimuth jumps by one at due west. Remove that jump
     // from the derivatives so it cannot pick the coarsest mip level.
     vec2 dx=dFdx(uv),dy=dFdy(uv);
     dx.x-=round(dx.x);dy.x-=round(dy.x);
     vec3 p=textureGrad(clouds,uv,dx,dy).rgb;
     float chroma=(1.-p.r/max(.001,p.b))*mix(1.95,1.,smoothstep(.096,.376,a));
     float bias=(min(cover,.675)-.63)*.41;
     float mask=1.-smoothstep(.075+bias,.339+bias,chroma);
     return vec2(mask,smoothstep(.448,.982,p.r));
    }
    void main(){
     #ifdef CLOUD_PANORAMA
      vec2 angleUV=(ray.xy-.5)*vec2(2.*pi,pi);
      vec3 dir=vec3(cos(angleUV.x)*cos(angleUV.y),sin(angleUV.y),sin(angleUV.x)*cos(angleUV.y));
     #else
      vec3 dir=normalize(ray);
     #endif
     float up=max(dir.y,0.);
     float elev=asin(clamp(up,0.,1.));
     float facing=clamp(dot(dir,sun),0.,1.);
     float theta=length(dir-sun);
     float halo=exp(-3.6*theta);
     float skyward=smoothstep(.052,.41,up);
     float highCover=smoothstep(.65,1.,cover);
     float density=0.,relief=.5;
     if(withClouds && cover>0. && dir.y>0.){
      // A far, compressed bank below a layer of taller cumulus. Both move
      // with the clock, never with the viewer or the solar azimuth.
      float u=length(dir.xz)>.000001?atan(dir.z,dir.x)/(2.*pi):0.;
      float angle=atan(1.77*up,max(.0001,length(dir.xz)));
      vec2 high=layer(u+.068+wind, .095+.9395*angle);
      vec2 low=layer(.412-u+wind*2.,.158+elev*.93);
      low.x*=.815*(1.-smoothstep(.139,.395,up));
      float cloud=high.x+low.x*(1.-high.x);
      relief=mix(high.y,low.y,low.x);
      // Sunlit tops and cool undersides remain visible when the low
      // bank sits right in front of the bright part of the sky.
      relief=clamp((relief-.43)*1.28+.46,0.,1.);
      // Fill the gaps with smaller banks before closing the cloud deck.
      // Widening the mask alone would pick up blue outlines from the photo.
      if(cover>.65){
       vec2 bank=layer(.194+u+wind,.082+.944*angle);
       vec2 sheet=layer(.733-u+wind,.118+.896*angle);
       float cap=smoothstep(.82,1.,up);
       float rise=smoothstep(.65,.925,cover)*(1.-cap);
       float added=(1.-cloud)*rise*(bank.x+(1.-bank.x)*sheet.x*.93);
       float shade=.18+.68*mix(sheet.y,bank.y,bank.x);
       relief=mix(relief,shade,added/max(.001,cloud+added));
       cloud+=added;
       float fill=smoothstep(.775,1.,cover);
       float grey=mix(.24+.32*sheet.y+.22*bank.y,.49,cap);
       // Blend radiance in proportion to the covered area to keep the
       // edges of a thin foreground cloud from outlining the deck.
       float total=mix(cloud,1.,fill);
       relief=mix(relief,mix(grey,relief,.45*cloud),fill/max(.001,total));
       cloud=total;
      }
      density=cloud*smoothstep(0.,.44,cover)*smoothstep(.002,.073,up);
     }
     vec3 base=mix(horizon,zenith,pow(up,.396));
     vec3 blue=mix(vec3(.028,.044,.12),vec3(.005,.011,.032),sqrt(up));
     vec3 rim=mix(vec3(.61,.227,.2),vec3(1.178,.481,.153),facing*facing);
     vec3 sunset=mix(rim,vec3(.125,.147,.31),smoothstep(.015,.539,up));
     sunset+=vec3(.427,.196,.101)*pow(facing,10.);
     vec3 sky=mix(base,sunset,warmth);
     float silver=relief*(.8+.2*facing);
     vec3 dayCloud=mix(vec3(.475,.546,.682),vec3(1.09,1.075,1.046),silver);
     vec3 underside=mix(vec3(.482,.197,.211),vec3(.164,.12,.204),smoothstep(.015,.51,up));
     vec3 edge=mix(vec3(1.68,.657,.247),vec3(1.057,.417,.346),skyward);
     vec3 litCloud=mix(underside,edge,silver)+vec3(.253,.122,.063)*pow(facing,6.)*(1.-density);
     vec3 cloudCol=mix(dayCloud,litCloud,warmth)*(1.-.3*highCover);
     vec3 stratus=mix(vec3(.237,.293,.39),vec3(.761,.809,.87),silver);
     stratus*=mix(vec3(1.),vec3(.96,.613,.626),warmth);
     cloudCol=mix(cloudCol,stratus,highCover*.72);
     sky=mix(sky,cloudCol,density*.964);
     float stars=noise3(floor(dir*365.));
     float speck=max(0.,1.-length(fract(dir*365.)-.5)*2.);
     blue+=vec3(.68,.84,1.)*(.39*step(.9968,stars)*speck*skyward*(1.-density)+(.009+.051*relief)*density);
     sky=mix(sky,blue,night);
     vec3 sunColor=mix(vec3(1.,.918,.73),vec3(1.,.462,.116),warmth);
     float light=1.-density*(.736+.191*highCover);
     sky+=disc*sunColor*(.201*halo+light*(1.365*exp(-22.*theta)+2.226*(1.-smoothstep(.0064,.0088,theta))));
     sky=mix(sky,mist,highCover*.94*(1.-smoothstep(0.,.136,up)));
     sky=mix(mist*(1.-.31*smoothstep(.0,.45,-dir.y)),sky,smoothstep(-.087,.057,dir.y));
     gl_FragColor=vec4(sky,1.);
     #include <colorspace_fragment>
    }
   `
  })
  this.dome=new T.Mesh(new T.SphereGeometry(1,32,18),material)
  this.dome.name='黄岐天空'
  this.dome.frustumCulled=false;this.dome.renderOrder=1000
 }
 set(s:SunState){
  this.key=s.key
  const {sun,zenith,horizon,mist,warmth,night,disc}=this.data
  sun.value.copy(s.sun);zenith.value.copy(s.sky);horizon.value.copy(s.horizon);mist.value.copy(s.haze)
  warmth.value=s.warm;night.value=s.dark;disc.value=s.disc
  this.data.cover.value=s.cover;this.data.wind.value=s.minute/1440
 }
 /** The path tracer consumes an equirectangular background. Bake the
  * same cloud shader only when tracing starts or the weather changes. */
 panorama(renderer:T.WebGLRenderer,compact:boolean){
  if(!this.baked){
   const width=compact?1024:2048
   const target=new T.WebGLRenderTarget(width,width/2,{
    depthBuffer:false,type:T.HalfFloatType,wrapS:T.RepeatWrapping
   })
   target.texture.name='漫游天空 · 光追'
   target.texture.mapping=T.EquirectangularReflectionMapping
   const material=new T.ShaderMaterial({
    defines:{CLOUD_PANORAMA:1},uniforms:this.data,toneMapped:false,
    vertexShader:'varying vec3 ray;void main(){ray=vec3(uv,1.);gl_Position=vec4(position,1.);}',
    fragmentShader:this.dome.material.fragmentShader
   })
   const quad=new T.Mesh(new T.PlaneGeometry(2,2),material)
   quad.frustumCulled=false
   this.baked={key:'',target,quad}
  }
  const {target,quad}=this.baked
  if(this.baked.key!==this.key){
   const previous=renderer.getRenderTarget()
   try{
    renderer.setRenderTarget(target)
    renderer.render(quad,new T.Camera())
    this.baked.key=this.key
   }finally{renderer.setRenderTarget(previous)}
  }
  return target.texture
 }
 releasePanorama(){
  if(!this.baked)return
  const {target,quad}=this.baked
  target.dispose();quad.material.dispose();quad.geometry.dispose()
  this.baked=undefined
 }
}

/** One pair of draw calls places a glow at every existing lamp head and
 * pools of warm light under it. No shadow map per lamp, no collision meshes. */
export class EveningLights{
 readonly layer=new T.Group()
 private brightness={value:0}
 constructor(root:T.Group){
  const positions:T.Vector3[]=[],sizes:number[]=[],road:number[]=[]
  const paneMaterials=new Set<T.MeshStandardMaterial>()
  root.traverse(o=>{
   if(!(o instanceof T.Mesh))return
   const mat=o.material as T.MeshStandardMaterial
   if(mat.name==='外窗'||mat.name==='廊窗')paneMaterials.add(mat)
   if(!(o instanceof T.InstancedMesh)||!/(路灯|园灯)/.test(o.name))return
   const transform=new T.Matrix4(),m=new T.Vector3(),p=new T.Vector3()
   const high=o.name.includes('路灯')
   for(let i=0;i<o.count;i++){
    o.getMatrixAt(i,transform)
    transform.premultiply(o.matrixWorld)
    const foot=o.userData.feet[i] as T.Vector3
    p.copy(foot)
    if(high)p.addScaledVector(m.setFromMatrixColumn(transform,2).normalize(),1.805)
    p.y+=high?7.91:4.02
    positions.push(p.clone());sizes.push(high?1.68:1.29);road.push(high?1:0)
   }
  })
  for(const mat of paneMaterials){
   const intensity=this.brightness
   mat.onBeforeCompile=shader=>{
    shader.uniforms.campusEvening=intensity
    shader.vertexShader='varying vec3 windowAt;\n'+shader.vertexShader.replace('#include <project_vertex>',`
     #include <project_vertex>
     windowAt=(modelMatrix*vec4(transformed,1.)).xyz;
    `)
    shader.fragmentShader='varying vec3 windowAt; uniform float campusEvening;\n'+shader.fragmentShader.replace('#include <opaque_fragment>',`
     vec3 room=floor((windowAt+vec3(2.1,.135,1.61))/vec3(7.5,3.84,7.5));
     room=fract(room*.1018);room+=dot(room,room.yzx+21.07);
     float lit=fract((room.x+room.y)*room.z);
     vec3 warmLight=mix(vec3(1.,.659,.317),vec3(.799,.884,.944),step(.839,lit));
     outgoingLight+=warmLight*campusEvening*step(.321,lit)*mix(.739,1.36,lit);
     #include <opaque_fragment>
    `)
   }
  }
  if(!positions.length)return
  for(const pool of [true,false]){
   const geo=new T.PlaneGeometry(1,1)
   const mat=new T.ShaderMaterial({
    uniforms:{lampPower:this.brightness},blending:T.AdditiveBlending,depthWrite:false,
    transparent:true,toneMapped:false,
    vertexShader:`
     varying vec2 v;
     void main(){
      v=uv-.5;
      vec4 p=modelViewMatrix*instanceMatrix*vec4(0.,0.,0.,1.);
      ${pool?'p=modelViewMatrix*instanceMatrix*vec4(position,1.);':'p.xy+=position.xy*length(instanceMatrix[0].xyz);'}
      gl_Position=projectionMatrix*p;
     }
    `,
    fragmentShader:`
     uniform float lampPower;
     varying vec2 v;
     void main(){
      float r=length(v);
      float light=${pool?'pow(max(0.,1.-r*2.),1.65)*.524':'exp(-r*10.)*.819+exp(-r*43.)*1.628'};
      gl_FragColor=vec4(1.,.707,.323,light*lampPower);
      #include <colorspace_fragment>
     }
    `
   })
   const sprites=new T.InstancedMesh(geo,mat,positions.length)
   const m=new T.Matrix4()
   for(let i=0;i<positions.length;i++){
    const p=positions[i],s=pool?(road[i]?13.2:8.1):sizes[i]
    m.makeRotationX(pool?-Math.PI/2:0);m.scale(new T.Vector3(s,s,1))
    m.setPosition(p.x,pool?(road[i]?.095:.163):p.y,p.z);sprites.setMatrixAt(i,m)
   }
   sprites.name=pool?'灯下':'灯晕';sprites.frustumCulled=false;sprites.renderOrder=2
   this.layer.add(sprites)
  }
 }
 set(dark:number,visible:boolean){
  this.brightness.value=dark;this.layer.visible=visible&&dark>.002
 }
}
