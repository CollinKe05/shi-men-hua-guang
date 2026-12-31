"""Gallery joins, skywalks and cross-street bridges.

Ports are specified on a real edge of a wing. The same port drives the notch
in the parapet, the cut through existing decoration and the end of the deck.
"""
from circulation import *
from water import parapet,yuquan_crossing

class Port:
 def __init__(self,g,side,u,width):
  self.g=g;self.side=side;self.u=u;self.width=width
  self.a=g.a+{'right':0,'front':pi/2,'left':pi,'back':-pi/2}[side]
  self.c=g.P(*dict(right=(g.W,u),left=(-g.W,u),front=(u,g.D),back=(u,-g.D))[side])
 def point(self,z):return loc(self.c,self.a,z)
 def open(self,f):
  self.g.gap(self.side,f,self.u,self.width)
 def tip(self):return self.point(-1.015)

def connect(wings,trips):
 shared_roofs=[]
 def G(name,i=0):return wings[name,i]
 def end(g,s,w=None):return Port(g,'right' if s>0 else 'left',g.mid,w or g.passwidth-.125)
 def front(g,x,w):return Port(g,'front',x,w)
 def back(g,x,w):return Port(g,'back',x,w)
 def record(title,f,points,lo,hi,kind='连廊'):
  trips.append(dict(name=title,title=title,kind=kind,level=f,start=lo,end=hi,path=[[round(u,5),round(v,5)] for u,v in points]))
 def link(a,b,levels,title,via=(),width=None,canopy=False,supports=False,landings=False):
  width=width or min(a.width,b.width)
  center=[a.c,*via,b.c];d=dist(a.c,b.c)
  close=d<.674
  ca,cb=a.g,b.g
  if close and abs(cos(a.a-b.a))<.87:raise ValueError((title,'bad seam'))
  if len(center)>2 and canopy:
   # Start/end tangent follows the bridge socket. Curve only the free span.
   center=curve(center,4)
  length=[0]
  for p,q in zip(center,center[1:]):length.append(length[-1]+dist(p,q))
  def edge(i):
   p=center[i]
   angle0=a.a if not i else b.a+pi if i==len(center)-1 else angle(center[i-1],center[i+1])
   w=a.width if i==0 else b.width if i==len(center)-1 else width
   if landings and 0<i<len(center)-1:
    # A skew deck can lose more than half of its usable width at a
    # square opening. Intersect equal-offset sides at each bend.
    before=angle(center[i-1],p);after=angle(p,center[i+1])
    half=atan2(sin(after-before),cos(after-before))*.5
    angle0=before+half
    w/=cos(half)
   return [loc(p,angle0,.0,k*w/2) for k in (-1,1)]
  slices=[edge(i) for i in range(len(center))]
  shape=union_all([Polygon([*s,*t[::-1]]).convex_hull for s,t in zip(slices,slices[1:])])
  red_cover=ca.name in ('天佑楼','文叙楼') and cb.name in ('天佑楼','文叙楼') and levels[-1]==7
  if red_cover:shared_roofs.append(shape)
  if not close:occupy(shape,'连廊')
  for f in levels:
   a.open(f);b.open(f)
   y=ca.E(f);z=cb.E(f)
   deck=(ca.name+f' · {f:02d}F 连廊') if ca.name==cb.name else STATE[1]
   with group(STATE[0],deck):
    # Below the finished tile, an expansion-joint seat overlaps both bearings.
    # This also covers sub-millimetre rounding between independent mesh grids.
    for p,level in [(a,y),(b,z)]:
     box(p.c,.134,p.width-.085,level-.154,.149,'C9BDAD',p.a,'石材')
    hs=[y+(z-y)*t/max(.001,length[-1]) for t in length]
    def inside(p):
     if p.side=='back':return p.g.P(p.u,p.g.mid)
     if p.side=='front':return p.g.P(p.u,p.g.mid)
     return p.tip()
    record(title,f,[inside(a),*center,inside(b)],y,z)
    if close:
     solid(shape.convex_hull,y-.213,.213,'E5DECD','石材')
     continue
    # Both bends and the two end seats share one slab. A convex hull of
    # individual slices can overlap the next slice at an acute bend.
    if landings:
     assert abs(y-z)<.001 and shape.is_valid
     solid(shape,y-.239,.239,'ECE7D8','石材')
     for seat in slices[1:-1]:
      for p in seat:
       if f==levels[0]:cyl(p,.149,.073,y-.239-.073,ca.paint[1],10)
       top=ca.E(f+1)-(.22 if f==levels[-1] else .239)
       cyl(p,.128,y,top-y,ca.paint[1],10)
    for j,(lo,hi) in enumerate(zip(slices,slices[1:])):
     l,h=hs[j:j+2]
     top=[flat(lo[0],l),flat(hi[0],h),flat(hi[1],h),flat(lo[1],l)]
     thick=.46 if canopy else .239
     bottom=[(x,t,v-thick) for x,t,v in top]
     # Clip acute corner joins to the convex outline of both sockets.
     if landings:pass
     elif abs(h-l)<.001:
      shape0=Polygon([*lo,*hi[::-1]]).convex_hull
      solid(shape0,l-thick,thick,'ECE7D8','石材')
     else:
      face(top,'DEDACB','石材');face(bottom[::-1],'DFD8C7')
      for k in [0,2]:quad(bottom[k],bottom[k+1],top[k+1],top[k],'F4F0EA')
     for s in (0,1):
      p,q=lo[s],hi[s]
      if dist(p,q)<.115:continue
      if canopy:
       parapet(flat(p,l),flat(q,h),1.17,.043,.247)
       u,v=center[j],center[j+1]
       quad(flat(p,l+2.58),flat(q,h+2.58),flat(v,h+2.977),flat(u,l+2.977),'F2ECDC')
       for pt,qt,dh in [(p,q,2.58),(u,v,2.977)]:
        if pt==u and s:continue
        tube(flat(pt,l+dh),flat(qt,h+dh),.078,'909D9D',6,mat='金属',cap=False)
       if j%2==1:cyl(mix(p,u,.094),.084,l,2.646,'C1CCCA',7)
      else:
       if d<2.1 and (dist(p,q)>2.5 or ca.name==cb.name):continue
       strip(p,q,.131,l,.77,'E1DECD','灰泥')
       strip(p,q,.178,l+.765,.151,'BBAC97')
       strip(p,q,.075,l+1.074,.065,'77847D','金属')
       n=max(1,ceil(dist(p,q)/2.04))
       for k in range(n):cyl(mix(p,q,(k+.5)/n),.036,l+.893,.209,'717F78',6)
   if supports and not landings and f==levels[0]:
    if canopy:
     for j in range(4,len(center)-1,4):
      x,v=center[j]
      if 80<v<100 or -169<x<-157:continue
      cyl((x,v),.395,.058,hs[j]-.516,'F3F0E4',12)
    else:
     for s in [0,1]:
      for k in [.32,.68]:
       row=k*(len(slices)-1);index=int(row)
       p=mix(slices[index][s],slices[index+1][s],row-index)
       cyl(p,.149,.073,ca.E(levels[-1])-.073,ca.paint[1],8)
   if not canopy and not red_cover and f==levels[-1] and d>2.92:
    solid(shape,y+min(ca.H,cb.H)-.366,.239,'F2EDDF')
 # Right-angle seams around the three principal courtyards.
 def corner(n,i,sign,j,levels=None):
  g=G(n,i);h=G(n,j);leg=end(g,sign)
  x=h.XY(leg.c)[0]
  link(leg,front(h,x,leg.width),levels or list(range(1,min(g.last,h.last)+1)),n+' 转角平台')
 for n,offset in [('科学楼',2),('启沅楼',2),('办公楼',5)]:
  for i in [offset,offset+1]:
   for s in (-1,1):
    g=G(n,i);p=g.P(g.W*s,g.mid)
    j=min((0,1),key=lambda j:dist(p,G(n,j).c))
    with group('05 桥与湖岸',n+' · 回廊转角'):corner(n,i,s,j)
 for n,i,sg,j in [('飞鸿楼',1,1,0),('文叙楼',1,-1,0),('高一宿舍区',1,-1,0),('高一宿舍区',2,1,0),('学生宿舍 A',1,1,0),('学生宿舍 A',2,1,0)]:
  with group('05 桥与湖岸',n+' · 折翼连接'):corner(n,i,sg,j)
 # Wide portico, staggered ends and short gallery splices.
 with group('05 桥与湖岸','飞鸿楼 · 北侧平台'):
  a,b=G('飞鸿楼'),G('飞鸿楼',2)
  for dx in (-6.32,6.32):
   q=front(b,dx,3.21)
   link(q,front(a,a.XY(q.c)[0],3.21),list(range(1,7)),'飞鸿楼 · 两翼')
 with group('05 桥与湖岸','办公楼 · 玻璃厅通道'):
  a,b,c=G('办公楼',0),G('办公楼',1),G('办公楼',2)
  for g,k in ((a,-1),(b,1)):
   link(front(g,0,3.06),Port(c,'front' if k==1 else 'back',0,3.06),[1,2,3,4],'办公楼 · 中厅')
 with group('05 桥与湖岸','精英楼 · 转角平台'):
  a,b=G('精英楼'),G('精英楼',1)
  link(end(b,1),back(a,0,2.295),list(range(1,8)),'精英楼 · 转角')
 with group('05 桥与湖岸','学生宿舍 A · 翼间连廊'):
  a,b=G('学生宿舍 A',2),G('学生宿舍 A',1)
  p=back(b,b.halls[0][0],2.71)
  link(front(a,a.XY(p.c)[0],2.71),p,[2,3,4,5,6],'学生宿舍 A · 中段')
 with group('05 桥与湖岸','教学连廊 · 滴水园'):
  a,b=G('天佑楼'),G('有为楼')
  yuquan_crossing(a)
  link(front(a,-20.53,4.16),front(b,13.65,4.16),[2,3,4,5,6],'天佑楼—有为楼',supports=True)
  link(end(b,-1),end(G('有为楼',1),1),list(range(1,7)),'有为楼 · 折角')
  g=G('天佑楼',1);h=G('文叙楼')
  # Splice the two offset teaching wings around the corner.
  p=back(a,a.halls[-1][0],2.81);q=end(g,-1,2.163)
  link(p,q,list(range(1,8)),'天佑楼 · 错层平台')
  start=end(g,1);finish=front(h,-17.22,3.889)
  link(start,finish,list(range(2,8)),'天佑楼—文叙楼',
       (start.point(2.315),finish.point(2.28)),width=2.83,supports=True,landings=True)
  j=G('科学楼',1)
  link(back(h,h.halls[0][0],3.56),back(j,j.halls[0][0],3.56),[2,3,4,5,6],'文叙楼—科学楼',
       [(137.54,-113.59),(138.9,-115.68),(137.61,-118.57),(135.83,-121.39),(136.14,-123.49)],3.29,supports=True)
 from academic import teaching_roof
 teaching_roof(wings,shared_roofs)
 with group('05 桥与湖岸','学生公寓 · 转角连廊'):
  a,b=G('3 号楼'),G('4 号楼')
  link(front(a,-30.85,4.06),end(b,1),[2,3,4,5],'3 号楼—4 号楼',supports=True)
 with group('05 桥与湖岸','洪湖路天桥'):
  a,b=G('启沅楼',1),G('飞鸿楼',1)
  link(back(a,-7.38,4.06),end(b,-1),[3],'洪湖路天桥',
       [(-72.35,65.7),(-72.72,77.3),(-72.94,91.26),(-73.39,103.18),(-73.76,107.46)],4.26,True,True)
  feature('洪湖路天桥',(-72.8,87.48),10.61,'地标','有顶步行连廊，衔接启沅楼三层与飞鸿楼三层。',73,251,23,2)
 with group('05 桥与湖岸','中北路天桥'):
  a,b=G('3 号楼'),G('高一宿舍区',2)
  link(end(a,-1),back(b,b.halls[0][0],4.19),[3],'中北路天桥',
       [(-140.21,-42.68),(-143.42,-40.14),(-152.1,-41.43),(-167.09,-44.08),(-176.99,-43.08),(-180.02,-43.75)],4.26,True,True)
  feature('中北路天桥',(-157.65,-42.58),10.61,'地标','三号楼三层西行，通往高一宿舍区。',73,175,23,2)
 # The shared landing on the teaching bank slopes gently down to floor two.
 for n,s,m,w in [('有为楼',-1,-3.22,5.85),('文叙楼',1,-6.68,3.18)]:
  g=G(n,1);p=Port(g,'right' if s>0 else 'left',m,w)
  p.open(2)
  x=g.halls[0][0]
  record('状元桥—'+n,2,[(79.16,-67.23),p.c,g.P(x,m),g.P(x,g.mid)],4.352,g.E(2))
 g=G('芝庭堂')
 record('状元桥—芝庭堂',2,[(104.34,34.34),(104.28,38.51),(104.21,42.5),g.P(g.XY((104.21,42.5))[0],g.mid)],4.598,g.E(2))
 qiyuan_court(G('启沅楼'),G('启沅楼',2),G('启沅楼',3))

