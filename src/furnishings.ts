import {LevelBuilder} from './interior-kit'
import type {Room} from './plans'
const frame='#627879',light='#ead4a4',ink='#344345',cream='#f6f3e6',dark='#805135'
const books=['#e4c873','#6c8d9f','#bb6756','#dddfd7','#7f997e','#d19c69','#8a8296']
export function chair(b:LevelBuilder,x:number,z:number,color='#e5af5e',rot=0,base=0){
  const c=Math.cos(rot),s=Math.sin(rot)
  const loc=(u:number,v:number):[number,number]=>[x+c*u-s*v,z+s*u+c*v]
  const [bx,bz]=loc(0,.193)
  b.box(x,.409+base,z,.435,.057,.446,color,'paint',true,rot)
  b.box(bx,.624+base,bz,.421,.183,.051,color,'paint',false,rot)
  for(const side of [-.181,.181]){
   for(const d of [-.168,.173]){
    const [lx,lz]=loc(side,d)
    b.post(lx,base,lz,.017,d<0?.415:.781,frame)
   }
  }
}
export function table(b:LevelBuilder,x:number,z:number,w:number,d:number,col=light,y=0){
 b.box(x,y+.703,z,w,.066,d,col,'wood',true)
 for(const dx of [-1,1])for(const dz of [-1,1])
  b.box(x+dx*(w/2-.056),y,z+dz*(d/2-.056),.047,.705,.047,frame,'iron')
}
export function bookstack(b:LevelBuilder,x:number,y:number,z:number,n:number,seed:number){
 for(let i=0;i<n;i++){
  b.box(x,y+.032*i,z,.217,.032,.275,books[(seed+i)%books.length],'paint',false,Math.sin(12*seed+i)*.12)
  b.box(x,y+.032*i+.005,z+.002,.219,.022,.277,cream)
 }
}
export function shelf(b:LevelBuilder,x:number,z:number,w:number,yaw=0){
 const c=Math.cos(yaw),s=Math.sin(yaw)
 const part=(u:number,y:number,v:number,ww:number,h:number,d:number,co:string)=>{
   b.box(x+c*u-s*v,y,z+s*u+c*v,ww,h,d,co,co===dark?'wood':'paint',false,yaw)
 }
 b.obstacle(x,z,w,.359,yaw)
 part(0,.06,-.154,w,2.22,.041,dark)
 for(let i=0;i<=5;i++)part(0,.08+i*.432,0,w,.049,.369,'#bd8a59')
 const spans=Math.ceil(w/1.16)
 for(let j=0;j<=spans;j++)part((j/spans-.5)*w,.067,0,.047,2.219,.359,'#b2865b')
 for(let i=0;i<5;i++)for(let j=0;j<spans;j++){
  const n=Math.max(2,Math.floor((w/spans-.146)/.099))
  for(let k=0;k<n;k++){
   const u=(j/spans-.5)*w+.092+.093*k
   const t=(i*7+j*19+k*31)%79
   const h=.243+.078*(1+Math.sin(t))*.5
   part(u,.129+i*.432,.011,.081,h,.23,books[t%7])
   if(t%4===0)part(u,.172+i*.432,.127,.074,.021,.007,cream)
  }
 }
}
export function monitor(b:LevelBuilder,x:number,z:number,y=.77,yaw=0){
 b.box(x,y,z,.266,.032,.238,ink,'paint',false,yaw)
 b.post(x,y+.031,z,.024,.189,frame)
 b.box(x,y+.16,z,.555,.323,.046,'#202c36','paint',false,yaw)
 b.box(x-.025*Math.sin(yaw),y+.177,z+.025*Math.cos(yaw),.512,.279,.005,'#689eb6','paint',false,yaw)
 b.box(x-.234*Math.sin(yaw),y+.005,z+.234*Math.cos(yaw),.382,.024,.127,'#515e62','paint',false,yaw)
}
export function plant(b:LevelBuilder,x:number,z:number,y=0){
 b.post(x,y,z,.157,.267,'#e6dfcd','stone')
 b.post(x,y+.25,z,.139,.023,'#685240','paint')
 for(let i=0;i<9;i++)b.oval(x+.157*Math.cos(i*2.4),y+.377+.21*(i%3),z+.148*Math.sin(i*2.4),.19,.311,.19,['#4f7645','#689453','#87ad54'][i%3])
}

