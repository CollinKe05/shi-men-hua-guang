"""洪湖路北侧的本部南门、门内景石和路南的独立入口。"""
from architecture import *

METAL='B8BEBE'
DARK='4D5358'
GOLD='F3CD79'

def grille(x0,x1,y,n):
 # Four-bar telescoping sections, folded back to leave a walkable opening.
 step=(x1-x0)/n
 for i in range(n+1):
  x=x0+step*i
  for s in (-1,1):
   v=y+.197*s
   cyl((x,v),.033,.305,1.466,METAL,7,mat='金属')
   tube((x-.065,v,.223),(x+.065,v,.223),.091,'343638',8)
   if i<n:
    for j in range(2):
     base=.371+j*.62
     tube((x,v+.01*s,base),(x+step,v+.01*s,base+.634),.024,METAL,5,mat='金属')
     tube((x,v-.045*s,base+.634),(x+step,v-.045*s,base),.024,'959F9E',5,mat='金属')
  wire([(x,y-.197,1.766),(x,y-.11,1.873),(x,y+.11,1.873),(x,y+.197,1.766)],.038,METAL,6,'金属')
  box((x,y),.087,.461,.317,.065,DARK)
 x=x1 if x1-x0>1.93 else x0
 box((x,y),.144,.523,.216,1.596,'778384',0,'金属')
 for z,col in [(1.54,'EE6147'),(1.43,'F2C25A')]:
  box((x,y),.148,.528,z,.041,col)

def lodge(c,a,pink):
 def L(x,y):return loc(c,a,x,y)
 def B(x,y,w,d,z,h,col,mat=None):box(L(x,y),w,d,z,h,col,a,mat)
 tile='CA9791' if pink else 'E8E4D8'
 # Keep a real opening for both gatehouses. The interior shell owns the doorway.
 B(0,0,5.83,4.07,.14,3.332,tile,'灰泥')
 B(0,0,5.889,4.102,.14,.211,'918579')
 for s in (-1,1):
  x=s*1.843
  B(x,2.056,1.465,.052,1.229,1.33,'E5E0D7')
  panel(L(x,2.086),pi+a,1.364,1.284,1.225,'3C5059','玻璃')
  for i in range(-5,6):B(x+.12*i,2.112,.019,.018,1.247,1.287,'868E8D','金属')
  for z in (1.45,2.04,2.366):B(x,2.113,1.38,.025,z,.028,METAL,'金属')
  B(2.817*s,.13,.135,4.18,3.252,.242,'9B9084')
  if pink:
   for j in range(1,21):
    z=.31+j*.144
    if 1.215<z<2.56:
     panel(L(s*2.754,2.041),pi+a,.317,z,.01,'AE7F79')
    else:panel(L(s*1.942,2.041),pi+a,1.939,z,.01,'AC7E79')
 if pink:
  B(0,.665,6.917,6.04,3.447,.139,'E5E6DD','金属')
  for j in range(-5,6):
   B(j*.661,.665,.056,6.026,3.36,.095,'918D80','金属')
  for s in (-1,1):tube(flat(L(s*2.74,2.04),2.696),flat(L(s*2.74,3.428),3.423),.046,METAL,6,mat='金属')
  B(2.628,2.084,.467,.04,1.576,.347,'236394')
 else:
  B(0,.15,6.691,5.264,3.326,.245,'E7E5DB')
  B(0,.15,6.723,5.302,3.571,.343,'395886')
  B(0,.15,6.766,5.35,3.918,.064,'FBFAF4')
  sign('石 门 中 学',L(0,2.819),a+pi,3.74,.199,'ECE4BC',1.43)

