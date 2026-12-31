import {test} from 'node:test'
import {strict as assert} from 'node:assert'
import {Vector3} from 'three'
import {readFileSync} from 'node:fs'
import {campus,source} from './scene.mjs'
import {probe,offsetPath} from './sweep.mjs'
const {nav,gates,root,buildings,fromLocal,toLocal,eyeHeight}=await campus()
const {Walkthrough,makeFloor,ClassWalk,DormWalk,entries,slide,meshSelection,FloorIndex,walkToClass}=await source(
 "export * from './src/walkthrough.ts';export * from './src/route.ts';export * from './src/navigation.ts';export * from './src/plans.ts';export * from './src/section.ts'")
const floors=new FloorIndex()
root.traverse(o=>{
 if(!o.isMesh)return
 for(let p=o;p;p=p.parent){
  const key=meshSelection.get(p.name)||meshSelection.get(p.userData.name?.replaceAll(' ','_'))
  if(key){floors.add(o,key,p.userData.name||p.name);break}
 }
})
const data=name=>JSON.parse(readFileSync('model/'+name+'.json','utf8'))
const live=new Walkthrough(new Map(),true)
live.attach(nav)
gates.wanted=true;gates.tick(1)
const {planWalk,landing,districtViews}=await source("export * from './src/guide.ts'; export * from './src/landmarks.ts'")
const allPlaces=data('地标')
const byName=name=>allPlaces.find(p=>p.name===name)

