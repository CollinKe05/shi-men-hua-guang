"""Export small parametric plans for the static viewer. All partitions are inferred."""
from siteplan import *
from itertools import combinations

def project():
 names=[f['name'] for f in FEATURES]
 by_mesh={}
 for layer,name in GROUPS:
  if layer=='预制':continue
  poi=next((key for key in sorted(names,key=len,reverse=True) if name.startswith(key)),None)
  if poi:by_mesh[name]=poi
 by_mesh.update({'校门 · 门楼与两翼':'石门校门','西区 · 高一宿舍区':'高一宿舍区',
                 '入校校训牌':'七彩广场','国际课程中心旁球场':'西区篮球场',
                 '校界围栏与南门':'南门','知行广场 · 最美石门':'知行广场',
                 '东区网球场与排球场':'东区篮球场','芝庭堂东侧篮球场':'东区篮球场',
                 '南区六片篮球场':'南区篮球场','钟麟湖 · 滨水护栏':'钟麟湖'})
 for h in HINGES:by_mesh[h['name']]='石门校门'
 def special(name,c,a,w,d,n,h,style):
  WINGS.append(dict(name=name,center=c,angle=a,width=w,depth=d,levels=n,height=h,style=style,side=1,stilt=False))
 special('四友图书馆',ax(0,1.46),A+pi,19.83,16.28,2,4.43,'museum')
 special('冯志强体艺楼',ax(-70.5,-16.2),A+.04,59.4,30.33,2,7.24,'gym')
 special('芝庭堂',(89.84,59.74),.016+pi,64.58,30.58,5,4.28,'dining')
 for s in [-1,1]:special('石门校门',ax(13.24*s,-85.82),A,9.86,5.07,1,3.79,'lodge')
 special('南门',(-123.16,76.215),0,5.78,4.06,1,3.32,'lodge')
 special('南门',(-150.17,102.04),pi,5.78,4.06,1,3.32,'lodge')
 # Office transition and centre are enclosed, the other courtyards are open.
 special('办公楼',ax(-51,-61.4),A+.033,27.86,19.86,4,3.83,'atrium')
 for j in [-1,1]:special('办公楼',loc(ax(-51,-61.4),A+.033,0,15.38*j),A+.033,26.51,10.66,5,3.83,'annex')
 data={};outlines=defaultdict(list);ids=defaultdict(list)
 def nm(w):return by_mesh.get(w['name'],w['name'])
 for v in sorted(WINGS,key=lambda w:-w['width']):
  name=nm(v)
  if name not in names:raise KeyError(name)
  style=v['style']
  first=5 if style=='annex' else 1
  last=v['levels']
  if name not in data:data[name]=dict(floors=last,wings=[])
  plan=data[name]
  plan['floors']=max(plan['floors'],last)
  c,a,w,d=v['center'],v['angle'],v['width'],v['depth']
  a=(a+(pi if v['side']<0 else 0)+pi)%(2*pi)-pi
  # Clear the intersection of staggered wings across their full depth.
  # Only cut terminal segments, leaving courtyards open.
  left,right=-w*.5+.031,w*.5-.031
  d-=.06
  for z0,z1,poly in outlines[name]:
   if first>z1 or last<z0:continue
   hit=block(c,w,d,a).intersection(poly.buffer(.04,join_style=2))
   if hit.area<=.000001:continue
   x0,_,x1,_=affinity.rotate(affinity.translate(hit,-c[0],-c[1]),-a,origin=(0,0),use_radians=True).bounds
   if x0+x1<0:left=max(left,x1)
   else:right=min(right,x0)
  c=loc(c,a,(left+right)*.5,0)
  w=right-left
  if w<3.8:raise ValueError((name,w))
  shape=block(c,w,d,a)
  outlines[name].append((first,last,shape))
  layout=dict(x=round(c[0],4),z=round(c[1],4),angle=round(a,7),width=round(w,3),depth=round(d,3),
              first=first,last=last,height=v['height'],style=style,openBase=v['stilt'])
  plan['wings'].append(layout)
 # Mesh/landing audit used both in CI and before committing a fresh model.
 overlaps=[]
 for name,shapes in outlines.items():
  for (f,g,a),(j,k,b) in combinations(shapes,2):
   if max(f,j)<=min(g,k) and a.intersection(b).area>1e-4:overlaps.append([name,round(a.intersection(b).area,4)])
 byname=defaultdict(list)
 for nm_,kind,g in FOOTPRINTS:byname[nm_].append(g)
 for (n,gg),(nn,hh) in combinations(byname.items(),2):
  ov=union_all(gg).intersection(union_all(hh)).area
  if ov>.01:overlaps.append([n,nn,round(ov,3)])
 if overlaps:raise ValueError('冲突 '+repr(overlaps))
 meshkeys={k:v for k,v in by_mesh.items() if v in names}
 from circulation import construct
 result=dict(buildings=data,hinges=HINGES,selection=meshkeys)
 construct(result)
 (OUT/'interiors.json').write_text(json.dumps(result,ensure_ascii=False,indent=1),'utf8')
 print('Buildings:',len(data),'floor previews:',sum(v['floors'] for v in data.values()),'wings:',len(WINGS),'overlaps:',len(overlaps))
