import * as T from 'three'
import {GLTFExporter} from 'three/addons/exporters/GLTFExporter.js'
import {flatten,unpack} from './geometry'
import type {LevelBuilder} from './interior-kit'

export async function exportLevel(level:LevelBuilder){
 const floor=new T.Group(),ceiling=new T.Group(),d=level.level
 floor.name=level.group.name;ceiling.name=level.cover.name
 floor.userData={campus:'石门中学黄岐本部',note:'室内按公开照片和用途推定，编号仅用于浏览',metersAboveGround:d.elevation}
 floor.position.y=d.elevation;floor.add(ceiling)
 const geom:T.BufferGeometry[]=[],mats:T.Material[]=[]
 level.group.traverse(node=>{
  if(!(node instanceof T.Mesh)||node.userData.rasterOnly)return
  const part=node instanceof T.InstancedMesh?flatten(node):node.userData.shared?unpack(node.geometry):node.geometry
  if(part!==node.geometry)geom.push(part)
  const material=node.material.clone();mats.push(material)
  if(part.getAttribute('color'))material.vertexColors=true
  if(part.getAttribute('uv')&&material.normalMap&&!part.getAttribute('tangent'))part.computeTangents()
  const m=new T.Mesh(part,material)
  m.name=node.name||node.userData.room+' 地面'
  m.position.copy(node.position);m.quaternion.copy(node.quaternion);m.scale.copy(node.scale)
  ;(node.parent===level.cover?ceiling:floor).add(m)
 })
 const root=new T.Scene();root.add(floor);root.updateMatrixWorld(true)
 try{
  const bytes=await new GLTFExporter().parseAsync(root,{binary:true,onlyVisible:false,trs:true,maxTextureSize:2048})
  const url=URL.createObjectURL(new Blob([bytes as ArrayBuffer],{type:'model/gltf-binary'}))
  const a=document.createElement('a');a.href=url;a.download=d.building+'_'+d.storey+'F_室内示意.glb'
  a.click();setTimeout(()=>URL.revokeObjectURL(url),8000)
 }finally{geom.forEach(g=>g.dispose());mats.forEach(m=>m.dispose())}
}
