"""湖畔的状元桥、梯道、两座跨街天桥和中庭。"""
from architecture import *
BR='F5F3E8';AL='A6AAA1'
def sidepoints(ps,i,w):
 v=angle(ps[max(0,i-1)][:2],ps[min(i+1,len(ps)-1)][:2])
 return [loc(ps[i],v,0,w*s/2) for s in [-1,1]]
def parapet(p,q,h=1.09,r=.041,spacing=.338,col='909B98'):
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
 p=(76.91,-62.87);q=(101.93,-4.3);a=angle(p,q)
 span=[(*mix(p,q,t),4.195+1.846*sin(t*pi*.928)) for t in np.linspace(0,1,53)]
 elevated(span,6.73,lambda j,y:j==0 and -16.15<y<-10.84,True)
 for yy in [-55.48,-19.8]:
  u=mix(p,q,(yy-p[1])/(q[1]-p[1]))
  box(u,1.787,6.736,.016,.884,BR,a)
  box(u,2.35,7.06,.015,.189,'D3D3C4',a)
 end=curve([span[-1],(103.61,.01,4.525),(104.08,7.69,4.501),(104.46,23.35,4.481),(104.34,36.96,4.493)],5)
 elevated(end,6.64)
 # 四个着力点与通廊
 for pt in [(102.71,-2.415),(104.06,13.79),(104.32,29.14)]:
  cyl(pt,.628,.096,3.933,BR,14,.465)
  cyl(pt,.473,3.04,.861,BR,14,1.31)
 for s in [-1,1]:
  c=loc(mix(p,q,.43),a,0,3.395*s)
  sign('状元桥',c,a+(pi if s==1 else 0),5.327,.956,'994637',1.681)
 # 教学楼之间的平台与下行台阶
 solid([(69.41,-69.23),(87.91,-69.06),(87.62,-63.39),(80.05,-62.49),(75.88,-59.74),(70.29,-60.28)],3.776,.576,BR)
 for u in [(72.73,-65.61),(85.37,-65.14)]:cyl(u,.36,.17,3.86,BONE)
 fence([(70.22,-60.31),(74.56,-59.81)],4.348)
 fence([(80.44,-62.53),(87.31,-63.35)],4.348)
 stairs((79.16,-69.15),.006,5.43,25,.169,.329,.122,BR)
 for x in [76.46,81.86]:
  parapet((x,-69.11,4.347),(x,-77.29,.124))
 # 东岸弧形扇阶，放样截面始终垂直于路线
 path=curve([(98.77,-13.91),(105.89,-10.63),(115.82,-9.75),(124.57,-11.37),(130.28,-14.41),(135.94,-19.46)],8)
 steps=len(path)-1;start=5.325
 def section(j):return sidepoints(path,j,4.758+11.63*(j/steps)**3)
 for j in range(steps):
  lo=section(j);hi=section(j+1)
  top=start-(start-.16)*j/steps;bottom=max(.141,top-.81)
  pts=[lo[0],hi[0],hi[1],lo[1]]
  solid(pts,bottom,top-bottom,'F9F6EF' if j%2==0 else 'E6E4DB')
  for k in range(2):
   parapet(flat(lo[k],top),flat(hi[k],top-.127))
   tube(flat(lo[k],top),flat(hi[k],top-.127),.104,BR,6)
  if j in (7,16,23):cyl(path[j],.35,.13,bottom-.112,'EAE5D6')
  if j>22:
   for k in [.28,.72]:slab(mix(lo[0],lo[1],k),.089,.079,top+.015,'63645A')
 # 水岸弧形看台
 for i in range(4):
  ps=curve([(102+i*1.17,-18.91+i*.54),(114,-20.44+i*1.12),(124,-24.03+i*.88),(133+i*.65,-30.67+i*.39)],7)
  solid(geoline(ps,1.11),.132,.277+i*.337,'EAE7DE')
  rail(ps,.33,.409+i*.337,.075,'FCF9F2')
 # 供步行的近水矮桥
 a1=(69.83,-56.18);b1=(82.64,-20.48)
 strip(a1,b1,3.23,.81,.369,'CECBBE')
 a2=angle(a1,b1)
 for s in [-1,1]:
  fence([loc(a1,a2,0,s*1.56),loc(b1,a2,0,s*1.56)],1.175,.868,AL,.45,.032,2)
 for v in [.22,.5,.79]:cyl(mix(a1,b1,v),.441,.03,.84,'D9D2C1')
 for u,r in [(a1,a2-pi/2),(b1,a2+pi/2)]:stairs(u,r,3.27,6,.172,.35,.142,BR)
 SKIP.extend([geoline([p,q,(104.31,36.92)],8.1),geoline(path,10),geoline([a1,b1],3.5),geoline([(77,-62),(78,-79)],7)])
 feature('状元桥',mix(p,q,.433),7.11,'地标','白色单拱跨越钟麟湖，向东分出弧形扇阶，南段接芝庭堂二层。',78,81,16,0)
def skyways():
 for ps,name,desc,bear in [
  ([(-72.49,56.57,7.86),(-72.46,67.71,7.85),(-72.81,87.48,7.45),(-73.01,108.61,7.43),(-72.69,116.17,7.44)],'洪湖路天桥','连接启沅楼与飞鸿楼的跨路连廊。',251),
  ([(-142.19,-52.14,6.92),(-143.14,-42.41,6.93),(-146.41,-39.74,6.86),(-158.06,-42.35,6.89),(-173.75,-45.73,6.84),(-180.71,-49.37,6.83)],'中北路天桥','主场西侧学生公寓通往高一宿舍区。',175)]:
  with group('05 桥与湖岸',name):
   linepts=curve(ps,4)
   elevated(linepts,4.26)
   roof=[]
   for j,(x,y,z) in enumerate(linepts):
    sides=sidepoints(linepts,j,4.93)
    if j%2==0:
     for v in sidepoints(linepts,j,3.93):
      cyl(v,.094,z,2.72,'D5DEDD',7)
     if j not in (0,len(linepts)-1) and (y<78 or y>101) and not (-172<x<-152) and j%4==0:
      cyl((x,y),.386,.108,z-.628,'F1EBD9',12)
    pairs=[flat(sides[0],z+2.738),flat((x,y),z+3.18),flat(sides[1],z+2.738)]
    if roof:
     for k in range(2):quad(roof[k],pairs[k],pairs[k+1],roof[k+1],'E6EBE6')
     for k in range(3):tube(roof[k],pairs[k],.076,'9DAEAC',5)
    roof=pairs
   SKIP.append(geoline([(x,y) for x,y,z in ps],6.3))
   feature(name,ps[len(ps)//2][:2],10.61,'地标',desc,73,bear,23,2)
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
  for p in pieces(lake.buffer(.438)):
   pts=list(p.exterior.simplify(.321).coords)
   for j,(a,b) in enumerate(zip(pts,pts[1:])):
    c=mix(a,b)
    if 67<c[0]<106 or 107<c[0]<137 and c[1]>-36:continue
    fence([a,b],.346,.926,'A6AFAA',.588,.033,2)
 gardens()
 skyways()
