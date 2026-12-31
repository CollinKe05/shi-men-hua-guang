"""预制树种、成排行道树、避让建筑与球场的绿化、校园小品。"""
from siteplan import *
from planting import cultivars,kapok,planter
_leaf_rng=random.Random(1932)
def foliage(p,rx,ry,rz,col,n,m,jit):
 # A low-overdraw interior and individual outward sprays share the same hull.
 # Leaf placement uses an independent RNG to keep tree positions reproducible.
 egg(p,rx*.759,ry*.759,rz*.774,tint(col,1.04),n,m,jit,mat='树冠')
 count=14 if rx>1.76 else 10 if rx>.96 else 8
 rand=_leaf_rng.uniform
 bias=rand(-pi,pi)
 for i in range(count):
  a=i*2.39996+bias
  dz=1-2*(i+.5)/count
  h=sqrt(1-dz*dz)
  vec=(cos(a)*h*rx,sin(a)*h*ry,dz*rz)
  tilt=rand(-1.05,1.05)
  direction=(-sin(a)*cos(tilt)-dz*cos(a)*sin(tilt),cos(a)*cos(tilt)-dz*sin(a)*sin(tilt),h*sin(tilt))
  length=rand(.684,.919)
  width=rand(.47,.634)*rx
  def tip(r,k):return tuple(p[j]+r*vec[j]+k*width*direction[j] for j in range(3))
  face([tip(r,k) for r,k in [(.25,-1),(.25,1),(.25+length,1),(.25+length,-1)]],tint(col,rand(1.21,1.6)*(.92+.166*dz)),'枝叶')
def canopy(j,col,flower=False):
 with group('预制','木棉' if flower else '香樟'+str(j),'植被'):
  height=10.8 if flower else R(6.8,8.45)
  wood=pick(['705043','836A4D','76593D','746251'])
  r=R(3.18,4.48) if not flower else 4.34
  tube((0,0,-.016),(.18,-.17,height*.74),.31,wood,8,.174)
  cyl((0,0),.36,-.016,1.31,'E2DBC4',8,.255)
  for i in range(7):
   a=2.396*i
   level=R(.39,.73)
   x,y=rot((R(.466,.83)*r,0),a)
   h=height*(level+.27)
   wire([(.11,-.13,height*(level-.144)),(x*.55,y*.59,h*.811),(x,y,h)],.117,wood,5)
   if flower:
    for k in range(4):
     px,py=loc((x,y),a+k*1.668,R(.41,1.82))
     zz=h+R(.8,2.77)
     tube((x,y,h),(px,py,zz),.087,wood,5,.025)
     for m in range(7):
      p=loc((px,py),m*2.399,R(.24,.86))
      tip=flat(p,zz+R(-.5,.32))
      size=R(.201,.377)*R(.24,.49)+R(.21,.391)
      col=pick(['BC4134','D4533A','DB5937','D86C42','AB5139'])
      egg(tip,.177*size,.17*size,.162*size,col,6,3,.247)
      kapok((px,py,zz),tip,col,wood)
   else:
    scale=R(.39,.62)*r
    tone=tvar(col,.145)
    foliage((x*.862,y*.862,h),scale,scale*.966,scale*1.16,tone,8,5,.186)
    for k in range(3):
     xx,yy=loc((x*.86,y*.86),2.397*k,scale*.699)
     foliage((xx,yy,h+R(-.12,.69)*scale),scale*.618,scale*.591,scale*.685,tint(tone,R(.98,1.14)),7,4,.24)
  if not flower:
   foliage((0,0,height+.36),r*.68,r*.72,r*.597,tint(col,1.136),9,5,.157)
  else:
   tube((.18,-.17,height*.72),(.02,.08,height*1.21),.19,wood,8,.059)
   for j in range(9):
    t=j*2.39;u=loc((.05,.02),t,R(.46,2.61));z=height*R(.99,1.31)
    tube((.09,-.04,height*.93),flat(u,z),.09,wood,5,.021)
    for k in range(7):
     tip=flat(loc(u,k*2.396,R(.02,.81)),z+R(-.36,.422))
     col=pick(['DB5937','BF4035','D57248','D4503A'])
     egg(tip,.078,.082,.051,col,6,3,.24)
     kapok(flat(u,z),tip,col,wood)
