import {test} from 'node:test'
import {strict as assert} from 'node:assert'
import {readFile} from 'node:fs/promises'
import {Vector3,Ray,Raycaster,DoubleSide} from 'three'
import {campus,source} from './scene.mjs'
const places=JSON.parse(await readFile('model/地标.json','utf8'))
const {root,nav,gates,eyeHeight,fromLocal,buildings}=await campus()
const {entries,landing,landmarkView,enclosingWing,clipOrbit,wingDistance,slide}=await source(
 "export * from './src/navigation.ts'; export * from './src/landmarks.ts'; export * from './src/plans.ts'")
const bridge={x:76.91,z:-62.87,angle:Math.atan2(58.57,25.02)}
const gate={x:76.5,z:-152.4,angle:.766}
const P=(s,t=0)=>fromLocal(bridge,s,t)
const A=(s,t)=>fromLocal(gate,s,t)
const V=(x,z)=>({x,z})
const approx=(a,b,e=.017)=>assert.ok(Math.abs(a-b)<e,a+' 与 '+b+' 高差超过 '+e)
function walk(points,init=.15,stride=.089){
 let p=points[0],y=init
 const eye=new Vector3(p.x,y+eyeHeight,p.z)
 const heights=[]
 for(const q of points.slice(1)){
  const n=Math.ceil(Math.hypot(q.x-p.x,q.z-p.z)/stride)
  for(let j=0;j<n;j++){
   assert.ok(nav.move(eye,(q.x-p.x)/n,(q.z-p.z)/n),'无法从 '+eye.toArray().join(',')+' 行至 '+JSON.stringify(q))
   const next=eye.y-eyeHeight
   approx(y,next,.288)
   y=next;heights.push(y)
  }
  p=q
 }
 return {min:Math.min(...heights),max:Math.max(...heights),last:y}
}
test('全部地标均可落地，楼栋进入提示指向目标，轨道相机不留在楼体内',()=>{
 const missed=[]
 for(const p of places){
  const start=landing(nav,p)
  if(!start){missed.push(p.name+' 无落脚点');continue}
  const {eye}=start
  if(enclosingWing(eye))missed.push(p.name+' 落在墙内')
  if(!Number.isFinite(start.az)||!Number.isFinite(start.pit)||nav.floorAt(eye.x,eye.z,eye.y-eyeHeight)===null)missed.push(p.name+' 初始视点无效')
  if(buildings[p.name]){
   const d=Object.entries(buildings).map(([n,b])=>[n,Math.min(...b.wings.map(w=>wingDistance(eye,w)))]).sort((a,b)=>a[1]-b[1])
   if(d[0][0]!==p.name||d[0][1]>14)missed.push(p.name+' 最近楼栋 '+d[0])
  }
 }
 let probes=0
 for(const b of Object.values(buildings))for(const w of b.wings){
  const center=new Vector3(w.x,(w.first+w.last-1)*.5*w.height,w.z)
  for(let j=0;j<8;j++){
   const eye=center.clone().add(new Vector3(Math.cos(j*.781),.083,Math.sin(j*.781)))
   clipOrbit(eye,center);probes++
   if(enclosingWing(eye,.59))missed.push('镜头仍在楼内 '+w.x+' '+w.z)
  }
 }
 console.log(places.length+' 处地标 / '+probes+' 个相机位置')
 assert.deepEqual(missed,[])
})

test('所有登记的入口都能沿中线和左右两侧通过，含各楼的次入口',()=>{
 for(const {point:[x,z],to:[u,v],name,wing} of entries){
  const len=Math.hypot(u-x,v-z)
  for(const offset of [-.35,0,.35]){
   const dx=(v-z)/len*offset,dz=(x-u)/len*offset
   const route=[V(x+dx,z+dz),V(u+dx,v+dz)]
   const y=nav.floorAt(x+dx,z+dz,.158)
   assert.notEqual(y,null,name+' 翼 '+wing+' 入口 '+offset)
   const result=walk(route,y,.071)
   walk(route.reverse(),result.last,.082)
  }
 }
})

