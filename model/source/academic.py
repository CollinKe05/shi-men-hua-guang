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
  for y in [-11.9,-5.95,0,5.95,11.9]:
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
  # 屋顶白色弧形框架和稀疏竖撑
  def hz(xx):return h+1.7+3.215*(1-(xx/33.4)**2)
  for j in range(-6,7):
   if j%2==0:B(j*5.39,24.8*s,.64,.673,h+.35,hz(j*5.39)-h-.34,'F2C89D')
  for i in range(28):
   x=-33.4+66.8*i/28;x2=x+66.8/28
   for y in (24.803*s,23.28*s):
    p=L(x,y);q=L(x2,y);z=hz(x);v=hz(x2)
    sides3=[loc(p,a,0,-.30),loc(q,a,0,-.30),loc(q,a,0,.30),loc(p,a,0,.30)]
    lo=[flat(g,k) for g,k in zip(sides3,[z,v,v,z])]
    hi=[flat(g,k+.68) for g,k in zip(sides3,[z,v,v,z])]
    face(hi,CREAM);face(lo[::-1],CREAM)
    for j in [1,3]:quad(lo[j-1],lo[j],hi[j],hi[j-1],'F4D4AA')
   if i%2==0:B(x,24*s,.21,1.67,hz(x)+.274,.366,CREAM)
  B(0,s*26.926,20.9,1.06,4.24,2.59,'DB8D70')
  sign('科学楼',L(0,s*27.496),a+(pi if s>0 else 0),5.61,1.357,'71372D',1.98)
 # 内庭草坪、弯路和花木
 g=block(L(0,0),49.87,26.28,a)
 plane(g,.147,'C8CCB6')
 plane(g.buffer(-2.44),.158,'A2B86C','草地')
 for s in [-1,1]:
  plane(geoline([L(-23,2*s),L(-9,-6*s),L(2,0),L(10,6*s),L(22,-s*2)],1.65,5,True),.17,'E3D7C0')
  for i in range(4):
   inst('香樟'+str(i),'09 植被','科学楼内庭',L(s*(6+i*4.45),(-1)**i*7.18),.16,R(-3,3),R(.42,.67))
 occupy(g)
 feature('科学楼',c,27.65,'教学','东北侧围合式实验楼，保留中庭、角部楼梯塔和屋顶弧梁。',140,122,31,0)

def schoolmark(p,a,z):
 # 楼顶白框标志，两面都以几何轮廓绘出
 for x in (-2.04,2.04):
  for y in (-2.04,2.04):
   box(loc(p,a,x,y),.35,.35,z,4.47,CREAM,a)
 for h in (.42,2.76,4.03):rail(corners(p,4.12,4.12,a),.31,z+h,.31,CREAM,True)
 for i in range(4):
  aa=a+i*pi/2
  def L(x,h,w=.0):return flat(loc(p,aa,-x,-2.18-w),z+h)
  for s in [-1,1]:tube(L(0,5.11),L(s*2.15,4.18),.193,CREAM,6)
  for t in tris(Polygon([(-1.43,1.11),(-.84,2.68),(-.36,2.17),(.02,2.99),(.83,2.43),(1.38,1.77),(.76,1.87),(.26,1.04),(-.26,1.82)])):
   face([L(x,y,.049) for x,y in t],'117350')
  sign('S',loc(p,aa,0,-2.24),aa,z+3.04,1.55,'117350',bold=True)
def academic():
 for nm,f in [('办公楼',office),('冯志强体艺楼',hall),('科学楼',science)]:
  with group('03 教学与行政',nm):f()
 H=3.62
 def red(p,q,d=13.16,levels=7,corr=1,stilt=True,ends=True):
  return segment(p,q,d,levels,'red',H=H,corr=corr,pilotis=stilt,ends=ends,air=False,plant=False)
 with group('03 教学与行政','天佑楼'):
  p=(33.92,-115.29);q=(82.49,-105.52)
  h=red(p,q,13.35,7,1,False,False)
  # 广州日报 2023 年揭幕照片中的无窗砖墙、右侧回转墙和石沿。
  segment((79,-120.25),(112.15,-109.98),13.5,7,'red',H=H,corr=1,ends=False,air=False,
          plant=False,blank={(-1,f,b) for b in (5,6) for f in (0,1)})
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
  tower((122.38,-109.9),.16,7.17,16.85,28.47,'red','文叙楼',-1,7,grooves=True)
  tower((91.65,-73.49),.124,5.77,18.61,26.88,'red',rows=7,grooves=False)
  for x in (99.24,107.63):
   box((x,-63.91+(x-99.24)*.13),.35,.57,3.66,21.69,CREAM,.13)
  schoolmark((118.28,-103.53),.172,h+.93)
  feature('文叙楼',(118,-86),28.7,'教学','玉泉东翼，折向湖边的红砖立面、阶梯转角和楼顶白框校徽。',114,145,29,0)
