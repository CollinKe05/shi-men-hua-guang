/** Rasterize the authored paths in metres. Only the cost comes from the
 * plan. Walkable height and clearance are queried on the final GLB. */
export class Paving {
 constructor(map,buildings,step=.74){
  this.step=step
  this.w=Math.ceil(521/step)
  this.h=Math.ceil(656/step)
  this.n=this.w*this.h
  this.cost=new Uint8Array(this.n)
  this.level=new Float32Array(this.n).fill(-1)
  this.directions=[]
  for(const dx of [-1,0,1])for(const dz of [-1,0,1])if(dx||dz)this.directions.push([dx+dz*this.w,Math.hypot(dx,dz)*step])
  const paint=(layer,weight)=>{for(const rings of layer)this.paint(rings,weight)}
  paint(map.outline,6);paint(map.field,11);paint(map.paths,1);paint(map.roads,35)
  paint(map.water,0);paint(map.more,0)
  for(const b of Object.values(buildings))for(const v of b.wings){
   if(v.first!==1)continue
   const a=Math.cos(v.angle),s=Math.sin(v.angle)
   const ring=[[-1,-1],[1,-1],[1,1],[-1,1],[-1,-1]].map(([i,j])=>{
    const x=i*v.width/2,z=j*v.depth/2
    return [v.x+a*x-s*z,v.z+s*x+a*z]
   })
   this.paint([ring],0)
  }
 }
 paint(rings,value){
  const scan=new Map()
  for(const ring of rings){
   for(let k=1;k<ring.length;k++){
    let [x,z]=ring[k-1],[a,b]=ring[k]
    if(b===z)continue
    if(b<z){[b,z]=[z,b];[a,x]=[x,a]}
    const start=Math.ceil((z+335)/this.step),last=Math.ceil((b+335)/this.step)
    for(let j=start;j<last;j++){
     if(!scan.has(j))scan.set(j,[])
     scan.get(j).push(Math.ceil((x+(j*this.step-335-z)*(a-x)/(b-z)+241)/this.step))
    }
   }
  }
  for(const [row,xs] of scan){
   xs.sort((a,b)=>a-b)
   for(let k=0;k<xs.length-1;k+=2)this.cost.fill(value,row*this.w+xs[k],row*this.w+xs[k+1])
  }
 }
 point(i){return [(i%this.w)*this.step-241,Math.floor(i/this.w)*this.step-335]}
 index(x,z){return Math.round((x+241)/this.step)+Math.round((z+335)/this.step)*this.w}
 evaluate(nav){
  for(let i=0;i<this.n;i++){
   if(!this.cost[i])continue
   const [x,z]=this.point(i),y=nav.floorAt(x,z,.165)
   if(y===null)this.cost[i]=0
   else this.level[i]=y
  }
  // Near an obstruction prefer the centre of a path when there is room.
  const padded=this.cost.slice()
  for(let i=0;i<this.n;i++)if(this.cost[i]){
   if(this.directions.some(([off])=>!this.cost[i+off]))padded[i]+=2
  }
  this.cost=padded
 }
}

export class Heap {
 data=[]
 pop(){
  const a=this.data,root=a[0],last=a.pop()
  if(a.length){
   let i=0
   while(i*2+1<a.length){
    let k=i*2+1
    if(k+1<a.length&&a[k][0]>a[k+1][0])k++
    if(a[k][0]>=last[0])break
    a[i]=a[k];i=k
   }
   a[i]=last
  }
  return root
 }
 push(cost,id){
  let i=this.data.length
  while(i>0){
   const j=(i-1)>>1
   if(this.data[j][0]<=cost)break
   this.data[i]=this.data[j];i=j
  }
  this.data[i]=[cost,id]
 }
}