def south_pier():
 x,y=-108.85,77.39
 def B(u,v,w,d,z,h,col,mat='石材'):box((x+u,y+v),w,d,z,h,col,0,mat)
 # Granite surround in stacked panels with inset black tablet.
 B(0,0,1.426,1.39,.116,7.356,'622F2E')
 for s in (-1,1):
  for j in range(9):B(s*.594,.716,.242,.17,.131+j*.811,.798,'88483F' if j%2 else '844840')
 B(0,.72,1.421,.18,7.296,.202,'844840')
 for j in range(7):B(0,.718,.937,.083,.129+j*1.021,1.014,'1B1C22','大理石')
 egg((x,y,7.726),.334,.334,.334,'E2E4E0',18,10,mat='金属')
 facepoint=(x,y+.777)
 sign('佛山市南海区',facepoint,pi,5.785,.332,GOLD,1.24,True)
 sign('石門中學',facepoint,pi,3.407,.472,GOLD,1.29,True)
 sign('南门',facepoint,pi,1.557,.298,GOLD,1.319,True)
 for s in (-1,1):
  wire([(x+.162*cos(u),y+.783,1.557+s*(.464+.064*sin(u))) for u in np.linspace(0,pi,8)],.013,GOLD,6)
 # Segmented concave tiled wing. A separate dark inscription wall stands behind it.
 X=x+.714
 def profile(u):return .63+5.038*(1-sqrt(max(0.,1-(1-u/4.94)**2)))
 us=[4.94*(1-cos(t)) for t in np.linspace(0,pi/2,23)]
 B(4.223,.074,6.973,.494,.116,3.322,'202125','大理石')
 for i,t in enumerate(['入此门','出此门']):
  sign(t,(x+4.942,y+.336),pi,2.874-i*.652,.395,'E9C47E',1.26)
 for j,(a,b) in enumerate(zip(us,us[1:])):
  for back in [True,False]:
   v=y+(.34 if back else .736)
   pts=[(X+a,v,.115),(X+b,v,.115),(X+b,v,profile(b)),(X+a,v,profile(a))]
   face(pts if back else pts[::-1],'EBECE4')
  quad((X+a,y+.736,profile(a)),(X+b,y+.736,profile(b)),(X+b,y+.34,profile(b)),(X+a,y+.34,profile(a)),'EEEDE6')
  if j%4==1:box((X+a,y+.74),.014,.012,.117,profile(a)-.134,'9D9F98')
  wire([(X+a,y+.746,profile(a)),(X+b,y+.746,profile(b))],.108,'F6F1E4',6)
 for z in np.arange(.749,5.3,.67):
  w=4.94*(1-sqrt(1-(1-(z-.63)/5.038)**2))
  B(.714+w*.5,.744,w,.014,z,.012,'ABA9A1')
 B(5.636,.54,.039,.405,.116,.528,'E4E3DA')
 # The two short fences return from the street line to the face of each entrance.
 for a,b in [((-126.06,77.39),(-129.7,79.64)),((-101.14,77.39),(-98.73,79.55))]:
  strip(a,b,.31,.1,.529,'BBAF92')
  fence([a,b],.623,1.398,DARK,.38,.031,2)

def plain_stone():
 # Two vertical rows read right to left, following the photograph by 启沅楼.
 p=(-114.83,52.36)
 base=LineString([(-117.01,52.35),(-112.65,52.35)]).buffer(1.552,quad_segs=7)
 occupy(base,'构筑物')
 solid(base,.093,.156,'D7C7AE','石材')
 solid(base.buffer(-.092),.245,.024,'7A9B47','草地')
 outline=[(-2.85,.27),(-3.07,.79),(-3.05,1.47),(-2.84,1.826),(-2.27,2.113),(-1.716,2.92),(-1.66,3.28),(-1.17,3.658),(-.627,3.72),(-.357,3.695),(.348,3.836),(1.16,3.49),(1.64,2.842),(2.07,2.435),(2.7,1.972),(2.956,1.452),(2.912,.784),(2.508,.295),(1.682,.217),(-1.504,.198)]
 def ring(u,v,d):return [(p[0]+x*u,p[1]+d,z*v) for x,z in outline]
 main=ring(.831,.898,.773)
 mid=ring(1,1,-.06)
 back=ring(.836,.836,-.933)
 for a,b in [(main,mid),(mid,back)]:
  for i in range(len(a)):
   quad(a[i-1],a[i],b[i],b[i-1],tvar('D49447',.127),'石材')
 for tri in tris(Polygon(outline)):
  face([(p[0]+x*.831,p[1]+.773,z*.898) for x,z in tri],'E3A34F','石材')
  face([(p[0]+x*.836,p[1]-.933,z*.836) for x,z in tri[::-1]],'CF9443','石材')
 for i,col in enumerate(['樸素','的教','育才','能恒','久']):
  sign(col,(p[0]+1.335-i*.636,p[1]+.784),pi,1.834+(.357 if i==4 else 0),.481,'A21D15',1.493,True)
 for i in range(16):
  egg((p[0]-2.93+i*.39,p[1]+1.128,.314),.229,.16,.146,tvar('6C9239'),6,3,.11)
 feature('朴素之石',p,2.03,'景观','南门内、启沅楼弧廊前的黄石，石上自右向左刻着「樸素的教育才能恒久」。',13,161,9,2)

