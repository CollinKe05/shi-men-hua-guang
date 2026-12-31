"""北区办公、体艺、实验和红砖教学组群。"""
from architecture import *
def hall():
 c=ax(-70.5,-16.2);a=A+.04
 def L(x=0,y=0):return loc(c,a,x,y)
 def B(x,y,w,d,z,h,col):box(L(x,y),w,d,z,h,col,a)
 occupy(block(c,60,30.6,a),'建筑')
 # 大跨屋盖与双层运动空间
 box(c,59.8,30.6,.14,14.7,'D68C70',a,'灰泥')
 B(0,0,60.18,30.83,.1,.65,'A06A58')
 for s in (-1,1):
  aa=a+(pi if s>0 else 0)
  for j in range(15):
   x=(j-7)*3.862
   window(L(x,s*15.30),aa,2.97,2.15,3.22,'5B8785',CREAM,3,True)
   window(L(x,s*15.30),aa,3.11,9.14,2.24,'668580','E3B897',3,False)
   if j%3==0:B(x-1.896,s*15.405,.338,.45,.12,14.62,'E9AD8B')
  B(0,s*15.45,60.36,.56,7.027,.34,'F0CBA6')
  B(0,s*15.43,60.36,.47,12.87,.22,CREAM)
  if s<0:
   for k in range(7):
    window(L(-29.906,k*3.88-11.64),a-pi/2,3,2.86,3.5,'5C7774',CREAM)
    window(L(-29.906,k*3.88-11.64),a-pi/2,3,9.16,2.53,'506663',CREAM)
 B(0,0,60.5,31.27,14.71,.471,CREAM)
 B(0,0,60.1,30.9,15.13,.387,'DE9C7A')
 slab(c,59.14,30.11,15.528,'ACA698',a)
 rail(corners(c,59.65,30.46,a),.44,15.51,.51,'EBC4A5',True)
 for j in range(1,14):slab(L(j*4.205-29.4,0),.07,29.7,15.537,'978F84',a)
 # 入口侧柱廊和钢架雨棚
 B(30.05,0,.46,30.16,1.1,11.53,'EDC2A1')
 for y in [-10,-5,0,5,10]:door(L(30.29,y),a+pi/2,4.41,.35,4.63)
 for y in range(-14,15,4):B(34.56,y,.618,.618,.13,10.4,'E3B499')
 for k in [5.1,10.33]:B(32.3,0,5.49,29.38,k,.51,CREAM)
 for j in range(10):
  B(32.2,3*j-13.5,5.73,.217,11.17,.35,'F6DBBB')
 B(35.01,0,.456,29.54,10.572,1.355,'D68E76')
 sign('冯志强体艺楼',L(35.25,0),a+pi/2,11.283,.918,'553D33',1.7)
 for j in [-1,1]:B(32,j*14.5,5.97,.29,10.65,.977,CREAM)
 stairs(L(34.99,0),a+pi/2,24.17,2,.125,.47)
 feature('冯志强体艺楼',c,16.45,'教学','大跨体育馆，位置和屋面轮廓依地图与航拍。可分层查看泳池和带有舞台的球馆。',103,235,28,1)
