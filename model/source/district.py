"""黄岐周边。道路、水岸与街区依 OSM，单体是参照航拍密度绘制的近似体量。"""
from siteplan import *

LAYER='13 周边'
source=json.loads(Path(__file__).with_name('district_map.json').read_text('utf8'))['ways']
geometry={i:ps for i,n,k,ps in source}
outline=Polygon([(-375,-428),(-196,-554),(62,-675),(351,-717),(545,-596),(631,-327),(556,-84),(423,152),(263,380),(5,407),(-223,391),(-365,311),(-394,112)]).buffer(32,quad_segs=4)
far=[p for p in geometry[469474510] if 188<p[0]<620 and -800<p[1]<-210]
near=[(-331,-567),(-189,-534),(-70,-505),(-14,-465),(41,-411),ax(-112.797,-156.006),ax(112.797,-156.006),(288,-184),(345,-126),(373,-98),(484,-52),(592,3)]
riverline=Polygon([*near,(727,64),(733,-176),*far[::-1],(174,-804),(-386,-795)]).intersection(outline).union(river)
canal=geoline(geometry[1594637551],17.4).intersection(outline)
extra_water=riverline.difference(river).union(canal)
# The existing campus roads terminate at these intersections. These are their continuations.
streets=[
 ([(-418,83),(-333,93),(-194,90.8)],13), ([(186,88.5),(210,88.2),(277,87.5)],13),
 ([(89,-318),(32,-372),(-33,-434),(-142,-502),(-359,-549)],15.5),
 ([(252,-165),(278,-144),(315,-99),(362,-66),(436,-25),(548,25)],15.5),
 ([(225,-5),(215,38),(211.5,89),(210.45,201),(210.16,386)],17.95),
 (geometry[543238208],12.74),
 ([(-335,-449),(-339,-261),(-335,-79),(-329,92),(-333,360)],9.35),
 ([(-227,-209),(-224,-71),(-218,2),(-217,86)],6.11),
 ([(-311,-25),(-204,-26),(-162,-22)],5.18),
 ([(-182,94),(-184,230),(-185,298)],5.447),
 ([(-300,137),(-299,250),(-302,346)],5.36),
 ([(-45,98),(-44.7,286),(-36.8,307)],5.91),
 ([(0,205),(47,205),(62,217.5),(91,217.5),(109,203),(170,202)],5.37),
 ([(293,-24),(271,61),(272,221)],6.07),
 ([(235,137),(345,134),(405,79)],5.79),
 ([(-415,-205),(-325,-207),(-264,-211),(-220,-217)],6.81),
 ([(-374,-468),(-381,-322),(-383,-207),(-387,93),(-385,273)],5.76),
 ([(-383,174),(-331,177),(-299,177),(-183,180)],4.8),
 ([(243,317),(305,246),(389,162),(496,65)],8.35),
 ([(298,380),(333,294),(428,197),(490,153)],7.11),
 ([(300,26),(350,21),(453,22),(526,51)],4.74),
 ([(399,-472),(472,-575),(505,-673)],7.9),
 ([(494,-408),(570,-352),(645,-298)],7.55),
 ([(-247,-381),(-166,-356),(-141,-269),(-186,-221)],5.72),
 ([(-241,-402),(-103,-379),(-42,-350),(45,-308)],5.9),
 ([(-311,-329),(-265,-304),(-259,-204),(-224,-188)],5.85)
]
highway=union_all([geoline(ps,w+4) for ps,w in streets+[(p,d) for n,p,d in roads]])
elevated=[(225,-5,0),(233,-30,1.224),(248,-60,3.61),(266,-93,6.14),(285,-126,8.69),(304,-155,10.93),(348,-221,13.76),(407,-306,15.612),(465,-389,15.79),(519,-465,14.441),(573,-546,11.92),(612,-602,8.348)]
corridor=geoline([p[:2] for p in elevated],24)

