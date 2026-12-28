"""湖畔的状元桥、梯道、两座跨街天桥和中庭。"""
from architecture import *
BR='F5F3E8';AL='A6AAA1'
def sidepoints(ps,i,w):
 v=angle(ps[max(0,i-1)][:2],ps[min(i+1,len(ps)-1)][:2])
 return [loc(ps[i],v,0,w*s/2) for s in [-1,1]]
def parapet(p,q,h=1.09,r=.041,spacing=.219,col='909B98'):
 for z in [.134,h-.182,h]:
  pts=[(x,y,g+z) for x,y,g in [p,q]]
  tube(*pts,r if z==h else r*.722,col,6,mat='金属',cap=False)
 n=ceil(dist(p,q)/spacing)
 for j in range(n):
  x,y,z=mix(p,q,j/n)
  tube((x,y,z),(x,y,z+h),r if not j else .022,col,5,mat='金属',cap=False)
def elevated(ps,width,gap=None,arch=False,col=BR,railings=True):
 # 连续可变断面箱梁，第三个坐标为踏面高度
 prev=None
 for i,(x,y,z) in enumerate(ps):
  t=i/(len(ps)-1)
  p,q=sidepoints(ps,i,width if isinstance(width,(int,float)) else width(t))
  hz=z-.61
  if arch:
   # 两岸落脚，中部拱底为抛物线
   k=(y+37.64)/17.84
   hz=max(.18,z-1.35-4.26*k*k) if abs(k)<1 else max(.17,z-1.09-4.79*max(0,1-abs(abs(k)-1)*3.6)**2)
  top=[flat(r,z) for r in [p,q]];low=[flat(r,hz) for r in [p,q]]
  if prev:
   up,lo=prev
   quad(up[0],top[0],top[1],up[1],'E9E5D9')
   quad(lo[1],low[1],low[0],lo[0],'DDD9CE')
   for j in [0,1]:
    v=[lo[j],low[j],top[j],up[j]]
    face(v[::-1] if j else v,col)
    if railings and (not gap or not gap(j,(y+ps[i-1][1])/2)):
     parapet(up[j],top[j])
     tube(up[j],top[j],.095,'F9F7EE',6)
  if i in [0,len(ps)-1]:quad(low[0],low[1],top[1],top[0],col)
  prev=top,low
