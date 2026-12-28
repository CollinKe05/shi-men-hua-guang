import {readFile,stat,writeFile,readdir} from 'node:fs/promises'
import {join,relative} from 'node:path'
import {licenses} from './licenses.mjs'
const {file,bytes}=JSON.parse(await readFile('src/generated.json','utf8'))
const files=[]
async function scan(p){
 for(const e of await readdir(p,{withFileTypes:true})){
   const f=join(p,e.name)
   if(e.isDirectory())await scan(f)
   else files.push({name:relative('dist',f).replaceAll('\\','/'),size:(await stat(f)).size})
 }
}
await writeFile('dist/credits.txt',await licenses())
await scan('dist')
if(files.length>20000)throw Error('Pages 发布文件数超出限制')
for(const f of files){
 if(f.size>25*1024*1024)throw Error('Pages 单文件过大 '+f.name)
 if(/(\.py[c]?|\.env|\.blend|\.mp4|\.mov|\.log)$/i.test(f.name))throw Error('发布目录混入原始素材或开发文件 '+f.name)
}
const glb=files.find(f=>f.name==='assets/'+file)
if(!glb||glb.size!==bytes)throw Error('模型与清单不一致')
const html=await readFile('dist/index.html','utf8')
for(const [,route] of html.matchAll(/(?:src|href)="\/([^"]+)"/g)){
 if(!files.some(f=>f.name===route))throw Error('构建缺失文件 '+route)
}
console.table(files.sort((a,b)=>b.size-a.size).map(f=>({file:f.name,KiB:(f.size/1024).toFixed(1)})))
console.log('Pages 检查通过 · '+files.length+' 项 · '+(files.reduce((x,f)=>x+f.size,0)/1048576).toFixed(2)+' MiB')