def fine_fronts(i,w,d,n,band):
 """Close-range sills, aluminium shutters, shop entries and roof terraces.
 The street renderer disables these instances in the distance."""
 trim=('E5DFD1','D0D1C9','D1D9D9','C6C1B8')[i%4]
 canopy=('4D908D','904636','57734F','C8883F','65819F','A7583A')
 for s in (-1,1):
  face=s*w*.5
  side=s*pi*.5
  def sidepanel(u,r,length,z,height,c):panel((face+s*r,u),side,length,z,height,c)
  # Glazed aluminium doors and a roller shutter on the gable wall. The
  # awning stays inside the lot clearance even where a lane is very narrow.
  for j in range(2):
   y=d*.225*(2*j-1);wd=d*.416
   shade=canopy[(j+i+2*s)%len(canopy)]
   if (i+s+j)%4==0:
    sidepanel(y,.094,wd*.992,.145,2.517,'959689')
    for k in range(13):sidepanel(y,.116,wd*.993,.276+k*.181,.022,'686F69')
   else:
    sidepanel(y,.098,wd*.996,.17,2.493,'445A5E')
    for k in (-1,0,1):sidepanel(y+k*wd*.261,.124,.061,.17,2.532,trim)
    sidepanel(y,.137,wd,.27,.164,band)
    sidepanel(y,.133,wd,2.257,.071,trim)
    for t in (-1,1):sidepanel(y+t*.083,.139,.03,.927,.465,'B7AC92')
   box((face+s*.127,y),.246,wd,2.686,.479,shade)
   box((face+s*.129,y),.261,wd,.006,.164,trim)
   sidepanel(y,.261,wd,2.701,.045,trim)
  sidepanel(0,.018,d,.065,.154,'91836F')
  # Each bay has its own sill, divider, and upper vent.
  for k in range(1,n):
   z=k*3.16+.712
   for t in (-1,1):
    y=t*d*.171
    sidepanel(y,.066,d*.163,z+.844,.093,trim)
    sidepanel(y,.064,.053,z+.933,1.478,trim)
    sidepanel(y,.073,d*.152,z+1.997,.039,trim)
   if (k+i+s)%3==0:
    box((face+s*.127,0),.253,.888,z+.643,.54,'D5D2C3')
    sidepanel(0,.263,.749,z+.715,.385,'7B857E')
    for j in (-1,0,1):sidepanel(0,.271,.74,z+.885+.124*j,.019,'BCBFB6')
   y=(d*.5+.085)*s
   a=pi if s>0 else 0
   bays=max(3,round(w/3.183))
   for j in range(bays):
    x=w*((j+.5)/bays-.5)
    panel((x,y),a,.054,z+.973,1.56,trim)
   panel((0,y+s*.016),a,w-.99,z+.894,.084,trim)
   if s>0 and i%3!=2:
    x=(.188 if i%2 else -.158)*w
    for j in range(5):panel((x+w*.091*(j-2),d*.5+.694),pi,.036,z+.68,.51,'B8BAB5')
    panel((x,d*.5+.702),pi,w*.385,z+1.168,.036,'9B9D88')
  # Only a short curtain of the awning projects over the existing shopfront.
  if i<10 or i>=15:
   for j in range(2):
    u=(j-.5)*w*.512
    a=pi if s>0 else 0
    panel((u,s*(d*.5+1.126)),a,w*.467,2.708,.356,canopy[(i+j+s)%len(canopy)])
    for q in (-1,1):panel((u+q*.104,s*(d*.5+.112)),a,.038,.956,.546,'C6BB9E')
    panel((u,s*(d*.5+.109)),a,w*.447,2.14,.079,trim)
 if i%3==2 and i%2==1:
  h=n*3.16+1.023
  for k in range(4):
   box((w*.187,(k-1.5)*d*.092),w*.375,d*.086,h,.122,'526979')
  for k in (-1,1):box((w*.187+k*w*.19,0),.052,d*.371,h,.132,'BDC0B8')

def structures():
 # All dimensions are local. Positive and negative sides differ so the
 # same assets can front a street or turn into the courtyard of a block.
 for i,(w,d,n,wall,band,glass) in enumerate([
  (10.4,12.3,4,'C6B9AC','DAD5C5','66777C'),(11.4,13.2,5,'CDB2A0','E5D2B7','587077'),
  (10.6,10.9,6,'C0BEAF','788F95','6D7B83'),(11.6,13.4,3,'D6C1AB','BD8B75','5A6D73'),
  (13.5,13.7,7,'B99F91','DDD1BB','5E7778'),(14.3,15.6,8,'D2C6B6','7F9D9A','788989'),
  (20.7,12.9,6,'D6C6AB','C3AA90','688182'),(23.2,15.41,7,'C9AF9C','E6E0CF','647E84'),
  (24.8,14.9,9,'CBCCC2','A59180','608087'),(23.2,14.5,11,'D2B8A3','B9A08B','7C9290'),
  (22.4,19.83,15,'C1B6AE','E1D4C6','65818B'),(18.9,19.71,21,'C6C3BB','93AFAD','5D7889'),
  (26.62,20.12,26,'BFBDB8','958A82','7C939D'),(22.15,20.6,24,'B9A793','D5D0C9','657F86'),
  (29.2,18.5,17,'BAB8B8','DCDBCF','7B959B'),
  (8.4,10.2,3,'BA947D','A55B48','526D74'),(9.6,11.1,4,'D7CAB5','90A59B','708589'),
  (8.3,9.4,2,'AD9F92','D5CEC2','4A6A70'),(11.4,10.7,5,'C1B8A7','898DA7','5B7682'),
  (7.2,8.6,3,'D5C8B6','C8AB82','536A74'),(9.2,9.9,4,'B49782','AA7669','56737B'),
  # Narrow plots with their own rooflines in the old lanes.
  (5.3,7.9,3,'B99883','E7D8BD','667978'),(5.7,7.6,2,'DBD2BC','94A1A5','58747F'),
  (6.6,8.4,5,'C2BAB2','9F8870','576C71'),(6.2,8.75,4,'C7C2AA','80A19B','687984'),
  (6.1,7.2,3,'C49586','9E655A','556973'),(7.42,8.19,6,'E0CEB5','C5B297','546B72')]):
  key='街坊-%02d'%i
  typemap[i]=(key,w,d,n)
  h=n*3.16+.731
  with group('预制',key,'街墙'):
   def B(x,y,wd,dp,z,ht,color):box((x,y),wd,dp,z,ht,color)
   B(0,0,w,d,0,h,wall)
   B(0,0,w+.37,d+.4,h,.28,'EBE2D6')
   slab((0,0),w-.79,d-.79,h+.292,'A4A19B' if i%4!=1 else '997569')
   B(-w*.254,d*.253,w*.273,d*.276,h+.29,2.083,band)
   B(-w*.254,d*.253,w*.293,d*.296,h+2.373,.147,'E7E2D7')
   if i%3!=2:
    cyl((w*.27,-d*.261),.682,h+.288,1.33,'A7B4B0',8)
    cyl((w*.27,-d*.261),.733,h+1.607,.122,'CFD0BD',8)
   if 10<=i<=14:
    B(.054*w,0,w*.131,d+2.42,0,h+1.029,band)
    B(.314*w,0,w*.14,d+1.216,0,h+.573,tint(wall,1.08))
   if i>=15:
    # Terraces and sheet-metal covers interrupt the rooftop rhythm.
    for s in (-1,1):
     B(s*(w/2-.077),0,.152,d,h+.276,.575,band)
     B(0,s*(d/2-.079),w,.162,h+.276,.575,band)
    if i%2==0:
     for s in (-1,1):
      for v in (-1,1):
       B(.17*w+s*.224*w,.209*d+v*.174*d,.078,.078,h+.28,2.278,'707C7B')
     B(.17*w,.209*d,.505*w,.378*d,h+2.558,.133,'738F99' if i!=16 else '986654')
   for s in (-1,1):
    front=d*.5*s
    a=pi if s>0 else 0
    # Break the roof, balcony and window strips into separate bays using
    # real recesses and piers. Cheap flat side windows are retained at distance.
    for k in range(1,n):
     z=k*3.16+.712
     panel((0,front+s*.019),a,w-.97,z+.981,1.544,glass)
     panel(((w*.5+.032)*s,0),s*pi*.5,d*.491,z+.933,1.48,glass)
     panel(((w*.5+.049)*s,0),s*pi*.5,d*.194,z+.91,1.53,wall)
     if s>0 and i%3!=2:
      x=(.188 if i%2 else -.158)*w
      B(x,front+.326,w*.386,.681,z,.139,band)
      panel((x,front+.673),pi,w*.386,z+.139,.783,tint(band,1.07))
      panel((x,front+.676),pi,w*.385,z+.978,.077,'E1E1D5')
     elif i>3:panel((0,front+s*.031),a,w,z,.274,band)
    bays=max(3,round(w/3.183))
    for j in range(1,bays):
     x=w*(j/bays-.5)
     panel((x,front+s*.077),a,.551 if j%2 else 1.026,3.5,h-3.578,wall)
    for j in range(2):
     u=(j-.5)*w*.512
     panel((u,front+s*.066),a,w*.448,.234,2.885,'546464' if i%2 else '647781')
     if i<10 or i>=15:
      B(u,front+s*.482,w*.467,1.252,2.944,.192,['6B9393','AC6856','7A8E70','D09957'][(i+j)%4])
      panel((u,front+s*1.114),a,w*.467,2.718,.234,band)
     for q in (-1,1):panel((u+q*w*.107,front+s*.088),a,.081,.231,2.811,'D5C9B3')
    panel(((w*.5+.061)*s,0),s*pi*.5,d*.874,.154,2.936,'606E6D')
    panel(((w*.5+.065)*s,0),s*pi*.5,d*.054,.094,3.14,band)
    panel(((w*.5+.064)*s,0),s*pi*.5,d*.926,3.112,.223,band)
    if i>4:
     for r in (-1,1):
      B(r*w*.425,front+s*.105,.528,.254,.071,h+.56,band)
      B(r*w*.425,front+s*.268,.168,.164,0,h,'E1D7CA')
  with group('预制','细部-'+key,'街墙'):fine_fronts(i,w,d,n,band)
