"""栋级构件库。正面默认朝局部 -Y，bar 的廊道方向由 corr 指定。"""
from siteplan import *
CREAM='F9F0DA';BONE='F2EDE1';GLASS='516E77';SHADOW='625F55';RED='B55B4D';INK='343C40'
PALETTE={
 # 外墙，楼板，强调色，窗，廊内墙，开间
 'red': ('B9564B','F4EADA','A7443D','515E65','DFD5BE',4.15),
 'science':('EDCBAC','F6E6CE','CF846A','507373','D9C19F',4.35),
 'admin':('DB957A','F7E4C4','CD785C','537771','E4BE9E',4.5),
 'dorm': ('EFECE2','FCF7ED','76A7BC','546F7B','DDD9CC',3.66),
 'student': ('E5EDF0','F9F4E8','8ABECB','557A83','D9D6C4',3.6),
 'qiyuan':('F0E2C9','FAF1DF','65A6C6','517A7D','EBDBBE',4.25),
 'feihong':('E5CFA4','F2DFBF','558FB1','488885','DFD2B4',3.68),
 'faculty':('D6D4C6','F4EBDD','859997','597780','D9DDCA',3.62),
 'ming':('EDE9DD','FCF4E5','6F9AA7','486B76','DBD7CF',3.55),
 'dining':('EAE9E2','F8F4EB','AAB0AD','637780','CCC6BB',4.7)}
def window(p,a,w,z,h,c=GLASS,frame='DCD7C7',parts=3,sill=True,transom=True):
 # 平面窗套和金属分格，窗台单独凸出
 def L(x=0,y=0):return loc(p,a,x,-y)
 panel(L(0,.017),a,w+.15,z-.08,h+.17,frame)
 panel(L(0,.032),a,w,z,h,tvar(c,.14),'玻璃')
 panel(L(0,.046),a,w,z+h-.13,.13,tint(c,.68),'玻璃')
 if transom:
  panel(L(0,.057),a,w,z+h*.75,.056,frame)
 for j in range(1,parts):
  panel(L((j/parts-.5)*w,.061),a,.063,z,h,frame)
 if sill:box(L(0,.081),w+.21,.22,z-.145,.111,frame,a,bottom=False)
def ac(p,a,z):
 box(p,.87,.41,z,.59,'E6E0CE',a)
 panel(loc(p,a,-.081,-.216),a,.49,z+.08,.45,'A3A59B')
 for j in (1,2):panel(loc(p,a,-.081,-.225),a,.49,z+.08+.15*j,.024,'D8DACC')
def door(p,a,w,z=.15,h=2.78,glass='3D565F',frame='E6D6BD'):
 panel(loc(p,a,0,-.02),a,w+.23,z,h+.16,frame)
 panel(loc(p,a,0,-.04),a,w,z,h,glass,'玻璃')
 for u in [-.25,0,.25]:panel(loc(p,a,u*w,-.069),a,.069,z,h,frame)
 panel(loc(p,a,0,-.072),a,w,z+h*.79,.08,frame)
 for s in [-1,1]:box(loc(p,a,s*.12,-.137),.049,.092,z+.86,.62,'ADB8AC',a,'金属')
def cap(c,a,w,d,z,style='dorm',solar=0,eave=.38,par=.68,tanks=0,plant=True):
 wall,trim,acc,*_=PALETTE[style]
 roofcol=pick(['B3B0A4','A4A49D','B6B4A9','B1AC9F'])
 box(c,w+2*eave,d+2*eave,z-.06,.36,trim,a)
 slab(c,w-.22,d-.22,z+.313,roofcol,a)
 rail(corners(c,w-.15,d-.15,a),.21,z+.296,par,trim,True)
 rail(corners(c,w-.13,d-.13,a),.27,z+.29+par,.088,'FCF2DD',True)
 if w>7 and d>5:
  line(corners(c,w-1.45,d-1.46,a),.1,z+.334,'D4D2CA',True)
  for i in range(1,ceil(w/8)):
   slab(loc(c,a,-w/2+i*8),.073,d-1.5,z+.346,'94938C',a)
 if solar:panels(c,a,w-2.8,d-2.7,z+.42,solar)
 if tanks:
  for j in range(tanks):
   p=loc(c,a,(j-(tanks-1)/2)*min(3.55,(w-3)/tanks),d*.24)
   box(p,2.65,2.6,z+.3,.53,'8F968F',a)
   cyl(p,1.056,z+.82,1.57,'BDC4C3',12,mat='金属')
   for zz in [.87,1.62,2.39]:cyl(p,1.083,z+zz,.077,'E1E0D8',12,mat='金属')
   cyl(p,1.07,z+2.455,.148,'DCE2D9',12,.4,'金属')
   cyl(p,.37,z+2.6,.125,'97A2A1',10)
 if not solar and plant and w>=13 and d>6:
  for xx in (-1,1) if w>30 else [1]:
   p=loc(c,a,xx*(w*.5-3.34),-d*.18)
   box(p,4,3.37,z+.31,1.90,tint(wall,.97),a)
   box(p,4.28,3.67,z+2.18,.215,trim,a)
   slab(p,3.92,3.25,z+2.41,'B5B6AB',a)
   for s in [-1,1]:
    panel(loc(p,a,s*.8,-1.71),a,1.2,z+1,.75,'707871')
 return z+.30+par
