"""教学生活配套、宿舍、食堂和南区。"""
from architecture import *
def dorms():
 def dorm(name,desc,p,q,d=11.8,levels=7,corr=-1,style='dorm',tanks=0,solar=0,side=1,towers=True):
  a=angle(p,q);w=dist(p,q);c=mix(p,q)
  h=segment(p,q,d,levels,style,H=3.29,corr=corr,solar=solar,tanks=tanks,air=True,plant=not tanks)
  if name:feature(name,c,round(h+1.37,2),'生活',desc,max(70,round(w*1.61)),int(degrees(a)+(180 if corr>0 else 0)),26,2)
  if not towers:return h
  for k in range(max(1,int(w/25))):
   u=loc(c,a,(k+.5-.5*max(1,int(w/25)))*w/max(1,int(w/25)),corr*(d/2+.26))
   box(u,3.79,1.32,.133,h+1.28,'EDF0E6',a)
   v=loc(u,a,0,corr*.658)
   box(v,2.84,.105,.45,h+.88,'8AB6C8',a)
   for j in range(levels):
    window(loc(v,a,0,corr*.061),a+(pi if corr>0 else 0),2.03,1.13+3.29*j,1.53,GLASS,BONE,2,False,False)
   box(u,4.28,1.57,h+1.36,.29,'F4F0E2',a)
   # 有天窗的白色三角形小山墙
   for s in [-1,1]:
    r=[flat(loc(u,a,x,s*.81),z) for x,z in [(-2.11,h+1.59),(2.11,h+1.59),(0,h+2.95)]]
    face(r if s<0 else r[::-1],'CEE1DF')
    wire([r[0],r[2],r[1]],.122,'F4F2E2')
   if name and name[0].isdigit() and not k:sign(name.split('号')[0],loc(v,a,0,corr*.123),a+(pi if corr>0 else 0),h+.489,.926,'364F59',bold=True)
  return h
 with group('04 宿舍与生活','1 号楼 · 学生公寓'):
  h=dorm('1 号楼','主场西北侧宿舍，北端向东弯折。',(-113.56,-211.37),(-124.15,-152.43),tanks=6)
  for k,(p,q) in enumerate(zip([(-113.5,-211.35),(-111,-215.77),(-106,-218.13)],[(-111,-215.77),(-106,-218.13),(-98.6,-219.1)])):
   c=mix(p,q);a=angle(p,q)
   box(c,dist(p,q)+3.54,11.44,.13,h,'ECEBDD',a)
   box(c,dist(p,q)+3.87,11.85,h,.395,CREAM,a)
   occupy(block(c,dist(p,q),11.44,a),'建筑')
   for j in range(7):
    window(loc(c,a,0,5.73),a+pi,dist(p,q)*.76,1.01+3.29*j,1.61,GLASS,BONE,3)
    box(loc(c,a,0,5.77),dist(p,q)+2.81,.44,.13+3.29*j,.269,'9DBAC4',a)
 with group('04 宿舍与生活','2 号楼 · 学生公寓'):
  dorm('2 号楼','主场西侧，白色外廊与屋面水箱组。',(-112.86,-151.3),(-120.08,-113.66),11.12,tanks=5)
 with group('04 宿舍与生活','3 号楼 · 学生公寓'):
  dorm('3 号楼','主场西侧南段，向西通往跨中北路天桥。',(-130.52,-117.07),(-144.21,-48.56),12.81,tanks=7)
 with group('04 宿舍与生活','4 号楼 · 学生公寓'):
  dorm('4 号楼','主场南侧长条学生公寓，首层医务室等采用整体外壳表示。',(-126.28,-56.48),(-64.75,-45.46),12.17,tanks=6,solar=2)
  segment((-143.85,-52.65),(-122.8,-56.28),5.77,4,'student',H=3.29,corr=-1,pilotis=True,ends=False,plant=False)
 with group('04 宿舍与生活','学生宿舍 A'):
  dorm('学生宿舍 A','位于四号楼与国际课程中心之间。按屋顶分为主翼和两处折翼。',(-149.15,-26.21),(-86.77,-22.17),15.8,6,1,'student',4,2)
  dorm('','',(-141.74,-19.43),(-142.27,-6.24),14.68,6,-1,'student',0,2,towers=False)
  dorm('','',(-124.9,-19.05),(-125.43,-5.21),15.8,6,-1,'student',2,0,towers=False)
  segment((-136.6,-12.1),(-125.44,-11.48),5.02,5,'student',H=3.22,corr=1,ends=False,plant=False)
 with group('04 宿舍与生活','西区 · 高一宿舍区'):
  dorm('','',(-190.83,-129.76),(-197.04,-53.69),13.46,6,-1,'student',7,1)
  dorm('','',(-197.21,-130.19),(-168.09,-128.23),13.35,6,1,'student',2,1,towers=False)
  dorm('','',(-203.52,-55.02),(-177.61,-53.19),14.42,6,-1,'student',3,1,towers=False)
  feature('高一宿舍区',(-190.38,-92.7),21.9,'生活','中北路以西的 U 形宿舍和北侧球场。地图标注六层，通过跨路天桥连接主区。',150,66,31,0)
 with group('04 宿舍与生活','群英楼 · 教师公寓'):
  dorm('群英楼','宿舍 A 东侧的独立公寓，按导览图与屋顶推定。',(-80.54,-14.25),(-48.17,-14.44),13.46,6,1,'faculty',0,2,towers=False)
 with group('04 宿舍与生活','荟萃楼 · 教师公寓'):
  dorm('荟萃楼','四号楼东端，楼名按低分辨率导览图辨读，待核。',(-61.48,-44.83),(-29.39,-39.12),12.96,6,1,'faculty',0,2,towers=False)
 with group('04 宿舍与生活','8 号楼 · 教师宿舍'):
  dorm('8 号楼','中部休闲区北侧，尺度按卫星图估计。',(-16.54,-48.14),(22.94,-42.06),10.56,6,-1,'faculty',0,2,towers=False)
 for i,(c,w) in enumerate([((-15.44,-7.67),45.78),((-18.31,19.77),41.44),((-26.77,45.9),25.12),((35.41,-13.12),37.16)]):
  with group('04 宿舍与生活',str(10+i)+' 号楼 · 教师宿舍'):
   a=.165;h=dorm(str(10+i)+' 号楼','中部教师宿舍，图上可见平面位置，层高与背立面为推定值。',loc(c,a,-w/2),loc(c,a,w/2),12.56,6,1,'faculty',2,2,towers=False)
   for xx in [-1,1]:
    for t in range(1,6):
     p=loc(c,a,xx*w*.31,-6.67)
     box(p,4.212,1.03,t*3.29,.232,'F2EDDC',a)
     box(loc(p,a,0,-.48),4.277,.161,t*3.29+.22,.78,'ADBFC1',a)
 with group('04 宿舍与生活','精英楼 · 教师公寓'):
  dorm('精英楼','湖畔羽毛球场西侧的折角公寓，楼名按导览图辨读，待核。',(24.19,5.4),(50.12,9.33),12.55,7,-1,'ming',0,2,towers=False)
  dorm('','',(31.04,11.61),(27.47,35.3),13.31,7,-1,'ming',4,1,towers=False)
  # 停车棚
  p=(30.85,-2.87);a=.165
  box(p,32.32,4.23,2.76,.193,'9FACA8',a)
  for j in range(9):
   cyl(loc(p,a,-15.8+3.97*j),.092,.125,2.67,'666F6B',6)
  occupy(block(p,32.32,4.23,a))
 with group('04 宿舍与生活','国际课程中心'):
  c=(-143.15,53.45);a=-.032
  bar(c,a,27.73,10.72,5,'qiyuan',H=3.72,corr=1,solar=2,air=False)
  p=loc(c,a,0,6.02)
  box(p,17.51,1.65,3.85,1.92,'397989',a)
  sign('石门中学国际课程中心',loc(p,a,0,.852),a+pi,4.81,.873,CREAM,1.41,bold=True)
  feature('国际课程中心',c,19.72,'教学','西南角临近大门。地图标注五层，用途按校友日导览图更新。',64,182,25,1)
