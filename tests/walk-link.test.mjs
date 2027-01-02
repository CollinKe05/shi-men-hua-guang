import {test} from 'node:test'
import {strict as assert} from 'node:assert'
import {readFileSync} from 'node:fs'
import {Ray,Vector3} from 'three'
import {campus,source} from './scene.mjs'

const {packView,unpackView,checkLanding,publicViewLink,defaultClock,readSun,Walkthrough}=await source(
 "export * from './src/walk-link.ts';export * from './src/sun.ts';export * from './src/walkthrough.ts'")
const sample={eye:new Vector3(-237.43881,1.712,-25.7),az:Math.PI*8.25,pit:-.23,fov:65,
 trees:false,neighbors:false,open:true,folded:true}

test('漫游视角保留眼高、环绕角、图层、校门和时间，分享时不带本机目录或网页凭据',()=>{
 const clock={minute:1205,strength:85,azimuth:177,clouds:49}
 const args=packView(sample,clock)
 const v=unpackView(args)
 assert.ok(v.eye.distanceTo(sample.eye)<.00001)
 assert.ok(Math.abs(v.az-Math.PI/4)<.00001&&Math.abs(v.pit-sample.pit)<.00001)
 for(const k of ['trees','neighbors','open','folded','fov'])assert.equal(v[k],sample[k])
 assert.deepEqual(readSun(args),clock)
 assert.equal(packView(v,clock).toString(),args.toString())
 const suffix='#'+args.toString()
 assert.equal(publicViewLink(args,new URL('https://guest:pass@example.org:8181/campus/?key=abc#old')),'https://example.org:8181/campus/'+suffix)
 assert.equal(publicViewLink(args,new URL('file:///C:/Users/test/School.html')),suffix)
 const usual=packView({...sample,trees:true,neighbors:true,open:false,folded:false},defaultClock)
 assert.deepEqual([...usual.keys()],['view','at'])
})

test('损坏的视角、过大的数字和非法视角范围不能直接传给相机',()=>{
 for(const at of ['','0,0.07,0,0,0','0,0.07,0,0,0,65,1','NaN,0.07,0,0,0,65','0,1e3,0,0,0,65',
  '0,0.07,0,0,0,Infinity','0,.07,0,0,0,65','870,1,0,0,0,65','0,-1,0,0,0,65','0,1,0,181,0,65',
  '0,1,0,0,90,65','0,1,0,0,0,1','0,1,0,0,0,179','1'.repeat(128)])
  assert.equal(unpackView(new URLSearchParams({view:'walk',at})),null,at)
 assert.equal(unpackView(new URLSearchParams({view:'area',at:'0,1,0,0,0,65'})),null)
})

test('原地恢复天佑楼 202、状元桥和西巷，不穿越路边物件或落到下层；双击街道受遮挡和开关约束',async()=>{
 const {nav,eyeHeight,root}=await campus()
 const live=new Walkthrough(new Map(),true)
 live.attach(nav)
 const valid=(x,y,z)=>checkLanding(new Vector3(x,y+eyeHeight,z),nav,live)
 assert.ok(valid(47.04773,3.918,-109.21691))
 assert.equal(live.location.building,'天佑楼')
 assert.equal(live.location.storey,2)
 assert.equal(live.location.room.number,'202')
 assert.ok(valid(89.05693,6.18674,-34.29851))
 assert.equal(valid(89.05693,6.44,-34.29851),false)
 assert.equal(valid(801,11,890),false)
 const {spots}=JSON.parse(readFileSync('model/curbside.json'))
 const [,x,z,y]=spots.find(s=>s[0]===4)
 assert.equal(valid(x,y,z),false)
 assert.ok(valid(-235,.072,-25.7))
 const ray=new Ray(new Vector3(-235,eyeHeight+.072,-25.7),new Vector3(-1,-.48,0).normalize())
 const point=nav.streetTarget(ray)
 assert.ok(point&&point.x< -238&&point.x> -239&&Math.abs(point.y-.072)<.06)
 assert.ok(valid(point.x,point.y,point.z))
 assert.equal(nav.streetTarget(ray,1),undefined)
 root.children.find(o=>o.name.startsWith('13')).visible=false
 assert.equal(nav.streetTarget(ray),undefined)
})
