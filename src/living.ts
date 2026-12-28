import {LevelBuilder} from './interior-kit'
import type {Room} from './plans'
import {chair,plant,table,monitor,bookstack} from './furnishings'
const cream='#f8f8ee',metal='#c3cbc5',ochre='#e0ac4b',oak='#ca9f6d',slate='#415956'
function studentRoom(b:LevelBuilder,r:Room){
 const w=r.width,d=r.depth,W=w/2,D=d/2,wet=-D+2.036,bed=1.961
 const eight=r.type==='bunk'
 const gap=.396,span=bed*2+gap
 const end=wet+.819+span
 // White steel frame, paired workstations and book ledges as in the 2024 interior reference.
 for(const s of [-1,1]){
  const x=(W-.632)*s
  for(let i=0;i<2;i++){
   const z=end-bed*.5-(gap+bed)*i
   b.obstacle(x,z,1.068,bed)
   for(const t of [-1,1])for(const k of [-1,1])b.post(x+t*.489,0,z+k*.947,.033,2.141,metal)
   b.box(x,1.688,z,1.061,.087,bed,cream)
   b.box(x,1.775,z,.954,.093,1.851,'#a0bfb8','cloth')
   b.box(x,1.866,z-.698,.717,.096,.368,'#d8ece8','cloth')
   b.box(x-s*.512,2.067,z-.126,.039,.045,1.48,metal,'iron')
   for(const k of [-1,1])b.post(x-s*.512,1.751,z-.126+k*.725,.022,.353,metal)
   for(let k=0;k<7;k++)b.box(x,1.642,z+(k-3)*.277,1.011,.046,.047,metal)
   if(i===1){
    b.box(x,.345,z,1.047,.095,bed,cream)
    b.box(x,.435,z,.967,.074,1.874,'#96b8ba','cloth')
    b.box(x,.511,z-.673,.694,.089,.344,'#f5f7ef','cloth')
   }else if(eight){
    b.box(x,.345,z,1.047,.095,bed,cream)
    b.box(x,.439,z,.96,.084,1.877,'#9aafcb','cloth')
    b.box(x,.521,z-.675,.715,.093,.336,cream,'cloth')
   }else{
    table(b,x+s*.112,z,.798,1.858,'#f8f4e9')
    for(let j=0;j<2;j++)b.box(x+s*.292,1.202+j*.344,z,.358,.043,1.865,cream)
    for(const j of [-1,0,1]){
     const zz=z+j*.609
     chair(b,x-s*.625,zz,ochre,s*Math.PI/2)
     b.box(x+s*.312,1.237,zz-.272,.318,.354,.027,cream)
     bookstack(b,x+s*.266,1.245,zz,3,Math.abs(j+2*s))
    }
    plant(b,x+s*.209,z-.428,.771)
   }
  }
  const steps=end-bed-gap*.5
  for(let i=0;i<6;i++)b.box(x+s*(i-2.5)*.168,0,steps,.168,(i+1)*.274,gap-.009,'#dfdfd4','paint',true)
  const free=D-end-(eight?1.56:.238)
  if(free>.484){
   b.box(s*(W-.396),0,end+free/2+.076,.552,2.119,free,'#dedbd1','paint',true)
   for(let j=0;j<3;j++){
    const z=end+.092+free*(j+.5)/3
    b.box(s*(W-.681),.091,z,.026,1.965,free*.306,cream)
    b.box(s*(W-.713),.91,z,.031,.217,.046,slate)
   }
  }
 }
 if(r.type==='bunk'){
  for(const k of [-1,1]){
   const z=D-.527,x=k*(W+.672)/2
   table(b,x,z,W-.944,.61)
   chair(b,x,z-.511,ochre,Math.PI)
  }
 }
 // Split inner balcony, twin doors with louvres, sink and wall mounted air conditioner.
 b.box(0,.004,-D+.997,w-.211,.028,1.896,'#c6d9d6','stone')
 const stall=Math.min(1.26,(w-1.4)/2)
 for(const k of [-1,1]){
  const x=k*(W-stall-.123)
  b.box(x,0,-D+.848,.093,2.265,1.523,'#e0e6e1','paint',true)
  b.box(k*(W-.135-stall/2),0,-D+1.619,stall-.058,2.222,.065,'#e2ebe7','paint',true)
  b.box(k*(W-.135-stall/2),1.497,-D+1.659,stall-.202,.529,.013,'#b4c7c8','window')
  b.box(k*(W-.135-stall/2),.205,-D+1.663,stall-.21,.244,.012,'#9ca6a2')
  b.post(k*(W-stall*.5),.18,-D+.801,.163,.361,cream,'paint')
  b.box(k*(W-.352),.132,wet,.451,2.627,.117,'#d4dfdc','paint',true)
 }
 b.box(0,.155,-D+.436,.964,.684,.531,'#bdd3cb','paint',true)
 b.box(0,.831,-D+.442,1.072,.064,.638,cream,'stone')
 b.oval(0,.894,-D+.475,.658,.024,.351,'#a6c2c6')
 b.post(0,.887,-D+.243,.028,.216,metal)
 b.box(0,1.08,-D+.318,.043,.043,.186,metal)
 b.box(0,2.237,wet-.156,w-.213,r.height-2.228,.106,'#f5f3e9','stucco')
 for(const s of [-1,1]){
  b.box(s*(W-.659),2.294,wet-.091,.872,.389,.031,'#abc6c7','window')
  b.box(s*(W-.659),2.297,wet-.065,.049,.402,.033,metal)
 }
 b.box(0,2.494,wet+.051,1.301,.328,.315,cream)
 b.box(0,2.542,wet+.215,1.119,.046,.014,slate)
 b.box(-W+.145,1.363,D-.646,.131,.327,.226,cream)
 b.box(-W+.216,1.386,D-.665,.081,.279,.071,slate)
}
function dining(b:LevelBuilder,r:Room){
 const w=r.width,d=r.depth
 const count=r.type==='canteen'?15:r.type==='staff'?10:7
 const span=(w-3)/count,back=-d/2
 b.box(0,0,back+1.39,w-.37,3.52,2.462,'#a7b8aa','paint',true)
 for(let i=0;i<count;i++){
  const x=(i+.5-count*.5)*span
  b.box(x,.95,back+2.638,span-.245,1.336,.072,'#50645e')
  b.box(x,.023,back+2.887,span-.12,.91,.72,'#ddd9c9','stone',true)
  b.box(x,.934,back+2.907,span-.07,.063,.841,'#faf6e5')
  b.box(x,1.479,back+2.933,span-.32,.069,.58,'#b8d0d1','window')
  b.sign(String(i+1).padStart(2,'0')+'  '+(r.type==='special'?['自选','面点','小炒'][i%3]:'取餐口'),x,2.619,back+2.646,span-.152,.471,'#fff9e6',i%2?'#20665e':'#94513a')
  for(const u of [-1,0,1])b.box(x+u*.52,1.005,back+2.857,.437,.105,.329,'#cbd2ce','iron')
 }
 const nx=2*Math.floor((w-3)/6.4),nz=Math.floor((d-8.73)/2.709)
 for(let i=0;i<nx;i++)for(let j=0;j<nz;j++){
  const x=(i+.5-nx/2)*(w-3)/nx,z=back+6.7+j*2.689
  if((i%5===0&&j%3===1)){
   b.box(x,0,z,.493,r.height,.493,cream,'stucco',true)
   b.box(x,0,z,.528,.641,.528,'#856342')
   continue
  }
  table(b,x,z,1.719,.814,'#dda974')
  for(const s of [-1,1]){
   b.box(x,.421,z+s*.718,1.646,.076,.327,'#c08951','wood',true)
   for(const u of [-.576,.576])b.box(x+u,0,z+s*.718,.089,.423,.167,slate,'iron')
  }
  if((j*3+i)%7===3)b.box(x,.77,z,.218,.13,.145,cream)
 }
}
function residence(b:LevelBuilder,r:Room){
 const w=r.width,d=r.depth
 const x=-w/2+1.213,z=-d/2+1.584
 b.box(x,.047,z,1.792,.348,2.24,oak,'wood',true)
 b.box(x,.395,z,1.77,.172,2.147,'#e6e3d9','cloth')
 b.box(x,.567,z+.361,1.762,.156,1.401,'#7eaba2','cloth')
 for(const s of [-.433,.433])b.oval(x+s,.645,z-.736,.677,.211,.416,cream,'cloth')
 b.box(w*.5-.546,0,-d/2+1.719,.748,2.301,2.68,'#b78c63','wood',true)
 b.box(-w/2+.519,.041,d*.207,.821,.425,2.573,'#87a298','cloth',true)
 b.box(-w/2+.232,.443,d*.207,.269,.481,2.573,'#759289','cloth')
 table(b,w*.5-.726,d*.134,.911,1.96)
 monitor(b,w*.5-.551,d*.134,.77,Math.PI/2)
 chair(b,w*.5-1.539,d*.134,ochre,Math.PI/2)
 plant(b,-w*.39,d*.382)
}
function office(b:LevelBuilder,r:Room){
 const w=r.width,d=r.depth
 const count=d<6?1:Math.max(1,Math.min(4,Math.floor((d-1.92)/2.54)))
 for(let j=0;j<count;j++)for(const s of [-1,1]){
  const x=s*w*.252,z=(j-(count-1)*.5)*2.476-.349
  table(b,x,z,Math.min(1.765,w/2-.743),.8,'#c7aa82')
  monitor(b,x,z-.155)
  chair(b,x,z+.614,'#546971')
  bookstack(b,x+.404,.769,z,3,j)
 }
 if(d>5.2)for(const s of [-1,1]){
  b.box(w*.254*s,0,-d*.5+.354,w*.316,1.957,.486,'#d8dfd9','paint',true)
  b.box(w*.254*s,1.051,-d*.5+.615,w*.296,.801,.029,'#94a7a7','window')
 }
 plant(b,-w/2+.476,-d/2+.596)
}
export function living(b:LevelBuilder,r:Room){
 switch(r.type){
  case 'loft':case 'bunk':return studentRoom(b,r)
  case 'staff':case 'canteen':case 'special':return dining(b,r)
  case 'home':return residence(b,r)
  case 'office':case 'guard':case 'reception':return office(b,r)
 }
}
