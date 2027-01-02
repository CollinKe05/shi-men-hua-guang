// Lay out illustrative curbside furniture on the *decoded* street mesh.
// Never project onto a roof, drive lane, crossing, stair, water or campus path.
import {readFile,writeFile} from 'node:fs/promises'
import {campus,source} from '../tests/scene.mjs'

const {nav}=await campus({includeCurb:false})
const {streetKit}=await source("export {streetKit} from './src/curb-kit.ts'")
const {axes}=JSON.parse(await readFile('model/streets.json','utf8'))
const {points,links,streetStart}=JSON.parse(await readFile('model/directions.json','utf8'))
const runs=[]
for(let i=streetStart;i<points.length;i++)runs.push([points[i],points[points[i][0]]])
for(const [i,j] of links)if(i>=streetStart||j>=streetStart)runs.push([points[i],points[j]])
function separation(x,z,ax,az,bx,bz){
 const u=bx-ax,v=bz-az
 const t=Math.max(0,Math.min(1,((x-ax)*u+(z-az)*v)/(u*u+v*v||1)))
 return Math.hypot(x-ax-t*u,z-az-t*v)
}
const streets=axes.flatMap((axis,id)=>axis.path.slice(1).map(([bx,bz],i)=>{
 const [ax,az]=axis.path[i]
 return {ax,az,bx,bz,id,r:axis.width*.5}
}))
// Wide clearances for gate approaches, the elevated passage, the quay,
// entrances to the garden and the ends of the bridge.
const approaches=[[160,-241,22],[-114,90.6,19],[-161,-48,14],[211.5,89,31],
 [76,197,21],[-163,90.6,14],[212,200,13],[220,-2,17],[127,-295,17]]
const shapes=streetKit.map(([,make])=>{
 const g=make(),b=g.boundingBox
 const w=Math.max(Math.abs(b.min.x),b.max.x),d=Math.max(Math.abs(b.min.z),b.max.z)
 g.dispose()
 return {w,d,r:Math.hypot(w,d)}
})
const spots=[],counts={}
let seed=41675
function rand(){seed=Math.imul(seed,1664525)+1013904223>>>0;return seed/4294967296}
const round=v=>Math.round(v*10000)/10000
function attempt(kind,x,z,yaw,road){
 const {w,d,r}=shapes[kind]
 if(approaches.some(([a,b,v])=>Math.hypot(a-x,b-z)<v))return
 if(streets.some(s=>s.id!==road&&separation(x,z,s.ax,s.az,s.bx,s.bz)<s.r+3.7))return
 if(runs.some(([[,a,b],[,c,f]])=>separation(x,z,a,b,c,f)<r+1.04))return
 if(spots.some(([k,a,b])=>Math.hypot(a-x,b-z)<shapes[k].r+r+.29))return
 const h=nav.floorAt(x,z,.09)
 if(h===null||Math.min(Math.abs(h-.061),Math.abs(h-.068))>.0015)return
 const u=Math.cos(yaw),v=Math.sin(yaw)
 for(const i of [-1,-.5,0,.5,1])for(const j of [-1,0,1]){
  const a=x+i*(w+.061)*u-j*(d+.062)*v,b=z+i*(w+.061)*v+j*(d+.062)*u
  const y=nav.floorAt(a,b,h)
  if(y===null||Math.abs(y-h)>.0015)return
 }
 spots.push([kind,round(x),round(z),round(h),round(yaw)])
 const name=streetKit[kind][0]
 counts[name]=(counts[name]||0)+1
}
for(const {ax,az,bx,bz,id,r} of streets){
 const length=Math.hypot(bx-ax,bz-az)
 const u=(bx-ax)/length,v=(bz-az)/length,a=Math.atan2(v,u)
 for(const s of [-1,1]){
  for(let t=5+rand()*6;t<length-4;t+=8+rand()*13){
   // Leave clear space outside the curb even for angled handlebars.
   const k=s*(r+1.112+rand()*.108),x=ax+t*u-k*v,z=az+t*v+k*u
   if(x< -355||x>340||z< -345||z>315)continue
   const choice=rand()
   if(choice<.52){
    const qty=rand()<.69?2:1
    for(let j=0;j<qty;j++){
     const shift=(j-(qty-1)/2)*2.438
     const direction=a+(rand()>.5?Math.PI:0)+(rand()-.5)*.31
     attempt(Math.floor(rand()*4),x+shift*u,z+shift*v,direction,id)
    }
   }else attempt(choice<.67?4:choice<.88?5:6,x,z,a+(s>0?Math.PI:0),id)
  }
 }
}
// Only build curbs where a pavement and an asphalt edge are both present.
// The first and last metre of each uninterrupted span taper to road level.
const edges=[]
for(const {ax,az,bx,bz,id,r} of streets){
 const length=Math.hypot(bx-ax,bz-az),u=(bx-ax)/length,v=(bz-az)/length
 for(const s of [-1,1]){
  const at=t=>[ax+u*t-v*s*(r+.039),az+v*t+u*s*(r+.039)]
  let start=-1
  for(let t=.5;t<length+1;t+=.5){
   const [x,z]=at(t)
   let valid=t<length-.45&&Math.abs(x)<360&&z> -355&&z<315
   if(valid&&approaches.some(([a,b,w])=>Math.hypot(x-a,z-b)<w*.73))valid=false
   if(valid&&streets.some(q=>q.id!==id&&separation(x,z,q.ax,q.az,q.bx,q.bz)<q.r+1.85))valid=false
   if(valid&&runs.some(([[,a,b],[,c,f]])=>separation(x,z,a,b,c,f)<1.64))valid=false
   if(valid){
    const inner=nav.floorAt(x+.164*v*s,z-.164*u*s,.07)
    const outer=nav.floorAt(x-.265*v*s,z+.265*u*s,.07)
    valid=inner!==null&&outer!==null&&inner>.071&&inner<.074&&outer>.059&&outer<.069
   }
   if(valid&&start<0)start=t
   if(!valid&&start>=0){
    const end=t-.5
    if(end-start>=3.5)edges.push([...at(s>0?start:end),...at(s>0?end:start)].map(round))
    start=-1
   }
  }
 }
}
if(spots.length<150||edges.length<30)throw Error('街边有效位置过少，请检查道路高度与可通行面')
await writeFile('model/curbside.json',JSON.stringify({spots,edges})+'\n')
console.log('逐项核对人行道高度和街道净空',spots.length,counts,'路沿',edges.length)