function schoolBoard(b:LevelBuilder,r:Room,lab=false){
 const x=-r.width/2+.13,d=r.depth
 const w=Math.min(d-1.43,6.64)
 b.box(x,1.013,0,.122,1.423,w,'#89928b','iron')
 b.box(x+.071,1.064,0,.023,1.291,w-.11,'#23564c','blackboard')
 b.box(x+.101,1.027,0,.044,1.39,w*.41,'#dbe3da')
 b.box(x+.153,1.004,0,.132,.044,w,'#9baca8','iron')
 b.box(x+.147,2.442,0,.103,.099,w*.466,cream)
 b.sign('任重道远　　毋忘奋斗',x+.061,2.779,0,Math.min(w,5.26),.342,'#a63029','#faf7e8',-Math.PI/2)
 b.platform(x+.74,0,0,1.368,.147,w+.257,'#cfb38a')
 b.obstacle(x+.135,0,.229,w)
 b.box(x+.935,.147,0,.568,.865,1.377,lab?'#e1e8e7':'#cabea6','paint',true)
 b.box(x+.937,1.012,0,.693,.069,1.484,'#e5d7c8','wood')
 b.box(x+.829,1.083,.267,.252,.114,.363,ink)
 b.box(x+.145,2.52,-w/2+.07,.203,.402,.293,'#737d77')
 b.box(x+.125,2.52,w/2-.07,.203,.402,.293,'#737d77')
 b.box(x+.193,1.057,w*.307,.088,.055,.208,'#41594e')
 if(!lab){
  // A short-throw projector above the pull-down screen.
  const u=x+.914,h=r.height
  b.box(u,h-.326,0,.102,.344,.106,frame,'iron')
  b.box(u,h-.461,0,.369,.151,.448,'#e4e0d3')
  b.box(u-.187,h-.441,.092,.029,.078,.113,'#405e63','window')
  for(let j=0;j<6;j++)b.box(u+.186,h-.435,(j-2.5)*.044,.015,.081,.022,'#6d7f7a')
 }
}

