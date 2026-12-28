import sharp from 'sharp'
import {resolve} from 'node:path'

// Superimpose integer spatial frequencies for a seamlessly repeating,
 // directional water normal map. Phase and slope are independent of scene RNG.
export async function waterNormals(target){
 const size=512,data=Buffer.alloc(size*size*3)
 let seed=723
 const rng=()=>{seed=(seed*16807)%2147483647;return seed/2147483647}
 const waves=Array.from({length:56},(_,i)=>{
  const freq=5+Math.pow(i/55,1.2)*68,r=(rng()-.5)*1.316+.245
  const u=Math.round(freq*Math.sin(r)),v=Math.round(freq*Math.cos(r))
  const energy=(.82+.33*rng())/(freq*Math.sqrt(56))
  return [u,v,rng()*6.283,energy]
 })
 for(let j=0;j<size;j++)for(let i=0;i<size;i++){
  let x=0,y=0
  for(const [u,v,phase,energy] of waves){
   const k=Math.cos((u*i+v*j)*(2*Math.PI/size)+phase)*energy
   x+=k*u;y+=k*v
  }
  const mag=127.49/Math.hypot(1,x,y),idx=3*(i+j*size)
  data[idx]=Math.round(127.5+x*mag);data[idx+1]=Math.round(127.5+y*mag)
  data[idx+2]=Math.round(127.5+mag)
 }
 await sharp(data,{raw:{width:size,height:size,channels:3}}).jpeg({quality:90,chromaSubsampling:'4:4:4'}).toFile(resolve(target,'water-normal.jpg'))
}