typemap={}

def city_blocks():
 structures()
 rng=random.Random(1215)
 # Fixed hall and pitch outlines take priority, followed by streets, then
 # waterfront setbacks. Do not grow facade strips over another address.
 unavailable=union_all([campus.buffer(2.67),riverline.buffer(5.5),canal.buffer(4.71),highway.buffer(.36),corridor])
 prepare(unavailable)
 reserved=outline.buffer(-2.0)
 prepare(reserved)
 cells=defaultdict(list)
 plotted=[]
 def nearby(x,y):
  return cells[floor(x/29),floor(y/29)]
 def add_house(point,angle,types,width,depth,factor=1.0):
  x,y=point
  key,w,d,n=typemap[rng.choice(types)]
  h=block(point,width+.92,depth+max(2.685,2.462*depth/d),angle)
  if unavailable.intersects(h) or not reserved.contains(h):return
  if any(h.intersects(z) for z in nearby(x,y)):return
  i,j=floor(x/29),floor(y/29)
  for ii in range(i-1,i+2):
   for jj in range(j-1,j+2):cells[ii,jj].append(h)
  plotted.append(h)
  scale=(width/w,depth/d,rng.uniform(.954,1.032)*factor)
  inst(key,LAYER,'近邻住宅 %04d'%len(plotted),point,.048,angle,scale)
  inst('细部-'+key,LAYER,'街面细部 %04d'%len(plotted),point,.048,angle,scale)
 def row(p,q,spacing,depth,types,r=.37,fill=.876,factor=1.):
  count=max(1,round(dist(p,q)/spacing))
  a=angle(p,q);step=dist(p,q)/count
  if cos(a)<0:a+=pi
  for j in range(count):
   tile=mix(p,q,(j+.5)/count)
   point=loc(tile,a,0,rng.uniform(-r,r))
   add_house(point,a+rng.uniform(-.017*r,.017*r),types,step*fill*rng.uniform(.956,1.018),depth*rng.uniform(.951,1.036),factor)
 old=(0,0,1,1,2,3,3,4)
 mid=(4,5,6,7,8)
 big=(10,11,12,13,14)
 # 黄岐第一城. Fan of angled rows west of 北环路, and mixed towers further west.
 row((-124,-252),(64,-311),21.1,12.8,(6,7,6,8),.122,.937)
 row((-77,-376),(31,-313),25.4,12.55,(7,8,9),.17,.94)
 row((-200,-357),(-172,-241),26.14,16.8,(9,10,9),.17,.847)
 for y,stop in [(-217,-197),(-243,-114),(-270,-36),(-295,39)]:
  row((-236,y),(stop,y-(stop+236)*.273),20.21,13.4,(6,7,8,6),.11,.936)
 row((-58,-352),(64,-312),21,13.5,(6,7),.197,.936)
 row((-86,-380),(-23,-321),22,13.2,(6,7),.17,.918)
 row((-153,-400),(-31,-380),20.8,14.31,(6,7),.16,.934)
 row((-240,-442),(-97,-419),23.61,14.43,(6,7,8),.12,.934)
 row((-252,-476),(-155,-459),23.17,14.36,(6,7),.14,.944)
 row((-280,-415),(-181,-404),17.32,13.78,mid)
 row((-268,-375),(-265,-224),31,19.3,(9,10,11),.296,.781)
 row((-195,-372),(-170,-272),32,19.8,(9,10,11),.19,.734)
 for x in (-310,-287):
  row((x,-416),(x+7,-216),15.7,13.5,mid)
 # Three compact lanes of terrace houses between the west parcels, then
 # a dense network of narrow blocks along the western edge of the model.
 for j,x in enumerate([-365,-347,-317,-300,-282,-264,-246,-233]):
  row((x,-214),(x+j*.67,86),12.24+j%3,10.28+j%4*.426,old,.638,.846)
 for j,y in enumerate([-35,-14,4,23,43,66]):
  row((-211,y),(-168,y+.07),11.48,11.8,old,.38,.859)
 # Around the two entrances off 洪湖路, keeping a large gap for the recess.
 for x in [-365,-346,-316,-280,-262,-242,-225,-207]:
  row((x,104),(x-1.4,330 if x<-225 else 301),12.91,11.77,old,.78,.827)
 # 河畔花园: perimeter bars and a second broken perimeter around a garden.
 for y in (112,148,251,287):
  row((-32,y),(196,y-4.26),23.1,15.1,(6,7,7,8),.198,.945)
 for x in (-21,9,138,186):
  row((x,124),(x-1.76,269),21.21,14.14,(6,7,8),.214,.915)
 row((48,170),(129,169),19,11.54,(4,6,7))
 row((61,229),(153,228),20,12.69,(6,7))
 # 江滨大厦 and the tighter eastern lanes. Leave the diagonal watercourse free.
 row((282,-69),(236,91),16.4,10.81,mid,.187,.918)
 row((238,98),(233,264),19.8,12.371,(7,8,7),.114,.915)
 for x in [257,285,302,320,339,356,372,391,409,427]:
  row((x,-88),(x-.48,256),12.82,11.35,old,.616,.822)
 for j in range(8):
  row((253+23*j,301),(458,115+j*29),23.6,15.82,mid,.347,.887)
 for j in range(4):
  row((-189,353+j*24),(189,346+j*24),25.725,15.52,mid,.233,.874)
 # 沙面新城 across the river. Dense at the riverfront, stopping after 3 rows.
 for i in range(3):
  row((288+47*i,-704),(432+41*i,-475-i*26),36,18.56,big,.951,.679,1.096)
  row((494+27*i,-394-i*29),(666,-279-i*30),34.02,19.6,big,.75,.683,1.071)
 # Narrow infill follows the same alleys as surrounding houses. A second
 # pass only uses unused, dry parcels and leaves openings into courtyards.
 low=(15,16,17,18,19,20)
 for x in (-410,-396,-371,-358,-346):
  row((x,-461),(x-1,341),10.67,9.366,low,.517,.843)
 for x in (-317,-303,-245,-231,-191):
  row((x,97),(x+2.865,338),11.368,9.384,low,.326,.839)
 for k in range(4):
  row((-411,-426+k*17),(-275,-443+k*17),13.43,10.13,old,.352,.843)
 # Northern fan of apartment bars and the blocks enclosing the west sports ground.
 row((-326,-483),(-112,-449),19.4,12.19,(6,7,8,9),.139,.912)
 row((-263,-510),(-91,-467),21.3,12.76,(5,6,8),.139,.923)
 row((-247,-222),(-243,-379),19.7,12,(6,7,9),.166,.904)
 row((-226,-225),(-223,-359),19.7,12,(6,7,9),.166,.904)
 row((-189,-238),(-167,-329),21.2,12.75,(5,6,8),.14,.91)
 row((-150,-348),(-42,-377),19.62,12.36,(6,7),.21,.916)
 row((-185,-223),(70,-297),19.83,11.14,(5,6,7,8),.165,.933)
 row((-224,-216),(-218,-65),15.48,10.2,(5,6,7),.312,.882)
 row((-192,-53),(-177,-118),10.8,10.67,low,.334,.832)
 # Close rear courts and rows of mixed-height houses behind the eastern creek.
 for x in (245,260,277,291,307,322,338,354,371,390,406,422,439,455,470,486):
  row((x,-93),(x-1.8,266),10.484,9.3,low,.491,.824)
 for i in range(8):
  row((235+i*14,324+i*11),(477+i*14,92+i*11),17.52,11.17,mid,.314,.894)
 for y in (339,364,388,414):
  row((221,y),(343,y-3),22.1,16,(5,6,7,8,9),.226,.866)
 row((424,-546),(492,-657),30.8,18.11,big,.923,.716)
 row((465,-538),(529,-637),28.7,17.34,(10,11,14),.622,.736)
 row((500,-538),(554,-598),29.63,18.29,(10,11,14),.629,.754)
 row((499,-431),(654,-324),31.26,18.11,(10,11,12,14),.925,.731)
 row((520,-465),(654,-376),29.72,18.22,(10,11,14),.531,.754)
 row((531,-493),(635,-431),23.93,14.36,(8,9,10),.443,.803)
 row((581,-541),(624,-490),23.47,15.13,(7,8,9),.318,.815)
 # A few narrower lanes in the gaps. Keep the landscaped embankment,
 # grounds of the school, and the larger residential court unobstructed.
 def infill(x0,z0,x1,z1,a,pitch=10.25):
  for j in range(floor((z1-z0)/pitch)):
   for k in range(floor((x1-x0)/pitch)):
    x=x0+pitch*(k+.5)+rng.uniform(-1.23,1.23)
    z=z0+pitch*(j+.5)+rng.uniform(-1.23,1.23)
    pt=Point(x,z)
    if campus.distance(pt)<7.5 or riverline.distance(pt)<33 or canal.distance(pt)<9.5 or rng.random()<.18:continue
    add_house((x,z),a+rng.uniform(-.056,.056),low,rng.uniform(6.81,9.34),rng.uniform(7.548,9.141))
 infill(-416,-210,-184,343,pi/2,10.92)
 infill(-397,-465,-262,-206,.047,11.73)
 infill(-290,-508,-88,-428,.213,11.14)
 infill(266,-92,500,129,-.02)
 infill(258,127,430,266,-.763)
 infill(225,257,343,377,-.749,12.29)
 # On the opposite bank the high-rises stand in small staggered groups.
 # Keep the central bridge slot and the path along the river free.
 opposite=len(plotted)
 for i in range(3):
  row((291+i*34,-710),(442+i*35,-459-i*26),26.2,16.24,(9,10,14,11),.42,.761,.998)
  row((471+i*17,-388-i*26),(663,-255-i*34),26.3,15.6,(9,10,14,12),.334,.752,.972)
 for i in range(4):
  row((430+26*i,-705+13*i),(360+i*27,-571+14*i),24.4,15.29,(9,10,11),.281,.791)
  row((507+23*i,-480),(662,-384-i*38),24.3,14.71,(8,9,10,11),.437,.77)
 # Short apartment bars follow the outer edges of the courtyard blocks.
 for i in range(4):
  row((-307,-488+i*23),(-114,-458+i*24),18.3,10.44,(5,6,7,9),.159,.915)
 row((-94,-441),(59,-314),17.84,10.97,(5,6,7),.39,.89)
 for x in (-324,-295,-256,-234,-214):
  row((x,-402),(x+1.16,-216),16.17,10.318,(5,6,7),.25,.89)
 row((-28,132),(192,127),22.29,11.683,(6,7,7,8),.251,.899)
 row((-28,271),(192,267),20.43,11.23,(6,7,7,8),.163,.9)
 row((164,144),(162,252),21.68,12.07,(6,7,7,8),.147,.887)
 row((-381,356),(-172,353),17.319,11.331,(4,6,7),.249,.894)
 # 福盛花园, the northern end of the east blocks and the narrow
 # back lanes of the old neighbourhood on the west edge.
 for j in range(3):
  row((-278+j*16,353+j*24),(-185,350+j*24),20,13.18,(6,7,8),.33,.899)
  row((373+26*j,-680),(439+18*j,-595),22.5,15,(9,10,11),.29,.77)
 for i in range(3):
  row((-369+i*19,-349),(-367+i*19,-218),12,9.321,old,.379,.882)
 for i in range(2):
  row((-295,-391-i*24),(-161,-357-i*24),15.1,10.96,(4,5,6,7),.329,.871)
  row((-223,-356-i*28),(-43,-315-i*28),15.35,11.22,(4,5,6,7),.371,.876)
 row((-101,-420),(63,-308),16.12,11.98,(4,5,6,7),.314,.884)
 # A narrower house may occupy a gap between two courtyards. Orient it
 # to the local street grid, never to a random heading or inside the park.
 narrow=(21,21,22,23,24,24,25,26)
 def lane_run(x0,y0,x1,y1,a,count):
  for _ in range(count):
   x=rng.uniform(x0,x1);y=rng.uniform(y0,y1)
   p=Point(x,y)
   if campus.distance(p)<6 or riverline.distance(p)<27 or canal.distance(p)<10:continue
   if corridor.distance(p)<5:continue
   add_house((x,y),a+rng.uniform(-.043,.043),narrow,rng.uniform(5.11,7.38),rng.uniform(6.415,8.54),.996)
 lane_run(-412,-200,-182,328,pi/2,2250)
 lane_run(-401,-431,-302,-196,pi/2,290)
 lane_run(251,-65,468,132,pi/2,860)
 lane_run(267,125,429,259,-.774,545)
 lane_run(211,256,345,394,-.874,243)
 lane_run(-350,-475,-101,-405,.19,220)
 for x in (-398,-376,-352,-327,-292,-235,-217,-196):
  row((x,-186),(x+2.196,303),7.67,6.917,narrow,.157,.817)
 lane_run(-402,-200,-178,306,pi/2,4200)
 lane_run(-389,-435,-218,-210,.037,700)
 lane_run(-278,-372,-7,-222,-.268,620)
 lane_run(248,-93,474,265,-.052,1420)
 lane_run(264,130,405,229,-.763,492)
 lane_run(234,255,362,396,-.731,511)
 print('Secondary plots:',len(plotted)-opposite)
 # Ensure no overlap between any two occupied lots, including diagonal rows.
 for i,a in enumerate(plotted):
  assert not any(a.intersects(b) for b in nearby(*a.centroid.coords[0]) if a is not b),i
 print('Surrounding buildings:',len(plotted),'distinct plots')
 return union_all(plotted)