def office():
 c=ax(-51,-61.4);a=A+.033
 def L(x,y):return loc(c,a,x,y)
 def B(x,y,w,d,z,h,col):box(L(x,y),w,d,z,h,col,a)
 h=3.83
 for s in [-1,1]:
  bar(L(0,s*15.38),a,51.3,10.66,4,'admin',H=h,corr=-s,ends=True,air=False,plant=False)
  bar(L(s*19.95,0),a+pi/2,20.31,11.4,4,'admin',H=h,corr=s,ends=False,air=False,plant=False)
  for y in [-15.71,15.71]:tower(L(s*22.6,y),a,5.91,9.33,18.03,'admin',rows=4,grooves=False)
  B(s*16.19,1,3.14,30,15.5,.86,'EAC8A8')
  for j in range(11):B(s*16.44,(j-5)*2.87,4.11,.211,16.35,.262,CREAM)
  B(s*18.32,0,.227,30.61,16.28,.31,CREAM)
  B(s*14.54,0,.268,30.6,16.28,.33,CREAM)
 # 中部升高的玻璃厅及弧面采光顶
 occupy(block(c,27.9,20.21,a),'建筑')
 B(0,0,27.9,20.21,.11,15.18,'B8B49F')
 for j in range(14):
  u=pi*(j/14-.5);v=pi*((j+1)/14-.5)
  def pt(t,y):return flat(L(14.35*sin(t),y),15.62+3.23*cos(t))
  quad(pt(u,-12),pt(v,-12),pt(v,12),pt(u,12),'99B1AF','玻璃')
  tube(pt(u,-12),pt(u,12),.072,CREAM,5)
  for y in range(-12,13,3):tube(pt(u,y),pt(v,y),.066,'DEE3D0',5)
 for s in [-1,1]:
  B(0,s*15.2,26.7,9.12,15.5,4.48,'DF977A')
  window(L(0,s*19.76),a+(pi if s>0 else 0),21.8,16.37,2.92,'609691',CREAM,10)
  B(0,s*15.19,27.224,9.49,19.83,.369,CREAM)
  B(0,s*15.18,26.445,8.82,20.15,.147,'AAA999')
  for x in [-13.19,13.19]:B(x,15.38*s,2.8,10.1,15.44,5.85,'CF8267')
 # 面向广场的一翼
 for j in range(-3,4):B(27,j*3.29,.477,.45,.14,11.55,'E6A283')
 B(26.51,0,2.21,21.23,11.56,.37,CREAM)
 B(26.97,0,1.288,16.42,11.86,2.56,'E2B595')
 sign('办公楼',L(27.649,0),a+pi/2,13.11,1.36,'804434',1.88)
 B(26.73,0,2,21.34,14.37,.36,CREAM)
 for k in [-1,0,1]:door(L(25.68,k*3.35),a+pi/2,3.03,.27,3.41)
 # 与体艺楼之间的连廊
 segment(ax(-70,-41),ax(-49,-40.3),5.45,3,'admin',H=3.85,corr=1,ends=False,plant=False,air=False)
 feature('办公楼',c,21.66,'教学','位于广场西北，中央天窗和屋顶平台依据卫星俯视和航拍恢复。',96,81,34,1)
