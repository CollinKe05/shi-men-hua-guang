import {Vector3} from 'three'

// Intersect the two offset segments at each bend. A translated centreline
// would be too close to one wall on a return stair, too far from the other.
export function offsetPath(path,distance){
 const normal=(p,q)=>{
  const x=q[0]-p[0],z=q[1]-p[1],l=Math.hypot(x,z)
  return l<.001?[0,0]:[-z/l,x/l]
 }
 return path.map((p,i)=>{
  const [a,b]=normal(i?path[i-1]:p,i?p:path[1])
  const [c,d]=normal(i===path.length-1?path[i-1]:p,i===path.length-1?p:path[i+1])
  const k=distance/Math.max(.712,1+a*c+b*d)
  return [p[0]+k*(a+c),p[1]+k*(b+d)]
 })
}

export function probe(nav,r,backwards=false,step=.091,report=null){
 const height=1.64
 const pts=backwards?r.path.toReversed():r.path
 const [x,z]=pts[0],start=backwards?r.end:r.start,end=backwards?r.start:r.end
 const eye=new Vector3(x,start+height,z)
 let worst=0,steps=0,distance=0
 function failure(tag,dx=0,dz=0){
  return {tag,x:+(eye.x+dx).toFixed(4),z:+(eye.z+dz).toFixed(4),y:+(eye.y-height).toFixed(4),backwards,steps}
 }
 const floor=nav.floorAt(eye.x,eye.z,start)
 if(floor===null)return failure('起点')
 eye.y=floor+height
 for(let i=1;i<pts.length;i++){
  const x=pts[i][0]-eye.x,z=pts[i][1]-eye.z
  const length=Math.hypot(x,z)
  distance+=length
  const n=Math.max(1,Math.ceil(length/step))
  for(let j=0;j<n;j++){
   const h=eye.y
   if(!nav.move(eye,x/n,z/n))return failure('受阻',x/n,z/n)
   worst=Math.max(worst,Math.abs(h-eye.y));steps++
   report?.(eye)
   if(worst>.2841)return failure('高差')
  }
 }
 if(Math.abs(eye.y-height-end)>.172)return failure('终点')
 return {distance,worst,steps}
}
export function checkRoutes(nav,routes,step){
 const failed=[],stats={},tested={}
 for(const [id,r] of routes.entries()){
  const t=stats[r.kind]??={trips:0,failed:0,steps:0,distance:0,worst:0}
  for(const reverse of [false,true]){
   const result=probe(nav,r,reverse,step)
   t.trips++
   if(result.tag){
    t.failed++
    failed.push({id,name:r.name,wing:r.wing,level:r.level,kind:r.kind,title:r.title,...result})
   }else{
    t.distance+=result.distance;t.steps+=result.steps;t.worst=Math.max(t.worst,result.worst)
   }
  }
  tested[r.name]=true
 }
 return {stats,failed}
}