def bridge():
 # Continuous variable-height deck of Huangqi Bridge. Cross-sections share
 # their inner vertices, including the bend from Huang Hai Road.
 cs=elevated
 def offset(i,lateral,h=0):
  t=angle(cs[max(i-1,0)][:2],cs[min(i+1,len(cs)-1)][:2])
  return flat(loc(cs[i][:2],t,0,lateral),cs[i][2]+h+.097)
 with group(LAYER,'黄岐大桥'):
  for i in range(1,len(cs)):
   def band(y,z,v,h,col):
    face([offset(i-1,y,z),offset(i,y,z),offset(i,v,h),offset(i-1,v,h)],col)
   band(-9.25,0,9.25,0,'777D80')
   band(9.25,-1.168,-9.25,-1.168,'AAA99F')
   band(-.149,.018,.149,.018,'E9C771')
   for s in (-1,1):
    band(9.25*s,0,9.25*s,-1.175,'C6C2B8')
    band(7.888*s,.097,9.27*s,.097,'D6CFC4')
    band(7.888*s,.0,7.888*s,.097,'A99F93')
    band(7.592*s,.019,7.707*s,.019,'EFEFE6')
    band(9.183*s,.097,9.183*s,.62,'BDB9B2')
    for h in [.66,1.23]:tube(offset(i-1,9.183*s,h),offset(i,9.183*s,h),.055,'ADADA2',5,cap=False)
    segments=ceil(dist(cs[i-1][:2],cs[i][:2])/4)
    for j in range(segments):
     u=mix(offset(i-1,9.183*s,.56),offset(i,9.183*s,.56),j/segments)
     cyl(u[:2],.047,u[2],.693,'838984',5)
     if not j%2:
      p=mix(offset(i-1,s*3.849,.022),offset(i,s*3.849,.022),j/segments)
      q=mix(offset(i-1,s*3.849,.022),offset(i,s*3.849,.022),(j+.856)/segments)
      tube(p,q,.064,'ECEDE5',5)
   if i<2:continue
   n=ceil(dist(cs[i-1][:2],cs[i][:2])/48)
   for k in range(n):
    p=mix(cs[i-1],cs[i],(k+1)/n)
    a=angle(cs[i-1],cs[i])
    if p[2]>2.81 and k!=0 or p[2]>7.92:
     for s in (-1,1):
      q=loc(p[:2],a,0,s*4.96)
      cyl(q,1.19,-.49,p[2]-1.246,'ACAFA6',10,1.366)
      cyl(q,1.19,p[2]-1.74,.696,'B8BBB1',10,2.487)
      if riverline.contains(Point(q)):cyl(q,1.89,-.3,.966,'94988B',12)
    q=loc(p[:2],a,0,8.64)
    cyl(q,.117,p[2]+.113,6.287,'797F81',6,.056)
    tube(flat(q,p[2]+6.374),flat(loc(q,a,0,-1.256),p[2]+6.582),.052,'CDD0C5',6)

