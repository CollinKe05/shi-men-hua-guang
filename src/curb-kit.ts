import * as T from 'three'

type Point=[number,number,number]
const steel=0x95a4a3,rubber=0x252c31,trim=0x454a4c
const up=new T.Vector3(0,1,0)
const unit=new T.Vector3(1,1,1)

/** Bake the small parts into a single indexed mesh for each kind of street
 * furniture. A row of bikes with baskets and spokes takes a single draw. */
class Kit{
 positions:number[]=[]
 normals:number[]=[]
 colors:number[]=[]
 indices:number[]=[]
 put(shape:T.BufferGeometry,tint:number,at:Point,rot=new T.Quaternion(),scale=unit){
  const start=this.positions.length/3
  const color=new T.Color(tint)
  const transform=new T.Matrix4().compose(new T.Vector3(...at),rot,scale)
  shape.applyMatrix4(transform)
  const {position:p,normal:n}=shape.attributes
  for(let i=0;i<p.count;i++){
   this.positions.push(p.getX(i),p.getY(i),p.getZ(i))
   this.normals.push(n.getX(i),n.getY(i),n.getZ(i))
   const f=.69+.31*T.MathUtils.smoothstep(p.getY(i),0,.58)
   this.colors.push(color.r*f,color.g*f,color.b*f)
  }
  if(shape.index)for(const i of shape.index.array)this.indices.push(i+start)
  else for(let i=0;i<p.count;i++)this.indices.push(i+start)
  shape.dispose()
 }
 box(x:number,y:number,z:number,w:number,h:number,d:number,color:number){
  this.put(new T.BoxGeometry(w,h,d),color,[x,y,z])
 }
 oval(at:Point,w:number,h:number,d:number,color:number){
  this.put(new T.SphereGeometry(.5,9,6),color,at,undefined,new T.Vector3(w,h,d))
 }
 bar(a:Point,b:Point,r:number,tint:number,end=r){
  const axis=new T.Vector3(...b).sub(new T.Vector3(...a))
  const shape=new T.CylinderGeometry(end,r,axis.length(),6,1,true)
  const rotation=new T.Quaternion().setFromUnitVectors(up,axis.normalize())
  this.put(shape,tint,[(a[0]+b[0])/2,(a[1]+b[1])/2,(a[2]+b[2])/2],rotation)
 }
 finish(){
  const result=new T.BufferGeometry()
  result.setAttribute('position',new T.Float32BufferAttribute(this.positions,3))
  result.setAttribute('normal',new T.Float32BufferAttribute(this.normals,3))
  result.setAttribute('color',new T.Float32BufferAttribute(this.colors,3))
  result.setIndex(this.indices)
  result.computeBoundingBox();result.computeBoundingSphere()
  return result
 }
}