def palm(short=False):
 with group('预制','苏铁' if short else '棕榈','植被'):
  h=1.36 if short else 9
  n=8 if short else 15
  for j in range(n):
   cyl((0,0),.21 if short else .169,j*h/n,h/n+.02,tvar('745538' if short else '908572',.133),8,.167 if short else .152)
  egg((0,0,h),.343,.321,.526,'867342',8,4,.119)
  for i in range(18):
   a=2.399963*i;l=R(.83,1.22) if short else R(2.31,3.678);m=i%3
   col=tvar(('468348','77A842','517439')[m],.095)
   def point(t,d=0):
    w=sin(pi*t)*(.185 if short else .456)*d
    return flat(loc((0,0),a,t*l*(1-.16*m),w),h+l*((1.013+.34*m)*t-.05-1.47*t*t)-abs(w)*.406)
   for j in range(6):
    t=j/6;t1=(j+1)/6
    for s in [-1,1]:
     v=[point(t),point(t1),point(t1,s),point(t,s)]
     face(v if s>0 else v[::-1],col)
    if not short:
     for s in [-1,1]:
      p,q=point(t1,s*.68),point((t+t1)/2,s*1.29)
      face([p,q,point(t,s*1.02)],tint(col,.817))
def props():
 for typ,co in enumerate(['658C41','83A54A','A95051','A0B34C']):
  with group('预制','灌丛'+str(typ),'植被'):
   for j in range(5):
    x,y=loc((0,0),j*2.39,R(.41,1.15))
    foliage((x,y,.431),R(.53,.942),R(.62,.94),R(.588,1.079),tvar(co,.086),7,4,.144)
 with group('预制','园灯','金属'):
  cyl((0,0),.139,0,.388,'454F4E',8)
  cyl((0,0),.074,.21,3.758,'475550',7,.053)
  for s in [-1,1]:
   tube((0,0,3.491),(s*.316,0,3.824),.049,'384F48',6)
   cyl((s*.316,0),.125,3.81,.381,'FFF0BB',8,.172)
   cyl((s*.316,0),.21,4.181,.174,'3F524A',8,.042)
 with group('预制','木长凳'):
  for j in range(5):box((0,-.266+j*.133),2,.106,.498,.073,'B78351')
  for j in range(3):box((0,.32),2,.093,.715+j*.124,.104,'B88555')
  for s in [-1,1]:
   box((s*.72,0),.11,.614,.037,.451,'4F6158')
   box((s*.72,.32),.071,.071,.434,.619,'4F6158')
 with group('预制','路灯'):
  cyl((0,0),.142,.06,7.518,'D5DCD9',8,.071)
  tube((0,0,7.35),(0,1.74,7.989),.067,'EDEBDD',7)
  box((0,1.805),.494,1.166,7.9,.133,'CED9D6')
def road_details():
 for ps in [(-1,1)]:
  for s in ps:
   for i in range(6):
    p=ax(10.71*s,-14.57-i*12.73)
    inst('园灯','08 小品','广场园灯',p,.14,A)
   for i in range(4):inst('木长凳','08 小品','广场长凳',ax(11.7*s,-34.87-i*11.11),.14,A+pi/2*s)
   for i in range(5):
    y=-49+22.78*i
    if s<0 and -6<y<20:continue
    if s>0 and 12<y<27:continue
    inst('园灯','08 小品','主场园灯',tr(47.554*s,y),.12,at)
 for name,ps,w in roads:
  g=LineString(ps)
  for k,m in enumerate(np.arange(8.45,g.length,24.1)):
   p=g.interpolate(m).coords[0];q=g.interpolate(m+1).coords[0];a=angle(p,q)
   if k%2==1:a+=pi
   pt=loc(p,a,0,-w/2-.85)
   if (abs(pt[1]-90.6)<11 and (abs(pt[0]-HONGHU_X)<15)) or abs(pt[0]+72)<6 or dist(pt,ax(0,-120))<13.5:continue
   inst('路灯','08 小品','环道路灯',pt,.089,a)
 for a,b in [((-150,-36),(-41,-25)),((-43,10),(-45,60)),((-106,69),(-59,65)),((129,38),(133,70)),((6,8),(2,53)),((9,-96),(29,-124)),((129,-87),(143,-84)),((-143,-3),(-121,-1))]:
  for p in along(a,b,ceil(dist(a,b)/15)):
   # The middle fixture used to stand in front of the four plaza characters.
   if dist(p,(19,-110))<1.5:continue
   inst('园灯','08 小品','步道园灯',p,.12,angle(a,b))
 # 校园南门与围墙，步道留口
 with group('08 小品','校界围栏与南门'):
  gaps=union_all([rect(-129.7,76,-98.73,82),rect(-125.2,97,-100.6,104),rect(38,76,134.812,82)])
  for poly in [main,south,west]:
   ps=list(poly.buffer(-.7,join_style=2).exterior.coords)
   for p,q in zip(ps,ps[1:]):
    if (p[1]+q[1])*.5<-112 and (p[0]+q[0])*.5>72:continue
    cut=LineString([p,q]).difference(gaps)
    for segment in getattr(cut,'geoms',[cut]):
     if segment.length<.02:continue
     p,q=segment.coords[0],segment.coords[-1]
     n=ceil(dist(p,q)/4.75)
     for j in range(n):
      u,v=mix(p,q,j/n),mix(p,q,(j+1)/n)
      if min([dist(mix(u,v),c) for c in [(-114,80),(-43,78),(-72,79),(-73,100),(-171,-47),(-148,-43),(38,78)]])<6:continue
      strip(u,v,.284,.075,.523,'B8AE9D')
      box(u,.436,.435,.063,1.987,'DDCFB3',angle(p,q))
      box(u,.507,.521,1.973,.15,'EEDFC2',angle(p,q))
      for z in [.87,1.771]:strip(u,v,.075,z,.083,'607168')
      for m in range(7):panel(mix(u,v,(m+.5)/7),angle(u,v),.061,.595,1.206,'596965')
  from south_gate import both_gates
  both_gates()