park_center=(76.3,197.6)
landings=[(-161,-179,30.7),(-83,-178.6,21.43)]

def street_map():
 # The app takes the individual house and parked vehicle footprints from
 # the decoded collision shapes, even for lots outside the camera frustum.
 docks=[]
 for x,y,d in landings:
  docks.extend([block(ax(x,y),27.94,7.426,A),block(ax(x,y+d/2),3.07,d+3.81,A)])
 lines=[*roads]
 for i,(pts,w) in enumerate(streets):
  name='洪湖路' if i<2 else '北环路' if i<4 else '黄海路' if i==4 else '沿江路' if i==5 else ''
  lines.append((name,pts,w))
 plan=dict(land=map_rings(outline),water=map_rings(extra_water),docks=map_rings(union_all(docks)),
           park=park_center,bridge=[list(p) for p in elevated],
           axes=[dict(name=name,path=pts,width=w) for name,pts,w in lines])
 (OUT/'streets.json').write_text(json.dumps(plan,ensure_ascii=False,separators=(',',':'))+'\n','utf8')

def pocket_park():
 # Enclosed green courtyard south of Honghu Road.
 p=park_center
 ring=Point(p).buffer(18.36).difference(Point(p).buffer(15.31))
 plane(ring,.09,'D7CBBD')
 plane(Point(p).buffer(15.27),.078,'88AB72')
 for i in range(8):
  t=i*pi/4
  if i%2==0:
   a,b=loc(p,t,13.664),loc(p,t,17.77)
   strip(a,b,2.2,.08,.023,'DACBB2')
  q=loc(p,t,15.641)
  box(q,.554,2.347,.09,.42,'BCB3A4',t)
 cyl(p,5.123,.069,.467,'BEBAA9',30)
 cyl(p,4.694,.534,.095,'75A6AC',30)

