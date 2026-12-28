import {test} from 'node:test'
import {strict as assert} from 'node:assert'
import {readFile} from 'node:fs/promises'
import {Vector3} from 'three'
import {campus,source} from './scene.mjs'
const places=JSON.parse(await readFile('model/地标.json','utf8'))
const {nav,gates,eyeHeight,fromLocal,buildings}=await campus()
const {landing,enclosingWing,clipOrbit,wingDistance,slide}=await source(
 "export * from './src/navigation.ts'; export * from './src/landmarks.ts'")
const bridge={x:76.91,z:-62.87,angle:Math.atan2(58.57,25.02)}
const gate={x:76.5,z:-152.4,angle:.766}
const P=(s,t=0)=>fromLocal(bridge,s,t)
const A=(s,t)=>fromLocal(gate,s,t)
const V=(x,z)=>({x,z})
const approx=(a,b,e=.017)=>assert.ok(Math.abs(a-b)<e,a+' 与 '+b+' 高差超过 '+e)
function walk(points,init=.15){
 let p=points[0],y=init
 const eye=new Vector3(p.x,y+eyeHeight,p.z)
 const heights=[]
 for(const q of points.slice(1)){
  const n=Math.ceil(Math.hypot(q.x-p.x,q.z-p.z)/.089)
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
test('校门花坛、铁门铰链和三处门洞',()=>{
 assert.equal(gates.leaves.length,6)
 const bed=A(0,-100.7)
 assert.equal(nav.floorAt(bed.x,bed.z,.15),null)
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