def qiyuan():
 c=(-80.61,36.08);a=-.036
 def L(x,y):return loc(c,a,x,y)
 def B(x,y,w,d,z,h,col):box(L(x,y),w,d,z,h,col,a)
 H=3.72
 for s in [-1,1]:
  bar(L(0,s*19.23),a,52.21,12.06,6,'qiyuan',H=H,corr=-s,plant=False,solar=2 if s<0 else 0,air=True)
  bar(L(s*20.488,0),a+pi/2,26.39,11.28,6,'qiyuan',H=H,corr=s,ends=False,plant=False)
  for t in (-1,1):
   tower(L(s*22.75,t*19.5),a,7.2,12.87,23.412,'qiyuan',rows=6,grooves=False)
 # 外凸弧廊，朝东，左右楼梯间
 for s in [-1,1]:
  B(26.38,13.51*s,2.63,5.83,.13,24.33,'E6DECA')
  for j,ch in enumerate('任重道远' if s>0 else '毋忘奋斗'):
   z=H*(4-j)+.45
   B(27.714,13.51*s,.139,4.78,z,2.466,'7DBBD6')
   sign(ch,L(27.831,13.51*s),a+pi/2,z+1.18,1.44,'F5EEDC')
 for j in range(1,7):
  z=j*H
  ps=[L(27.56+2.93*(1-(y/10.6)**2),y) for y in np.linspace(-10.6,10.6,18)]
  solid([L(25.7,-10.6),*ps,L(25.7,10.6)],z-.16,.34,'EEEBDA')
  rail(ps,.22,z+.12,.895,'77B4D2')
  fence(ps,z+1.015,.289,'C5C7B9',2.05,.029,1)
 for y in [-10.3,-5.27,0,5.27,10.3]:
  cyl(L(27.3+2.93*(1-(y/10.6)**2),y),.25,.125,H*6,'EFE8D5',12)
 for y in [-5.27,0,5.27]:door(L(26.12,y),a+pi/2,3.97,.473,3.07)
 stairs(L(30.72,0),a+pi/2,16.57,3,.117,.348)
 B(30.536,0,.4,8.41,7.311,1.81,'90C6D9')
 sign('启沅楼',L(30.769,0),a+pi/2,8.21,1.14,'263D4E',1.61)
 # 中庭弧形外廊和折返梯
 for j in range(1,6):
  z=H*j
  ps=[L(x,-12.83+1.541*(1-(x/6.1)**2)) for x in np.linspace(-6.1,6.1,17)]
  solid([L(-6.1,-13.36),L(6.1,-13.36),*ps[::-1]],z-.109,.361,'F8F3E6')
  rail(ps,.23,z+.19,.544,'F7EDDA')
  rail(ps,.25,z+.73,.279,'81BCD3')
  fence(ps,z+.995,.238,'8D9B97',1.7,.029,1)
 for j in range(5):
  for k in range(2):
   z=.193+j*H+k*H/2;sg=1 if not k else -1
   x=-13.493+k*1.348
   for i in range(11):
    y=3.211+sg*((i+.5)*.343-1.887)
    B(x,y,1.361,.353,z+i*H/22,.178,'D8D3C9')
   for s in [-1,1]:
    v=[flat(L(x+s*.647,3.211+sg*(i*3.773-1.887)),z+1.09+i*H/2) for i in [0,1]]
    tube(*v,.049,'897E6A',6)
    for u in range(6):
     pt=mix(*v,u/5);cyl(pt,.027,pt[2]-.99,1.01,'B9B0A0',5)
   B(-12.89,3.211+sg*2.55,3.03,1.391,z+H/2-.18,.246,'E1E0D2')
 feature('启沅楼',L(2,-19.38),24.46,'教学','六层蓝白围廊与弧形门厅，中庭有清泉鱼池。楼层取自地图，门厅方向与层高按影像推定。',112,81,33,0)