function cycle(motor:boolean,paint:number){
 const b=new Kit(),x=motor?.557:.544,r=motor?.206:.302,t=motor?.052:.024,h=r+t
 for(const sign of [-1,1]){
  const rim:Point=[x*sign,h,0]
  b.put(new T.TorusGeometry(r,t,5,20),rubber,rim)
  b.put(new T.TorusGeometry(r-t,.012,4,20),steel,rim)
  b.bar([x*sign,h,-.069],[x*sign,h,.069],motor?.089:.033,trim)
  for(let i=0;i<5;i++){
   const u=(r-t)*Math.cos(i*Math.PI/5),v=(r-t)*Math.sin(i*Math.PI/5)
   b.bar([x*sign+u,h+v,0],[x*sign-u,h-v,0],motor?.017:.005,steel)
  }
  b.bar([x,h,.074*sign],[.369,.878,.046*sign],motor?.031:.016,paint)
  b.bar([.361,.947,0],[.304,1.031,.221*sign],.017,steel)
  b.bar([.304,1.031,.20*sign],[.257,1.031,.313*sign],.024,rubber)
 }
 b.bar([.36,.833,0],[.36,.955,0],.023,steel)
 b.bar([-.096,.269,0],[-.17,.006,.194],.015,trim)
 if(motor){
  // Rear fairing, footboard and the curved guard behind the front fork.
  b.oval([-.329,.49,0],.882,.362,.405,paint)
  b.oval([-.271,.552,0],.659,.369,.351,paint)
  b.oval([-.294,.641,0],.701,.125,.374,trim)
  b.oval([-.284,.715,0],.761,.155,.395,rubber)
  b.box(.092,.264,0,.529,.069,.349,trim)
  b.box(.103,.296,0,.465,.031,.331,rubber)
  b.put(new T.SphereGeometry(.5,10,7),paint,[.308,.527,0],
   new T.Quaternion().setFromAxisAngle(new T.Vector3(0,0,1),-.185),new T.Vector3(.218,.619,.367))
  b.put(new T.TorusGeometry(.298,.032,5,13,2.14).rotateZ(.61),paint,[x,h,0],undefined,new T.Vector3(1,1,2.84))
  b.oval([.379,.887,0],.247,.22,.318,paint)
  b.oval([.479,.895,0],.085,.146,.216,steel)
  b.oval([.506,.895,0],.067,.118,.19,0xffe8b5)
  b.oval([-.733,.489,0],.103,.087,.19,0xd44431)
  b.box(-.712,.304,0,.031,.09,.174,0x85b780)
  for(const v of [-1,1]){
   b.bar([-.589,.284,v*.086],[-.119,.318,v*.119],.039,trim)
   b.bar([-.561,.32,v*.099],[-.455,.562,v*.172],.027,steel)
   b.bar([-.442,.485,v*.195],[-.292,.49,v*.203],.012,0xe7dcca)
   b.oval([.394,.879,v*.146],.094,.05,.046,0xe49b42)
   b.bar([.36,.954,v*.156],[.407,1.174,v*.309],.011,steel)
   b.oval([.407,1.18,v*.311],.059,.081,.132,trim)
   b.bar([-.525,.626,v*.14],[-.71,.759,v*.152],.018,steel)
  }
  b.box(-.748,.755,0,.148,.026,.333,steel)
  if(paint===0x51778c){
   b.oval([-.674,.893,0],.362,.288,.367,paint)
   b.box(-.674,.884,0,.343,.034,.355,trim)
   b.box(-.845,.912,0,.035,.056,.242,0xe8dcc2)
  }
 }else{
  const hub:Point=[-.062,.302,0],back:Point=[-x,h,0],saddle:Point=[-.174,.811,0]
  b.bar(back,hub,.021,paint);b.bar(hub,saddle,.025,paint)
  b.bar(hub,[.409,.742,0],.032,paint)
  b.bar([-.114,.545,0],[.385,.773,0],.021,paint)
  b.bar([-.175,.81,0],[-.2,.889,0],.019,steel)
  b.oval([-.199,.897,0],.256,.069,.172,rubber)
  b.box(-.51,.716,0,.398,.027,.18,trim)
  b.oval([-.691,.707,0],.047,.06,.086,0xe55b42)
  b.put(new T.TorusGeometry(.104,.012,4,14),steel,[-.062,.302,.045])
  for(const v of [-1,1]){
   b.bar([-.55,h+.049*v,.045],[-.062,.302+.105*v,.045],.006,trim)
   b.bar([-.54,h,.062*v],[-.49,.716,.078*v],.011,steel)
   b.bar([-.54,h,.058*v],[-.162,.735,.034*v],.011,paint)
   b.bar([-.062,.302,.09*v],[-.026,.302+.138*v,.09*v],.014,steel)
   b.box(-.026,.302+.138*v,.136*v,.063,.025,.095,rubber)
  }
  // Slatted wire basket.
  b.bar([.393,.721,0],[.591,.721,0],.022,trim)
  b.box(.603,.714,0,.292,.034,.321,trim)
  for(const v of [-1,1]){
   for(let i=0;i<5;i++){
    const q=(i-2)*.074
    b.bar([.603+q,.712,.158*v],[.603+q,.912,.174*v],.009,trim)
    b.bar([.603+.145*v,.712,q],[.603+.16*v,.912,q],.009,trim)
   }
   b.box(.603,.912,v*.174,.334,.018,.019,trim)
   b.box(.603+.16*v,.912,0,.019,.018,.351,trim)
  }
 }
 return b.finish()
}
function bench(){
 const b=new Kit()
 for(const s of [-1,1]){
  b.box(.694*s,.198,0,.122,.396,.498,trim)
  b.bar([.694*s,.298,.19],[.694*s,.889,.303],.033,trim)
 }
 for(let i=0;i<5;i++)b.box(0,.432,(i-2)*.111,1.827,.063,.099,i%2?0xab7044:0xbb8356)
 for(let i=0;i<3;i++)b.box(0,.593+i*.124,.218+i*.024,1.827,.107,.047,0xb37b52)
 return b.finish()
}
function planter(){
 const b=new Kit()
 b.box(0,.228,0,1.607,.456,.59,0xa39984)
 b.box(0,.482,0,1.672,.072,.649,0xd2c3ae)
 b.box(0,.518,0,1.563,.019,.518,0x615344)
 for(const s of [-1,1]){
  b.box(0,.088,.297*s,1.59,.049,.017,0x827868)
  for(let j=-3;j<=3;j++)b.box(j*.213,.257,.298*s,.012,.293,.014,0x887c6d)
 }
 for(let i=0;i<7;i++){
  const x=(i-3)*.198
  b.oval([x,.612+(i%3)*.046,.067*Math.sin(i*2.62)],.444,.426,.50,[0x487048,0x618849,0x567d3b][i%3])
  for(const s of [-1,1]){
   const z=.167*s,y=.726+.056*Math.sin(i*23+s)
   b.bar([x,.514,0],[x+.048,y,z],.014,0x547339)
   const petal=i%2?0xc05361:0xeb9b9b
   for(let j=0;j<5;j++){
    const a=j*1.25664+i*3.724
    b.put(new T.IcosahedronGeometry(.049),petal,[x+.043+.045*Math.sin(a),y+.067+.032*Math.cos(a),z+.035*s*Math.cos(a)])
   }
   b.put(new T.IcosahedronGeometry(.031),0xe5bf52,[x+.043,y+.106,z+.041*s])
  }
 }
 return b.finish()
}
function bins(){
 const b=new Kit()
 b.box(0,.046,0,1.094,.092,.516,trim)
 for(const s of [-1,1]){
  b.box(.251*s,.421,0,.465,.722,.458,s>0?0x327c82:0x37769a)
  b.box(.251*s,.707,0,.391,.129,.463,rubber)
  b.box(.251*s,.448,0,.214,.087,.464,0xe5e6de)
 }
 for(const x of [-.516,0,.516])b.box(x,.486,0,.05,.887,.492,steel)
 b.box(0,.938,0,1.116,.062,.548,trim)
 return b.finish()
}

export const streetKit=[
 ['单车',()=>cycle(false,0xe79b29)],['单车',()=>cycle(false,0x2e939b)],
 ['电动车',()=>cycle(true,0xc05b53)],['电动车',()=>cycle(true,0x51778c)],
 ['长凳',bench],['花箱',planter],['分类桶',bins]
] as const
