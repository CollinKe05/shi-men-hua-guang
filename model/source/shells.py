"""Continuous walkable slabs, galleries, classroom shells and return stairs."""
from circulation import *
from collections import defaultdict

# Subtract an oriented opening from existing facade triangles. Untouched faces
# keep their original vertices, material groups and winding. Newly cut reveals
# are finished with an explicit frame, sill, lintel or interior wall below.
def subtract(polys,heights,aabb,cuts):
 for c,a,w,d,y0,y1 in cuts:
  W,D=w/2,d/2;cs,sn=cos(a),sin(a)
  dx=abs(cs)*W+abs(sn)*D;dz=abs(sn)*W+abs(cs)*D
  if aabb[0]>c[0]+dx or aabb[2]<c[0]-dx or aabb[1]>c[1]+dz or aabb[3]<c[1]-dz:continue
  if heights[0]>y1 or heights[1]<y0:continue
  planes=((cs,sn,0,W+cs*c[0]+sn*c[1]),(-cs,-sn,0,W-cs*c[0]-sn*c[1]),
          (-sn,cs,0,D-sn*c[0]+cs*c[1]),(sn,-cs,0,D+sn*c[0]-cs*c[1]),
          (0,0,1,y1),(0,0,-1,-y0))
  remain=[]
  for p in polys:
   if any(all(k*x+l*z+m*h>r for x,z,h in p) for k,l,m,r in planes):
    remain.append(p);continue
   for k,l,m,r in planes:
    if not p:break
    outside=[];inside=[];prev=p[-1];u=sum(q*v for q,v in zip(prev,(k,l,m)))-r
    for pt in p:
     v=pt[0]*k+pt[1]*l+pt[2]*m-r
     if (u>0)!=(v>0):
      hit=mix(prev,pt,u/(u-v))
      outside.append(hit);inside.append(hit)
     (outside if v>0 else inside).append(pt)
     u=v;prev=pt
    if len(outside)>=3:remain.append(outside)
    p=inside
  polys=remain
  if not polys:break
 return polys

def prepare_cuts(wings):
 for g in wings.values():
  if g.style=='annex':
   g.cut(0,0,g.W*2,g.D*2,g.E(5)-.56,g.H+.36)
  else:g.cut(0,0,g.W*2,g.D*2,g.E(g.f)-.23,(g.last-g.f+1)*g.H+.012)
  if g.pilot:g.cut(0,0,g.W*2+1.21,g.D*2+.9,.061,g.H+.031)
  if g.passwidth and g.style not in ('museum','gym','dining','atrium','annex'):
   g.cut(0,g.D,g.W*2+.387,.915,.101,2.88)
  if g.style=='dining':
   # All levels have a continuous gallery behind the measured angular facade.
   # The second-floor bridge and ground doors enter it at different levels.
   for x,z,w,y in [(104.34,35.39,6.86,4.598),(93.3,34.7,4.36,.318),(114.5,35.97,4.52,.318)]:
    g.cuts.append(((x,z),.0596,w,3.7,y+.001 if y>1 else .019,y+3.18))
  for (side,f),gaps in g.gaps.items():
   for a,b in gaps:
    e=g.E(f);m=(a+b)/2;height=min(g.H-.26,3.33)
    if side=='back':
     ext=1.805 if g.key==('天佑楼',0) else (4.611 if f==1 else .672) if g.key==('启沅楼',3) else 2.32
     g.cut(m,-g.D-ext/2+.18,b-a+.09,ext+.36,e-.056,height)
    elif side=='front':g.cut(m,g.D+.613,b-a+.04,1.57,e-.036,height)
    else:
     ext=2.05
     g.cut((g.W+ext*.5-.081)*(1 if side=='right' else -1),m,ext+.26,b-a+.054,e-.059,height)
  if g.style in ('lodge','service'):g.cut(0,g.D,1.83,1.34,.235,2.44)
  if g.style=='museum':
   g.gap('front',1,0,2.161)
   g.cut(0,g.D,2.16,2.27,.794,3.58)
  if g.style=='gym':g.cut(g.W+1,g.mid,3.37,2.24,.175,3.75)

