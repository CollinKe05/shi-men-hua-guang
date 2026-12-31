import {buildings,type Room} from './plans'
import {LevelBuilder} from './interior-kit'
import {plant,table,chair} from './furnishings'
const white='#fff8e6',blue='#3977b6',wine='#992936',walnut='#714734'
function museum(b:LevelBuilder,r:Room){
 const W=r.width/2,D=r.depth/2
 b.sign('石 门 中 学　校 史 馆',0,3.04,-D+.158,5.614,.747,'#775b2f','#fff2d8')
 for(const s of [-1,1]){
  for(let i=0;i<5;i++){
   const z=(i-2)*2.708
   b.box(s*(W-.25),.38,z,.227,2.453,2.654,'#d7c9af','wood',true)
   b.box(s*(W-.383),.482,z,.082,2.223,2.604,white)
   b.sign(['创　校','复　校','弘　毅','求　真','华　光'][i],s*(W-.435),2.413,z,2.069,.319,'#6a382b','#ece1c7',s*Math.PI/2)
   for(let j=0;j<4;j++){
    const zz=z+(j%2-.5)*1.198,y=.748+Math.floor(j/2)*.771
    b.box(s*(W-.437),y,zz,.022,.544,1.087,['#81897b','#938879','#899697','#97865e'][(i+j)%4])
    for(let k=0;k<5;k++)b.box(s*(W-.46),y+.102,zz+(k-2)*.187,.022,.156+((i+j+k)%3)*.095,.136,'#c9c3ab')
    b.box(s*(W-.449),y-.071,zz,.015,.019,.943,'#9b8b72')
   }
  }
  for(let j=0;j<3;j++){
   const z=(j-1)*3.78
   b.box(s*5.91,0,z,1.026,.864,2.771,'#eadfc8','paint',true)
   b.box(s*5.91,.866,z,1.133,.065,2.949,walnut,'wood')
   b.box(s*5.91,.934,z,.754,.022,2.333,'#e5c998')
   for(const a of [-1,1])for(const k of [-1,1])b.post(s*5.91+a*.51,.927,z+k*1.38,.014,.286,'#acb4a7')
   b.box(s*5.91,1.211,z,1.111,.012,2.816,'#acc5bd','window')
  }
 }
 if(r.type==='model'){
  b.box(0,0,0,4.433,.881,5.952,'#e7dfc9','paint',true)
  b.box(0,.881,0,4.682,.145,6.132,walnut,'wood')
  b.box(0,1.026,0,4.443,.025,5.879,'#d8cc8c')
  const scale=.009
  for(const [name,entry] of Object.entries(buildings)){
   for(const wing of entry.wings){
    if(wing.first>1)continue
    b.box(wing.x*scale,1.051,wing.z*scale,wing.width*scale,wing.last*wing.height*scale,wing.depth*scale,
     name.includes('楼')?'#ebc277':'#f7de9e','paint',false,wing.angle)
   }
  }
  for(const [x,z,w,h] of [[-47,-147,85,176],[-90,224,57,123]]){
   b.oval(x*scale,1.058,z*scale,w*scale,.024,h*scale,'#c9946a')
   b.box(x*scale,1.071,z*scale,w*scale*.71,.008,h*scale*.53,'#93a163')
  }
  b.oval(.727,1.054,-.374,1.43,.044,.269,'#7daead')
  b.sign('黄 岐 本 部',0,.563,2.998,1.66,.33,walnut,'#f1e6cf')
 }else{
  for(let j=0;j<3;j++){
   const x=(j-1)*3.023
   b.box(x,0,-1.42,2.632,2.596,.362,'#e0d6bf','stone',true)
   b.sign(['一九三二','任重道远','毋忘奋斗'][j],x,1.977,-1.227,2.451,.469,'#633d2f','#fff5df')
   for(let k=0;k<6;k++)b.box(x,.601+.171*k,-1.228,1.89-.071*(k%3),.019,.053,'#ba9982')
  }
 }
}
function swimming(b:LevelBuilder,r:Room){
 b.box(0,.036,0,50.1,.016,20.17,'#269fca','water',true)
 b.obstacle(0,0,50.1,20.1)
 for(let lane=0;lane<=8;lane++){
  const z=lane*2.5-10
  for(let j=0;j<64;j++){
   b.box(-25+(j+.5)*50/64,.059,z,50/64-.024,.059,.083,j<6||j>=58?'#d85954':j%2?'#28699e':'#f9e7b5')
  }
  if(lane===8)continue
  for(const s of [-1,1]){
   b.box(s*25.468,.032,z+1.25,.673,.435,.697,'#35628c','paint',true)
   b.box(s*25.468,.467,z+1.25,.794,.105,.771,white)
   b.box(s*25.468,.575,z+1.25,.718,.013,.706,blue)
  }
  b.box(0,.0526,z+1.25,47,.002,.221,'#1b7d9e')
 }
 for(const s of [-1,1]){
  b.box(s*20,2.249,0,.024,.022,22.2,'#d6ddd4')
  for(let j=0;j<31;j++)b.box(s*20,2.012,(j-15)*.686,.024,.235,.264,[white,blue,'#ffd266'][j%3])
  b.sign('石 门 中 学　游 泳 馆',s*(r.width/2-.134),4.08,0,12.84,.942,white,wine,s*Math.PI/2)
 }
}
function basketball(b:LevelBuilder,r:Room){
 const W=r.width/2
 // Recessed stage and drapery on the end wall.
 b.platform(-W+3.261,.023,0,6.272,.958,23.41,'#b67647')
 b.box(-W+.329,.982,0,.28,5.073,22.098,'#392e31','cloth',true)
 b.box(-W+5.7,5.58,0,.347,.975,24.056,wine,'cloth')
 for(const s of [-1,1]){
  for(let j=0;j<13;j++)b.post(-W+5.8,.982,s*(11.82-j*.196),.186,4.964,j<4?wine:'#24605b','cloth')
  b.box(-W+5.691,3.91,s*11.925,.811,1.433,.956,'#373439')
  b.obstacle(-W+5.8,s*10.644,.372,2.724)
  for(let j=0;j<5;j++)
   b.platform(-W+6.397+(j+.5)*.375,.028,s*8.224,.375,(5-j)*.953/5,3.245,'#c2895b')
 }
 const o=1.8
 for(const s of [-1,1]){
  b.box(o,.026,s*7.515,28.183,.009,.081,white)
  b.box(o+s*14.039,.027,0,.081,.009,15.096,white)
  b.box(o+s*11.19,.023,0,5.564,.008,4.916,'#bb7953')
  b.post(o+s*15.18,0,0,.103,3.01,'#1e5c95','iron',true)
  b.box(o+s*15.415,.02,0,1.033,1.032,1.136,'#235486','paint',true)
  b.box(o+s*14.069,3.008,0,2.483,.132,.156,'#416f9d')
  b.box(o+s*12.813,2.905,0,.099,1.227,1.829,'#a7c6c7','window')
  for(const j of [-1,1]){
   b.box(o+s*12.755,3.273+j*.247,0,.031,.049,.751,white)
   b.box(o+s*12.755,3.044,j*.352,.031,.501,.045,white)
  }
  for(let i=0;i<24;i++){
   const a=i*Math.PI/12
   b.box(o+s*12.47+.272*Math.cos(a),3.05,.272*Math.sin(a),.036,.035,.076,'#c54727','iron',false,a)
   if(i%2===0)b.post(o+s*12.47+.254*Math.cos(a),2.714,.254*Math.sin(a),.008,.343,white)
  }
 }
 b.box(o,.032,0,.079,.007,15,white)
 for(let i=0;i<56;i++){
   const a=i*Math.PI/28
   b.box(o+1.821*Math.cos(a),.039,1.821*Math.sin(a),.066,.006,.211,white,'paint',false,a)
 }
 for(let i=0;i<3;i++){
  const x=(i-1)*6.21,z=10.518
  table(b,x,z,2.746,1.525,blue)
  b.box(x,.77,z,.039,.154,1.551,'#25497f')
  b.box(x,.922,z,.041,.015,1.555,white)
  b.box(x,.772,z,2.738,.011,.027,white)
 }
}
function other(b:LevelBuilder,r:Room){
 const w=r.width,d=r.depth,W=w/2,D=d/2
 if(r.type==='foyer'||r.type==='lobby'){
  for(const k of [-1,1]){
   for(const i of [-1,1])b.box(k*W*.67,0,i*D*.61,.457,r.height,.457,'#dfd3c0','stone',true)
   b.box(k*W*.666,0,0,.67,.437,Math.min(3.86,d*.43),'#c3ab8f','stone',true)
   plant(b,k*W*.446,-D+.818)
  }
  b.sign('任重道远　毋忘奋斗',0,1.886,-D+.177,Math.min(4.231,w*.586),.729,'#245748','#fff9e8')
 }else if(r.type==='club'){
  const n=Math.min(5.26,w-2.49,d-2.196)
  b.box(0,.014,0,n,.064,n,'#849198','paint',true)
  b.obstacle(0,0,n,n)
  for(const s of [-1,1]){
   b.box(s*n*.5,.071,0,.064,.348,n+ .078,'#303838')
   b.box(0,.072,s*n*.5,n,.346,.064,'#343b3f')
   for(let i=0;i<8;i++)b.post((i-3.5)*.305,.074,s*n*.31,.132,.046,s>0?'#e8c444':blue,'paint')
   b.box(s*.85,.119,s*.643,.683,.351,.44,s>0?'#cd614e':'#215684')
   for(const k of [-1,1])b.oval(s*.85+k*.23,.192,s*.643+.243,.24,.24,.105,'#283239')
  }
 }else if(r.type==='golf'){
  b.box(0,.017,-.558,w*.784,.048,d*.632,'#557749','cloth')
  b.box(0,0,-D+.215,w*.891,r.height-.255,.123,'#d1e5cb','window',true)
  b.box(0,.084,-D+.287,w*.883,1.613,.029,'#698d4b')
  b.box(w*.29,.054,.329,.377,.446,.716,'#353b40','paint',true)
  b.oval(0,.101,-.38,.079,.079,.079,white)
 }else if(r.type==='music'||r.type==='activity'){
  const music=r.type==='music'
  if(music){
   b.box(0,.01,-D+1.143,2.047,1.177,.726,'#2a3231','paint',true)
   for(let i=0;i<48;i++){
    b.box((i-23.5)*.039,.716,-D+1.583,.037,.046,.228,white)
    if(![2,6].includes(i%7))b.box((i-23)*.039,.762,-D+1.522,.02,.045,.125,'#262a2a')
   }
  }
  const n=2*Math.min(6,Math.floor((w-1)/2.35)),rows=Math.min(6,Math.floor((d-4.45)/1.83))
  for(let i=0;i<n;i++)for(let j=0;j<rows;j++)chair(b,(i+.5-n/2)*1.12+Math.sign(i+.5-n/2)*.38,-D+2.923+j*1.83,'#6c98a2')
  if(!music)b.sign('石 门 中 学　学 生 活 动 室',0,2.427,-D+.133,7.446,.713,white,'#235f5d')
 }else if(r.type==='medical'){
  for(const k of [-1,1]){
   const x=(W-.765)*k
   b.box(x,.206,-1.266,.911,.301,2.079,'#bac6c7','iron',true)
   b.box(x,.501,-1.266,.936,.129,2.133,white)
   b.box(x,.628,-.934,.941,.094,1.487,'#8cbbbb')
   b.box(x,.628,-2.079,.699,.117,.403,white)
  }
  b.sign('医 务 室',0,2.172,-D+.172,1.766,.455,white,'#3b817a')
 }else{
  for(const k of [-1,1])for(let j=0;j<Math.max(1,Math.floor((d-1.15)/1.36));j++){
   const x=k*(W-.861),z=-D+1.22+j*1.36
   if(r.type==='storage'){
    for(let i=0;i<4;i++){
     b.box(x,.42+i*.48,z,1.027,.042,1.131,'#607976','iron',true)
     b.box(x,.466+i*.48,z,.941,.321,.871,'#c9ae7b')
    }
    for(const u of [-1,1])for(const v of [-1,1])b.post(x+.48*u,0,z+.51*v,.026,2.18,'#526d75')
   }else{
    b.box(x,0,z,.829,2.171,1.158,'#829595','iron',true)
    b.box(x-.417*k,.114,z,.047,1.921,1.038,'#c2cabe')
   }
  }
 }
}
export function venue(b:LevelBuilder,r:Room){
 switch(r.type){
  case 'model':case 'gallery':return museum(b,r)
  case 'gym':return basketball(b,r)
  case 'pool':return swimming(b,r)
  default:return other(b,r)
 }
}
