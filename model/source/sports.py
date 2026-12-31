"""田径场、球场、看台及体育设施。"""
from siteplan import *
white='FFF9E9'
def pitch(c,a,w,h,z):
 def L(x,y):return loc(c,a,x,y)
 def stroke(pts):line([L(*p) for p in pts],.127,z+.024,white)
 size=h/105
 line(corners(c,w+.3,h+.3,a),.306,z+.008,'709F54',True)
 count=16 if w>55 else 12
 for k in range(count):
  slab(L(0,((k+.5)/count-.5)*h),w,h/count,z+.012,('74AD50' if k%2 else '87BC59') if w>55 else ('68A653' if k%2 else '7EBA59'),a,'草地')
 line(corners(c,w,h,a),.146,z+.025,white,True)
 line(arc(c,9.15*size,48),.13,z+.025,white)
 disk(c,.25,z+.026,white);stroke([(-w/2,0),(w/2,0)])
 for s in [-1,1]:
  for ow,od in [(40.32,16.5),(18.32,5.5)]:
   x=ow*.5*size;y=s*(h/2-od*size)
   stroke([(-x,s*h/2),(-x,y),(x,y),(x,s*h/2)])
  pk=L(0,s*(h/2-11*size))
  disk(pk,.16,z+.026,white,n=12)
  line(arc(pk,9.15*size,18,-.925,.925,a-pi*s/2),.13,z+.026,white)
  for ss in [-1,1]:
   line(arc(L(ss*w/2,s*h/2),1.05*size,9,0,pi/2,a+atan2(-s,-ss)-pi/4),.13,z+.026,white)
  # 立体球门和后网
  W=3.66*size**.6;H=2.44*size**.4
  def goal(x,d,k):return flat(L(x,s*(h/2+d)),z+.03+k)
  for x in [-W,W]:
   wire([goal(x,0,0),goal(x,0,H),goal(x,1,H),goal(x,2,0),goal(x,0,0)],.069,white,7)
  for d,k in [(0,H),(1,H),(2,0)]:tube(goal(-W,d,k),goal(W,d,k),.057,white)
  for x in np.linspace(-W,W,16):wire([goal(x,0,H),goal(x,1,H),goal(x,2,0)],.012,'F7F7EE',3)
  for k in range(7):tube(goal(-W,1+k/6,H*(1-k/6)),goal(W,1+k/6,H*(1-k/6)),.012,'F7F7EE',3,cap=False)
def stadium(c,a,big):
 C,T,r,n,w,length,W,lane=(65,105,36.50,8,1.22,84.39,'B95540', 'C56249') if big else (47.6,69.5,25.75,6,1.10,68.15,'4B77A3','427CAE')
 b=length/2
 def L(x,y):return loc(c,a,x,y)
 def outline(d):
  return arc(L(0,b),d,60,0,pi,a)+arc(L(0,-b),d,60,pi,pi2,a)
 rr=r+n*w
 occupy(outline(rr+.6),'运动场')
 # 环带逐段拼接，不让半圆形区域出现不同颜色的重叠扇面
 for outer,inner,color in [(rr+.92,rr+.57,'F3E4CF'),(rr+.57,rr+.19,'B7B6A9'),(rr+.19,rr,W),(rr,r,lane)]:
  outerpts=outline(outer);innerpts=outline(inner)
  for j in range(len(outerpts)):
   quad(flat(outerpts[j-1],.142),flat(outerpts[j],.142),flat(innerpts[j],.142),flat(innerpts[j-1],.142),color)
 track_color='C16B50' if big else 'CD6F51'
 slab(c,r*2,b*2,.142,track_color,a)
 for s in [-1,1]:
  pc=L(0,b*s)
  ar=arc(pc,r,60,0,pi,a+(0 if s==1 else pi))
  for u,v in zip(ar,ar[1:]):face([flat(pc,.142),flat(u,.142),flat(v,.142)],track_color)
 for i in range(n+1):
  line(outline(r+i*w),.07 if i and i<n else .13,.167,white,True)
 for s in [-1,1]:
  for k in [0,1]:
   y=s*b-s*1.65*k
   line([L(s*r,y),L(s*rr,y)],.108,.17,white)
  for i in range(n):
   d=r+(i+.5)*w
   x=L(s*d,s*(b-4))
   slab(x,.42,.68,.168,'EFD99F',a)
   line(arc(L(0,b*s),d,4,((i*2*pi*w+.3)/d),((i*2*pi*w+.3)/d)+.016,a+(0 if s>0 else pi)),w,.171,white)
 if big:
  for s in [-1,1]:
   p=L(s*15,58)
   plane([L(s*8,55),L(s*20,55),L(s*16,63),L(s*8,66)],.165,'71ABA1')
   line([L(s*8,55),L(s*16,63)],.09,.168,white)
  for x in [-14,14]:
   box(L(x,-59),8.4,2.2,.145,.15,'DBBF95',a)
   rail(corners(L(x,-59),8.4,2.2,a),.11,.29,.1,white,True)
  # 北端计分屏
  for x in (-3,3):box(L(x,-55.7),.15,.22,.13,1.38,'596567',a)
  box(L(0,-55.7),7.7,.26,1.25,2.5,'3F4847',a)
  sign('石门中学',L(0,-55.53),a+pi,2.5,1.08,'FAE7BC',1.46,bold=True)
 pitch(c,a,C,T,.165)