def carve(wings):
 allcuts=defaultdict(list)
 for g in wings.values():
  allcuts[g.mesh]+=g.cuts
 for (layer,mesh),groups in list(GROUPS.items()):
  cuts=allcuts.get(mesh)
  if not cuts:continue
  for mat,(vs,cs,idx) in groups.items():
   if not vs:continue
   v=[];colors=[];ids=[]
   for i in range(0,len(idx),3):
    a,b,c=idx[i:i+3];tri=(vs[a],vs[b],vs[c])
    xx,zz,yy=zip(*tri)
    for p in subtract([tri],(min(yy),max(yy)),(min(xx),min(zz),max(xx),max(zz)),cuts):
     n=len(v);v.extend(p);colors.extend([cs[a]]*len(p))
     for j in range(1,len(p)-1):ids.extend([n,n+j,n+j+1])
   groups[mat]=[v,colors,ids]

def exterior_steps(g,entries):
 if g.f>1:return
 P=g.P;W,D=g.W,g.D;e=g.base
 if g.style=='dining':
  for x,z in [(93.3,34.7),(114.5,35.97)]:
   p=(x,z)
   entries.append(dict(name=g.name,wing=0,point=loc(p,.0596,0,-.4),to=loc(p,.0596,0,2.8),priority=x<100))
   g.track('餐厅前廊',1,[loc(p,.0596,0,-1.9),p,loc(p,.0596,0,4),P(g.XY(p)[0],g.mid)],.123)
  return
 if g.style=='gym':
  g.gap('right',1,g.mid,2.29)
  entries.append(dict(name=g.name,wing=0,point=P(W+.62,g.mid),to=P(W-.88,g.mid),priority=True))
  g.track('体艺楼门厅',1,[P(W+3.12,g.mid),P(W-2.45,g.mid)],.126)
 elif g.style=='museum':
  entries.append(dict(name=g.name,wing=0,point=P(0,D+6.04),to=P(0,g.mid),priority=True))
  g.track('四柱门廊',1,[P(0,D+6.19),P(0,g.mid)],.124)
 elif g.style in ('lodge','service'):
  entries.append(dict(name=g.name,wing=g.i,point=P(0,D+.6),to=P(0,D-.55),priority=True))
  g.terrain.append((0,1.83,1,.971))
 else:
  for x,d in g.halls:
   if not any(a<x<b for a,b in g.gaps['back',1]):continue
   v=6.63 if g.key==('启沅楼',3) else 4.03 if g.key==('天佑楼',0) else 3 if g.key==('办公楼',6) else 1.72
   if g.style!='atrium' and g.key not in [('高一宿舍区',2),('精英楼',0)]:
    entries.append(dict(name=g.name,wing=g.i,point=P(x,-D-v),to=P(x,g.mid),priority=True))
    g.track('穿堂入口',1,[P(x,-D-v),P(x,g.mid)],.151)
    if g.key not in [('天佑楼',0),('启沅楼',3)]:g.terrain.append((x,d-.293,-1,1.568))
  # A flush, column-free edge continues from the courtyard to the gallery.
  if g.style not in ('atrium','admin','gym'):
   x=0 if not g.stairs else clamp(g.stairs[0]+S/2+1.4,-W+1.26,W-1.26)
   if g.key==('天佑楼',0):x=-.495
   if g.key==('文叙楼',1):x=0
   # Here the outside landing is the platform of the adjacent wing.
   # Use the actual opening centre so the path clears both corner piers.
   if g.key==('飞鸿楼',2):
    x=min(((a+b)*.5 for a,b in g.gaps['front',1]),key=lambda u:abs(u-x))
    entries.append(dict(name=g.name,wing=g.i,point=P(x,D+1.13),to=P(x,g.mid),priority=False))
    return
   entries.append(dict(name=g.name,wing=g.i,point=P(x,D+1.13),to=P(x,g.mid),priority=False))
   g.terrain.append((x,2.19,1,1.66))