def zhuangyuan():
 # A single double-level crossing. Both walking surfaces share the same
 # centreline, abutments and footprint. No pair of independent bridge axes.
 p=(76.91,-62.87);q=(101.93,-4.30);a=angle(p,q);L=dist(p,q)
 W=3.76;lo1=.02;lo2=3.43
 def P(s,w=0):return loc(p,a,s,w)
 def V(s,w,z):return flat(P(s,w),z)
 def level(s):
  if s<27:return 4.352+1.906*sin(s*pi/54)
  if s<51:return 5.248+1.01*(.5+.5*cos((s-27)*pi/24))
  if s<56:return 5.248
  return 5.248-.554*(s-56)/(L-56)
 def underside(s,w):
  # Curved arch haunch, with a full-height opening for the low path.
  k=(s-28.5)/18.1
  ar=4.99-4.98*k*k
  if abs(k)>1:ar=5.8*(1-max(0,1-(abs(k)-1)*4.6)**2)
  if lo1-.08<=w<=lo2+.08:ar=max(3.578,ar)
  return max(.14,min(ar,level(s)-.694))
 knots=sorted(set([round(float(s),5) for s in np.arange(0,51,1.5)]+[10.4,46.6,51.,56.,59.,62.,L]))
 cuts=[-W,lo1-.13,lo1-.08,lo2+.08,W]
 for m,(s,t) in enumerate(zip(knots,knots[1:])):
  top=[V(s,-W,level(s)),V(t,-W,level(t)),V(t,W,level(t)),V(s,W,level(s))]
  face(top,'E8E4D9','石材')
  for k,(u,v) in enumerate(zip(cuts,cuts[1:])):
   face([V(b,c,underside(b,c)) for b,c in [(s,v),(t,v),(t,u),(s,u)]],'DFDED5')
   if m==0 or m==len(knots)-2:
    b=s if not m else t
    face([V(b,u,underside(b,u)),V(b,v,underside(b,v)),V(b,v,level(b)),V(b,u,level(b))][::1 if m else -1],BR)
  for j in [-1,1]:
   w=j*W;u=V(s,w,level(s));v=V(t,w,level(t))
   face([V(s,w,underside(s,w)),V(t,w,underside(t,w)),v,u][::-j],BR)
   if j==1 or not 51<=s<56:
    parapet(u,v)
    tube(u,v,.084,'F9F7EF',6,cap=False)
 # Lower promenade and each end stair set are fitted through the same arch.
 for s in [10.4,46.6]:
  box(P(s),1.97,7.83,-.14,.399,'D9D4CA',a)
  box(P(s,-1.965),1.72,3.704,.253,.781,BR,a)
  box(P(s,3.616),1.549,.292,.253,.903,BR,a)
 strip(P(10.4,(lo1+lo2)/2),P(46.6,(lo1+lo2)/2),lo2-lo1,.724,.372,'DBD5C6','石材')
 for w in [lo1+.043,lo2-.043]:
  parapet(V(10.4,w,1.096),V(46.6,w,1.096),.969,.034,.405,AL)
 for d in [19,28.5,38]:
  cyl(P(d,1.725),.355,-.1,.827,'E4DDCF',12)
  cyl(P(d,1.725),.369,.456,.269,'D5D0C2',12,.772)
 for s,j in [(10.4,-1),(46.6,1)]:
  stairs(P(s,(lo1+lo2)/2),a+j*pi/2,lo2-lo1,6,.156,.459,.16,BR)
  for w in [lo1+.043,lo2-.043]:parapet(V(s,w,1.096),V(s+j*2.754,w,.16),.969,.034,.37,AL)
 for j in [-1,1]:
  sign('状元桥',P(28,j*(W+.019)),a+(pi if j==1 else 0),5.636,.819,'974335',1.56)
 # The dining-hall link starts on the very same cross-section as the bridge.
 end=curve([V(L,0,level(L)),(103.55,-.115,4.684),(104.08,7.69,4.637),(104.46,23.35,4.612),(104.34,35.056,4.598)],6)
 end[1]=V(L+.776,0,4.692)
 elevated(end,lambda t:7.52-.92*sin(t*pi/2))
 for pt in [(102.71,-2.415),(104.06,13.79),(104.32,29.14)]:
  cyl(pt,.628,.096,3.874,BR,14,.465)
  cyl(pt,.473,3.061,.924,BR,14,1.31)
 # Teaching-side landing with a continuous seam and stair entrance.
 left=P(0,W);right=P(0,-W)
 # The plaza edge is a common splice, not a flat slab driven into the two
 # school buildings. From each gallery the wing rises to the bridge datum.
 c0=(76.46,-69.15);c1=(81.86,-69.15)
 solid([c0,c1,right,left],3.776,.576,BR)
 for side0,side1,edge0,edge1 in [
  (c0,left,(73.5111,-68.3012),(71.0622,-61.9575)),
  (c1,right,(87.6342,-68.9433),(87.216,-65.533))]:
  top=[flat(side0,4.352),flat(edge0,3.918),flat(edge1,3.918),flat(side1,4.352)]
  low=[(*u[:2],u[2]-.49) for u in top]
  face(top,BR,'石材');face(low[::-1],BR)
  for j in (0,1,2):quad(top[j],low[j],low[j+1],top[j+1],BR)
  for j in [0,2]:parapet(top[j],top[j+1],spacing=.36)
 for u in [(74.07,-65.61),(85.37,-65.14)]:cyl(u,.36,.105,3.58,BONE)
 stairs((79.16,-69.15),0,5.4,25,(4.352-.122)/25,.329,.122,BR)
 for x in [76.46,81.86]:parapet((x,-69.15,4.352),(x,-77.375,.122))
 # The fan stair shares its entire first edge with the omitted parapet span.
 def spline(a,b,c,d):
  for t in np.linspace(0,1,21):
   e,f,g=mix(a,b,t),mix(b,c,t),mix(c,d,t)
   yield mix(mix(e,f,t),mix(f,g,t),t)
 path=list(spline(P(53.5,-W),P(53.5,-W-5),(109.42,-10.527),(118.72,-10.527)))
 path+=list(spline(path[-1],(125.57,-10.527),(131.91,-14.78),(135.94,-19.46)))[1:]
 steps=len(path)-1;start=level(51);rise=(start-.168)/steps
 def section(j):
  if j==0:return P(51,-W),P(56,-W)
  return sidepoints(path,j,5+11.36*(j/steps)**3)
 for j in range(steps):
  lo=section(j);hi=section(j+1)
  top=start-rise*j;bottom=max(.126,top-.791)
  pts=[lo[0],hi[0],hi[1],lo[1]]
  assert Polygon(pts).is_valid,j
  solid(pts,bottom,top-bottom,'F9F6EF' if j%2==0 else 'E6E4DB','石材')
  for k in range(2):
   parapet(flat(lo[k],top),flat(hi[k],top-rise))
   tube(flat(lo[k],top),flat(hi[k],top-rise),.096,BR,6,cap=False)
  if j in (7,16,23,31):cyl(path[j],.35,.13,bottom-.125,'EAE5D6')
  # The dark markers in the campus photo are on the risers.
  for k in ([.22,.5,.78] if j>25 else [.28,.72]):
   pt=mix(hi[0],hi[1],k)
   step=unit(path[j],path[j+1])
   tube(flat(add(pt,step,.004),top-.062),flat(add(pt,step,.019),top-.062),.037,'485052',8,mat='金属')
 for i in range(4):
  ps=curve([(104+i*1.17,-20.16+i*.54),(114,-21.221+i*1.12),(124,-24.53+i*.88),(133+i*.65,-30.67+i*.39)],7)
  solid(geoline(ps,1.11),.132,.277+i*.337,'EAE7DE')
  rail(ps,.33,.409+i*.337,.075,'FCF9F2')
 SKIP.extend([geoline([p,q,(104.31,36.92)],10.1),geoline(path,13),geoline([(77,-62),(78,-79)],7)])
 feature('状元桥',P(28.5),7.36,'地标','一体式白色大桥。桥面与近水步道共用拱座，东侧从桥身分出扇阶，向南接芝庭堂二层。',76,105,18,0)