def science():
 c=ax(66.4,-49.4);a=A+.029
 def L(x,y):return loc(c,a,x,y)
 def B(x,y,w,d,z,h,col):box(L(x,y),w,d,z,h,col,a)
 H=3.81;h=6*H+.14
 for s in [-1,1]:
  bar(L(0,s*19.78),a,78.2,13.19,6,'science',H=H,corr=-s,plant=False,air=True,solar=2 if s>0 else 0)
  bar(L(s*31.98,0),a+pi/2,26.31,14.17,6,'science',H=H,corr=-s,ends=False,plant=False,solar=2 if s>0 else 0)
  for t in [-1,1]:
   tower(L(s*36.59,t*20.59),a,5.66,12.92,h+2.36,'science',rows=6,grooves=False)
   for j in range(6):
    window(L(s*39.43,t*20.59),a+s*pi/2,2.43,.96+H*j,2.05,'607D79','E6C7A5',3)
   B(s*36.63,t*20.62,6.07,13.34,h+2.63,.268,'EFBD98')
  # 两侧开敞外廊
  for y in [-11.9,-6.73,-2.76,2.76,6.73,11.9]:
   B(40.69*s,y,.55,.55,.14,h,'DB9476')
  for j in range(1,7):
   B(39.92*s,0,2.56,27.15,j*H-.188,.418,CREAM)
   B(40.85*s,0,.26,26.69,j*H+.23,.79,'F3D6B5')
   B(40.96*s,0,.101,26.8,j*H+1.04,.115,'C7A688')
  for j in range(-5,6):
   xx=j*5.7;B(xx,s*26.63,.452,.598,.14,h,'CF8062')
   if j%2==0:B(xx,s*26.89,.153,.191,.16,h,'F6DBAC')
  for j in range(11):arch(L((j-5)*5.7,s*26.47),a,5.45,.79,2.51,1.22,'C57D5C')
  B(0,26.92*s,64.75,.56,3.858,.42,'EFBB95')
  # The two slim rooftop ribs seen from the lake are separate from the
  # axial entrance. They bear no lettering.
  for y in (23.18*s,24.71*s):
   xs=np.linspace(-33.18,33.18,29)
   def crown_z(x):return h+1.24+3.315*(1-(x/33.18)**2)
   for u,v in zip(xs,xs[1:]):
    span=[flat(L(x,y+dy),crown_z(x)) for x,dy in [(u,-.216),(v,-.216),(v,.216),(u,.216)]]
    top=[(i,j,k+.534) for i,j,k in span]
    face(top,CREAM);face(span[::-1],CREAM)
    for i in (1,3):quad(span[i-1],span[i],top[i],top[i-1],'F2CEAC')
   for x in xs[::4]:B(x,y,.418,.42,h+.35,crown_z(x)-h-.35,'EFCAAA')
 # The portico faces the central avenue, opposite the administration
 # building. Its curved lintel is clear of the open access gallery.
 def crown(y):return 13.68+1.26*cos(y*pi/23.6)
 def outside(y):return -42.02-1.28*cos(y*pi/23.6)
 for y in [-10.82,-5.63,5.63,10.82]:
  x=outside(y)
  for w,z,t,col in [(1.09,.113,.41,'B59D84'),(.811,.523,11.13,'B7624A'),(.98,11.653,.285,'F2D3A8')]:
   B(x,y,w,.867,z,t,col)
  B(x-.425,y,.082,.388,.525,11.09,'E9A485')
 for j in range(28):
  u,v=[-11.8+.84285714*t for t in (j,j+1)]
  for off,z0,z1,color in [(-.11,11.84,12.14,'FDE4C1'),(.0,12.14,None,'C86E52'),(-.09,None,0,'FAE7C9')]:
   def edge(y):
    low=crown(y) if z0 is None else z0
    high=crown(y)+.285 if z1==0 else crown(y) if z1 is None else z1
    x=outside(y)+off-.47
    return [flat(L(k,y),z) for k,z in [(x,low),(x,high),(x+.797,high),(x+.797,low)]]
   p,q=edge(u),edge(v)
   for k in range(4):quad(p[k-1],q[k-1],q[k],p[k],color)
   if j==0:face(p,color)
   if j==27:face(q[::-1],color)
 for i,ch in enumerate('科学楼'):
  y=(i-1)*3.13
  sign(ch,L(outside(y)-.535,y),a-pi/2-atan(.17*sin(y*pi/23.6)),13.46,1.79,'FFE0A1',bold=True)
 for j in range(-5,6):
  y=j*2.1
  B((outside(y)-40.97)/2,y,-outside(y)-40.97,.243,11.693,.253,'E7B590')
 # Thin canopy above the opening, with no centre post through the path.
 B(-42.56,0,3.1,8.06,3.625,.238,'F5D6AE')
 B(-44.06,0,.18,8.23,3.617,.33,'995941')
 # 内庭草坪、弯路和花木
 g=block(L(0,0),49.87,26.28,a)
 plane(g,.147,'C8CCB6')
 plane(g.buffer(-2.44),.158,'A2B86C','草地')
 for s in [-1,1]:
  plane(geoline([L(-23,2*s),L(-9,-6*s),L(2,0),L(10,6*s),L(22,-s*2)],1.65,5,True),.17,'E3D7C0')
  for i in range(4):
   inst('香樟'+str(i),'09 植被','科学楼内庭',L(s*(6+i*4.45),(-1)**i*7.18),.16,R(-3,3),R(.42,.67))
 occupy(g)
 feature('科学楼',c,26.18,'教学','围合式实验楼，弧形门楣朝向七彩广场的中轴，与办公楼相对。',140,319,31,0)