def plaza_art():
 # 知行广场“最美石门”立体字装置
 c=(10.62,-109.36);a=1.365
 def L(x,y):return loc(c,a,x,y)
 box(c,12.751,2.864,.124,.469,'EDE5D7',a)
 slab(c,12.25,2.51,.611,'618442',a)
 for j in range(38):
  p=L((j-18.5)*.301,R(.36,1.05))
  egg(flat(p,.81),.289,.342,.41,pick(['96AD47','A23C3B','74924B']),6,3,.115)
 for s,txt,en in [(1,'最美','ZUIMEI'),(-1,'石门','SHIMEN')]:
  x=2.85*s
  for u in [-1,1]:box(L(x+u*1.361,.174),.228,.612,.58,3.472,'BE2E20',a)
  box(L(x,.154),3.031,.64,3.916,.244,'C53226',a)
  box(L(x-.844,.166),1.186,.627,2.563,1.434,'BA271C',a)
  sign(en,L(x,-.16),a,4.442,.45,'B62F25',1.097,bold=True)
  sign(txt[0],L(x+1.28,-.833),a,1.844,2.46,'20282A',bold=True)
  sign(txt[1],L(x-1.12,-.836),a,1.593,1.881,'DF8D22',bold=True)
 feature('知行广场',c,4.761,'景观','田径场东侧的「最美石门」装置。',35,78,16,2)
def stones():
 # To the side of the teaching entrance, leaving its steps unobstructed.
 a=angle((33.92,-115.29),(82.49,-105.52))
 c=loc((58.205,-110.405),a,-13.29,-11.34)
 def L(x,y):return loc(c,a,x,y)
 occupy(block(c,8.69,3.17,a),'构筑物')
 box(c,8.69,3.17,.136,.26,'B4A38D',a)
 slab(c,8.43,3.07,.401,'7DA259',a)
 # 校训石的前端用多边形切出平整的题字面
 shape=[(-3.4,.55),(-3.162,1.24),(-3.287,2.384),(-2.603,2.612),(.178,2.634),(.821,2.962),(2.31,2.86),(2.48,2.623),(2.63,1.255),(2.79,.55)]
 for tri in tris(Polygon(shape)):
  face([flat(L(x,-.733),z) for x,z in tri],'AA6551')
 for i in range(len(shape)):
  u,v=shape[i-1],shape[i]
  quad(flat(L(u[0],-.733),u[1]),flat(L(v[0],-.733),v[1]),flat(L(v[0]*.934,1.12),v[1]*.844),flat(L(u[0]*.934,1.12),u[1]*.844),'9E5B49')
 for tri in tris(Polygon(shape)):
  face([flat(L(x*.934,1.12),z*.844) for x,z in tri[::-1]],'A15F4E')
 for j in range(5):
  egg(flat(L(3.006,(j-2)*.327),.88+.23*(j%3)),.842,.681,1.037,'A3624B',6,4,.138)
 sign('校 训',L(1.427,-.781),a,2.407,.497,'F2E3BC',1.091,bold=True)
 for j,t in enumerate(['任重道远','毋忘奋斗']):sign(t,L(-.225,-.779),a,1.762-.632*j,.446,'F3E3C0',1.37,bold=True)
 for i in range(22):
  p=L(-3.84+.362*i,-1.155)
  egg(flat(p,.536),.196,.159,.159,'697736',7,3,.183,mat='树冠')
  planter(p,.682,'桃红',i,.824)
 feature('校训石',c,2.884,'景观','天佑楼教学楼正门旁的赭红色景石，刻有「任重道远，毋忘奋斗」。',14,12,13,1)
