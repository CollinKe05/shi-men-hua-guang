"""由老校门、门廊、七彩广场和四友图书馆组成的入校轴线。"""
from architecture import *
from planting import planter
STONE='D8D3C6';PALE='EEE8D9';TRIM='AEA99C';DEEP='3D3933'
GATE=-86
def ironwork():
 # Each leaf is a single rigid part. In the viewer the hinge is also the pivot.
 for bay,(x,w) in enumerate([(0,4.26),(-4.575,2.99),(4.575,2.99)]):
  for s in [-1,1]:
   name='铁门'+str(2*bay+(s+1)//2)
   root=ax(x-s*w*.5,GATE-1.62)
   init=0.
   a=A+init*s
   def P(d,y=0):return loc(root,a,d*s,y)
   def V(x,z):return flat(P(x),z)
   l=w*.5-.028
   n=12 if not bay else 8
   def h(t):return (2.78 if not bay else 2.63)+(.577 if not bay else .319)*(1-cos(pi*t))*.5
   HINGES.append(dict(name=name,origin=root,sign=s,angle=init,length=l))
   with group('02 入校中轴',name,'铸铁'):
    for i in range(n+1):
     t=i/n;u=t*l;z=h(t)
     r=.052 if i in (0,n) else .022
     cyl(P(u),r,.338,z-.235,'2C3635',8)
     cyl(P(u),r*1.55,z+.06,.045,'A9864C',8)
     cyl(P(u),r*1.77,z+.105,.164,'2A302C',6,.002)
     if i:
      for off in [0,.273]:tube(V((i-1)*l/n,h((i-1)/n)-off),V(u,z-off),.04,'263330',6,cap=False)
      if i%2==0:
       mid=(i-1)*l/n
       for cz,r in [(h(t-1/n)-.136,.104),(.577,.114)]:
        wire([V(mid+r*cos(b),cz+r*sin(b)) for b in np.linspace(0,pi2,13)],.016,'5C5844',5)
       for f in (-1,1):
        wire([V(mid,.952+f*.195),V(mid+l/n,1.18+f*.187),V(mid,1.39+f*.19)],.014,'46504B',5)
       egg(V(mid,1.17),.04,.04,.046,'B59658',7,4)
    for z in (.367,.763,1.71):strip(P(0),P(l),.082,z,.071,'293531')
    box(P(l-.088),.139,.122,1.23,.318,'44473B',a)
    for z in (.621,2.096):cyl(P(0),.072,z,.239,'9D7A4A',8)
def forecourt():
 # The white inscription faces the gate. The bed is on its reverse,
 # inside the campus, leaving both sides of the roundel open.
 c=ax(0,-72.39)
 foot=LineString([loc(c,A,x) for x in [-3.945,3.945]]).buffer(1.726,quad_segs=12)
 occupy(foot,'花坛')
 for off,z,h,col in [(0,.103,.28,'AA674F'),(.073,.383,.082,'D1AE87'),(-.075,.465,.072,'553D2E')]:
  solid(foot.buffer(off),z,h,col,'石材')
 plane(foot.buffer(-.175),.544,'587639')
 flowers=['AC144A','C92659','ED4074','D52047','EC356B','DE3163']
 for i in range(41):
  for j in range(11):
   x=(i-20)*.265+R(-.045,.045);y=(j-5)*.265+R(-.045,.045)
   r=hypot(max(0,abs(x)-3.945),y)
   if r>1.43:continue
   p=loc(c,A,x,y)
   h=.65+.235*(1-r/1.48)+R(-.04,.04)
   egg(flat(p,h-.071),.218,.216,.162,pick(['658334','87A53D','557B41']),6,3,.146,mat='树冠')
   egg(flat(p,h+.036),.103,.103,.045,pick(flowers if r>1 or r<.61 else ['FFEBAA','FFB848','F6E6A1']),6,3,.174)
   planter(p,h+.064,'桃红' if r>1 or r<.61 else '明黄',11*i+j,.913+.142*sin(3*i+j))
 feature('校门花坛',c,1.1,'景观','白色校训牌背面，花池沿七彩广场横向展开。两侧绕行可往教学楼。',16,225,18,2)
def gate():
 def P(x,y=0):return ax(x,GATE+y)
 def B(x,y,w,d,z,h,col):box(P(x,y),w,d,z,h,col,A,'石材' if min(w,d,h)>.23 else None)
 occupy(block(P(0),16.6,5.45,A),'建筑')
 # 三孔门洞，四组垂直装饰柱
 B(0,0,16.6,5.38,6.03,3.27,STONE)
 for s in [-1,1]:
  aa=A if s<0 else A+pi
  B(0,2.72*s,16.68,.21,6.94,2.28,'E1DCCD')
  B(0,2.66*s,16.78,.39,6.02,.19,PALE)
  B(0,2.71*s,16.82,.29,9.16,.16,'DBD5C5')
  for k in range(-36,37):
   B(.226*k,s*2.741,.102,.168,6.27,.65,TRIM)
   B(.226*k,s*2.733,.112,.174,9.25,.23,PALE)
  for k in range(-9,10):panel(P(k*.87,s*2.833),aa,.014,7.12,2.04,'C3BCAF')
  sign('校學中門石' if s<0 else '石門中學校',P(0,2.867*s),aa,8.13,1.187,'323333',2.44)
 for k,x in enumerate([-6.54,-2.61,2.61,6.54]):
  outside=k in [0,3]
  B(x,0,.77,5.32,.24,5.87,STONE)
  if outside:
   B(copysign(7.54,x),0,1.51,5.35,.22,5.95,STONE)
   for j in range(11):
    for s in [-1,1]:panel(P(copysign(7.54,x),s*2.69),A if s<0 else A+pi,1.38,.34+j*.52,.019,'B7B4A9')
  for s in [-1,1]:
   B(x,s*2.65,1.02,.31,.22,.45,'B6B2A7')
   for j in range(-2,3):
    d=.24-.042*abs(j)
    B(x+j*.18,s*(2.64+d*.5),.156,d,.67,5.53,PALE if j%2==0 else STONE)
    for hz in (6.25,9.34):
     B(x+j*.176,s*(2.81+d*.7),.164,d+.14,hz-.43+.09*abs(j),1.04-.216*abs(j),PALE if j%2==0 else 'C3BDB1')
  for j in range(-2,3):B(x+j*.176,0,.16,5.56,9.27,.498-.113*abs(j),STONE)
  for j in range(3):B(x,0,.871-j*.05,5.53-j*.054,5.53+j*.15,.13,PALE)
 # 两翼传达室
 for s in [-1,1]:
  x=13.24*s
  occupy(block(P(x,.18),9.9,5.14,A),'建筑')
  B(x,.18,9.88,5.14,.12,4.16,'D0CBB9')
  B(x,.18,10.26,5.59,3.94,.25,TRIM)
  B(x,.18,10.2,5.55,4.12,.99,STONE)
  B(x,.18,10.36,5.61,5.02,.153,PALE)
  for j in range(39):B(x+(j-19)*.249,-2.469,.112,.28,5.14,.2,STONE)
  for j in [-1,0,1]:
   xx=x+2.88*j
   for ss in [-1,1]:
    aa=A if ss<0 else A+pi
    window(P(xx,.18+ss*2.57),aa,1.69,1.05,1.58,'3D514C','DDD8C6',5)
    for z in (1.27,2.33):panel(P(xx,.18+ss*2.651),aa,1.70,z,.04,'C9C6BA')
   for k in range(-2,3):B(xx+k*.295,-2.439,.139,.125,2.83,1.16,TRIM)
  B(s*18.01,.18,.36,5.25,.13,4.01,PALE)
  # 花池和苏铁
  B(13.25*s,-3.79,10.45,2.06,.116,.46,'A16351')
  B(13.25*s,-3.79,10.7,2.21,.55,.113,'CCA47D')
  B(13.25*s,-3.79,10.36,1.91,.654,.093,'823D39')
  for j in range(29):
   p=P(13.25*s+(j-14)*.354,-4.285)
   egg(flat(p,.79),.263,.396,.142,pick(['65853D','466C37','709348','688246']),6,3,.13,mat='树冠')
   for row in [-1,1]:planter(loc(p,A,0,row*.15),.888,'桃红',j+row,1.25)
  for j in [-1,0,1]:
   inst('苏铁','09 植被','门前苏铁',P(13.25*s+j*3.3,-3.51),.71,R(-2,2),R(.91,1.13))
 ironwork()
 for i in (-1,1):
  B(2.61*i,-3.55,1.84,1.26,.15,.46,'A36C51')
  B(2.61*i,-3.55,1.882,1.291,.574,.073,'D59C72')
  B(2.61*i,-3.55,1.775,1.213,.647,.034,'64432D')
  for k in range(-2,3):
   center=P(2.61*i+k*.339,-3.54)
   egg(flat(center,.713),.249,.532,.132,'668339',6,4,.15,mat='树冠')
   for n in [-1,0,1]:
    if n>=0 and abs(k)<2:continue
    planter(loc(center,A,0,n*.385),.779,'明黄',k*1.618+n,1.174)
  # A pair of narrow planters flanking the central opening, clear of the gate arc.
  pot=P(2.61*i,-3.305)
  cyl(pot,.277,.597,.51,'823E2D',12,.353)
  cyl(pot,.384,1.061,.104,'AC5E46',12)
  cyl(pot,.33,1.155,.034,'5C4033',12)
  cyl(pot,.053,1.16,.78,'584631',8)
  for j in range(9):
   p=loc(pot,j*2.4,.236)
   egg(flat(p,1.547+.154*(j%3)),.271,.255,.32,['508346','537139','75935A'][j%3],7,5,mat='树冠')
   if j%3!=2:inst('庭院灌丛','09 植被','庭院灌丛',p,1.383+.184*(j%3),j*2.383,.723)
   egg(flat(loc(p,j*2.4,.191),1.594+.144*(j%3)),.049,.047,.051,'D94734',6,4)
 # Narrow vertical plate visible next to the opening in the close-up.
 B(7.27,-2.731,.525,.087,1.17,2.95,'ECE8DA')
 sign('南海区少年科学院',P(7.27,-2.783),A,2.523,.229,'304C46',1.32,True,True)
 sign('S',P(7.27,-2.784),A,3.895,.271,'166B52',bold=True)
 for x in [-4.58,-1.52,1.52,4.58]:
  cyl(P(x,-1),.034,5.67,.44,'73503D',6)
  egg(flat(P(x,-1),5.439),.445,.445,.361,'C23421',12,6)
  for zz in (5.087,5.77):cyl(P(x,-1),.161,zz,.06,'D19C40',8)
  cyl(P(x,-1),.063,4.808,.28,'BA3D20',6)
 B(0,0,16.1,5,.106,.14,'CDC5B5')
 stairs(P(0,-2.5),A,16.45,2,.067,.39,.106)
 # 屋顶旗杆与旗面
 cyl(P(0),.056,9.22,2.46,'C4C4B7',10,mat='金属')
 egg(flat(P(0),11.72),.083,.083,.084,'D0A452')
 from sports import red_flag
 red_flag(P(0),A,11.6,1.624)
 feature('石门校门',P(0),9.82,'地标','北环路入口。三孔门洞、六扇可开合铁门、灯笼、花池与两翼门房。门扇纹样按实景推定。',35,45,9,0)
def diamonds(x,y,z,size,count,step):
 for i in range(count):
  xx=x+(i-(count-1)/2)*step
  for ds,dd,co in [(1.17,0,'A79F8A'),(1.071,-.014,'F4ECD8'),(.902,-.03,'425148')]:
   face([flat(ax(xx+dx*size*ds,y+dd),z+dz*size*ds) for dx,dz in ((.5,0),(0,.5),(-.5,0),(0,-.5))],co)
  for dx,dz in [(.14,0),(-.14,0),(0,.14),(0,-.14)]:
   panel(ax(xx+size*dx,y-.046),A,.075,z+dz*size-.041,.082,'CCCBB7')
def library():
 def B(x,y,w,d,z,h,col):box(ax(x,y),w,d,z,h,col,A)
 occupy(block(ax(0,1.5),20,16.45,A),'建筑')
 occupy(block(ax(0,-8.6),11.1,4.19,A),'建筑')
 box(ax(0,1.46),20,16.44,.12,9.32,'985B43',A,'红砖')
 B(0,1.46,20.32,16.72,.09,.55,'9D9382')
 B(0,-6.82,10.79,.28,.61,8.87,'EAD8BD')
 B(0,1.46,20.53,16.85,9.32,.35,CREAM)
 B(0,1.46,20.26,16.52,9.63,.421,'E6D6C0')
 slab(ax(0,1.46),19.72,16.13,10.058,'A0A39C',A)
 rail(corners(ax(0,1.46),20,16.41,A),.28,10.06,.4,BONE,True)
 B(.03,3.4,4.66,5.8,10.07,1.83,'AE7655')
 B(.03,3.4,5.12,6.18,11.85,.26,'E3D5BA')
 for s in [-1,1]:
  for i in range(2):
   for j in range(4):
    zz=1.18+i*4.33
    window(ax(s*10,(j-1.5)*3.83+1.46),A+s*pi/2,1.77,zz,2.59,'3D4140','EADFC9',4)
   if s==1:
    for j in range(5):
     window(ax((j-2)*3.86,9.68),A+pi,2.06,zz,2.59,'465555','EADBC0',4)
   x=s*7.54
   B(x,-6.809,2.5,.16,zz-.17,3.33,'F3E5CC')
   window(ax(x,-6.911),A,2.12,zz,2.99,'3F4240','4C3A32',4)
   for h in [1.02,2.03]:panel(ax(x,-6.985),A,2.13,zz+h,.073,'483A32')
  for j in (-1,1):
   B(s*7.54+1.16*j,-6.88,.141,.128,1.01,3.31,'F4ECD7')
 B(0,-8.735,10.39,4.12,.14,.67,'D6CBB7')
 B(0,-8.735,10.4,4.11,5.01,.536,'E4DFCC')
 B(0,-8.8,10.98,4.57,10.15,.46,'F2E5CB')
 B(0,-8.83,11.32,4.8,10.51,.196,'F6ECDC')
 B(0,-8.82,10.98,4.32,10.636,1.141,'F5EDDB')
 B(0,-8.83,11.2,4.61,11.756,.114,'FFF1DA')
 sign('館書圖友四',ax(0,-11.009),A,11.177,.657,'393B37',2.81)
 for x in [-4.77,-1.59,1.59,4.77]:
  p=ax(x,-10.41)
  B(x,-10.41,.81,.81,.14,.671,'C9C1B3')
  cyl(p,.377,.798,9.197,'F5EBD9',16,.304)
  for z,r,h in ((.817,.45,.11),(.925,.397,.13),(9.671,.372,.146),(9.818,.401,.206),(10.01,.447,.145)):cyl(p,r,z,h,'E1D7BF',16)
  for j in range(12):cyl(loc(p,A+j*pi/6,.401),.036,9.834,.156,'B7AD9A',5)
  B(x,-10.4,.94,.94,10.069,.125,PALE)
 for i in [-1,0,1]:
  x=i*3.18
  for j in [0,1]:
   z=.825+4.71*j
   if not i and not j:door(ax(0,-6.991),A,2.05,z,3.71,'302D29','655141')
   else:window(ax(x,-6.994),A,1.89,z+.338,3.19,'333C3E','543F30',4)
   if i or j:
    B(x,-10.389,3.175,.304,z,.877,'EDE3CE')
    B(x,-10.39,3.18,.39,z+.817,.093,'F5EFD9')
    diamonds(x,-10.558,z+.422,.65,3,.932)
  for k in range(-1,2):
   for rad in (.28,.38,.48):
    wire([flat(ax(x+k*.949+rad*cos(t),-10.824),5.026+rad*sin(t)) for t in np.linspace(0,pi,9)],.016,'9F998E',4)
 for s in [-1,1]:
  for z in [.81,5.54]:B(s*4.84,-8.52,.297,3.79,z,.85,'EBE1CC')
 stairs(ax(0,-10.786),A,2.51,5,.138,.314,.118)
 feature('四友图书馆',O,11.95,'地标','红砖馆舍与四柱门廊，门楣题字按照片从右往左读。现作校史展示空间。',34,44,14,0)

def sculpture():
 # 以正面影像定形的银色飘带与上方圆球
 center=ax(0,-24.3)
 def P(x,y):return loc(center,A,x,y)
 def circle(r):return Point(center).buffer(r,quad_segs=24)
 # The basin and its island have separate faces. Water never overlaps
 # an opaque horizontal cap and the bronze rail is open between posts.
 solid(circle(6.56),.168,.099,'AB6E55','石材')
 solid(circle(6.18),.267,.042,'52827B')
 solid(circle(6.41).difference(circle(6.03)),.267,.292,'AB8571','石材')
 solid(circle(6.51).difference(circle(5.96)),.559,.116,'E0C9AB','石材')
 solid(circle(1.936),.308,.932,'474C4B','大理石')
 with group('02 入校中轴','广场雕塑 · 锦鲤池','水面'):
  plane(circle(6.032).difference(circle(1.936)),.582,'498987')
  occupy(circle(6.035),'水域')
 for j in range(32):
  t=j*pi2/32
  p=loc(center,t,6.276)
  cyl(p,.033,.674,.482,'978065',8,mat='金属')
  cyl(p,.059,.673,.086,'79644B',8)
 for h,rad in [(.826,.013),(1.13,.036)]:
  wire([flat(loc(center,t*pi2/96,6.276),h) for t in range(97)],rad,'A48B67',7,mat='金属')
 # lower and upper outlines in the photograph
 path3=curve([(.02,0,1.14,1.62,.96),(0,0,1.77,1.29,.76),(.57,.1,2.19,.60,.58),(.797,.14,2.61,.462,.487),(.24,.26,2.5,.635,.548),(-.464,.177,2.81,.608,.496),(-.672,.049,3.47,.403,.38),(-.242,-.11,3.995,.378,.338),(.363,-.11,4.47,.48,.431),(.371,.083,5.17,.306,.245),(.227,.119,5.731,.218,.242),(-.193,.041,6.17,.269,.3),(-.64,.04,6.169,.362,.32),(-.745,.03,6.051,.186,.195)],6)
 prev=None
 for i,(x,y,z,r,s) in enumerate(path3):
  q=path3[max(0,i-1)];t=path3[min(len(path3)-1,i+1)]
  ang=atan2(t[2]-q[2],t[0]-q[0])-pi/2
  pts=[flat(P(x+cos(u)*r*cos(ang),y+s*sin(u)),z+cos(u)*r*sin(ang)) for u in np.arange(16)*(pi/8)]
  if prev:
   for j in range(16):quad(prev[j-1],prev[j],pts[j],pts[j-1],tint('A9B6BB',.94+.09*cos(j*pi/8)),'金属')
  prev=pts
 egg(flat(P(-.562,.031),6.869),.373,.371,.389,'C0C8C8',20,12,mat='金属')
 feature('广场雕塑',center,7.45,'地标','四友图书馆前，银色飘带与圆球立在环形锦鲤池中央。',19,42,13,2)
def plaza():
 # 铺地模数、边带、前庭花坛
 slab(ax(0,-48),27.8,74.5,.128,'D9D4C8',A)
 for k in range(18):
  for j in range(-3,4):
   slab(ax(j*3.9,-13.6-4.07*k),3.855,4.032,.137,tvar('E0DBCF',.028),A,'地砖')
 for s in [-1,1]:
  for d in (4.93,11.89):
   slab(ax(s*d,-51),.186,66.76,.152,'A29A87',A)
  for j in range(4):
   k=-40.6-11.18*j
   p=ax(s*13.43,k)
   box(p,2.66,10.35,.137,.304,'B4A796',A)
   box(p,2.48,10.13,.44,.29,'588144',A)
   for t in range(3):
    inst('香樟'+str((j+t)%5),'09 植被','七彩广场行道树',ax(s*13.43,k+3.268*(t-1)),.47,R(-pi,pi),R(.825,1.10))
  for j in range(4):
   inst('香樟'+str((j+2)%5),'09 植被','图书馆庭树',ax(s*(11.69+(j%2)*2),-12.96-j*6.04),.134,R(-pi,pi),R(1.05,1.36))
  for j in range(2):
    inst('木棉','09 植被','门前木棉',ax(s*(9.21+7.14*j),-77.72+1.21*j),.114 if not j else .044,R(-pi,pi),(.97,.918,1.24-j*.098))
  for i in range(7):
   x=s*(19.92+i*6.43)
   inst('香樟'+str((2+i)%5),'09 植被','北环路绿带',ax(x,-99),.089,R(-pi,pi),R(.86,1.18))
 for d in (-39,-52,-65,-78):slab(ax(0,d),27.21,.213,.156,'A89E87',A)
 for r,col in [(10.2,'AB6954'),(9.9,'D6B49A'),(9.6,'AC5949'),(9.3,'D5A080'),(7.9,'B5614E'),(7.6,'C59372')]:disk(ax(0,-24.3),r,.181-r*.002,col,64)
 # 入口前方花境与镂空汉字
 box(ax(0,-34.9),13.8,4.28,.151,.34,'BBA78B',A,'石材')
 box(ax(0,-34.9),13.42,4.01,.479,.185,'5C8145',A)
 box(ax(0,-34.9),12.89,3.59,.65,.141,'744658',A)
 for i,ch in enumerate('石门欢迎您'):
  for tri in glyph(ch,True):
   face([flat(ax((2-i)*2.46-x*2.063,-34.9+y*2.88),.817) for x,y in tri],'BACF54','草地')
 for j in range(63):
  for k in (-1.829,1.829):
   egg(flat(ax((j-31)*.203,-34.91+k),.779),.155,.195,.173,pick(['719246','809833','688736']),6,3,.17)
 with group('02 入校中轴','入校校训牌'):
  disk(ax(0,-74.9),6.47,.166,'B67D61',56,mat='石材')
  disk(ax(0,-74.9),6.19,.172,'D59879',56,mat='地砖')
  box(ax(0,-74.9),7.21,.94,.174,.184,'D7D7C9',A,'石材')
  for s in [-1,1]:box(ax(s*2.68,-74.9),.946,.417,.358,.31,'DCDBD0',A,'石材')
  box(ax(0,-74.9),7.14,.321,.668,1.314,'F4F2E8',A,'石材')
  sign('任重道远 毋忘奋斗',ax(0,-75.072),A,1.317,.423,'205D48',1.34)
  panel(ax(0,-74.731),A+pi,7.04,.711,1.219,'AB6837')
  sign('石门中学欢迎您',ax(0,-74.707),A+pi,1.336,.396,'F2E5C2',1.43)
  for s in [-1,1]:
   for j in range(2):inst('苏铁','09 植被','校训牌旁苏铁',ax(s*(5.17+1.35*j),-74.75),.169,R(-1,1),R(.86,1.02))
   for j in range(4):
    xx=s*10.614;y=-60.8+j*5.16
    box(ax(xx,y),.219,4.93,.152,2.68,'477E9B' if s<0 else 'A6B757',A)
    panel(ax(xx-.119*s,y),A-pi/2*s,4.578,.41,2.22,'E7ECE2')
    for k in range(3):
     panel(ax(xx-.123*s,y+k*1.465-1.45),A-pi/2*s,1.28,1.08,1.319,['96B4B3','ABC69F','B5C7D2'][k])
     for m in range(3):panel(ax(xx-.128*s,y+k*1.465-1.45),A-pi/2*s,1.27,.66+.111*m,.036,'8C8F8B')
 feature('七彩广场',ax(0,-53),.85,'景观','校门向西南通往老图书馆的林荫中轴，铺地、花坛和行道树按航拍推定。',91,43,42,1)
def entrance():
 with group('02 入校中轴','校门 · 门楼与两翼'):gate()
 with group('02 入校中轴','校门花坛'):forecourt()
 with group('02 入校中轴','四友图书馆 · 校史馆'):library()
 with group('02 入校中轴','七彩广场 · 铺装花池'):plaza()
 with group('02 入校中轴','广场雕塑'):sculpture()
