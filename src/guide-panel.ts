import {buildings,makeFloor,type Room} from './plans'

type Place={name:string;position:number[];distance:number;bearing:number}
type Choose=(target:Place,room:Room|undefined,cancel:AbortSignal)=>Promise<void>
const el=<T extends HTMLElement>(id:string)=>document.getElementById(id) as T
const item=(text:string,value:string)=>new Option(text,value)
const instructions='按方向键或拖动画面可随时接手。室内编号为示意。'

export function setupGuide(places:Place[],choose:Choose,closed:()=>void){
 const root=el<HTMLDialogElement>('wayfinder')
 const options=el<HTMLFieldSetElement>('tripOptions')
 const place=el<HTMLSelectElement>('tripPlace')
 const floor=el<HTMLSelectElement>('tripFloor')
 const room=el<HTMLSelectElement>('tripRoom')
 const status=el('tripStatus')
 let request:AbortController|undefined
 let rooms:Room[]=[]
 const points=new Map(places.map(p=>[p.name,p]))
 const group=(title:string)=>{
  const list=document.createElement('optgroup')
  list.label=title;place.append(list);return list
 }
 const buildingsMenu=group('楼栋与房间')
 for(const name of Object.keys(buildings).sort((a,b)=>a.localeCompare(b,'zh-CN',{numeric:true}))){
  buildingsMenu.append(item(name,name))
 }
 const landmarks=group('室外景点与入口')
 for(const p of places){
  landmarks.append(item(p.name+(buildings[p.name]?' · 室外':''),'@'+p.name))
 }
 function reset(){
  status.classList.remove('error');status.textContent=instructions
 }
 function showRooms(){
  rooms=buildings[place.value]?makeFloor(place.value,Number(floor.value)).rooms:[]
  room.replaceChildren(...rooms.map(r=>item(r.number+' · '+r.title,r.number)))
  reset()
 }
 function showFloors(initial=1){
  const b=buildings[place.value]
  floor.parentElement!.parentElement!.hidden=!b
  floor.replaceChildren(...Array.from({length:b?.floors??0},(_,i)=>item((i+1)+'F',String(i+1))))
  if(b)floor.value=String(Math.max(1,Math.min(initial,b.floors)))
  showRooms()
 }
 function preset(key:string){
  const [name,number]=key.split('/')
  place.value=number?name:'@'+name
  showFloors(number?Number(number.slice(0,-2)):1)
  if(number)room.value=number
 }
 place.onchange=()=>showFloors()
 floor.onchange=showRooms;room.onchange=reset
 root.querySelectorAll<HTMLButtonElement>('[data-trip]').forEach(b=>{
  b.onclick=()=>preset(b.dataset.trip!)
 })
 el('tripClose').onclick=()=>root.close()
 root.onclose=()=>{request?.abort();request=undefined;closed()}
 el('tripForm').onsubmit=async e=>{
  e.preventDefault()
  if(request)return
  request=new AbortController()
  const trip=request
  const goal=points.get(place.value.replace(/^@/,''))!
  const selected=rooms.find(r=>r.number===room.value)
  options.disabled=true
  status.classList.remove('error');status.textContent='正在检查当前位置、通道与楼梯…'
  try{
   await choose(goal,selected,trip.signal)
   if(!trip.signal.aborted)root.close()
  }catch(error){
   if(!trip.signal.aborted){
    status.classList.add('error')
    status.textContent=error instanceof Error?error.message:'暂时找不到可走的路线。'
   }
  }finally{
   if(request===trip){request=undefined;options.disabled=false}
  }
 }
 return (description:string,building?:string,storey?:number,number?:string)=>{
  el('tripStart').textContent=description
  options.disabled=false
  if(building&&buildings[building]){
   place.value=building;showFloors(storey)
   if(number&&rooms.length>1){
    const i=rooms.findIndex(r=>r.number===number)
    room.value=rooms[i+1<rooms.length?i+1:Math.max(0,i-1)].number
   }else if(number)preset('石门校门')
  }else preset('天佑楼/202')
  root.showModal()
 }
}