def neighborhood():
 buildings=city_blocks()
 street_map()
 ground=outline.difference(GROUND['outline']).difference(extra_water)
 with group(LAYER,'黄岐 · 周边地面','街墙'):
  solid(ground,-2.94,2.978,'B8BCA8',bot=False)
  plane(extra_water,-.887,'4B6353','实体')
  # The access roads are offset from the lit campus paving.
  plane(highway.difference(union_all([geoline(ps,w+5) for _,ps,w in roads])).intersection(outline),.061,'C7C3B9')
  asphalt=union_all([geoline(ps,w) for ps,w in streets]).intersection(outline)
  plane(asphalt,.072,'888B8A')
  plane(geoline([p[:2] for p in elevated[:5]],16.71),.071,'898B88')
  for ps,w in streets:
   if w<9:continue
   axis=LineString(ps).intersection(outline)
   if axis.is_empty:continue
   for line in getattr(axis,'geoms',[axis]):
    for s in (-1,1):
     edge=line.offset_curve(s*(w*.5-.51),join_style=2)
     for part in getattr(edge,'geoms',[edge]):
      for p,q in zip(part.coords,part.coords[1:]):slab(mix(p,q),dist(p,q),.117,.082,'DDDCD1',angle(p,q))
    for t in np.arange(2,line.length-4,7.122):
     p=line.interpolate(t).coords[0];q=line.interpolate(t+3.22).coords[0]
     slab(mix(p,q),dist(p,q),.16,.08,'E8DBAE',angle(p,q))
  for i in range(4):
   zebra(loc((211.598,88.72),i*pi/2,0,16.93),i*pi/2,18,4.266)
  # Slightly lighter paving in the alleys, with a darker contact apron at the walls.
  paved=buildings.buffer(2.756,quad_segs=1).difference(highway).intersection(outline)
  plane(paved,.047,'C4BFB3')
  plane(buildings.buffer(.542,quad_segs=1),.052,'908F80')
  pocket_park()
  # Paved riverside path on the opposite bank. Clip the ends to the
  # extent of the diorama, including the bridge crossing above.
  promenade=LineString(far).offset_curve(-3.65).buffer(1.61,cap_style=2)
  walkway=promenade.intersection(outline).difference(union_all([buildings,riverline,highway]))
  plane(walkway,.064,'B9B5A4')
 with group(LAYER,'黄岐 · 水口水道与九村涌','水面'):
  plane(extra_water,.033,'617F80')
 bridge()
 wharf()
 plant_edges(buildings)

