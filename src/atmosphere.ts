// Shore and district use the same distance and rim fade, in world metres.
// The full bird's-eye view deliberately shows the edge of the scale model.
export const atmosphereGLSL=`
 float edgeAir(vec3 p,float d){
  vec2 offset=(p.xz-vec2(112.,-155.))/vec2(546.,599.);
  float rim=smoothstep(.686,.918,length(offset));
  return smoothstep(188.,484.,d)*rim;
 }
 vec3 airTint(vec3 mist,vec3 p,float d){
  float down=(cameraPosition.y-p.y)/max(d,1.);
  return mist*(1.-.31*smoothstep(.0,.45,down));
 }
`