def court(p,a=0,style=0,kind='basket',s=1):
 # 标线按球场尺寸缩放，设施有独立厚度
 colors=[('B76551','519D8A','D17C65'),('71B8B3','509DA1','D77962'),('BE745E','509687','549488'),('7598A6','4781A5','73AAA7')][style]
 def L(x,y):return loc(p,a,x*s,y*s)
 def ln(ps):line([L(*q) for q in ps],.085,.181,white)
 def circ(x,y,r,start=0,end=pi2):line(arc(L(x,y),r*s,32,start,end,a),.086,.181,white)
 w,h={'basket':(14.25,27.5),'tennis':(10.8,23.6),'badminton':(6.1,13.4),'volley':(9,18)}[kind]
 w/=2;h/=2
 occupy(block(p,(2*w+1.32)*s,(2*h+1.66)*s,a),'球场')
 slab(p,(2*w+1.32)*s,(2*h+1.66)*s,.142,colors[0],a)
 slab(p,2*w*s,2*h*s,.15,colors[1],a)
 line(corners(p,2*w*s,2*h*s,a),.085,.182,white,True)
 ln([(-w,0),(w,0)])
 if kind=='basket':
  disk(p,1.8*s,.164,colors[2]);circ(0,0,1.8)
  for d in [-1,1]:
   def Y(u):return d*(h-u)
   slab(L(0,Y(2.86)),4.8*s,5.72*s,.162,colors[2],a)
   disk(L(0,Y(5.72)),1.8*s,.165,colors[2])
   circ(0,Y(5.72),1.8)
   ln([(-2.4,Y(0)),(-2.4,Y(5.72)),(2.4,Y(5.72)),(2.4,Y(0))])
   for sign in [-1,1]:ln([(sign*6.2,Y(0)),(sign*6.2,Y(2.95))])
   circ(0,Y(1.48),6.375,0.23,pi-.23) if d<0 else circ(0,Y(1.48),6.375,pi+.23,pi2-.23)
   box(L(0,Y(-.82)),1,.92,.13,.43,'48757A',a)
   wire([flat(L(0,Y(-.82)),.3),flat(L(0,Y(-.82)),2.68),flat(L(0,Y(1.09)),3.42)],.106,'3B7376',7)
   box(L(0,Y(1.1)),1.8,.12,3.01,1.05,'F0F1E6',a)
   box(L(0,Y(1.18)),.7,.04,3.18,.51,'C95730',a)
   box(L(0,Y(1.215)),.57,.04,3.24,.39,white,a)
   wire([flat(q,3.20) for q in arc(L(0,Y(1.54)),.245,12)],.039,'D6613B',5)
   for t in range(6):
    k=pi2*t/6;tube(flat(loc(L(0,Y(1.54)),k,.235),3.19),flat(loc(L(0,Y(1.54)),k,.158),2.82),.016,white,3)
 else:
  for d in [-1,1]:
   y=d*(3 if kind=='volley' else (6.38 if kind=='tennis' else 1.98))
   ln([(-w,y),(w,y)])
   if kind!='volley':
    xx=(w-(.46 if kind=='badminton' else 1.3))*d
    ln([(xx,-h),(xx,h)])
    ln([(0,y),(0,h*d if kind=='badminton' else 0)])
  ht={'tennis':1.15,'volley':2.5,'badminton':1.68}[kind]
  for x in [-w-.2,w+.2]:cyl(L(x,0),.06,.15,ht,white,6)
  for i in range(6):tube(flat(L(-w-.2,0),ht-i*.12),flat(L(w+.2,0),ht-i*.12),.036 if not i else .017,white if not i else '526565',4,cap=False)
