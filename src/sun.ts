import {Color,MathUtils,Vector3} from 'three'

export type SunClock={minute:number;strength:number;azimuth:number|null;clouds:number}
export const defaultClock:SunClock={minute:555,strength:76,azimuth:null,clouds:63}
const {clamp,degToRad,smoothstep,lerp}=MathUtils
const mix=(c:number,h:number,t:number)=>new Color(c).lerp(new Color(h),t)
export function clockTime(minute:number){
 return [Math.floor(minute/60),Math.floor(minute%60)].map(v=>String(v).padStart(2,'0')).join(':')
}
export function advanceMinute(minute:number,seconds:number,rate:number){
 return (minute+Math.max(0,seconds)*rate)%1440
}

/** A visual day, not a solar ephemeris. All lights, the water pass and the
 * photographic sky use this same east/up/south coordinate convention. */
export function solarAt(clock:SunClock){
 const {minute,strength,azimuth}=clock
 // The two arcs meet at dawn and dusk and join smoothly at midnight.
 const t=minute<365?(minute-365)/685:minute>1120?1+(minute-1120)/685:(minute-365)/755
 const elevation=71.5*Math.sin(t*Math.PI)
 const bearing=azimuth??((t<0?78+156*t:t>1?282+156*(t-1):78+204*t)+360)%360
 const daylight=smoothstep(elevation,-9.4,10.7)
 const cover=clamp(clock.clouds*.01,0,1)
 const overcast=smoothstep(cover,.65,1)
 const disc=smoothstep(elevation,-1.45,1.1)*(1-overcast)**2
 const dark=1-smoothstep(elevation,-12.8,3.4)
 const dusk=smoothstep(elevation,-14,1.8)*(1-smoothstep(elevation,4.8,31.8))
 const warm=clamp((.09+strength*.0091)*dusk,0,1)*(1-.27*overcast)
 const lightLevel=smoothstep(elevation,-7.4,30)
 const street=1-smoothstep(elevation,-5,8)
 const b=degToRad(bearing),el=degToRad(elevation),c=Math.cos(el)
 const sun=new Vector3(c*Math.sin(b),Math.sin(el),-c*Math.cos(b))
 const h=degToRad(lerp(Math.max(3,elevation),38,dark))
 const lightDir=new Vector3(Math.cos(h)*Math.sin(b),Math.sin(h),-Math.cos(h)*Math.cos(b))
 const sky=mix(0x699cca,0x767faf,warm).lerp(new Color(0x0c192e),dark)
 const horizon=mix(0xd8e6ec,0xffae7f,warm).lerp(new Color(0x303e5a),dark)
 const haze=mix(0xc2d2da,0xdaa08c,warm)
  .lerp(mix(0xa7b5bf,0xc1a6a7,warm),overcast).lerp(new Color(0x25344a),dark)
 const background=mix(0xeaf0ec,0xf6cfb3,warm).lerp(new Color(0x182537),dark)
 const direct=mix(0xffefd8,0xff9452,warm).lerp(new Color(0x99bcff),dark)
 const upper=mix(0xf1f8ff,0xffd7cf,warm).lerp(new Color(0x9cbafa),dark)
 const ground=mix(0xe1dbc7,0xf9bb92,warm).lerp(new Color(0x827b99),dark)
 const intensity=(2.39+.5*warm)*disc+.31*dark*(1-.72*overcast)
 const ambient=lerp(.273,1.297+.34*overcast,daylight)
 const ibl=lerp(.098,.466,lightLevel)
 const key=[minute,strength,azimuth??'auto',clock.clouds].join('-')
 return {minute,bearing,elevation,daylight,disc,dark,warm,street,sun,lightDir,sky,horizon,haze,background,cover,
  direct,upper,ground,intensity,ambient,ibl,key}
}
export type SunState=ReturnType<typeof solarAt>

export function readSun(args:URLSearchParams,base=defaultClock):SunClock{
 const value={...base}
 const time=/^(\d{1,2}):(\d{2})$/.exec(args.get('time')??'')
 if(time&&+time[1]<24&&+time[2]<60)value.minute=+time[1]*60+(+time[2])
 const get=(name:string,max:number)=>{
  const v=args.get(name)
  if(v!==null&&/^\d{1,3}$/.test(v))return clamp(+v,0,max)
 }
 value.strength=get('glow',100)??value.strength
 value.clouds=get('clouds',100)??value.clouds
 value.azimuth=get('sun',360)??value.azimuth
 return value
}
export function writeSun(args:URLSearchParams,clock:SunClock){
 for(const key of ['time','glow','sun','clouds'])args.delete(key)
 if(clock.clouds!==defaultClock.clouds)args.set('clouds',String(clock.clouds))
 if(clock.minute!==defaultClock.minute)args.set('time',clockTime(clock.minute))
 if(clock.strength!==defaultClock.strength)args.set('glow',String(clock.strength))
 if(clock.azimuth!==null)args.set('sun',String(clock.azimuth))
 return args
}

