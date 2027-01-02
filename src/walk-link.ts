import {Vector3} from 'three'
import {eyeHeight,type CampusNav} from './navigation'
import type {Walkthrough} from './walkthrough'
import {writeSun,type SunClock} from './sun'

type View={
 eye:Vector3;az:number;pit:number;fov:number
 trees:boolean;neighbors:boolean;open:boolean;folded:boolean
}
const deg=180/Math.PI
const rounded=(n:number,d=5)=>Number(n.toFixed(d))

/** Save the foot contact rather than the damped camera in mid-step. */
export function packView(view:View,clock:SunClock){
 const {eye,az,pit,fov}=view
 const angle=Math.atan2(Math.sin(az),Math.cos(az))
 const at=[rounded(eye.x),rounded(eye.y-eyeHeight),rounded(eye.z),rounded(angle*deg,3),rounded(pit*deg,3),rounded(fov,2)]
 const args=new URLSearchParams({view:'walk',at:at.join(',')})
 if(!view.trees)args.set('trees','0')
 if(!view.neighbors)args.set('district','0')
 if(view.open)args.set('gate','1')
 if(view.folded)args.set('fold','1')
 return writeSun(args,clock)
}

export function unpackView(args:URLSearchParams):View|null{
 if(args.get('view')!=='walk')return null
 const input=args.get('at')??''
 if(input.length>96)return null
 const parts=input.split(',')
 if(parts.length!==6||parts.some(v=>!/^[-]?\d{1,4}(?:\.\d{1,6})?$/.test(v)))return null
 const [x,y,z,yaw,pitch,fov]=parts.map(Number)
 if(Math.abs(x)>850||Math.abs(z)>920||y<.03||y>130||
    Math.abs(yaw)>180||Math.abs(pitch)>86.01||fov<45||fov>95)return null
 return {eye:new Vector3(x,y+eyeHeight,z),az:yaw/deg,pit:pitch/deg,fov,
  trees:args.get('trees')!=='0',neighbors:args.get('district')!=='0',
  open:args.get('gate')==='1',folded:args.get('fold')==='1'}
}

/** Prepare the same nearby room geometry as a normal step. Never land
 * through furniture, on water or silently swap a bridge for a lower path. */
export function checkLanding(eye:Vector3,nav:CampusNav,stream:Walkthrough){
 stream.update(eye,true)
 const actual=nav.floorAt(eye.x,eye.z,eye.y-eyeHeight)
 if(actual===null||Math.abs(actual+eyeHeight-eye.y)>.062){
  stream.hide()
  return false
 }
 eye.y=actual+eyeHeight
 stream.update(eye,true)
 return true
}

export function publicViewLink(args:URLSearchParams,page:URL){
 const part='#'+args.toString()
 // An offline path can contain the visitor's user name. Never copy it,
 // credentials, an existing hash, or any hosting query parameters.
 return page.protocol==='https:'||page.protocol==='http:'?page.origin+page.pathname+part:part
}
