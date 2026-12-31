import {doorHeight,type Room,type Floor} from './plans'
import {LevelBuilder,type SurfaceMap} from './interior-kit'
import {teaching} from './furnishings'
import {living} from './living'
import {venue} from './venues'
import {finishPassages} from './wayfinding'
export {LevelBuilder} from './interior-kit'

const white='#f4f3ea',trim='#697e79'
function finishRoom(b:LevelBuilder,r:Room,section:boolean){
 const w=r.width,d=r.depth,h=r.height,D=d/2
 const hall=['gym','pool'].includes(r.type)
 const loft=['loft','bunk'].includes(r.type)
 const study=['library','studio','music','discussion'].includes(r.type)
 const wood=study||r.type==='gym'||r.type==='home'
 const tone=wood?'#dcbd92':r.type==='pool'?'#dae7ea':loft?'#efe5cd':'#e8e4d7'
 // Wall apertures, stair voids and gallery railings are always in the
 // physical model. A separately exported floor also needs its own soffit.
 if(r.type!=='foyer'){
  b.panel(0,.002,0,w-.192,.014,d-.215,tone,wood?'wood':'floor',wood?3.28:6.728)
  b.sign(r.number+'  '+r.title,0,doorHeight(r)+.269,D+.024,Math.min(w*.576,2.026),.279)
 }
 b.ceiling=true
 if(section)b.box(0,h+.013,r.corridor/2,w,.156,d+r.corridor,hall&&r.type==='pool'?'#cbdcde':white)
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
export function assembleLayout(floor:Floor,pbr:SurfaceMap=new Map(),section=false){
 const b=new LevelBuilder(floor,pbr)
 const finished=new Set<number>()
 for(const r of floor.rooms){
  if(!finished.has(r.block)){
   finishPassages(b,r)
   finished.add(r.block)
  }
  b.setRoom(r)
  finishRoom(b,r,section)
  if(r.type==='foyer')continue
  if(['lab','computer','classroom','library','studio','debate','discussion'].includes(r.type))teaching(b,r)
  else if(['loft','bunk','staff','canteen','special','home','office','guard','reception'].includes(r.type))living(b,r)
  else venue(b,r)
 }
 return b
}
