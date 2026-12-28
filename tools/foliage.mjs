import sharp from 'sharp'
import {resolve} from 'node:path'

// Build a reusable spray of individual CC0 broadleaf scans. A separate
// opaque layer shades the interior of the crown at very little overdraw.
export async function foliage(input,target){
 const leaf='island_tree_02-leaves_'
 const rgb=await sharp(resolve(input,leaf+'diff.jpg')).removeAlpha().raw().toBuffer()
 const mask=await sharp(resolve(input,leaf+'alpha.png')).greyscale().raw().toBuffer()
 const crops=[[10,14,144,520],[163,12,360,420],[368,28,505,434],[527,35,668,433],[703,15,847,441]]
 let seed=47237
 const rng=()=>{seed=(1664525*seed+1013904223)>>>0;return seed/4294967296}
 const s=512
 const pix=Buffer.alloc(s*s*4)
 const clamp=v=>Math.max(0,Math.min(255,Math.round(v)))
 function dab(x,y,r,ink){
  for(let j=Math.floor(y-r);j<=Math.ceil(y+r);j++)for(let i=Math.floor(x-r);i<=Math.ceil(x+r);i++){
   if(i<0||i>=s||j<0||j>=s||(i-x)**2+(j-y)**2>r*r)continue
   const off=(i+j*s)*4
   pix[off]=ink[0];pix[off+1]=ink[1];pix[off+2]=ink[2];pix[off+3]=255
  }
 }
 function paint(x,y,angle,h,lum,wrap=false){
  const [l,t,r,b]=crops[Math.floor(rng()*crops.length)]
  const w=h*(.29+rng()*.164),cs=Math.cos(angle),sn=Math.sin(angle)
  const cx=x+cs*h*.49,cy=y+sn*h*.49
  const dx=Math.abs(cs)*h*.51+Math.abs(sn)*w*.52,dy=Math.abs(sn)*h*.51+Math.abs(cs)*w*.52
  for(let j=Math.floor(cy-dy);j<cy+dy;j++)for(let i=Math.floor(cx-dx);i<cx+dx;i++){
   if(!wrap&&(i<0||i>=s||j<0||j>=s))continue
   const u=.5+((j-cy)*cs-(i-cx)*sn)/w,v=.5-((j-cy)*sn+(i-cx)*cs)/h
   if(u<=0||u>=1||v<=0||v>=1)continue
   const source=Math.floor(l+u*(r-l))+1024*Math.floor(t+v*(b-t))
   if(mask[source]<102)continue
   const dest=4*((i+s)%s+((j+s)%s)*s)
   const p=3*source,r0=rgb[p],g0=rgb[p+1],b0=rgb[p+2]
   const green=(r0*.22+g0*.71+b0*.07-65)*1.17
   const base=(190+green)*lum*(1.055-.134*v)
   pix[dest]=clamp(base+(r0-g0)*.53)
   pix[dest+1]=clamp(base*1.03)
   pix[dest+2]=clamp(base+(b0-g0)*.57)
   pix[dest+3]=255
  }
 }
 // Opaque, tileable crown underlayer.
 for(let i=0;i<pix.length;i+=4){pix[i]=91;pix[i+1]=94;pix[i+2]=72;pix[i+3]=255}
 for(let i=0;i<1344;i++)paint(rng()*s,rng()*s,6.283*rng(),32+62*rng(),.59+.56*rng(),true)
 const raw={width:s,height:s,channels:4}
 await sharp(pix,{raw}).removeAlpha().jpeg({quality:82,mozjpeg:true}).toFile(resolve(target,'canopy.jpg'))
 pix.fill(0)
 const spots=[]
 function stem(x,y,angle,len,thick,n,split){
  const bias=(rng()-.5)*.54
  const pos=t=>[x+len*t*Math.cos(angle+bias*t),y+len*t*Math.sin(angle+bias*t)]
  const ink=[136,117,69]
  for(let j=0;j<=len*1.5;j++){
   const t=j/(len*1.5);dab(...pos(t),Math.max(.68,thick*(1-t*.8)),ink)
  }
  for(let i=0;i<n;i++){
   const t=.15+.84*(i+rng()*.37)/n,k=i%2?1:-1
   const a=angle+bias*t+k*(.31+.66*(1-t)+.39*rng())
   if(split)stem(...pos(t),a,len*(.55-.29*t),thick*.57,10+Math.floor(6*rng()),false)
   else spots.push([...pos(t),a,40+54*rng(),.79+.475*rng()])
  }
  spots.push([...pos(1),angle+bias,55,.95])
 }
 stem(244,499,-1.57,379,3.1,14,true)
 for(const spot of spots)paint(...spot)
 // Alpha padding avoids a fringe when mipmaps interpolate with empty pixels.
 for(let i=0;i<pix.length;i+=4)if(pix[i+3]===0){pix[i]=158;pix[i+1]=168;pix[i+2]=143}
 await sharp(pix,{raw}).png({palette:true,colours:160,dither:.15}).toFile(resolve(target,'leaf-spray.png'))
}
