import * as T from 'three'
import {addressGLSL,tenantsGLSL,type Shop} from './shop-lights'

// Generic shop categories, not a directory of real businesses. One atlas
// for all the awnings avoids separate meshes and requests for each sign.
const shopsigns=['文具书店','豆浆油条','日用百货','广式糖水','鲜果铺','面包坊','洗衣店','茶餐厅',
 '鲜花绿植','五金店','粥粉面饭','理发店','单车维修','文印店','便利店','馄饨面']
export function signAtlas(){
 if(typeof document==='undefined')return
 const canvas=document.createElement('canvas')
 canvas.width=512;canvas.height=64*shopsigns.length
 const context=canvas.getContext('2d')
 if(!context)return
 context.fillStyle='white'
 context.textAlign='center';context.textBaseline='middle'
 for(const [i,title] of shopsigns.entries()){
  const y=i*64+32
  context.font=i%3===0?'bold 45px "KaiTi","STKaiti",serif':'bold 42px "Microsoft YaHei","PingFang SC",sans-serif'
  const gap=54+i%4*4
  for(let j=0;j<title.length;j++)context.fillText(title[j],256+gap*(j-(title.length-1)*.5),y+2)
  if(i%2===0)for(const side of [-1,1]){
   context.fillRect(256+side*(title.length*gap*.5+40)-22,y,44,2)
  }
 }
 const map=new T.CanvasTexture(canvas)
 map.flipY=false;map.anisotropy=4
 return map
}

/** Tag the original rectangular panes, never the painted pilasters or the
 * rooftop tanks. Vertices are shared only within a coplanar colour patch.
 * The local coordinates survive instancing, culling and perspective changes. */
export function markWindows(mesh:T.InstancedMesh){
 const g=mesh.geometry
 const shops:Shop[]=[]
 const sideSigns=new Set<number>()
 const detail=mesh.name.startsWith('街面细部')
 const {position:p,normal:n,color:c}=g.attributes,ix=g.index!
 const matrix=new T.Matrix4(),axis=new T.Vector3()
 mesh.getMatrixAt(0,matrix)
 const sx=axis.setFromMatrixColumn(matrix,0).length(),sy=axis.setFromMatrixColumn(matrix,1).length()
 const sz=axis.setFromMatrixColumn(matrix,2).length()
 const attr=new T.BufferAttribute(new Float32Array(p.count*4),4)
 for(let i=0;i<ix.count;i+=3){
  const a=ix.getX(i)
  const glass=c.getY(a)-c.getX(a)>=.015&&c.getZ(a)-c.getX(a)>=.018
  if(Math.abs(n.getY(a))>.07||!glass&&!detail)continue
  const ids=[a,ix.getX(i+1),ix.getX(i+2)]
  const front=Math.abs(n.getZ(a))>.85
  const x=ids.map(j=>front?p.getX(j)*n.getZ(a):-p.getZ(j)*n.getX(a))
  const y=ids.map(j=>p.getY(j)),lo=Math.min(...y),h=Math.max(...y)-lo
  const left=Math.min(...x),w=Math.max(...x)-left,width=w*(front?sx:sz)
  const sill=lo*sy+matrix.elements[13],height=h*sy
  if(width<1.1)continue
  const seed=Math.round(sill/3.16)*17+Math.round(left*31+n.getX(a)*11+n.getZ(a)*13)
  // Two shop bays on each side. Their awnings have a different width,
  // so use the wall normal and bay, rather than the left edge, as ID.
  const bay=Math.round(n.getX(a)*17+n.getZ(a)*3)+Math.sign(left+w/2)*4
  if(detail&&sill>2.1&&sill<3.5&&height>.22&&height<.58){
   // Only print on the outward faces of the awning. Keep coordinates in
   // panel heights until the vertex shader knows this instance's scale.
   if((front?p.getZ(a)*n.getZ(a):p.getX(a)*n.getX(a))>0){
    ids.forEach((j,k)=>{
     attr.setXYZW(j,(x[k]-left-w/2)/h,(y[k]-lo)/h,3,bay)
     if(!front)sideSigns.add(j)
    })
   }
   continue
  }
  if(!glass)continue
  // The broad backing panel behind the side doors and shutters is opaque.
  const store=sill<.65&&height>1.96&&height<3.55&&(front||detail)
  if(!store&&(sill<3.5||height<1.18||height>1.84))continue
  const bays=store?1:front?Math.max(3,Math.round((width+.97)/3.183)):2
  if(store&&!ids.some(j=>attr.getZ(j)===2)){
   const nx=Math.round(n.getX(a)),nz=Math.round(n.getZ(a))
   const mid=left+w*.5
   shops.push({x:front?mid*nz:p.getX(a),z:front?p.getZ(a):-mid*nx,nx,nz,half:w*.5,seed:bay})
  }
  ids.forEach((j,k)=>attr.setXYZW(j,(x[k]-left)*bays/w,(y[k]-lo)/h,store?2:1,store?bay:seed))
 }
 for(const j of sideSigns)if(!shops.some(s=>s.seed===attr.getW(j)))attr.setZ(j,4)
 g.setAttribute('pane',attr)
 return shops
}

