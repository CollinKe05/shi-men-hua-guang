/** Calibrate repeatable detail for glTF vertex-colour multiplication. */
import sharp from 'sharp'
import './sky.mjs'
import { mkdir, readdir } from 'node:fs/promises'
import { resolve } from 'node:path'
import {foliage} from './foliage.mjs'
import {waterNormals} from './ripples.mjs'
const input = resolve('model/textures')
const target = resolve('.work/maps')
await mkdir(target,{recursive:true})
await foliage(input,target)
await waterNormals(target)
for(const file of await readdir(input)){
 if(!file.endsWith('.jpg')||file.startsWith('island_tree_02-'))continue
 const brick=file.startsWith('red_brick')
 const arm=file.endsWith('-arm.jpg')
 const detail=file.endsWith('-diff.jpg')
 const size=(brick||file.startsWith('square_floor'))&&!arm?1024:512
 let tex=sharp(resolve(input,file)).resize(size,size)
 if(detail){
   const pixels=await tex.removeAlpha().raw().toBuffer()
   // Preserve local shade and a fraction of chroma, leaving the tint to the mesh.
   const stats=[0,0,0]
   for(let i=0;i<pixels.length;i++)stats[i%3]+=pixels[i]/(size*size)
   const gain=file.startsWith('wood_')?1.27:brick?1.34:file.startsWith('aerial_')?.61:1.18
   for(let i=0;i<pixels.length;i+=3){
     const l=.23*(pixels[i]-stats[0])+.65*(pixels[i+1]-stats[1])+.12*(pixels[i+2]-stats[2])
     for(let j=0;j<3;j++){
       pixels[i+j]=Math.round(Math.min(255,Math.max(64,222+gain*(l*.71+(pixels[i+j]-stats[j])*.29))))
     }
   }
   tex=sharp(pixels,{raw:{width:size,height:size,channels:3}})
 }
 await tex.jpeg({quality:arm?77:86,chromaSubsampling:detail||arm?'4:2:0':'4:4:4',mozjpeg:true}).toFile(resolve(target,file))
}
