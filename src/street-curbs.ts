import * as T from 'three'

// Each line has the asphalt on its left. Sections taper in the last metre
// at driveways and crossings. The navigation mesh uses these same faces.
export function streetCurbs(edges:number[][],stone?:T.Texture){
 const pos:number[]=[],uv:number[]=[],rgb:number[]=[],indices:number[]=[]
 const profile=[[-.095,0],[-.095,.86],[-.078,1],[.072,1],[.092,.85],[.092,0]]
 for(const [x,z,bx,bz] of edges){
  const length=Math.hypot(bx-x,bz-z)
  const u=(bx-x)/length,v=(bz-z)/length
  const knots=[0,1,length-1,length]
  for(let k=1;k<profile.length;k++){
   const first=pos.length/3
   for(let j=0;j<knots.length;j++){
    const offset=knots[j],lift=(j===0||j===knots.length-1)?.014:.077
    for(const [d,h] of [profile[k-1],profile[k]]){
     pos.push(x+offset*u-d*v,.055+lift*h,z+offset*v+d*u)
     uv.push(offset/.972,.5+d)
     const light=.41+.59*h
     rgb.push(light,light*.979,light*.908)
    }
    const i=first+j*2
    if(j>0)indices.push(i-2,i-1,i,i,i-1,i+1)
   }
  }
 }
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(pos,3))
 g.setAttribute('color',new T.Float32BufferAttribute(rgb,3))
 g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
 g.setIndex(indices)
 g.computeVertexNormals();g.computeBoundingBox();g.computeBoundingSphere()
 const mat=new T.MeshStandardMaterial({name:'街边路沿石',map:stone??null,vertexColors:true,roughness:.97})
 if(stone)mat.onBeforeCompile=shader=>{
  shader.fragmentShader=shader.fragmentShader.replace('#include <map_fragment>',`
   #include <map_fragment>
   float joint=abs(fract(vMapUv.x+.5)-.5);
   float softness=fwidth(vMapUv.x);
   float fade=1.-smoothstep(.016,.098,softness);
   diffuseColor.rgb*=1.-.56*fade*(1.-smoothstep(.003,.009+softness,joint));
  `)
 }
 const curb=new T.Mesh(g,mat)
 curb.name='街边路沿与降坡';curb.receiveShadow=true
 return curb
}