test('剖面复用实体楼板，全楼栋入口和房间落点检查',()=>{
 const misses=[]
 let count=0,n=0
 for(const [name,b] of Object.entries(buildings)){
  live.hide()
  if(!nav.approach(name,0)?.entry)misses.push(name+' 无室外入口')
  for(let floor=1;floor<=b.floors;floor++){
   const level=makeFloor(name,floor),cut=floors.section(level,new Map())
   n++
   assert.ok(cut.group.children.some(m=>m.userData.shared))
   for(const r of level.rooms){
    const p=cut.spawn(r),foot=level.elevation+.013
    const eye=new Vector3(p.x,foot+eyeHeight,p.z)
    live.update(eye)
    if(nav.floorAt(p.x,p.z,foot)===null||live.location?.room?.number!==r.number||live.location?.building!==name)
     misses.push([name,r.number])
    if(r.type!=='foyer'){
     // Probe both cheeks of the doorway and both side partitions on
     // the actual compressed building, not a second set of test walls.
     for(const s of [-1,1]){
      const side=fromLocal(r,s*(r.width/2-.061),0)
      if(nav.floorAt(side.x,side.z,foot)!==null)misses.push([name,r.number,'侧墙',s])
      const jamb=fromLocal(r,s*(r.width*.422),r.depth/2-.064)
      if(nav.floorAt(jamb.x,jamb.z,foot)!==null)misses.push([name,r.number,'门侧',s])
     }
    }
    count++
   }
   cut.dispose()
  }
 }
 console.log(n+' 个楼层，'+count+' 个落脚点')
 assert.deepEqual(misses,[])
})
test('带家具双向步行通过所有门洞、外廊、折返梯、天桥与入口',()=>{
 const routes=data('routes'),misses=[]
 const counts={}
 for(const [index,r] of routes.entries()){
  for(const reverse of [false,true]){
   const [x,z]=reverse?r.path.at(-1):r.path[0]
   live.update(new Vector3(x,(reverse?r.end:r.start)+eyeHeight,z))
   const res=probe(nav,r,reverse,r.name.startsWith('状元桥')||r.title==='餐厅前廊'?.0024:.091,p=>live.update(p))
   if(res.tag)misses.push([index,r.name,r.title,r.level,res])
   else{
    const a=counts[r.kind]??={runs:0,step:0}
    a.runs++
    a.step=+Math.max(a.step,res.worst).toFixed(5)
   }
  }
 }
 console.table(counts)
 assert.deepEqual(misses,[])
 assert.ok(counts.连廊.step<.055 && counts.房门.step<.082 && counts.楼梯.step<.181)
})
test('折返梯的四个接缝在压缩后仍有承托，检查中心及两侧的毫米级落点',()=>{
 const gaps=[]
 let count=0
 live.hide()
 for(const r of data('routes').filter(r=>r.kind==='楼梯')){
  const outside=r.title==='清泉旁露天梯'
  const path=outside?r.path.slice(1,-1):r.path
  const inset=outside?.905:buildings[r.name].wings[r.wing].corridor/2+.282
  for(const [end,bend,datum] of [[0,1,r.start],[3,2,r.end]]){
   const [x,z]=path[end],[u,v]=path[bend]
   const len=Math.hypot(u-x,v-z),dx=(u-x)/len,dz=(v-z)/len
   for(const [d,h] of [[inset,datum],[len-.79,(r.start+r.end)/2]]){
    for(const side of [-.36,0,.36]){
     for(const mm of [-3,-1,-.5,-.2,-.05,0,.05,.2,.5,1,3]){
      const a=d+mm/1000
      const sample=nav.floorAt(x+dx*a-dz*side,z+dz*a+dx*side,h)
      count++
      if(sample===null||Math.abs(h-sample)>.189){
       gaps.push([r.name,r.level,end,d,side,mm,sample])
      }
     }
    }
   }
  }
 }
 console.log(count+' 处接缝采样，异常 '+gaps.length)
 assert.deepEqual(gaps.slice(0,10),[])
})
test('通道两侧保留步行净宽，偏离中线也能双向穿过门洞、平台和转弯处',()=>{
 const clearance={房门:.26,走廊:.45,楼梯:.36,连廊:.34,通道:.35,庭院桥:.54}
 const failures=[]
 let count=0
 for(const r of data('routes')){
  assert.ok(clearance[r.kind]>0,'未指定净宽 '+r.kind)
  for(const side of [-1,1]){
   const path=offsetPath(r.path,side*clearance[r.kind])
   for(const reverse of [false,true]){
    const [x,z]=reverse?path.at(-1):path[0]
    live.update(new Vector3(x,(reverse?r.end:r.start)+eyeHeight,z),true)
    const hit=probe(nav,{...r,path},reverse,reverse?.072:.095,p=>live.update(p))
    count++
    if(hit.tag)failures.push([r.name,r.title,r.level,side,hit])
   }
  }
 }
 console.log(count+' 次侧向偏移往返，异常 '+failures.length)
 assert.deepEqual(failures.slice(0,15),[])
})
test('从校门出发沿完整路线实际走到每间房并原路返回，禁止瞬移或直接设置高度',()=>{
 const {points,destinations,labels}=data('directions')
 const targets=new Map(),branches=points.map(()=>[])
 for(const [name,b] of Object.entries(buildings))for(let f=1;f<=b.floors;f++){
  for(const r of makeFloor(name,f).rooms){
   const key=name+'/'+r.number
   assert.ok(Number.isInteger(destinations[key]),'缺少路线 '+key)
   targets.set(destinations[key],key)
  }
 }
 assert.equal(targets.size,Object.keys(destinations).length)
 for(const [id,[parent]] of points.entries())if(id)branches[parent].push(id)
 const [,x,z]=points[0],eye=new Vector3(x,nav.floorAt(x,z,.112)+eyeHeight,z)
 live.update(eye,true)
 const errors=[]
 let rooms=0,distance=0
 function advance(id,reverse){
  const [parent,,,label]=points[id]
  const [,x,z]=points[reverse?parent:id]
  const dx=x-eye.x,dz=z-eye.z,l=Math.hypot(dx,dz),n=Math.max(1,Math.ceil(l/(reverse?.087:.063)))
  for(let k=0;k<n;k++){
   if(!nav.move(eye,dx/n,dz/n)){
    errors.push([id,labels[label],reverse?'返回':'进入',eye.toArray().map(n=>+n.toFixed(3)),x,z])
    return false
   }
   live.update(eye)
  }
  distance+=l
  return true
 }
 // Each common section is walked once per direction, with no restart at
 // a building entrance or staircase. A failed branch cannot mask failures
 // in its siblings. Recovery is recorded as a test failure in either case.
 function visit(id){
  if(targets.has(id)){
   const actual=live.location?.building+'/'+live.location?.room?.number
   if(actual!==targets.get(id))errors.push([id,targets.get(id),actual])
   rooms++
  }
  for(const child of branches[id]){
   const previous=eye.clone()
   if(advance(child,false)){
    visit(child)
    if(advance(child,true)&&previous.distanceTo(eye)<.083)continue
    errors.push([id,child,'无法沿原路返回'])
   }
   eye.copy(previous);live.update(eye,true)
  }
 }
 visit(0)
 console.log('校门出发，'+rooms+' 处终点，去重往返 '+Math.round(distance)+' 米，异常 '+errors.length)
 assert.deepEqual(errors.slice(0,20),[])
 assert.equal(rooms,targets.size)
})
test('校内岔路与跨楼连廊逐条双向实走，终点必须落在对应高度',()=>{
 const {points,links,heights,labels}=data('directions')
 assert.equal(points.length,heights.length)
 assert.ok(links.length>100)
 const errors=[]
 gates.wanted=true;gates.tick(1)
 for(const [left,right,tag] of links)for(const [a,b] of [[left,right],[right,left]]){
  const [,x,z]=points[a],[,u,v]=points[b]
  const eye=new Vector3(x,heights[a]/1000+eyeHeight,z)
  live.update(eye,true)
  const n=Math.max(1,Math.ceil(Math.hypot(u-x,v-z)/.083))
  for(let j=0;j<n;j++){
   if(!nav.move(eye,(u-x)/n,(v-z)/n)){errors.push([a,b,labels[tag],'受阻',eye.toArray()]);break}
   live.update(eye)
  }
  if(Math.abs(eye.y-eyeHeight-heights[b]/1000)>.045)errors.push([a,b,labels[tag],'高度',eye.y])
 }
 console.log(links.length+' 条额外通路，异常 '+errors.length)
 assert.deepEqual(errors.slice(0,6),[])
})
test('从当前位置换教室、上下楼、过桥、进入庭园并步行回校门，全程不重设视点',async()=>{
 const r=walkToClass().room
 const eye=new Vector3(r.x,makeFloor('天佑楼',2).elevation+.013+eyeHeight,r.z)
 live.update(eye,true);gates.wanted=false;gates.tick(1)
 const list=[['天佑楼','201'],['天佑楼','305'],['文叙楼','202'],['芝庭堂','201'],
   ['状元桥'],['孔子像'],['科学楼前凉亭'],['科学楼','202'],['天佑楼','202'],['石门校门']]
 let az=0
 for(const [name,number] of list){
  const at=eye.clone(),place=byName(name)
  const room=number?makeFloor(name,Number(number[0])).rooms.find(r=>r.number===number):undefined
  if(number)assert.ok(room,name+number)
  const route=await planWalk(nav,eye,place,room)
  assert.ok(eye.equals(at),name+' 规划期间视点变化')
  assert.ok(Math.hypot(route.start.x-at.x,route.start.z-at.z)<.001)
  if(number==='201'&&name==='天佑楼')assert.ok(route.total<31,route.total+' 邻室绕路')
  route.yaw=az
  let result
  for(let i=0;i<12000&&!result;i++){
   const dt=i%3?.087:.17
   result=route.step(eye,dt,(dx,dz)=>{
    slide(dx,dz,(x,z)=>nav.move(eye,x,z));live.update(eye)
   })
   gates.tick(Math.min(.079,dt),eye)
  }
  az=route.yaw
  const context=route.title+' '+route.index+' '+JSON.stringify(route.stops[route.index])+' 当前位置 '+eye.toArray()
  console.log('从原位步行至',route.title,Math.round(route.total)+' 米',result)
  assert.equal(result,'arrived',context)
  assert.ok(Math.hypot(eye.x-route.finish.x,eye.z-route.finish.z,eye.y-route.finish.y)<.056,context)
  if(room)assert.equal(live.location?.building+'/'+live.location?.room?.number,name+'/'+number,context)
 }
})
async function follow(eye,place,room){
 const start=eye.clone()
 const route=await planWalk(nav,eye,place,room)
 assert.ok(eye.equals(start),'规划时移动了视点')
 let result
 for(let frame=0;frame<14500&&!result;frame++){
  result=route.step(eye,frame%3?.152:.086,(dx,dz)=>{
   slide(dx,dz,(x,z)=>nav.move(eye,x,z))
   live.update(eye)
  })
  gates.tick(.079,eye)
 }
 const info=route.title+' 从 '+start.toArray()+' 出发，第 '+route.index+' 段，当前位置 '+eye.toArray()
 assert.equal(result,'arrived',info)
 assert.ok(eye.distanceTo(route.finish)<.069,info)
 return route.total
}
test('依次步行至全部地标，途中不切换视点',async()=>{
 const eye=landing(nav).eye
 gates.wanted=false;gates.tick(1)
 live.update(eye,true)
 let length=0
 for(const place of allPlaces)length+=await follow(eye,place)
 console.log(allPlaces.length+' 个地标，连续步行 '+Math.round(length)+' 米')
})
test('从各周边机位原地步行到正门，途中不移动起点也不穿过街边住宅',async()=>{
 const gate=byName('石门校门')
 let length=0
 for(const view of districtViews){
  const eye=landing(nav,byName(view.start),view.foot).eye
  live.update(eye,true)
  length+=await follow(eye,gate)
 }
 console.log(districtViews.length+' 个周边机位，合计回校 '+Math.round(length)+' 米')
})
test('从家具背后、泳池边、舞台和各类室内的远角找回房门',async()=>{
 const tree=data('directions'),kinds=new Map()
 // Pick the largest example of each kind, then flood from its doorway at
 // sub-footstep resolution. Include only points actually reachable on foot.
 for(const [name,b] of Object.entries(buildings))for(let f=1;f<=b.floors;f++){
  for(const room of makeFloor(name,f).rooms){
   const prev=kinds.get(room.type)?.room
   if(!prev||prev.width*prev.depth<room.width*room.depth)kinds.set(room.type,{name,room})
  }
 }
 function walk(p,x,z){
  const q=p.clone(),n=Math.max(1,Math.ceil(Math.hypot(x-p.x,z-p.z)/.086))
  for(let k=0;k<n;k++)if(!nav.move(q,(x-p.x)/n,(z-p.z)/n))return
  return q
 }
 let count=0
 for(const {name,room} of kinds.values()){
  const id=tree.destinations[name+'/'+room.number]
  const [,x,z]=tree.points[id],origin=toLocal(room,x,z)
  const first=new Vector3(x,tree.heights[id]/1000+eyeHeight,z)
  live.update(first,true)
  const reached=new Set([0]),visits=[{i:0,j:0,eye:first}]
  for(let k=0;k<visits.length;k++){
   const {i,j,eye}=visits[k]
   for(const [u,v] of [[-1,0],[0,-1],[0,1],[1,0]]){
    const a=i+u,b=j+v,key=a*1024+b
    if(reached.has(key))continue
    const xx=origin.x+a*.265,zz=origin.z+b*.265
    if(Math.abs(xx)>=room.width/2-.21||Math.abs(zz)>=room.depth/2-.21)continue
    const p=fromLocal(room,xx,zz),next=walk(eye,p.x,p.z)
    if(next){visits.push({i:a,j:b,eye:next});reached.add(key)}
   }
  }
  const seeds=[]
  for(let k=visits.length-1;k>0&&seeds.length<6;k--){
   const p=visits[k].eye
   if(seeds.some(s=>s.distanceTo(p)<Math.min(room.width,room.depth)*.21))continue
   if(seeds.length>=2&&walk(p,x,z))continue
   seeds.push(p)
  }
  assert.ok(seeds.length,name+' '+room.number+' 没有可走的角落')
  for(const seed of seeds){
   const eye=seed.clone()
   live.update(eye,true)
   await follow(eye,byName(name),room)
   count++
  }
 }
 console.log(kinds.size+' 类空间，'+count+' 个房间深处的起点')
})
test('教室讲台可踏上，体育馆舞台两翼能上下，侧面不允许穿入',()=>{
 function crossing(name,number,local,start,end){
  const level=makeFloor(name,Number(number[0])),r=level.rooms.find(r=>r.number===number)
  const y=level.elevation+.013
  const path=local.map(([x,z])=>{const p=fromLocal(r,-r.width/2+x,z);return [p.x,p.z]})
  for(const back of [false,true]){
   const [x,z]=back?path.at(-1):path[0]
   live.update(new Vector3(x,(back?end:start)+y+eyeHeight,z),true)
   const hit=probe(nav,{path,start:y+start,end:y+end},back,.038,p=>live.update(p))
   assert.equal(hit.tag,undefined,JSON.stringify(hit))
   assert.ok(hit.worst>.125&&hit.worst<.216,hit.worst)
  }
 }
 crossing('天佑楼','202',[[1.789,0],[1.789,-1.47],[.891,-1.47]],0,.134)
 for(const side of [-1,1]){
  const z=8.224*side
  crossing('冯志强体艺楼','201',[[10,z],[4.82,z],[4.82,0]],0,.968)
 }
 const level=makeFloor('冯志强体艺楼',2),r=level.rooms[0]
 const p=fromLocal(r,-r.width/2+6.256,0)
 assert.equal(nav.floorAt(p.x,p.z,level.elevation+.013),null)
})
test('用不同帧率完成上课路线，开门、暂停、转弯、上楼、进教室、自由退回外廊',()=>{
 for(const dt of [.013,.05,.079,.18]){
  const route=new ClassWalk(),p=route.start
  live.hide();gates.wanted=false;gates.tick(1)
  const eye=new Vector3(p.x,eyeHeight+.112,p.z)
  live.update(eye,true)
  let result
  route.paused=true
  route.step(eye,dt,()=>assert.fail('暂停时移动'))
  route.paused=false
  for(let frame=0;frame<15000&&!result;frame++){
   result=route.step(eye,dt,(dx,dz)=>{
    slide(dx,dz,(x,z)=>nav.move(eye,x,z));live.update(eye)
   })
   gates.tick(Math.min(.079,dt),eye)
  }
  assert.equal(result,'arrived')
  assert.equal(live.location?.room?.number,'202')
  assert.equal(live.location?.area,'房间')
  const r=walkToClass().room,at=fromLocal(r,0,(r.depth+r.corridor)/2)
  const dx=(at.x-eye.x)/110,dz=(at.z-eye.z)/110
  for(let i=0;i<110;i++){assert.ok(nav.move(eye,dx,dz));live.update(eye)}
  assert.equal(live.location?.area,'走廊')
  assert.equal(live.location?.storey,2)
 }
})
test('校门带路在不同帧率下走过状元桥、跨路连廊、半层平台并进入大房间和宿舍',()=>{
 const targets=[
  ['芝庭堂','201'],['高一宿舍区','301'],['飞鸿楼','202'],['启沅楼','501'],
  ['办公楼','413'],['科学楼','201'],['冯志强体艺楼','201'],['天佑楼','707'],
  ['学生宿舍 A','614'],['南门','101'],['有为楼','604'],['四友图书馆','101']
 ]
 for(const [name,number] of targets){
  const level=makeFloor(name,Number(number[0]))
  const room=level.rooms.find(r=>r.number===number)
  assert.ok(room,name+' '+number+' 房间不存在')
  for(const interval of [.053,.18]){
   const guide=new ClassWalk(name,room),start=guide.start
   const eye=new Vector3(start.x,eyeHeight+.112,start.z)
   live.hide();gates.wanted=false;gates.tick(1);live.update(eye,true)
   let result
   for(let frame=0;frame<13500&&!result;frame++){
    const dt=frame%11?interval:.031
    result=guide.step(eye,dt,(dx,dz)=>{
     slide(dx,dz,(x,z)=>nav.move(eye,x,z));live.update(eye)
    })
    gates.tick(Math.min(.079,dt),eye)
   }
   const info=name+' '+number+' '+interval+'s '+guide.index+' '+JSON.stringify(guide.stops[guide.index])
   assert.equal(result,'arrived',info)
   assert.equal(live.location?.building,name,info)
   assert.equal(live.location?.room?.number,number,info)
   assert.equal(live.location?.storey,level.storey,info)
  }
 }
})

test('正门沿广场和操场南侧直达 4 号楼走廊，步行中不切镜头或选房',()=>{
 for(const dt of [.016,.054,.18]){
  const route=new DormWalk(),p=route.start
  assert.ok(route.total>260&&route.total<355)
  assert.ok(route.stops.find(t=>t.label==='操场南侧步道'))
  const eye=new Vector3(p.x,eyeHeight+.112,p.z)
  gates.wanted=false;gates.tick(1)
  live.hide();live.update(eye,true)
  let result
  for(let frame=0;frame<14000&&!result;frame++){
   const last=eye.clone()
   result=route.step(eye,dt,(dx,dz)=>{
    slide(dx,dz,(x,z)=>nav.move(eye,x,z));live.update(eye)
   })
   assert.ok(Math.hypot(eye.x-last.x,eye.z-last.z)<=dt*4.27)
   assert.ok(Math.abs(eye.y-last.y)<.34)
   gates.tick(Math.min(.079,dt),eye)
  }
  assert.equal(result,'arrived',dt+' @ '+JSON.stringify(route.stops[route.index]))
  assert.equal(live.location?.building,'4 号楼')
  assert.equal(live.location?.area,'走廊')
  assert.equal(live.location?.storey,1)
 }
})
