"""Entrance forecourts. Siting follows the aerial views from the school video.
The parking pattern, street fittings and flower distribution are illustrative."""
from siteplan import *
from planting import planter

def no_stopping(p,a):
 def V(s,t,h):return flat(loc(p,a,s,t),h)
 tube(V(0,0,.096),V(0,0,3.118),.042,'435A79',8)
 cyl(p,.089,.119,.216,'5B6266',8)
 tube(V(0,.04,2.513),V(0,-.061,2.513),.416,'A5ADB1',30)
 tube(V(0,-.062,2.513),V(0,-.072,2.513),.397,'AA4134',30)
 tube(V(0,-.073,2.513),V(0,-.081,2.513),.342,'245589',30)
 for s in (-1,1):tube(V(-.245,-.097,2.513+s*.245),V(.245,-.097,2.513-s*.245),.029,'B44C35',6)
 box(loc(p,a,0,-.087),.716,.094,1.704,.327,'F0F0E4',a)
 sign('全路段',loc(p,a,0,-.141),a,1.869,.165,'252826',1.233,False,True)

def post(p):
 cyl(p,.086,.107,.893,'B54D40',9)
 for h in (.26,.55,.841):cyl(p,.087,h,.116,'F2F0DC',9)
 cyl(p,.133,.126,.074,'464E52',9)
 cyl(p,.088,1,.045,'858B86',9)

def parking():
 # Parked cars use the same five instanced meshes as the surrounding streets.
 # Paving, stop blocks and linework remain if the neighbourhood is turned off.
 seed=random.Random(3587)
 n=0
 with group('08 小品','北环路 · 门前停车位与树池'):
  for s in (-1,1):
   cx=39.6*s
   reserve=block(ax(cx,-93.53),43.77,5.781,A)
   SKIP.append(reserve)
   yard(reserve,'A6A195')
   slab(ax(cx,-93.52),42.872,5.465,.122,'A8A59D',A,'地砖')
   for j in range(18):
    xx=s*(18.18+j*2.52)
    slab(ax(xx,-93.53),.09,5.22,.134,'F4F1DF',A)
    if j==17:continue
    x=xx+1.26*s
    for off in (-.716,.716):
     box(ax(x+off,-91.613),.552,.163,.121,.091,'484D4C',A)
     for v in (-.157,.157):box(ax(x+off+v,-91.613),.091,.168,.183,.034,'DBC269',A)
    if (j+s)%5==1 or (j+2*s)%11==0:continue
    p=ax(x+seed.uniform(-.126,.126),-93.52+seed.uniform(-.111,.108))
    a=A+seed.choice([-pi/2,-pi/2,pi/2])+seed.uniform(-.036,.036)
    scale=seed.uniform(.926,1.046)
    inst('车'+str(seed.choice([0,0,0,0,1,2,2,3,4,4])),'13 周边','街边车辆',p,.123,a,scale)
    n+=1
   for v in (-96.211,-90.843):slab(ax(cx,v),42.94,.079,.136,'EDE9D8',A)
   # Paired stone inlay from the crossing to the steps.
   for x,w in [(3.572,.189),(3.88,.058),(7.379,.161)]:
    slab(ax(x*s,-101.651),w,24.295,.134,'8A8375',A)
   if s==1:
    for j in range(6):slab(ax(0,-91.825-4.15*j),14.87,.031,.133,'AEA79B',A)
   # The long, continuous centre portion is clear across all three portals.
   for j in range(7):
    p=ax(s*(11.509+j*7.84),-109.96)
    box(p,6.89,1.464,.056,.285,'BAAC92',A,'石材')
    box(p,6.651,1.218,.341,.081,'654B3D',A)
    for k in range(10):
     q=loc(p,A,(k-4.5)*.638)
     inst('庭院灌丛','09 植被','庭院灌丛',q,.414,A+1.036*k,1.28)
     if j<3:
      for v in (-.364,.37):planter(loc(q,A,0,v),.502,'桃红' if j%2 else '明黄',k,1.41)
    if j<2:
     box(p,6.414,.774,.412,.27,'607C42',A)
    else:box(p,6.48,1.013,.403,.329,'587B43',A)
   for j in range(5):
    p=ax(s*(8.47+j*2.084),-96.884)
    cyl(p,.159,.09,.539,'B6B0A6',12,mat='石材')
    for z in (.449,.516):cyl(p,.162,z,.023,'696C6B',12)
   for j in range(5):
    p=ax(s*(21.136+j*8.03),-104.16)
    slab(p,2.128,2.071,.144,'978873',A)
    slab(p,1.836,1.797,.148,'746150',A)
    inst('香樟'+str((j+3*s)%5),'09 植被','门前行道树',p,.136,A+j*.873,(1.15,1.26,1.34))
   for j in range(3):
    p=ax(7.948*s,-102.336+j*4.4)
    # Gratings are flush so a wheel or the walking camera can pass.
    slab(p,.581,.907,.14,'817E6D',A)
    for k in range(11):slab(loc(p,A,0,(k-5)*.074),.491,.026,.146,'444843',A)
  no_stopping(ax(-16.531,-112.461),A)
 with group('08 小品','洪湖路 · 门前交通标识与车位'):
  no_stopping((-125.494,82.181),pi)
  no_stopping((-102.588,98.08),.015)
  for s in (-1,1):
   for j in range(3):post((HONGHU_X+s*(4.03+.506*j),98.106+j*.305))
  # A few shaded bays inside the opposite courtyard, clear of its drive.
  for k in [-1,1]:
   x=HONGHU_X+k*14.43;y=104.37
   reserve=block((x,y),7.93,5.083)
   SKIP.append(reserve);yard(reserve,'A8A39A')
   for i in range(-1,2):
    p=x+i*2.521,y
    slab((p[0]+1.246,p[1]),.075,4.77,.143,'F1ECD7')
    if i*k==-1:continue
    inst('车'+str((i-k+1)%5),'13 周边','街边车辆',p,.119,pi/2+.077*i,1.013)
    n+=1
  for s in (-1,1):
   for k in range(3):
    p=(HONGHU_X+s*(12.82+k*6.521),100.866)
    inst('香樟'+str((k+3)%5),'09 植被','洪湖路行道树',p,.162,k*1.85,(.771,.857,1.107))
 print('Gate parking:',n,'cars')

