import type {LevelBuilder} from './interior-kit'
import type {Room} from './plans'

/** Close-range finishes follow the slab coordinates, including the half
 * landing, so fingerboards stay on the correct wall when a wing rotates. */
export function finishPassages(b:LevelBuilder,r:Room){
 const w=r.wing,f=r.floor,H=w.height,D=w.depth/2,F=D-w.corridor,C=w.corridor/2
 const green='#20594f',cream='#fff6df',ebony='#3b5d54',tile='#c1d2c2'
 const x=(u:number)=>u-r.offset,z=(t:number)=>t+C
 b.setRoom(r)
 for(const a of w.stairs){
  const u=x(a),up=f<w.last||b.level.building==='办公楼'&&f===4&&a<0
  b.sign(f+'F　'+(up?'↑ 上楼':'顶层')+(f===1?'　入口':'　↓ 下楼'),u,2.627,z(F+.034),2.654,.381,cream,green)
  if(!up)continue
  const rear=F-.282-Math.ceil(H/.354)*.314-1.543
  const mid=H/2+.013
  b.box(u,mid,z(rear+.014),3.323,1.059,.027,tile)
  b.box(u,mid+1.05,z(rear+.028),3.342,.047,.035,ebony)
  b.box(u,mid+.021,z(rear+.031),3.347,.156,.029,'#839a8c')
  b.sign(f+'F　↗　'+(f+1)+'F',u-.673,mid+1.495,z(rear+.062),1.143,.322,cream,green)
  b.sign(b.level.building,u+.77,mid+1.495,z(rear+.061),1.082,.318,green,'#e9e4d6')
  b.box(u,mid+2.364,z(rear+.091),1.138,.104,.189,'#afb9b0','iron')
  b.box(u,mid+2.346,z(rear+.135),1.04,.073,.134,'#fbf3d7','lamp')
  for(const s of [-1,1]){
   const dx=u+s*1.65
   b.box(dx,mid,z(rear+.754),.026,1.058,1.502,tile)
   b.box(dx-s*.009,mid+1.05,z(rear+.754),.044,.046,1.505,ebony)
  }
 }
 for(const [a,width] of w.halls){
  const u=x(a),depth=D+F,y=H-.22
  const near=[...w.stairs].sort((p,q)=>Math.abs(p-a)-Math.abs(q-a))[0]
  const label=near===undefined?b.level.building+'　'+f+'F':near<a?'教室  ←　　楼梯  →':'←  楼梯　　→  教室'
  const main=b.level.building==='天佑楼'&&r.block===0&&f===1&&a<0
  // The arrow is read from the approach, looking towards the courtyard.
  if(main){
   b.sign(label,u,2.643,z(F-.284),2.633,.397,cream,green,Math.PI)
   for(const s of [-1,1])b.post(u+s*.947,2.797,z(F-.27),.013,y-2.775,ebony)
   b.box(u,2.425,z(F-.234),2.709,.441,.077,green)
   b.sign('天佑楼　·　1F',u,2.646,z(F-.184),2.623,.396,cream,green)
  }
  for(const s of [-1,1]){
   const dx=u+s*(width/2-.023)
   if(Math.abs(a+s*width/2)>w.width*.5-.08)continue
   const begin=-D+.223,len=depth-.385
   b.box(dx,.013,z(begin+len/2),.041,1.021,len,tile)
   b.box(dx-s*.014,1.02,z(begin+len/2),.049,.046,len,ebony)
   b.box(dx-s*.022,.013,z(begin+len/2),.041,.175,len,'#859a93')
   if(main){
    for(let j=0;j<3;j++){
     const t=z(begin+len*(j+.5)/3)
     b.box(dx-s*.025,1.389,t,.062,.889,1.964,'#97694a','wood')
     b.box(dx-s*.059,1.426,t,.017,.815,1.887,'#faf5e3')
     b.sign(['任重道远','毋忘奋斗','天佑楼'][j],dx-s*.071,1.834,t,1.692,.424,'#804230','#faf5e3',s*Math.PI/2)
    }
   }
  }
  b.ceiling=true
  const count=Math.ceil(depth/4.2)
  for(let j=0;j<count;j++){
   const t=z(-D+depth*(j+.5)/count)
   b.box(u,y-.057,t,1.202,.069,.232,'#9aa69b','iron')
   b.box(u,y-.078,t,1.125,.026,.213,cream,'lamp')
  }
  b.ceiling=false
 }
}
