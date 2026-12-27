import * as T from 'three';
import {OrbitControls} from 'three/examples/jsm/controls/OrbitControls.js';
import {GLTFLoader} from 'three/examples/jsm/loaders/GLTFLoader.js';
const $=s=>document.getElementById(s), V=T.Vector3, rad=Math.PI/180, clamp=T.MathUtils.clamp;
const stage=$('stage'),mobile=()=>innerWidth<=820,media=matchMedia('(prefers-reduced-motion: reduce)');
const categories=['全部','地标','教学','生活','运动','景观'];
const palette={地标:'#ba603b',教学:'#227162',生活:'#93724a',景观:'#789646',运动:'#407eaa'};
const poi=JSON.parse($('points').textContent);
const traces=JSON.parse($('osmData').textContent).map(f=>{
 const path=document.createElementNS('http://www.w3.org/2000/svg','path');
 path.setAttribute('class',f.kind);$('traces').append(path);return {...f,path};
});
let trace=false;
function drawTraces(){
 const show=flat&&trace;
 for(const id of ['traces','traceKey'])$(''+id).toggleAttribute('hidden',!show);
 if(!show)return;
 const pt=new V();
 for(const item of traces){
  item.path.setAttribute('d',item.rings.map(ring=>'M'+ring.map(([x,z])=>{
   pt.set(x,0,z).project(camera);
   return ((1+pt.x)*W/2).toFixed(2)+','+((1-pt.y)*H/2).toFixed(2);
  }).join('L')+'Z').join(''));
 }
}
const route=['石门校门','七彩广场','四友图书馆','科学楼','文叙楼','玉泉','状元桥','芝庭堂','启沅楼','400 米田径场','高一宿舍区','飞鸿楼'];
const byName=n=>poi.find(o=>o.name===n);
const sorted=[...route.map(byName),...poi.filter(p=>!route.includes(p.name))];
const colorOf=p=>palette[p.category];
const scene=new T.Scene(),persp=new T.PerspectiveCamera(37,1,.09,3800);
const ortho=new T.OrthographicCamera(-300,300,300,-300,1,2500);
let W=1,H=1,aspect=1,camera=persp,renderer,controls,raw,vegetation,ready=false,low=false;
let flagLabels=true,plant=true,golden=false,flat=false,walk=false,filter='全部',chosen=null,change=true;
let jump=null,scheduled=0,tour=-1,timer=0,lastTime=0,tipId,manual=false;
const eyeOffset=(bearing,elevation,r=1)=>new V(Math.sin(bearing*rad)*Math.cos(elevation*rad),Math.sin(elevation*rad),-Math.cos(bearing*rad)*Math.cos(elevation*rad)).multiplyScalar(r);
const light=new T.DirectionalLight(0xffedcf,2.46),glow=new T.HemisphereLight(0xf8fcff,0xe4dcc9,1.99);
const scaleBar=$('scale'),flags=new Map(),rows=new Map(),keys=new Set();
let az=0,pit=0,lastDrag,walkTime=0;
const ray=new T.Raycaster(),hitObjects=[];
const glyph=n=>'<svg><use href="#i-'+n+'"/></svg>';
if(mobile())document.body.classList.add('folded');
function fold(x){document.body.classList.toggle('folded',x);resize()}
function tip(t,ms=2500){clearTimeout(tipId);$('hint').textContent=t;$('hint').hidden=false;tipId=setTimeout(()=>$('hint').hidden=true,ms)}
function toggle(button,val){$(button).classList.toggle('on',val);$(button).setAttribute('aria-pressed',String(val))}
function meter(){return Math.min(1.8,Math.max(1,(W*H>1800000||low)?1:devicePixelRatio))}
function resize(){
 W=stage.clientWidth;H=stage.clientHeight;aspect=W/Math.max(1,H);
 if(!renderer)return;
 persp.aspect=aspect;persp.updateProjectionMatrix();
 ortho.left=-W/2;ortho.right=W/2;ortho.top=H/2;ortho.bottom=-H/2;ortho.updateProjectionMatrix();
 renderer.setPixelRatio(meter());renderer.setSize(W,H,false);
 if(ready&&!chosen&&!jump&&!manual&&!walk){flat?flatHome():overview(true)}
 request();
}