def wall(g,x,z,w,y,h,d,c,mat=None):
 if min(w,d,h)<=0:return
 floor=((y-g.base)/g.H)%1
 if h>=g.H-.23 and min(floor,1-floor)<.0005:
  # Vertical partitions terminate against the structural slabs. Elide the two
  # hidden caps and the coincident end faces of adjacent room partitions.
  ps=corners(g.P(x,z),w,d,g.a)
  sides(ps,y,y+h,c,mat)
 elif w<.27 and d<.27 and h>.75:
  sides(corners(g.P(x,z),w,d,g.a),y,y+h,c,mat)
 else:box(g.P(x,z),w,d,y,h,c,g.a,mat)

def ramp(p,q,w,e,h,c='E6E0D2'):
 a=angle(p,q)
 lo=[flat(loc(u,a,0,k*w/2),v) for u,k,v in [(p,-1,e),(q,-1,h),(q,1,h),(p,1,e)]]
 face(lo,c,'石材')
 for k,l in [(0,1),(2,3)]:quad(lo[k],lo[l],flat(lo[l],min(e,h)-.04),flat(lo[k],min(e,h)-.04),c)
def doorway(g,x,z,w,y,h):
 for s in (-1,1):
  wall(g,x+s*(w/2+.05),z,.098,y,h,.221,'4C6362','金属')
  wall(g,x+s*(w/2+.046),z+.124,.064,y,.242,.034,'BFC3BC','金属')
 wall(g,x,z,w+.199,y+h,.113,.226,'455C5E','金属')
 wall(g,x,z,w,y,.005,.238,'B2B0A4','石材')

def railing(g,f,e):
 wallc,trim,accent,glass,inner,bay=g.paint
 W,D,P=g.W,g.D,g.P
 if not g.passwidth:return
 indoor=g.style in ('museum','gym','dining','atrium')
 belt=accent if g.style in ('dorm','student','qiyuan','feihong','ming') else 'BCB5A8' if g.style=='red' else trim
 for a,b in g.remain('front',f,-W,W):
  m=(a+b)*.5;w=b-a
  if w<.11:continue
  if indoor:
   if g.style!='dining':wall(g,m,D-.06,w,e,g.H-.217,.12,inner,'灰泥')
  else:
   if f>1:
    wall(g,m,D-.033,w,e-.126,.702,.185,trim)
    wall(g,m,D-.017,w,e+.575,.155,.222,belt)
    wall(g,m,D-.02,w,e+1.058,.059,.066,'7C8C88','金属')
    wall(g,m,D-.02,w,e+.876,.042,.044,'A6AFA4','金属')
    div=max(1,ceil(w/2.04))
    for j in range(div+1):wall(g,a+j*w/div,D-.02,.055,e+.73,.33,.052,'839088','金属')
   # Piers always attach to solid railing. Do not place one in a bridge opening.
   div=max(1,round(w/bay))
   # Set a terminal pier back from an end-to-end gallery. A person can
   # cut the inside corner without striking the far wing's first column.
   left=a+(.85 if a<=-W+.04 and g.gaps['left',f] else .181)
   right=b-(.85 if b>=W-.04 and g.gaps['right',f] else .181)
   for j in range(div+1):
    x=left+(right-left)*j/div
    if w<.4 or right<left or any(u-.166<x<v+.166 for u,v in g.gaps['front',f]):continue
    if f==1 and any(abs(x-u)<d*.5 for u,d in g.halls):continue
    # A ground-floor ramp reserves its entire width between the piers.
    if f==1 and any(side>0 and abs(x-u)<d*.5+.174 for u,d,side,_ in g.terrain):continue
    wall(g,x,D-.235,.341,e,g.H-.216,.358,trim,'灰泥')
 if f>1 or indoor:
  for s,side in [(-1,'left'),(1,'right')]:
   for a,b in g.remain(side,f,g.front,D):
    if b-a>.013:
     wall(g,s*(W-.068),(a+b)/2,.136,e,1.1 if not indoor else g.H-.215,b-a,trim)

