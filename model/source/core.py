"""米制建模工具。内部平面坐标向东、向南，竖直向上。导出 glTF 时改为东、上、南。"""
from pathlib import Path
import math,sys,random,struct,zlib,json,functools
from math import *
from collections import defaultdict
from contextlib import contextmanager
ROOT=Path(__file__).resolve().parents[2]
OUT=ROOT/'model'
TEMP=ROOT/'.work'
sys.path.insert(0,str(TEMP/'lib'))
import numpy as np
from shapely.geometry import Point,LineString,Polygon,MultiPolygon,box as rect
from shapely import affinity,make_valid,union_all,prepare
import mapbox_earcut as ear
from fontTools.ttLib import TTFont
from fontTools.pens.basePen import BasePen
random.seed(1932)
R=random.uniform
pick=random.choice
pi2=2*pi
def direction(a):return cos(a),sin(a)
def add(a,b,t=1):return a[0]+b[0]*t,a[1]+b[1]*t
def delta(a,b):return b[0]-a[0],b[1]-a[1]
def unit(a,b):
 x,y=delta(a,b);l=max(hypot(x,y),1e-10);return x/l,y/l
def angle(a,b):return atan2(b[1]-a[1],b[0]-a[0])
def mix(a,b,t=.5):return tuple(u*(1-t)+v*t for u,v in zip(a,b))
def rot(p,a):
 x,y=p;return x*cos(a)-y*sin(a),x*sin(a)+y*cos(a)
def loc(c,a,x=0,y=0):return add(c,rot((x,y),a))
def along(a,b,n,edge=0):
 for i in range(n):yield mix(a,b,edge+(1-2*edge)*(i+.5)/n)
def corners(c,w,d,a=0):
 x,y=c;u,v=cos(a)*w/2,sin(a)*w/2;r,s=-sin(a)*d/2,cos(a)*d/2
 return [(x-u-r,y-v-s),(x+u-r,y+v-s),(x+u+r,y+v+s),(x-u+r,y-v+s)]
def arc(c,r,n=48,start=0,end=pi2,a=0,ry=None):
 return [loc(c,a,r*cos(start+(end-start)*i/n),(ry or r)*sin(start+(end-start)*i/n)) for i in range(n+1)]
def curve(ps,n=6,loop=False):
 ps=list(ps)
 pts=([ps[-1]]+ps+ps[:2]) if loop else ([ps[0]]+ps+[ps[-1]])
 out=[]
 for j in range(len(pts)-3):
  for i in range(n):
   t=i/n
   out.append(tuple(q+.5*t*((r-p)+t*((2*p-5*q+4*r-s)+t*(3*(q-r)+s-p))) for p,q,r,s in zip(*pts[j:j+4])))
 return out+[ps[0] if loop else ps[-1]]
def ring(ps):return list(ps)+[ps[0]]
def flat(p,z):return p[0],p[1],z
def orient(ps):
 if sum(p[0]*q[1]-p[1]*q[0] for p,q in zip(ps,ps[1:]+ps[:1]))<0:return list(reversed(ps))
 return ps
def pieces(g):
 if g.is_empty:return
 if g.geom_type=='Polygon':
  if g.area>1e-7:yield g
 elif hasattr(g,'geoms'):
  for m in g.geoms:yield from pieces(m)
@functools.lru_cache(None)
def rgb(c):
 if isinstance(c,tuple):return c
 return tuple(bytes.fromhex(c.lstrip('#')))
def tint(c,f):return tuple(min(255,round(x*f)) for x in rgb(c))
def tvar(c,k=.06):return tint(c,R(1-k,1+k))
def coordpoly(ps):return ps if hasattr(ps,'geom_type') else Polygon(ps)
def tris(poly):
 for piece in pieces(poly):
  rings=[list(b.coords)[:-1] for b in [piece.exterior,*piece.interiors]]
  v=[p for r in rings for p in r]
  idx=ear.triangulate_float64(np.array(v),np.cumsum([len(r) for r in rings],dtype=np.uint32))
  for i,j,k in idx.reshape(-1,3):yield v[i],v[j],v[k]
GROUPS=defaultdict(lambda:defaultdict(lambda:[[],[],[]]))
STATE=['场地','地形','实体']
@contextmanager
def group(layer,name,mat='实体'):
 old=STATE[:];STATE[:]=layer,name,mat
 try:yield
 finally:STATE[:]=old
