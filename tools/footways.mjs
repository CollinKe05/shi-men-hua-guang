/** Build a connected centreline graph. Vertices on a corridor are ordered
 * by projected distance, never by door number. Short joiners are checked
 * with the same walker as the map, in both directions. */
const gap=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1])
export function footways({nav,fromLocal,buildings,makeFloor,entries,source},routes,allows,grid){
 const graph=new Map(),vertices=[],doors={},outdoor=[],warnings=[],segments=[]
 const point=(p,h)=>{
  const id=vertices.length+grid.n
  const node={p,h,id}
  vertices.push(node);return node
 }
 const edge=(a,b,path,label='',weight=1)=>{
  const l=path.slice(1).reduce((s,q,i)=>s+gap(path[i],q),0)
  const add=(s,t,via)=>{
   if(!graph.has(s.id))graph.set(s.id,[])
   graph.get(s.id).push({id:t.id,cost:Math.max(.0001,l*weight),path:via,label})
  }
  add(a,b,path);add(b,a,[...path].reverse())
 }
 const link=(a,b,path,label,weight)=>{
  if(!allows(path,a.h,b.h)||!allows([...path].reverse(),b.h,a.h))return false
  edge(a,b,path,label,weight);return true
 }
 const root=point([source.x,source.z],.112)
 outdoor.push(root)
 const rows=routes.filter(r=>r.kind==='走廊').map(r=>{
  const [a,b]=r.path,w=buildings[r.name].wings[r.wing]
  const p=fromLocal(w,-w.width/2,w.depth/2-w.corridor/2)
  const len=w.width
  return {a:[p.x,p.z],len,r,dx:(b[0]-a[0])/gap(a,b),dz:(b[1]-a[1])/gap(a,b),queue:[]}
 })
 function onRow(p,h,tag,optional=false){
  const list=[]
  for(const row of rows){
   if(Math.abs(row.r.start-h)>.052)continue
   const {a,dx,dz,len}=row
   const s=Math.max(.42,Math.min(len-.42,(p[0]-a[0])*dx+(p[1]-a[1])*dz))
   const q=[a[0]+s*dx,a[1]+s*dz]
   const d=gap(p,q)
   if(d<2.93)list.push({d,q,s,row})
  }
  for(const {d,q,s,row} of list.sort((a,b)=>a.d-b.d)){
   const v=point(q,row.r.start)
   const t=d<.00015?v:point(p,h)
   if(t!==v&&!link(v,t,[q,p],row.r.name))continue
   row.queue.push({s,v})
   return t
  }
  if(!optional)warnings.push(['走廊落点',tag,...p,h])
 }
 const junctions=[]
 const dock=(p,h)=>{
  let t=junctions.find(v=>gap(v.p,p)<.005&&Math.abs(v.h-h)<.02)
  if(!t){t=point(p,h);junctions.push(t)}
  return t
 }
 function xy(v){return [v.x,v.z]}
 const A=(x,y)=>xy(fromLocal({x:76.5,z:-152.4,angle:.766},x,y))
 const through=point(A(0,-80.96),.112)
 // Keep the route on the gate axis. It must also work while the leaves
 // open automatically in front of a walking user.
 if(link(root,through,[root.p,through.p],'石门校门'))outdoor.push(through)
 else warnings.push(['校门入口'])
 const B=(x,y=0)=>xy(fromLocal({x:76.91,z:-62.87,angle:Math.atan2(58.57,25.02)},x,y))
 const bank=dock([79.16,-67.23],4.352),dining=dock([104.34,34.34],4.598),step=point([79.16,-78.34],.112)
 if(link(step,bank,[step.p,[79.16,-77.48],[79.16,-69.1],bank.p],'状元桥北阶'))outdoor.push(step)
 else warnings.push(['状元桥北阶'])
 // The deck arches almost two metres above the chord between the two
 // abutments. Keep intermediate height samples for mid-bridge rerouting.
 const split=dock(B(53.5),5.248)
 const deck=[bank.p,B(-1),...[0,9,18,27,35,43,51].map(x=>B(x)),split.p]
 if(!link(bank,split,deck,'状元桥')||
    !link(split,dining,[split.p,B(56),B(63.7),[103.55,-.115],[104.08,7.69],[104.46,23.35],dining.p],'状元桥'))warnings.push(['状元桥桥面'])
 const fan=dock([136.3,-19.7],.15)
 if(link(split,fan,[split.p,B(53.5,-3.76),[106.27,-13.15],[112.5,-11.21],[118.72,-10.527],[125,-11.47],[130.9,-14.67],fan.p],'状元桥扇阶',1.16))outdoor.push(fan)
 else warnings.push(['状元桥扇阶'])
 const low=x=>B(x,1.725)
 const north=dock(low(7.3),.15),south=dock(low(49.6),.15)
 if(link(north,south,[north.p,low(10.45),low(28.5),low(46.55),south.p],'状元桥下层步道'))outdoor.push(north,south)
 else warnings.push(['状元桥下层步道'])
 const crossings={扇阶:fan,主桥:split,下层北口:north,下层南口:south}
 const forward=fromLocal
 const anchors=[]
 for(const r of routes){
  const {name,level,kind,title,start,end,path}=r
  if(kind==='走廊'||title==='通向五层')continue
  const begin=path[0],finish=path.at(-1)
  const tag=name+' '+level+'F '+title
  if(kind==='房门'){
   const w=buildings[name].wings[r.wing],q=w.corridor?onRow(begin,start,tag):point(begin,start)
   if(!q)continue
   if(!w.corridor)outdoor.push(q)
   const v=point(finish,end)
   doors[name+'/'+title.split(' ')[0]]=v
   edge(q,v,path,'走进房间')
  }else if(kind==='通道'||kind==='庭院桥'){
   const head=point(begin,start),t=onRow(finish,end,tag)
   if(!t)continue
   edge(head,t,path,kind==='庭院桥'?title:name+'入口')
   outdoor.push(head)
   anchors.push(head)
  }else{
   let a=name.startsWith('状元桥—')?dock(begin,start):onRow(begin,start,tag)
   const b=onRow(finish,end,tag,kind==='连廊'&&['西弧廊','清泉北弧廊'].includes(title))
   if(!a||!b)continue
   edge(a,b,path,kind==='楼梯'?'楼梯':title,kind==='楼梯'?1.2:1)
  }
 }
 // Pilotis have sampled room positions but no partition or door.
 for(const [name,b] of Object.entries(buildings)){
  for(let f=1;f<=b.floors;f++){
   for(const r of makeFloor(name,f).rooms)if(r.type==='foyer'){
    const a=xy(forward(r,0,r.depth/2+r.corridor/2)),p=xy(forward(r,0,r.depth/2-.86))
    const from=onRow(a,b.base,name+' 架空层'),to=point(p,b.base)
    if(from&&link(from,to,[a,p],'架空层'))doors[name+'/'+r.number]=to
    else warnings.push(['架空层',name,r.number])
   }
  }
 }
 for(const ent of entries){
  if(ent.priority||anchors.some(a=>gap(a.p,ent.point)<.7))continue
  const target=onRow(ent.to,buildings[ent.name].base,ent.name+' 侧门',true)
  if(!target)continue
  const entry=point(ent.point,.147)
  if(link(entry,target,[ent.point,target.p],ent.name+'外廊'))outdoor.push(entry)
 }
 for(const row of rows){
  const vs=row.queue.sort((a,b)=>a.s-b.s).map(t=>t.v)
  const tag=row.r.name+' '+row.r.level+'F'
  for(let i=1;i<vs.length;i++)edge(vs[i-1],vs[i],[vs[i-1].p,vs[i].p],tag+' 外廊')
  if(!vs.length)warnings.push(['独立走廊',tag,row.r.wing])
  else segments.push([tag,row.r.wing,vs[0].id])
 }
 let unattached=0
 for(const s of outdoor){
  if(s===root)continue
  const candidates=[]
  const at=grid.index(...s.p)
  for(let i=-6;i<=6;i++)for(let j=-6;j<=6;j++){
   const id=at+i+j*grid.w
   if(!grid.cost[id])continue
   const p=grid.point(id),d=gap(p,s.p)
   if(d<4.14)candidates.push({id,p,d,h:grid.level[id]})
  }
  let count=0
  for(const t of candidates.sort((a,b)=>a.d*grid.cost[a.id]-b.d*grid.cost[b.id])){
   if(link(s,t,[s.p,t.p],'入口平台',1.03))count++
   if(count>=5)break
  }
  if(count===0)unattached++
 }
 if(unattached)console.log('地面入口位于内庭或较高的平台',unattached)
 return {vertices,graph,doors,warnings,root,segments,crossings}
}