def slabset(g,f):
 W,D=g.W,g.D;e=g.E(f)
 surface=block(g.c,2*W,2*D,g.a)
 top=e+g.H-.22
 if f>g.f or g.style=='annex':
  for x in g.stairs:
   if g.style=='annex' or f>g.f:
    n,run=step_params(g)
    length=n*run+1.58
    surface=surface.difference(block(g.P(x,g.front-.282-length*.5),S-.174,length,g.a))
 solid(surface,e-.22,.22,'E5DFD1','地砖',bot=False)
 # The underside is a painted soffit. Keep unglazed floor tiles on top.
 for tri in tris(surface):face([flat(p,e-.22) for p in tri[::-1]],'F4F4EB')
 # Top ceilings are only needed where another floor does not supply the soffit.
 if f==g.last and g.style in ('service','lodge','annex','atrium','gym','museum'):
  with group('11 屋面与顶棚',g.name+' · 顶棚'):
   wall(g,0,0,2*W,top,.11,2*D,'F5F2E8')
 if g.style in ('red','science','feihong','qiyuan','dorm','student','faculty','ming','admin','annex'):
  wall(g,0,D+.042,2*W,e-.218,.217,.131,g.paint[1])
  if f>1 and g.style!='red':wall(g,0,-D-.049,2*W,e-.22,.212,.203,g.paint[1])
 railing(g,f,e)

def clear_window(g,f,a,b,u,size):
 # Spans which must stay solid in the reference facades. Keep glass clear
 # of plaques, adjoining wings, lobby fronts and the fluted vertical piers.
 mask=[]
 depth=0
 if g.key==('天佑楼',0):
  if f<=2:mask.append((-8.64,7.68))
  else:
   mask.extend((j*4.384-.495-.162,j*4.384-.495+.162) for j in range(-5,6))
  if u<-20.28:
   depth=.973
   mask.append((-20.48,g.W))
 elif g.key==('天佑楼',1) and f<=2:mask.append((2.8,g.W))
 elif g.key==('有为楼',0):mask.append((12.52,g.W))
 elif g.key==('文叙楼',0) and u>14.51:
  # Corner bays project over the shoreline. The outer face is slightly
  # oblique to the structural grid.
  depth=1.16+(u-16.08)*.0104
  mask.append((-g.W,14.79))
 elif g.key==('文叙楼',1):
  for pos in [(99.24,-63.91),(107.63,-62.8193)]:
   t=g.XY(pos)[0];mask.append((t-.193,t+.193))
 elif g.key==('飞鸿楼',0):
  mask.extend((x-.68,x+.68) for x in (j*12.389 for j in range(-2,3)))
  mask.extend((x-2.19,x+2.19) for x in (-28.56,28.56))
 elif g.key==('精英楼',0):mask.append((1.23,g.W))
 elif g.key==('办公楼',6):
  if f==1:mask.append((-5.08,5.08))
  if f==4:mask.append((-8.32,8.32))
 elif g.style=='science' and g.i<2:
  if f==2:mask.append((-10.62,10.62))
  if abs(u)>33.76:depth=.736
  else:
   mask.extend((j*5.7-.229,j*5.7+.229) for j in range(-5,6))
   mask.extend([(-g.W,-33.54),(33.54,g.W)])
 elif g.name=='启沅楼' and g.i<2:
  if abs(u)>19.15:
   depth=.745
   mask.append((-19.28,19.28))
  else:mask.extend([(-g.W,-19.08),(19.08,g.W)])
 elif g.key==('启沅楼',3):mask.extend([(-g.W,-10.46),(10.46,g.W)])
 if mask:
  bounds=[(max(a,p),min(b,q)) for p,q in mask if p<b and q>a]
  left,right=max(join_intervals(bounds,a,b),key=lambda t:t[1]-t[0],default=(a,a))
  size=min(size,right-left-.376)
  if size<.895:return None
  u=clamp(u,left+.188+size/2,right-.188-size/2)
 return u,size,depth

