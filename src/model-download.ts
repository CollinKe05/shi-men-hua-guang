export type ModelFile={file:string;bytes:number;unpacked:number}
type Progress=(status:string)=>void
type Bytes=ReadableStream<Uint8Array<ArrayBuffer>>

export class ModelError extends Error{}

// The uncompressed size is recorded by the build, so even an invalid
// response cannot grow the output buffer. Check the header before giving
// it to the GLTF parser. No second copy of the full model is necessary.
async function decode(raw:Bytes,asset:ModelFile,progress:Progress,signal?:AbortSignal,touch?:()=>void){
 const output=new Uint8Array(asset.unpacked)
 let loaded=0,written=0,percent=-1
 const count=new TransformStream<Uint8Array<ArrayBuffer>,Uint8Array<ArrayBuffer>>({
  transform(data,controller){
   loaded+=data.byteLength
   if(loaded>asset.bytes)throw Error('模型文件过长')
   const value=Math.floor(loaded*100/asset.bytes)
   if(percent!==value){percent=value;progress('载入校园 · '+value+'%')}
   touch?.()
   controller.enqueue(data)
  },
  flush(){if(loaded!==asset.bytes)throw Error('模型传输不完整')}
 })
 await raw.pipeThrough(count).pipeThrough(new DecompressionStream('gzip')).pipeTo(new WritableStream({
  write(chunk){
   if(written+chunk.byteLength>output.length)throw Error('模型解压长度异常')
   output.set(chunk,written)
   written+=chunk.byteLength
  }
 }),{signal})
 const header=new DataView(output.buffer)
 if(written!==asset.unpacked||written<12||header.getUint32(0,true)!==0x46546c67||
  header.getUint32(4,true)!==2||header.getUint32(8,true)!==written)throw Error('校园模型格式不匹配')
 return output.buffer
}

export async function embeddedModel(data:string,asset:ModelFile,progress:Progress){
 // Decode whole groups of four base64 characters and keep only one small
 // block at a time instead of allocating a multi-megabyte string and Blob.
 let offset=0
 const raw=new ReadableStream<Uint8Array<ArrayBuffer>>({
  pull(controller){
   if(offset>=data.length){controller.close();return}
   const end=Math.min(offset+131072,data.length)
   const text=atob(data.slice(offset,end)),bytes=new Uint8Array(text.length)
   for(let i=0;i<bytes.length;i++)bytes[i]=text.charCodeAt(i)
   offset=end
   controller.enqueue(bytes)
  }
 })
 try{return await decode(raw,asset,progress)}
 catch(error){throw new ModelError('离线文件不完整，请重新下载后打开。',{cause:error})}
}

export async function downloadModel(asset:ModelFile,custom:string,progress:Progress,request=fetch,timeout=12000){
 const local='/assets/'+asset.file
 const base=custom.trim().replace(/\/+$/,'')
 const remote=base?base+'/'+asset.file:''
 let external=remote!==''&&remote!==local
 if(external&&typeof location!=='undefined'){
  try{external=new URL(remote,location.href).href!==new URL(local,location.href).href}
  catch{external=false}
 }
 async function get(url:string,ms:number){
  const controller=new AbortController()
  // An idle timeout also covers a server that returns headers and stalls.
  // A slow connection that is still transferring data gets to finish.
  let timer:ReturnType<typeof setTimeout>|undefined
  const reset=()=>{
   clearTimeout(timer)
   timer=setTimeout(()=>controller.abort(),ms)
  }
  reset()
  try{
   const response=await request(url,{mode:'cors',credentials:'omit',signal:controller.signal})
   if(!response.ok||!response.body)throw Error('校园文件不可用 '+response.status)
   reset()
   return await decode(response.body,asset,progress,controller.signal,reset)
  }finally{
   clearTimeout(timer)
   controller.abort()
  }
 }
 if(external){
  try{return await get(remote,timeout)}
  catch{progress('正在从站点载入备用模型')}
 }
 try{return await get(local,timeout*3)}
 catch(error){
  throw new ModelError('请检查网络后重试。也可以下载离线版，在本机打开。',{cause:error})
 }
}
