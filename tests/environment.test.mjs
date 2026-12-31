import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import * as T from 'three'
import {campus,source} from './scene.mjs'
const {readSun,writeSun,defaultClock,solarAt,clockTime,advanceMinute,ReflectedWater,PlantLOD,CampusBatches,sourceLayer,districtViews,landing}=await source(
 "export * from './src/sun.ts';export * from './src/water.ts';export * from './src/vegetation.ts';export * from './src/batch.ts';export * from './src/landmarks.ts'")
const {root,district,nav,habitat,gates}=await campus()
const outside=root.children.find(g=>g.name.startsWith('13'))
const places=JSON.parse(await readFile('model/地标.json','utf8'))
function camera(x,y,z,tx,ty,tz){
 const c=new T.PerspectiveCamera(51,1.6,.07,3200)
 c.position.set(x,y,z);c.lookAt(tx,ty,tz);c.updateMatrixWorld(true)
 return c
}

test('光追首帧允许慢速编译，后台停留不计入超时',async()=>{
 const {TraceStartup}=await source("export {TraceStartup} from './src/tracing.ts'")
 const start=new TraceStartup()
 start.visible(1000,true)
 assert.match(start.status(47500,true),/编译.*45 秒/)
 start.visible(51000,false)
 assert.match(start.status(299000,true),/50 秒/)
 start.visible(301000,true)
 assert.match(start.status(305990,false),/首个采样.*50 秒/)
 assert.match(start.status(370990,false),/115 秒/)
 assert.throws(()=>start.status(371000,true),/超时/)
 const hidden=new TraceStartup()
 hidden.visible(0,false)
 hidden.visible(600000,true)
 assert.doesNotMatch(hidden.status(600100,true),/秒/)
})

test('日夜播放跨过午夜时不跳光，链接保留整分钟的暂停位置',()=>{
 assert.equal(advanceMinute(1438.5,.75,3),.75)
 assert.equal(clockTime(advanceMinute(1100,1.28,3)),'18:23')
 assert.equal(clockTime(1439.999),'23:59')
 const at=minute=>solarAt({...defaultClock,minute})
 for(const m of [0,365,1120]){
  const a=at((m-.0001+1440)%1440),b=at(m+.0001)
  assert.ok(a.lightDir.distanceTo(b.lightDir)<1e-5)
  assert.ok(a.sun.distanceTo(b.sun)<1e-5)
 }
 assert.equal(readSun(writeSun(new URLSearchParams(),{...defaultClock,minute:901.62})).minute,901)
})
test('从晴天到阴天，直射光逐渐消失，太阳位置与亮灯时间不变',()=>{
 for(const minute of [388,555,745,1101,1123,1200]){
  const state=clouds=>solarAt({...defaultClock,minute,clouds})
  const clear=state(0)
  let prev=clear
  for(let i=1;i<=100;i++){
   const current=state(i)
   assert.ok(current.intensity<=prev.intensity&&current.ambient>=prev.ambient)
   assert.ok(current.sun.equals(clear.sun))
   assert.equal(current.street,clear.street)
   prev=current
  }
  assert.equal(prev.disc,0)
  if(clear.dark===0)assert.equal(prev.intensity,0)
 }
})

test('太阳角度、钟点、晚霞与周边机位可以一同分享',()=>{
 const args=new URLSearchParams('view=area&side=lane&walk=1&time=18:21&sun=266&glow=83&clouds=78')
 const setting=readSun(args)
 assert.deepEqual(setting,{minute:1101,azimuth:266,strength:83,clouds:78})
 assert.equal(solarAt(setting).cover,.78)
 assert.equal(readSun(new URLSearchParams('clouds=103')).clouds,100)
 assert.ok(solarAt({...defaultClock,clouds:100}).intensity<solarAt({...defaultClock,clouds:0}).intensity)
 assert.notEqual(solarAt({...defaultClock,clouds:0}).key,solarAt(defaultClock).key)
 assert.equal(clockTime(388),'06:28')
 assert.equal(solarAt(setting).bearing,266)
 assert.ok(solarAt(setting).warm>solarAt({...setting,strength:0}).warm)
 assert.ok(solarAt({...setting,minute:740}).daylight>.99)
 assert.ok(solarAt({...setting,minute:1200}).street>.99)
 assert.ok(solarAt({...setting,minute:1200}).dark>.99)
 assert.ok(solarAt(defaultClock).sun.x>0)
 for(let minute=0;minute<1440;minute+=11){
  const s=solarAt({...defaultClock,minute})
  assert.ok(Math.abs(s.sun.length()-1)<1e-6&&s.lightDir.y>0)
 }
 assert.deepEqual(readSun(writeSun(args,setting)),setting)
 writeSun(args,defaultClock)
 assert.equal(args.toString(),'view=area&side=lane&walk=1')
 assert.deepEqual(readSun(new URLSearchParams('time=24:66&sun=no&glow=-1&clouds=bad')),defaultClock)
})