const vertex=`
 varying vec4 shopUV;
 varying vec3 throughPane;
 varying vec2 plasterUV;
`

// View rays terminate at the five faces of a shallow virtual room. Window
// recesses and shelves have parallax, but do not add accessible floor space.
const windows=`
 vec3 tenant(float column){
  ${tenantsGLSL}
  return dice;
 }
 vec3 shopInterior(vec3 glass,float evening,float range){
  float store=step(1.5,shopUV.z);
  float column=floor(shopUV.x);
  vec2 uv=vec2(fract(shopUV.x),shopUV.y);
  vec3 dice=tenant(column);
  float occupied=step(.615-store*.35,dice.x);
  vec3 lamp=mix(vec3(1.,.577,.285),vec3(.614,.787,.936),step(.847,dice.y));
  float lit=occupied*evening;
  float detail=1.-smoothstep(43.,129.,range);
  vec3 farTint=glass+lamp*lit*mix(.58,.32,store);
  if(detail<.001)return farTint;
  vec2 ray=throughPane.xy/max(.015,abs(throughPane.z))*mix(vec2(.56,1.12),vec2(.58,.92),store);
  vec2 edge=mix(uv,1.-uv,step(vec2(0.),ray))/max(vec2(.0001),abs(ray));
  float d=min(1.,min(edge.x,edge.y));
  vec2 p=uv+ray*d;
  float ceiling=step(.998,p.y);
  float wall=step(.999,d);
  float floorPlane=1.-step(.003,p.y);
  float finish=.30+.24*p.y+.22*wall-.08*floorPlane;
  float rim=smoothstep(.0,.084,min(min(uv.x,1.-uv.x),min(uv.y,1.-uv.y)));
  vec3 inside=vec3(.99,.985,.915)*finish;
  if(store>.5){
   float t=wall>.5?p.x:d;
   float shelf=step(.14,p.y)*(1.-step(.72,p.y))*step(.06,t)*(1.-step(.95,t));
   float groove=smoothstep(.78,.92,fract(p.y*6.65));
   vec2 slot=floor(vec2(t*13.,p.y*6.65));
   float box=fract(dot(slot,vec2(.431,.673))+dice.z);
   vec3 stock=mix(vec3(.26,.398,.428),vec3(.77,.517,.279),box);
   inside=mix(inside,mix(stock,vec3(.086),groove),shelf*.755);
   inside*=1.-.36*step(.428,p.x)*step(p.x,.487)*wall;
   float strip=ceiling*step(.18,p.x)*step(p.x,.82)*(1.-smoothstep(.023,.045,abs(d-.51)));
   inside+=.94*strip;
  }else{
   float curtain=step(uv.x,dice.y*.398)+step(1.-dice.z*.317,uv.x);
   inside=mix(inside,vec3(.47,.45,.383)*(.84+.16*cos(uv.x*112.)),curtain);
   inside*=1.-.46*step(.875,uv.y);
  }
  // A cool sky reflection at grazing angles keeps empty shops legible.
  vec3 viewDir=normalize(throughPane);
  float grazing=pow(1.-abs(viewDir.z),3.);
  vec3 reflected=glass*(.91+.41*viewDir.y)+vec3(.036,.061,.08)*(1.-evening);
  vec3 room=inside*(vec3(.134,.135,.127)*(1.-.88*evening)+lamp*lit);
  vec3 result=mix(room,reflected,.295+.59*grazing)*(.52+.48*rim);
  return mix(farTint,result,detail);
 }
`

