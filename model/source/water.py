"""湖畔的状元桥、梯道、两座跨街天桥和中庭。"""
from architecture import *
from planting import palm_bed
BR='F5F3E8';AL='A6AAA1'
def sidepoints(ps,i,w):
 v=angle(ps[max(0,i-1)][:2],ps[min(i+1,len(ps)-1)][:2])
 return [loc(ps[i],v,0,w*s/2) for s in [-1,1]]
def parapet(p,q,h=1.09,r=.041,spacing=.219,col='909B98'):
 for z in [.134,h-.182,h]:
  pts=[(x,y,g+z) for x,y,g in [p,q]]
  tube(*pts,r if z==h else r*.722,col,6,mat='金属',cap=False)
 n=ceil(dist(p,q)/spacing)
 for j in range(n):
  x,y,z=mix(p,q,j/n)
  tube((x,y,z),(x,y,z+h),r if not j else .022,col,5,mat='金属',cap=False)
def elevated(ps,width,gap=None,arch=False,col=BR,railings=True):
 # 连续可变断面箱梁，第三个坐标为踏面高度
 prev=None
 for i,(x,y,z) in enumerate(ps):
  t=i/(len(ps)-1)
  p,q=sidepoints(ps,i,width if isinstance(width,(int,float)) else width(t))
  hz=z-.61
  if arch:
   # 两岸落脚，中部拱底为抛物线
   k=(y+37.64)/17.84
   hz=max(.18,z-1.35-4.26*k*k) if abs(k)<1 else max(.17,z-1.09-4.79*max(0,1-abs(abs(k)-1)*3.6)**2)
  top=[flat(r,z) for r in [p,q]];low=[flat(r,hz) for r in [p,q]]
  if prev:
   up,lo=prev
   quad(up[0],top[0],top[1],up[1],'E9E5D9')
   quad(lo[1],low[1],low[0],lo[0],'DDD9CE')
   for j in [0,1]:
    v=[lo[j],low[j],top[j],up[j]]
    face(v[::-1] if j else v,col)
    if railings and (not gap or not gap(j,(y+ps[i-1][1])/2)):
     parapet(up[j],top[j])
     tube(up[j],top[j],.095,'F9F7EE',6)
  if i in [0,len(ps)-1]:quad(low[0],low[1],top[1],top[0],col)
  prev=top,low
