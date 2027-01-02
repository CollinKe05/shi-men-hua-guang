/** Compare a local wrangler pages dev site with dist, including the exact
 * compressed bytes that will be passed to DecompressionStream in the client. */
import {readFile, readdir} from 'node:fs/promises'
import {strict as assert} from 'node:assert'
import {createHash} from 'node:crypto'
import {gunzipSync} from 'node:zlib'
import {relative,join} from 'node:path'
import {fileURLToPath} from 'node:url'

const origin = new URL(process.argv[2] || 'http://127.0.0.1:8788')
const {file, bytes, unpacked} = JSON.parse(await readFile('src/generated.json', 'utf8'))
const mime = {html:'text/html', js:'javascript', css:'text/css', bin:'application/octet-stream', txt:'text/plain'}
const root = new URL('../dist/', import.meta.url)
let count=0, total=0, modelFound=false
for (const key of (await readdir(root, {recursive:true, withFileTypes:true})).filter(f=>f.isFile())){
 const path=relative(fileURLToPath(root),join(key.parentPath,key.name)).replaceAll('\\','/')
 if(path==='_headers')continue
 const url=new URL(path==='index.html'?'/':'/'+path,origin)
 const response=await fetch(url,{redirect:'error',signal:AbortSignal.timeout(30000)})
 assert.equal(response.status,200,path)
 const header=k=>response.headers.get(k) || ''
 const type=mime[path.split('.').pop()]
 if(type)assert.ok(header('content-type').includes(type),path+' MIME 与文件不符')
 assert.equal(header('x-content-type-options'),'nosniff',path)
 const cache=header('cache-control')
 if(path==='index.html')assert.match(cache,/no-cache/)
 if(path.startsWith('assets/'))assert.match(cache,/immutable/)
 const body=Buffer.from(await response.arrayBuffer())
 assert.ok(body.equals(await readFile(new URL(path,root))),path+' 与本地 dist 内容不一致')
 if(path==='assets/'+file){
  modelFound=true
  assert.equal(body.length,bytes)
  assert.equal('campus-'+createHash('sha256').update(body).digest('hex').slice(0,12)+'.bin',file)
  const raw=gunzipSync(body)
  assert.equal(raw.length,unpacked)
  assert.equal(raw.toString('ascii',0,4),'glTF')
  assert.equal(raw.readUInt32LE(8),raw.length)
  console.log(file,'解压与完整性校验通过')
 }
 total+=body.length
 count++
}
assert.ok(modelFound,'没有校园模型')
console.log('Pages 响应头及文件比对通过 · '+count+' 项 · '+total+' B')