def reveal(g,u,width,low,high,depth,trim):
 # The outer masonry of a stair tower or corner bay can stand more than
 # a metre in front of the glazing. Cut its actual surface, then line all
 # four sides of the aperture and finish the weather face with a sill.
 D=g.D
 g.cut(u,-D-depth/2,width,depth+.51,low,high-low)
 z=-D-depth/2
 for side in (-1,1):
  wall(g,u+side*(width/2+.036),z,.072,low,high-low,depth+.108,trim)
 wall(g,u,z,width+.14,high,.081,depth+.113,trim)
 wall(g,u,z-.038,width+.182,low-.094,.098,depth+.191,trim,'石材')

def room_shell(g,f,r):
 x,w=r['offset'],r['width']
 e=g.E(f);h=g.H-.219;F=g.front;D=g.D;P=g.P
 W=w/2;door=r['door'];dh=r['height']
 wallc,trim,accent,glass,inner,bay=g.paint
 name,i=g.key
 material='红砖' if g.style=='red' else '灰泥'
 painted='F4F1E7';trim2='77938A'
 if r['type']=='foyer':
  # Open pilotis as seen underneath the upper classroom bars.
  n=max(1,round(w/5.6))
  for j in range(n+1):
   xx=x-W+.32+(w-.64)*j/n
   for z in (-D+.32,-D*.33):
    wall(g,xx,z,.51,e,h,.54,wallc,material)
    wall(g,xx,z,.576,e,.34,.601,'A29F94')
  return
 for s in (-1,1):
  sx=x+s*(W-.048)
  wall(g,sx,(F-D)/2,.096,e,h,D+F,painted,'灰泥')
  wall(g,sx-s*.055,(F-D)/2,.016,e,.126,D+F-.18,trim2)
  if abs(x+s*W)>g.W-.05:
   panel(P(sx+s*.054,(F-D)/2),g.a+s*pi/2,D+F,e,h,wallc,material)
   if g.style not in ('lodge','service','gym','museum','dining'):
    for t in (-1,1):
     window(P(sx+s*.061,(F-D)/2+t*(D+F)*.265),g.a+s*pi/2,1.47,e+.934,1.676,glass,trim,2,True,False)
 # Window openings go through the rear facade. Mullions and reveals surround
 # one two-sided pane so that views from a classroom stay in the same scene.
 solidwall=r['type'] in ('model','gallery','music','debate','activity','studio','golf','service','storage','discussion','lobby')
 bespoke=g.style in ('museum','dining','gym','lodge','service','atrium','annex')
 sill=1.115 if g.style in ('dorm','student') else 1.32 if g.style=='gym' else .933
 top=h-(.84 if g.style=='gym' else .562)
 def pier(mid,width,base,hh):
  wall(g,mid,-D+.055,width,e+base,hh,.11,painted,'灰泥')
  if not bespoke:panel(P(mid,-D-.007),g.a,width,e+base,hh,wallc,material)
 if solidwall or bespoke:pier(x,w,0,h)
 else:
  pier(x,w,0,sill)
  pier(x,w,top,h-top)
 wall(g,x,-D+.122,w-.189,e,.144,.026,trim2)
 count=max(1,round((w-.32)/bay))
 stride=(w-.37)/count
 for j in range(count):
  u=x+(j+.5-count/2)*stride
  size=stride*(.745 if g.style in ('science','red','admin') else .687)
  frame='978A7F' if g.style=='red' else trim
  a=x-W if not j else u-stride/2
  b=x+W if j==count-1 else u+stride/2
  opening=clear_window(g,f,a,b,u,size)
  if not bespoke and not solidwall:
   if not opening:
    pier((a+b)*.5,b-a,sill,top-sill)
    continue
   u,size,projection=opening
   if projection:reveal(g,u,size,e+sill,e+top,projection,frame)
   pier((a+u-size/2)/2,u-size/2-a,sill,top-sill)
   pier((u+size/2+b)/2,b-u-size/2,sill,top-sill)
   panel(P(u,-D+.048),g.a,size,e+sill,top-sill,'52AAA1' if g.style=='feihong' else '7B9B9E','外窗')
   for sign in (-1,1):
    wall(g,u+sign*size/2,-D+.041,.077,e+sill,top-sill,.17,'647271')
    wall(g,u+sign*size/6,-D+.052,.054,e+sill,top-sill,.079,'5D7271')
   wall(g,u,-D+.04,size,e+top-.451,.045,.115,'556A68')
   wall(g,u,-D+.021,size+.162,e+sill-.098,.114,.36,frame)
   wall(g,u,-D+.048,size+.16,e+top-.059,.064,.162,'61706B')
   if not projection and (j+f+int(x))%3==0 and g.style not in ('red','admin'):ac(P(u-size*.31,-D-.238),g.a,e+.274)
  elif not bespoke and opening:window(P(opening[0],-D-.014),g.a,opening[1],e+sill,top-sill,glass,frame,3)
  if not solidwall and bespoke:
   panel(P(u,-D+.12),g.a+pi,size+.231,e+sill-.09,top-sill+.186,'536762')
   panel(P(u,-D+.127),g.a+pi,size,e+sill,top-sill,'D7E9E3','透光窗')
   for k in (-1,1):panel(P(u+size*k/6,-D+.147),g.a+pi,.056,e+sill,top-sill,'627876')
   panel(P(u,-D+.145),g.a+pi,size,e+top-.461,.052,'627876')
   wall(g,u,-D+.164,size+.288,e+sill-.092,.096,.186,'E9E2D5')
  if not solidwall and g.style in ('red','qiyuan','feihong'):
   for k in range(3):wall(g,u-size/2-.028+k*.092,-D+.231+(k%2)*.069,.113,e+.616,top-.441,.142,'B7C1B6')
 # Corridor wall. Side windows are genuine openings with tinted panes, not
 # paint on a solid wall. The central aperture has no colliding triangles.
 for s in (-1,1):
  sw=W-door*.5
  center=x+s*(W+door*.5)*.5
  if sw>1.66 and g.passwidth>0:
   sill=1.049;top=min(h-.338,2.489)
   wall(g,center,F-.059,sw,e,sill,.118,inner,'灰泥')
   wall(g,center,F-.059,sw,e+top,h-top,.118,inner,'灰泥')
   glassw=sw-.522
   for k in (-1,1):
    wall(g,center+k*(sw-.261)/2,F-.059,.261,e+sill,top-sill,.118,inner,'灰泥')
    wall(g,center+k*glassw*.5,F-.059,.062,e+sill,top-sill,.142,'657375','金属')
   panel(P(center,F-.067),g.a,glassw,e+sill,top-sill,'92B6B7','廊窗')
   wall(g,center,F-.059,glassw,e+sill,.071,.174,'718484')
   wall(g,center,F-.059,glassw,e+top-.366,.047,.091,'5D6A6A')
   wall(g,center,F-.059,.046,e+sill,top-sill,.091,'5D6A6A')
  else:wall(g,center,F-.059,sw,e,h,.118,inner,'灰泥')
  wall(g,center,F-.062,sw,e,.108,.143,'84978D')
 wall(g,x,F-.059,door,e+dh,h-dh,.118,inner,'灰泥')
 doorway(g,x,F-.057,door,e,dh)
 if g.passwidth>0:
  g.track(r['number']+' '+r['title'],f,[P(x,g.mid),P(x,F-.91)],kind='房门')
 else:g.track(r['number']+' '+r['title'],f,[P(x,F+.75),P(x,F-.82)],.16,kind='房门')