def zhuangyuan():
 # A single double-level crossing. Both walking surfaces share the same
 # centreline, abutments and footprint. No pair of independent bridge axes.
 p=(76.91,-62.87);q=(101.93,-4.30);a=angle(p,q);L=dist(p,q)
 W=3.76;lo1=.02;lo2=3.43
 def P(s,w=0):return loc(p,a,s,w)
 def V(s,w,z):return flat(P(s,w),z)
 def level(s):
  if s<27:return 4.352+1.906*sin(s*pi/54)
  if s<51:return 5.248+1.01*(.5+.5*cos((s-27)*pi/24))
  if s<56:return 5.248
  return 5.248-.554*(s-56)/(L-56)
 def underside(s,w):
  # Curved arch haunch, with a full-height opening for the low path.
  k=(s-28.5)/18.1
  ar=4.99-4.98*k*k
  if abs(k)>1:ar=5.8*(1-max(0,1-(abs(k)-1)*4.6)**2)
  if lo1-.08<=w<=lo2+.08:ar=max(3.578,ar)
  return max(.14,min(ar,level(s)-.694))
 knots=sorted(set([round(float(s),5) for s in np.arange(0,51,1.5)]+[10.4,46.6,51.,56.,59.,62.,L]))
 cuts=[-W,lo1-.13,lo1-.08,lo2+.08,W]
 for m,(s,t) in enumerate(zip(knots,knots[1:])):
  top=[V(s,-W,level(s)),V(t,-W,level(t)),V(t,W,level(t)),V(s,W,level(s))]
  face(top,'E8E4D9','石材')
  for k,(u,v) in enumerate(zip(cuts,cuts[1:])):
   face([V(b,c,underside(b,c)) for b,c in [(s,v),(t,v),(t,u),(s,u)]],'DFDED5')
   if m==0 or m==len(knots)-2:
    b=s if not m else t
    face([V(b,u,underside(b,u)),V(b,v,underside(b,v)),V(b,v,level(b)),V(b,u,level(b))][::1 if m else -1],BR)
  for j in [-1,1]:
   w=j*W;u=V(s,w,level(s));v=V(t,w,level(t))
   face([V(s,w,underside(s,w)),V(t,w,underside(t,w)),v,u][::-j],BR)
   if j==1 or not 51<=s<56:
    parapet(u,v)
    tube(u,v,.084,'F9F7EF',6,cap=False)
 # Lower promenade and each end stair set are fitted through the same arch.
 for s in [10.4,46.6]:
  box(P(s),1.97,7.83,-.14,.399,'D9D4CA',a)
  box(P(s,-1.965),1.72,3.704,.253,.781,BR,a)
  box(P(s,3.616),1.549,.292,.253,.903,BR,a)
 strip(P(10.4,(lo1+lo2)/2),P(46.6,(lo1+lo2)/2),lo2-lo1,.724,.372,'DBD5C6','石材')
 for w in [lo1+.043,lo2-.043]:
  parapet(V(10.4,w,1.096),V(46.6,w,1.096),.969,.034,.405,AL)
 for d in [19,28.5,38]:
  cyl(P(d,1.725),.355,-.1,.827,'E4DDCF',12)
  cyl(P(d,1.725),.369,.456,.269,'D5D0C2',12,.772)
 for s,j in [(10.4,-1),(46.6,1)]:
  stairs(P(s,(lo1+lo2)/2),a+j*pi/2,lo2-lo1,6,.156,.459,.16,BR)
  for w in [lo1+.043,lo2-.043]:parapet(V(s,w,1.096),V(s+j*2.754,w,.16),.969,.034,.37,AL)
 for j in [-1,1]:
  sign('状元桥',P(28,j*(W+.019)),a+(pi if j==1 else 0),5.636,.819,'974335',1.56)
 # The dining-hall link starts on the very same cross-section as the bridge.
 end=curve([V(L,0,level(L)),(103.55,-.115,4.684),(104.08,7.69,4.637),(104.46,23.35,4.612),(104.34,35.056,4.598)],6)
 end[1]=V(L+.776,0,4.692)
 elevated(end,lambda t:7.52-.92*sin(t*pi/2))
 for pt in [(102.71,-2.415),(104.06,13.79),(104.32,29.14)]:
  cyl(pt,.628,.096,3.874,BR,14,.465)
  cyl(pt,.473,3.061,.924,BR,14,1.31)
 # Teaching-side landing with a continuous seam and stair entrance.
 left=P(0,W);right=P(0,-W)
 # The plaza edge is a common splice, not a flat slab driven into the two
 # school buildings. From each gallery the wing rises to the bridge datum.
 c0=(76.46,-69.15);c1=(81.86,-69.15)
 solid([c0,c1,right,left],3.776,.576,BR)
 for side0,side1,edge0,edge1 in [
  (c0,left,(73.5111,-68.3012),(71.0622,-61.9575)),
  (c1,right,(87.6342,-68.9433),(87.216,-65.533))]:
  top=[flat(side0,4.352),flat(edge0,3.918),flat(edge1,3.918),flat(side1,4.352)]
  low=[(*u[:2],u[2]-.49) for u in top]
  face(top,BR,'石材');face(low[::-1],BR)
  for j in (0,1,2):quad(top[j],low[j],low[j+1],top[j+1],BR)
  for j in [0,2]:parapet(top[j],top[j+1],spacing=.36)
 for u in [(74.07,-65.61),(85.37,-65.14)]:cyl(u,.36,.105,3.58,BONE)
 stairs((79.16,-69.15),0,5.4,25,(4.352-.122)/25,.329,.122,BR)
 for x in [76.46,81.86]:parapet((x,-69.15,4.352),(x,-77.375,.122))
 # The fan stair shares its entire first edge with the omitted parapet span.
 def spline(a,b,c,d):
  for t in np.linspace(0,1,21):
   e,f,g=mix(a,b,t),mix(b,c,t),mix(c,d,t)
   yield mix(mix(e,f,t),mix(f,g,t),t)
 path=list(spline(P(53.5,-W),P(53.5,-W-5),(109.42,-10.527),(118.72,-10.527)))
 path+=list(spline(path[-1],(125.57,-10.527),(131.91,-14.78),(135.94,-19.46)))[1:]
 steps=len(path)-1;start=level(51);rise=(start-.168)/steps
 def section(j):
  if j==0:return P(51,-W),P(56,-W)
  return sidepoints(path,j,5+11.36*(j/steps)**3)
 for j in range(steps):
  lo=section(j);hi=section(j+1)
  top=start-rise*j;bottom=max(.126,top-.791)
  pts=[lo[0],hi[0],hi[1],lo[1]]
  assert Polygon(pts).is_valid,j
  solid(pts,bottom,top-bottom,'F9F6EF' if j%2==0 else 'E6E4DB','石材')
  for k in range(2):
   parapet(flat(lo[k],top),flat(hi[k],top-rise))
   tube(flat(lo[k],top),flat(hi[k],top-rise),.096,BR,6,cap=False)
  if j in (7,16,23,31):cyl(path[j],.35,.13,bottom-.125,'EAE5D6')
  # The dark markers in the campus photo are on the risers.
  for k in ([.22,.5,.78] if j>25 else [.28,.72]):
   pt=mix(hi[0],hi[1],k)
   step=unit(path[j],path[j+1])
   tube(flat(add(pt,step,.004),top-.062),flat(add(pt,step,.019),top-.062),.037,'485052',8,mat='金属')
 for i in range(4):
  ps=curve([(104+i*1.17,-20.16+i*.54),(114,-21.221+i*1.12),(124,-24.53+i*.88),(133+i*.65,-30.67+i*.39)],7)
  solid(geoline(ps,1.11),.132,.277+i*.337,'EAE7DE')
  rail(ps,.33,.409+i*.337,.075,'FCF9F2')
 SKIP.extend([geoline([p,q,(104.31,36.92)],10.1),geoline(path,13),geoline([(77,-62),(78,-79)],7)])
 feature('状元桥',P(28.5),7.36,'地标','一体式白色大桥。桥面与近水步道共用拱座，东侧从桥身分出扇阶，向南接芝庭堂二层。',76,105,18,0)

 feature('状元桥下层步道',P(28.5,1.725),1.793,'景观','在主桥下方沿水面步行，南北两端各有一段短阶。',23,158,3,2)
 feature('状元桥扇阶',path[20],2.83,'景观','主桥东侧的弯曲石阶，沿展开的台阶下到芝庭堂前的湖滨路。',35,143,22,2)
