import {Vector3} from 'three'

// Public streets are optional in the viewer. Append these branches after
// the campus so hiding the district cannot change a route between rooms.
// Heights are measured on the finished geometry, including the bridge ramp.
export function streetRoutes({nav,eyeHeight,points,put,labels,links,heights},{axes,bridge}){
 const streetStart=points.length
 const point=id=>points[id].slice(1,3)
 const eye=new Vector3()
 function test(from,target,label,step){
  const [x,z]=point(from),[a,b]=target
  eye.set(x,heights[from]/1000+eyeHeight,z)
  const n=Math.max(1,Math.ceil(Math.hypot(a-x,b-z)/step))
  for(let i=0;i<n;i++)if(!nav.move(eye,(a-x)/n,(b-z)/n)){
   throw Error(label+' '+[x,z]+' → '+target+' 受阻于 '+eye.toArray().map(v=>+v.toFixed(3)))
  }
  return Math.round(1000*(eye.y-eyeHeight))
 }
 function branch(start,label,path){
  let id=start
  for(const p of path){
   const next=put(id,p.slice(0,2),label)
   if(next===id)continue
   heights[next]=test(id,point(next),label,.047)
   if(Math.abs(test(next,point(id),label,.053)-heights[id])>43)throw Error('街道高度不连续 '+label)
   id=next
  }
  return id
 }
 function connect(a,b,label){
  for(const [u,v] of [[a,b],[b,a]])if(Math.abs(test(u,point(v),label,.049)-heights[v])>43)throw Error('街道接口断开 '+label)
  if(!labels.includes(label))labels.push(label)
  links.push([a,b,labels.indexOf(label)])
 }
 function entrance(x,z){
  let closest=.75,id=-1
  for(let i=0;i<streetStart;i++){
   const [,a,b]=points[i],d=Math.hypot(x-a,z-b)
   if(heights[i]<360&&d<closest){closest=d;id=i}
  }
  if(id<0)throw Error('找不到门前通道 '+[x,z])
  return id
 }
 const [,zhongbei,beihuan,,,riversideNW,riversideSE,,,,westAlley,,,,,riversideGarden]=axes.map(a=>a.path)
 const front=branch(0,'正门前斑马线',[[162.36,-241.66]])
 branch(front,'北环路江堤',[[175,-255],[184,-260]])
 const north=branch(front,'北环路',[[142,-260],[109,-295]])
 branch(north,'北环路码头',[[116,-294],[130.095,-306.204]])
 const turn=branch(north,'北环路',[[101,-306]])
 branch(turn,'北环路',riversideNW.slice(0,4))
 branch(front,'北环路',[...beihuan.slice(3),...riversideSE.slice(1,5)])
 const west=branch(turn,'中北路',[...zhongbei.slice(4,-1).reverse(),[-162,-22]])
 const lane=branch(west,'西侧街巷',[[-204,-26],[-218,-25.869]])
 branch(lane,'西侧街巷',[[-235,-25.7],[-311,-25]])
 branch(lane,'西侧街巷',westAlley.slice(0,2).reverse())
 const crossing=branch(west,'中北路',[[-163,-1],[-163,44],[-162.8,90.8]])
 const shops=branch(crossing,'洪湖路',[[-194,90.8],[-217,91.2]])
 branch(shops,'洪湖路',[[-308,92.5]])
 connect(branch(shops,'西侧街巷',[[-217,86],[-218,2]]),lane,'西侧街巷')
 const south=branch(crossing,'洪湖路',[[-113.11,90.6]])
 connect(branch(south,'洪湖路斑马线',[[-113.11,85]]),entrance(-114.5,79.4),'南门')
 connect(branch(south,'洪湖路斑马线',[[-113.11,97]]),entrance(-114.5,100.1),'南区入口')
 const gardenWest=branch(south,'洪湖路',[[-53,90.3],[-45,90.15]])
 const garden=branch(gardenWest,'河畔花园',[[-44.8,206.75],[0,206.75],[5,205],[47,205],[62,217.5],[86,217.5]])
 branch(garden,'河畔花园',[[86.1,212.4]])
 const east=branch(gardenWest,'洪湖路',[[8,89],[186,88.5],[211.5,88.18]])
 const gardenEast=branch(east,'黄海路',[[210.45,201],[210.45,206.75]])
 branch(gardenEast,'黄海路',[[210.16,386]])
 connect(branch(garden,'河畔花园',[...riversideGarden.slice(3),[175,206.75]]),gardenEast,'河畔花园')
 const ramp=branch(east,'黄海路',[[215,38],[225,-5]])
 branch(ramp,'黄岐大桥',bridge.slice(1))
 console.log('周边步道',points.length-streetStart,'个节点，已双向核对地面')
 return streetStart
}