def greenery():
 # 保留建筑边界余量；主树与灌丛都不种入路面
 # 给球场边线、南区篮架、庭院和主桥两端留出净空
 play=union_all([g for n,t,g in FOOTPRINTS if t in ['球场','运动场']])
 obstacles=union_all(SKIP+[play.buffer(2.83,quad_segs=3),rect(-165,148,-62,262),
                         rect(69,-66,86,-50),rect(102,-15,142,-3),rect(98,-3,110,29),
                         block(ax(0,-18),22.1,19,A)])
 bigger=campus.buffer(-1.29).difference(obstacles.buffer(1.17,quad_segs=3))
 small=campus.buffer(-.47).difference(obstacles.buffer(.33,quad_segs=3))
 prepare(bigger);prepare(small)
 placed=[(Point(p),3.4) for proto,layer,name,p,*_ in INST if proto.startswith('香樟') or proto=='木棉']
 from collections import defaultdict
 grid=defaultdict(list)
 def cell(p):return floor(p[0]/7),floor(p[1]/7)
 def addp(p,r):grid[cell(p)].append((p,r))
 for p,w in placed:addp((p.x,p.y),w)
 def ok(p,r):
  x,y=cell(p)
  for i in [x-1,x,x+1]:
   for j in [y-1,y,y+1]:
    if any(dist(p,q)<(r+rr)*.833 for q,rr in grid[i,j]):return False
  return True
 def plant(p,s,typ=None,force=False):
  if not force and (not bigger.contains(Point(p)) or not ok(p,3.86*s)):return False
  addp(p,3.86*s)
  flag=typ or ('木棉' if R(0,1)<.038 else '香樟'+str(random.randrange(5)))
  inst(flag,'09 植被','校园乔木',p,.048,R(-pi,pi),(s,s*R(.86,1.049),s*R(.896,1.16)))
  return True
 for u,v,k in [((-112,-211),(-123,-151),9),((-119,-144),(-135,-59),11),((-74,-237),(46,-271),18),((-118,-30),(-56,-21),11),
 ((-150,67),(-147,36),5),((-23,72),(51,73),12),((45,44),(49,-4),6),((52,-111),(103,-126),7),((112,-25),(171,-63),9),
 ((-167,133),(-168,263),18),((-156,289),(-75,291),14),((-205,-159),(-209,-54),16),((127,19),(128,65),6),
 ((170,70),(202,-49),21),((30,-127),(-4,-87),9),((30,-175),(17,-101),11),((-91,1),(-51,5),6)]:
  for x,y in along(u,v,k):plant((x+R(-1.15,1.15),y+R(-1.27,1.27)),R(.72,1.081))
 # 北环路行道树
 for s in [-1,1]:
  for j in range(12):
   p=ax(s*(13.41+j*6.83),-105.72)
   if (j==0 or j>=7) and p[1]>-284 and p[0]<216 and not obstacles.contains(Point(p)):plant(p,R(.827,1.09),force=True)
 for _ in range(16600):
  p=(R(-214.41,224.88),R(-287.91,295.36))
  if not bigger.contains(Point(p)):continue
  if -95<p[0]<14 and -240<p[1]<-57 and R(0,1)<.24:continue
  plant(p,R(.549,1.125))
 for _ in range(13048):
  p=(R(-214.41,224.88),R(-287.91,295.36))
  if not small.contains(Point(p)):continue
  s=R(.487,1.08)
  if not ok(p,1.192*s):continue
  typ=pick([0,0,0,1,1,2,3]);addp(p,1.192*s)
  inst('灌丛'+str(typ),'09 植被','花灌木',p,.071,R(-pi,pi),s)
def extras():
 # 长湾边附属用房与配电房，导览图定位
 for nm,p,w,d,a in [('仓库',(211.47,-144.4),8.4,11.7,A),('东侧电房',(180.15,-92.33),10.33,8.83,.54),('生活区电房',(-84.14,-33.36),6.73,5.11,.15),('宿园',(21.45,71.9),15.08,6.041,.04)]:
  with group('04 宿舍与生活',nm):
   occupy(block(p,w,d,a),'附属用房')
   WINGS.append(dict(name=nm,center=p,angle=a,width=max(w,d),depth=min(w,d),levels=1,height=3.7,side=1,style='service',stilt=False))
   if d>w:WINGS[-1]['angle']+=pi/2
   feature(nm,p,4.2,'生活','附属用房，外廓按导览图估计。室内为用途示意。',27,round(degrees(a)),16,2)
   box(p,w,d,.121,3.73,'E6DDC2',a)
   box(p,w+.53,d+.52,3.83,.317,'A2AC9A',a)
   panel(loc(p,a,0,-d/2-.032),a,w*.491,.19,2.81,'748486')
   for i in range(2):panel(loc(p,a+pi,(-1)**i*w*.218,-d/2-.04),a,w*.264,1.731,1.17,'5F797B')
