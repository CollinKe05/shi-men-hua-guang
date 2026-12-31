"""Physical layout in metres shared by the GLB, collision tests and browser.

Local +Y is the open gallery. Stair bays and through-passages are taken out of
the room count, rather than being superimposed on a row of furnished rooms.
"""
from architecture import *
import subprocess

S=3.52
def clamp(x,lo,hi):return min(max(x,lo),hi)
def join_intervals(items,a,b):
 last=a
 for u,v in sorted(items):
  if u>last+.001:yield last,min(b,u)
  last=max(last,v)
  if last>=b:return
 if last<b-.001:yield last,b

class Wing:
 def __init__(self,building,i,w,base,mesh):
  self.name,self.i,self.w,self.mesh=building,i,w,mesh
  self.key=(building,i)
  self.c=w['x'],w['z'];self.a=w['angle'];self.W=w['width']/2;self.D=w['depth']/2
  self.H=w['height'];self.base=base;self.style=w['style']
  self.f=w['first'];self.last=w['last']
  self.pilot=w['openBase']
  self.storeys=range(self.f,self.last+1)
  self.paint=PALETTE.get(self.style,PALETTE['admin'])
  self.passwidth={'lodge':0,'service':0,'gym':2.58,'museum':2.16,'dining':3.37,
                  'atrium':2.64}.get(self.style,2.42)
  self.front=self.D-self.passwidth
  self.mid=self.D-self.passwidth/2
  self.stairs=[];self.halls=[];self.reserve=[]
  self.gaps=defaultdict(list);self.cuts=[];self.trips=[];self.labels=[]
  self.terrain=[];self.promenade=[]
 def P(self,x,z):return loc(self.c,self.a,x,z)
 def XY(self,p):return rot(delta(self.c,p),-self.a)
 def E(self,f):return round(self.base+self.H*(f-1),5)
 def gap(self,edge,f,mid,width):
  self.gaps[edge,f].append((mid-width/2,mid+width/2))
 def remain(self,edge,f,a,b):
  return join_intervals(self.gaps[edge,f],a,b)
 def stair(self,x):
  x=clamp(x,-self.W+S/2,self.W-S/2)
  self.stairs.append(x);self.reserve.append((x-S/2,x+S/2))
 def hall(self,x,d=3.12,open_at=(1,)):
  x=clamp(x,-self.W+d/2,self.W-d/2)
  self.halls.append((x,d));self.reserve.append((x-d/2,x+d/2))
  for f in open_at:
   if f in self.storeys:self.gap('back',f,x,d-.27)
  return x
 def bay(self,x=0,d=3.12,sign=-1):
  x=self.hall(x,d)
  self.stair(x+sign*(d+S)/2)
 def cut(self,x,z,w,d,y,h):
  if min(w,d,h)>.001:self.cuts.append((self.P(x,z),self.a,w,d,y,y+h))
 def track(self,label,f,pts,foot=None,expected=None,kind='通道'):
  # Store construction lines for testing the final compressed mesh.
  rec={'name':self.name,'wing':self.i,'level':f,'kind':kind,'title':label,
       'start':self.E(f) if foot is None else foot,'end':self.E(f) if expected is None else expected,
       'path':[[round(x,5),round(z,5)] for x,z in pts]}
  self.trips.append(rec)
 def setup(self):
  name,i=self.key;D,W=self.D,self.W;style=self.style
  if self.last==1:pass
  elif name=='天佑楼':
   if not i:
    self.bay(-.495,4.02);self.hall(W-1.65,3.3,())
   else:self.stair(-W+S/2)
  elif name=='文叙楼':
   if not i:
    self.hall(-W+2.28,4.56,(1,2,3,4,5,6))
    self.stair(-W+4.56+S/2)
   else:
    self.hall(W-2.17,4.34,())
    self.stair(W-4.34-S/2)
  elif name=='有为楼':
   if not i:self.bay(0,3.04)
   else:self.hall(-W+1.94,3.88,())
  elif name=='科学楼':
   if i<2:
    self.bay(2.8 if i==1 else 0,4.11)
    self.stair(W-S/2)
   else:self.bay(0,3.14)
  elif name=='启沅楼':
   if i==1:self.bay(-7.38,4.4,1)
   elif i==0:self.bay(0,3.42)
   elif i==3:
    self.bay(0,3.64)
    for f in range(2,self.last+1):self.gap('back',f,0,3.37)
   else:self.stair(-W+S/2)
  elif name=='办公楼':
   if i in (0,1):
    self.bay(0,3.42)
    self.stair(W-S/2)
   elif i in (5,6):self.hall(0,3.94)
   elif i==2:self.hall(0,3.42,self.storeys)
   elif i in (3,4):
    self.stair(-3.47)
    self.hall(0,3.42,())
  elif style in ('gym','museum','dining'):
   self.stair(-W+S/2)
   if style=='dining':self.stair(W-S/2)
  elif name=='高一宿舍区':
   if i==0:
    self.bay(0);self.stair(W-S/2)
   elif i==2:self.hall(-W+2.3,4.6,(1,3))
  elif name=='学生宿舍 A':
   if not i:self.bay(5.02)
   elif i==1:self.hall(-W+1.5,3.0,())
  elif name=='飞鸿楼':
   if not i:self.bay(0,4.24);self.stair(-W+S/2)
   elif i==1:self.stair(W-S/2)
   else:self.stair(-W+S/2)
  elif name=='精英楼':
   if not i:self.hall(0,3.33,self.storeys);self.stair(-W+S/2)
   else:self.stair(-W+S/2)
  elif style=='dorm':
   self.bay(0,3.23)
   if W>26:self.stair(W-S/2)
  elif style=='faculty':self.bay(0,2.84)
  else:self.bay(0,3.14)
  total=0
  for a,b in sorted(self.reserve):
   if a<total-.002-W:raise ValueError((self.key,'重复分区',self.reserve))
   total=b+W
  ranges=[]
  for a,b in join_intervals(self.reserve,-W,W):
   width=b-a
   size={'dorm':4.95,'student':4.95,'science':11.6,'faculty':7.13,'ming':7.13,
         'admin':8.2,'atrium':27,'annex':8.2,'lodge':20,'service':20,
         'museum':25,'gym':80,'dining':90}.get(style,9.15)
   n=max(1,round(width/size))
   if style=='feihong' and i==2:n=2
   if style in ('dorm','student'):
    while n>1 and width/n<4.48:n-=1
   if width<4.36:raise ValueError((name,i,'过窄房间',a,b))
   ranges.append([round(a,5),round(b,5),n])
  self.w.update(ranges=ranges,stairs=self.stairs,halls=self.halls,corridor=self.passwidth)

