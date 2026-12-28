import {mkdir,writeFile} from 'node:fs/promises'
import {createHash} from 'node:crypto'
import * as T from 'three'
import sharp from 'sharp'
import {source} from './source.mjs'

const {assembleLayout,buildings,makeFloor,reference,fromLocal}=await source(
  "export * from './src/interiors.ts'; export * from './src/plans.ts'")
const templates=[],keys=new Map(),floors=[],tiles=[],lookup=new Map()
const n=x=>Math.round(x*100000)/100000
const shapes={}
for(const [key,g] of Object.entries({
 box:new T.BoxGeometry(1,1,1),round:new T.CylinderGeometry(.5,.5,1,12),oval:new T.SphereGeometry(.5,10,8)
})){
 shapes[key]={vertices:[...g.attributes.position.array].map(n),uv:[...g.attributes.uv.array].map(n),indices:[...g.index.array]}
}
function tile(label){
 const {t,w,h,fg,bg}=label
 const key=[t,n(w/h),fg,bg].join(' ')
 if(!lookup.has(key)){
  lookup.set(key,tiles.length)
  tiles.push({t,w,h,fg,bg})
 }
 return lookup.get(key)
}
function item(local,matrix,color){
 const m=local.clone().multiply(matrix).elements
 return [m[12],m[13],m[14],Math.hypot(m[0],m[2]),m[5],Math.hypot(m[8],m[10]),
     Math.atan2(m[2],m[0]),color.r,color.g,color.b].map(n)
}
function collect(layout,r){
 const local=new T.Matrix4().makeRotationY(r.angle).multiply(new T.Matrix4().makeTranslation(-r.x,0,-r.z))
 const body={},cover={}
 for(const b of layout.batches.values()){
  const group=b.roof?cover:body
  const items=b.items.filter(s=>s.room===r.number)
  if(items.length)group[b.shape+'/'+b.finish]=items.map(s=>item(local,s.matrix,s.color))
 }
 const surface=layout.group.children.find(c=>c.userData.room===r.number)
 if(surface){
 const {width,height,depth}=surface.geometry.parameters
 surface.updateMatrix()
 const panel=surface.matrix.clone().scale(new T.Vector3(width,height,depth))
 const wood=['studio','library','discussion','music','gym','home'].includes(r.type)
 body['box/'+(wood?'boards':'tile')]=[item(local,panel,new T.Color().fromBufferAttribute(surface.geometry.attributes.color,0))]
 }
 const digest=createHash('sha256').update(JSON.stringify([body,cover])).digest('hex')
 if(!keys.has(digest)){
   keys.set(digest,templates.length);templates.push({type:r.title,body,cover})
 }
 const signs=layout.labels.filter(l=>l.room===r.number).map(l=>[l.x,l.y,l.z,l.w,l.h,l.angle,tile(l)].map(n))
 const pos=layout.spawn(r),front=fromLocal(r,['lab','computer','classroom','gym'].includes(r.type)?-r.width*.377:0,-r.depth*.185)
 return {template:keys.get(digest),signs,number:r.number,title:r.title,type:r.type,angle:r.angle,
  at:[r.x,r.z],size:[r.width,r.depth,r.height].map(n),source:reference(r.type),
  eye:[pos.x,pos.z,front.x,front.z].map(n)}
}

let rooms=0
for(const [name,building] of Object.entries(buildings))for(let f=1;f<=building.floors;f++){
 const d=makeFloor(name,f)
 const layout=assembleLayout(d,new Map(),true)
 const pieces=d.rooms.map(r=>collect(layout,r))
 floors.push({name,level:f,z:d.elevation,rooms:pieces})
 rooms+=pieces.length
 layout.dispose()
}
// Door signs share one atlas. The aspect of the lettering follows each plaque.
const cw=336,ch=74,columns=12,rows=Math.ceil(tiles.length/columns)
const labels=tiles.map(({t,w,h,fg,bg},i)=>{
 const x=i%columns*cw,y=Math.floor(i/columns)*ch
 const size=Math.min(235/Math.max(1,[...t].length*.86),cw*h/w*.76)
 const sy=ch*w/(h*cw)
 return '<g transform="translate('+x+' '+y+')"><rect width="'+cw+'" height="'+ch+'" fill="'+bg+'"/>'+
  '<text transform="translate('+cw/2+' '+ch*.51+') scale(1 '+sy+')" y="'+size*.318+'" font-size="'+size+'" fill="'+fg+'" text-anchor="middle" font-weight="bold">'+t+'</text></g>'
})
const svg='<svg xmlns="http://www.w3.org/2000/svg" width="'+cw*columns+'" height="'+ch*rows+'" font-family="Microsoft YaHei, SimHei, sans-serif">'+labels.join('')+'</svg>'
await mkdir('.work/indoor',{recursive:true})
await sharp(Buffer.from(svg)).png({palette:true,colours:160}).toFile('.work/indoor/labels.png')
await writeFile('.work/indoor/layout.json',JSON.stringify({shapes,templates,floors,atlas:[columns,rows]}))
console.log('室内分层数据 · '+floors.length+' 层 · '+rooms+' 间 · '+templates.length+' 个共享模板 · '+tiles.length+' 块铭牌')
