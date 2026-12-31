"""人物与庭园小品。照片可辨的碑刻按原字保留，雕塑曲面依据正侧面估计。"""
from architecture import *

BRONZE='铜像'
GOLD='ECC274'

class Statue:
 def __init__(self,p,a,color):
  self.p=p;self.a=a;self.c=color
 def xy(self,x=0,y=0):return loc(self.p,self.a,x,y)
 def v(self,x,y,z):return flat(self.xy(x,y),z)
 def blob(self,x,y,z,rx,ry,rz,f=1,n=12):
  egg(self.v(x,y,z),rx,ry,rz,tint(self.c,f),n,max(n//2,5),a=self.a,mat=BRONZE)
 def stroke(self,pts,r=.009,f=1,steps=3):
  path=curve(pts,steps) if steps else pts
  wire([self.v(*p) for p in path],r,tint(self.c,f),6,BRONZE)
 def loft(self,profiles,f=1,n=24,fold=0,twist=0,shape=None):
  # height / horizontal and sagittal radii / median offsets
  prev=None
  for i,(z,w,d,y,x) in enumerate(profiles):
   row=[]
   for k in range(n):
    t=pi2*k/n
    amp=1+fold*(.72*sin(t*11+twist*z)+.28*cos(t*17-twist*z))
    px=x+w*cos(t)*amp;py=y+d*sin(t)*amp
    if shape:py+=shape(px,py,z,sin(t))
    row.append(self.v(px,py,z))
   if prev:
    for k in range(n):
     shade=1+.012*sin(k*2+i*.7)+.013*sin(k*.82)
     quad(prev[k-1],prev[k],row[k],row[k-1],tint(self.c,f*shade),BRONZE)
   if i==0 or i==len(profiles)-1:
    for k in range(2,n):face([row[0],row[k-1],row[k]][::1 if i else -1],tint(self.c,f),BRONZE)
   prev=row
 def head(self,z0,style):
  # sculpted cranium and jaw with periorbital recesses, cheekbones and brow
  classic=style=='kong';li=style=='li'
  sx=1.06 if style=='he' else 1
  profile=[(0,.042,.055,-.089),(.018,.078,.088,-.063),(.052,.109,.12,-.038),(.088,.131,.133,-.025),(.137,.146,.15,-.008),(.176,.151,.157,.003),(.211,.147,.152,.007),(.234,.146,.151,.012),(.257,.149,.164,.01),(.306,.146,.161,.013),(.352,.13,.147,.016),(.39,.089,.101,.019),(.405,.054,.067,.019),(.413,.012,.026,.019)]
  def form(x,y,z,dy):
   if dy>0:return 0
   t=z-z0;u=abs(x)
   def bump(x0,z1,w,h):return exp(-((u-x0)/w)**2-((t-z1)/h)**2)
   return .013*bump(.062,.219,.044,.03)-.019*bump(.089,.172,.044,.033)-.012*bump(.064,.253,.055,.02)-.011*bump(0,.081,.062,.038)
  self.loft([(z0+z,w*sx,d,y,0) for z,w,d,y in curve(profile,2)],1.08,40,shape=form)
  self.loft([(z0+z,w,d,y,0) for z,w,d,y in [
    (.126,.021,.019,-.159),(.144,.029,.03,-.167),(.157,.026,.029,-.175),(.206,.015,.023,-.159),(.252,.014,.018,-.15),(.27,.018,.01,-.146)]],1.15,14)
  for k in (-1,1):
   self.blob(k*.023,-.167,z0+.142,.016,.017,.012,1.04)
   self.blob(k*.017,-.184,z0+.136,.006,.005,.004,.48)
   self.blob(k*.15*sx,.011,z0+.165,.025,.034,.064,1.05)
   self.blob(k*.164*sx,-.006,z0+.171,.011,.021,.041,.78)
   self.stroke([(k*x,y,z0+z) for x,y,z in [(.142,-.012,.202),(.157,-.021,.225),(.172,-.012,.204),(.174,-.018,.163),(.16,-.017,.122)]],.007,1.19)
   self.blob(k*.062,-.133,z0+.215,.031,.012,.012,1.18)
   self.blob(k*.061,-.145,z0+.215,.007,.004,.007,.55,10)
   self.stroke([(k*x,y,z0+z) for x,y,z in [(.028,-.151,.213),(.054,-.147,.221),(.08,-.135,.22),(.099,-.118,.212)]],.005,1.29)
   self.stroke([(k*x,y,z0+z) for x,y,z in [(.023,-.158,.246),(.058,-.155,.252),(.083,-.141,.252),(.113,-.111,.239)]],.009,.72)
   self.stroke([(k*x,y,z0+z) for x,y,z in [(.033,-.159,.144),(.056,-.157,.121),(.065,-.144,.086)]],.004,.87)
   if not classic:
    rx=.055 if li else .061;ry=.039 if li else .045
    def rim(t):
     def sq(x):return copysign(abs(x)**(.91 if li else .65),x)
     px=k*(.068+rx*sq(cos(t)));py=-.191+.023*abs(px)/.13
     return (px,py,z0+.213+ry*sq(sin(t)))
    self.stroke([rim(t) for t in np.linspace(0,pi2,25)],.005 if li else .006,1.37,0)
    self.stroke([rim(0),(k*.146,-.114,z0+.225),(k*.153,.01,z0+.227),(k*.151,.041,z0+.194)],.005,1.28)
   else:
    self.stroke([(k*.013,-.164,z0+.114),(k*.065,-.166,z0+.095),(k*.113,-.149,z0+.032),(k*.162,-.172,z0-.084)],.019,.82)
  if not classic:self.stroke([(-.018,-.19,z0+.224),(0,-.192,z0+.231),(.018,-.19,z0+.224)],.005,1.32)
  self.blob(0,-.166,z0+.092,.049,.011,.012,1.14)
  self.blob(0,-.163,z0+.075,.046,.012,.011,1.15)
  self.stroke([(-.054,-.155,z0+(.093 if not li else .082)),(-.021,-.177,z0+.084),(0,-.174,z0+.082),(.026,-.176,z0+.085),(.055,-.152,z0+(.094 if not li else .08))],.0035,.59)
  if li or classic:
   self.loft([(z0+z,w,d,y,x) for z,w,d,y,x in [
    (.245,.151,.121,.046,0),(.294,.157,.149,.023,0),(.346,.153,.167,.008,-.003),(.399,.123,.145,.011,-.011),(.43,.074,.088,.011,-.017),(.443,.016,.037,.01,-.024)]],.71,28,.028,5)
   for i in range(15):
    u=i/7-.98
    self.stroke([(.14*u,-.149+.069*u*u,z0+.334-.026*u*u),(.125*u-.012,-.148+.063*u*u,z0+.377-.014*u*u),(.113*u-.022,-.079,z0+.433-.059*u*u),(.128*u-.025,.068,z0+.415-.063*u*u),(.14*u,.124-.057*u*u,z0+.333)],.008,.87)
  else:
   for k in [-1,1]:
    for j in range(7):
     self.stroke([(k*(.136+j*.0015),-.037+j*.01,z0+.259),(k*(.146-j*.0006),.006+j*.01,z0+.312),(k*.112,.096,z0+.319+j*.003)],.006,.87)

def bust(p,a,who):
 li=who=='li'
 s=Statue(p,a,'674A3E' if li else '915940')
 base='854B48' if li else '854340'
 # Polished rectangular granite pedestal and incised gold inscription
 foot=block(p,2.26,1.98,a)
 occupy(block(p,1.25,.83,a),'纪念像');SKIP.append(foot.buffer(.54))
 box(p,2.24,1.96,.048,.082,base,a,'大理石')
 box(p,2.26,1.98,.13,.063,base,a,'大理石')
 box(p,1.19,.878,.193,1.448,base,a,'大理石')
 box(p,1.194,.882,1.641,.026,tint(base,1.1),a,'大理石')
 def write(words,z,h,k=1.34):sign(words,s.xy(0,-.445),a,z,h,GOLD,k,mat='鎏金')
 write('李景宗' if li else '何维孜先生',1.448,.108 if li else .086)
 write('（1900-1981）' if li else '（1946-2022）',1.315,.038,1.13)
 if li:
  write('石门中学首任校长',1.244,.038)
  write('像关心自己的孩子一样关心学生',1.083,.052)
  write('像教育自己的孩子一样教育学生',.948,.052)
 else:
  write('1985-1995任石门中学校长',1.239,.033,1.06)
  write('維德維行',.997,.116,1.82)
 # stylised plaster cuts below the shoulders, notch lapels and tie
 s.loft([(1.667,.257,.173,.008,0),(1.798,.267,.181,.009,0),(1.863,.298,.205,.003,0),
         (1.97,.369,.212,.011,0),(2.082,.398,.179,.018,0),(2.134,.376,.165,.026,0),
         (2.166,.241,.136,.025,0),(2.198,.128,.101,.019,0)],.93,32,.032,6)
 s.loft([(2.108,.124,.114,.019,0),(2.23,.102,.113,.012,0),(2.357,.113,.128,.028,0)],1.07,20)
 for k in (-1,1):
  def cloth(pts,f):
   vs=[s.v(k*x,y,z) for x,y,z in pts]
   for j in range(2,len(vs)):face([vs[0],vs[j-1],vs[j]],tint(s.c,f+.04*(j%3)),BRONZE)
  cloth([(.014,-.224,1.86),(.242,-.168,2.054),(.192,-.165,2.076),(.22,-.13,2.117),(.126,-.106,2.204),(.076,-.169,2.07)],.97)
  cloth([(.113,-.098,2.207),(.019,-.181,2.106),(.083,-.19,2.049)],1.27)
  s.stroke([(k*.018,-.223,1.866),(k*.145,-.2,1.996),(k*.212,-.167,2.092),(k*.123,-.103,2.195)],.008,1.13)
  for j in range(4):
   s.stroke([(k*(.205+j*.029),-.147+j*.014,1.94+.036*j),(k*(.25+j*.03),-.136+j*.018,2.017+.023*j),(k*(.28+j*.019),-.103+j*.022,2.133)],.009,1.06)
 s.loft([(1.87,.041,.009,-.216,0),(2.055,.019,.011,-.195,0),(2.078,.026,.014,-.194,0),(2.105,.028,.008,-.187,0)],.83,8)
 s.head(2.214,who)
 feature('李景宗铜像' if li else '何维孜铜像',p,2.69,'人像',
         '四友图书馆柱廊前。参考 2026 年招生片 00:51 的深铜色半身像、圆眼镜与石座。' if li else '天佑楼前，参照 2023 年广州日报揭幕照片，保留方框眼镜和“維德維行”碑文。',5.8,round(degrees(a))+8,7,1)

def confucius():
 p=(118.42,-124.77);a=-.735
 s=Statue(p,a,'806044')
 occupy(block(p,2.28,1.82,a),'纪念像');SKIP.append(Point(p).buffer(2.68))
 box(p,2.51,2.1,.05,.08,'827C72',a,'石材')
 for w,d,z,h,c in [(2.53,2.12,.13,.17,'90877B'),(2.33,1.95,.3,.11,'C2AC8C'),(1.94,1.59,.41,.94,'867360'),(2.065,1.703,1.35,.11,'C2AB87'),(1.79,1.51,1.46,.069,'907961')]:
  box(p,w,d,z,h,c,a,'大理石')
 sign('孔子',s.xy(0,-.801),a,.935,.289,GOLD,1.39,mat='鎏金')
 # Wide, overlapping robes, feet, sash, a pair of bell sleeves and hands joined in salute
 for k in [-1,1]:s.blob(k*.218,-.271,1.623,.154,.25,.087,.86)
 s.loft([(1.575,.589,.44,.032,0),(1.711,.57,.421,.024,0),(1.993,.478,.356,.043,-.008),
         (2.421,.401,.314,.036,-.019),(2.744,.359,.267,.019,-.011),(2.987,.393,.296,.0,0),
         (3.23,.452,.272,.025,0),(3.33,.424,.226,.044,0),(3.426,.229,.153,.034,0),(3.466,.154,.139,.043,0)],1,64,.081,1.53)
 s.loft([(2.712,.382,.298,.016,0),(2.739,.39,.306,.013,0),(2.821,.383,.301,.019,0),(2.842,.364,.286,.021,0)],.69,36,.014)
 s.loft([(3.344,.165,.147,.024,0),(3.551,.136,.147,.004,0)],1,20)
 for j in [-1,1]:
  s.stroke([(j*.134,-.053,3.468),(j*.314,-.157,3.341),(j*.202,-.243,3.199),(-j*.203,-.271,2.979)],.037,1.22)
  s.loft([(2.272,.092,.15,-.189,j*.492),(2.376,.175,.257,-.218,j*.473),(2.632,.207,.319,-.221,j*.449),(2.926,.21,.324,-.201,j*.423),(3.127,.183,.292,-.133,j*.392),(3.314,.167,.205,-.018,j*.371),(3.384,.086,.107,.015,j*.314)],.96,36,.064,1.42)
  # Folded upper sleeve over the forearm
  s.loft([(2.573,.084,.1,-.421,j*.279),(2.78,.163,.155,-.43,j*.283),(3.057,.205,.169,-.409,j*.299),(3.178,.142,.152,-.418,j*.23),(3.197,.106,.134,-.428,j*.225)],1.04,24,.053,2.8)
  s.stroke([(j*.193,-.565,3.151),(j*.166,-.574,2.98),(j*.196,-.548,2.731),(j*.243,-.511,2.59)],.023,1.25)
  s.blob(j*.085,-.468,3.099,.139,.085,.079,1.16,18)
  for i in range(4):
   s.stroke([(j*.117,-.532,3.135-.021*i),(j*.073,-.553,3.139-.021*i),(-j*.008,-.547,3.128-.019*i)],.011,1.23)
 for j in [-1,0,1]:
  s.stroke([(.157+j*.069,-.26,2.682),(.094+j*.1,-.312,2.414),(-.012+j*.12,-.344,2.064),(-.137+j*.135,-.4,1.621)],.013,1.18)
 s.head(3.47,'kong')
 s.loft([(3.892,.119,.137,.024,0),(3.916,.163,.172,.014,0),(3.969,.158,.164,.014,0),(4.021,.107,.123,.02,0),(4.091,.087,.098,.022,0),(4.112,.024,.037,.022,0)],.83,24,.024)
 s.stroke([(-.223,.005,4.031),(.222,.005,4.031)],.016,1.28,0)
 s.loft([(3.145,.028,.036,-.269,-.018),(3.24,.099,.065,-.244,-.017),(3.363,.133,.083,-.204,.003),(3.476,.141,.097,-.132,0),(3.558,.115,.091,-.083,0)],.83,40,.069,2.98)
 for j in range(-5,6):
  u=j/5
  s.stroke([(.093*u,-.176+.046*u*u,3.54),(.119*u,-.236+.074*u*u,3.421),(.106*u-.017,-.301+.064*u*u,3.261),(.037*u-.02,-.298,3.145+.036*u*u)],.01,1.02)
 feature('孔子像',p,4.13,'人像','校友日导览图标于文叙楼一侧。采用拱手、长髯、宽袖的传统立像，姿态、材质与碑座为推定。',8.9,324,8,1)

def rest():
 # Entrance canopy at left in the final axial shot, 2026 film at 05:06.
 # Only the terracotta hips and pale posts are clear. Infer the dimensions
 # and open seats below from the adjacent walk. Separate from 魁星亭.
 c=ax(23.1,-17.8);a=A+.05
 def L(x,y):return loc(c,a,x,y)
 def V(x,y,h):return flat(L(x,y),h)
 occupy(block(c,6.18,5.05,a),'凉亭')
 for w,d,z,h,col in [(6.29,5.28,.051,.137,'958675'),(5.99,4.98,.188,.105,'E5D4BA')]:
  box(c,w,d,z,h,col,a,'石材')
 slab(c,5.63,4.66,.298,'E4DBCB',a,'地砖')
 for s in (-1,1):
  for t in (-1,1):
   p=L(2.475*s,1.976*t)
   for d,z,h,col in [(.462,.293,.158,'9B9185'),(.379,.451,.194,'B7A993'),(.306,.645,2.423,'F2E6D2'),(.376,3.068,.142,'D0B99B'),(.469,3.21,.178,'ECD7BC')]:
    box(p,d,d,z,h,col,a,'石材' if z<.6 else '灰泥')
   # Short braces under the overhanging purlins.
   for dx,dy in [(0,-t),(-s,0)]:
    tube(V(s*2.475,t*1.976,2.79),V(s*2.475+dx*.617,t*1.976+dy*.617,3.34),.057,'79402D',8)
  for x,y,w,d in [(2.475*s,0,.231,4.874),(0,1.976*s,5.941,.219)]:
   box(L(x,y),w,d,3.311,.213,'7F452C',a,'木材')
  # Granite benches on the sides, continuous central entrance and exit.
  for t in (-1,1):box(L(2.312*s,t*1.176),.433,.242,.293,.346,'A59C8D',a,'石材')
  box(L(2.312*s,0),.582,3.31,.639,.127,'C9C2B2',a,'石材')
  for t in (-1,0,1):box(L(2.569*s,t*1.456),.069,.074,.766,.419,'855838',a)
  box(L(2.57*s,0),.112,3.2,1.181,.093,'885234',a,'木材')
 for j in range(-5,6):box(L(j*.456,0),.091,5.366,3.503,.086,'9A5C38',a,'木材')
 # Four sloping surfaces terminate at a short ridge. Clay rolls follow
 # the pitch all the way to both hip caps, with a darker soffit.
 eaves=corners(c,7.012,5.831,a)
 for p,q in zip(eaves,eaves[1:]+eaves[:1]):
  def ridge(p):
   u,v=rot(delta(c,p),-a)
   return L(copysign(.591,u),0)
  rp,rq=ridge(p),ridge(q)
  def slope(t,k,h=0):
   xy=mix(mix(p,q,t),mix(rp,rq,t),k)
   return flat(xy,3.637+1.132*k+.113*k*k+h)
  n=round(dist(p,q)/.202)
  for j in range(n):
   u,v=j/n,(j+1)/n
   color=['B65030','BA4B2C','B44D2E','C35930'][(j*3)%4]
   for k in range(3):
    s,r=k/3,(k+1)/3
    quad(slope(u,s),slope(v,s),slope(v,r),slope(u,r),color)
   quad(slope(u,0,-.116),slope(u,0),slope(v,0),slope(v,0,-.116),'904328')
   wire([slope(u,k,.022) for k in [0,.45,.93]],.033,'D47044',6)
   tube(slope(u,0,.015),slope(u,.035,.015),.053,'9C4021',8)
  quad(slope(0,0,-.117),slope(0,1,-.117),slope(1,1,-.117),slope(1,0,-.117),'75442F')
  wire([slope(0,k,.056) for k in (0,.5,1)],.079,'D17042',8)
 tube(V(-.702,0,4.916),V(.702,0,4.916),.098,'B34B2B',10)
 feature('科学楼前凉亭',c,5.014,'景观','科学楼旁林荫里的开放休憩亭。参考招生片局部露出的红色坡屋面与浅色柱子，座凳、柱距和背面按场地推定。',15,242,12,1)

def monuments():
 layer='02 入校中轴'
 with group(layer,'李景宗铜像'):bust(ax(4.66,-13.27),A,'li')
 with group('03 教学与行政','何维孜铜像'):bust((106.68,-120.43),.3,'he')
 with group('03 教学与行政','孔子像'):confucius()
 with group('07 庭园','科学楼前凉亭'):rest()
