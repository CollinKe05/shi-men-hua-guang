"""黄岐本部的道路、用地、底板与平面控制。"""
from core import *
from shapely.geometry import mapping
from shapely.ops import polygonize
from shapely import set_precision
GIS=ROOT/'figure/石门中学_黄岐本部/地图_OSM'
osm=json.loads(Path(__file__).with_name('basemap.json').read_text(encoding='utf-8'))
def xy(p):return (round((p['lon']-113.17904)*102425,3),round((23.12396-p['lat'])*110750,3))
def ll(g):return affinity.translate(affinity.scale(g,1/102425,-1/110750,origin=(0,0)),113.17904,23.12396)
ways={e['id']:[xy(p) for p in e['geometry']] for e in osm['elements'] if e['type']=='way'}
relation=next(e for e in osm['elements'] if e['id']==20346149)
parcels=sorted(polygonize([LineString([xy(p) for p in w['geometry']]) for w in relation['members'] if w.get('role')=='outer']),key=lambda p:-p.area)
main_old,south,west=parcels
main=main_old.union(Polygon([(-65,-45),(-9,-74),(115,-37),(90,70),(49.7,78.8),(-12,78.65),(-72,79.25)]))
campus=union_all([main,south,west])
A=.766;O=(76.5,-152.4)
# Opposing openings use the same crossing centre even if a gatehouse moves.
HONGHU_X=-113.11
FEIHONG_GATE_Y=101.562
FEIHONG_LODGE=(HONGHU_X-7.046,FEIHONG_GATE_Y+1.479)
def ax(x,y):return loc(O,A,x,y)
track=(-47.35,-147.35);at=.156
def tr(x,y):return loc(track,at,x,y)
# 根据校友日图与斜视航拍勾绘，湖沿的凹槽留给教学楼与湖滨步道
bank=[(-8,-79),(4,-79),(18,-77),(30,-72),(47,-61),(60,-56),(73,-54),(82,-52.5),(95,-54),(113,-54),(127,-61),(140,-71),(151,-80),(163,-87),(171,-86),(174,-78),(169,-69),(159,-59),(148,-48),(138,-37),(129,-30),(118,-25),(102,-21),(85,-20),(71,-23),(59,-30),(47,-40),(33,-47),(24,-51),(11,-54),(-2,-57),(-13,-62),(-17,-72)]
lake=Polygon(curve(bank,5,True))
PAVE='DBD5C6';LIGHT='E9E4D9';EDG='F6F0DC';LAWN='90AF67';BORDER='B5B4A4';BRICK='C57860';ROAD='858789'
roads=[('洪湖路',[(-194,90.8),(-160,90.8),(-104,90.6),(-53,90.3),(8,89),(186,88.5)],13),
 ('中北路',[(-162.8,92),(-163,44),(-163,-1),(-162,-16),(-161,-40),(-148,-118),(-135,-181),(-124,-233),(-73,-247),(-21,-261),(24,-274),(54,-285),(101,-306)],8),
 ('北环路',[(89,-318),(109,-295),(142,-260),(173,-232),(206,-204),(252,-165)],15.5)]
def geoline(ps,w,curvepts=0,rounded=False):
 return LineString(curve(ps,curvepts) if curvepts else ps).buffer(w/2,cap_style=1 if rounded else 2,join_style=1 if rounded else 2,quad_segs=4)
def block(p,w,d,a=0):return Polygon(corners(p,w,d,a))
def map_rings(geometry,epsilon=.16):
 # Round the connected geometry before splitting into rings. Rounding the
 # vertices one by one let a curb cross its adjacent hole on the mini-map.
 snapped=set_precision(geometry.simplify(epsilon),.01)
 assert snapped.is_valid,'小地图轮廓交叉'
 return [[[[round(x,2),round(z,2)] for x,z in ring.coords] for ring in [p.exterior,*p.interiors]] for p in pieces(snapped) if p.area>.84]
river=block(ax(0,-194.281),226.59,76.55,A)
def path(ps,w=4,c=PAVE,rounds=0,z=.105,trim=True):
 g=geoline(ps,w,rounds,True)
 PATHS.append((g,z,c,trim))
 return g
def yard(g,c=PAVE,z=.091,trim=False):
 geom=coordpoly(g);PATHS.append((geom,z,c,trim));return geom
