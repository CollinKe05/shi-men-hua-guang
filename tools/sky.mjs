import {readFile,mkdir,writeFile} from 'node:fs/promises'
import {FloatType} from 'three'
import {HDRLoader} from 'three/addons/loaders/HDRLoader.js'
import sharp from 'sharp'

// Preserve the cloud contrast and roll off the sun for use with an independent
// directional shadow light. Replace the lower hemisphere with a neutral haze.
const raw=await readFile('model/textures/kloofendal_48d_partly_cloudy_puresky_2k.hdr')
const hdr=new HDRLoader().setDataType(FloatType).parse(raw.buffer.slice(raw.byteOffset,raw.byteOffset+raw.byteLength))
const {width,height,data}=hdr
const pixels=Buffer.alloc(width*height*3)
for(let y=0;y<height;y++)for(let x=0;x<width;x++){
 const index=y*width+x
 const fade=Math.max(0,Math.min(1,(y/height-.456)*15.1))
 const elevation=Math.max(0,Math.min(1,(y/height-.522)*5))
 for(let c=0;c<3;c++){
  const v=Math.max(0,data[index*4+c])
  const intensity=v*4.04/(1+3.58*v)
  const s=intensity<.0031308?12.92*intensity:1.055*Math.pow(intensity,1/2.4)-.055
  pixels[index*3+c]=Math.round(Math.min(255,Math.max(0,255*s*(1-fade)+([214,227,234][c]-elevation*[46,52,78][c])*fade)))
 }
}
// SkyView uses the difference between blue and red to separate the clouds.
// Preserve chroma resolution so the edges survive tinting at sunset.
const img=await sharp(pixels,{raw:{width,height,channels:3}}).jpeg({quality:95,chromaSubsampling:'4:4:4',mozjpeg:true}).toBuffer()
await mkdir('src',{recursive:true})
const dst='src/generated-sky.jpg'
const previous=await readFile(dst).catch(()=>null)
if(!previous?.equals(img))await writeFile(dst,img)
