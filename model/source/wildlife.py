"""有真实厚度的鱼、天鹅、鹅与绿头鸭。各自的活动轨迹在水域内校验。"""
from siteplan import *

def loft(sections,col,n=12,detail=2,side=0):
 # Cross sections stay normal to the curve through the neck or body.
 axis=curve(sections,detail)
 rings=[]
 for i,(x,z,r,h) in enumerate(axis):
  b=angle(axis[max(i-1,0)][:2],axis[min(i+1,len(axis)-1)][:2])
  rings.append([(x-sin(b)*h*sin(t),side+r*cos(t),z+cos(b)*h*sin(t)) for t in [pi2*j/n for j in range(n)]])
 for i,(a,b) in enumerate(zip(rings,rings[1:])):
  for k in range(n):
   c=col(i,k) if callable(col) else col
   quad(a[k-1],a[k],b[k],b[k-1],c)
 for j in [0,-1]:
  for k in range(1,n-1):face([rings[j][0],rings[j][k],rings[j][k+1]][::-1 if j==0 else 1],col(0,0) if callable(col) else col)

def bird(species):
 sw=species=='黑天鹅'
 duck=species=='青头鸭'
 base='222730' if sw else 'BAA88D' if duck else 'F4EFE4'
 head='172026' if sw else '145C4A' if duck else 'FAF5ED'
 tip='CC3D32' if sw else 'D7AE34' if duck else 'ED842B'
 edge='30333C' if sw else '7E7464' if duck else 'DED9C8'
 def feathers(i,k):
  if duck and i>=15:return '763A27'
  return base if k<=7 else edge
 loft([(-.728,.21,.021,.011),(-.498,.169,.165,.111),(-.295,.117,.291,.228),(-.035,.102,.337,.261),(.243,.124,.248,.231),(.387,.183,.144,.143),(.422,.21,.022,.035)],feathers,16,3)
 # Folded wings and the curl of the trailing feathers of the swan.
 for s in (-1,1):
  egg((-.125,s*.201,.214),.363,.123,.156,edge,14,7)
  for j in range(6):
   h=j/5
   lift=(.185-.096*h) if sw else .026
   loft([(-.627+.144*h,.259+lift,.006,.009),(-.447,.254+lift*.63,.043,.047),(-.292,.347-.09*h,.072,.084),(.029,.299-.12*h,.014,.019)],tint(base,.882+h*.118),7,2,s*(.065+.044*j))
  if duck:
   loft([(-.502,.239,.003,.013),(-.303,.253,.044,.044),(-.092,.232,.008,.022)],'355DA3',8,2,.291*s)
   tube((-.474,.284*s,.269),(-.191,.318*s,.273),.014,'F7F6ED',6)
 if sw:
  neck=[(.231,.204,.144,.145),(.409,.377,.117,.11),(.37,.593,.079,.087),(.299,.854,.067,.071),(.348,1.032,.062,.066),(.466,1.095,.061,.069),(.568,1.065,.069,.073)]
  x,z=.586,1.052
 elif duck:
  neck=[(.176,.151,.158,.184),(.283,.289,.161,.17),(.324,.394,.096,.105),(.321,.511,.117,.112)]
  x,z=.383,.532
 else:
  neck=[(.188,.22,.168,.154),(.319,.379,.127,.128),(.311,.563,.09,.09),(.342,.785,.08,.084),(.432,.88,.084,.079)]
  x,z=.489,.876
 loft(neck,(lambda i,j:'773B29' if i<6 else 'FFFFED' if i==6 else head) if duck else head,12,3)
 egg((x,0,z),.144 if duck else .129,.107,.123 if duck else .102,head,15,8)
 if not duck and not sw:egg((x+.094,0,z+.027),.062,.066,.067,'EFA145',9,5)
 beak=[(x+.072,z-.024,.077,.046),(x+.145,z-.038,.063,.046),(x+.228,z-.073,.058,.029),(x+.287,z-.091,.037,.018),(x+.301,z-.099,.016,.009)]
 if duck:beak=[(x+.081,z-.037,.078,.042),(x+.149,z-.05,.081,.032),(x+.269,z-.081,.093,.021),(x+.31,z-.081,.042,.012)]
 loft(beak,(lambda i,j:'EEECE0' if i==5 else '98252C' if i==7 else tip) if sw else tip,10,2)
 for s in (-1,1):
  eye=x+.058,s*.092,z+.021
  egg(eye,.024,.016,.023,'C98747' if sw else '413224',9,4)
  egg((x+.062,s*.1,z+.022),.017,.013,.018,'101418',9,5)
  egg((x+.065,s*.111,z+.028),.006,.004,.006,'F8F9F6',6,3)
  wire([(x+.145,s*.064,z-.059),(x+.207,s*(.087 if duck else .056),z-.077),(x+.267,s*.054,z-.087)],.005,'722B1D',4)
  # Small bow wave broken into trailing wakes, just above the waterline.
  for j in range(2):
   pts=curve([(.33,-.006),(.23,.236),(-.19,.355),(-.61,.414),(-1.072,.55)],3)
   for k,(a,b) in enumerate(zip(pts,pts[1:])):
    if k<2 or j==1 and (k<5 or k==9):continue
    w=.011*(1.14-k/13)
    def V(p,r):return p[0]-.129*j,s*(p[1]+.053*j+r),.016
    quad(V(a,-w),V(b,-w),V(b,w),V(a,w),'B5D0C5')