def panels(c,a,w,d,z,rows=2):
 if w<2 or d<2:return
 for r in range(rows):
  step=d/rows;pt=loc(c,a,0,step*(r-(rows-1)/2))
  h=min(step*.82,3.72)
  n=max(1,round(w/7))
  for j in range(n):
   wj=w/n-.18
   p=loc(pt,a,(j-(n-1)/2)*w/n)
   ps=corners(p,wj,h,a)
   heights=[z+.54,z+.54,z+.17,z+.17]
   quad(*(flat(u,v) for u,v in zip(ps,heights)),tvar('345061',.13),'光伏')
   for k,m in [(0,1),(1,2),(2,3),(3,0)]:
    quad(flat(ps[k],z),flat(ps[m],z),flat(ps[m],heights[m]),flat(ps[k],heights[k]),'718083')
   div=max(1,round(wj/1.33))
   for i in range(div+1):
    p1,p2=[loc(p,a,(i/div-.5)*wj,t*h/2) for t in [-1,1]]
    u,v=direction(a)
    quad((p1[0]-.024*u,p1[1]-.024*v,z+.555),(p1[0]+.024*u,p1[1]+.024*v,z+.555),(p2[0]+.024*u,p2[1]+.024*v,z+.185),(p2[0]-.024*u,p2[1]-.024*v,z+.185),'A7B6BC')
   for k in [-.5,0,.5]:slab(loc(p,a,0,k*h),wj,.053,z+.38-k*.37,'BCC5C3',a)
