import {readFile,readdir,writeFile} from 'node:fs/promises'
import {basename,join,relative} from 'node:path'
import {zipSync,unzipSync} from 'fflate'
import {createHash} from 'node:crypto'
const out='model/石门华光_Pages.zip'
const entries={}
async function collect(dir){
 for(const e of await readdir(dir,{withFileTypes:true})){
  const file=join(dir,e.name)
  if(e.isDirectory())await collect(file)
  else if(e.isFile()){
   const key=relative('dist',file).replaceAll('\\','/')
   entries[key]=new Uint8Array(await readFile(file))
  }
 }
}
await collect('dist')
for(const k of ['index.html','_headers','credits.txt']){
 if(!entries[k])throw Error('构建产物缺少 '+k)
}
const file=zipSync(entries,{level:8,mtime:new Date(2024,0,1)})
const proof=unzipSync(file)
for(const [name,bytes] of Object.entries(entries)){
 if(!Buffer.from(bytes).equals(proof[name]))throw Error('压缩校验失败 '+name)
}
await writeFile(out,file)
const checksum=createHash('sha256').update(file).digest('hex')
await writeFile(out.replace(/\.zip$/,'.sha256'),checksum+'  '+basename(out)+'\n')
console.log(out+' · '+Object.keys(proof).length+' 项 · '+file.byteLength+' B · SHA-256 '+checksum)