def koi(variant):
 white,red,mark=[('FFF1D5','ED4C21','CC3C1D'),('FFDF85','E58915','FFF2C6'),('FDF0DE','CD331F','26302D')][variant]
 def paint(j,i):
  if 9<i<15:return white
  if 3<=j<=5 and i<7 or 8<j<12 and i>2:return red
  if j<3:return mark
  if j>12 and 1<i<7:return mark if j<15 else red
  return white
 loft([(-.294,0,.014,.027),(-.24,.002,.024,.042),(-.092,.002,.067,.088),(.049,.003,.087,.1),(.167,.001,.077,.076),(.227,.002,.046,.042),(.254,.008,.017,.018)],paint,16,3)
 for s in (-1,1):
  eye=(.187,.054*s,.036)
  egg(eye,.014,.013,.013,'262219',8,5)
  egg((.192,.06*s,.043),.004,.006,.005,'F9F0D7',5,3)
  for i in range(7):
   def F(k,f):
    a=.77*k/7
    return (.124-.114*f*cos(a),s*(.054+.162*f*sin(a)),.014-.043*f+.014*sin(pi*k/7))
   quad(F(i,.146),F(i,1),F(i+1,1),F(i+1,.146),white if i%3 else red)
   def T(k,f):
    t=k/7
    return (-.251-f*(.112+.056*sin(2.72*t)),.042*f*f,s*(.017+.09*f)*t)
   quad(T(i,0),T(i,1),T(i+1,1),T(i+1,0),white if i<5 else red)
 face([(-.147,0,.067),(-.097,0,.118),(.046,0,.098)],red)