def pavilion():
 c=(176.43,-72.08);a=-1.096
 def L(x,y):return loc(c,a,x,y)
 occupy(block(c,6.41,5.72,a),'构筑物')
 box(c,6.19,5.318,.12,.33,'C9B69D',a)
 for s in [-1,1]:
  box(L(s*2.69,0),.661,5.21,.401,4.52,'EDDEC3',a)
  box(L(s*2.426,0),.225,5.2,.48,4.31,'C88967',a)
  box(L(s*2.65,-2.62),.337,.104,1.04,3.14,'43312A',a)
  box(L(s*1.913,0),1.01,4.73,.404,.56,'D2A780',a)
  for t in [-1,1]:
   face([flat(L(s*xx,t*2.61),zz) for xx,zz in [(1.721,4.444),(2.681,4.442),(2.68,3.5)]],'EDDEC3')
 box(c,6.055,5.21,4.429,.66,'EDDEC3',a)
 box(L(0,-2.71),1.862,.194,4.74,.53,'473B2D',a)
 sign('亭星魁',L(0,-2.816),a,5.011,.34,'F8D593',1.445)
 lower=corners(c,7.53,6.52,a);upper=corners(c,2.57,1.67,a)
 box(c,7.31,6.28,5.1,.299,'DBD0B7',a)
 for j in range(4):
  p,q,r,s=lower[j-1],lower[j],upper[j],upper[j-1]
  quad(flat(p,5.35),flat(q,5.35),flat(r,6.727),flat(s,6.727),'526F70')
  for k in range(22):
   tube(flat(mix(p,q,k/22),5.331),flat(mix(s,r,k/22),6.749),.052,'6E8884',6)
  wire([flat(add(p,unit(c,p),.32),5.89),flat(p,5.44),flat(s,6.804)],.104,'40676A')
 box(c,2.68,1.83,6.738,.19,'688A85',a)
 feature('魁星亭',c,7.34,'景观','钟麟湖东端小亭，暖色墙身与青色坡屋顶。',37,259,16,1)