def pavilion():
 c=(176.43,-72.08);a=-1.096
 def L(x,y):return loc(c,a,x,y)
 occupy(block(c,6.41,5.72,a),'构筑物')
 # The lake-facing side ends at the rail. The landward side in the
 # 2026 film is almost flush with the approach, with seats on both sides.
 path([L(0,2.57),L(0,6.2),L(.51,9.78),L(3.59,11.68)],3.49,'E2D9C8',3)
 yard(block(L(0,4.767),7.66,4.47,a),'E2D9C8',.112,True)
 box(c,6.19,5.58,.05,.121,'C9B69D',a,'石材')
 for i in range(7):
  for j in range(8):
   box(L((i-3)*.673,(j-3.5)*.688),.667,.682,.171,.004,
       ['DCB795','DFC09E','E3C1A5'][(i+2*j)%3],a,'地砖')
 # Shallow chamfers on the openings and courses of warm stone cladding.
 for s in [-1,1]:
  box(L(s*2.69,0),.661,5.21,.149,4.53,'EDDEC3',a,'灰泥')
  box(L(s*2.426,0),.225,5.2,.176,4.203,'B99471',a,'石材')
  for j in range(6):
   for k in range(3):
    box(L(s*2.306,(k-1)*1.708),.023,1.691,.203+j*.685,.671,'D9AE8C',a,'石材')
  box(L(s*1.927,0),.756,4.86,.169,.448,'D2A780',a,'石材')
  box(L(s*1.914,0),.815,4.896,.617,.064,'A8744C',a,'木材')
  for t in [-1,1]:
   y0=t*2.381;y1=t*2.612
   cut=[(1.717,4.404),(2.373,4.404),(2.373,3.691)]
   for y in (y0,y1):face([flat(L(s*x,y),z) for x,z in cut],'E7BE9E','石材')
   quad(flat(L(s*1.717,y0),4.404),flat(L(s*2.373,y0),3.691),
        flat(L(s*2.373,y1),3.691),flat(L(s*1.717,y1),4.404),'D5A986','石材')
   box(L(s*2.663,t*2.629),.345,.072,.75,3.061,'383026',a,'木材')
 box(c,6.055,5.21,4.39,.70,'EDDEC3',a)
 box(c,.842,.527,4.286,.098,'9D785C',a)
 box(c,.724,.42,4.248,.038,'FFF7D8',a)
 # a18 and 2026 at 02:06–02:12 show different couplets on the two sides.
 # Retain legible characters only. Spaces keep unknown endings unlettered.
 for t,left,right in [(-1,'高山仰止   ','學海    '),(1,'鯤鵬展翅萬里   ','桃李春風滿園爭芳華')]:
  face_angle=a+(pi if t>0 else 0)
  box(L(0,t*2.69),1.862,.179,4.435,.535,'392D24',a,'木材')
  sign('亭星魁',L(0,t*2.788),face_angle,4.727,.356,'F8D593',1.465,mat='鎏金')
  for side,txt in [(-t,left),(t,right)]:
   sign(txt,L(side*2.663,t*2.675),face_angle,2.319,.233,'EFC876',1.393,vertical=True,mat='鎏金')
   box(L(side*2.663-.103,t*2.671),.058,.01,.864,.063,'9D3828',a)
 lower=corners(c,7.53,6.52,a);upper=corners(c,2.57,1.67,a)
 box(c,7.31,6.28,5.1,.299,'DBD0B7',a)
 for j in range(4):
  p,q,r,s=lower[j-1],lower[j],upper[j],upper[j-1]
  quad(flat(p,5.35),flat(q,5.35),flat(r,6.727),flat(s,6.727),'526F70')
  for k in range(22):
   tube(flat(mix(p,q,k/22),5.331),flat(mix(s,r,k/22),6.749),.052,'6E8884',6)
  wire([flat(add(p,unit(c,p),.32),5.89),flat(p,5.44),flat(s,6.804)],.104,'40676A')
 box(c,2.68,1.83,6.738,.19,'688A85',a)
 feature('魁星亭',c,7.34,'景观','钟麟湖东端。对照校友日照片与 2026 招生片 02:06，临湖一侧有护栏，另一侧从园路平入。楹联仅保留能看清的字。',37,259,16,1)