function makeControls(){
 if(controls)controls.dispose();
 controls=new OrbitControls(camera,renderer.domElement);
 controls.enableDamping=false;controls.enableRotate=!flat;controls.screenSpacePanning=false;
 controls.minDistance=2.2;controls.maxDistance=2230;controls.maxPolarAngle=Math.PI*.497;
 controls.minPolarAngle=flat?.000001:.001;controls.minZoom=.15;controls.maxZoom=160;
 controls.zoomSpeed=1.35;controls.rotateSpeed=.643;controls.panSpeed=.8;
 controls.addEventListener('change',request);
 controls.addEventListener('start',()=>{stopTour();jump=null;manual=true;request()});
 controls.addEventListener('end',()=>{request()});
}
function drawSoon(){if(!scheduled)scheduled=requestAnimationFrame(draw)}
function request(){change=true;if(ready)drawSoon()}
function configureLight(){
 const b=golden?263:112,e=golden?20:48;
 light.color.setHex(golden?0xffc483:0xffeece);light.intensity=golden?3.28:2.53;
 glow.intensity=golden?1.55:2.06;
 glow.color.setHex(golden?0xd8e2ff:0xf6fbff);
 light.position.copy(eyeOffset(b,e,630));light.target.position.set(0,0,0);
 light.updateMatrixWorld();light.target.updateMatrixWorld();
 if(renderer)renderer.shadowMap.needsUpdate=true;
 document.body.style.background=golden?'radial-gradient(ellipse at 65% 35%,#fff6df,#e3dfd5)':'';
 request();
}
function createGraphics(){
 renderer=new T.WebGLRenderer({alpha:true,antialias:true,powerPreference:'high-performance',preserveDrawingBuffer:true});
 renderer.outputColorSpace=T.SRGBColorSpace;
 const gl=renderer.getContext(),ext=gl.getExtension('WEBGL_debug_renderer_info');
 low=!!(ext&&/swiftshader|llvmpipe|software/i.test(gl.getParameter(ext.UNMASKED_RENDERER_WEBGL)));
 renderer.setClearColor(0x000000,0);renderer.domElement.tabIndex=0;
 renderer.domElement.setAttribute('aria-label','黄岐本部三维校园，拖动旋转，双击定位');
 $('map').append(renderer.domElement);
 scene.add(glow,light,light.target,new T.AmbientLight(0xfffcf6,.282));
 renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap;renderer.shadowMap.autoUpdate=false;
 light.castShadow=true;
 const resolution=low?1536:Math.min(renderer.capabilities.maxTextureSize,4096);
 light.shadow.mapSize.set(resolution,resolution);
 Object.assign(light.shadow.camera,{left:-372,right:372,top:372,bottom:-372,near:115,far:1190});
 light.shadow.camera.updateProjectionMatrix();light.shadow.normalBias=low?.253:.136;light.shadow.bias=low?-.00041:-.000154;
 const floor=new T.Mesh(new T.PlaneGeometry(2800,2800),new T.ShadowMaterial({opacity:.177,color:0x163933}));
 floor.rotation.x=-Math.PI/2;floor.position.y=-6.356;floor.receiveShadow=true;scene.add(floor);
 configureLight();resize();makeControls();
}
async function load(){
 createGraphics();
 $('progress').textContent='解压校园几何';
 const b=$('binary'),data=b.textContent.trim();b.remove();
 const bytes=Uint8Array.from(atob(data),ch=>ch.charCodeAt(0));
 const buffer=await new Response(new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
 $('progress').textContent='布置楼栋、桥梁和树木';
 raw=await new GLTFLoader().parseAsync(buffer,'');
 const root=raw.scene;root.updateMatrixWorld(true);
 for(const layer of root.children){
  const green=layer.name.startsWith('09'),props=layer.name.startsWith('08');
  if(green)vegetation=layer;
  const grouped=new Map();
  layer.traverse(m=>{
   if(!m.isMesh)return;
   m.castShadow=!layer.name.startsWith('01')&&!layer.name.startsWith('06');m.receiveShadow=true;
   m.material.shadowSide=T.BackSide;
   if(m.material.name==='水面'){m.material.roughness=.37;m.material.metalness=.055}
   if(m.material.name==='金属')m.material.metalness=.21;
   if(m.material.name==='玻璃')m.material.metalness=.095;
   if(!green&&!props)hitObjects.push(m);
   if(!green&&!props)return;
   if(!grouped.has(m.geometry))grouped.set(m.geometry,[]);
   grouped.get(m.geometry).push(m);
  });
  // Share trees, lights and benches in a few GPU batches.
  for(const [g,all] of grouped){
   if(all.length<3)continue;
   const batch=new T.InstancedMesh(g,all[0].material,all.length);
   all.forEach((obj,i)=>{batch.setMatrixAt(i,obj.matrixWorld);obj.removeFromParent()});
   batch.castShadow=true;batch.receiveShadow=true;batch.instanceMatrix.needsUpdate=true;batch.computeBoundingSphere();
   layer.add(batch);
  }
 }
 scene.add(root);
 $('progress').textContent='准备相机与光照';
 registerInputs();setupList();
 ready=true;overview(true);resize();renderer.shadowMap.needsUpdate=true;
 requestAnimationFrame(()=>{draw(performance.now());$('load').hidden=true;document.documentElement.dataset.ready='yes'});
}
const bounds=[[-219,-43],[-209,-196],[-131,-235],[91,-322],[257,-162],[220,-54],[185,99],[-46,300],[-176,300],[-191,96]];
function homePose(){
 const bearing=mobile()?168:145,el=mobile()?55:42.5;
 const D=eyeOffset(bearing,el),right=new V().crossVectors(new V(0,1,0),D).normalize(),vertical=new V().crossVectors(D,right);
 const hull=bounds.flatMap(([x,z])=>[new V(x,-6,z),new V(x,20,z)]);
 const C=new V(6,5,-8);let r=800;
 const f=Math.tan(rad*persp.fov/2),fx=f*aspect*(mobile()?.805:.887),fy=f*(mobile()?.793:.761);
 for(let i=0;i<5;i++){
  const qs=hull.map(p=>p.clone().sub(C));
  r=Math.max(...qs.map(p=>p.dot(D)+Math.max(Math.abs(p.dot(right))/fx,Math.abs(p.dot(vertical))/fy)));
  const offset=(vec)=>{const t=qs.map(p=>p.dot(vec)/(r-p.dot(D)));return .5*(Math.min(...t)+Math.max(...t))*r};
  const dx=offset(right),dy=offset(vertical);
  C.addScaledVector(right,dx);
  const fwd=vertical.clone().setY(0).normalize();
  C.addScaledVector(fwd,dy/Math.sin(rad*el));
 }
 return [C,r,bearing,el];
}
function pose(target,distance,bearing,elev,instant=false){
 if(!ready)return;
 if(flat||walk)orbit();
 const cur=persp.position.clone().sub(controls.target);
 const s=new T.Spherical().setFromVector3(cur);
 const dest=eyeOffset(bearing,elev,distance),en=new T.Spherical().setFromVector3(dest);
 while(en.theta-s.theta>Math.PI)en.theta-=Math.PI*2;
 while(en.theta-s.theta< -Math.PI)en.theta+=Math.PI*2;
 if(instant||media.matches||cur.length()<.5){
  jump=null;controls.target.copy(target);persp.position.copy(target).add(dest);controls.update();request();return;
 }
 jump={start:performance.now(),duration:tour>=0?1640:850,from:controls.target.clone(),to:target,s,en};
 drawSoon();
}
function animatePose(now){
 const j=jump;
 const q=clamp((now-j.start)/j.duration,0,1),k=q*q*(3-2*q);
 const a=4*k*(1-k)*Math.min(1,j.from.distanceTo(j.to)/95);
 const r=Math.exp(T.MathUtils.lerp(Math.log(j.s.radius),Math.log(j.en.radius),k))+a*Math.min(103,j.from.distanceTo(j.to)*.39);
 const e=T.MathUtils.lerp(j.s.phi,j.en.phi,k)-a*.203,b=T.MathUtils.lerp(j.s.theta,j.en.theta,k);
 controls.target.lerpVectors(j.from,j.to,k);camera.position.setFromSphericalCoords(r,Math.max(e,.002),b).add(controls.target);
 controls.update();
 if(q>=1)jump=null;
}
function mode(name){
 $('alignment').hidden=name!=='flat';
 document.querySelectorAll('[data-mode]').forEach(b=>{b.classList.toggle('on',b.dataset.mode===name);b.setAttribute('aria-pressed',b.dataset.mode===name?'true':'false')});
 $('walkpad').hidden=name!=='walk';$('zoomIn').title=name==='walk'?'前进':'放大';$('zoomOut').title=name==='walk'?'后退':'缩小';
 $('status').hidden=name==='walk';
}
function orbit(){
 const old=controls.target.clone();
 persp.fov=37;persp.updateProjectionMatrix();
 flat=false;walk=false;keys.clear();camera=persp;makeControls();controls.target.copy(old);controls.update();mode('over');request();
}
function clearFocus(){chosen=null;$('focus').hidden=true;for(const row of rows.values())row.classList.remove('on');request()}
function overview(instant=false){
 if(!ready)return;
 const switched=flat||walk;stopTour();clearFocus();
 if(switched)orbit();
 manual=false;mode('over');pose(...homePose(),instant||switched);
}
function flatHome(){
 if(!ready)return;
 stopTour();clearFocus();jump=null;keys.clear();walk=false;flat=true;manual=false;mode('flat');
 camera=ortho;camera.position.set(16,830,-8.98);
 camera.zoom=Math.min(W/(mobile()?564:536),H/(mobile()?750:798));camera.updateProjectionMatrix();
 makeControls();controls.target.set(16,0,-9);controls.update();request();
}

const specials={
 '石门校门':[[136.12,5.23,-214.38],43,44,1.9],
 '七彩广场':[[93.76,6,-171],97,44,21],
 '广场雕塑':[[94,4.37,-170.4],20,45,4.6],
 '四友图书馆':[[80.44,5.91,-156.43],28.2,55,3.4],
 '玉泉':[[78.2,3.4,-91.6],17.2,278,9.5],
 '清泉':[[-80.6,2.8,36.08],13.7,154,26],
 '状元桥':[[89.26,5.81,-36.01],57,96,3.7],
 '钟麟湖':[[87.1,7.7,-40.1],94,141,25],
 '芝庭堂':[[91,11.3,37],103,340,12],
 '飞鸿楼':[[-109,11.3,145],115,180,7],
 '400 米田径场':[[-68,7.5,-148],115,96,13],
 '300 米田径场':[[-88.7,5.6,203.6],84,183,13],
 '文叙楼':[[107,13.3,-72.4],74,149,12.7],
 '启沅楼':[[-79,10,35],69,86,22],
 '知行广场':[[10.62,2.6,-109.36],18.1,78,5.4],
 '魁星亭':[[176.4,3.2,-72],17,300,7]
};
function selectPOI(p,near=false,autoplay=false){
 if(!p||!ready)return;
 if(!autoplay)stopTour();
 if(mobile())fold(true);
 const force=walk||flat;
 if(force)orbit();
 chosen=p;manual=false;mode('over');
 $('cat').textContent=p.category;$('current').textContent=p.name;$('desc').textContent=p.brief;
 $('focus').hidden=false;$('closeup').innerHTML=glyph('locate')+(near?'回看全貌':'近看');
 $('closeup').dataset.near=near?'y':'n';
 const row=rows.get(p);for(const r of rows.values())r.classList.toggle('on',r===row);
 if(row&&!row.hidden)row.scrollIntoView({block:'nearest'});
 let [x,h,z]=p.position;
 const [tar,d,b,e]=(near&&specials[p.name])||[[x,h*(near?.51:.58),z],p.distance*(near?.74:1.28),p.bearing,near?Math.max(8,p.elev*.62):p.elev];
 const v=new V(...tar);
 if(mobile()&&!near)v.y-=d*.127;else if(!near)v.y-=d*.029;
 const ratio=near&&['清泉','玉泉','四友图书馆'].includes(p.name)?1:Math.max(1,Math.min(1.73,1.19/aspect));
 pose(v,d*ratio,b,e,force);
}
function stopTour(){
 if(tour<0)return;
 clearTimeout(timer);tour=-1;
 $('tour').innerHTML=glyph('tour')+'<span>导览全校</span><small>12 站</small>';
 request();
}
function runTour(n=0){
 clearTimeout(timer);
 if(n===route.length){stopTour();overview();tip('已看完 12 处校园景点');return}
 tour=n;
 $('tour').innerHTML=glyph('stop')+'<span>暂停导览</span><small>'+(tour+1)+' / '+route.length+'</small>';
 const name=route[n];selectPOI(byName(name),['石门校门','玉泉','状元桥','广场雕塑'].includes(name),true);
 timer=setTimeout(()=>runTour(tour+1),5450);
}
function next(){
 if(tour>=0){runTour(tour+1);return}
 const list=sorted.filter(p=>!rows.get(p).hidden);
 selectPOI(list[(list.indexOf(chosen)+1)%list.length]||sorted[0]);
}
function filterList(){
 let total=0;const q=$('query').value.replace(/\s+/g,'').toLowerCase();
 for(const [p,row] of rows){
  const aliases=p.name==='石门校门'?'大门正门北门入口':p.name==='芝庭堂'?'饭堂食堂':p.name==='四友图书馆'?'校史馆':p.name==='冯志强体艺楼'?'游泳馆体育馆':'';
  row.hidden=!(filter==='全部'||p.category===filter)||!(p.name+aliases+p.brief).replace(/\s+/g,'').toLowerCase().includes(q);
  if(!row.hidden)total++;
 }
 $('count').textContent='校园导览　/　'+total+' 处';
 $('noResults').hidden=!!total;
 $('list').scrollTop=0;request();
}
function setupList(){
 $('filters').replaceChildren();
 categories.forEach(c=>{
  const b=document.createElement('button');b.textContent=c;b.classList.toggle('on',c==='全部');
  b.onclick=()=>{filter=c;for(const a of $('filters').children)a.classList.toggle('on',a===b);filterList()};
  $('filters').append(b);
 });
 for(const [i,p] of sorted.entries()){
  const btn=document.createElement('button');btn.style.setProperty('--c',colorOf(p));
  btn.innerHTML='<b>'+String(i+1).padStart(2,'0')+'</b><i></i><span>'+p.name+'</span>'+glyph('arrow');
  btn.title=p.category+' · '+p.name;btn.onclick=()=>selectPOI(p);
  $('list').append(btn);rows.set(p,btn);
  const pin=document.createElement('button');pin.className='label';pin.hidden=true;
  pin.style.setProperty('--c',colorOf(p));pin.textContent=p.name;pin.onclick=()=>selectPOI(p);
  $('labels').append(pin);flags.set(p,pin);
 }
 const none=document.createElement('div');none.id='noResults';none.className='none';none.textContent='没有匹配的地点，试试其他关键词。';$('list').append(none);
 $('query').oninput=filterList;
 $('query').onkeydown=e=>{if(e.key==='Enter'){const p=sorted.find(p=>!rows.get(p).hidden);if(p){$('query').blur();selectPOI(p)}}};
 filterList();
}
function labels(){
 const dist=flat?H/ortho.zoom:camera.position.distanceTo(controls.target);
 const dense=filter!=='全部'||$('query').value.length>0;
 const budget=mobile()?(dist>320?5:6):(dist>440?10:15);
 const places=[];
 const target=controls.target;
 const order=sorted.slice().sort((a,b)=>Number(b===chosen)-Number(a===chosen)||a.priority-b.priority||
  (dist<300?new V(...a.position).distanceTo(target)-new V(...b.position).distanceTo(target):0));
 for(const p of order){
  const pin=flags.get(p);pin.hidden=true;
  if(!flagLabels||walk||(chosen&&$('closeup').dataset.near==='y')||places.length>=budget||rows.get(p).hidden&&p!==chosen)continue;
  const coord=new V(...p.position);
  const d=coord.distanceTo(camera.position);
  if(!flat&&((p.priority===2&&dist>395&&!dense&&p!==chosen)||(dist<95&&d>Math.max(60,dist*1.9))||d<10||(dist<125&&p===chosen)))continue;
  const pt=coord.clone().project(camera);
  if(pt.z>=1||pt.z< -1)continue;
  let x=(pt.x*.5+.5)*W,y=(-pt.y*.5+.5)*H;
  const w=(p.name.replace(/[0-9 ]/g,'.').length*(mobile()?10.5:12))+23,h=mobile()?24:28;
  if(x<w*.5+7||x>W-w*.5-12||y<H*.045||y>H-48)continue;
  if(chosen&&x<(mobile()?W:400)&&y>H-178)continue;
  if(x>W-78-w*.5&&y<H*.5+176&&y>H*.5-133)continue;
  let shift=[14,33,57].find(a=>{
   if(y-a-h<=(Math.abs(x-W/2)<183?74:10))return false;
   return !places.some(([cx,cy,cw])=>Math.abs(cx-x)<(w+cw)/2+6&&Math.abs(cy-(y-a))<h+7);
  });
  if(shift===undefined)continue;
  if(!dense&&dist>340&&!flat&&places.length>7&&p.priority===1)continue;
  places.push([x,y-shift,w]);
  pin.classList.toggle('on',chosen===p);pin.style.setProperty('--lineh',shift+'px');pin.style.left=Math.round(x)+'px';
  pin.style.top=Math.round(y-shift)+'px';pin.hidden=false;
 }
 const a=walk?az:controls.getAzimuthalAngle();
 $('dial').style.transform='rotate('+(a/rad)+'deg)';
 scaleBar.hidden=walk;
 if(!walk){
  const px=flat?ortho.zoom:H/(2*Math.tan(persp.fov*rad/2)*dist);
  let s=(mobile()?55:82)/px;const pow=10**Math.floor(Math.log10(s));
  s=pow*(s/pow>=5?5:s/pow>=2?2:1);
  scaleBar.children[0].textContent=(flat?'':'约 ')+Number(s.toPrecision(2))+' m';
  scaleBar.children[1].style.width=Math.round(px*s)+'px';
 }
}
function toWalk(){
 if(!ready)return;
 if(walk){overview();return}
 stopTour();jump=null;keys.clear();
 if(flat)orbit();
 const from=chosen?.name;
 clearFocus();walk=true;manual=true;controls.enabled=false;mode('walk');
 persp.fov=62;persp.near=.065;persp.updateProjectionMatrix();
 let p=[151.34,1.91,-230.11],b=44;
 if(from&&specials[from]&&from!=='石门校门'){
  const [tar,d,a]=specials[from];
  const v=new V(...tar).add(eyeOffset(a,0,Math.min(27,d*.713)));
  p=[v.x,2.024,v.z];b=a;
 }
 camera.position.set(...p);az=Math.PI-b*rad;pit=.036;
 setEye();tip('拖动环顾 · WASD 移动 · Q / E 升降 · H 返回全校',3700);
}
function setEye(){
 const dir=new V(-Math.sin(az)*Math.cos(pit),Math.sin(pit),-Math.cos(az)*Math.cos(pit));
 camera.lookAt(camera.position.clone().add(dir));request();
}
function step(dt){
 const f=Number(keys.has('KeyW')||keys.has('ArrowUp'))-Number(keys.has('KeyS')||keys.has('ArrowDown'));
 const s=Number(keys.has('KeyD')||keys.has('ArrowRight'))-Number(keys.has('KeyA')||keys.has('ArrowLeft'));
 const v=Number(keys.has('KeyE'))-Number(keys.has('KeyQ'));
 const move=new V(-Math.sin(az)*f+Math.cos(az)*s,v,-Math.cos(az)*f-Math.sin(az)*s);
 camera.position.addScaledVector(move.normalize(),dt*(keys.has('ShiftLeft')?20:6.7));
 camera.position.y=clamp(camera.position.y,1.64,200);setEye();
}
function draw(now){
 scheduled=0;
 if(!ready)return;
 if(jump)animatePose(now);
 if(walk&&keys.size)step(clamp((now-lastTime)/1000,0,.071));
 if(change||jump){
  if(!walk&&!flat){
   const r=camera.position.distanceTo(controls.target);
   persp.near=clamp(r*.218,.075,225);persp.far=Math.max(1240,r+1170);
   persp.updateProjectionMatrix();
  }
  camera.updateMatrixWorld();renderer.render(scene,camera);drawTraces();labels();change=false;
 }
 lastTime=now;
 if(jump||walk&&keys.size)drawSoon();
}

function zoom(k){
 if(!ready)return;
 stopTour();jump=null;manual=true;
 if(walk){camera.translateZ(k>1?-2.67:2.67);camera.position.y=Math.max(camera.position.y,1.7)}
 else if(flat){ortho.zoom=clamp(ortho.zoom*k,.15,160);ortho.updateProjectionMatrix()}
 else{
  const v=camera.position.clone().sub(controls.target);v.setLength(clamp(v.length()/k,2.2,2100));
  camera.position.copy(controls.target).add(v);
 }
 if(!walk)controls.update();
 request();
}
function screenshot(){
 if(!ready)return;
 renderer.render(scene,camera);
 const cnv=renderer.domElement,off=document.createElement('canvas');off.width=cnv.width;off.height=cnv.height;
 const g=off.getContext('2d');g.fillStyle=golden?'#f0e9dc':'#edf1ed';g.fillRect(0,0,cnv.width,cnv.height);g.drawImage(cnv,0,0);
 g.textAlign='right';g.fillStyle='#244b42';g.font='12px sans-serif';
 g.fillText('石门中学 · 黄岐本部　|　参考模型　© OpenStreetMap 贡献者',off.width-18,off.height-16);
 off.toBlob(b=>{
  const a=document.createElement('a');a.href=URL.createObjectURL(b);a.download='黄岐本部_'+(chosen?.name||(flat?'总平面':walk?'漫游':'鸟瞰'))+'.png';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),3000);
 });
}
function jumpToPoint(e){
 const r=renderer.domElement.getBoundingClientRect();
 ray.setFromCamera(new T.Vector2(((e.clientX-r.left)/r.width)*2-1,1-2*(e.clientY-r.top)/r.height),camera);
 const hit=ray.intersectObjects(hitObjects,false)[0];if(!hit)return;
 stopTour();manual=true;clearFocus();
 if(walk){
  persp.position.copy(hit.point).add(new V(0,1.84,0));request();
 }else if(flat){
  const v=hit.point.clone().setY(0).sub(controls.target);
  ortho.position.add(v);controls.target.add(v);zoom(1.96);
 }else{
  const a=controls.getAzimuthalAngle(),d=persp.position.distanceTo(controls.target);
  pose(hit.point.clone(),clamp(d*.425,10,175),180-a/rad,clamp(90-controls.getPolarAngle()/rad,21,73));
 }
}
function registerInputs(){
 const cnv=renderer.domElement;
 cnv.addEventListener('dblclick',jumpToPoint);
 cnv.addEventListener('pointerdown',e=>{
  if(walk){lastDrag=[e.clientX,e.clientY];cnv.setPointerCapture(e.pointerId)}
  if(tour>=0)stopTour();
 });
 cnv.addEventListener('pointermove',e=>{
  if(!lastDrag||!walk)return;
  az-=(e.clientX-lastDrag[0])*.00426;pit=clamp(pit-(e.clientY-lastDrag[1])*.00426,-1.501,1.501);
  lastDrag=[e.clientX,e.clientY];setEye();
 });
 for(const k of ['pointerup','pointercancel','lostpointercapture'])cnv.addEventListener(k,()=>lastDrag=null);
 cnv.addEventListener('wheel',e=>{if(walk){e.preventDefault();zoom(e.deltaY>0?.78:1.3)}},{passive:false});
 cnv.addEventListener('webglcontextlost',e=>{e.preventDefault();tip('图形设备已暂停，恢复后将重新显示。',5000)});
 cnv.addEventListener('webglcontextrestored',()=>{renderer.shadowMap.needsUpdate=true;request()});
 for(const btn of $('walkpad').children){
  btn.onpointerdown=e=>{btn.setPointerCapture(e.pointerId);keys.add(btn.dataset.key);drawSoon()};
  btn.onlostpointercapture=btn.onpointerup=btn.onpointercancel=()=>keys.delete(btn.dataset.key);
 }
 $('menu').onclick=()=>fold(false);$('fold').onclick=()=>fold(true);
 $('traceToggle').onclick=()=>{
  trace=!trace;
  $('traceToggle').setAttribute('aria-pressed',String(trace));
  $('traceToggle').querySelector('span').textContent=trace?'隐藏原始地图轮廓':'叠加原始地图轮廓';
  drawTraces();
 };
 $('stage').addEventListener('pointerdown',e=>{if(mobile()&&!$('menu').contains(e.target)&&!document.body.classList.contains('folded'))fold(true)});
 document.querySelector('[data-mode=over]').onclick=()=>overview();
 document.querySelector('[data-mode=flat]').onclick=flatHome;
 document.querySelector('[data-mode=walk]').onclick=toWalk;
 $('zoomIn').onclick=()=>zoom(1.39);$('zoomOut').onclick=()=>zoom(1/1.39);
 $('toggleLabels').onclick=()=>{flagLabels=!flagLabels;toggle('toggleLabels',flagLabels);request()};
 $('toggleTrees').onclick=()=>{plant=!plant;toggle('toggleTrees',plant);if(vegetation)vegetation.visible=plant;renderer.shadowMap.needsUpdate=true;request()};
 $('toggleSun').onclick=()=>{golden=!golden;toggle('toggleSun',golden);configureLight()};
 $('save').onclick=screenshot;
 $('dismiss').onclick=()=>{stopTour();clearFocus();manual=true};
 $('closeup').onclick=()=>selectPOI(chosen,$('closeup').dataset.near!=='y');
 $('tour').onclick=()=>{if(tour>=0){stopTour();return}runTour()};
 $('next').onclick=next;
 $('compass').onclick=()=>{
  if(walk){az=0;pit=0;setEye()}else if(flat)flatHome();
  else{stopTour();pose(controls.target.clone(),camera.position.distanceTo(controls.target),180,90-controls.getPolarAngle()/rad)}
 };
 $('information').onclick=()=>{stopTour();$('about').showModal()};
 $('closeInfo').onclick=()=>$('about').close();
 window.addEventListener('keydown',e=>{
  if(e.target.tagName==='INPUT'||$('about').open||e.ctrlKey||e.metaKey||e.altKey)return;
  const id=e.code;
  if(walk&&['KeyW','KeyS','KeyA','KeyD','KeyQ','KeyE','ShiftLeft','ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].includes(id)){
   if(!keys.size)lastTime=performance.now();
   keys.add(id);drawSoon();e.preventDefault();return
  }
  if(e.repeat)return;
  if(id==='Escape'){
   if(tour>=0)stopTour();
   else if(chosen)clearFocus();
   else if(walk||flat)overview();
   else if(mobile())fold(true);
   return
  }
  if(id==='KeyH')overview();
  if(id==='KeyM')flat?overview():flatHome();
  if(id==='KeyL')$('toggleLabels').click();
  if(id==='KeyT')$('toggleTrees').click();
  if(id==='Equal')zoom(1.36);
  if(id==='Minus')zoom(.73);
  if(id==='Slash'){e.preventDefault();fold(false);$('query').focus()}
 });
 window.addEventListener('keyup',e=>keys.delete(e.code));window.addEventListener('blur',()=>keys.clear());
 window.addEventListener('resize',resize);
}
load().catch(e=>{
 console.error(e);
 $('load').querySelector('strong').textContent='当前环境无法显示三维场景';
 $('load').querySelector('.loading-wheel').hidden=true;
 $('progress').textContent='请在支持 WebGL 2 的新版 Edge 或 Chrome 中打开，或先查看同目录的预览图。'+String(e.message||e).slice(0,88);
});

