import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {gzipSync,gunzipSync} from 'node:zlib'
import {source} from './scene.mjs'

const {downloadModel,embeddedModel,ModelError}=await source("export * from './src/model-download.ts'")
const file=JSON.parse(await readFile('src/generated.json','utf8'))
const model=await readFile('public/assets/'+file.file)
const raw=gunzipSync(model)
const url='https://static.example.org/campus/'
const local='/assets/'+file.file

test('离线版分段解码，内容与部署的模型逐字节相同',async()=>{
 const events=[]
 const data=await embeddedModel(model.toString('base64'),file,s=>events.push(s))
 assert.equal(file.unpacked,raw.length)
 assert.ok(Buffer.from(data).equals(raw))
 assert.ok(events.length<=101)
 assert.match(events.at(-1),/100%/)
 await assert.rejects(embeddedModel('invalid!',file,()=>{}),ModelError)
})

test('选择对象存储时保留匿名读取，成功后不再请求本机副本',async()=>{
 const requests=[]
 const result=await downloadModel(file,url,()=>{},async(path,options)=>{
  assert.equal(options.mode,'cors')
  assert.equal(options.credentials,'omit')
  requests.push(path)
  return new Response(model)
 })
 assert.deepEqual(requests,[url+file.file])
 assert.ok(Buffer.from(result).equals(raw))
})

test('跨域、文件缺失、超时、传输中断或内容损坏时回退至站内副本',async()=>{
 const head=raw.subarray(0,96)
 const valid=Buffer.from(head)
 valid.writeUInt32LE(valid.length,8)
 const bytes=gzipSync(valid)
 const asset={...file,bytes:bytes.length,unpacked:valid.length}
 const broken=Buffer.from(bytes)
 broken[broken.length-6]^=8
 for(const fail of [
  ()=>{throw new TypeError('network')},
  ()=>new Response(null,{status:404}),
  ()=>new Response(bytes.subarray(0,-3)),
  ()=>new Response(broken),
  ()=>new Response(new ReadableStream({pull(){return new Promise(()=>{})}})),
  options=>new Promise((_,reject)=>options.signal.addEventListener('abort',()=>reject(Error('timeout'))))
 ]){
  const requests=[],events=[]
  const result=await downloadModel(asset,url,s=>events.push(s),async(path,options)=>{
   requests.push(path)
   return path===local?new Response(bytes):fail(options)
  },45)
  assert.ok(Buffer.from(result).equals(valid))
  assert.deepEqual(requests,[url+file.file,local])
  assert.ok(events.some(s=>s.includes('备用')))
 }
})

test('站内副本也失败时停止并提示重试，拒收无效格式和错误的解压长度',async()=>{
 for(const custom of ['/assets/','',url]){
  const paths=[]
  await assert.rejects(downloadModel(file,custom,()=>{},async path=>{
   paths.push(path)
   return new Response('错误页',{status:503})
  }),error=>error instanceof ModelError&&error.message.includes('重试'))
  assert.equal(paths.length,custom===url?2:1)
 }
 const bytes=gzipSync(Buffer.alloc(32))
 for(const length of [31,32,33]){
  const asset={...file,bytes:bytes.length,unpacked:length}
  await assert.rejects(embeddedModel(bytes.toString('base64'),asset,()=>{}),ModelError)
 }
})