def dining():
 pts=orient(ways[1416528710][:-1]);g=Polygon(pts);H=4.28
 occupy(g,'建筑')
 solid(g.buffer(-.44,join_style=2),.13,H*5,'E6E4DD')
 for j in range(6):
  solid(g.buffer(.28,join_style=2) if j==5 else g.buffer(.095,join_style=2),.08+j*H,.39,'F3F0E8',bot=False)
 for p,q in zip(pts,pts[1:]+pts[:1]):
  w=dist(p,q)
  if w<2:continue
  a=angle(p,q);c=mix(p,q)
  front=c[1]<46.2
  def L(x,y):return loc(c,a,x,y)
  n=max(2,round(w/(1.41 if front else 4.27)))
  for j in range(5):
   z=.14+j*H
   if front:
    glass='6C878B' if j>=3 else '42575D'
    panel(L(0,.417),a,w,z+.46,H-.54,glass,'玻璃')
    box(L(0,-.098),w,.342,z,.966,'B4B6B0' if j>2 else 'ECE8DE',a)
    if j>=3:box(L(0,.01),w,.19,z+3.8,.5,'E0E0DA',a)
    for k in range(n):
     x=(k+.5-n/2)*w/n
     if j>=3:
      panel(L(x,.399),a,w/n-.11,z+1.17,2.51,tvar('789093',.093),'玻璃')
      box(L(x-w/(2*n),.19),.094,.19,z+.899,2.98,'BCC0BB',a,bottom=False)
     else:
      if k%3==0:cyl(L(x,-.12),.258,z+.16,H,'F2F2E7',8)
      panel(L(x,.396),a,.091,z+.37,3.64,'9FA9A5')
    if j<3:
     for h in [1.15,1.39]:box(L(0,-.26),w,.083,z+h,.069,BONE,a)
    box(L(0,-.018),w,.22,z+3.07,.076,'D1D1CA',a)
   else:
    for k in range(n):window(L((k+.5-n/2)*w/n,.424),a,1.99,z+1.18,2.34,'788C8D','D0D2CE',2,True)
    box(L(0,.129),w,.411,z+.11,.366,'EDECE6',a)
  if front and w>16:
   for k in range(-5,6):
    box(L(k*1.28,-.26),.149,.47,.35,21.11,'D2D0C6',a)
   if c[0]<80:
    o=-w/2+3.78
    box(L(o,.044),6.45,1.036,.115,21.97,'F6F3EC',a)
    box(L(o-2.331,-.51),.763,.073,1.23,19.602,'75848A',a)
    sign('芝庭堂',L(o+.28,-.589),a,16.717,1.792,'3C4242',1.578,True)
 solid(g.buffer(-.04,join_style=2),21.51,.288,'C4C0B3')
 rail(pts,.35,21.74,.72,'EAE9E5',True)
 rail(pts,.39,22.46,.14,'B0B2AE',True)
 panels((90.68,65.81),.013,62.81,20.69,21.87,5)
 panels((99.63,46.494),.042,40.21,12.5,21.87,3)
 for i in range(3):
  p=(56.65,55.87+i*8.93)
  box(p,7.34,6.86,21.73,1.61,'E0DBCC',.03)
  for x in [-1,1]:
   for y in [-1,1]:cyl(add(p,(x*1.55,y*1.56)),1.13,23.3,.36,'7E8780',12)
 for j in range(3):
  p=(64.36+j*5.54,52.4-j*2.1)
  box(p,4.88,3.36,21.79,1.19,'E2E3DD',-.35)
  box(p,5.11,3.63,22.86,.27,'B9C3C0',-.35)
 feature('芝庭堂',(89.1,52.42),23.01,'生活','湖东南侧的饭堂，按地图折线做出转角立面、低层开廊和屋顶光伏阵列。',123,327,25,0)