def schoolmark(p,a,z):
 # 2026 招生片 04:16.6，四列红砖肋、两道菱形框与青绿色校徽。
 white='F1EDDE';green='06683F';red='97463E'
 def C(x,y):return loc(p,a,x,y)
 # The brick lantern is wholly supported by the slab. No second opaque
 # stair tower extends through the gallery underneath it.
 box(p,5.66,5.66,z,.173,'E8D7BA',a,'石材')
 box(p,4.84,4.84,z+.173,2.37,'385C63',a,'玻璃')
 for i in range(4):
  faceAngle=a+i*pi/2
  def P(x,y):return loc(p,faceAngle,-x,-y)
  def V(x,t,d=2.624):return flat(P(x,d),z+t)
  for x in [-2.455,-.823,.823]:
   w=.394 if x<-2 else .339
   box(P(x,2.455),w,.394,z+.173,3.018,red,faceAngle,'红砖')
   box(P(x,2.455),w,.394,z+3.191,(5.365 if x<-2 else 4.707),white,faceAngle)
  for t,w,col in [(2.48,.23,red),(3.16,.16,white),(3.71,.119,white),(4.159,.14,white),(5.25,.223,white),(6.74,.092,white)]:
   box(P(0,2.455),4.855,.214,z+t,w,col,faceAngle)
  for x in [-1.64,0,1.64]:
   corners4=[V(x+u,v+4.78,2.477) for u,v in [(0,.434),(.418,0),(0,-.434),(-.418,0),(0,.434)]]
   wire(corners4,.09,white,4)
  contour=[(-2.586,8.337),(-1.276,8.337),(0,8.884),(1.276,8.337),(2.586,8.337)]
  for (u,h),(v,t) in zip(contour,contour[1:]):
   x,y=[V(u,h,k) for k in (2.277,2.65)]
   f,g=[V(v,t,k) for k in (2.277,2.65)]
   xx,yy,ff,gg=[(k,l,m+.346) for k,l,m in [x,y,f,g]]
   for points in [(x,f,g,y),(xx,yy,gg,ff),(x,xx,ff,f),(y,g,gg,yy)]:face(points,white)
  box(P(0,2.457),.13,.196,z+7.665,1.24,white,faceAngle)
  # One medallion and two green shapes, spaced from the lattice behind it.
  def stamp(poly,off,color):
   for tri in tris(poly):face([V(x,t,off) for x,t in tri],color)
  medallion=Point(0,6.834).buffer(1.414,quad_segs=12)
  stamp(medallion,2.666,white)
  stamp(Polygon([(-1.193,6.432),(-.578,7.344),(0,6.898),(.635,7.29),(1.184,6.397),(.443,6.651),(0,5.669),(-.433,6.661)]),2.694,green)
  disc=Point(0,7.559).buffer(.479,quad_segs=10)
  for upper in (True,False):
   cut=union_all([rect(-.56,7.559,0,7.682),rect(-.05,7.451,.54,7.559)])
   part=disc.difference(cut).intersection(rect(-1,7.559,1,8.18) if upper else rect(-1,6.98,1,7.559))
   stamp(part,2.701,green)
 cyl(C(-2.447,-2.442),.022,z+8.683,1.817,'78766D',7,.008,mat='金属')
 feature('校徽塔',p,z+8.22,'地标','文叙楼屋顶的红砖立柱、白色菱格和四面绿色校徽。',35,321,9,1)

