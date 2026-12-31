import * as T from 'three'

// The single district mesh spans a kilometre. Its position quantization
// collapses several millimetre-spaced surfaces. Recover the design heights
// from district.py only on the corresponding flat faces, in world metres.
const surfaces=new Map<number,[number,number]>([
 [0xb8bca8,[.038,4]], [0xc7c3b9,[.061,3]], [0xc4bfb3,[.047,3]],
 [0x908f80,[.052,4]], [0x888b8a,[.072,1]], [0x898b88,[.071,1]],
 [0xdddcd1,[.082,0]], [0xe8dbae,[.080,0]], [0xf6f2df,[.083,0]],
 [0x88ab72,[.078,2]], [0xd7cbbd,[.09,3]], [0xb9b5a4,[.064,3]]
])

export function separatePaving(mesh:T.Mesh){
 const geometry=mesh.geometry
 const {position,normal,color}=geometry.attributes
 const next=new T.BufferAttribute(new Float32Array(position.count*3),3)
 const kind=new T.BufferAttribute(new Uint8Array(position.count),1)
 const v=new T.Vector3(),c=new T.Color(),inverse=mesh.matrixWorld.clone().invert()
 for(let i=0;i<position.count;i++){
  v.fromBufferAttribute(position,i)
  const item=surfaces.get(c.fromBufferAttribute(color,i).getHex())
  if(item&&Math.abs(normal.getY(i))>.97){
   v.applyMatrix4(mesh.matrixWorld)
   if(Math.abs(v.y-item[0])<.02){
    v.y=item[0];kind.setX(i,item[1])
   }
   v.applyMatrix4(inverse)
  }
  next.setXYZ(i,v.x,v.y,v.z)
 }
 geometry.setAttribute('position',next)
 geometry.setAttribute('streetFinish',kind)
 geometry.computeBoundingBox();geometry.computeBoundingSphere()
}

export function pavingMaps(root:T.Group){
 const maps=new Map<string,T.Texture>()
 root.traverse(o=>{
  if(o instanceof T.Mesh&&o.material.map)maps.set(o.material.name,o.material.map)
 })
 return {
  roadMap:{value:maps.get('沥青')},lawnMap:{value:maps.get('草地')},
  pathMap:{value:maps.get('地砖')},stoneMap:{value:maps.get('石材')},
  plasterMap:{value:maps.get('灰泥')}
 }
}

export function shadePaving(shader:T.WebGLProgramParametersWithUniforms,maps:ReturnType<typeof pavingMaps>){
 if(!Object.values(maps).every(u=>u.value))return
 Object.assign(shader.uniforms,maps)
 shader.vertexShader='attribute float streetFinish; varying float finishKind;\n'+shader.vertexShader.replace(
  '#include <project_vertex>','#include <project_vertex>\nfinishKind=streetFinish;')
 shader.fragmentShader='varying float finishKind; uniform sampler2D roadMap, lawnMap, pathMap, stoneMap;\n'+shader.fragmentShader.replace(
  '#include <color_fragment>',`
   #include <color_fragment>
   vec2 tileAt=streetPoint.xz, tileX=dFdx(tileAt),tileY=dFdy(tileAt);
   float clarity=1.-smoothstep(41.,112.,length(vViewPosition));
   if(finishKind>.5&&clarity>.001){
    vec3 detail;
    if(finishKind<1.5)detail=textureGrad(roadMap,tileAt/3.8,tileX/3.8,tileY/3.8).rgb;
    else if(finishKind<2.5)detail=textureGrad(lawnMap,tileAt/7.9,tileX/7.9,tileY/7.9).rgb;
    else if(finishKind<3.5)detail=textureGrad(pathMap,tileAt/4.9,tileX/4.9,tileY/4.9).rgb;
    else detail=textureGrad(stoneMap,tileAt/2.87,tileX/2.87,tileY/2.87).rgb;
    diffuseColor.rgb*=mix(vec3(1.),max(vec3(.26),detail*1.46-.14),clarity);
   }
  `)
}
