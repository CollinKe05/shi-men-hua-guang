"""Build one joined pedestrian surface after the buildings and water are known."""
from siteplan import *
from shapely.ops import nearest_points
from shapely import shortest_line

def school_walks():
 # Follow the arc without crossing a lane. The back of the west grandstand
 # narrows opposite dormitory 2, then widens again by the other entrances.
 edge=arc(tr(0,42.195),49.41,54,0,pi,at)
 path([tr(49.41,25.766),*edge,tr(-49.41,39.5)],3.73,'CDC2AF')
 path([tr(48.11,-52.3),tr(48.11,-14),tr(48.11,14.2),tr(47.967,20.3),tr(49.41,26.156)],2.31,'D5C7AD',2)
 path([tr(-49.254,-55.441),tr(-49.254,-31),tr(-59.83,-30.28),tr(-60.13,-17),tr(-60.239,.238)],3.29,'C8BEAE',2)
 path([tr(-60.239,.238),tr(-58.005,4.47),tr(-57.982,6.51),tr(-57.887,17.144),tr(-56.282,22.421),tr(-56.127,39.48),tr(-55.821,46.948)],2.118,'C8BEAE',3)
 path([tr(-55.821,46.948),tr(-51.223,61.667),tr(-42.96,76.7),tr(-30.664,88.63),tr(-15.302,91.183),tr(0,91.732)],3.877,'C8BEAE',4)
 for pts in [
   [(-112.003,-180.45),tr(-60.224,-22.882),tr(-49.331,-30.372)],
   [(-110.019,-131.89),tr(-56.184,24.194)],
   [(-130.049,-81.134),tr(-56.982,76.619),tr(-42.831,76.926)],
   [(-94.04,-57.998),tr(-32.473,88.852)],
   [tr(-55.821,46.948),(-118.34,-93.6),(-128.33,-81.02)],
   [(-44.005,-50.019),(-42.487,-57.651),(-36.707,-66.59)],
   [tr(4.51,91.1),(-62.102,-53.376),(-61.39,-56.7)]]:
  path(pts,3.297,'CFC5B2',2)
 # A broad fork on both sides of the library meets at the teaching entrance.
 path([ax(-9.741,-24.73),ax(-15.121,-21.64),ax(-21.981,-13.336),ax(-22.14,5.47),(57.1,-147.38),(60.71,-134.825),(59.84,-121.15)],5.36,'D8CEBB',3)
 path([ax(9.33,-27.63),ax(18.41,-21.832),ax(18.18,-12.151),ax(15.62,7),(76.3,-130.346),(64.58,-129.6),(59.86,-121.26)],4.736,'D8CEBB',3)
 path([(28.59,-128.11),(47.283,-129.319),(60.332,-127.63),(76.494,-126.21),(86.706,-124.377),(106.23,-125.037),(116.5,-129.27)],4.512,'D4CAB6',3)
 path([(34.374,-128.517),(28.726,-119.55),(27.954,-104.86),(31.976,-99.37),(42.97,-100.237),(52.831,-101.244),(60.233,-100.44),(77.243,-98.132),(87.926,-98.621),(96.98,-96.776),(109.42,-95.621),(113.621,-101.245),(116.694,-111.625),(115.1,-120.93),(113.7,-127.7)],3.335,'D5CCB5',3)
 path([(30.692,-123.028),(25.142,-113.683),(20.461,-101.017),(6.621,-95.938),(1.215,-87.591),(-8.91,-86.066),(-20.013,-74.737),(-36.765,-65.366)],3.736,'CFC2AA',3)
 path([(-24.065,-70.138),(-19.728,-68.148),(-16.31,-61.61)],3.43,'D6CDB9',3)

