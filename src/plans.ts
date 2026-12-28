import dataset from '../model/interiors.json'
export type Point = {x:number, z:number}
export interface Wing extends Point {
  width:number; depth:number; angle:number; height:number
  first:number; last:number; style:string; openBase:boolean
  corridor:number; ranges:number[][]; stairs:number[]; halls:number[][]
}
export interface Building {floors:number; wings:Wing[]; base:number}
export const buildings:Record<string,Building>=dataset.buildings
export const entries=dataset.entries
export const markers=dataset.markers as [string,number,number,number,number,number,number][]
export const hinges=dataset.hinges
export const meshSelection=new Map(Object.entries(dataset.selection).map(([k,v])=>[k.replaceAll(' ','_'),v]))
export const names={
 classroom:'普通教室', studio:'研讨室', library:'阅览室', lab:'理化实验室',computer:'计算机室',
 club:'机器人活动室', office:'办公室', discussion:'会议室', medical:'医务室', debate:'辩论室',
 loft:'六人宿舍', bunk:'八人宿舍', home:'教师公寓', gallery:'校史展厅', model:'校史馆沙盘厅',
 gym:'体育馆与舞台',pool:'游泳馆',staff:'教工餐厅',canteen:'学生餐厅',special:'特色餐厅',
 activity:'活动室', foyer:'架空门厅', reception:'接待室', lobby:'公共大厅', storage:'储藏间',
 service:'设备间', guard:'门房', music:'音乐室',golf:'高尔夫实训室'
}
export type Kind=keyof typeof names
export interface Room extends Point {
  wing:Wing; floor:number; block:number; number:string; type:Kind
  title:string; width:number; depth:number; height:number
  offset:number; corridor:number; door:number; angle:number
}
export interface Floor {
  building:string; storey:number; count:number; rooms:Room[]; elevation:number
}
export function fromLocal(p:Point & {angle:number},x:number,z:number):Point{
  const c=Math.cos(p.angle),s=Math.sin(p.angle)
  return {x:p.x+x*c-z*s,z:p.z+x*s+z*c}
}
export function toLocal(p:Point & {angle:number},x:number,z:number):Point{
  const dx=x-p.x,dz=z-p.z,c=Math.cos(p.angle),s=Math.sin(p.angle)
  return {x:dx*c+dz*s,z:dz*c-dx*s}
}
function kinds(name:string,f:number,w:Wing,b:number,count:number):Kind[]{
  const repeat=(k:Kind)=>Array<Kind>(count).fill(k)
  if(w.openBase&&f===1)return repeat('foyer')
  switch(w.style){
    case 'gym':return [f===1?'pool':'gym']
    case 'museum':return [f===1?'model':'gallery']
    case 'dining':return f===1?['staff']:f<4?['canteen']:['special','activity']
    case 'service':return [name.includes('电房')?'service':name==='宿园'?'reception':'storage']
    case 'lodge':return [b?'guard':'reception']
    case 'admin':case 'annex':{
      const arr=repeat('office')
      if(!b||b>1)arr[arr.length-1]=f===1?'reception':'discussion'
      return arr
    }
    case 'atrium':return f===1?repeat('lobby'):['discussion','office']
    case 'dorm':case 'student':{
      const arr=repeat('loft')
      if(name==='4 号楼'&&f===1)arr[0]='medical'
      if(arr.length>=5&&f%2===0)arr[arr.length-1]='bunk'
      return arr
    }
    case 'ming':case 'faculty':return repeat('home')
    case 'science':{
      const arr=repeat('lab')
      if(f===1&&b===0)arr[0]='club'
      if(f===2||f===5)arr[0]='computer'
      if(b===2)arr[arr.length-1]='office'
      if(b===3)arr[0]=f%2?'studio':'lab'
      return arr
    }
    default:{
      const arr=repeat('classroom')
      if(name==='国际课程中心')arr[0]=f%2?'debate':'studio'
      if(name==='启沅楼'&&f===1)arr[0]=b===0?'library':b===1?'studio':b===2?'golf':'office'
      if(name==='飞鸿楼'&&b===2)return f===1?['library']:f===2?['music']:['debate','studio']
      if(name==='文叙楼'&&b===1&&f===3)arr[0]='computer'
      if(name==='天佑楼'&&f===1&&b===1)arr[0]='library'
      if(arr.length>=4)arr[arr.length-1]='office'
      return arr
    }
  }
}
export function makeFloor(name:string,floor:number):Floor{
  const b=buildings[name]
  if(!b||!Number.isInteger(floor)||floor<1||floor>b.floors)throw Error('不存在这个楼层')
  const rooms:Room[]=[]
  b.wings.forEach((w,i)=>{
    if(floor<w.first||floor>w.last)return
    const slots=w.ranges.flatMap(([a,b,n])=>{
      if(w.openBase&&floor===1||w.style==='atrium'&&floor===1||w.style==='feihong'&&i===2&&floor<3)n=1
      if(w.style==='dining'&&floor>=4)n=2
      const width=(b-a)/n
      return Array.from({length:n},(_,j)=>({width,offset:a+width*(j+.5)}))
    })
    const types=kinds(name,floor,w,i,slots.length)
    const corridor=w.corridor,depth=w.depth-corridor
    slots.forEach(({width,offset},j)=>{
      const type=types[j]??types.at(-1)!
      const centre=fromLocal(w,offset,-corridor/2)
      const number=String(floor)+String(rooms.length+1).padStart(2,'0')
      rooms.push({...centre,wing:w,angle:w.angle,block:i,number,type,floor,title:names[type],
        offset,width,depth,height:w.height-.22,corridor,door:0})
    })
  })
  return {building:name,storey:floor,count:b.floors,rooms,elevation:b.base-.013+(floor-1)*b.wings[0].height}
}
export function doorWidth(r:Room){
  return r.type==='gym'||r.type==='pool'?3.351:r.width>16?2.554:r.width>7?1.642:1.187
}
export function doorHeight(r:Room){
  return r.type==='gym'||r.type==='pool'?3.52:Math.min(2.342,r.height-.452)
}
export function reference(k:Kind){
  const video=(sec:string,detail:string)=>'2026 招生片 '+sec+' · '+detail
  switch(k){
   case 'classroom':return video('00:45 / 03:46','黑板、投影和窗边座位')
   case 'lab':return video('02:40','台面、水槽和试管架')
   case 'club':return video('02:53','围网、机器人赛台')
   case 'studio':return video('01:09 / 01:17','书墙、格栅顶与长桌')
   case 'library':return '2024 招生问答图 06 · 2026 招生片 01:31'
   case 'discussion':return video('01:40','长桌与会议座席')
   case 'debate':return video('02:20','蓝色地台与对向席')
   case 'computer':return video('03:21','机房蓝色座椅')
   case 'model':return video('00:11','玻璃展柜与校园沙盘')
   case 'gallery':return video('00:19','校史展墙')
   case 'gym':return '2025 招生片 00:54 · 2026 招生片 02:29'
   case 'pool':return '2023 校园开放日图集 · 泳池与泳道'
   case 'loft':case 'bunk':return '2024 招生问答图 31–32 · 床架、书桌及内阳台'
   case 'staff':case 'canteen':case 'special':case 'activity':return '2024 招生问答第 7 项 · 楼层用途与餐厅影像'
   case 'foyer':return video('00:41','外廊与围栏')
   case 'golf':return '2024 招生问答图 07–08 · 室内高尔夫模拟器'
   case 'medical':return '2024 招生问答第 7 项 · 医务室陈设推定'
   default:return '按建筑用途布置 · 未找到对应房间的完整影像'
  }
}
export function roomLabel(r:Room){return r.number+' · '+r.title}