def bar(c,a,w,d,levels,style='dorm',H=3.48,corr=1,pilotis=False,solar=0,tanks=0,ends=True,windows=True,plant=True,roof=True,z0=.14,base=True,wing=True,balcony=2.32,air=True):
 wall,trim,acc,glass,inner,bay=PALETTE[style]
 def L(x,y):return loc(c,a,x,y)
 if base:occupy(block(c,w,d,a),'建筑')
 n=max(1,round((w-.58)/bay));step=(w-.52)/n
 off=balcony if corr else 0
 start=int(pilotis);top=z0+levels*H;core=L(0,-corr*off/2)
 box(c,w+.25,d+.25,z0-.077,.214,'BCB8AC',a,bottom=False)
 box(core,w,d-off,z0+start*H,(levels-start)*H,wall,a)
 if start:
  for j in (0,1,2):
   for k in range(n+1):
    p=L(step*(k-n/2),(d-1.02)*(j-1)/2)
    box(p,.56,.56,z0,H,wall if j!=1 else trim,a)
    box(p,.64,.64,z0,.42,'A6A095',a)
  box(c,w+.26,d+.2,z0+H-.29,.36,trim,a)
  if w>11:
   box(L(0,-corr*.33),min(6,w*.35),d*.54,z0,H,inner,a)
   for s in [-1,1]:door(L(0,-corr*.33+s*d*.27),a+(pi if s>0 else 0),3.35,z0)
 for s in (-1,1):
  aa=a+(pi if s>0 else 0);walk=corr==s
  y=s*(d/2-(off if walk else 0))
  if walk:
   panel(L(0,y+s*.011),aa,w-.2,z0+start*H,top-z0-start*H,inner)
   for j in range(n+1):
    x=(j-n/2)*step
    box(L(x,(d/2-.26)*s),.389,.402,z0,H*levels,trim,a)
    if j%2==0 and style not in ['faculty','feihong']:box(L(x,(d/2-1.25)*s),.289,2.4,top-.32,.45,trim,a)
  if not walk and style in ['dorm','student','qiyuan','feihong','science','admin']:
   for j in range(1,n,3):
    box(L(step*(j-n/2),(d/2+.05)*s),.24,.26,z0+H*start,(levels-start)*H,trim if style not in ['feihong','qiyuan'] else acc,a)
  for i in range(start,levels):
   z=z0+i*H
   if walk:
    if i:
     box(L(0,s*(d/2-off*.5)),w+.23,off+.62,z-.23,.36,trim,a)
     belt=acc if style in ('dorm','student','qiyuan','feihong') else 'BAB4A6' if style=='red' else trim
     box(L(0,s*(d/2+.054)),w+.15,.212,z+.04,.53,trim,a)
     box(L(0,s*(d/2+.123)),w+.17,.13,z+.57,.281,belt,a)
     box(L(0,s*(d/2+.09)),w+.18,.105,z+1.055,.08,'867E6E',a)
     for j in range(n):
      panel(L(step*(j+.5-n/2),s*(d/2+.187)),aa,.048,z+.827,.235,'777669')
   elif i>start and style!='red':
    box(L(0,s*(d/2+.04)),w+.12,.315,z-.155,.235,trim if style!='feihong' else acc,a,bottom=False)
   if not windows:continue
   for j in range(n):
    x=(j+.5-n/2)*step
    if not i and (j==n//2 or (n>8 and j in [1,n-2])):
     door(L(x,y),aa,step*.83,z);continue
    if walk and j%3==0:
     window(L(x,y+s*.022),aa,step*.52,z+.14,H-.84,tint(glass,.81),trim,2,False,False)
     continue
    ww=step*(.73 if style in ['admin','science','red','dining'] else .645)
    if walk:ww=step*.645
    frame='978A7F' if style=='red' and not walk else trim
    window(L(x,y+s*.019),aa,ww,z+H*.265,H*(.485 if style!='dining' else .57),tint(glass,.77 if walk else 1),frame,2 if walk else 3,not walk,not walk)
    if not walk and air and (j+i)%3==0 and (style not in ['dining','admin']):ac(L(x-step*.365,y+s*.252),aa,z+.385)
 if ends:
  for s in [-1,1]:
   aa=a+s*pi/2
   if wing and style in ['student','dorm','qiyuan','feihong']:
    box(L(s*(w/2+.025),-corr*off/2),.125,2.42,z0+start*H,(levels-start)*H,acc,a)
   for i in range(start,levels):
    for j in (-1,1) if d-off>7 else [0]:
     window(L(s*w/2,-corr*off*.5+j*(d-off)*.277),aa,1.46,z0+(i+.27)*H,H*.472,glass,trim,2,True,False)
 if roof:cap(c,a,w,d,top,style,solar,tanks=tanks,plant=plant)
 return top
def segment(p,q,d,levels,style='dorm',**opt):
 return bar(mix(p,q),angle(p,q),dist(p,q),d,levels,style,**opt)
def tower(p,a,w,d,h,style,name='',side=-1,rows=6,lift=.14,grooves=True,entrance=False):
 wall,trim,acc,glass,inner,b=PALETTE[style]
 occupy(block(p,w,d,a),'建筑')
 box(p,w,d,lift,h,acc if style in ['red','science','admin'] else wall,a)
 for s in [-1,1]:
  aa=a+(pi if s>0 else 0)
  P=lambda x,y:loc(p,a,x,s*(d/2+y))
  if grooves:
   for x in [-.41*w,.41*w]:box(P(x,.084),.205,.18,lift,h,trim,a)
  if s==side and name:
   sign(name,P(0,.19),aa,lift+h-2-len(name)*.94,min(1.52,w*.58),CREAM if style in ['red','admin'] else '37454A',1.48,True)
  else:
   for i in range(rows):
    window(P(0,0),aa,w*.48,lift+h*(i+.24)/rows,1.77,glass,trim,2,False)
  if entrance:door(P(0,.02),aa,w*.67,lift)
 box(p,w+.36,d+.36,lift+h,.31,trim,a)
 slab(p,w-.29,d-.29,lift+h+.33,'BDBBB1',a)
def arch(p,a,w,d,z,rise,c,n=14):
 # arched opening under a lintel. spring line z
 def pt(i,y,h=False):
  x=w*(i/n-.5);k=rise+.15 if h else rise*sqrt(max(0,1-(x*2/w)**2))
  return flat(loc(p,a,x,y),z+k)
 for i in range(n):
  for s in [-1,1]:
   y=s*d/2;v=[pt(i,y),pt(i+1,y),pt(i+1,y,True),pt(i,y,True)]
   face(v if s<0 else v[::-1],c)
  quad(pt(i,-d/2),pt(i,d/2),pt(i+1,d/2),pt(i+1,-d/2),c)