def rockery(c,size=1.0):
 # Stratified outcrops with staggered lips, broken horizontal seams and
 # planting pockets. Reuse three small boulder meshes around the gardens.
 for j in range(11):
  t=pi2*j/11;h=size*R(.57,1.411)
  p=loc(c,t,R(.24,1.326)*size)
  rx,ry=size*R(.434,.82),size*R(.54,.8)
  form=pick([0,1,2,0,1])
  inst('层石'+str(form),'07 庭园','叠石',p,.226,t,(rx,ry,h*1.874))
  if j%3==0:inst('庭院绿植','09 植被','庭院绿植',loc(p,t,rx*.764),.265+h*.48,t,size*.82)
 inst('层石2','07 庭园','山石',c,.19,.56,(.98*size,.95*size,2.937*size))
def rock_shapes():
 seed=random.Random(117)
 for j in range(3):
  with group('预制','层石'+str(j),'石材'):
   n=11
   base=[seed.uniform(.726,1.18) for i in range(n)]
   tint0=['7A7B73','656E68','757971'][j]
   previous=None
   for index,(h,radius) in enumerate([(0,.88),(.084,1.13),(.274,.894),(.31,1.042),(.357,.943),(.467,.726),(.504,.852),(.611,1.01),(.673,.804),(.727,.67),(.775,.871),(.881,.744),(.93,.417),(.968,.52),(1,.327)]):
    ring=[]
    for i in range(n):
     r=radius*base[i]*seed.uniform(.852,1.165)
     t=pi2*(i+.197*sin(index*.7))/n
     ring.append((r*cos(t)+.23*sin(j*2.6+h*2.71),r*sin(t)*.893,h+.047*cos(t+j)+seed.uniform(-.019,.019)))
    if previous:
     for i in range(n):
      shade=seed.uniform(.832,1.26)*(.76 if index in (3,6,7,10,13) else 1)
      face([previous[i-1],previous[i],ring[i],ring[i-1]],tint(tint0,shade))
    previous=ring
   for i in range(n):face([(ring[i][0]*.04,0,.985),ring[i-1],ring[i]],tint(tint0,1.2))