def gate_trees():
 # A low, spreading crown with groups of red-orange flowers above foliage.
 # Separate prototypes keep the grove light enough for a street-level walk.
 from landscape import foliage
 seed=random.Random(448)
 with group('预制','凤凰木','植被'):
  seg=seed.uniform
  cyl((0,0),.374,.026,1.482,'E1E1CE',9,.294)
  tube((0,0,1.481),(.27,-.212,5.43),.295,'6B533F',9,.222)
  for j in range(13):
   a=j*2.399
   centre=loc((.27,-.212),a,seg(2.54,4.526))
   mid=loc((.27,-.212),a,1.683)
   z=seg(6.27,9.42)
   tube((.19,-.16,seg(3.06,5.29)),flat(mid,z-.965),.156,'755949',7,.099)
   tube(flat(mid,z-.965),flat(centre,z),.098,'756348',6,.041)
   c=seed.choice(['4F7638','70873B','3F723A','528137'])
   foliage(flat(centre,z),2.781,2.34,1.345,c,8,4,.21)
   for i in range(6):
    tip=flat(loc(centre,a+i*2.399,seg(.75,1.996)),z+seg(.525,1.182))
    egg(tip,seg(.275,.707),seg(.331,.675),seg(.148,.344),seed.choice(['E76132','DC4622','983629','D05235','B92C20']),7,4,.247,mat='树冠')
  foliage((0,0,9.224),3.444,3.63,1.714,'698B45',8,4,.191)
 for s in [-1,1]:
  for j in range(3):
   p=ax(s*(11.216+9.846*j),-78.785+j*.587)
   inst('凤凰木','09 植被','校门侧凤凰木',p,.137,1.587*j*s,(.884,.917,1.236))
  for i in range(3):
   p=ax(s*(18.18+7.87*i),-68.218)
   inst('香樟'+str((i+s)%5),'09 植被','广场树阵',p,.135,i*.71,(1.274,1.263,1.4))