@contextmanager
def material(mat):
 old=STATE[2];STATE[2]=mat
 try:yield
 finally:STATE[2]=old
def face(pts,c,mat=None):
 v,cl,ix=GROUPS[STATE[0],STATE[1]][mat or STATE[2]]
 i=len(v);v.extend(pts);cl.extend([rgb(c)]*len(pts))
 ix.extend((i,i+2,i+1))
 if len(pts)==4:ix.extend((i,i+3,i+2))
def quad(a,b,c,d,col,mat=None):face((a,b,c,d),col,mat)
def sides(ps,z0,z1,c,mat=None):
 lo=[flat(p,z0) for p in ps];hi=[flat(p,z1) for p in ps]
 for i in range(len(ps)):quad(lo[i-1],lo[i],hi[i],hi[i-1],c,mat)
def box(c,w,d,z,h,col,a=0,mat=None,bottom=True):
 if min(w,d,h)<=0:return
 ps=corners(c,w,d,a)
 lo=[(x,y,z) for x,y in ps];hi=[(x,y,z+h) for x,y in ps]
 face(hi,col,mat)
 if bottom:face(lo[::-1],col,mat)
 for i in range(4):quad(lo[i-1],lo[i],hi[i],hi[i-1],col,mat)
def slab(c,w,d,z,col,a=0,mat=None):face([flat(p,z) for p in corners(c,w,d,a)],col,mat)
def plane(ps,z,c,mat=None):
 for t in tris(coordpoly(ps)):face([flat(p,z) for p in t],c,mat)
def solid(ps,z,h,c,mat=None,bot=True):
 for poly in pieces(coordpoly(ps)):
  for t in tris(poly):
   face([flat(p,z+h) for p in t],c,mat)
   if bot:face([flat(p,z) for p in t[::-1]],c,mat)
  for j,r in enumerate([poly.exterior,*poly.interiors]):
   vs=orient(list(r.coords)[:-1])
   sides(vs[::-1] if j else vs,z,z+h,c,mat)
def strip(p,q,w,z,h,c,mat=None):
 box(mix(p,q),dist(p,q),w,z,h,c,angle(p,q),mat)
def line(ps,w,z,c,closed=False,mat=None):
 if closed:ps=ring(ps)
 for p,q in zip(ps,ps[1:]):
  if dist(p,q)>1e-6:slab(mix(p,q),dist(p,q)+min(.04,w*.2),w,z,c,angle(p,q),mat)
def rail(ps,w,z,h,c,closed=False,mat=None):
 if closed:ps=ring(ps)
 for p,q in zip(ps,ps[1:]):strip(p,q,w,z,h,c,mat)
def disk(c,r,z,col,n=24,ry=None,a=0,mat=None):
 ar=arc(c,r,n,a=a,ry=ry)
 for p,q in zip(ar,ar[1:]):face((flat(c,z),flat(p,z),flat(q,z)),col,mat)
def tube(p,q,r,c,n=8,r2=None,mat=None,cap=True):
 x,y,z=p;dx,dy,dz=(v-u for u,v in zip(p,q));l=hypot(dx,dy,dz)
 if l<.00001:return
 dx,dy,dz=dx/l,dy/l,dz/l
 t=hypot(dx,dy)
 ax,ay=(-dy/t,dx/t) if t>1e-8 else (1,0)
 vx,vy,vz=-dz*ay,dz*ax,dx*ay-dy*ax
 def circ(b,rad):
  ar=[]
  for k in range(n):
   cs=cos(pi2*k/n)*rad;sn=sin(pi2*k/n)*rad
   ar.append((b[0]+ax*cs+vx*sn,b[1]+ay*cs+vy*sn,b[2]+vz*sn))
  return ar
 lo,hi=circ(p,r),circ(q,r if r2==None else r2)
 if n>=5:
  # One ring per end, with a common normal around each cylindrical shaft.
  # End caps keep their own flat normals. Sharing also cuts transfer cost.
  vs,cols,ids=GROUPS[STATE[0],STATE[1]][mat or STATE[2]]
  start=len(vs)
  vs.extend(lo+hi);cols.extend([rgb(c)]*(2*n))
  for i in range(n):
   a=start+(i-1)%n;b=start+i
   ids.extend((a,b+n,b,a,a+n,b+n))
   if cap and i>1:
    face((hi[0],hi[i-1],hi[i]),c,mat);face((lo[0],lo[i],lo[i-1]),c,mat)
  return
 for i in range(n):
  quad(lo[i-1],lo[i],hi[i],hi[i-1],c,mat)
  if cap and i>1:
   face((hi[0],hi[i-1],hi[i]),c,mat);face((lo[0],lo[i],lo[i-1]),c,mat)