def podium():
 p=tr(-53.47,7)
 def L(x,y):return loc(p,at,x,y)
 for j in [-1,1]:
  for i in range(6):
   box(L(3.5-i*.83,22.4*j),.88,24,.095,.35*(i+1),'EEEADB',at,bottom=False)
   box(L(3.5-i*.83,22.4*j),.85,24,.395+.35*i,.07,'D6CEC0',at)
   for k in range(10):box(L(3.5-i*.83,22.4*j+(k-4.5)*2.32),.45,1.96,.46+.35*i,.11,'C2CFC7',at)
  for i in range(2):fence([L(-1.7,j*(10.6+i*23.7)),L(3.6,j*(10.6+i*23.7))],.42,.82,gap=1)
 box(p,7,20,.1,1.39,'DDD5C5',at)
 box(p,7.2,20.4,1.49,.18,'FBF0DA',at)
 stairs(L(3.56,0),at+pi/2,14,9,rise=.172,run=.274)
 box(L(-2.9,0),.45,20,1.66,3.93,'F2E6CD',at)
 sign('佛山市南海区石门中学',L(-2.65,0),at+pi/2,4.1,1.06,'AC382B',1.37,bold=True)
 for k in [-1,0,1]:
  cyl(L(-3.2,k*4),.097,.1,14 if k==0 else 13.1,'EEEFE8',8,mat='金属')
 box(L(.25,0),1.54,18.3,1.7,.91,'BC6145',at)
 occupy(union_all([block(p,7.312,20.48,at),block(L(4.786,0),2.583,14.16,at),
                   *[block(L(1.453,22.409*s),5.141,24.062,at) for s in (-1,1)]]),'看台')
def red_flag(p,a,z,w):
 # Width and height on a 30 × 20 grid, including the four inward-pointing stars.
 def point(x,y,side=0):
  t=x/30
  return flat(loc(p,a,-t*w,.046*w*sin(t*7.35)-side*.009),z-w*(y/30+.096*t-.027*sin(t*5.2)))
 for j in range(30):
  quad(point(j,0),point(j,20),point(j+1,20),point(j+1,0),tint('E6251B',.95+.094*sin((j+.5)*.235)))
 for x,y,r in [(5,5,3),(10,2,1),(12,4,1),(12,7,1),(10,9,1)]:
  phase=-pi/2 if r==3 else atan2(5-y,5-x)
  pts=[(x+cos(phase+i*pi/5)*r*(1 if i%2==0 else .382),y+sin(phase+i*pi/5)*r*(1 if i%2==0 else .382)) for i in range(10)]
  for i in range(10):
   for side in (-1,1):face([point(x,y,side),point(*pts[i-1],side),point(*pts[i],side)],'FFDD42')

def flag_terrace():
 a=at-pi/2
 c=tr(51.6,20.3)
 def L(x,y):return loc(c,a,x,y)
 def B(x,y,w,d,z,h,col):box(L(x,y),w,d,z,h,col,a,'石材')
 occupy(block(c,10.32,4.216,a),'构筑物')
 B(0,0,10.32,4.206,.111,.686,'BAAF9E')
 B(0,0,10.394,4.312,.797,.1,'F0E8D9')
 stairs(L(0,-2.147),a,6.323,5,.154,.307,.127,'E3DDD1')
 for s in (-1,1):
  for i in range(5):
   h=.139+(5-i)*.155
   B(s*3.291,-2.303-i*.307,.236,.315,.113,h-.013,'E5DCCE')
  for x,y in [(3.495,-1.973),(5,-1.973),(5,0),(5,1.973)]:
   B(s*x,y,.275,.275,.898,.79,'EFEBDD')
   B(s*x,y,.345,.345,1.678,.097,'F6EDE0')
   egg(flat(L(s*x,y),1.838),.096,.096,.096,'E7E3DA',8,4)
  for z,d,h in [(.89,.132,.11),(1.526,.16,.14)]:
   B(4.25*s,-1.973,1.45,d,z,h,'F7F2E7')
   B(5*s,0,d,3.931,z,h,'EEEADF')
  for j in range(12):B(5*s,-1.802+j*.327,.081,.107,.997,.568,'E7E5D9')
  for j in range(4):B(s*(3.814+j*.289),-1.973,.088,.088,.997,.568,'F0EADD')
 fence([L(-4.975,1.979),L(4.975,1.979)],.9,.711,'EAE4D7',.77,.053,2)
 for i in (-1,0,1):
  p=L(3.41*i,.796)
  B(3.41*i,.796,.732,.754,.892,.366,'9F9B91')
  B(3.41*i,.796,.798,.811,1.254,.094,'FBF4E9')
  h=14.07 if not i else 12.93
  cyl(p,.124,1.348,h-1.348,'D3D4CF',10,.055,'金属')
  egg(flat(p,h),.095,.095,.095,'D4AF68',8,5,mat='金属')
  if not i:red_flag(p,a,h-.172,2.91)
 feature('升旗台',c,6.961,'运动','400 米田径场东侧，靠羽毛球场。台阶朝向跑道。',31,279,12,2)
 court(tr(62.28,16.91),at+pi/2,3,'badminton')

