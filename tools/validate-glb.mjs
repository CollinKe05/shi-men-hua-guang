import validator from 'gltf-validator'
import {readFile} from 'node:fs/promises'
const names=process.argv.length>2?process.argv.slice(2):['model/石门中学_黄岐本部.glb']
for(const name of names){
 const bytes=await readFile(name)
 const {issues,info}=await validator.validateBytes(new Uint8Array(bytes),{uri:name,maxIssues:48})
 console.log(name,'顶点',info.totalVertexCount,'三角面',info.totalTriangleCount,'错误',issues.numErrors,'警告',issues.numWarnings)
 if(issues.numErrors||issues.numWarnings){
  console.log(issues.messages.filter(m=>m.severity<2).slice(0,5))
  process.exitCode=1
 }
}
