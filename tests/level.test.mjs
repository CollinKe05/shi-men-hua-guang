import {test} from 'node:test'
import {strict as assert} from 'node:assert'
import {build} from 'esbuild'
import {readFile} from 'node:fs/promises'
const bundle=await build({
 stdin:{contents:"export * from './src/interiors.ts'; export * from './src/plans.ts'",resolveDir:process.cwd(),loader:'ts'},
 bundle:true,format:'esm',platform:'node',write:false,legalComments:'none'
})
const subject=await import('data:text/javascript;base64,'+Buffer.from(bundle.outputFiles[0].contents).toString('base64'))
const {buildFloor,buildings,makeFloor,fromLocal,meshSelection,names}=subject
const points=JSON.parse(await readFile('model/地标.json','utf8'))
test('所有教学、生活、门房和图书馆均可进入',()=>{
 for(const p of points){
  if(['教学','生活'].includes(p.category)||['石门校门','南门','四友图书馆'].includes(p.name))assert.ok(buildings[p.name],p.name)
 }
 for(const n of Object.keys(buildings))assert.ok([...meshSelection.values()].includes(n),n)
 for(const n of ['科学楼前凉亭','孔子像','何维孜铜像','李景宗铜像'])assert.equal(meshSelection.get(n),n)
})
test('全量生成楼层，检查每间入口、过道、相邻墙体和视点',()=>{
 let rooms=0,floors=0,instances=0,failed=[]
 const types=new Set()
 for(const [name,b] of Object.entries(buildings))for(let i=1;i<=b.floors;i++){
  const level=makeFloor(name,i),scene=buildFloor(level)
  floors++
  assert.ok(level.rooms.length>0)
  assert.equal(new Set(level.rooms.map(r=>r.number)).size,level.rooms.length)
  for(const r of level.rooms){
   const label=[name,r.number,r.title].join(' / ')
   rooms++
   types.add(r.type)
   try{
    const spawn=scene.spawn(r)
    if(scene.blocked(spawn)||scene.roomAt(spawn)!==r)failed.push(label+' 初始位置冲突')
   }catch(e){failed.push(label+' '+e.message)}
   if(!scene.blocked(fromLocal(r,r.width*.5,0)))failed.push(label+' 侧墙缺失')
   if(r.corridor>0){
    for(let k=-4;k<7;k++)if(scene.blocked(fromLocal(r,0,r.depth/2+k*.181))){
     failed.push(label+' 入口堵塞 '+k)
     break
    }
    if(!scene.blocked(fromLocal(r,0,r.depth/2+r.corridor-.162)))failed.push(label+' 外廊未设护栏')
   }
  }
  scene.group.traverse(o=>{
   if(!o.isInstancedMesh)return
   instances+=o.count
   assert.ok(o.instanceMatrix.array.every(Number.isFinite))
   assert.ok(Number.isFinite(o.boundingSphere.radius))
  })
  scene.dispose()
 }
 console.log(Object.keys(buildings).length+' 栋 / '+floors+' 层 / '+rooms+' 间 / '+types.size+' 种场景 / '+instances+' 个室内实例')
 console.log('未覆盖类型',Object.keys(names).filter(n=>!types.has(n)))
 assert.equal(failed.length,0,failed.slice(0,10).join('\n'))
})
test('师生餐厅、楼层边界及宿舍类型',()=>{
 assert.throws(()=>makeFloor('芝庭堂',6))
 assert.deepEqual([1,2,3,4,5].map(i=>makeFloor('芝庭堂',i).rooms[0].type),['staff','canteen','canteen','special','special'])
 assert.ok(makeFloor('学生宿舍 A',2).rooms.some(r=>r.type==='bunk'))
 assert.equal(makeFloor('冯志强体艺楼',1).rooms[0].type,'pool')
 assert.equal(makeFloor('冯志强体艺楼',2).rooms[0].type,'gym')
})