def plant_edges(buildings):
 seed=random.Random(136)
 # Shared street trees. Distinct silhouette from the trees within the school.
 for j,c in enumerate(['587646','546F4F','839655','5A8951']):
  with group('预制','街树'+str(j),'街墙'):
   cyl((0,0),.158,0,2.65,'756650',6,.085)
   for i in range(5):
    a=2.399*i
    p=loc((0,0),a,1.414-i*.261)
    egg(flat(p,3.571+.469*i),1.381,1.282,1.641,tint(c,.824+.071*i),7,4,.163)
 with group('预制','绿篱','街墙'):
  box((0,0),4.814,1.084,.06,.244,'CCC7B8')
  box((0,0),4.659,1.018,.268,.512,'718F53')
 for i in range(5):
  with group('预制','车'+str(i),'街墙'):
   car(['DDD9C8','40667B','BABAB9','83534C','484E54'][i],i%2)
 forbidden=union_all([buildings,extra_water,river,campus,corridor,highway.buffer(-1.15)])
 prepare(forbidden)
 coords=[]
 first=len(INST)
 for ps,w in streets+[(ps,w) for _,ps,w in roads]:
  axis=LineString(ps).intersection(outline)
  if axis.is_empty:continue
  for leg in getattr(axis,'geoms',[axis]):
   for t in np.arange(7,leg.length-4,6.67 if w>=9 else 9.01):
    p=leg.interpolate(t).coords[0];a=angle(p,leg.interpolate(t+1).coords[0])
    for s in (-1,1):
     q=loc(p,a,0,s*(w*.5+2.328))
     if w>=8.5 and seed.random()>.69 and abs(p[0]-HONGHU_X)>18:
      v=loc(p,a,0,s*(w/2-1.634))
      if not campus.buffer(.8).contains(Point(v)) and dist(v,ax(0,-123.85))>16 and dist(v,(211.5,89))>22:
       if all(dist(v,u)>5.71 for u in coords):
        inst('车'+str(seed.randrange(5)),LAYER,'街边车辆',v,.073,a+(pi if s<0 else 0),seed.uniform(.893,1.075))
        coords.append(v)
     if 38<q[0]<135 and 76<q[1]<83:continue
     if dist(q,ax(0,-123.85))<15 or dist(q,(HONGHU_X,90.61))<17:continue
     if not forbidden.intersects(Point(q).buffer(1.06)) and seed.random()>.27:
      inst('街树'+str(seed.randrange(4)),LAYER,'行道树',q,.074,a,seed.uniform(.74,1.137))
 for q in range(23):
  p=loc((76.3,197.6),q*2.399,seed.uniform(7.8,14.39))
  inst('街树'+str(q%4),LAYER,'住宅区绿植',p,.08,q,seed.uniform(.718,1.107))
 for k in range(-15,16):
  if abs(k)<2:continue
  p=ax(k*7.335,-137.757)
  if GROUND['highway'].distance(Point(p))<1.21 or any(abs(k*7.335-m)<2.55 for m in [-81,-54,-27,27,54,81]):continue
  inst('街树'+str(k%4),LAYER,'江堤行道树',p,.11,A,seed.uniform(.913,1.286))
  inst('绿篱',LAYER,'江堤树池',p,.05,A)
 for i in range(4400):
  p=seed.uniform(-370,529),seed.uniform(-650,347)
  q=Point(p)
  if not outline.contains(q) or forbidden.intersects(q.buffer(1.613)) or highway.distance(q)>28 and seed.random()<.707:continue
  if GROUND['outline'].contains(q):continue
  inst('街树'+str(seed.randrange(4)),LAYER,'街坊绿化',p,.038,i*.781,seed.uniform(.66,1.42))
 # Green screen between the opposite-bank towers, plus the promenade.
 for offset,step in [(-1.72,6.29),(-7.22,8.734)]:
  row=LineString(far).offset_curve(offset)
  for t in np.arange(1.2,row.length,step):
   p=row.interpolate(t).coords[0]
   if forbidden.intersects(Point(p).buffer(.877)):continue
   inst('街树'+str(seed.randrange(4)),LAYER,'沿岸绿化',p,.038,t*.37,seed.uniform(.824,1.267))
 for _ in range(1230):
  p=seed.uniform(251,661),seed.uniform(-744,-224)
  point=Point(p)
  if not outline.contains(point) or forbidden.intersects(point.buffer(1.996)):continue
  if point.distance(LineString(far))<6.7:continue
  inst('街树'+str(seed.randrange(4)),LAYER,'沿岸绿化',p,.038,seed.random()*pi2,seed.uniform(.81,1.314))
 # Adjacent street segments share corners. Reject spillover at the edge,
 # crossings, quay and canal before creating the final instance batches.
 keep=[];trees=defaultdict(list)
 dry=outline.difference(extra_water.union(river))
 prepare(dry)
 parked=[block(p,4.43*s[0],2.03*s[1],a) for k,_,_,p,_,a,s in INST[:first] if k.startswith('车')]
 for obj in INST[first:]:
  k,_,_,p,_,a,s=obj
  if not k.startswith('车'):continue
  zone=block(p,4.44*s[0],2.04*s[1],a)
  if not dry.contains(zone) or zone.intersects(buildings):continue
  if abs(p[1]-90)<21 and (abs(p[0]-HONGHU_X)<12.3 or abs(p[0]+163)<7.62):continue
  if any(zone.intersects(q) for q in parked):continue
  parked.append(zone);keep.append(obj)
 curb=union_all(parked).buffer(.728)
 prepare(curb)
 for obj in INST[first:]:
  k,_,_,p,_,a,s=obj
  if k.startswith('车'):continue
  if k.startswith('街树'):
   pt=Point(p)
   if not dry.contains(pt) or curb.intersects(pt):continue
   gx,gy=floor(p[0]/4),floor(p[1]/4)
   if any(dist(p,q)<2.88 for u in range(gx-1,gx+2) for v in range(gy-1,gy+2) for q in trees[u,v]):continue
   trees[gx,gy].append(p)
  keep.append(obj)
 INST[first:]=keep
 print('Vehicles including gate:',len(parked),'trees',sum(x[0].startswith('街树') for x in INST))