def pond(g,c='429C9E',guard=False):
 geom=coordpoly(g)
 solid(geom.buffer(.42,quad_segs=3),.14,.137,'416F68')
 solid(geom.buffer(.42,quad_segs=3).difference(geom),.276,.282,'D6D6BD')
 solid(geom.buffer(.512,quad_segs=3).difference(geom),.552,.092,'F5E7D2')
 plane(geom,.653,c,'水面')
 if guard:
  with group('07 庭园','玉泉 · 东岸围栏'):
   for g in pieces(geom.buffer(.293)):
    pts=list(g.exterior.simplify(.12).coords)
    for p,q in zip(pts,pts[1:]):
     # Fence the eastern lobe only. Stop by the bridge, leaving the western shore open.
     visible=LineString([p,q]).intersection(rect(75.225,-120,112,-68))
     for seg in getattr(visible,'geoms',[visible]):
      if not seg.is_empty:fence(list(seg.coords),.652,.8,'EFE8D6',.481,.046,2)
 occupy(geom,'水域')
def yuquan_stone():
 # The foreground stone in the 2024 admissions photo reads 玉泉.
 # A flat, recessed face leaves both incised characters legible.
 c=(85.48,-88.776);a=-1.882
 def L(u,v,h):return flat(loc(c,a,u,v),h)
 profile=[(-.513,.421),(.467,.421),(.442,1.15),(.34,1.694),
          (.082,1.997),(-.137,1.952),(-.422,1.647),(-.492,1.06)]
 prev=None
 for v,k in [(-.294,.78),(-.163,1),(.283,.89),(.42,.71)]:
  ring=[L(x*k,v,1.164+(h-1.164)*k) for x,h in profile]
  if prev:
   for i in range(len(ring)):
    face([prev[i-1],ring[i-1],ring[i],prev[i]],['B99E76','C6B890','9E8B6A','D6C79E'][i%4],'石材')
  if v in (-.294,.42):
   for i in range(len(ring)):
    face([ring[i-1],ring[i],L(0,v,1.17)][::1 if v<0 else -1],'CFBF94','石材')
  prev=ring
 sign('玉泉',loc(c,a,0,-.301),a,1.26,.297,'297665',1.31,True)
 for j in range(5):
  inst('庭院绿植','09 植被','庭院绿植',loc(c,a,(-1)**j*(.514+j*.067),.027*j),.608,j*1.43,.642)

def yuquan_crossing(g):
 # Start between two real gallery piers. A straight, flush threshold
 # aligns the skew fascia with the initial bridge section before it turns.
 pitch=g.paint[-1]
 bays=max(1,round(2*g.W/pitch))
 u=-g.W+.181+(2*g.W-.362)*(bays-1.5)/bays
 y=g.E(1)
 first=flat(g.P(u,g.D+.093),y)
 neck=flat(g.P(u,g.D+.433),y)
 # Keep both short, level end sections out of the cubic spline. A long
 # penultimate chord can otherwise push it backwards across its own rail.
 axis=[first,*curve([neck,(74.11,-97.21,.982),(73.07,-92.21,1.712),
                     (73.17,-86.33,1.21),(73.87,-81.45,.175)],7),(73.89,-81.06,.148)]
 assert all(q[1]>p[1] for p,q in zip(axis,axis[1:]))
 with group('07 庭园','玉泉 · 教学中庭'):
  elevated(axis,2.584,col='F6F1E6',railings=False)
  for side in [0,1]:
   rim=[flat(sidepoints(axis,i,2.448)[side],p[2]) for i,p in enumerate(axis)]
   for p,q in zip(rim,rim[1:]):parapet(p,q,.768,.053,.386,'F6EEE0')
   for j in [0,8,15,22,len(rim)-1]:
    x,z,h=rim[j]
    direction=angle(rim[max(0,j-1)][:2],rim[min(len(rim)-1,j+1)][:2])
    box((x,z),.141,.146,h-.065,.886,'FCFAEE',direction)
    box((x,z),.179,.173,h+.821,.055,'EBE6D8',direction)
  # Connect to the path around the pool without an isolated patch of lawn.
  tail=[(73.89,-81.06),(73.95,-80.27),(77.89,-81.158),(79.16,-79.74)]
  plane(geoline(tail,2.61,0,True),.147,'E6D6B8','地砖')
 pts=[tail[1],*[p[:2] for p in reversed(axis)],g.P(u,g.mid)]
 g.track('玉泉小白桥',1,pts,.147,y,'庭院桥')

