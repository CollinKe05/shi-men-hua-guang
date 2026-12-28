import * as T from 'three';
import {OrbitControls} from 'three/examples/jsm/controls/OrbitControls.js';
import {readCampus,daylight} from '../../src/assets.ts';
import {buildings,makeFloor,fromLocal,toLocal,roomLabel,reference,meshSelection} from '../../src/plans.ts';
import {Walkthrough} from '../../src/walkthrough.ts';
import {FloorIndex} from '../../src/section.ts';
import {StructureLOD} from '../../src/structure-lod.ts';
import {ClassWalk} from '../../src/route.ts';
import {PlantLOD} from '../../src/vegetation.ts';
import {specials,landing} from '../../src/landmarks.ts';
import skyURL from '../../src/generated-sky.jpg';
import {batchShared} from '../../src/batch.ts';
import {CampusNav,Gates,slide,eyeHeight,clipOrbit,wingDistance} from '../../src/navigation.ts';
import poi from '../地标.json';
import outlines from '../osm.json';
const $=s=>document.getElementById(s), V=T.Vector3, rad=Math.PI/180, clamp=T.MathUtils.clamp;
const stage=$('stage'),mobile=()=>innerWidth<=820,media=matchMedia('(prefers-reduced-motion: reduce)');
const categories=['全部','地标','教学','生活','运动','景观','人像'];
const palette={地标:'#ba603b',教学:'#227162',生活:'#93724a',景观:'#789646',运动:'#407eaa',人像:'#906954'};
const traces=outlines.map(f=>{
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
const route=['石门校门','七彩广场','四友图书馆','李景宗铜像','科学楼前凉亭','科学楼','孔子像','何维孜铜像','文叙楼','玉泉','状元桥','芝庭堂','启沅楼','400 米田径场','高一宿舍区','飞鸿楼'];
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
const pbr=new Map(),roomPins=new Map(),floorIndex=new FloorIndex(),skies=[daylight(false),daylight(true)];
const lamp=new T.PointLight(0xfff3dc,0,14,1.86);
const groundShadow=new T.Mesh(new T.PlaneGeometry(2800,2800),new T.ShadowMaterial({opacity:.177,color:0x163933}));
let level=null,currentRoom=null,gates,nav=null,buildingNear=null,plantLOD;
let clouds=null,nearLevel=1,stream=null,structureLOD=null;
const walker=new V();
let guide=null;
let rayMode=false,tracer=null,traceUpdateTimer,traceVersion=0,renderedAt=0,qualityScale=1,dragStart=null;
const detail=()=>level&&walk;
const glyph=n=>'<svg><use href="#i-'+n+'"/></svg>';
if(mobile())document.body.classList.add('folded');
function fold(x){document.body.classList.toggle('folded',x);resize()}
function tip(t,ms=2500){clearTimeout(tipId);$('hint').textContent=t;$('hint').hidden=false;tipId=setTimeout(()=>$('hint').hidden=true,ms)}
function toggle(button,val){$(button).classList.toggle('on',val);$(button).setAttribute('aria-pressed',String(val))}
function meter(){return Math.min(low?1:1.8,devicePixelRatio,Math.sqrt((mobile()?1580000:2560000)/Math.max(1,W*H)))}
function resize(){
 W=stage.clientWidth;H=stage.clientHeight;aspect=W/Math.max(1,H);
 if(!renderer)return;
 persp.aspect=aspect;persp.updateProjectionMatrix();
 ortho.left=-W/2;ortho.right=W/2;ortho.top=H/2;ortho.bottom=-H/2;ortho.updateProjectionMatrix();
 renderer.setPixelRatio(meter());renderer.setSize(W,H,false);
 if(ready&&!chosen&&!jump&&!manual&&!walk&&!level){flat?flatHome():overview(true)}
 if(level&&!walk)fitLevel();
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
function request(){change=true;if(rayMode)scheduleTrace();if(ready)drawSoon()}
function configureLight(){
 groundShadow.visible=!level;
 const b=golden?263:112,e=golden?20:48;
 light.color.setHex(golden?0xffc483:0xffeece);light.intensity=level?1.56:golden?3.16:2.58;
 glow.intensity=level?1.62:golden?1.24:1.41;
 glow.color.setHex(golden?0xd8e2ff:0xf6fbff);
 const interior=walk&&stream?.location?.room;
 lamp.intensity=interior?6.15:0;
 if(interior){
  lamp.position.set(interior.x,stream.location.level.elevation+Math.min(2.472,interior.height-.64),interior.z);
  glow.intensity=golden?1.73:2.22;
 }
 scene.environment=skies[Number(golden)];scene.environmentIntensity=level?.58:.48;
 scene.background=walk&&!golden&&clouds?clouds:walk?scene.environment:null;
 const dest=interior?new V(interior.x,stream.location.level.elevation,interior.z):level&&!walk?new V(currentRoom.x,level.level.elevation,currentRoom.z):chosen?new V(...chosen.position):walk?camera.position:new V();
 const extent=interior?Math.max(19,interior.width):level?104:chosen?Math.min(229,Math.max(31,chosen.distance*1.28)):walk?90:372;
 const len=extent+238;
 light.position.copy(eyeOffset(b,e,len)).add(dest);light.target.position.copy(dest);
 Object.assign(light.shadow.camera,{left:-extent,right:extent,top:extent,bottom:-extent,near:1,far:len*2});
 light.shadow.camera.updateProjectionMatrix();
 light.shadow.normalBias=Math.max(.012,extent*(low?.00067:.00033));light.shadow.bias=low?-.000063:-.000032;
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
 scene.add(glow,light,light.target,lamp,new T.AmbientLight(0xfffcf6,.223));
 renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFShadowMap;renderer.shadowMap.autoUpdate=false;
 light.castShadow=true;
 const resolution=low?1024:Math.min(renderer.capabilities.maxTextureSize,mobile()?2048:4096);
 light.shadow.mapSize.set(resolution,resolution);
 Object.assign(light.shadow.camera,{left:-372,right:372,top:372,bottom:-372,near:115,far:1190});
 light.shadow.camera.updateProjectionMatrix();light.shadow.normalBias=low?.253:.136;light.shadow.bias=low?-.00041:-.000154;
 groundShadow.rotation.x=-Math.PI/2;groundShadow.position.y=-6.356;groundShadow.receiveShadow=true;scene.add(groundShadow);
 configureLight();resize();makeControls();
}
async function load(){
 createGraphics();
 [raw,clouds]=await Promise.all([readCampus(s=>$('progress').textContent=s),new T.TextureLoader().loadAsync(skyURL).catch(()=>null)]);
 if(clouds){clouds.colorSpace=T.SRGBColorSpace;clouds.mapping=T.EquirectangularReflectionMapping}
 const root=raw.scene;root.updateMatrixWorld(true);
 for(const layer of root.children){
  const green=layer.name.startsWith('09'),props=layer.name.startsWith('08');
  if(green)vegetation=layer;
  layer.traverse(m=>{
   if(!m.isMesh)return;
   let ancestor=m,owner,label;
   while(ancestor&&!owner){
    owner=meshSelection.get(ancestor.name)||meshSelection.get(ancestor.userData.name?.replaceAll(' ','_'));
    label=ancestor.userData.name||ancestor.name;
    ancestor=ancestor.parent;
   }
   if(owner&&byName(owner)){
    m.userData.owner=owner;
    floorIndex.add(m,owner,label);
   }
   pbr.set(m.material.name,m.material);
   for(const tex of [m.material.map,m.material.normalMap,m.material.roughnessMap]){
    if(tex)tex.anisotropy=low?1:Math.min(8,renderer.capabilities.getMaxAnisotropy());
   }
   m.castShadow=!layer.name.startsWith('01')&&!layer.name.startsWith('06');m.receiveShadow=true;
   m.material.shadowSide=T.BackSide;
   if(m.material.name==='水面'){m.material.roughness=.114;m.material.metalness=.289}
   if(['廊窗','外窗'].includes(m.material.name)){
    m.castShadow=false;m.material.depthWrite=false;m.material.forceSinglePass=true;
   }
   if(m.material.name==='枝叶'){m.material.alphaToCoverage=true;m.material.shadowSide=T.DoubleSide}
   if(!green&&!props)hitObjects.push(m);
  });
  if(green||props)batchShared(layer);
 }
 gates=new Gates(root);scene.add(root);
 plantLOD=new PlantLOD(vegetation,low||mobile());
 structureLOD=new StructureLOD(root,low||mobile());
 $('progress').textContent='准备相机与光照';
 registerInputs();setupList();installRooms();
 ready=true;overview(true);resize();renderer.shadowMap.needsUpdate=true;
 requestAnimationFrame(()=>{
  draw(performance.now());$('load').hidden=true;document.documentElement.dataset.ready='yes';
  readLocation();
 });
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
 if(!walk||level)endGuide();
 if(!walk){stream?.hide();delete document.documentElement.dataset.eye;delete document.documentElement.dataset.area;delete document.documentElement.dataset.building;delete document.documentElement.dataset.storey;delete document.documentElement.dataset.room}
 document.documentElement.dataset.mode=level?(walk?'room':'section'):name;
 document.body.classList.toggle('walking',walk);
 $('walkInfo').hidden=!walk||!!level;
 $('alignment').hidden=name!=='flat';
 document.querySelectorAll('button[data-mode]').forEach(b=>{b.classList.toggle('on',b.dataset.mode===name);b.setAttribute('aria-pressed',b.dataset.mode===name?'true':'false')});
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
 leaveLevel();setLocation();
 const switched=flat||walk;stopTour();clearFocus();
 if(switched)orbit();
 manual=false;mode('over');pose(...homePose(),instant||switched);configureLight();
}
function flatHome(){
 if(!ready)return;
 leaveLevel();setLocation();
 stopTour();clearFocus();jump=null;keys.clear();walk=false;flat=true;manual=false;mode('flat');
 camera=ortho;camera.position.set(16,830,-8.98);
 camera.zoom=Math.min(W/(mobile()?564:536),H/(mobile()?750:798));camera.updateProjectionMatrix();
 makeControls();controls.target.set(16,0,-9);controls.update();configureLight();request();
}

function selectPOI(p,near=false,autoplay=false){
 if(!p||!ready)return;
 leaveLevel();
 if(!autoplay)stopTour();
 if(mobile())fold(true);
 const force=walk||flat;
 if(force)orbit();
 chosen=p;manual=false;mode('over');
 $('cat').textContent=p.category;$('current').textContent=p.name;$('desc').textContent=p.brief;
 $('enter').hidden=!buildings[p.name];$('gateSwitch').hidden=p.name!=='石门校门';
 $('enter').querySelector('span').textContent=buildings[p.name]?'查看室内 · '+buildings[p.name].floors+' 层':'查看室内';
 if(!autoplay)setLocation(p.name,0,'',near);
 configureLight();
 $('focus').hidden=false;$('closeup').innerHTML=glyph('locate')+(near?'回看全貌':'近看');
 $('closeup').dataset.near=near?'y':'n';
 const row=rows.get(p);for(const r of rows.values())r.classList.toggle('on',r===row);
 if(row&&!row.hidden)row.scrollIntoView({block:'nearest'});
 let [x,h,z]=p.position;
 const [tar,d,b,e]=(near&&specials[p.name])||[[x,h*(near?.51:.58),z],p.distance*(near?.74:1.28),p.bearing,near?Math.max(8,p.elev*.62):p.elev];
 const v=new V(...tar);
 if(mobile())v.y-=d*(near?.146:.127);else if(!near)v.y-=d*.029;
 const ratio=near&&['清泉','玉泉','四友图书馆'].includes(p.name)?(mobile()?1.38:1):Math.max(1,Math.min(1.73,1.19/aspect));
 pose(v,d*ratio,b,e,force);
}
function stopTour(){
 if(tour<0)return;
 clearTimeout(timer);tour=-1;
 $('tour').innerHTML=glyph('tour')+'<span>全校导览</span><small>'+route.length+' 站</small>';
 request();
}
function runTour(n=0){
 clearTimeout(timer);
 if(n===route.length){stopTour();overview();tip('已看完 '+route.length+' 处校园景点');return}
 tour=n;
 $('tour').innerHTML=glyph('stop')+'<span>暂停导览</span><small>'+(tour+1)+' / '+route.length+'</small>';
 const name=route[n];selectPOI(byName(name),['玉泉','状元桥','广场雕塑','科学楼前凉亭'].includes(name)||byName(name).category==='人像',true);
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
  btn.innerHTML='<b>'+String(i+1).padStart(2,'0')+'</b><i></i><span>'+p.name+'</span>'+(buildings[p.name]?'<small>室内</small>':'')+glyph('arrow');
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
 if(level){labelRooms();return}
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
const initialLocation=location.hash;
function readLocation(hash=initialLocation){
 const args=new URLSearchParams(hash.slice(1)),name=args.get('place'),floor=Number(args.get('floor'));
 if(args.get('walk')==='class'){beginGuide();return}
 if(!byName(name))return;
 if(args.has('walk')){selectPOI(byName(name));toWalk();return}
 if(buildings[name]&&Number.isInteger(floor)&&floor>0&&floor<=buildings[name].floors)showFloor(name,floor,args.get('room'));
 else selectPOI(byName(name),args.has('near'));
}
function setLocation(place,floor,room,near=false,onFoot=false){
 const args=new URLSearchParams();
 if(place)args.set('place',place);
 if(floor)args.set('floor',floor);
 if(room)args.set('room',room);
 if(near)args.set('near','1');
 if(onFoot)args.set('walk','1');
 try{history.replaceState({},'',args.size?'#'+args.toString():location.href.split('#')[0])}catch{}
}
function installRooms(){
 const select=$('building');
 for(const p of sorted)if(buildings[p.name])select.add(new Option(p.name,p.name));
 select.onchange=()=>showFloor(select.value,1);
 $('collapseRooms').onclick=()=>fold(true);
 $('explore').onclick=()=>showFloor(buildings[chosen?.name]?chosen.name:'天佑楼',1);
 $('enter').onclick=()=>{if(chosen)showFloor(chosen.name,1)};
 $('walkEnter').onclick=()=>{if(buildingNear)showFloor(buildingNear,nearLevel)};
 $('backWalk').onclick=()=>buildingNear?selectPOI(byName(buildingNear)):overview();
 $('sectionView').onclick=fitLevel;
 $('roomDirectory').onclick=()=>fold(false);
 $('firstPerson').onclick=()=>enterRoom(currentRoom);
 $('outdoors').onclick=()=>selectPOI(byName(level.level.building));
 $('exportFloor').onclick=downloadFloor;
 $('roomPrev').onclick=()=>otherRoom(-1);
 $('roomNext').onclick=()=>otherRoom(1);
 $('localWalk').onclick=toWalk;
 $('walkClass').onclick=beginGuide;
 $('takeOver').onclick=()=>{endGuide();tip('现在可以自由行走，拖动转头，按方向键移动。')};
 $('walkPause').onclick=()=>{
  if(!guide)return;
  guide.paused=!guide.paused;
  $('walkPause').textContent=guide.paused?'继续':'暂停';
  if(!guide.paused)lastTime=performance.now();
  drawSoon();
 };
 $('gateSwitch').onclick=()=>{gates.wanted=!gates.wanted;updateGateUI();request()};
 window.addEventListener('hashchange',()=>{if(location.hash)readLocation(location.hash);else overview()});
}
function updateGateUI(){
 $('gateSwitch').querySelector('span').textContent=gates.wanted?'合上铁门':'打开铁门';
 $('gateSwitch').setAttribute('aria-pressed',String(gates.wanted));
}
function stopTracing(){
 rayMode=false;traceVersion++;clearTimeout(traceUpdateTimer);
 tracer?.dispose();tracer=null;
 $('rayStatus').hidden=true;toggle('toggleRay',false);
 document.documentElement.dataset.samples='0';request();
}
function startTracing(){
 const gl=renderer.getContext();
 if(!gl.getExtension('EXT_color_buffer_float')||gl.getParameter(gl.MAX_TEXTURE_SIZE)<2048){
  tip('设备不支持浮点渲染，已保留实时光影。',4400);return;
 }
 stopTour();rayMode=true;toggle('toggleRay',true);$('rayStatus').hidden=false;scheduleTrace();
}
function scheduleTrace(){
 const serial=++traceVersion;
 clearTimeout(traceUpdateTimer);tracer?.pause();
 document.documentElement.dataset.samples='0';
 $('rayText').textContent='保持静止以累积光追采样';
 function fail(error){
  if(serial!==traceVersion)return;
  console.warn('无法累积光追采样',error);stopTracing();tip('当前设备未能完成光追，已恢复实时画面。',4300);
 }
 traceUpdateTimer=setTimeout(async()=>{
  if(serial!==traceVersion||!rayMode)return;
  try{
   $('rayText').textContent='准备追踪场景';
   const {RayPreview}=await import('../../src/tracing.ts');
   if(serial!==traceVersion||!rayMode)return;
   tracer??=new RayPreview(renderer);
   const focus=walk?camera.position:controls.target;
   tracer.render({scene,camera,focus,campus:raw.scene,floor:!walk?level?.group:null,
     walkthrough:walk?stream?.group:null,room:walk?stream?.location?.room:null,
     software:low,mobile:mobile(),daylight:scene.environment,light,lamp,epoch:[level?.level.building,level?.level.storey,
      stream?.location?.room?.number,stream?.location?.building,walk,plant,golden,gates.wanted,flat].join('/')},
     (samples,limit)=>{
      if(serial!==traceVersion)return;
      document.documentElement.dataset.samples=String(samples);
      $('rayText').textContent=samples?'光追 · '+samples+' / '+limit+' 采样'+(samples===limit?' · 完成':''):'构建光照与加速结构';
     },fail);
  }catch(error){fail(error)}
 },430);
}
function leaveLevel(keepWalking=false){
 if(!level)return;
 const name=level.level.building;
 level.dispose();level=null;currentRoom=null;
 $('floorPanel').hidden=$('insideNav').hidden=$('roomCard').hidden=$('roomLabels').hidden=true;
 $('roomLabels').replaceChildren();roomPins.clear();
 document.body.classList.remove('inside');
 raw.scene.visible=true;
 if(keepWalking){mode('walk');setLocation(buildingNear??name,0,'',false,true)}
 else orbit();
 configureLight();
}
function showFloor(name,storey,number=null){
 if(!ready||!buildings[name])return;
 stopTour();
 try{
  const data=makeFloor(name,storey);
  const next=floorIndex.section(data,pbr);
  level?.dispose();
  level=next;scene.add(level.group);
  stream?.hide();
  currentRoom=data.rooms.find(r=>r.number===number)||data.rooms[0];
  document.body.classList.add('inside');
  $('floorPanel').hidden=$('insideNav').hidden=$('roomCard').hidden=false;
  $('building').value=name;
  $('roomLabels').replaceChildren();roomPins.clear();
  $('roomList').replaceChildren();$('storeys').replaceChildren();
  for(let k=1;k<=data.count;k++){
   const btn=document.createElement('button');btn.textContent=k+'F';btn.classList.toggle('on',k===storey);
   btn.setAttribute('aria-label','第 '+k+' 层');btn.setAttribute('aria-pressed',String(k===storey));
   btn.onclick=()=>showFloor(name,k);$('storeys').append(btn);
  }
  $('roomCount').textContent=storey+' 层　/　'+data.rooms.length+' 间可预览';
  for(const r of data.rooms){
   const row=document.createElement('button'),pin=document.createElement('button');
   row.innerHTML='<small>'+r.number+'</small>'+r.title+glyph('enter');
   row.title='进入 '+roomLabel(r);row.onclick=()=>enterRoom(r);
   pin.className='pinRoom';pin.textContent=r.number;pin.title=row.title;
   pin.onclick=row.onclick;pin.hidden=true;
   $('roomLabels').append(pin);$('roomList').append(row);
   roomPins.set(r,{pin,row});
  }
  $('roomPrev').disabled=$('roomNext').disabled=data.rooms.length===1;
  $('roomPrev').hidden=$('roomNext').hidden=data.rooms.length===1;
  if(mobile())fold(true);else if(document.body.classList.contains('folded'))fold(false);
  clearFocus();keys.clear();jump=null;manual=true;flat=false;walk=false;
  if(number&&currentRoom.number===number)enterRoom(currentRoom);
  else fitLevel();
 }catch(error){console.error(error);tip('暂时无法生成这个楼层，请重试')}
}
function currentInfo(){
 if(!level)return;
 const {building,storey,rooms}=level.level;
 $('roomTitle').textContent=walk?roomLabel(currentRoom):building+' · '+storey+' 层';
 $('roomSub').textContent=walk?building+'  /  '+storey+' 层  ·  室内示意':rooms.length+' 间  ·  点编号进入';
 $('caption').textContent=walk?reference(currentRoom.type):'布局与编号为推定 · 点楼名打开目录';
 $('sourceCaption').textContent=reference(currentRoom.type);
 $('firstPerson').innerHTML=glyph('walk')+(walk?'回到门口':'进房间');
 $('roomLabels').hidden=walk;
 toggle('firstPerson',walk);toggle('sectionView',!walk);
 for(const [r,{pin,row}] of roomPins){
  pin.classList.toggle('on',currentRoom===r);row.classList.toggle('on',currentRoom===r);
  if(currentRoom===r)row.scrollIntoView({block:'nearest'});
 }
 document.documentElement.dataset.room=walk?currentRoom.number:'';
 setLocation(building,storey,walk?currentRoom.number:null);
}
function fitLevel(){
 if(!level)return;
 jump=null;manual=true;keys.clear();
 const {elevation:y}=level.level;
 level.group.visible=true;level.isolate();level.cover.visible=false;raw.scene.visible=false;
 walk=false;flat=false;mode('over');$('alignment').hidden=true;
 camera=persp;camera.fov=33;camera.updateProjectionMatrix();
 // Fit the whole projected volume into the area clear of the toolbar,
 // floor picker and bottom card. Consider each wing in both orientations.
 const wings=[...new Set(level.level.rooms.map(r=>r.wing))];
 const points=wings.flatMap(w=>[-1,1].flatMap(i=>[-1,1].flatMap(j=>{
  const q=fromLocal(w,w.width*.5*i,w.depth*.5*j);
  return [new V(q.x,y-.16,q.z),new V(q.x,y+w.height,q.z)]
 })));
 const f=Math.tan(rad*camera.fov/2),padL=mobile()?16:32,padR=H<520?99:mobile()?62:87;
 const padTop=H<520?61:85,padBot=H<520?86:123;
 const fx=f*Math.max(.44*W,W-padL-padR)/H,fy=f*Math.max(.42*H,H-padTop-padBot)/H;
 const up=new V(0,1,0);
 const candidates=wings.flatMap(w=>[0,90].map(turn=>{
  const offset=eyeOffset(180+w.angle/rad+turn,turn?67:62);
  const right=new V().crossVectors(up,offset).normalize(),vertical=new V().crossVectors(offset,right);
  const middle=new T.Box3().setFromPoints(points).getCenter(new V());
  const centered=points.map(pt=>pt.clone().sub(middle));
  for(const axis of [right,vertical]){
   const ext=centered.map(p=>p.dot(axis));
   middle.addScaledVector(axis,(Math.min(...ext)+Math.max(...ext))*.5);
  }
  const range=Math.max(8,...points.map(pt=>{
   const p=pt.clone().sub(middle);
   return p.dot(offset)+Math.max(Math.abs(p.dot(right))/fx,Math.abs(p.dot(vertical))/fy)
  }))*1.03;
  const center=middle.addScaledVector(right,range*f*(padR-padL)/H).addScaledVector(vertical,range*f*(padTop-padBot)/H);
  return {offset,center,range}
 }));
 const {offset,center,range}=candidates.sort((a,b)=>a.range-b.range)[0];
 camera.position.copy(center).addScaledVector(offset,range);
 makeControls();controls.target.copy(center);controls.maxPolarAngle=1.243;controls.update();
 currentInfo();configureLight();request();
}
function labelRooms(){
 const azimuth=walk?az:controls.getAzimuthalAngle();
 $('dial').style.transform='rotate('+(azimuth/rad)+'deg)';
 scaleBar.hidden=true;
 if(walk)return;
 const marks=[];
 for(const [r,{pin}] of roomPins){
  pin.hidden=true;if(!flagLabels)continue;
  const v=new V(r.x,level.level.elevation+1.07,r.z).project(camera);
  const x=W*(.5+v.x*.5),y=H*(.5-v.y*.5);
  if(v.z>1||v.z< -1||x<20||x>W-47||y<78||y>H-101||marks.some(m=>Math.abs(x-m[0])<42&&Math.abs(y-m[1])<29))continue;
  marks.push([x,y]);pin.style.left=x+'px';pin.style.top=y+'px';pin.hidden=false;
 }
}
function startWalking(){
 if(!nav)nav=new CampusNav(raw.scene,gates);
 if(!stream){
  stream=new Walkthrough(pbr,low||mobile());stream.attach(nav);scene.add(stream.group);
 }
 nav.vegetation=plant;
}
function beginGuide(){
 if(!ready)return;
 stopTour();leaveLevel();endGuide();clearFocus();
 if(flat||walk)orbit();
 if(rayMode)stopTracing();
 jump=null;keys.clear();startWalking();stream.hide();
 const route=new ClassWalk();
 const y=nav.floorAt(route.start.x,route.start.z,.126);
 if(y===null){tip('入口暂时无法落脚');return}
 guide=route;
 walk=true;flat=false;manual=true;controls.enabled=false;mode('walk');
 if(!document.body.classList.contains('folded'))fold(true);
 document.body.classList.add('guiding');$('walkingTour').hidden=false;
 $('walkPause').textContent='暂停';
 camera=persp;camera.fov=mobile()?80:68;camera.near=.045;camera.far=1080;camera.updateProjectionMatrix();
 walker.set(route.start.x,y+eyeHeight,route.start.z);camera.position.copy(walker);
 az=route.yaw;pit=route.pitch;
 stream.update(walker,true);nearby();setEye();configureLight();
 lastTime=performance.now();
 try{history.replaceState({},'','#walk=class')}catch{}
}
function endGuide(){
 if(!guide)return;
 guide=null;document.body.classList.remove('guiding');$('walkingTour').hidden=true;
 delete document.documentElement.dataset.guide;
 if(location.hash==='#walk=class')setLocation(buildingNear||'石门校门',0,'',false,true);
}
function advanceGuide(dt){
 const result=guide.step(walker,dt,go);
 az=guide.yaw;pit=guide.pitch;setEye();
 const index=guide.index;
 document.documentElement.dataset.guide=index;
 $('routeNext').textContent=guide.stops[index]?.label??'天佑楼 202';
 $('remaining').textContent='距教室 '+Math.ceil(guide.remaining)+' 米';
 $('routeProgress').style.transform='scaleX('+clamp(1-guide.remaining/guide.total,0,1)+')';
 if(result){
  endGuide();
  if(result==='arrived'&&stream.location?.room?.number==='202'){
   tip('已抵达天佑楼 202 · 可以继续走动，也可以沿原路下楼。',4800);
   setLocation('天佑楼',2,'202');
  }else tip('通道暂时受阻，已回到自由漫游。');
 }
}
function enterRoom(r){
 if(!level||!r)return;
 if(mobile())fold(true);
 const pos=level.spawn(r);
 startWalking();
 currentRoom=r;level.group.visible=false;raw.scene.visible=true;
 jump=null;keys.clear();controls.enabled=false;walk=true;manual=true;flat=false;mode('walk');
 camera=persp;camera.near=.043;camera.far=1060;camera.fov=mobile()?83:71;camera.updateProjectionMatrix();
 walker.set(pos.x,level.level.elevation+.013+eyeHeight,pos.z);
 camera.position.copy(walker);stream.update(walker,true);
 const front=fromLocal(r,['lab','computer','classroom','gym'].includes(r.type)?-r.width*.377:0,-r.depth*.185);
 az=Math.atan2(pos.x-front.x,pos.z-front.z);pit=r.type==='pool'?-.093:r.type==='model'?-.211:-.116;
 lamp.position.set(r.x,level.level.elevation+Math.min(2.38,r.height-.86),r.z);
 currentInfo();nearby();configureLight();setEye();
}
function otherRoom(d){
 const items=level.level.rooms;
 enterRoom(items[(items.indexOf(currentRoom)+d+items.length)%items.length]);
}
async function downloadFloor(){
 if(!level)return;
 const btn=$('exportFloor');btn.disabled=true;
 try{
  const {exportLevel}=await import('../../src/exporter.ts');
  if(level){
   const full=floorIndex.section(level.level,pbr);
   try{await exportLevel(full)}finally{full.dispose()}
  }
  tip('已导出本层模型，天花与灯具可单独隐藏。');
 }catch(error){tip('导出失败，详见控制台');console.error(error)}
 finally{btn.disabled=false}
}
function go(dx,dz){
 if(!walk||!nav||!stream)return;
 nav.vegetation=plant;
 // Keep collision on the exact step. Ease only the eye, including when
 // a wheel gesture or a long tap spans several stairs in a single event.
 const n=Math.max(1,Math.ceil(Math.hypot(dx,dz)/.57));
 for(let i=0;i<n;i++){
  slide(dx/n,dz/n,(x,z)=>nav.move(walker,x,z));
  if(stream.update(walker))renderer.shadowMap.needsUpdate=true;
 }
 camera.position.x=walker.x;camera.position.z=walker.z;
 camera.position.y=clamp(camera.position.y,walker.y-.205,walker.y+.205);
 nearby();
}
function nearby(){
 const at=stream?.location,prior=buildingNear;
 let closest=14,name=at?.building||'';
 if(!name)for(const [n,building] of Object.entries(buildings)){
  for(const w of building.wings){
   const d=wingDistance(walker,w);
   if(d<closest){name=n;closest=d}
  }
 }
 buildingNear=name;
 nearLevel=at?.storey??(name?clamp(1+Math.round((walker.y-eyeHeight-buildings[name].base)/buildings[name].wings[0].height),1,buildings[name].floors):1);
 if(level&&walk){
  if(!at||at.building!==level.level.building||at.storey!==level.level.storey||!at.room)leaveLevel(true);
  else if(at.room.number!==currentRoom.number){
   currentRoom=level.level.rooms.find(r=>r.number===at.room.number)??currentRoom;
   currentInfo();
  }
 }
 const meta=document.documentElement.dataset;
 const room=at?.room,changed=meta.room!==(room?.number||'')||prior!==name;
 meta.building=name;meta.storey=name?String(nearLevel):'';meta.area=at?.area||'室外';meta.room=room?.number||'';
 meta.wings=String(stream?.count??0);
 $('walkEnter').textContent='楼层图';
 $('where').textContent=at?name+' · '+nearLevel+'F '+(room?room.number+' '+room.title:at.area):name?name+' 附近':'校园漫游';
 $('walkEnter').hidden=!name;
 if(changed||camera.position.distanceTo(light.target.position)>38)configureLight();
}

function toWalk(){
 if(!ready)return;
 if(level){enterRoom(currentRoom);return}
 if(walk){overview();return}
 stopTour();jump=null;keys.clear();
 if(flat)orbit();
 startWalking();stream.hide();
 const destination=chosen?.name??'石门校门';
 const safe=landing(nav,chosen);
 if(!safe){tip('附近没有可落脚的位置');return}
 clearFocus();walk=true;manual=true;controls.enabled=false;mode('walk');
 persp.fov=mobile()?78:65;persp.near=.047;persp.far=1160;persp.updateProjectionMatrix();
 walker.copy(safe.eye);camera.position.copy(walker);az=safe.az;pit=safe.pit;
 stream.update(walker,true);
 setLocation(destination,0,'',false,true);configureLight();nearby();setEye();
 tip(mobile()?'按住方向键行走，可直接走进房间':'WASD 走进楼内 · 拖动转身 · Shift 加速 · F 看楼层图',3650);
}
function setEye(){
 const dir=new V(-Math.sin(az)*Math.cos(pit),Math.sin(pit),-Math.cos(az)*Math.cos(pit));
 camera.lookAt(camera.position.clone().add(dir));request();
}
function step(dt){
 const f=Number(keys.has('KeyW')||keys.has('ArrowUp'))-Number(keys.has('KeyS')||keys.has('ArrowDown'));
 const s=Number(keys.has('KeyD')||keys.has('ArrowRight'))-Number(keys.has('KeyA')||keys.has('ArrowLeft'));
 if(!s&&!f)return;
 const indoor=!!stream?.location;
 const scale=dt*(keys.has('ShiftLeft')?(indoor?3.64:7.38):(indoor?1.873:3.568))/Math.hypot(s,f);
 go((-Math.sin(az)*f+Math.cos(az)*s)*scale,(-Math.cos(az)*f-Math.sin(az)*s)*scale);
 setEye();
}
function draw(now){
 scheduled=0;if(!ready)return;
 const dt=clamp((now-lastTime)/1000,.001,.079);
 if(jump)animatePose(now);
 if(guide&&!guide.paused)advanceGuide(clamp((now-lastTime)/1000,.001,.18));
 if(walk&&keys.size)step(dt);
 const easing=walk&&Math.abs(camera.position.y-walker.y)>.0007;
 if(easing){
  camera.position.y=media.matches?walker.y:T.MathUtils.damp(camera.position.y,walker.y,18,Math.max(dt,.004));
  setEye();
 }
 const gateMotion=gates.tick(dt,walk?walker:undefined);
 if(gateMotion){renderer.shadowMap.needsUpdate=true;updateGateUI();request()}
 if(change||jump){
  if(!walk&&!flat){
    if(!level&&!jump)clipOrbit(camera.position,controls.target);
   const r=camera.position.distanceTo(controls.target);
   // The previous near plane advanced through the foreground on every zoom.
   persp.near=clamp(r*.00164,.044,2);persp.far=Math.max(1040,r+857);
   persp.updateProjectionMatrix();
  }
  camera.updateMatrixWorld();
  if(!level||walk){
   const skyVisible=walk||!flat&&chosen&&controls.getPolarAngle()>1.265;
   scene.background=skyVisible?(!golden&&clouds||scene.environment):null;
  }
  if(structureLOD.update(camera,walk,!!level&&!walk))renderer.shadowMap.needsUpdate=true;
  if(raw.scene.visible&&vegetation.visible)plantLOD.update(camera,!!jump);
  renderer.render(scene,camera);drawTraces();labels();change=false;
  const html=document.documentElement;
  html.dataset.draws=renderer.info.render.calls;
  html.dataset.triangles=renderer.info.render.triangles;
  html.dataset.frames=renderer.info.render.frame;
  if(walk)html.dataset.eye=camera.position.toArray().map(n=>n.toFixed(2)).join(',');
 }
 lastTime=now;
 if(jump||walk&&keys.size||gateMotion||easing||guide&&!guide.paused)drawSoon();
}

function zoom(k){
 if(!ready)return;
 stopTour();endGuide();jump=null;manual=true;
 if(walk){const jump=(k>1?1:-1)*(level?.492:1.269);go(-Math.sin(az)*jump,-Math.cos(az)*jump)}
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
 if(!rayMode||!tracer?.hasImage)renderer.render(scene,camera);
 const cnv=renderer.domElement,off=document.createElement('canvas');off.width=cnv.width;off.height=cnv.height;
 const g=off.getContext('2d');g.fillStyle=golden?'#f0e9dc':'#edf1ed';g.fillRect(0,0,cnv.width,cnv.height);g.drawImage(cnv,0,0);
 g.textAlign='right';g.fillStyle='#244b42';g.font='12px sans-serif';
 g.fillText('石门中学 · 黄岐本部　|　参考模型　© OpenStreetMap 贡献者',off.width-18,off.height-16);
 off.toBlob(b=>{
  const a=document.createElement('a');a.href=URL.createObjectURL(b);a.download='黄岐本部_'+(chosen?.name||(flat?'总平面':walk?'漫游':'鸟瞰'))+'.png';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),3000);
 });
}
function pickScene(e,click=false){
 if(!ready)return;
 const r=renderer.domElement.getBoundingClientRect();
 ray.setFromCamera(new T.Vector2(((e.clientX-r.left)/r.width)*2-1,1-2*(e.clientY-r.top)/r.height),camera);
 if(level&&!walk){
  const pt=new V();
  if(ray.ray.intersectPlane(new T.Plane(new V(0,1,0),-level.level.elevation),pt)){
   const room=level.roomAt(pt);if(room)enterRoom(room)
  }
  return;
 }
 const hit=ray.intersectObjects(hitObjects,false)[0];if(!hit)return;
 if(click){
  const name=hit.object.userData.owner;
  if(!name)return;
  if(hit.object.name.startsWith('铁门')||hit.object.parent?.name.startsWith('铁门')){
   gates.wanted=!gates.wanted;updateGateUI();request();return;
  }
  if(!walk&&buildings[name]&&(chosen?.name===name||flat)){showFloor(name,1);return}
  if(!walk)selectPOI(byName(name));
  return;
 }
 stopTour();manual=true;clearFocus();
 if(walk){
  const dx=hit.point.x-camera.position.x,dz=hit.point.z-camera.position.z;
  const factor=Math.min(1,12/Math.max(.01,Math.hypot(dx,dz)));go(dx*factor,dz*factor);setEye();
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
 let singleClickTimer;
 cnv.addEventListener('dblclick',e=>{clearTimeout(singleClickTimer);pickScene(e)});
 cnv.addEventListener('pointerup',e=>{
  if(e.button===0&&dragStart&&Math.hypot(e.clientX-dragStart[0],e.clientY-dragStart[1])<4){
   clearTimeout(singleClickTimer);singleClickTimer=setTimeout(()=>pickScene(e,true),192);
  }
  dragStart=null;
 });
 cnv.addEventListener('pointerdown',e=>{
  endGuide();
  dragStart=e.isPrimary?[e.clientX,e.clientY]:null;
  if(walk){lastDrag=[e.clientX,e.clientY];cnv.setPointerCapture(e.pointerId)}
  if(tour>=0)stopTour();
 });
 cnv.addEventListener('pointermove',e=>{
  if(dragStart&&Math.hypot(e.clientX-dragStart[0],e.clientY-dragStart[1])>4)dragStart=null;
  if(!lastDrag||!walk)return;
  az-=(e.clientX-lastDrag[0])*.00426;pit=clamp(pit-(e.clientY-lastDrag[1])*.00426,-1.501,1.501);
  lastDrag=[e.clientX,e.clientY];setEye();
 });
 for(const k of ['pointerup','pointercancel','lostpointercapture'])cnv.addEventListener(k,()=>lastDrag=null);
 cnv.addEventListener('wheel',e=>{if(walk){e.preventDefault();zoom(e.deltaY>0?.78:1.3)}},{passive:false});
 cnv.addEventListener('webglcontextlost',e=>{e.preventDefault();stopTracing();tip('图形设备已暂停，恢复后将重新显示。',5000)});
 cnv.addEventListener('webglcontextrestored',()=>{renderer.shadowMap.needsUpdate=true;request()});
 for(const btn of $('walkpad').children){
  btn.onpointerdown=e=>{btn.setPointerCapture(e.pointerId);keys.add(btn.dataset.key);drawSoon()};
  btn.onlostpointercapture=btn.onpointerup=btn.onpointercancel=()=>keys.delete(btn.dataset.key);
 }
 $('menu').onclick=()=>fold(false);$('fold').onclick=()=>fold(true);
 $('toggleRay').onclick=()=>rayMode?stopTracing():startTracing();
 $('stopRay').onclick=stopTracing;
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
 $('dismiss').onclick=()=>{stopTour();clearFocus();setLocation();manual=true};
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
  if(['INPUT','SELECT'].includes(e.target.tagName)||$('about').open||e.ctrlKey||e.metaKey||e.altKey)return;
  const id=e.code;
  if(walk&&['KeyW','KeyS','KeyA','KeyD','ShiftLeft','ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].includes(id)){
   endGuide();
   if(!keys.size)lastTime=performance.now();
   keys.add(id);drawSoon();e.preventDefault();return
  }
  if(e.repeat)return;
  if(id==='Escape'){
   if(guide){endGuide();return}
   if(level){if(walk)fitLevel();else $('outdoors').click()}
   else if(tour>=0)stopTour();
   else if(chosen)clearFocus();
   else if(walk||flat)overview();
   else if(mobile())fold(true);
   return
  }
  if(id==='KeyH')overview();
  if(id==='KeyM')flat?overview():flatHome();
  if(id==='KeyL')$('toggleLabels').click();
  if(id==='KeyT')$('toggleTrees').click();
  if(id==='KeyR')$('toggleRay').click();
  if(id==='KeyF'&&walk&&buildingNear&&!level)showFloor(buildingNear,nearLevel);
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