def cyl(p,r,z,h,c,n=12,r2=None,mat=None):tube(flat(p,z),flat(p,z+h),r,c,n,r2,mat)
def wire(ps,r,c,n=6,mat=None):
 for p,q in zip(ps,ps[1:]):tube(p,q,r,c,n,mat=mat,cap=False)

def egg(p,rx,ry,rz,c,n=9,m=5,jit=0,a=0,mat=None):
 # Faceted ellipsoid with optional irregular surface
 def row(j):
  phi=pi*(j/m-.5)
  def node(i):
   t=a+pi2*(i+.5*(j%2))/n
   s=1+R(-jit,jit) if jit and j not in (0,m) else 1
   return (p[0]+rx*s*cos(phi)*cos(t),p[1]+ry*s*cos(phi)*sin(t),p[2]+rz*s*sin(phi))
  return [node(i) for i in range(n)]
 lo=row(0)
 for j in range(1,m+1):
  hi=row(j)
  for i in range(n):
   col=tvar(tint(c,.76+.30*j/m),.034) if jit else c
   if j!=1:face([lo[i-1],lo[i],hi[i-1 if j%2 else i]],col,mat)
   if j!=m:face([lo[i if j%2 else i-1],hi[i],hi[i-1]],col,mat)
  lo=hi
def panel(p,a,w,z,h,c,mat=None):
 # outward normal is local -Y
 u=loc(p,a,-w/2);v=loc(p,a,w/2)
 quad(flat(u,z),flat(v,z),flat(v,z+h),flat(u,z+h),c,mat)
def fence(points,z,h=1.05,color='777F80',gap=1.8,r=.038,rails=2,closed=False):
 if closed:points=ring(points)
 for p,q in zip(points,points[1:]):
  for i in range(ceil(dist(p,q)/gap)):cyl(mix(p,q,i/ceil(dist(p,q)/gap)),r,z,h,color,5,mat='金属')
  for j in range(1,rails+1):tube(flat(p,z+h*j/rails),flat(q,z+h*j/rails),r*(1 if j==rails else .65),color,5,mat='金属',cap=False)
 cyl(points[-1],r,z,h,color,5,mat='金属')
def stairs(top,a,w,n,rise=.16,run=.32,z=.12,col='EEE2CC'):
 # top is back edge, steps descend toward local -Y
 for i in range(n):
  p=loc(top,a,0,-(i+.5)*run)
  box(p,w,run+.001,z,(n-i)*rise,tint(col,1-.035*(i%2)),a,bottom=False)
  box(loc(p,a,0,-run/2),w,.035,z+(n-i)*rise-.033,.034,'FCF5E7',a,bottom=False)
class GlyphPen(BasePen):
 def __init__(self,g):
  BasePen.__init__(self,g);self.rings=[];self.pts=[]
 def _moveTo(self,p):self.pts=[p]
 def _lineTo(self,p):self.pts.append(p)
 def _qCurveToOne(self,b,c):
  a=self.pts[-1]
  for t in [.25,.5,.75,1]:self.pts.append(mix(mix(a,b,t),mix(b,c,t),t))
 def _curveToOne(self,b,c,d):
  a=self.pts[-1]
  for t in [.2,.4,.6,.8,1]:self.pts.append(mix(mix(mix(a,b,t),mix(b,c,t),t),mix(mix(b,c,t),mix(c,d,t),t),t))
 def _closePath(self):
  if len(self.pts)>=3:self.rings.append(self.pts)
  self.pts=[]
 _endPath=_closePath
@functools.lru_cache(None)
def font(path):
 f=TTFont(path,fontNumber=0);return f.getBestCmap(),f.getGlyphSet()
@functools.lru_cache(None)
def glyph(ch,bold):
 import os
 fp=os.environ.get('CAMPUS_FONT_BOLD' if bold else 'CAMPUS_FONT','C:/Windows/Fonts/'+('msyhbd.ttc' if bold else 'simkai.ttf'))
 cm,gs=font(fp);pen=GlyphPen(gs)
 g=gs[cm.get(ord(ch),'.notdef')];g.draw(pen)
 geom=Polygon()
 for r in pen.rings:
  pp=make_valid(Polygon(r))
  for q in pieces(pp):geom=geom.symmetric_difference(q)
 if geom.is_empty:return []
 x,y,X,Y=geom.bounds;s=max(X-x,Y-y)
 geom=affinity.scale(affinity.translate(geom,-(x+X)/2,-(y+Y)/2),1/s,1/s,origin=(0,0))
 return list(tris(make_valid(geom.simplify(.0045))))
