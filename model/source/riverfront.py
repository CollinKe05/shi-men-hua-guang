"""北环路外的堤岸，近景民居和红白锦鲤镶嵌铺地。"""
from siteplan import *

def inlay(c,a,z):
 # Inset each tessera from its neighbours to expose the darker bedding.
 seed=random.Random(592)
 def L(u,v):return loc(c,a,u,v)
 def tile(pts,color,level=0):
  mid=(sum(p[0] for p in pts)/len(pts),sum(p[1] for p in pts)/len(pts))
  face([flat(mix(mid,p,.939),z+.008+level) for p in pts],tint(color,seed.uniform(.914,1.066)),'石材')
 def band(r,w,n,shade):
  for j in range(n):
   u=pi2*j/n;v=pi2*(j+1)/n
   tile([loc(c,t,r+dr) for t,dr in [(u,0),(v,0),(v,w),(u,w)]],shade[j%len(shade)])
 disk(c,5.797,z,'636559',88,mat='石材')
 disk(c,5.16,z+.003,'ADA78F',87,mat='石材')
 band(5.181,.169,144,['786D5D','86745F'])
 band(5.357,.26,128,['E4DAC8','F8E5C6','AA6252','A65343'])
 band(5.627,.142,153,['564E46'])
 for side in (-1,1):
  def point(t,k=0):
   x=-3.701+7.37*t
   y=-.86-1.58*sin(t*3.121)-.281*sin(t*7.6)
   slope=(-4.932*cos(t*3.121)-2.136*cos(7.6*t))/7.37
   return L(side*(x-k*slope/hypot(1,slope)),side*(y+k/hypot(1,slope)))
  def w(t):
   return .075+1.13*max(0,sin(pi*t/.827))**.57*(1.234-t)
  for s in (-1,1):
   for start,span,base,reach in [(.202,.222,.297,.982),(.536,.146,.155,.601),(.753,.209,0,.793)]:
    for j in range(8):
     u=j/8;v=(j+1)/8
     def F(t,k):
      wing=sin(t*pi)**.53 if start<.7 else t**.71
      if start>.7:return point(start+.168*t+.022*k,s*(base+reach*(.156+.944*k)*wing))
      return point(start+span*t+k*.038*wing,s*(base+reach*(.35+.862*k)*wing))
     for n in range(3):tile([F(u,n/3),F(u,(n+1)/3),F(v,(n+1)/3),F(v,n/3)],['ECCAA1','F5DFBA','E99E7A'][n],.002)
  for j in range(36):
   u=j*.812/36;v=(j+1)*.812/36
   for i in range(-6,6):
    def B(t,k):return point(t,w(t)*k/6)
    t=(u+v)/2
    f=(i+.5)/6
    if i in [-6,5]:tone='796454'
    elif t<.187 and abs(f-.174)<.74 or .216<t<.413 and f<.483 or .467<t<.625 and f>-.33 or .649<t<.747 and f<.427:tone='C33823' if (i+j)%3 else 'D94E35'
    else:tone='FFF1D7' if (i+j)%5 else 'E9DCC9'
    tile([B(u,i),B(v,i),B(v,i+1),B(u,i+1)],tone,.007)
  for s in (-1,1):
   p=point(.083,.507*s)
   disk(p,.097,z+.024,'351F1C',9)
   disk(loc(p,a,-.029,-.017),.027,z+.03,'F6EAD7',7)
  for j in range(3):
   p=point(.017,side*(1.02+.362*j))
   line(arc(p,.09+.038*j,13),.044,z+.02,'FAEBD0',True)
 for j in range(6):
  p=loc(c,a+j*pi/3,.435)
  disk(p,.202,z+.011,'CC7452' if j%2 else 'F7EBD7',9,.106,a+j*pi/3)
 disk(c,.131,z+.012,'F1C770',10)

def bank_walk():
 # One uninterrupted walk from the gate across the road to the quay.
 with group('01 场地','北环路 · 江堤步道'):
  quay=block(ax(0,-148.533),225,14.812,A)
  solid(quay,.049,.184,'C7BFAB','地砖')
  for s in (-1,1):
   slab(ax(0,-148.533+s*6.594),224.82,.218,.237,'967461',A)
   slab(ax(0,-148.533+s*6.865),224.82,.135,.238,'F6E8D4',A)
  shore=[(-112.448,-84.645),(-81.355,112.448)]
  for a,b in shore:
   box(ax((a+b)/2,-155.747),b-a,.479,.09,.366,'9D9480',A,'石材')
   box(ax((a+b)/2,-155.747),b-a,.516,.456,.115,'D8CDB5',A,'石材')
   fence([ax(a,-155.747),ax(b,-155.747)],.561,.618,'687B76',2.033,.039,2)
  for j in range(-27,28):
   if abs(j*4.066+83)<1.968:continue
   p=ax(j*4.066,-155.747)
   box(p,.349,.38,.514,.757,'B9B1A4',A,'石材')
   box(p,.443,.47,1.263,.111,'E7DCC6',A)
  for j in range(2):
   box(ax(0,-156.1-j*.219),225,.262,-.092,.384-j*.213,'847761',A,'石材')
  path([ax(-109,-144.39),ax(109,-144.39)],6.3,'CEBD9C')
  path([ax(-109,-151.531),ax(109,-151.531)],7.5,'CABDA6')
  path([ax(0,-114),ax(0,-151)],10.787,'C9BEAB')
  for x in [-81,-54,-27,-12,12,27,54,81]:
   path([ax(x,-122),ax(x,-144.797)],3.681)
   for s in (-1,1):
    p=ax(x+2.6*s,-143.56)
    cyl(p,.143,.222,.467,'9C998C',9,mat='石材')
  for i in range(-11,12):
   if i:inst('木长凳','08 小品','江堤长凳',ax(i*9.114,-142.014),.239,A)
  SKIP.append(quay)
 with group('01 场地','江堤锦鲤 · 花石铺地'):
  c=ax(0,-148.307)
  inlay(c,A,.242)
  feature('江堤锦鲤',c,.651,'景观','正门对面，穿过北环路到江堤。用红、白和灰色石片拼出两尾锦鲤，具体花纹按描述复原。',21,224,65,1)
 with group('01 场地','江面 · 北环路外','水面'):
  plane(river,.033,'617F80')
  occupy(river,'水域')
 feature('北环路江堤',ax(0,-152.831),2.27,'景观','从临江步道朝校门回望，近岸为拼花石堤，水面延伸至沙盘边缘。',71,53,19,2)