def teaching_roof(wings,connections):
 # The eaves, parapets and connector covers share a single planar partition.
 # A perimeter wall across the staggered join used to cut through its neighbour.
 names=('天佑楼','文叙楼')
 roof={}
 for n in names:
  parts=[block(w['center'],w['width'],w['depth'],w['angle']) for w in WINGS if w['name']==n]
  roof[n]=union_all(parts).buffer(.244,join_style=2)
 assert roof[names[0]].distance(roof[names[1]])>3.5
 z=wings['文叙楼',0].E(8)-.22
 # Retain the separate lift penthouses, trim parapets around them.
 obstacles=union_all([block(c,w+.22,d+.22,a) for c,w,d,a in [
   ((80.82,-111.71),6.93,15.25,.236),((35.514,-115.366),5.85,14.4,.201),
   ((91.65,-73.49),5.77,18.61,.124)]])
 with group('11 屋面与顶棚','教学楼 · 咬合屋面'):
  plates=union_all([*roof.values(),*connections])
  main=plates.difference(obstacles.buffer(-.11,join_style=2))
  solid(main,z,.324,CREAM)
  finish=main.buffer(-.228,join_style=2)
  plane(finish,z+.329,'BCB6AC','石材')
  parapets=plates.buffer(-.09,join_style=2).difference(plates.buffer(-.282,join_style=2)).difference(obstacles)
  solid(parapets,z+.324,.586,'E3D6C2')
  solid(parapets.buffer(.026,join_style=2),z+.91,.093,'FFF5E4')
  # Anchor the emblem inside the north end of the east wing, well clear
  # of the shared connector roof and its parapet.
  east=wings['文叙楼',0]
  p=east.P(-east.W+4.396,-.209)
  a=east.a-pi/2
  seat=block(p,5.66,5.66,a)
  assert finish.contains(seat) and seat.distance(union_all(connections))>1.
 with group('03 教学与行政','校徽塔'):
  schoolmark(p,a,z+.329)
  # North wall plaque, above the through-passage.
  box(east.P(-east.W-.08,-3.08),.16,2.641,8.76,15.66,'9A413A',east.a,'红砖')
  sign('文叙楼',east.P(-east.W-.186,-3.08),a,18.87,1.313,CREAM,1.642,True)

