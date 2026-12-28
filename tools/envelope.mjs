// This layout is authoritative for both door openings in the GLB and furniture
// in the viewer. The authoring step can run before model/interiors.json exists.
import {build} from 'esbuild'
import {readFile,writeFile} from 'node:fs/promises'
const plans=await readFile('.work/structural.json','utf8')
const result=await build({
  entryPoints:['src/plans.ts'],bundle:true,platform:'node',format:'esm',write:false,
  plugins:[{name:'authoring-plan',setup(b){
    b.onResolve({filter:/interiors\.json$/},()=>({path:'interiors.json',namespace:'author'}))
    b.onLoad({filter:/.*/,namespace:'author'},()=>({loader:'json',contents:plans}))
  }}]
})
const {buildings,makeFloor,doorHeight,doorWidth}=await import(
  'data:text/javascript;base64,'+Buffer.from(result.outputFiles[0].contents).toString('base64'))
const levels={}
for(const [name,b] of Object.entries(buildings)){
 levels[name]={}
 for(let i=1;i<=b.floors;i++){
   const floor=makeFloor(name,i)
   levels[name][i]=floor.rooms.map(r=>({
    block:r.block,number:r.number,title:r.title,type:r.type,width:r.width,offset:r.offset,
    door:doorWidth(r),height:doorHeight(r)
   }))
 }
}
await writeFile('.work/partitions.json',JSON.stringify(levels))