def gardens():
 with group('07 庭园','玉泉 · 教学中庭'):
  outline=[(40,-105),(62,-101),(85,-100),(92,-102),(115,-97),(110,-82),(86,-84),(69,-78),(54,-86),(40,-94)]
  plane(outline,.133,'A2B775','草地');occupy(outline)
  ps=[(48.33,-96.9),(51.7,-99.21),(60.71,-98.34),(68.55,-94.26),(76.18,-93.18),(84.41,-95.15),(93.24,-95.21),(96.16,-91.44),(91.44,-87.89),(83.57,-87.92),(74.26,-91.24),(68.56,-91.71),(60.41,-90.13),(54.28,-91.88)]
  g=Polygon(curve(ps,5,True))
  plane(g.buffer(2.247),.167,'C06C54','石材');plane(g.buffer(.84),.177,'E3D3B9','地砖')
  for p,q in [((42,-106),(50,-96)),((43,-91),(50,-95)),((95,-92),(104,-103)),((92,-91),(106,-83))]:
   strip(p,q,1.99,.15,.031,'E8DECC')
  pond(g,'49B2BE',True)
  rockery((89.03,-90.981),1.25)
  rockery((56.43,-95.16),.814)
  yuquan_stone()
  for j,(x,z) in enumerate([(48,-91),(53.63,-89.47),(55.61,-88.33),(62.23,-87.62),(67.31,-87.65),(79.11,-97.14),(85.41,-98.62),(90.35,-98.99),(81.64,-84.71),(83.96,-84.4),(96.18,-86.43)]):
   for i in range(7):
    p=loc((x,z),2.399*i,.256*sqrt(i))
    inst('庭院灌丛','09 植被','庭院灌丛',p,.134,i*.527+j,.865+.271*sin(i+2*j))
  # The crossing is built once the actual gallery geometry is known.
  for p in [(48.34,-91.568),(56.39,-87.973),(65.08,-86.32),(81.53,-97.74),(93.489,-99.916),(99.72,-86.02),(77.564,-85.44)]:
   inst('棕榈','09 植被','玉泉棕榈',p,.137,R(-pi,pi),R(.8,1.19))
  inst('香樟3','09 植被','玉泉乔木',(101.23,-92.781),.149,.365,.893)
  feature('玉泉',(73.5,-92.14),1.9,'景观','小白桥把水池分成两半。东侧设白栏，西侧以开放的石岸收边。',47,232,61,2)
 with group('07 庭园','清泉 · 启沅楼内庭'):
  c=(-80.61,36.08)
  def L(x,y):return loc(c,-.036,x,y)
  occupy(block(c,29.711,26,-.036))
  slab(c,29.73,26.23,.154,'AFC477',-.036,'草地')
  ps=[L(x,y) for x,y in [(-10,-5),(-8,-8),(-1,-6),(3,-7),(8,-8),(10,-4),(8,0),(10,5),(6,8),(0,6),(-6,8),(-9,7),(-8,1)]]
  g=Polygon(curve(ps,6,True))
  plane(g.buffer(3.14),.182,'DCC8A6','地砖')
  plane(g.buffer(2.91),.192,'B6A592','石材')
  pond(g,'416F68',False)
  for (x,y) in [(-5,-3),(4,1),(2,-4)]:
   p=L(x,y)
   cyl(p,1.77,.49,.333,'E7D5B7',28)
   cyl(p,1.517,.816,.163,'659357',24)
   inst('棕榈','09 植被','清泉棕榈',p,.893,R(-pi,pi),R(.87,1.12))
   palm_bed(p,.979)
  for j in range(27):
   x=-9.04+18.08*j/26
   for s in [-1,1]:
    p=L(x,11.26*s)
    if abs(x)<1.7 or g.distance(Point(p))<3.66:continue
    inst('庭院灌丛','09 植被','庭院灌丛',p,.165,j*.717,.91+.31*cos(j*3.1))
  rockery(L(-3,2.391))
  feature('清泉',c,2.33,'景观','启沅楼围合的鱼池庭院，按实景照片表现曲岸、中央池岛与棕榈树。',40,158,62,2)
 with group('07 庭园','滴水园 · 同心石环'):
  pts=[(138.72,-96.627),(147.657,-103.9),(150.32,-92.624)]
  # Keep the triangle of stepping stones open as in the aerial photograph.
  # This also prevents planting a second tree in front of the tree basin.
  SKIP.append(Polygon(pts).convex_hull.buffer(4.43))
  # Each pair of circular gardens is linked by split stepping stones.
  # Recess the two risers into the white rim instead of covering the steps
  # with a continuous circular curb. Keep the treads above the shared lawn.
  for j,p in enumerate(pts):
   directions=[angle(p,q) for q in pts if q!=p]
   approaches=[block(loc(p,a,3.778),1.257,1.524,a) for a in directions]
   cuts=union_all(approaches)
   def circle(r):return Point(p).buffer(r,quad_segs=22)
   solid(circle(3.87).difference(cuts),.049,.344,'C4BBA9','石材')
   solid(circle(3.894).difference(circle(3.421)).difference(cuts),.393,.047,'F4EFDB','大理石')
   plane(circle(3.42).difference(cuts),.402,'84AC57','草地')
   for radius,height in [(2.71,.485),(1.658,.557)]:
    solid(circle(radius),.401,height-.401,'BBAF9F','石材')
    solid(circle(radius+.018).difference(circle(radius-.315)),height,.045,'F4EFDF','石材')
    plane(circle(radius-.318),height+.004,'7DA052','草地')
   for a in directions:
    for r,w,h in [(4.091,.451,.185),(3.685,.377,.306),(3.333,.366,.423)]:
     box(loc(p,a,r),w,1.528,.059,h-.059,'E8E2D4',a,'石材')
     box(loc(p,a,r+w/2-.033),.037,1.519,h,.002,'D0C5AF',a,'石材')
    for s in [-1,1]:
     box(loc(p,a,3.873,s*.83),.915,.148,.063,.371,'E7E1D4',a,'石材')
   if j==0:
    inst('香樟0','09 植被','滴水园中心树',p,.526,1.42,.781)
    disk(p,1.284,.57,'DEDBCD',38,mat='石材')
    for k in range(4):
     a=k*pi/2+.31;pt=loc(p,a,.966)
     box(pt,.123,.154,.567,.119,'555650',a,'金属')
     box(pt,.091,.119,.686,.019,'FFF0CD',a)
   else:
    egg(flat(p,1.551),.625,.537,1.23,'9B9D8C',7,5,.258,mat='石材')
   occupy(circle(4.42))
   for q in pts[j+1:]:
    a=angle(p,q);span=dist(p,q)-8.65;n=max(2,round(span/.499))
    for m in range(n):
     for side in (-1,1):
      box(loc(p,a,4.325+span*(m+.5)/n,side*.389),span/n*.81,.729,.049,.089,'F1EBD7',a,'石材')
    SKIP.append(geoline([p,q],2.11))
  feature('滴水园',(145.62,-97.72),1.63,'景观','科学楼与文叙楼之间，三组同心树池和景石由踏步与成对铺石相连。按校友日的局部照片复原。',43,164,54,2)
 with group('07 庭园','连鳌山 · 叠石'):
  c=(154.14,-50.33)
  for i in range(5):rockery(loc(c,i*1.34,2.746),R(1.12,1.66))
  rockery(c,2.357)
  egg(flat((151.98,-47.488),1.517),3.17,1.428,1.69,'9B9B90',9,4,.15)
  sign('连鳌山',(151.24,-46.13),pi+.389,1.86,.85,'B93625')
  occupy(Point(c).buffer(4.5))
  feature('连鳌山',c,6.26,'景观','东岸叠石与小园林，位置按校友日导览图估计。',37,209,21,2)
def water():
 rock_shapes()
 with group('05 桥与湖岸','状元桥 · 主桥与弧形扇阶'):zhuangyuan()
 with group('05 桥与湖岸','魁星亭'):pavilion()
 with group('05 桥与湖岸','钟麟湖 · 滨水护栏'):
  passage=geoline([(76.91,-62.87),(101.93,-4.30)],8.92)
  for p in pieces(lake.buffer(.438)):
   edge=LineString(p.exterior.simplify(.074).coords).difference(passage)
   for arcpart in getattr(edge,'geoms',[edge]):
    pts=list(arcpart.coords)
    fence(pts,.346,.987,'878F91',.283,.026,3)
 gardens()
 # Cross-street bridges are attached to real gallery openings in walklinks.