def academic():
 for nm,f in [('办公楼',office),('冯志强体艺楼',hall),('科学楼',science)]:
  with group('03 教学与行政',nm):f()
 H=3.62
 def red(p,q,d=13.16,levels=7,corr=1,stilt=True,ends=True):
  return segment(p,q,d,levels,'red',H=H,corr=corr,pilotis=stilt,ends=ends,air=False,plant=False,roof=levels!=7)
 with group('03 教学与行政','天佑楼'):
  p=(33.92,-115.29);q=(82.49,-105.52)
  h=red(p,q,13.35,7,1,False,False)
  # 广州日报 2023 年揭幕照片中的无窗砖墙、右侧回转墙和石沿。
  segment((79,-120.25),(112.15,-109.98),13.5,7,'red',H=H,corr=1,ends=False,air=False,
          plant=False,roof=False,blank={(-1,f,b) for b in (5,6) for f in (0,1)})
  def niche(x,y):return loc((106.68,-120.43),.3,x,y)
  box(niche(-1.62,.18),.322,2.886,.033,2*H+.097,'B14E42',.3,'红砖')
  box(niche(.06,.205),3.03,2.56,.037,.088,'8D805E',.3,'泥土')
  box(niche(1.632,.197),.123,2.585,.045,.122,'C6C1B5',.3,'石材')
  for xx in (-1.306,1.29):
   box(niche(xx,-1.053),.415,.116,.045,.122,'C6C1B5',.3,'石材')
  tower((80.82,-111.71),.236,6.93,15.25,h+2.77,'red','天佑楼',-1,7,grooves=False)
  tower((35.514,-115.366),.201,5.85,14.4,h+1.67,'red',rows=7,grooves=False)
  # 柱廊前教学楼题匾及砖红入口雨棚
  a=angle(p,q);c=mix(p,q,.49)
  def L(x,y):return loc(c,a,x,y-6.673)
  box(L(0,-.83),14.7,1.72,.16,3.64,'833F37',a)
  for x in [-4.4,4.4]:door(L(x,-1.72),a,3.92,.638,3.1,'273937','A56046')
  for s in (-1,1):
   box(L(s*1.933,-1.767),.112,.179,.634,2.83,'754636',a,'木材')
  box(L(0,-1.767),3.971,.165,3.432,.129,'724534',a,'木材')
  box(L(0,-1.14),16.1,2.53,3.55,3.7,'9D483A',a)
  for s in [-1,1]:
   box(L(6.77*s,-1.14),2.57,2.51,2.84,1.01,'9D483A',a)
   box(L(6.71*s,-1.64),.82,.66,.49,3.24,'A9503B',a)
  stairs(L(0,-1.8),a,15.5,4,.131,.399,.121,'6C6F6C')
  box(L(0,-2.418),5.77,.189,4.29,2.232,'ECE4D4',a)
  sign('樓學教',L(0,-2.55),a,5.4,1.233,'312F2B',1.33)
  for j in range(-5,6):box(L(j*4.384,-.097),.29,.45,7.24,h-7.22,'EEE5D5',a)
  for j in range(2,7):
   for k in range(3):box(L(0,-.459),44.12,.119,.33+H*j+k*.235,.084,'C27B61',a)
  feature('天佑楼',(62.03,-110),26.73,'教学','红砖教学组团北翼，两段错动的长楼与教学楼题匾。',94,343,27,1)
 with group('03 教学与行政','有为楼'):
  red((28.53,-91.63),(60.77,-74.64),12.03,6,-1,True,False)
  red((58.8,-73.98),(73.54,-68.29),13.96,6,-1,True,False)
  tower((31.01,-90.1),.48,5.45,11.95,24.39,'red','有为楼',1,6,grooves=False)
  for x,y,a in [(44,-83.4,.48),(55,-77.8,.48),(66.76,-70.96,.366)]:
   for j in range(1,6):
    for s in [-1,1]:box(loc((x,y),a,2.59*s,6.12 if x<65 else 7.035),.15,.36,H*j+.12,H,'D0806A',a)
  feature('有为楼',(51,-79.98),22.9,'教学','玉泉南侧的斜向教学翼，与天佑楼通过连廊衔接。',88,180,25,1)
 with group('03 教学与行政','文叙楼'):
  red((127,-117.36),(119.58,-71.57),15.58,7,1,True,False)
  red((88.21,-73.89),(117.56,-70.29),16.94,7,-1,True,False)
  # 面湖的阶梯形折角、悬挑窗带
  for j in range(3):
   x,y=116.38+4.42*j,-66.967-3.65*j
   box((x,y),7.6,10.13,H+.14,6*H,'B3564C',.15)
   box((x,y),8.13,10.65,7*H,.58,CREAM,.15)
   box((x,y),6.77,9.67,7*H+.57,.078,'B8AFA2',.15)
   box((x+1.6,y+3.66),.63,.63,.14,H,'B3564C',.15)
   for i in range(1,7):
    for a in (pi+.15,pi/2+.15):
     l=loc((x,y),a,0,-(5.07 if a>pi else 3.81))
     window(l,a,5.62,H*i+1,1.87,'485B61','9A6457',4,True)
  # The lift head and emblem are both built on the finished roof below.
  # Keep the gallery and the through-lobby free of an extra tower core.
  tower((91.65,-73.49),.124,5.77,18.61,26.88,'red',rows=7,grooves=False)
  for x in (99.24,107.63):
   box((x,-63.91+(x-99.24)*.13),.35,.57,3.66,21.69,CREAM,.13)
  feature('文叙楼',(118,-86),32.8,'教学','玉泉东翼，折向湖边的红砖立面、阶梯转角和楼顶白框校徽。',114,145,29,0)
