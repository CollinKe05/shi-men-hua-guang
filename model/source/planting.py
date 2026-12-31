"""Small planting details. All decorative randomness is local."""
from core import *

def blossom(p,r,angle,col,mat='花瓣',petals=5):
 # Each petal is folded about its midrib. Its rim rises above the centre.
 x,y,z=p
 def v(a,d,h):return (x+r*d*cos(a),y+r*d*sin(a),z+r*h)
 for i in range(petals):
  a=angle+i*pi2/petals
  base=v(a,.058,.018)
  tip=v(a,1+.119*sin(a*3.1),.181+.153*cos(a*5))
  l=v(a-.594,.613,.369);q=v(a+.594,.684,.283)
  face([base,l,tip],tint(col,.981),mat)
  face([base,tip,q],tint(col,1.161),mat)
 for i in range(4):
  face([(x,y,z+.311*r),v(angle+i*pi/2,.251,.118),v(angle+(i+1)*pi/2,.251,.118)],'FFC44F',mat)

def spear(p,a,r,z,width,color,mat):
 tip=flat(loc(p,a,r),p[2]+z)
 m=flat(loc(p,a,.47*r),p[2]+z*.69)
 for sign in [-1,1]:
  mid=flat(loc(p,a,.49*r,width*sign),p[2]+z*.66+.014)
  face([p,mid,tip,m] if sign==1 else [p,m,tip,mid],tint(color,1+.089*sign),mat)

def cultivars():
 rand=random.Random(712)
 for name,colors in [('桃红',['DB1861','AC1648','E41C65','FC5579','AB0044']),
                     ('明黄',['F3B128','FFE27A','F6C83B','FFD646']),
                     ('朱红',['C43534','CE4332','BE3A2F','DF473F'])]:
  with group('预制','花床'+name,'花瓣'):
   for j in range(17):
    a=j*2.4
    v=flat(loc((0,0),a,.064*rand.random()),-.058)
    spear(v,a,rand.uniform(.127,.205),rand.uniform(.068,.168),.033,rand.choice(['5A8031','548338','397343','87A231']),'花瓣')
   for j in range(9):
    a=2.399*j
    p=flat(loc((0,0),a,.153*sqrt(j/8)),rand.uniform(.073,.151)-.043*j/9)
    blossom(p,rand.uniform(.046,.082),a,rand.choice(colors))
 with group('预制','庭院绿植','花瓣'):
  for j in range(41):
   a=j*2.39996;w=rand.uniform(.028,.066)
   p=flat(loc((0,0),a,rand.uniform(.02,.28)),0)
   spear(p,a,rand.uniform(.213,.41),rand.uniform(.243,.623),w,rand.choice(['436D2E','628D3B','7CAA48','4E773D','719854']),'花瓣')
 with group('预制','庭院灌丛','花瓣'):
  for j in range(47):
   a=j*2.39996
   p=loc((0,0),a,.31*sqrt(j/46))
   stem=flat(p,.01)
   h=(.27+rand.uniform(.021,.16))*(1.07-.31*j/47)
   tip=flat(loc(p,a,.157),h)
   tube(stem,tip,.013,'69593A',3,.006,'花瓣',False)
   for k in range(3):
    spear(mix(stem,tip,.47+k*.214),a+k*2.396,.175,.09,.069,
       rand.choice(['708D38','407531','7C9E39','5B7B31']),'花瓣')

def planter(p,h,kind,index,scale=1):
 inst('花床'+kind,'09 植被','花床'+kind,p,h,index*2.39996,scale)

def palm_bed(p,h):
 for i in range(15):
  q=loc(p,i*2.39996,1.21*sqrt(i/15))
  inst('庭院绿植','09 植被','庭院绿植',q,h,i*.797,.74+.188*sin(i*1.486))

def kapok(source,tip,col,wood):
 # Compact clusters at the tips of tapered twigs. The tree prototype is
 # instanced across the campus, including on both sides of the old gate.
 tube(source,tip,.024,wood,4,.009,'植被',False)
 a=tip[0]*92.782+tip[1]*7.34
 for j in range(3):
  end=flat(loc(tip,a+2.398*j,.085+.022*j),tip[2]+.041*j)
  blossom(end,.109+.024*sin(a*11+j),a+j,col,'植被')