def sign(txt,c,a,z,size,col='272D32',spacing=1.3,vertical=False,bold=False,mat=None):
 # viewer stands on local -Y, looks at the sign. c is face centre.
 for i,ch in enumerate(txt):
  if ch==' ':continue
  shift=(i-(len(txt)-1)/2)*size*spacing
  u,v=direction(a)
  for t in glyph(ch,bold):
   pts=[]
   for x,y in t:
    dx=-x*size-(0 if vertical else shift)
    pts.append((c[0]+dx*u,c[1]+dx*v,z+y*size-(shift if vertical else 0)))
   face(pts[::-1],col,mat)
# Repeated trees use shared meshes, not copies.
INST=[]
SWIM={}
def inst(prototype,layer,name,p,z=0,a=0,s=1):
 INST.append((prototype,layer,name,p,z,a,(s,s,s) if isinstance(s,(int,float)) else s))
FEATURES=[];FOOTPRINTS=[];SKIP=[];PATHS=[];HINGES=[];WINGS=[]
def feature(name,p,h,category,brief,distance=96,bearing=160,elev=27,priority=1):
 FEATURES.append(dict(name=name,position=[round(p[0],2),h,round(p[1],2)],category=category,brief=brief,distance=distance,bearing=bearing,elev=elev,priority=priority))
def occupy(ps,kind=None):
 geom=coordpoly(ps)
 SKIP.append(geom)
 if kind:FOOTPRINTS.append((STATE[1],kind,geom))
 return geom