test('本部南门和飞鸿楼入口正对，斑马线两头都能直接步行通过',()=>{
 const south=places.find(p=>p.name==='南门'),other=places.find(p=>p.name==='南区入口')
 approx(south.position[0],other.position[0],.01)
 const x=south.position[0]
 for(const offset of [-1.31,-.54,0,.54,1.31]){
  const road=[V(x+offset,63.6),V(x+offset,104.93),V(x+offset,115.096)]
  assert.ok(walk(road).max<.27)
  walk(road.reverse())
 }
 const here=[V(x,115.096),V(-109.244,128.329),V(-109.15,138.15),V(-109.17,140.44)]
 approx(walk(here).last,.298)
 walk(here.reverse(),.298)
})
test('玉泉以白桥分隔，东半圈有栏杆，西半圈开放',()=>{
 const east=[],west=[]
 root.traverse(o=>{
  if(!o.isMesh||o.material.name!=='金属'||![o,o.parent].some(part=>part.userData.name?.includes('玉泉 · 东岸围栏')))return
  const v=new Vector3(),p=o.geometry.attributes.position
  for(let i=0;i<p.count;i++){
   v.fromBufferAttribute(p,i).applyMatrix4(o.matrixWorld)
   if(v.y>1.33&&v.y<1.53)(v.x>74?east:west).push(v.x)
  }
 })
 assert.ok(east.length>280,'东岸栏杆采样 '+east.length)
 assert.equal(west.length,0)
 assert.ok(Math.min(...east)>74.94)
})
test('饭堂后路、风雨廊和操场西侧宿舍步道可双向同行',()=>{
 const tr=(x,z)=>fromLocal({x:-47.35,z:-147.35,angle:.156},x,z)
 const c=(x,z)=>fromLocal({x:-63.11,z:-45.145,angle:.177},x,z)
 for(const offset of [-.47,0,.47]){
  const back=[V(43.3,71),V(44.226,77.57),V(47.41,80.21+offset),V(126.54,80.31+offset),V(129.57,77.5),V(130.1,68.67)]
  const covered=[c(offset,-9.421),c(offset,9.214)]
  for(const route of [back,covered]){
   const result=walk(route)
   assert.ok(result.max<.27)
   walk(route.reverse(),result.last)
  }
 }
 const west=[[-49.25,-31],[-59.91,-30.28],[-60.119,.238],[-58.005,4.47],[-57.982,6.51],[-57.887,17.144],[-56.282,22.421],[-56.127,39.48],[-55.821,46.948],[-51.223,61.667],[-42.96,76.7],[-30.664,88.63],[-15.302,91.183],[0,91.732]].map(p=>tr(...p))
 assert.ok(walk(west).max<.29)
 walk(west.reverse())
})
test('两座亭子从园路入内，滴水园三个石环可沿踏石和台阶往返',()=>{
 for(const {x,z,angle,length,floor} of [
  {x:176.43,z:-72.08,angle:-1.096,length:10,floor:.175},
  {x:105.49,z:-149.21,angle:.816,length:8,floor:.298}
 ]){
  for(const offset of [-.55,0,.55]){
   const pt=d=>fromLocal({x,z,angle},offset,d)
   const inbound=walk([pt(length),pt(0)],.112,.078)
   approx(inbound.last,floor)
   walk([pt(0),pt(length)],floor,.113)
  }
 }
 const terraces=[V(138.72,-96.627),V(147.657,-103.9),V(150.32,-92.624)]
 for(const p of terraces)for(const q of terraces){
  if(p===q)continue
  const angle=Math.atan2(q.z-p.z,q.x-p.x)
  for(const offset of [-.36,0,.36]){
   const start=fromLocal({...p,angle},3.18,offset)
   const end=fromLocal({...q,angle},-3.18,offset)
   const {min,last}=walk([start,end],.423,.063)
   assert.ok(min<.16)
   approx(last,.423,.032)
  }
 }
})
test('地标在宽屏与竖屏使用相同机位，人像脸部和碑座无遮挡',()=>{
 const plants=root.children.find(o=>o.name.startsWith('09'))
 const rad=Math.PI/180, hits=[]
 for(const p of places)for(const near of [false,true]){
  const a=landmarkView(p,near,1.6),b=landmarkView(p,near,390/844)
  assert.deepEqual({...a,fov:b.fov},b)
  assert.ok(b.fov>=a.fov&&b.fov<80,p.name)
  const yaw=rad*a.bearing,el=rad*a.elevation
  const direction=new Vector3(Math.sin(yaw)*Math.cos(el),Math.sin(el),-Math.cos(yaw)*Math.cos(el))
  const eye=new Vector3(...a.subject).addScaledVector(direction,a.distance)
  if(enclosingWing(eye,.6))hits.push(p.name+' 机位在楼内 '+near)
  if(p.category!=='人像')continue
  for(const frac of [.29,.7,.892,.938]){
   const v=new Vector3(...p.position)
   v.y*=frac
   const len=eye.distanceTo(v)
   const ray=new Raycaster(eye,v.sub(eye).normalize(),.015,len-.26)
   if(ray.intersectObjects(plants.children,true).length)hits.push([p.name,near,frac])
  }
 }
 assert.deepEqual(hits,[])
})
test('状元桥上层、两岸楼梯、低层步道及扇阶实际踏面双向通行',()=>{
 const deck=[V(79.16,-77.62),V(79.16,-68),P(-1),P(0),P(64),V(104,7.69),V(104.34,34.4)]
 const fan=[P(53.5,0),P(53.5,-3.76),V(106.27,-13.15),V(112.5,-11.21),V(118.72,-10.527),V(125,-11.47),V(130.9,-14.67),V(136.3,-19.7)]
 const lower=[P(7.3,1.725),P(49.6,1.725)]
 const a=walk(deck)
 approx(a.max,6.258);approx(a.last,4.598)
 approx(walk(deck.reverse(),4.598).last,.122,.087)
 approx(walk(lower).max,1.096);approx(walk(lower.reverse()).max,1.096)
 approx(walk(fan,5.248).last,.15,.09);approx(walk(fan.reverse()).last,5.248)
})
test('玉泉拱桥、桥头与两侧园路连续，左右移步也能走完',()=>{
 const path=[V(75.18,-101.43),V(74.93,-100.15),V(74.11,-97.21),V(73.07,-92.21),V(73.17,-86.33),V(73.89,-81.06),V(73.95,-80.27),V(77.89,-81.158)]
 for(const offset of [-.52,0,.52]){
  const route=path.map(p=>V(p.x+offset,p.z))
  const a=walk(route,.298,.012),b=walk(route.reverse(),a.last,.016)
  approx(a.max,1.712,.04);approx(b.max,1.712,.04)
  approx(a.last,.15,.067);approx(b.last,.298,.017)
 }
})
test('水面、桥栏与三座雕像不能穿越',()=>{
 const start=P(27),p=new Vector3(start.x,6.258+eyeHeight,start.z)
 slide(-Math.sin(bridge.angle)*8,Math.cos(bridge.angle)*8,(x,z)=>nav.move(p,x,z))
 assert.ok(Math.hypot(start.x-p.x,start.z-p.z)<3.72)
 assert.equal(nav.floorAt(67,-39,.15),null)
 for(const poi of places.filter(p=>p.category==='人像')){
  const [x,,z]=poi.position
  assert.equal(nav.floorAt(x,z,.15),null,poi.name+' 基座')
 }
})
test('外窗透视检查，塔楼、凸窗、门廊和旧贴窗不能堵住真实玻璃',()=>{
 const ray=new Ray(),world=nav.data.world,covered=[]
 const pts=[new Vector3(),new Vector3(),new Vector3()]
 let windows=0,unobstructed=0
 root.traverse(o=>{
  if(!o.isMesh||o.material.name!=='外窗')return
  const g=o.geometry
  for(let i=0;i<g.index.count;i+=3){
   pts.forEach((v,j)=>v.fromBufferAttribute(g.attributes.position,g.index.getX(i+j)).applyMatrix4(o.matrixWorld))
   const [a,b,c]=pts
   const direction=ray.direction.crossVectors(b.clone().sub(a),c.clone().sub(a)).normalize()
   // Use the triangle with the full bottom edge. Meshopt may reorder indices.
   const [l,r,top]=[...pts].sort((x,y)=>x.y-y.y)
   if(Math.abs(r.y-l.y)>.03||top.y-l.y<.22)continue
   windows++
   const distances=[]
   for(const u of [.10,.26,.413,.587,.74,.90]){
    ray.origin.copy(l).lerp(r,u).setY((l.y+top.y)*.5).addScaledVector(direction,.014)
    const hit=world.raycastFirst(ray,DoubleSide,0,2.72)
    if(hit)distances.push(+hit.distance.toFixed(2))
   }
   if(!distances.length)unobstructed++
   // A narrow external column or a tree may cover one of the six samples.
   if(distances.length>1)covered.push([o.parent.userData.name,l.toArray(),distances])
  }
 })
 console.log(windows+' 扇外窗，'+unobstructed+' 扇的六个采样点均无遮挡')
 assert.ok(windows>1500)
 assert.deepEqual(covered,[])
})
test('校门花坛、铁门铰链和三处门洞',()=>{
 assert.equal(gates.leaves.length,6)
 const bed=A(0,-72.39)
 assert.equal(nav.floorAt(bed.x,bed.z,.15),null)
 const outer=A(0,-100.7)
 assert.ok(nav.floorAt(outer.x,outer.z,.15)!==null,'旧花坛仍封住北环路入口')
 const mid=A(0,-87.62)
 assert.ok(gates.intersects(mid))
 const origin=A(0,-93.8),p=new Vector3(origin.x,.15+eyeHeight,origin.z)
 slide(-Math.sin(.766)*13,Math.cos(.766)*13,(x,z)=>nav.move(p,x,z))
 assert.ok(Math.hypot(origin.x-p.x,origin.z-p.z)<7.09)
 for(let i=0;i<60;i++)gates.tick(1/60,p)
 assert.ok(gates.wanted);assert.equal(gates.leaves[0].amount,1)
 assert.equal(gates.intersects(mid),false)
 for(const x of [0,-4.575,4.575])walk([A(x,-94),A(x,-80)])
 gates.wanted=false;gates.tick(1)
 assert.ok(gates.intersects(mid))
})

test('操场外圈分支分别接进 1、2、3、4 号楼的首层外廊并可原路走回',()=>{
 const tr=(x,z)=>fromLocal({x:-47.35,z:-147.35,angle:.156},x,z)
 const approaches=[
  [tr(-49.254,-31),tr(-59.83,-30.28),tr(-60.224,-22.882)],
  [tr(-57.887,17.144),tr(-56.282,22.421),tr(-56.184,24.194)],
  [tr(-42.96,76.7),tr(-56.982,76.619)],
  [tr(-30.664,88.63),tr(-32.473,88.852)]
 ]
 for(let i=0;i<4;i++){
  const name=(i+1)+' 号楼'
  const entry=entries.find(e=>e.name===name&&!e.priority)
  const points=[...approaches[i],V(...entry.point),V(...entry.to)]
  const inward=walk(points)
  approx(inward.last,buildings[name].base-.013,.052)
  walk(points.reverse(),inward.last)
 }
})