def feihong():
 c=(-109.95,145.64);a=.011
 def L(x,y):return loc(c,a,x,y)
 H=3.56
 bar(c,a,90.23,12.87,6,'feihong',H=H,corr=-1,pilotis=True,solar=3,windows=False,ends=False,air=False)
 bar((-143.72,126.81),.009,25.45,23.36,6,'feihong',H=H,corr=1,plant=False,air=True)
 segment((-69.68,110.71),(-69.99,140.23),10.71,6,'feihong',H=H,corr=1,plant=True,ends=False)
 for j in range(6):
  y=6.435
  for k in range(23):
   x=(k-11)*3.68
   if j:
    if k%3==2:ac(L(x,y+.237),a+pi,.43+H*j)
    window(L(x,y),a+pi,2.62,j*H+1.105,1.82,'52AAA1','CFC9A6',3,True)
    window(L(x,-4.115),a,2.49,j*H+.936,1.97,'508F8F','DDCFB4',3,False)
  if j:box(L(0,6.54),90.86,.31,H*j,.216,'E6D0AB',a)
 for s in [-1,1]:
  x=28.56*s
  box(L(x,6.87),4.29,1.81,.133,H*6+1.065,'EDDBB7',a)
  for j in range(6):
   window(L(x,7.779),a+pi,2.64,H*j+1.072,1.938,'388F93','569395',2,False)
   box(L(x,7.834),2.76,.24,.31+H*j,.759,'669AAF',a)
 for j in range(-2,3):
  x=j*12.389
  for u in [-.48,.48]:
   box(L(x+u,6.73),.277,.784,.21,H*6+.472,'4C7793',a)
  box(L(x,6.68),.716,.724,.14,21.71,'DBCCA7',a)
  if j<2:arch(L(x+6.1945,6.78),a,11.7,.41,2.685,1.12,'E2CBA3')
 box(L(0,6.81),51.09,1.048,H*6-.49,1.399,'4C91B0',a)
 box(L(0,6.54),53.18,1.655,H*6+.909,.228,CREAM,a)
 sign('飞鸿楼',L(0,7.413),a+pi,H*6+.186,.961,'FFF5D7',1.64)
 # 北庭铺装及绿地
 slab((-105.13,122.19),54.72,31.15,.124,'DAD9C6',a)
 for s in [-1,1]:
  box((-105.13+16.45*s,122.31),17.87,19.72,.129,.239,'E2D9BF',a)
  slab((-105.13+16.45*s,122.31),17.02,18.83,.373,'96AC67',a)
  for j in range(3):
   inst('香樟'+str(j),'09 植被','飞鸿楼中庭树',(-105.13+16.45*s,115.47+j*6.47),.377,R(0,pi2),R(.811,1.038))
  occupy(block((-105.13+16.45*s,122.31),17.87,19.72,a))
 feature('飞鸿楼',c,23.01,'教学','洪湖路南侧，底层架空、蓝绿色窗带和两端折翼。屋顶与窗格按俯视及球场照片还原。',136,169,27,0)
def living():
 dorms()
 for layer,nm,f in [('03 教学与行政','启沅楼',qiyuan),('04 宿舍与生活','芝庭堂 · 饭堂',dining),('03 教学与行政','飞鸿楼',feihong)]:
  with group(layer,nm):f()