def construct(result):
 from walklinks import connect
 from shells import shell,prepare_cuts,carve,exterior_steps
 from paths import resurface
 data=result['buildings']
 wings={}
 for name,b in data.items():
  # Height of top walking surface, measured from the site datum.
  base={'四友图书馆':.81,'芝庭堂':.318}.get(name,.298)
  b['base']=base
  mesh=next((k for k,v in result['selection'].items() if v==name),name)
  if name=='石门校门':mesh='校门 · 门楼与两翼'
  if name=='南门':mesh='校界围栏与南门'
  for i,w in enumerate(b['wings']):
   if name=='办公楼' and i==4:w['angle']=round(w['angle']-pi,7)
   part=Wing(name,i,w,base,mesh)
   part.setup()
   wings[name,i]=part
 # Cut custom facade elements only, not the new, fully open structural model.
 trips=[];entries=[];labels=[]
 connect(wings,trips)
 for title in ('中北路天桥','洪湖路天桥'):result['selection'][title]=title
 for g in wings.values():exterior_steps(g,entries)
 prepare_cuts(wings)
 (TEMP/'structural.json').write_text(json.dumps(result,ensure_ascii=False),'utf8')
 subprocess.run(['node','tools/envelope.mjs'],cwd=ROOT,check=True)
 floors=json.loads((TEMP/'partitions.json').read_text('utf8'))
 for g in wings.values():
  for f in g.storeys:
   mesh=g.name+f' · {f:02d}F 楼层'
   result['selection'][mesh]=g.name
   with group('10 楼层与通道',mesh):
    shell(g,floors[g.name],f)
  trips.extend(g.trips);labels.extend(g.labels)
 # Deep openings are registered by room_shell. Only now trim the original
 # exterior meshes, leaving the physical partitions and reveals intact.
 carve(wings)
 for layer,mesh in GROUPS:
  if layer.startswith('05') and mesh.endswith('F 连廊'):
   result['selection'][mesh]=mesh.split(' · ')[0]
 resurface(wings,entries,trips)
 # Selection names with spaces are normalised by the GLTFLoader at runtime.
 result['markers']=labels
 result['entries']=entries
 (OUT/'routes.json').write_text(json.dumps(trips,ensure_ascii=False,separators=(',',':')),'utf8')
 print('Stair cores',sum(len(g.stairs) for g in wings.values()),'entries',len(entries),'routes',len(trips))
