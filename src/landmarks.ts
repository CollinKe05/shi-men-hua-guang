import * as T from 'three'
import type {CampusNav} from './navigation'

type Place={name:string;position:number[];distance:number;bearing:number}
type Shot=[[number,number,number],number,number,number]
export const specials:Record<string,Shot>={
 '石门校门':[[136.12,4.05,-214.38],24.89,45,2.7],
 '李景宗铜像':[[89.058,1.47,-158.733],4.75,57,6],
 '何维孜铜像':[[106.68,1.48,-120.43],4.75,6,6],
 '孔子像':[[118.42,2.13,-124.77],7.42,328,5],
 '科学楼前凉亭':[[105.49,2.82,-149.21],14.36,252,11],
 '校门花坛':[[146.31,1.89,-224.98],17.7,44,12],
 '七彩广场':[[93.76,6,-171],97,44,21],
 '广场雕塑':[[94,4.37,-170.4],20,45,4.6],
 '四友图书馆':[[80.44,5.91,-156.43],28.2,55,3.4],
 '玉泉':[[78.2,3.4,-91.6],17.2,278,9.5],
 '清泉':[[-80.6,2.8,36.08],13.7,154,26],
 '状元桥':[[89.26,5.81,-36.01],57,96,3.7],
 '钟麟湖':[[87.1,7.7,-40.1],94,141,25],
 '芝庭堂':[[91,11.3,37],103,340,12],
 '飞鸿楼':[[-109,11.3,145],115,180,7],
 '400 米田径场':[[-68,7.5,-148],115,96,13],
 '300 米田径场':[[-88.7,5.6,203.6],84,183,13],
 '文叙楼':[[107,13.3,-72.4],74,149,12.7],
 '启沅楼':[[-79,10,35],69,86,22],
 '知行广场':[[10.62,2.6,-109.36],18.1,78,5.4],
 '魁星亭':[[176.4,3.2,-72],17,300,7]
};

// Foot height is distinct from the eye height. Use the actual deck level on
// bridges to select the correct surface when paths share a footprint.
const landings:Record<string,[number,number,number,number]>={
 '石门校门':[141.66,-220.14,.156,44],
 '七彩广场':[122.59,-200.35,.15,44],
 '状元桥':[88.1,-36.667,6.249,338],
 '洪湖路天桥':[-72.81,87.48,7.45,0],
 '中北路天桥':[-158.06,-42.35,6.89,257],
 '钟麟湖':[82.67,-16.2,.15,193],
 '玉泉':[73.08,-89.12,1.49,192],
 '南区篮球场':[-148.6,197.83,.15,269],
 '东区篮球场':[157.9,38,.15,95],
 '400 米田径场':[-21,-145,.15,92],
 '300 米田径场':[-93.66,235.45,.15,183]
}
export function landing(nav:CampusNav,p?:Place){
 const name=p?.name??'石门校门'
 const preset=landings[name]
 if(preset){
  const [x,z,foot,b]=preset,eye=nav.spawn(x,z,foot)
  return eye?{eye,az:Math.PI-b*Math.PI/180,pit:.027}:null
 }
 if(!p)return null
 const [target,d,b]=specials[name]??[p.position,p.distance,p.bearing]
 const facade=nav.approach(name,b)
 if(facade)return {...facade,pit:.149}
 const angle=b*Math.PI/180
 const center=new T.Vector3(...target)
 const dist=Math.min(29,d*.71)
 const eye=nav.spawn(center.x+Math.sin(angle)*dist,center.z-Math.cos(angle)*dist)
 if(!eye)return null
 return {eye,az:Math.atan2(eye.x-center.x,eye.z-center.z),pit:.027}
}
