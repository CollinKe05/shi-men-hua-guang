import * as T from 'three'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import {MeshoptDecoder} from 'meshoptimizer/decoder'
import asset from './generated.json'

import {embeddedModel,downloadModel} from './model-download'
export {ModelError} from './model-download'

function readFile(onProgress:(s:string)=>void){
 const binary=document.getElementById('binary')
 if(binary){
  const data=binary.textContent!.trim()
  binary.remove()
  return embeddedModel(data,asset,onProgress)
 }
 return downloadModel(asset,import.meta.env.VITE_ASSET_BASE_URL||'',onProgress)
}
export async function readCampus(progress:(s:string)=>void){
 const [bytes]=await Promise.all([readFile(progress),MeshoptDecoder.ready])
 progress('正在布置楼栋、桥梁和树木')
 const loader=new GLTFLoader().setMeshoptDecoder(MeshoptDecoder)
 return loader.parseAsync(bytes,'')
}

// Small procedural equirectangular sky for diffuse / specular IBL and ray tracing.
// The directional sun is added separately, avoiding a double highlight.
export function daylight(warm:boolean,night=false){
 const w=256,h=128,pixels=new Float32Array(w*h*4)
 const zenith=new T.Color(warm?0x7391b5:0x659bca)
 const ground=new T.Color(warm?0xb69a78:0x95a18b)
 const horizon=new T.Color(warm?0xffd29d:0xfff5dd)
 const blue=new T.Color(0xe6f3fc),tmp=new T.Color()
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){
  const t=y/(h-1),e=Math.sin((t-.5)*Math.PI),p=(x+.5)/w*Math.PI*2
  if(e>0){
   tmp.copy(horizon).lerp(zenith,Math.pow(e,.51))
   const cloud=(Math.sin(7*p+e*32)+Math.cos(p*11-e*18)+.47*Math.sin(19*p+e*53))*.39
   tmp.lerp(blue,Math.max(0,cloud-.19)*.52*(1-e))
   tmp.multiplyScalar(1.06+.13*(1-e))
  }else tmp.copy(horizon).lerp(ground,Math.min(1,-e*5)).multiplyScalar(.45+.55*Math.exp(e*7))
  if(night)tmp.multiply(new T.Color(0x687cab))
  const i=(y*w+x)*4;tmp.toArray(pixels,i);pixels[i+3]=1
 }
 const texture=new T.DataTexture(pixels,w,h,T.RGBAFormat,T.FloatType)
 texture.mapping=T.EquirectangularReflectionMapping;texture.colorSpace=T.LinearSRGBColorSpace
 texture.minFilter=T.LinearFilter;texture.magFilter=T.LinearFilter;texture.needsUpdate=true
 texture.name=night?'月色天光':warm?'黄昏天光':'日间天光'
 return texture
}