def car(paint,suv):
 h=1.55 if suv else 1.393
 box((0,0),4.287,1.771,.292,.611,paint)
 box((-.085,0),3.841,1.786,.91,.057,paint)
 for s in (-1,1):
  box((2.138*s,0),.111,1.521,.307,.176,'484D4B')
  box((2.138*s,0),.148,.496,.488,.149,'46637B')
  for v in (-1,1):
   box((2.131*s,.564*v),.087,.443,.658,.165,'FFEFCC' if s>0 else 'B3483B')
   x=1.334*s
   tube((x,.723*v,.334),(x,.927*v,.334),.334,'373F40',10)
   tube((x,.927*v,.334),(x,.944*v,.334),.201,'ACAEAA',8)
  def V(x,y,z):return (x,y*s,z)
  quad(V(-1.687,.85,.91),V(1.38,.85,.91),V(.668,.714,h),V(-1.27,.714,h),'50616A')
  for x in [-1.26,-.354,.627]:
   tube(V(x,.851,.912),V(x,.711,h),.037,paint,5)
  box((.76,.92*s),.244,.18,.984,.144,paint)
 for x,y in [(-1.69,-1.27),(1.38,.668)]:quad((x,-.85,.907),(x,.85,.907),(y,.715,h),(y,-.715,h),'586972')
 box((-.303,0),2.013,1.49,h-.012,.081,paint)

def wharf():
 # Two landing stages visible northwest of the main gate in the aerial view.
 with group(LAYER,'北环路 · 江堤码头','街墙'):
  for k,(x,y,distance) in enumerate(landings):
   def P(u,v):return ax(x+u,y+v)
   deck=1.11
   box(P(0,0),27.814,7.3,.037,deck-.037,'7F8580',A)
   slab(P(0,0),27.94,7.426,deck+.011,'B4A995',A)
   for s in [-1,1]:
    for j in range(5):
     q=P(s*13.63,2.754-j*1.385)
     cyl(q,.281,.813,.631,'5C5D57',9)
    for j in range(9):
     q=P(13.06-3.265*j,3.282*s)
     cyl(q,.08,deck,2.76,'D1D3CB',7)
     box(P(13.06-3.265*j,3.771*s),.749,.173,.42,.512,'464D4C',A)
   if not k:
    box(P(0,0),28.78,7.785,deck+2.707,.219,'558974',A)
    box(P(0,0),26.16,6.773,deck+2.924,.328,'7EAF92',A)
   else:
    box(P(8.63,-.75),7.332,5.191,deck+2.707,.168,'DBDED6',A)
    box(P(8.63,-.75),7.081,4.94,deck,2.709,'9F9E91',A)
    panel(P(8.63,1.73),A+pi,6.71,deck+1.2,1.02,'46595C')
   for s in [-1,1]:
    fence([P(s*1.492,3.686),P(s*1.492,distance)],deck,.974,'B3C1BB',2.32,.048,3)
    for sp in range(5,round(distance),5):cyl(P(s*1.26,sp),.19,-.19,1.141,'8D938C',8)
   box(P(0,(distance+3.65)/2),3.07,distance-3.65,.869,.242,'9C9A8C',A)
   stairs(P(0,distance),A+pi,3.071,6,.163 if not k else .146,.318,.133 if not k else .234,'DFD5C3')
   fence([P(-13.823,-3.551),P(13.823,-3.551)],deck,.993,'ACB2AE',1.76,.039,2)
  for j in range(3):
   p=ax(-142+j*41,-213-j*12)
   a=A+.003+j*.015
   def V(x,y,z):return flat(loc(p,a,x,y),z)
   low=[(-10.3,-1.61),(-7.385,-2.28),(7.22,-2.28),(11.21,0),(7.22,2.28),(-7.385,2.28),(-10.3,1.61)]
   water=[loc(p,a,x*.918,y*.874) for x,y in low]
   rim=[loc(p,a,x,y) for x,y in low]
   for i in range(len(rim)):quad(flat(water[i-1],.01),flat(water[i],.01),flat(rim[i],1.281),flat(rim[i-1],1.281),'3B514E')
   plane(rim,1.289,'D0CBBB')
   box(loc(p,a,-4.27),6.12,3.877,1.279,2.228,'DFDFCE',a)
   for s in [-1,1]:panel(loc(p,a,-4.27,s*1.956),a+(pi if s>0 else 0),5.718,2.05,.895,'485A5F')
   box(loc(p,a,-4.27),6.61,4.068,3.512,.178,'697F87',a)
   box(loc(p,a,3.73),8.245,3.764,1.292,1.076,['84604B','6F7E80','687B71'][j],a)
   cyl(loc(p,a,-4.22),.068,3.658,1.976,'8C9792',6)