SURFACES={
 '红砖':('red_brick',1.62,.63),'灰泥':('plastered_wall_04',3.10,.42),
 '沥青':('asphalt_02',3.8,.62),'石材':('concrete_wall_007',2.87,.39),
 '草地':('aerial_grass_rock',8.1,.44),'地砖':('square_floor',6.18,.51),
 '木材':('wood_table_001',1.79,.34),'大理石':('concrete_wall_007',1.53,.1)
}
def saveglb():
 data=bytearray();views=[];access=[];meshes=[];nodes=[];sceneroot=[];layers={};materials=[];indices={}
 images=[];textures=[];cache={}
 def imageid(file):
  if file in cache:return cache[file]
  while len(data)%4:data.append(0)
  ext='.png' if file=='leaf-spray' else '.jpg'
  raw=(TEMP/'maps'/(file+ext)).read_bytes()
  images.append(dict(name=file,bufferView=len(views),mimeType='image/png' if ext=='.png' else 'image/jpeg'))
  textures.append(dict(name=file,source=len(images)-1))
  views.append(dict(buffer=0,byteOffset=len(data),byteLength=len(raw)));data.extend(raw)
  cache[file]=len(textures)-1
  return cache[file]
 def materialid(name):
  if name in indices:return indices[name]
  indices[name]=len(materials)
  rough,metal={'街墙':(.917,.019),'羽毛':(.817,.029),'鱼鳞':(.368,.051),'玻璃':(.19,.26),'水面':(.103,.316),'金属':(.38,.42),'植被':(.92,0),'铺装':(.94,0),'光伏':(.29,.23),
               '铜像':(.417,.57),'鎏金':(.31,.54),'铸铁':(.43,.61),'大理石':(.44,0),'木材':(.81,0)}.get(name,(.98 if name in SURFACES else .76,0))
  pbr=dict(roughnessFactor=rough,metallicFactor=metal)
  mat=dict(name=name,doubleSided=True,pbrMetallicRoughness=pbr)
  if name in ('廊窗','外窗'):
   mat.update(alphaMode='BLEND')
   pbr.update(baseColorFactor=[1,1,1,.31 if name=='廊窗' else .365],roughnessFactor=.227,metallicFactor=.13)
  if name=='透光窗':
   mat.update(emissiveFactor=[.46,.52,.53])
   pbr.update(roughnessFactor=.19,metallicFactor=.095)
  if name=='水面':
   mat['alphaMode']='BLEND'
   pbr.update(baseColorFactor=[1,1,1,.68])
   mat['normalTexture']=dict(index=imageid('water-normal'),scale=.117)
  if name in ('枝叶','树冠'):
   pbr['baseColorTexture']=dict(index=imageid('leaf-spray' if name=='枝叶' else 'canopy'))
   pbr['roughnessFactor']=.889
   if name=='枝叶':mat.update(alphaMode='MASK',alphaCutoff=.37)
  if name in SURFACES:
   key,_,strength=SURFACES[name]
   pbr['baseColorTexture']=dict(index=imageid(key+'-diff'))
   pbr['metallicRoughnessTexture']=dict(index=imageid(key+'-arm'))
   mat['occlusionTexture']=dict(index=imageid(key+'-arm'),strength=.51)
   mat['normalTexture']=dict(index=imageid(key+'-normal'),scale=strength)
  materials.append(mat)
  return len(materials)-1
 def accessor(ar,atype,comp,norm=False,bounds=False):
  while len(data)%4:data.append(0)
  # Signed normalized normals and tangents keep the editable GLB compact.
  # A VEC3 of shorts still needs a four-byte-aligned vertex stride.
  padded=atype=='VEC3' and comp==5122
  if padded:ar=np.column_stack([ar,np.zeros(len(ar),dtype='i2')])
  raw=ar.tobytes();views.append(dict(buffer=0,byteOffset=len(data),byteLength=len(raw),target=34963 if atype=='SCALAR' else 34962));data.extend(raw)
  if padded:views[-1]['byteStride']=8
  d=dict(bufferView=len(views)-1,componentType=comp,count=len(ar),type=atype)
  if bounds:d.update(min=ar.min(0).tolist(),max=ar.max(0).tolist())
  if norm:d['normalized']=True
  access.append(d);return len(access)-1
 def attach(layer,d):
  if layer not in layers:
   sceneroot.append(len(nodes));layers[layer]=len(nodes);nodes.append({'name':layer,'children':[]})
  nodes[layers[layer]]['children'].append(len(nodes));nodes.append(d)
 def primitive(bundle,mat):
  verts,colors,idx=bundle
  if not verts:return
  v=np.array(verts,np.float32)[:,[0,2,1]].copy()
  f=np.array(idx,np.int32).reshape(-1,3)
  cr=np.cross(v[f[:,1]]-v[f[:,0]],v[f[:,2]]-v[f[:,0]])
  ok=np.sum(cr**2,axis=1)>1e-15
  if not np.any(ok):return
  f=f[ok];cr=cr[ok]
  used,remap=np.unique(f.ravel(),return_inverse=True)
  f=remap.reshape(-1,3);v=v[used];n=np.zeros_like(v)
  for j in range(3):np.add.at(n,f[:,j],cr)
  length=np.linalg.norm(n,axis=1,keepdims=True)
  n/=np.maximum(length,1e-18)
  n[length.ravel()<1e-18]=(0,1,0)
  if mat in ('铜像','树冠','鱼鳞','羽毛'):
   # Smooth coincident sculpt patches without rounding cut edges of the plinth.
   _,slot=np.unique(v.view('V12').ravel(),return_inverse=True)
   sn=np.zeros_like(v)
   np.add.at(sn,slot,n)
   sn=sn[slot]
   sn/=np.maximum(1e-10,np.linalg.norm(sn,axis=1,keepdims=True))
   smooth=np.sum(n*sn,axis=1)>.766
   n[smooth]=sn[smooth]
  cl=np.array(colors,np.float32)[used]/255.
  if mat in SURFACES:cl=np.minimum(1,cl*255/222)
  if mat=='树冠':cl=np.minimum(1,cl*1.23)
  cl=np.where(cl<=.04045,cl/12.92,((cl+.055)/1.055)**2.4)
  cl=np.rint(255*cl).astype('u1')
  cl=np.column_stack([cl,np.full(len(cl),255,dtype='u1')])
  # remove duplicates, including vertices shared by coplanar triangles
  k=np.column_stack([v,n,cl.view(np.float32)])
  _,u,inv=np.unique(k.view('V28').ravel(),return_index=True,return_inverse=True)
  v=v[u];n=n[u];cl=cl[u];f=inv.ravel()[f.ravel()]
  is16=len(v)<=65535
  attrs=dict(POSITION=accessor(v,'VEC3',5126,bounds=True),NORMAL=accessor(np.rint(n*32767).astype('<i2'),'VEC3',5122,True),COLOR_0=accessor(cl,'VEC4',5121,True))
  if mat=='枝叶':
   uv=np.array([[0,1],[1,1],[1,0],[0,0]],np.float32)[used[u]%4]
   attrs['TEXCOORD_0']=accessor(uv,'VEC2',5126)
  if mat=='树冠':
   uv=np.stack([v[:,0]+.62*v[:,2],v[:,1]-.72*v[:,2]],axis=1)/2.61
   attrs['TEXCOORD_0']=accessor(uv.astype('f4'),'VEC2',5126)
  if mat in SURFACES or mat=='水面':
   # Use metre-scale UVs. Wall U follows the true facade axis, V stays vertical.
   tan=np.zeros_like(v);tan[:,0]=n[:,2];tan[:,2]=-n[:,0]
   flatmask=np.abs(n[:,1])>.84
   tan[flatmask]=np.array([1,0,0],np.float32)-n[flatmask,:1]*n[flatmask]
   tan/=np.maximum(1e-12,np.linalg.norm(tan,axis=1,keepdims=True))
   bitan=np.cross(tan,n)
   uv=np.stack([(tan*v).sum(axis=1),(bitan*v).sum(axis=1)],axis=1)/(11.25 if mat=='水面' else SURFACES[mat][1])
   attrs['TEXCOORD_0']=accessor(uv.astype('f4'),'VEC2',5126)
   attrs['TANGENT']=accessor(np.rint(np.column_stack([tan,-np.ones(len(tan),'f4')])*32767).astype('<i2'),'VEC4',5122,True)
  return dict(attributes=attrs,indices=accessor(f.astype('uint16' if is16 else 'uint32'),'SCALAR',5123 if is16 else 5125),material=materialid(mat))
 prototypes={}
 for (layer,name),mats in GROUPS.items():
  ps=[]
  for mat,b in mats.items():
   pr=primitive(b,mat)
   if pr:ps.append(pr)
   b.clear()
  if not ps:continue
  if layer=='预制':prototypes[name]=len(meshes)
  else:attach(layer,dict(name=name,mesh=len(meshes)))
  meshes.append(dict(name=name,primitives=ps))
 for proto,layer,name,p,z,a,s in INST:
  # Instances use the same east, south, height axes as authored vertices.
  # glTF is Y-up, including the nonuniform scale on foliage and rocks.
  attach(layer,dict(name=name,mesh=prototypes[proto],translation=[p[0],z,p[1]],rotation=[0,-sin(a*.5),0,cos(a*.5)],scale=[s[0],s[2],s[1]]))
  if name in SWIM:nodes[-1]['extras']=dict(swim=SWIM[name])
 while len(data)%4:data.append(0)
 gltf=dict(asset=dict(version='2.0',generator='Huangqi Campus / parametric reconstruction',copyright='Map data © OpenStreetMap contributors, ODbL 1.0'),scene=0,scenes=[{'name':'石门中学 · 黄岐本部','nodes':sceneroot}],nodes=nodes,meshes=meshes,materials=materials,accessors=access,bufferViews=views,buffers=[dict(byteLength=len(data))],extras=dict(originWGS84=[113.17904,23.12396],unit='meter',version='2024 alumni guide, visual reconstruction',features=FEATURES))
 gltf.update(images=images,textures=textures,extensionsUsed=['KHR_mesh_quantization'],extensionsRequired=['KHR_mesh_quantization'])
 gltf['extras'].update(hinges=HINGES,textureSource='Poly Haven, CC0',version='2.0 · 2024 导览图 / 2021–2026 影像复核')
 js=json.dumps(gltf,ensure_ascii=False,separators=(',',':')).encode()
 js+=b' '*(-len(js)%4)
 fn=OUT/'石门中学_黄岐本部.glb'
 with fn.open('wb') as file:
  file.write(struct.pack('<4sIII4s',b'glTF',2,len(js)+len(data)+28,len(js),b'JSON'))
  file.write(js);file.write(struct.pack('<I4s',len(data),b'BIN\0'));file.write(data)
 triscount=[sum(access[p['indices']]['count']//3 for p in m['primitives']) for m in meshes]
 print('GLB',fn.stat().st_size,'bytes',len(meshes),'meshes',len(nodes),'nodes',sum(triscount),'unique triangles',sum(triscount[n['mesh']] for n in nodes if 'mesh' in n),'scene triangles',len(INST),'instances',flush=True)
 (OUT/'地标.json').write_text(json.dumps(FEATURES,ensure_ascii=False,indent=2),encoding='utf8')