export function shadeWindows(shader:T.WebGLProgramParametersWithUniforms,wallMap:T.Texture|undefined,signs?:T.Texture){
 shader.uniforms.plasterMap={value:wallMap}
 shader.uniforms.signs={value:signs}
 shader.vertexShader=vertex+'attribute vec4 pane;\n'+shader.vertexShader.replace('#include <project_vertex>',`
  #include <project_vertex>
  vec3 side=normalize(mat3(instanceMatrix)*vec3(normal.z,0.,-normal.x)+vec3(1.e-7,0.,0.));
  vec3 uvOrigin=instanceMatrix[3].xyz;
  vec3 viewT=mat3(viewMatrix)*side;
  vec3 viewU=mat3(viewMatrix)*vec3(0.,1.,0.);
  throughPane=vec3(dot(mvPosition.xyz,viewT),dot(mvPosition.xyz,viewU),dot(mvPosition.xyz,cross(viewT,viewU)));
  shopUV=pane;
  if(pane.z>2.5){
   float widthScale=length(mat3(instanceMatrix)*vec3(normal.z,0.,-normal.x));
   shopUV.x=.5+pane.x*widthScale/(8.*length(instanceMatrix[1].xyz));
  }
  shopUV.w+=${addressGLSL};
  vec3 worldAt=(instanceMatrix*vec4(transformed,1.)).xyz;
  plasterUV=vec2(dot(side,worldAt-uvOrigin),worldAt.y)/3.1;
 `)
 shader.fragmentShader=vertex+windows+'uniform sampler2D plasterMap,signs;\n'+shader.fragmentShader
 if(wallMap)shader.fragmentShader=shader.fragmentShader.replace('#include <color_fragment>',`
  #include <color_fragment>
  float paint=1.-smoothstep(25.,89.,length(vViewPosition));
  vec2 paintX=dFdx(plasterUV),paintY=dFdy(plasterUV);
  if(shopUV.z<.5&&paint>.001){
   vec3 relief=textureGrad(plasterMap,plasterUV,paintX,paintY).rgb;
   diffuseColor.rgb*=mix(vec3(1.),(.56+relief*.591)*(.73+.27*smoothstep(.0,.62,streetPoint.y)),paint);
  }
 `)
}
export const glassLighting=`
 if(shopUV.z>2.5){
  float row=mod(floor(shopUV.w+.5),${shopsigns.length}.);
  vec2 uv=vec2(shopUV.x,(row+1.-shopUV.y)/${shopsigns.length}.);
  if(range<65.){
   float lettering=texture2D(signs,uv).a*(1.-smoothstep(27.,65.,range));
   float lit=(1.-step(3.5,shopUV.z))*step(.265,tenant(0.).x);
   vec3 white=mix(vec3(.94,.886,.729),mix(vec3(.062,.061,.077),vec3(.65,.487,.275),lit),districtDark);
   outgoingLight+=diffuseColor.rgb*.46*lit*districtDark;
   outgoingLight=mix(outgoingLight,white,lettering);
  }
 }else if(shopUV.z>.5)outgoingLight=shopInterior(outgoingLight,districtDark,range);
`