def rockery(c,size=1.0):
 for j in range(11):
  t=pi2*j/11;h=size*R(.57,1.411)
  p=loc(c,t,R(.24,1.326)*size)
  egg(flat(p,.31+h*.8),size*R(.434,.82),size*R(.54,.8),h,pick(['8B8879','787B71','8B907F','8E9790','AAA692']),7,5,.333)
 egg(flat(c,size*1.63),.92*size,.83*size,1.591*size,'6B7774',9,6,.244)
def pond(g,c='429C9E',guard=False):
 geom=coordpoly(g)
 solid(geom.buffer(.42,quad_segs=3),.14,.418,'D6D6BD')
 solid(geom.buffer(.512,quad_segs=3),.552,.092,'F5E7D2')
 plane(geom,.65,c,'水面')
 plane(geom.buffer(-.316,quad_segs=3),.66,tint(c,.792),'水面')
 if guard:
  for g in pieces(geom.buffer(.293)):
   pts=list(g.exterior.simplify(.12).coords)
   for p,q in zip(pts,pts[1:]):
    for seg in getattr(LineString([p,q]).difference(rect(71.39,-98,74.53,-88)),'geoms',[LineString([p,q]).difference(rect(71.39,-98,74.53,-88))]):
     if not seg.is_empty:fence(list(seg.coords),.652,.8,'EFE8D6',.481,.046,2)
 occupy(geom,'水域')
