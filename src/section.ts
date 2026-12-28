import * as T from 'three'
import {assembleLayout} from './interiors'
import type {SurfaceMap} from './interior-kit'
import type {Floor} from './plans'

/** Floor meshes stay on the original meter grid. The cutaway shares their
 * decoded buffers and materials with the main map, including stair openings. */
export class FloorIndex {
 private levels=new Map<string,T.Mesh[]>()
 add(mesh:T.Mesh,owner:string,label:string){
  const number=label.match(/·[ _](\d+)F[ _](?:楼层|连廊)/)
  if(!number)return
  const storey=Number(number[1]),key=owner+'/'+storey
  const list=this.levels.get(key)??[]
  mesh.userData.storey=storey
  list.push(mesh)
  this.levels.set(key,list)
 }
 parts(d:Floor){return this.levels.get(d.building+'/'+d.storey)??[]}
 section(d:Floor,pbr:SurfaceMap){
  const parts=this.parts(d)
  if(!parts.length)throw Error('没有找到'+d.building+' '+d.storey+'F 的结构')
  const floor=assembleLayout(d,pbr,true)
  const local=new T.Matrix4().makeTranslation(0,-d.elevation,0)
  for(const src of parts){
   const mesh=new T.Mesh(src.geometry,src.material)
   mesh.name=src.name
   mesh.castShadow=src.castShadow;mesh.receiveShadow=src.receiveShadow
   mesh.userData.shared=true
   local.clone().multiply(src.matrixWorld).decompose(mesh.position,mesh.quaternion,mesh.scale)
   floor.group.add(mesh)
  }
  floor.finish()
  return floor
 }
}