def walkways():
 # 轴线、中北路一侧、环跑道与教学区
 yard(block(ax(0,-56),42,100,A),'D9D2C2')
 path([ax(-87,-89),ax(0,-90),ax(109,-89)],5.9,'B7B5AB',2)
 path([ax(0,-127),ax(0,-76)],14,'CFCCC1')
 path([ax(-23,-89),ax(-23,-18),ax(-23,7)],5.5)
 path([ax(21,-89),ax(20,-40),ax(19,-12),ax(14,6),(74,-129)],5.8,rounds=3)
 path([ax(-93,-39),ax(-72,-37),ax(-27,-36),ax(-22,-5)],4)
 path([ax(-107,-51),ax(-105,-30),ax(-102,1),tr(48,-58),tr(48,21),(1,-92)],4.2,'BEB9A9',3)
 path([ax(-42,-33),ax(-39,-2),ax(-26,2),ax(-17,9),ax(14,12),ax(29,8),ax(48,-1)],4.8,rounds=4)
 path([ax(109,-86),ax(112,-49),ax(111,-24),ax(106,-17),ax(102,-13),ax(88,-14)],5.6,rounds=5)
 path([(6,-96),(21,-106),(30,-125),(58,-127),(74,-129),(94,-136),(110,-140),(127,-131),(143,-118),(164,-96),(181,-119),(192,-143)],5.6,rounds=4)
 path([(160,-95),(144,-85),(127,-69),(114,-57.6),(97,-57.5),(84,-56),(72,-58),(60,-59),(46,-64),(32,-74),(14,-82),(1,-85),(-9,-90)],3.8,rounds=4)
 path([tr(-47,-62),tr(-47,56),(-106,-73),(-94,-62)],4.2)
 path([tr(-48,-55),(-84,-211),(-66,-226),(-33,-239),(-11,-238),(5,-222),tr(47,-52)],4.5,rounds=4)
 path([(-147,-41),(-124,-67),(-90,-60),(-73,-61),(-56,-61),(-36,-69),(-10,-87),(9,-88)],4.2,rounds=3)
 yard(block((12,-112),21,30,at),'E0DACB')
 path([(-151,-39),(-117,-36),(-76,-30),(-31,-24),(-12,-25),(22,-25),(44,-26),(56,-23),(67,-16),(94,-14),(131,-17),(154,-20)],5.4,'CECBBE',3)
 # 老宿舍区和附属院落
 path([(-151,-37),(-153,-2),(-153,33),(-151,67),(-139,74),(-117,75),(-114,90)],4,'C5C2B5',3)
 path([(-114,84),(-114,61)],8.1)
 yard(block((-114.765,52.8),16.727,22.7),'D6CDB9')
 yard(block((-114.723,80.685),11.587,6.68),'C5C0B5')
 for s in (-1,1):path([(-114,62),(-114.83+5.89*s,52.75),(-114,40)],4.31,rounds=4)
 path([(-114,42),(-114,1),(-107,-30)],6)
 path([(-114,37.08),(-105.98,37.08)],7.61)
 path([(-144,40),(-120,41),(-115,39)],4)
 path([(-42,-51),(-39,-27),(-41,-4),(-46,26),(-48,61),(-52,83)],5.4)
 path([(-148,-.8),(-122,-.2),(-104,1),(-76,4),(-41,4),(-12,7),(10,10),(24,10)],4)
 path([(-45,34),(-12,37),(16,37),(42,40),(52,50)],4.7)
 path([(-128,74),(-102,70),(-72,69),(-43,67),(-18,68),(8,68),(33,60),(48,54)],5.3,'CEC9B9',4)
 path([(14,-26),(12,-6),(6,18),(5,48),(8,62),(28,68),(37,78)],4.2,'D6CFBF',3)
 path([(58,-19),(57,-8),(58,4),(56,15),(68,26),(80,30),(97,29),(115,31),(128,35)],5.6,rounds=3)
 path([(129,76),(130,42),(130,20),(131,6),(136,-7),(145,-19),(162,-54),(180,-69)],4.8,rounds=4)
 path([(42,76),(46,54),(47,44),(64,35),(80,30)],5)
 path([(183,-74),(208,-58),(196,-23),(179,24),(164,70),(134,75)],3.3,rounds=5)
 yard(block((-76,72),55,11),'DBD4C6')
 # 独立两区
 path([(-173,-51),(-173,-114),(-165,-136),(-157,-171),(-156,-196)],4,rounds=3)
 path([(-198,-141),(-175,-140),(-163,-135)],4)
 path([(-165,107),(-134,107),(-113,108),(-83,105),(-65,107)],5.5,rounds=3)
 path([(HONGHU_X,82.736),(HONGHU_X,104.113),(HONGHU_X,114.232),(-109.24,128),(-109.19,139)],7.816,rounds=3)
 yard(block((HONGHU_X,100.811),15.672,7.46),'C5C0B5')
 path([(-165,109),(-165,161),(-164,251),(-154,262),(-115,271)],4,rounds=5)
 path([(-57,110),(-57,174),(-57,260)],3)
 path([(-159,154),(-115,155),(-70,157),(-57,156)],3)
 path([(-105,106),(-105,142)],4)
 # 钟麟湖滨水小路与广场
 rim=lake.buffer(3.2,quad_segs=3).difference(lake)
 yard(rim,'E8DFCE',.126)
 yard(Polygon(curve([(103,-16),(112,-23),(133,-33),(143,-29),(146,-15),(132,-5),(112,-4)],4,True)),'E9E1D2',.124)