def wildlife():
 for species in ['黑天鹅','大白鹅','青头鸭']:
  with group('预制',species,'羽毛'):bird(species)
 for i in range(3):
  with group('预制','锦鲤'+str(i),'鱼鳞'):koi(i)
 waters={n:g for n,k,g in FOOTPRINTS if k=='水域'}
 seed=random.Random(52)
 def L(x,y):return loc((-80.61,36.08),-.036,x,y)
 garden=next(g for n,g in waters.items() if n.startswith('清泉')).difference(
    union_all([Point(L(*p)).buffer(1.81) for p in [(-5,-3),(4,1),(2,-4),(-3,2.391)]]))
 spring=next(g for n,g in waters.items() if n.startswith('玉泉')).difference(
    union_all([Point(89.03,-90.981).buffer(1.6),Point(56.43,-95.16).buffer(1.29),Point(85.48,-88.776).buffer(.658)]))
 center=ax(0,-24.3)
 basin=Point(center).buffer(5.94).difference(Point(center).buffer(2))
 open_lake=lake.difference(geoline([(76.91,-62.87),(101.93,-4.30)],9.3))
 def pod(pond,name,c,rx,rz,rot,height,scale,speed,count,phase=0):
  fish=name=='锦鲤'
  envelope=(.481 if fish else .94)*scale
  for check in range(10):
   orbit=LineString(arc(c,rx,80,a=rot,ry=rz))
   if pond.contains(orbit.buffer(envelope)):break
   rx*=.89;rz*=.89
  else:raise AssertionError((name,c,rx,rz,pond.boundary.distance(Point(c))))
  for i in range(count):
   t=phase+pi2*i/count
   g=scale*(1+.055*sin(i*2.42+phase))
   p=loc(c,rot,rx*cos(t),rz*sin(t))
   a=rot+atan2(rz*cos(t)*speed,-rx*sin(t)*speed)
   h=height-(g*.112+.018+seed.random()*.042 if fish else 0)
   label=name+' %03d'%len(SWIM)
   mesh=name+str(seed.choice([0,0,1,2])) if fish else name
   inst(mesh,'12 水生',label,p,h,a,g)
   SWIM[label]=[round(x,6) for x in [*c,rx,rz,rot,t,speed,h,g]]
 # Separate loops on the same side of the bridge. No bird can enter an abutment.
 for args in [
  ('黑天鹅',(68.824,-30.65),3.19,1.91,.163,.033,.96,.089,2,-1.35),
  ('大白鹅',(63.47,-30.24),1.82,1.06,.63,.033,.746,-.149,2,.048),
  ('青头鸭',(72.977,-27.288),2.314,1.261,-.041,.033,.522,-.199,4,1.89),
  ('青头鸭',(67.083,-27.19),1.241,.52,.453,.033,.432,.274,3,.579),
  ('黑天鹅',(43.316,-58.106),2.715,1.375,.421,.033,.984,-.099,2,1.393),
  ('大白鹅',(119.31,-33.668),3.273,1.791,-.34,.033,.889,.122,3,.57),
  ('青头鸭',(116.32,-29.433),2.711,.886,-.25,.033,.502,-.168,3,3.011),
  ('青头鸭',(-7.921,-69.681),3.821,1.177,.21,.033,.512,.167,5,2.57),
  ('大白鹅',(6.68,-68.71),4.155,1.76,.255,.033,.848,-.113,2,1.55)]:
  pod(open_lake,*args)
 for j in range(4):
  r=2.584+.883*j
  pod(basin,'锦鲤',center,r,r,0,.582,.734+.064*j,(.52+.071*j)/r*(1 if j%2 else -1),7+j,1.313*j)
 for p,rx,rz,a in [((61.37,-94.27),3.135,1.972,.227),((81.8,-91.74),2.64,1.175,-.115),((92.317,-91.805),1.423,1.825,.14),((52.126,-96.355),1.74,.961,.32)]:
  pod(spring,'锦鲤',p,rx,rz,a,.653,.892,seed.choice([-.27,.226]),6,seed.random()*pi)
 for x,y,rx,rz in [(-6.479,3.381,1.061,1.871),(-1.251,-1.73,1.693,1.478),(1.287,4.109,1.676,1.119),(6.727,-2.718,1.185,2.13),(6.017,4.66,1.977,1.036)]:
  pod(garden,'锦鲤',L(x,y),rx,rz,-.036,.653,.878,.29,6,seed.random()*pi)
 for x,y,rx,rz,a in [(-12.65,-71.178,1.89,3.6,.137),(34.163,-64.641,5.15,1.72,.485),(58.178,-52.31,4.11,1.911,.345),(69.659,-26.11,3.11,.834,.301),(110.147,-25.401,4.19,1.519,-.194),(124.68,-34.46,3.277,1.681,-.445),(158.491,-75.84,3.876,1.19,-.771)]:
  pod(open_lake,'锦鲤',(x,y),rx,rz,a,.033,1.207,seed.choice([.191,-.155]),7,seed.random()*pi)
 feature('钟麟湖水鸟',(68.59,-29.176),.55,'景观','南岸看黑天鹅、白鹅和青头鸭。水鸟会在桥两侧的小片水域内游动。',14.23,184,15,2)
 feature('广场锦鲤池',ax(.13,-28.25),.594,'景观','环绕金属雕塑的水池中，红白与金色锦鲤沿环形水面游动。',6.564,34,39,2)
 print('Water wildlife:',len(SWIM),'including',sum(not k.startswith('锦鲤') for k in SWIM),'birds')