def step_params(g):
 # Uniform risers, equal half-flights and an unobstructed turning platform.
 return ceil(g.H/.354),.314

def stair(g,x,f,outside=None):
 n,run=step_params(g)
 L=n*run;P=g.P;e=g.E(f);h=g.H*.5
 start=g.front-.282;far=start-L;turn=far-.79
 side=S*.25
 if outside is not None:
  # Open-air return stair along the courtyard edge, at the same datum.
  P=lambda u,v:g.P(outside+start-v,g.D+1.797+u)
  def curb(a,b,y):
   strip(a,b,.148,y,.789,'F5EDDC')
   strip(a,b,.169,y+.789,.184,'7AB6D6')
   strip(a,b,.091,y+1.047,.057,'828D8D','金属')
  box(P(0,start+.905),1.81,3.594,e-.252,.252,'EBE4D7',g.a,'地砖')
  curb(P(-1.785,start+1.735),P(1.724,start+1.735),e)
  curb(P(1.724,start+1.735),P(1.724,start),e)
  if f==g.last:curb(P(-1.785,start),P(0,start),e)
  if f==1:curb(P(0,start),P(1.724,start),e)
  if f==1:
   for dx in [-1,1]:
    for z in (start+1.675,far-1.431):
     cyl(P(dx*1.614,z),.129,.183,g.E(g.last)-.183-(h+.15 if z<far else .13),'F4EBD7',8)
  if f==g.last:return
  curb(P(-1.635,far-1.514),P(1.635,far-1.514),e+h)
  for dx in [-1,1]:curb(P(dx*1.635,far-1.514),P(dx*1.635,far),e+h)
 else:
  wall(g,x,far-1.605,S-.083,e,g.H-.214,.124,'EEECE1','灰泥')
  for k in [-1,1]:
   wall(g,x+k*(S/2-.047),(start+far-1.68)/2,.094,e,g.H-.207,L+1.68,'EDE8D7','灰泥')
 # The landing is shared with the corridor. Only the actual well is cut out.
 climb=f<g.last or (g.name=='办公楼' and g.i in (0,1) and abs(x+3.47)<.04 and f==4)
 if not climb:
  wall(g,x-side,start-.062,S/2,e,1.091,.126,'E1E2D9')
  wall(g,x-side,start-.062,S/2,e+1.081,.073,.135,'765546','木材')
  return
 az=g.a+(pi/2 if outside is not None else 0)
 box(P(x,turn),S-.144,1.58,e+h-.184,.184,'DFDFD6',az,'石材')
 box(P(x,turn),S-.174,.112,e+h,.007,'C4AC82',az)
 # The two tread strips, the full-width landing and the adjacent storey
 # use different edge lengths. After mesh quantisation an oblique long
 # edge can miss a shorter one by a fraction of a millimetre. Recess a
 # common bearing just below the visible tile at all three splices.
 for u,v,width,level in [(x,far,S-.176,e+h),
                         (x-side,start,2*side-.126,e),
                         (x+side,start,2*side-.126,e+g.H)]:
  box(P(u,v),width,.093,level-.132,.128,'D7D5CD',az,'石材')
 # Splayed concrete stringer and treads; the underside follows the slope.
 rise=h/n
 for way in [0,1]:
  m=x+side*(2*way-1)
  z0=start if way==0 else far
  direction=1 if way else -1
  y=e+way*h
  def V(i,b,dy=.0):
   return flat(P(m+b,z0+direction*run*i),y+rise*i+dy)
  B=side-.053
  for j in range(n):
   # No coplanar boxes or horizontal gaps between successive steps.
   face([V(j,-B,rise),V(j,B,rise),V(j+1,B),V(j+1,-B)][::direction],'E2DDD0' if j%2 else 'D6D0C4','石材')
   face([V(j,-B),V(j,B),V(j,B,rise),V(j,-B,rise)][::direction],'B6AB9C','石材')
   face([V(j,-B,rise+.003),V(j,B,rise+.003),V(j+.145,B,rise*.855+.003),V(j+.145,-B,rise*.855+.003)][::direction],'877864')
   for b in [-B,B]:
    face([V(j,b,-.17),V(j,b,rise),V(j+1,b),V(j+1,b,-.17)],'C9C3B8')
  face([V(0,-B,-.17),V(0,B,-.17),V(n,B,-.17),V(n,-B,-.17)][::-direction],'E4DFD4')
  for b in [-B+.097,B-.097]:
   u,v=V(0,b,1.046),V(n,b,1.046)
   tube(u,v,.045,'72594B',6,mat='木材',cap=False)
   tube(V(0,b,.571),V(n,b,.571),.023,'959B90',4,mat='金属',cap=False)
   for j in sorted({*range(0,n+1,2),n}):
    tube(V(j,b,-.019),V(j,b,1.046),.028,'738582',4,mat='金属',cap=False)
 # Continuous short return between the two inner handrails at half height.
 tube(flat(P(x-.15,far),e+h+1.046),flat(P(x+.15,far),e+h+1.046),.045,'72594B',6,mat='木材')
 # The common landing is long enough to turn with a full character capsule.
 if outside is not None:
  port=g.P(outside-.905,g.mid)
  g.track('清泉旁露天梯',f,[port,P(-side,start+.905),P(-side,turn),P(side,turn),P(side,start+.905),port],expected=e+g.H,kind='楼梯')
  return
 g.track('折返梯',f,[P(x-side,g.mid),P(x-side,turn),P(x+side,turn),P(x+side,g.mid)],expected=e+g.H,kind='楼梯')
 g.labels.append([g.name,f,*[round(v,4) for v in P(x,g.front+.02)],round(e+2.569,3),g.a,1])