def lakeside_sign():
 # The bilingual green street sign in the photograph, not the red plaza sculpture.
 p=(-18.26,-67.61);a=-1.287
 def L(x,y):return loc(p,a,x,y)
 w,h,z=3.264,.958,2.013
 cyl(p,.165,.113,.142,'AFACA5',12)
 cyl(p,.078,.198,z-.18,'B4BBBC',12,.058,'金属')
 cyl(p,.082,z-.25,.269,'BFC6C7',12,.179,'金属')
 box(p,w,.085,z,h,'ECEDE5',a,'金属')
 for f in [-1,1]:
  y=-.048*f
  angle=a if f==1 else a+pi
  panel(L(0,y),angle,w-.014,z+.231,h-.232,'228856')
  sign('我在石門很想你',L(0,1.126*y),angle,z+.608,.281,'FAFFF5',1.237,bold=True)
  sign("I'M IN SHIMEN , MISSING YOU",L(0,1.109*y),angle,z+.12,.088,'283A39',1.031,bold=True)
  for t,u,v in [(-1,'北','N'),(1,'南','S')]:
   sign(u,L(-1.451*t,1.156*y),angle,z+.595,.141,'F9FAED',bold=True)
   sign(v,L(-1.412*t,1.178*y),angle,z+.119,.107,'2A3735',bold=True)
   face([flat(L(-1.511*t,1.176*y),z+.052),flat(L(-1.511*t,1.176*y),z+.197),flat(L(-1.591*t,1.176*y),z+.125)],'303C3A')
 occupy(Point(p).buffer(.176),'构筑物')
 feature('我在石门',p,2.243,'景观','钟麟湖与田径场相接的湖岸上，绿牌写着「我在石门很想你」。',7.61,286,2.4,1)

def sports():
 with group('06 运动','升旗台 · 田径场东侧羽毛球场'):flag_terrace()
 with group('08 小品','我在石门 · 钟麟湖西岸'):lakeside_sign()
 with group('06 运动','400 米田径场 · 足球场'):stadium(track,at,True)
 feature('400 米田径场',track,1,'运动','红色环形跑道，中央足球场与西侧主席台。按标准 400 米跑道近似放样。',212,122,49,0)
 with group('06 运动','主席台与阶梯看台'):podium()
 with group('06 运动','知行广场北侧球场'):
  court(tr(56.6,-34),at,1);court(tr(56.6,-2.7),at,1)
 with group('06 运动','300 米田径场 · 小足球场'):stadium((-89.4,225.6),.012,False)
 feature('300 米田径场',(-89,225),1,'运动','洪湖路以南，飞鸿楼南侧的蓝色环道与小足球场。',197,155,48,0)
 with group('06 运动','南区六片篮球场'):
  for x in [-156.2,-140.6]:
   for k in range(3):court((x-k*.3,171.5+30*k),.012,0,s=.97)
 feature('南区篮球场',(-149,202),2,'运动','两列三排篮球场，紧邻蓝色跑道。',115,260,47,2)
 with group('06 运动','芝庭堂东侧篮球场'):
  for i in [0,1]:
   for j in [0,1]:court((142.2+16.2*i,26.8+30*j),0,0)
 feature('东区篮球场',(150,41),2,'运动','芝庭堂以东的林荫球场。',110,110,43,1)
 with group('06 运动','东区网球场与排球场'):
  for i in [0,1]:
   for j in [0,1]:
    p=loc((171,-34),.5,15*i,24*j)
    court(p,.5,2,'tennis' if not i else 'volley',.90 if not i else 1)
    fence(corners(p,13,23,.5),.12,2.95,'356E63',3.1,.057,4,True)
 with group('06 运动','湖畔羽毛球场'):
  for x in [67,76]:court((x,6.5),0,3,'badminton')
 with group('06 运动','国际课程中心旁球场'):
  for x in [-140,-124.8]:court((x,19),-.021,0,s=.935)
 with group('06 运动','西区篮球场'):
  for x in [-188,-171.8]:court((x,-168),.05,1)
