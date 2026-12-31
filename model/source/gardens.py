"""通行空间、英语角及图书馆后的竹丛。"""
from architecture import *

def rainwalk():
 # End walls are almost parallel. Use a common frame and stop posts inside
 # the narrower end of the opening, including room for the gutter.
 c=(-63.11,-45.145);a=.177
 def L(x,y):return loc(c,a,x,y)
 def B(x,y,w,d,z,h,col,mat=None):box(L(x,y),w,d,z,h,col,a,mat)
 with group('05 桥与湖岸','风雨廊 · 荟萃楼与4号楼'):
  for s in (-1,1):
   for k in (-6.88,-2.293,2.293,6.88):
    B(1.325*s,k,.233,.237,.116,.435,'B4B7AF','石材')
    B(1.325*s,k,.138,.143,.51,2.492,'E4EBE4','金属')
    for t in (-1,1):
     tube(flat(L(1.325*s,k),2.54),flat(L(1.325*s,k+t*.563),3.121),.047,'627B79',6,mat='金属')
   B(1.383*s,0,.155,15.482,3.016,.197,'476B68','金属')
   B(1.533*s,0,.153,15.573,3.155,.121,'51817E','金属')
   for k in range(16):
    u,v=-7.735+.967*k,-7.735+.967*(k+1)
    def V(x,y):return flat(L(s*x,y),3.519-.152*x)
    quad(V(0,u),V(1.534,u),V(1.534,v),V(0,v),'9EC6C7' if k%4 else 'B7D5D1','金属')
    tube(V(0,u),V(1.535,u),.042,'E5E9E4',6,mat='金属')
   tube(V(0,v),V(1.531,v),.043,'EAEEE9',6,mat='金属')
  tube(flat(L(0,-7.765),3.532),flat(L(0,7.77),3.532),.073,'427B76',7,mat='金属')
  for off in (-6.89,-2.29,2.29,6.89):B(0,off,2.81,.138,2.995,.16,'557676','金属')
  occupy(block(c,3.221,15.49,a),'雨廊')
  path([L(0,-12.93),c,L(0,12.436)],3.18)
  path([L(-9,-8.182),L(0,-8.182),L(9,-8.19)],3.165)
  path([L(-10,8.32),L(0,8.32),L(10,8.32)],3.14)
  feature('风雨廊',c,1.734,'景观','荟萃楼与 4 号楼之间有顶的南北向步行通道，两端接宿舍楼步道。',12.5,11,2.5,2)
 with group('08 小品','芝庭堂后路 · 围栏'):
  # Keep the wall entirely beyond the canteen and on the campus side of the road.
  ps=[(38,78.158),(41.34,79.362),(44.527,81.776),(128.725,81.723),(131.658,79.52),(134.812,78.456)]
  rail(ps,.241,.092,.401,'CCC3B1')
  for p,q in zip(ps,ps[1:]):
   n=ceil(dist(p,q)/4.288)
   for j in range(n):
    m=mix(p,q,j/n)
    box(m,.337,.344,.14,1.763,'D8C6AB',angle(p,q))
    box(m,.412,.407,1.859,.137,'ECE2CF',angle(p,q))
   fence([p,q],.481,1.192,'596D66',.364,.023,2)
  path([(42.13,72),(44.23,77.658),(47.543,80.363),(126.557,80.416),(129.84,77.906),(130.06,69)],2.493,'C3BDB1',3)
  occupy(geoline([(43.73,77.35),(47.13,80.33),(126.977,80.35),(130.23,77.9)],3.73))
  feature('芝庭堂后路',(85.3,80.4),1.25,'景观','沿饭堂南墙与洪湖路围栏之间穿行，两头通向校园。',14.7,269,4,2)

def bamboo():
 # One small grove reused with varied rotation and height. Nodes, branches
 # and inset leaves use a separate mesh from the nearby large tree crowns.
 with group('预制','青竹'):
  for k in range(5):
   a=k*2.399
   p=loc((0,0),a,.267)
   H=R(3.337,5.412)
   def Q(t):return flat(loc(p,a,.52*t*t),H*t)
   for j in range(9):
    u,v=j/9,(j+1)/9
    tube(Q(u),Q(v),.038-.022*u,'698B47',5,.038-.022*v,cap=False)
    tube(Q(v-.008),Q(v),.042-.022*u,'9CAE59',5,cap=False)
    if j<3:continue
    b=a+1.86*j
    branch=R(.49,.937)
    x,y,z=Q(v)
    tail=loc((x,y),b,branch)
    tube(Q(v),flat(tail,z+.22),.014,'658341',4,.006,cap=False)
    for m in range(7):
     t=(m+1)/7
     o=mix((x,y),tail,t)
     c=b+(-.97 if m%2 else .97)+R(-.37,.37)
     length=R(.308,.476)
     def V(r,l,h):return flat(loc(o,c,r,l),z+.22*t+h)
     face([V(0,0,0),V(length*.42,-.049,.026),V(length,0,-.122),V(length*.466,.044,.03)],pick(['679043','588036','799B3C','91A94D']))

def english_corner():
 bamboo()
 with group('08 小品','英语角 · 石桌和竹林'):
  for x,y in [(-4.47,15.76),(4.61,16.37),(7.096,20.696)]:
   p=ax(x,y)
   # Broad circular tops, tapered stone foot, cylindrical stools.
   cyl(p,.352,.122,.69,'9B9C92',14,.231,'石材')
   cyl(p,.428,.698,.136,'B5AFA3',18,.761,'石材')
   cyl(p,.764,.827,.088,'D1CABC',24,mat='石材')
   occupy(Point(p).buffer(.791),'构筑物')
   for i in range(4):
    q=loc(p,A+i*pi/2+x*.143,1.22)
    cyl(q,.229,.124,.376,'A7A59B',10,.205,'石材')
    cyl(q,.245,.479,.101,'C7C3B7',12,mat='石材')
    occupy(Point(q).buffer(.261),'构筑物')
  for j,(x,y) in enumerate([(-7.4,12.074),(-6.19,11.615),(-4.86,11.111),(-3.47,11.017),(3.38,11.31),(4.77,11.242),(6.318,11.845),(7.683,12.442),(9.422,18.68),(9.781,20.362),(9.521,22.1)]):
   p=ax(x,y)
   inst('青竹','09 植被','英语角 · 竹林',p,.198,R(-pi,pi),R(.773,1.18))
   cyl(p,.762,.108,.156,'ABAB98',12,mat='石材')
   cyl(p,.689,.259,.026,'7F9D45',12)
   occupy(Point(p).buffer(.735))
  p=ax(3.19,20.081)
  a=A+pi
  for s in (-1,1):box(loc(p,a,.868*s),.102,.11,.128,1.805,'785741',a,'木材')
  box(p,2.334,.109,1.12,.783,'675039',a,'木材')
  sign('英语角',loc(p,a,0,-.067),a,1.64,.289,'FFEABD',1.36)
  sign('ENGLISH CORNER',loc(p,a,0,-.068),a,1.308,.115,'F4E7C9',1.219)
  occupy(block(p,2.338,.176,a),'构筑物')
  yard(block(ax(1.124,16.347),17.411,11.411,A),'CCBCA4')
  path([ax(.014,11),ax(.014,17),ax(.014,23.811)],3.42)
  feature('英语角',ax(.6,16.22),1.87,'景观','四友图书馆背后的小院，竹荫中摆有圆石桌与石凳。',11.916,225,15,2)