// Arrange two banks beside the entrance. Keep a continuous aisle through
// the width of the room even in the narrower bays at the ends of a wing.
function deskRows(left:number,right:number,neg:number,pos:number,pitch:number){
 const bank=(a:number,b:number)=>{
  if(b<a)return []
  const n=1+Math.floor((b-a)/pitch)
  return Array.from({length:n},(_,i)=>n===1?(a+b)/2:a+i*(b-a)/(n-1))
 }
 return [...bank(left,-neg),...bank(pos,right)]
}
function classroom(b:LevelBuilder,r:Room){
 schoolBoard(b,r)
 const rows=deskRows(-r.width/2+2.34,r.width/2-.982,1.21,.862,1.025)
 const half=Math.min(4,Math.max(2,Math.floor((r.depth/2-1.18)/.93)))
 for(let i=0;i<rows.length;i++)for(let j=0;j<2*half;j++){
  const x=rows[i],z=(j<half?-1:1)*(.931+j%half*.919)
  table(b,x,z,.553,.754,'#ecc894')
  b.box(x-.203,.442,z,.062,.261,.707,'#d3cbaf')
  chair(b,x+.409,z,(i+j)%4?'#d3ac72':'#b3c3bc',-Math.PI/2)
  if((i+j)%3!==0)bookstack(b,x-.093,.769,z-.174,2+(i*3+j)%6,i+j)
  b.box(x+.082,.769,z+.169,.283,.009,.194,cream)
 }
 const acX=r.width/2-.239
 b.box(acX,r.height-.64,0,.297,.372,1.203,cream)
 b.box(acX-.155,r.height-.542,0,.021,.102,1.065,'#849594')
 b.box(acX+.104,1.045,0,.1,1.397,Math.min(3.94,r.depth-1),'#3b675d')
}
function science(b:LevelBuilder,r:Room){
 schoolBoard(b,r,true)
 const rows=deskRows(-r.width/2+2.482,r.width/2-1.423,1.467,1.059,2.031)
 const len=Math.min(3.48,r.depth/2-1.627)
 for(const x of rows)for(const s of [-1,1]){
  const z=s*(len/2+.872)
  b.box(x,0,z,.793,.842,len-.148,'#bbced3','paint',true)
  b.box(x,.842,z,.945,.073,len,'#ecefec','stone',true)
  for(let j=0;j<3;j++){
   const zz=z+len*(j-1)*.292
   b.post(x+.685,.026,zz,.047,.471,frame);b.post(x+.685,.456,zz,.203,.067,'#4c7f8d','paint',true)
   b.box(x+.405,.084,zz,.021,.694,len*.283,'#e2edee')
   b.box(x+.426,.685,zz,.015,.051,.215,'#819aa0')
  }
  const z0=z-s*(len/2-.429)
  b.box(x,.914,z0,.533,.021,.463,'#8b9997')
  b.box(x,.935,z0,.474,.009,.416,'#516d75')
  b.post(x-.306,.914,z0,.023,.348,'#b1c0c5')
  b.box(x-.18,1.221,z0,.26,.041,.042,'#adbdc2','iron')
  b.post(x-.063,1.159,z0,.024,.063,'#abbab7')
  b.box(x-.184,.915,z+s*.28,.212,.049,.631,frame)
  for(let k=0;k<6;k++)b.post(x-.184,.96,z+s*(.041+.09*k),.026,.192,['#87bbc0','#b6cdd9','#efd3a6'][k%3],'window')
 }
}
function computers(b:LevelBuilder,r:Room){
 schoolBoard(b,r)
 const rows=deskRows(-r.width/2+2.486,r.width/2-1.371,1.417,.976,1.585)
 const seats=Math.max(2,Math.floor((r.depth*.5-1.862)/1.12))
 for(const x of rows)for(const s of [-1,1]){
  const z=s*(.65+seats*.548)
  table(b,x,z,.779,seats*1.062,'#dad6c9')
  for(let j=0;j<seats;j++){
   const zz=z+(j-(seats-1)*.5)*1.061
   chair(b,x+.611,zz,'#487ea9',-Math.PI/2)
   monitor(b,x-.13,zz,.769,-Math.PI/2)
  }
 }
}
function meeting(b:LevelBuilder,r:Room){
 const w=r.width,d=r.depth,studio=r.type==='studio',debate=r.type==='debate'
 const screen=Math.min(w*.61,4.7)
 b.box(0,.91,-d/2+.176,screen,1.827,.127,ink)
 b.sign(debate?'正方　　　VS　　　反方':studio?'石门中学　·　研讨交流':'任重道远　毋忘奋斗',0,1.832,-d/2+.248,screen-.086,1.68,debate?'#ffffff':'#165854',debate?'#294965':'#d0e5df')
 if(studio)shelf(b,w/2-.304,0,d-2.09,Math.PI/2)
 if(debate){
  b.box(0,0,-.211,w-.55,.133,d-1.7,'#285c8b','cloth')
  for(const s of [-1,1]){
   const x=s*w*.269
   b.box(x,.134,-d*.08,w*.31,.811,.802,'#444753','paint',true)
   for(const k of [-1,0,1])chair(b,x+k*.765,-d*.08-1.061,'#945748',Math.PI,.134)
  }
  return
 }
 const l=Math.min(6.3,d-3.8),tw=Math.min(2.22,w*.336)
 table(b,0,0,tw,l,studio?'#dab078':'#d1a67c')
 const n=Math.max(2,Math.floor(l/.873))
 for(let i=0;i<n;i++)for(const k of [-1,1]){
  const z=(i+.5-n*.5)*l/n
  chair(b,k*(tw*.5+.329),z,studio?'#a9cac6':'#755845',k*-Math.PI*.5)
  b.box(k*(tw*.5-.314),.77,z,.269,.008,.312,'#f4f1ed')
  b.post(k*(tw*.5-.329),.77,z+.246,.042,.136,'#bbc9c8','paint')
 }
 plant(b,-w*.5+.67,-d*.5+.78)
}
function library(b:LevelBuilder,r:Room){
 const w=r.width,d=r.depth
 shelf(b,0,-d*.5+.285,w-1.514)
 for(const s of [-1,1])shelf(b,s*(w*.5-.279),0,d-2.561,s*Math.PI*.5)
 const count=Math.max(1,Math.floor((d-2.146)/2.722))
 for(let i=0;i<count;i++){
  const z=(i-(count-1)/2)*2.68
  for(const s of [-1,1]){
   const x=s*w*.228,len=Math.min(3.42,(w-3.581)*.47)
   table(b,x,z,len,1.07,'#c99162')
   for(const j of [-1,1])for(const k of [-1,1])chair(b,x+k*len*.232,z+.838*j,'#88543a',j<0?Math.PI:0)
   if(i%2===0)bookstack(b,x,.769,z,3,i)
  }
 }
}
export function teaching(b:LevelBuilder,r:Room){
 switch(r.type){
 case 'classroom':return classroom(b,r)
 case 'lab':return science(b,r)
 case 'computer':return computers(b,r)
 case 'library':return library(b,r)
 case 'discussion':case 'studio':case 'debate':return meeting(b,r)
 }
}
