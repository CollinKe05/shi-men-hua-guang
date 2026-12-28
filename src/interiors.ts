import {doorWidth,doorHeight,type Room,type Floor} from './plans'
import {LevelBuilder,type SurfaceMap} from './interior-kit'
import {teaching} from './furnishings'
import {living} from './living'
import {venue} from './venues'
import {finishPassages} from './wayfinding'
export {LevelBuilder} from './interior-kit'

const white='#f4f3ea',trim='#697e79',rail='#b5c1ba',low='#d4decf'
function shell(b:LevelBuilder,r:Room){
 const w=r.width,d=r.depth,h=r.height,W=w/2,D=d/2,pass=r.corridor
 const industrial=['lab','computer','service','storage'].includes(r.type)
 const hall=['gym','pool'].includes(r.type)
 const loft=['loft','bunk'].includes(r.type)
 const study=['library','studio','music','discussion'].includes(r.type)
 const solid=['model','gallery','lobby','foyer','debate','discussion','studio','golf','music','activity','storage','service'].includes(r.type)
 const wood=study||r.type==='gym'||r.type==='home'
 const tone=wood?'#dcbd92':r.type==='pool'?'#dae7ea':loft?'#efe5cd':'#e8e4d7'
 const door=doorWidth(r),dh=doorHeight(r)
 if(b.world){
  // The GLB already contains the structure. In a streamed wing add just
  // the finish, lighting, furnishings and door plates, never a second facade.
  if(r.type!=='foyer')b.panel(0,.002,0,w-.192,.014,d-.215,tone,wood?'wood':'floor',wood?3.28:6.728)
 }else{
 b.panel(0,-.151,pass/2,w-.012,.164,d+pass-.012,tone,wood?'wood':'floor',wood?3.28:6.728)
 // Side walls remain separate across adjacent rooms to give each shell its own finish.
 for(const k of [-1,1]){
  const x=k*(W-.057)
  b.box(x,.012,0,.101,h,d-.164,white,'stucco',true)
  b.box(x-k*.061,.021,0,.025,.123,d-.197,trim)
  if(!loft&&!hall)b.box(x-k*.052,.142,0,.01,.632,d-.183,low)
 }
 if(solid){
  b.box(0,.01,-D+.057,w-.017,h,.104,white,'stucco',true)
 }else{
  const sill=loft?1.202:hall?1.46:.914,top=h-(hall?1.211:.539)
  b.box(0,.013,-D+.063,w-.013,sill,.112,low,'stucco',true)
  b.box(0,sill,-D+.091,w-.113,.066,.181,'#d8cfbc','stone')
  b.box(0,top,-D+.063,w-.019,h-top,.11,white,'stucco')
  const n=Math.max(1,Math.round(w/3.095)),stride=(w-.29)/n
  for(let i=0;i<n;i++){
   const x=(i+.5-n/2)*stride
   b.box(x,sill+.067,-D+.044,stride-.15,top-sill-.071,.04,hall?'#80b6cb':'#c5dedd','window')
   b.box(x,top-.426,-D+.083,stride-.06,.041,.072,trim)
   for(const k of [-1,1]){
     b.box(x+stride*k/6,sill+.058,-D+.075,.057,top-sill-.057,.071,trim)
     b.box(x+(stride-.124)*k/2,sill+.053,-D+.083,.128,top-sill-.051,.114,white)
   }
   if(!loft&&!hall&&!industrial&&w>6){
    for(let j=0;j<4;j++)b.box(x-stride/2+.165+j*.071,.553,-D+.214+.034*(j%2),.084,top-.465,.086,j%2?'#b6beb5':'#9aa69d','cloth')
   }
  }
 }
 // Real openings, not a closed wall with a painted door.
 for(const k of [-1,1]){
  const x=k*(W+door/2)*.5,sw=W-door/2-.009
  b.box(x,.013,D-.056,sw,h,.099,white,'stucco',true)
  b.box(x,.016,D-.111,sw,.168,.019,trim)
  b.box(k*(door/2+.048),.013,D-.077,.101,dh,.164,trim,'iron',true)
  if(sw>1.93&&pass>1){
   b.box(x,1.126,D+.004,sw-.477,.966,.019,trim)
   b.box(x,1.169,D+.017,sw-.61,.879,.014,'#a4b7af','window')
   b.box(x,1.169,D+.032,.055,.879,.035,rail)
  }
 }
 b.box(0,dh,D-.056,door+.09,h-dh,.104,white)
 b.box(0,dh,D-.077,door+.191,.119,.167,trim)
 if(pass>0){
  const z=D+pass-.116
  b.box(0,.026,z,w-.013,.572,.163,low,'paint',true)
  b.box(0,.597,z,w-.012,.083,.196,white)
  b.box(0,1.048,z,w-.014,.069,.071,trim,'iron')
  const n=Math.ceil(w/.474)
  for(let i=0;i<n;i++)b.post(-W+(i+.5)*w/n,.661,z,.019,.39,trim)
  b.box(W-.221,.017,z-.145,.333,h,.321,white,'stucco',true)
  for(const k of [-1,1]){
   if(Math.abs(r.offset+W*k)>r.wing.width/2-.05)b.box(k*(W-.053),.014,D+pass*.5,.093,1.061,pass-.058,low,'paint',true)
  }
  if(loft&&r.offset< -r.wing.width/2+w*.61){
   b.box(-W+.54,.014,D+.342,.576,1.498,.516,'#bac9ce','paint',true)
   b.box(-W+.54,.806,D+.603,.415,.432,.01,'#42616a')
  }
 }
 }
 if(!b.world||r.type!=='foyer')b.sign(r.number+'  '+r.title,0,dh+.269,D+.024,Math.min(w*.576,2.026),.279)
 // Separate ceiling batch for cutaways and in-room navigation.
 b.ceiling=true
 if(!b.world)b.box(0,h,pass/2,w-.012,.153,d+pass-.015,hall&&r.type==='pool'?'#91c2d9':white)
 const slats=study||r.type==='staff'
 if(slats){
  const n=Math.min(110,Math.ceil(w/.203))
  for(let i=0;i<n;i++)b.box((i+.5-n/2)*w/n,h-.134,0,Math.min(.144,w/n*.76),.136,d-.187,'#ac7449','wood')
 }
 const nx=Math.max(1,Math.floor(w/(hall?6:3.118))),nz=Math.max(1,Math.floor(d/(hall?5:3.873)))
 for(let i=0;i<nx;i++){
  const x=(i+.5-nx/2)*w/nx
  if(hall)b.box(x,h-.439,0,.478,.442,d-.111,r.type==='pool'?'#8cb9d4':white)
  for(let j=0;j<nz;j++){
   const z=(j+.5-nz/2)*d/nz,y=h-(hall?.572:.218)
   if(study||hall){
    b.post(x,y,z,.013,h-y+.016,'#77766a')
    b.post(x,y-.215,z,.33,.22,'#9b734b','wood')
    b.post(x,y-.242,z,.319,.028,'#fbefd1','lamp')
   }else{
    for(const s of [-1,1])b.post(x+s*Math.min(.551,w/nx*.22),y+.049,z,.009,h-y-.031,trim)
    b.box(x,y,z,Math.min(1.56,w/nx*.68),.056,.239,white)
    b.box(x,y-.017,z,Math.min(1.517,w/nx*.64),.022,.201,'#fffbee','lamp')
   }
  }
 }
 if(loft||r.type==='classroom'){
  const count=loft?1:2
  for(let i=0;i<count;i++){
   const x=loft?0:(i-.5)*w*.447
   b.post(x,h-.465,0,.033,.483,trim)
   b.post(x,h-.568,0,.149,.127,white)
   for(let j=0;j<3;j++){
    const a=j*Math.PI*2/3
    b.box(x+.408*Math.cos(a),h-.497,.408*Math.sin(a),.589,.034,.146,'#c0cac3','iron',false,a)
   }
  }
 }
 b.ceiling=false
}
export function assembleLayout(floor:Floor,pbr:SurfaceMap=new Map(),world=false){
 const b=new LevelBuilder(floor,pbr,world)
 const finished=new Set<number>()
 for(const r of floor.rooms){
  if(world&&!finished.has(r.block)){
   finishPassages(b,r)
   finished.add(r.block)
  }
  b.setRoom(r)
  shell(b,r)
  if(b.world&&r.type==='foyer')continue
  if(['lab','computer','classroom','library','studio','debate','discussion'].includes(r.type))teaching(b,r)
  else if(['loft','bunk','staff','canteen','special','home','office','guard','reception'].includes(r.type))living(b,r)
  else venue(b,r)
 }
 return b
}
export function buildFloor(floor:Floor,pbr:SurfaceMap=new Map()){
 const b=assembleLayout(floor,pbr)
 b.finish()
 return b
}