def trim_canopies():
 # Match each tree's actual horizontal hull, instead of testing a single trunk point.
 from shapely import MultiPoint
 # Some internal wings (glass lobbies, gatehouses, annexes) are defined
 # by the floor schedule as well as, or instead of, the outer footprint.
 interiors=[block(w['center'],w['width'],w['depth'],w['angle']) for w in WINGS]
 # Keep bushes off the apron and leave a clear view of the full sculpture
 # from the approach, including its name on the front of the plinth.
 views=[]
 for monument in FEATURES:
  if monument['category']!='人像':continue
  x,h,y=monument['position']
  a=radians(monument['bearing'])
  end=loc((x,y),a,0,-monument['distance']*1.42)
  views.append(geoline([(x,y),end],3.53 if h>3 else 2.59,rounded=True))
 views.append(geoline([(176.43,-72.08),(190.67,-64.76)],4.07,rounded=True))
 views.append(geoline([ax(27,-50),ax(3,-51)],6.73,rounded=True))
 views.append(geoline([ax(-25,-61),ax(-8,-61)],5.16,rounded=True))
 views.append(geoline([ax(23.1,-17.8),ax(14,-12)],5.63,rounded=True))
 views.append(geoline([(47.4,-124.1),(49.4,-137.3)],6.14,rounded=True))
 views.extend([block((-114.067,66.369),12.131,38.595),block((-114.8,79.387),30.876,8.393),
   block((HONGHU_X,100.828),23.6,9.11),block((HONGHU_X,115.167),9.578,27.345),block((-114.126,38.374),13.941,23.58)])
 views.extend([block((-20.467,-68.52),11.327,4.67,.29),block((-63.11,-45.15),3.47,22.544,.177),
               block((85.3,80.36),93.46,3.07),block(tr(51.3,20.15),9.7,15.8,at)])
 views.append(Polygon([(138.72,-96.627),(147.657,-103.9),(150.32,-92.624)]).buffer(4.46))
 hard=union_all(interiors+views+[g for n,t,g in FOOTPRINTS if t in ['建筑','附属用房','连廊','凉亭','构筑物','纪念像']]+[
   geoline([(76,-63),(102,-4.3),(104,35)],8.5),geoline([(102,-15),(118,-10.5),(136,-19)],12.8),
   geoline([(-72.5,56),(-73.1,117)],5.33),geoline([(-142.19,-52.14),(-143,-39),(-181,-47)],5.36)])
 hard=hard.buffer(.32,quad_segs=2)
 prepare(hard)
 hulls={}
 for (layer,name),mats in GROUPS.items():
  if layer=='预制':
   hulls[name]=MultiPoint([(p[0],p[1]) for rows in mats.values() for p in rows[0]]).convex_hull
 kept=[];pruned=0
 for proto,layer,name,p,z,a,s in INST:
  if layer!='09 植被' or name=='滴水园中心树' or proto.startswith(('庭院','花床')):kept.append((proto,layer,name,p,z,a,s));continue
  u,v=direction(a)
  def canopy(k):
   return affinity.affine_transform(hulls[proto],[u*s[0]*k,-v*s[1]*k,v*s[0]*k,u*s[1]*k,*p])
  if hard.intersects(canopy(1)):
   pruned+=1
   for k in [.88,.75,.61,.49,.41,.34]:
    if not hard.intersects(canopy(k)):
     s=(s[0]*k,s[1]*k,s[2]*(.64+.36*k));break
   else:continue
  kept.append((proto,layer,name,p,z,a,s))
 print('Constrained crowns',pruned,'removed',len(INST)-len(kept))
 INST[:]=kept
def landscape():
 cultivars()
 for j,col in enumerate(['518448','51813E','769B4A','427451','50865A']):canopy(j,col)
 canopy(0,'9A803F',True);palm();palm(True);props()
 with group('08 小品','知行广场 · 最美石门'):plaza_art()
 with group('08 小品','校训石与景石'):stones()
 from gardens import rainwalk,english_corner
 rainwalk();english_corner()
 extras();road_details()