def pavement():
 # Sidewalk at the two ends of the north entrance.
 for a,b in [(-131.66,-120.372),(-109.45,-97.32)]:
  c=(a+b)/2
  box((c,81.035),b-a,5.816,.08,.099,'BD8A7C',0,'地砖')
  box((c,83.991),b-a,.124,.077,.117,'B7B2A7')
  slab((c,82.719),b-a,.399,.184,'E4BE79')
  for s in [-1,0,1]:slab((c,82.719+s*.091),b-a,.024,.188,'CAA25C')
  for j in range(6):
   p=(a+.376+j*(b-a-.752)/5,83.421)
   cyl(p,.161,.174,.43,'B5B1A7',12,mat='石材')
   for z in (.413,.528):cyl(p,.164,z,.022,'81776A',12)
 for j in range(13):slab((-119.967+.823*j,80.835),.397,4.835,.157,'F4F2E7')
 for j in range(9):slab((HONGHU_X-3.004+.751*j,99.216),.413,3.285,.161,'F3F0DE')
 # Yellow keep-clear hatch clipped to a single rectangle on the asphalt.
 patch=block((HONGHU_X,90.634),14.1,10.78)
 line(list(patch.exterior.coords),.139,.094,'E4C062')
 for s in (-1,1):
  for j in range(-4,5):
   seg=LineString([(HONGHU_X+i*12,90.634+j*2.699+i*s*12) for i in (-1,1)]).intersection(patch)
   if seg.length>.185:line(list(seg.coords),.111,.09,'E3BB65')

def both_gates():
 lodge((-123.16,76.215),0,True)
 with group('08 小品','南门 · 银球立柱与伸缩门'):
  south_pier()
  box((-117.847,77.39),.661,.729,.137,5.026,'F2EBDD')
  box((-117.847,77.39),.526,.745,.166,.756,'EABD55')
  box((-117.847,77.39),.579,.746,1.125,.561,'6DB1CF')
  fence([(-120.235,77.467),(-120.235,75.896)],.19,1.623,DARK,.127,.026,3)
  grille(-117.463,HONGHU_X-2.086,77.45,8)
  grille(HONGHU_X+2.086,-109.659,77.45,5)
  pavement()
  feature('南门',(HONGHU_X,77.39),3.478,'地标','洪湖路北侧。左侧为粉色门房和人行口，右侧为银球、红石边框黑底金字竖牌与弧形白墙。',31,178,10,1)
 with group('08 小品','南区入口 · 横碑和铁门'):
  # The recess in the southern fence faces the north opening across Honghu Rd.
  # Local x is shared with the gap between the folded leaves at the north gate.
  lodge(FEIHONG_LODGE,pi,False)
  x,y=HONGHU_X,FEIHONG_GATE_Y
  def F(u,v=0):return (x+u,y+v)
  box(F(6.455),4.225,.77,.134,1.803,'1D2026',0,'大理石')
  sign('石門中學',F(6.455,-.401),0,1.281,.582,'DBB368',1.41)
  sign('南区',F(5.088,-.401),0,.689,.242,'E4C389',1.224)
  box(F(6.45,-.755),4.22,.735,.131,.342,'964738')
  for i in range(14):
   egg(flat(F(4.517+i*.299,-.728),.514),.192,.274,.17,tvar('834039'),6,3,.063)
  box(F(8.806),.496,.71,.136,2.584,'874E44')
  egg(flat(F(8.806),2.892),.223,.223,.239,'F3DF92',9,5)
  grille(x-4.083,x-2.086,y+.035,7)
  grille(x+2.086,x+4.302,y+.035,8)
  for a,b in [(F(-9.966),(-125.2,99.309)),(F(9),(-100.6,99.18))]:
   strip(a,b,.274,.119,.491,'D8C5B7')
   fence([a,b],.592,1.635,DARK,.271,.029,2)
  feature('南区入口',F(0),2.12,'地标','飞鸿楼北侧，正对洪湖路本部南门。入口设黑底金字横碑和蓝白门房。',22,359,8,2)
 with group('08 小品','朴素之石'):plain_stone()