def gardens():
 with group('07 庭园','玉泉 · 教学中庭'):
  outline=[(40,-105),(62,-101),(85,-100),(92,-102),(115,-97),(110,-82),(86,-84),(69,-78),(54,-86),(40,-94)]
  plane(outline,.133,'A2B775');occupy(outline)
  ps=[(48.33,-96.9),(51.7,-99.21),(60.71,-98.34),(68.55,-94.26),(76.18,-93.18),(84.41,-95.15),(93.24,-95.21),(96.16,-91.44),(91.44,-87.89),(83.57,-87.92),(74.26,-91.24),(68.56,-91.71),(60.41,-90.13),(54.28,-91.88)]
  g=Polygon(curve(ps,5,True))
  plane(g.buffer(2.247),.167,'C06C54');plane(g.buffer(.84),.177,'E3D3B9')
  for p,q in [((42,-106),(50,-96)),((43,-91),(50,-95)),((95,-92),(104,-103)),((92,-91),(106,-83))]:
   strip(p,q,1.99,.15,.031,'E8DECC')
  pond(g,'49B2BE',True)
  rockery((89.03,-90.981),1.25)
  rockery((56.43,-95.16),.814)
  # 小白石桥
  axis=curve([(72.77,-101.26,.194),(72.82,-98.12,1.19),(72.94,-92.21,1.712),(73.17,-86.33,1.21),(73.89,-81.06,.173)],6)
  elevated(axis,2.584,col='F6F1E6',railings=False)
  for s in [-1,1]:
   for i in range(len(axis)-1):
    x,y,z=axis[i];xx,yy,zz=axis[i+1]
    p=(x+s*1.224,y,z);q=(xx+s*1.224,yy,zz)
    parapet(p,q,.768,.053,.386,'F6EEE0')
  for p in [(48.34,-91.568),(56.39,-87.973),(65.08,-86.32),(81.53,-97.74),(93.489,-99.916),(99.72,-86.02),(77.564,-85.44)]:
   inst('棕榈','09 植被','玉泉棕榈',p,.137,R(-pi,pi),R(.8,1.19))
  inst('香樟3','09 植被','玉泉乔木',(101.23,-92.781),.149,.365,.893)
  feature('玉泉',(73.5,-92.14),1.9,'景观','红砖教学楼间的双叶水池与小白桥，设假山、棕榈和红色环池步道。',47,232,61,2)
 with group('07 庭园','清泉 · 启沅楼内庭'):
  c=(-80.61,36.08)
  def L(x,y):return loc(c,-.036,x,y)
  occupy(block(c,29.711,26,-.036))
  slab(c,29.73,26.23,.154,'AFC477',-.036)
  ps=[L(x,y) for x,y in [(-10,-5),(-8,-8),(-1,-6),(3,-7),(8,-8),(10,-4),(8,0),(10,5),(6,8),(0,6),(-6,8),(-9,7),(-8,1)]]
  g=Polygon(curve(ps,6,True))
  plane(g.buffer(3.14),.182,'DCC8A6')
  plane(g.buffer(2.91),.192,'A79580')
  pond(g,'416F68',False)
  for (x,y) in [(-5,-3),(4,1),(2,-4)]:
   p=L(x,y)
   cyl(p,1.77,.49,.333,'E7D5B7',28)
   cyl(p,1.517,.816,.163,'659357',24)
   inst('棕榈','09 植被','清泉棕榈',p,.893,R(-pi,pi),R(.87,1.12))
  for j in range(72):
   p=L(R(-9,9),R(-7.77,7.54));a=R(0,pi2)
   if g.buffer(-.18).contains(Point(p)):egg(flat(p,.676),.23,.07,.036,pick(['E49346','E36B40','FFEAC1']),6,3,a=a)
  rockery(L(-3,2.391))
  feature('清泉',c,2.33,'景观','启沅楼围合的鱼池庭院，按实景照片表现曲岸、中央池岛与棕榈树。',40,158,62,2)
 with group('07 庭园','滴水园 · 同心石环'):
  pts=[(138.72,-96.627),(147.657,-103.9),(150.32,-92.624)]
  for j,p in enumerate(pts):
   for i in range(3):
    r=1.39+i*1.138
    solid(Point(p).buffer(r+.25,quad_segs=13).difference(Point(p).buffer(r-.17,quad_segs=13)),.081,.145+i*.027,'F3E9D1')
   if j==0:
    inst('香樟0','09 植被','滴水园中心树',p,.155,1.42,.781)
   else:egg(flat(p,1.086),.625,.537,1.23,'9B9D8C',7,5,.258)
   occupy(Point(p).buffer(4.87))
   for q in pts[j+1:]:
    n=int((dist(p,q)-5)/.53)
    for m in range(n):box(mix(p,q,.283+.434*(m+.5)/n),.359,1.37,.09,.16,'F1EBD7',angle(p,q))
  feature('滴水园',pts[0],1.63,'景观','科学楼和文叙楼之间的同心石环与草坪步道。',44,164,49,2)
 with group('07 庭园','连鳌山 · 叠石'):
  c=(154.14,-50.33)
  for i in range(5):rockery(loc(c,i*1.34,2.746),R(1.12,1.66))
  rockery(c,2.357)
  egg(flat((151.98,-47.488),1.517),3.17,1.428,1.69,'9B9B90',9,4,.15)
  sign('连鳌山',(151.24,-46.13),pi+.389,1.86,.85,'B93625')
  occupy(Point(c).buffer(4.5))
  feature('连鳌山',c,6.26,'景观','东岸叠石与小园林，位置按校友日导览图估计。',37,209,21,2)
def water():
 with group('05 桥与湖岸','状元桥 · 主桥与弧形扇阶'):zhuangyuan()
 with group('05 桥与湖岸','魁星亭'):pavilion()
 with group('05 桥与湖岸','钟麟湖 · 滨水护栏'):
  passage=geoline([(76.91,-62.87),(101.93,-4.30)],8.92)
  for p in pieces(lake.buffer(.438)):
   edge=LineString(p.exterior.simplify(.074).coords).difference(passage)
   for arcpart in getattr(edge,'geoms',[edge]):
    pts=list(arcpart.coords)
    fence(pts,.346,.987,'878F91',.283,.026,3)
 gardens()
 # Cross-street bridges are attached to real gallery openings in walklinks.