/** Non-modal: a visitor can keep turning the camera with the controls open. */
export function sunlightPanel(change:(clock:SunClock,ticking:boolean)=>void,interval=110){
 const id=(s:string)=>document.getElementById(s)!
 const trigger=id('toggleSun'),box=id('sunPanel')
 const time=id('sunTime') as HTMLInputElement,glow=id('duskStrength') as HTMLInputElement
 const bearing=id('sunAngle') as HTMLInputElement
 const clouds=id('cloudAmount') as HTMLInputElement
 const play=id('sunPlay'),rate=id('timeRate') as HTMLSelectElement
 let value={...defaultClock}
 let timer=0,last=0,playing=false
 function show(open:boolean,focus=false){
  box.hidden=!open
  trigger.setAttribute('aria-expanded',String(open));trigger.classList.toggle('on',open)
  if(focus)(open?time:trigger).focus({preventScroll:true})
 }
 const buttons=Array.from(box.querySelectorAll<HTMLButtonElement>('[data-minute]'))
 function display(v:SunClock){
  value={...v}
  const lighting=solarAt(v),text=clockTime(v.minute)
  time.value=String(Math.floor(v.minute));glow.value=String(v.strength);bearing.value=String(Math.round(lighting.bearing))
  id('sunClock').textContent=text;id('duskReadout').textContent=glow.value+'%'
  clouds.value=String(v.clouds);id('cloudReadout').textContent=clouds.value+'%'
  clouds.setAttribute('aria-valuetext',clouds.value+'%')
  const az=+bearing.value
  id('angleReadout').textContent=['北','东北','东','东南','南','西南','西','西北'][Math.round(az/45)%8]+' '+az+'°'
  id('autoDirection').setAttribute('aria-pressed',String(v.azimuth===null))
  time.setAttribute('aria-valuetext',text);bearing.setAttribute('aria-valuetext',id('angleReadout').textContent!)
  trigger.title='光照与时间 · '+text+(playing?' · 播放中':'')
  for(const button of buttons)button.setAttribute('aria-pressed',String(Number(button.dataset.minute)===Math.floor(v.minute)))
  const root=document.documentElement
  root.dataset.time=text;root.dataset.azimuth=bearing.value;root.dataset.sunset=glow.value
  root.dataset.clouds=clouds.value
 }
 function tick(){
  if(!playing||document.hidden)return
  const now=performance.now()
  const minute=advanceMinute(value.minute,(now-last)/1000,+rate.value)
  last=now
  if(Math.floor(value.minute)!==Math.floor(minute))display({...value,minute})
  else value={...value,minute}
  change(value,true)
  timer=window.setTimeout(tick,interval)
 }
 function schedule(){
  clearTimeout(timer)
  if(playing&&!document.hidden){
   last=performance.now()
   timer=window.setTimeout(tick,interval)
  }
 }
 function setPlaying(on:boolean){
  playing=on
  play.textContent=on?'暂停':'播放'
  play.setAttribute('aria-label',on?'暂停时间':'播放时间')
  play.setAttribute('aria-pressed',String(on))
  trigger.classList.toggle('playing',on)
  schedule()
 }
 function pause(){
  if(!playing)return
  setPlaying(false)
  display({...value,minute:Math.floor(value.minute)});change(value,false)
 }
 function update(v:SunClock){
  if(playing)setPlaying(false)
  display(v)
 }
 function apply(changes:Partial<SunClock>){
  if(changes.minute!==undefined&&playing)setPlaying(false)
  display({...value,...changes});change(value,false)
 }
 play.onclick=()=>{
  if(playing){pause();return}
  setPlaying(true);display(value);change(value,true)
 }
 rate.onchange=schedule
 document.addEventListener('visibilitychange',schedule)
 trigger.onclick=()=>show(box.hidden,true)
 id('closeSun').onclick=()=>show(false,true)
 id('resetSun').onclick=()=>{rate.value='3';apply(defaultClock)}
 id('autoDirection').onclick=()=>apply({azimuth:null})
 time.oninput=()=>apply({minute:+time.value})
 glow.oninput=()=>apply({strength:+glow.value})
 clouds.oninput=()=>apply({clouds:+clouds.value})
 bearing.oninput=()=>apply({azimuth:+bearing.value})
 for(const btn of buttons)btn.onclick=()=>apply({minute:+btn.dataset.minute!})
 document.addEventListener('pointerdown',e=>{
  if(!box.hidden&&!box.contains(e.target as Node)&&!trigger.contains(e.target as Node))show(false)
 },true)
 window.addEventListener('keydown',e=>{
  if(e.key==='Escape'&&!box.hidden){show(false,true);e.preventDefault();e.stopImmediatePropagation()}
 },true)
 return {update,pause,close:()=>show(false)}
}