// Project the oriented bounds of the decoded meshes onto all four edge
// normals. A world-aligned box alone would reject most diagonal streets.
function rectangle(mesh,matrix){
 const g=mesh.geometry
 if(!g.boundingBox)g.computeBoundingBox()
 const b=g.boundingBox,c=b.getCenter(new T.Vector3()).applyMatrix4(matrix)
 const u=new T.Vector3().setFromMatrixColumn(matrix,0).multiplyScalar((b.max.x-b.min.x)/2)
 const v=new T.Vector3().setFromMatrixColumn(matrix,2).multiplyScalar((b.max.z-b.min.z)/2)
 const dx=Math.abs(u.x)+Math.abs(v.x),dz=Math.abs(u.z)+Math.abs(v.z)
 return {c,u,v,min:c.x-dx,max:c.x+dx,dz}
}
function overlaps(a,b){
 const d=new T.Vector3().subVectors(b.c,a.c)
 const radius=(p,s)=>Math.abs(s.dot(p.u))+Math.abs(s.dot(p.v))
 return [a.u,a.v,b.u,b.v].every(u=>Math.abs(u.dot(d))<radius(a,u)+radius(b,u)-.015*u.length())
}
test('周边每栋住宅独立，与相邻住宅及停放车辆的占地不相交',()=>{
 const plots=[]
 for(const m of outside.children){
  if(!m.isInstancedMesh||!(/^(近邻住宅|街边车辆)/.test(m.name)))continue
  for(const item of m.userData.transforms)plots.push(rectangle(m,m.matrixWorld.clone().multiply(item)))
 }
 assert.ok(district.totals.buildings>=1000&&district.totals.trees>=2000&&district.totals.cars>=280)
 assert.equal(plots.length,district.totals.buildings+district.totals.cars)
 assert.equal(nav.streetPlan.homes.length,district.totals.buildings)
 assert.equal(nav.streetPlan.cars.length,district.totals.cars)
 plots.sort((a,b)=>a.min-b.min)
 const collisions=[]
 for(let i=0;i<plots.length;i++){
  const a=plots[i]
  for(let j=i+1;j<plots.length&&plots[j].min<a.max;j++){
   const b=plots[j]
   if(Math.abs(b.c.z-a.c.z)<a.dz+b.dz&&overlaps(a,b))collisions.push([a.c,b.c])
  }
 }
 assert.deepEqual(collisions.slice(0,4),[])
 console.log('住宅、行道树与车辆',district.totals)
})
test('切换周边只改变校外碰撞，切换树木不影响建筑，全景不加载窗格细部',()=>{
 const street=camera(-158,2,90.7,-198,2,90.7)
 const hall=nav.floorAt(-21,-145,.16)
 assert.notEqual(hall,null)
 district.update(street,false,true)
 assert.equal(nav.streetPlan,undefined)
 assert.equal(nav.floorAt(-295,90.5,.14),null)
 assert.equal(nav.floorAt(-21,-145,.16),hall)
 district.update(street,true,true)
 assert.notEqual(nav.floorAt(-295,90.5,.14),null)
 const trees=outside.children.filter(m=>m.userData.tree)
 const detail=outside.children.filter(m=>m.userData.facade)
 assert.ok(trees.some(m=>m.visible)&&detail.some(m=>m.visible))
 const visible=outside.children.find(m=>m.visible&&m.name.startsWith('近邻住宅'))
 assert.ok(visible)
 const version=visible.instanceMatrix.version
 district.update(street,true,true,new T.Color('gray'),1)
 assert.equal(visible.instanceMatrix.version,version)
 district.update(street,true,false)
 assert.ok(trees.every(m=>!m.visible)&&visible.visible)
 district.update(camera(17,1110,401,17,0,-91),true,true)
 assert.ok(detail.every(m=>!m.visible))
 assert.equal(nav.floorAt(-21,-145,.16),hall)
})
test('每个街区视角均可落地并沿面向方向行走',()=>{
 assert.equal(new Set(districtViews.map(d=>d.key)).size,districtViews.length)
 for(const v of districtViews){
  const safe=landing(nav,places.find(p=>p.name===v.start),v.foot)
  assert.ok(safe,v.key)
  const {eye,az}=safe
  for(let i=0;i<8;i++)assert.ok(nav.move(eye,-.17*Math.sin(az),-.17*Math.cos(az)),v.key)
 }
})
test('锦鲤、黑天鹅、白鹅及绿头鸭分批游动，远离水岸时停止绘制',()=>{
 const lake=camera(68,2,-27,68,0,-34)
 const layer=root.children.find(l=>l.name.startsWith('12'))
 const count=kind=>layer.children.filter(c=>c.name===kind).reduce((n,c)=>n+c.instanceMatrix.count,0)
 assert.equal(count('鱼鳞'),137)
 assert.equal(count('羽毛'),26)
 assert.equal(habitat.update(lake,0,true),true)
 const bird=layer.children.find(c=>c.visible&&c.name==='羽毛')
 const a=new T.Matrix4(),b=new T.Matrix4()
 bird.getMatrixAt(0,a);habitat.update(lake,2,true);bird.getMatrixAt(0,b)
 assert.ok(!a.equals(b))
 assert.equal(habitat.update(lake,3,false),false)
 assert.ok(layer.children.every(c=>!c.visible))
})
test('湖面与锦鲤池按水位投影，复用反射并保证渲染失败后仍恢复场景',()=>{
 const water=new ReflectedWater(root,1),scene=new T.Scene(),prev={}
 const sheets=[]
 root.traverse(m=>{if(m.material?.name==='水面')sheets.push(m)})
 const renderer={
  shadowMap:{needsUpdate:true},target:prev,calls:0,
  getRenderTarget(){return this.target},setRenderTarget(t){this.target=t},
  render(_,cam){
   this.calls++;this.mirror=cam.position.y
   assert.ok(sheets.every(s=>!s.visible)&&cam.projectionMatrix.elements.every(Number.isFinite))
  }
 }
 const lake=camera(68.59,3,-20,68.59,0,-29.17)
 const pool=camera(96.55,4.91,-170.64,96.55,.582,-173.77)
 assert.ok(water.render(renderer,scene,lake,500,true,false))
 assert.ok(Math.abs(renderer.mirror-(2*.033-lake.position.y))<.01)
 assert.ok(water.render(renderer,scene,lake,540,true,false))
 assert.equal(renderer.calls,1)
 assert.ok(water.render(renderer,scene,pool,551,true,false))
 assert.ok(Math.abs(renderer.mirror-(2*.582-pool.position.y))<.01)
 assert.equal(renderer.calls,2)
 const sky=new T.Object3D()
 sky.visible=false
 renderer.render=()=>{assert.ok(sky.visible);throw Error('中断反射')}
 water.invalidate()
 assert.throws(()=>water.render(renderer,scene,lake,620,true,true,sky),/中断反射/)
 assert.equal(sky.visible,false)
 assert.ok(sheets.every(s=>s.visible)&&renderer.shadowMap.needsUpdate)
 assert.equal(renderer.target,prev);assert.equal(scene.background,null)
 assert.equal(water.render(renderer,scene,pool,900,false,false),false)
 water.dispose()
})
test('保留花木专用材质和可动校门，限制移动端合批的额外空间',()=>{
 const plants=new PlantLOD(root.children.find(l=>l.name.startsWith('09')),true)
 assert.ok(plants.groups.some(g=>g.detailed.material.name==='花瓣'))
 const kapok=plants.groups.find(g=>g.detailed.name.includes('木棉'))
 assert.ok(kapok.proxy.geometry.index.count<kapok.detailed.geometry.index.count/5)
 const b=new CampusBatches(root,true)
 assert.ok(b.stats.bytes<16*1024*1024&&b.stats.items>=750&&b.stats.batches<30)
 assert.ok(gates.leaves.length>0)
 for(const leaf of gates.leaves)leaf.node.traverse(m=>assert.ok(!m.layers.isEnabled(sourceLayer)))
 b.update(false);assert.equal(b.group.visible,false)
 b.update(true);assert.equal(b.group.visible,true)
 console.log('移动端静态合批',b.stats)
})