def shell(g,levels,storey):
 P=g.P;W,D=g.W,g.D
 for f in g.storeys:
  if f!=storey:continue
  e=g.E(f);h=g.H-.22
  slabset(g,f)
  if f==1:
   for x,width,s,run in g.terrain:
    ramp(P(x,s*(D+run)),P(x,s*(D-.044)),width,.117,e+.005)
  for room in levels[str(f)]:
   if room['block']==g.i:room_shell(g,f,room)
  for x in g.stairs:
   stair(g,x,f)
   wall(g,x,-D+.059,S,e,h,.12,g.paint[0],'红砖' if g.style=='red' else '灰泥')
   if g.style not in ('dining','gym','museum'):window(P(x,-D-.017),g.a,S*.61,e+1.31,1.36,g.paint[3],g.paint[1],2)
   wall(g,x,g.front-.051,S,e+2.35,h-2.35,.104,g.paint[1])
   if g.name=='办公楼' and g.i in (0,1) and abs(x+3.47)<.04 and f==4:
    g.track('通向五层',f,[P(x,g.mid),P(x,g.mid-.23)])
  for x,d in g.halls:
   for a,b in g.remain('back',f,x-d/2,x+d/2):
    wall(g,(a+b)/2,-D+.044,b-a,e,h,.099,g.paint[0],'红砖' if g.style=='red' else '灰泥')
   if any(u<x<v for u,v in g.gaps['back',f]):
    wall(g,x,-D+.046,d,e+min(2.9,h-.18),max(.18,h-2.9),.17,g.paint[1])
    doorway(g,x,-D+.031,d-.28,e,min(2.75,h-.28))
   for s,side in [(-1,'left'),(1,'right')]:
    if abs(x+s*d/2)>W-.02:
     for a,b in g.remain(side,f,-D,g.front):
      wall(g,s*(W-.056),(a+b)/2,.109,e,h,b-a,g.paint[0],'灰泥')
   if g.key==('天佑楼',0) and f==1 and x<0:
    ramp(P(x,-D-1.848),P(x,-D+2.87),3.748,.647,e+.004,'C6BDA9')
   if g.key==('启沅楼',3) and f==1:
    ramp(P(x,-D-4.637),P(x,-D+.65),3.41,.475,e+.004)
  if g.passwidth>0:
   g.track('贯通外廊',f,[P(-W+.428,g.mid),P(W-.428,g.mid)],kind='走廊')
  if g.style=='museum' and f==1:
   doorway(g,0,D-.051,2.148,e,3.28)
   wall(g,0,D+.626,2.154,e-.157,.155,1.369,'D2C6AB','石材')
  if g.style=='dining':
   wall(g,0,D-.008,W*2,e-.07,.064,.162,'DED6C5','地砖')
   if f==1:
    for x,z,w in [(93.3,34.7,4.38),(114.5,35.97,4.54)]:
     p=(x,z)
     ramp(loc(p,.0596,0,-1.987),loc(p,.0596,0,.414),w,.117,e+.005)
     box(loc(p,.0596,0,1.209),w,1.593,.062,e-.057,'E7E0D4',.0596,'石材')
   if f==2:
    # Keep the entire bearing inside the facade aperture. The bridge axis
    # meets the angled hall obliquely, so both corners need a seat.
    box((104.34,35.39),6.722,2.118,e-.222,.228,'E2DACB',.0596,'石材')