def resurface(wings,entries,trips):
 # Avoid routing coloured tiles through playing surfaces, walls and ponds.
 hard=union_all([g for n,k,g in FOOTPRINTS if k in ('建筑','附属用房','水域','运动场','球场','纪念像','构筑物','看台','花坛')])
 school_walks()
 island=union_all([lake.buffer(.27),GROUND['highway'],hard]).buffer(.006)
 free=GROUND['outline'].difference(island)
 # Lines taken from the alumni plan and video stills. Complete the former
 # blind ends at the track, at both bridgeheads and between residential bars.
 extra=[
   ([ax(-22.97,-9.41),ax(-22.25,8.75),(57.18,-147.38),(60.51,-133.83),(60.37,-123.59)],4.26),
   ([ax(-9.98,-24.66),ax(-14.45,-22.72),ax(-19.01,-17.65),ax(-22.1,-9.41)],3.25),
   ([(29.7,-123.4),(36,-130.9),(56.4,-130.4),(60,-120.3)],4.12),
   ([(5.9,-96.1),(6,-115.8),(20.5,-129.2),(32.6,-129)],3.1),
   ([(39.7,-83.4),(42.6,-88.5),(43.95,-102.2),(49.85,-105.7)],2.74),
   ([(73.91,-81.16),(78.78,-81.58),(79.16,-77.34),(79.16,-70.42)],4.77),
   ([(73.09,-80.29),(80.25,-81.69),(100.12,-83.28),(114.71,-91.56)],2.79),
   ([(78.43,-55.73),(78.46,-58.57),(79.24,-74.58)],3.28),
   ([(92.81,-19.14),(94.53,-15.03),(97.35,-11.57),(104.89,-9.33)],3.39),
   ([(104.16,-12),(104.16,14.18),(104.3,28.62),(104.96,35.31)],4.251),
   ([(88.38,31.67),(113.81,32.72),(129.64,33.64)],4.31),
   ([(138.14,-20.42),(140.83,-14.3),(146.43,-9.67)],4.74),
   ([(102.87,-141.21),(120.3,-135.18),(141.91,-118.68),(162.1,-101.77)],3.91),
   ([(14.88,-223.35),(5.4,-205.66),(5.38,-157.4),(18.61,-131.28)],3.89),
   ([(-139.52,-40),(-135.84,-42.24),(-115.32,-42.66),(-81.93,-29.29)],3.41),
   ([(-153.27,-41.93),(-154.42,-63.47),(-139.59,-120.96),(-129.72,-157.18),(-117.76,-213.62)],2.92),
   ([(-142.22,-123.32),(-126.76,-124.7),(-110.62,-108.43)],2.9),
   ([(-132.66,-53.42),(-120.21,-91.6),(-109.29,-108.8)],3.1),
   ([(-112.38,-27.1),(-109.8,-12.03),(-105,2.86),(-98.43,5.48),(-54.59,5.79),(-39.9,8)],3.74),
   ([(-109.38,66.75),(-110.17,31.66),(-110.92,5.03)],3.54),
   ([(-106,66.74),(-81.31,65.41),(-57.11,63.36),(-49.75,49.2),(-50.91,35.89),(-46.08,28.05)],3.11),
   ([(-76.18,64),(-72.65,74),(-72.65,108.41),(-73.48,113.13)],3.91),
   ([(-163.18,107.73),(-159.49,111.1),(-111.72,110.84),(-63,109.2)],3.77),
   ([(-57,153.67),(-60.08,144.57),(-61.6,107.3)],3.17),
   ([(-177.09,-55.47),(-173.2,-46.7),(-162.64,-48.11),(-149.4,-41.73)],4.01),
   ([(-188.32,-57),(-187.16,-77.76),(-183.7,-119.26),(-175.73,-118.72)],3),
   ([(39,71.8),(30.14,65.83),(-4.04,62.9),(-44.37,65.03)],3.81)]
 for points,w in extra:path(points,w,'DAD4C6',2)
 # Modest stoops, blended paving and returns to the original path network.
 for g in wings.values():
  if g.f>1 or g.style in ('lodge','museum','atrium','dining','gym'):continue
  if g.passwidth>0:
   width=g.W-.11
   yard(block(g.P(0,g.D+.931),2*width,2.31,g.a),'D9D6C8',.114,True)
 # Join every approach to the nearest accessible pavement before tessellation.
 base=union_all([g for g,_,_,_ in PATHS]).intersection(free)
 parts=sorted(pieces(base),key=lambda m:-m.area)
 good=union_all([p for p in parts if p.area>19])
 for ent in entries:
  p=ent['point'];q=ent['to']
  a=angle(p,q);w=3.09 if ent['priority'] else 2.61
  lip=loc(p,a,-.79)
  yard(geoline([lip,p,q],w,0,True),'D7D1C4',.119)
  foot=Point(lip)
  if good.distance(foot)>1.18:
   options=[]
   for part in parts[:80]:
    if part.area<14:continue
    line=shortest_line(foot,part)
    if line.length>23:continue
    loss=line.intersection(island).length
    options.append((line.length+loss*9,line))
   if options:
    score,segment=min(options,key=lambda z:z[0])
    if score<24:path(list(segment.coords),2.56,'D8D1BF')
 allpaths=union_all([g for g,_,_,_ in PATHS]).intersection(free)
 # Heal small gaps where cropped, angled paths approach one another. Never
 # bridge an obstacle merely because two disconnected pieces are close.
 for turn in range(3):
  more=[]
  parts=sorted([p for p in pieces(allpaths) if p.area>7.11],key=lambda p:-p.area)
  for i,p in enumerate(parts[1:]):
   nearest=sorted((x for x in parts[:i+1] if p.distance(x)<8.12),key=p.distance)
   for other in nearest[:4]:
    line=shortest_line(p,other)
    if not line.intersects(island):
     more.append(line.buffer(1.266,quad_segs=4));break
  if not more:break
  allpaths=union_all([allpaths,*more]).intersection(free)
 # A common elevation avoids flicker and tiny steps where paths change colour.
 joined=allpaths.buffer(.487,quad_segs=4).buffer(-.487,quad_segs=4).intersection(free)
 joined=union_all([p for p in pieces(joined) if p.area>2.87]).simplify(.021)
 apron=joined.buffer(.176,quad_segs=3).intersection(free).difference(joined)
 SKIP.extend([joined,apron])
 with group('01 场地','校园道路 · 广场与湖畔步道','铺装'):
  plane(apron,.109,'F0E9DA','石材')
  # Material seams are cut out of the same surface. No stacked coplanar quads.
  fill=joined
  colors=defaultdict(list)
  for poly,_,c,_ in PATHS:colors[c].append(poly)
  for color,shapes in sorted(colors.items(),key=lambda t:-len(t[1])):
   if color=='DBD5C6':continue
   patch=union_all(shapes).intersection(fill)
   if patch.is_empty:continue
   plane(patch,.112,color,'地砖');fill=fill.difference(patch)
  plane(fill,.112,'DBD5C6','地砖')
 # Provide a lightweight, north-up map from the same cut-out paths, not an
 # independent illustration. Holes in courtyards, ponds and lawns are retained.
 def layer(*kinds):
  return map_rings(union_all([p for _,kind,p in FOOTPRINTS if kind in kinds]))
 details=dict(outline=map_rings(GROUND['outline']),paths=map_rings(joined),roads=map_rings(GROUND['highway']),
              water=layer('水域'),field=layer('运动场','球场','看台'),more=layer('纪念像','构筑物','花坛'),
              links=[dict(f=r['level'],p=r['path'],n=r['title']) for r in trips if r['kind'] in ('连廊','庭院桥') or r['title']=='清泉旁露天梯'])
 (OUT/'walkmap.json').write_text(json.dumps(details,ensure_ascii=False,separators=(',',':')),'utf8')
 print('Paved network',round(joined.area),'m²',len([p for p in pieces(joined) if p.area>22]),'components >22m²')