def zebra(p,a,n=9,w=8):
 for j in range(n):slab(loc(p,a,(j-(n-1)/2)*.67),.36,w,.082,'F6F2DF',a)
GROUND={}
def terrain():
 walkways()
 highway=union_all([geoline(ps,w+5) for name,ps,w in roads])
 from district import extra_water
 land=union_all([campus,highway,river,block(ax(0,-104),123,32,A),block(ax(0,-144),226,28,A)])
 outline=land.buffer(13,quad_segs=5).buffer(-10,quad_segs=4)
 outline=union_all([Polygon(p.exterior) for p in pieces(outline)]).simplify(.15)
 with group('01 场地','校园沙盘 · 底座'):
  solid(outline.buffer(-.3,quad_segs=3),-6.3,1.1,'4D645F')
  solid(outline,-5.2,.34,'C29B60')
  solid(outline.buffer(.12,quad_segs=3),-4.86,3.9,'CCBFA8')
  dry=outline.difference(lake.union(river).union(extra_water))
  solid(dry,-.96,.95,'E8E0CF',bot=False)
  plane(dry,.0,'A7B99A')
  plane(lake,-.624,'2E574F')
  plane(river,-.887,'4B6353')
  # 岸线实际挖出，下沉的水面
  solid(dry,.007,.043,'ACBD8D',bot=False)
  plane(campus.difference(lake),.061,LAWN,'草地')
  solid(lake.buffer(.52).difference(lake),.051,.25,'BDB4A0')
  solid(lake.buffer(.65).difference(lake.buffer(-.1)),.291,.068,'F6E7D2')
 with group('01 场地','钟麟湖 · 水面','水面'):
  # One continuous sheet. The ripple normals replace overlapping splash strips.
  plane(lake,.033,'577E89')
  occupy(lake,'水域')
 feature('钟麟湖',(76,-36),1.6,'景观','教学区和生活区之间的弧形水面，湖岸线依照俯视图勾绘。',132,103,34,2)
 with group('01 场地','环校道路 · 北环路、洪湖路、中北路','铺装'):
  surface=union_all([geoline(ps,w) for name,ps,w in roads])
  plane(highway,.068,'CCC6B9','石材');plane(surface,.073,ROAD,'沥青')
  for name,ps,w in roads:
   g=LineString(ps)
   for s in [1,-1]:
    line(list(g.offset_curve(s*(w/2-.35),join_style=2).coords),.13,.076,'E9E5CF')
   if w>12:
    for s in [1,-1]:line(list(g.offset_curve(.14*s,join_style=2).coords),.11,.079,'E5BE66')
   for t in np.arange(.5,g.length-2,5):
    p,q=[g.interpolate(v).coords[0] for v in (t,t+2.6)]
    for sep in ((-.24*w,.24*w) if w>12 else (0,)):
     slab(loc(mix(p,q),angle(p,q),0,sep),2.6,.14,.078,'F5EBD5',angle(p,q))
  zebra((-161.2,-50),pi/2+.125,8,7.4)
  zebra(ax(0,-123.85),A+pi/2,22,8.807)
  SKIP.append(highway)
 GROUND.update(outline=outline,highway=surface)
 return outline
def savegeo():
 def gj(features):
  return json.dumps(dict(type='FeatureCollection',attribution='© OpenStreetMap contributors / ODbL 1.0',features=[dict(type='Feature',geometry=mapping(ll(g)),properties=p) for p,g in features]),ensure_ascii=False,indent=1)
 rec=[(dict(osm_id=20346149,osm_type='relation',name='石门中学',part=i+1),g) for i,g in enumerate(parcels)]
 for w in osm['elements']:
  if 'building' not in w.get('tags',{}) or w['type']!='way':continue
  rec.append((dict(osm_id=w['id'],osm_type='way',**w['tags']),Polygon(ways[w['id']])))
 if GIS.is_dir():(GIS/'黄岐本部_补全校界与16栋建筑.geojson').write_text(gj(rec),encoding='utf8')
 (OUT/'osm.json').write_text(json.dumps([dict(kind='relation' if i<3 else 'way',rings=[[[round(x,2),round(y,2)] for x,y in r.coords] for r in [g.exterior,*g.interiors]]) for i,(_,g) in enumerate(rec)],separators=(',',':')),encoding='utf8')
 rec=[(dict(name=nm,kind='场地',source='OSM + 2024 导览图修订' if i==0 else 'OSM'),g) for i,(nm,g) in enumerate(zip(['主校园及中部院落','南区','西区'],[main,south,west]))]
 for name,kind,g in FOOTPRINTS:rec.append((dict(name=name,kind=kind,source='模型投影近似'),g))
 (OUT/'建模轮廓_WGS84.geojson').write_text(gj(rec),encoding='utf8')