def qiyuan_court(north,west,east):
 from shells import stair
 def L(x,y):return loc((-80.61,36.08),-.036,-x,y)
 for f in west.storeys:
  e=west.E(f)
  with group('05 桥与湖岸',f'启沅楼 · {f:02d}F 连廊'):
   u=-2.79
   west.gap('front',f,u-.905,1.81)
   stair(west,0,f,outside=u)
   if f==1:continue
   north.gap('front',f,0,12.2)
   ps=[L(x,-12.83+1.541*(1-(x/6.1)**2)) for x in np.linspace(-6.1,6.1,17)]
   solid([L(-6.1,-13.24),L(6.1,-13.24),*ps[::-1]],e-.289,.289,'F8F3E6','地砖')
   ps=[L(-6.1,-13.23),*ps,L(6.1,-13.23)]
   rail(ps,.23,e,.544,'F7EDDA')
   rail(ps,.25,e+.54,.279,'81BCD3')
   fence(ps,e+.814,.285,'8D9B97',1.7,.029,1)
   north.track('清泉北弧廊',f,[north.P(0,north.mid),L(0,-12.16)],kind='连廊')
   ps=[L(27.56+2.93*(1-(y/10.6)**2),y) for y in np.linspace(-10.6,10.6,19)]
   ps=[L(26.09,-10.6),*ps,L(26.09,10.6)]
   solid(ps,e-.31,.31,'EEEBDA','地砖')
   rail(ps,.22,e,.895,'77B4D2')
   fence(ps,e+.895,.241,'C5C7B9',2.05,.029,1)
   east.track('西弧廊',f,[east.P(0,east.mid),L(28.15,0),L(27.48,8.9)],kind='连廊')
 with group('03 教学与行政','启沅楼 · 西侧檐廊'):
  for y in [-10.3,-6.8,-2.75,2.75,6.8,10.3]:
   cyl(L(27.32+2.93*(1-(y/10.6)**2),y),.213,.125,east.E(7)-.244,'EFE8D5',12)
  solid(ps,east.E(7)-.32,.29,'F8F4E7')
