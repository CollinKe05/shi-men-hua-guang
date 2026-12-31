"""Blender 4.5 authoring only. Run npm run rooms before building the .blend."""
from pathlib import Path
import sys, os, argparse, math, json
from math import sin, cos
ROOT=Path(__file__).resolve().parents[2]
OUT=ROOT/'model'; TMP=ROOT/'.work'
standalone='bpy' not in sys.modules
if standalone and (TMP/'bpyenv').is_dir():sys.path.insert(0,str(TMP/'bpyenv'))
import bpy
import numpy as np
from mathutils import Vector

ap=argparse.ArgumentParser()
ap.add_argument('--save',action='store_true')
ap.add_argument('--test',action='store_true')
ap.add_argument('--render',action='store_true')
ap.add_argument('--samples',type=int,default=32)
ap.add_argument('--scale',type=float,default=1)
ap.add_argument('--leave',action='store_true')
args=ap.parse_args(sys.argv[sys.argv.index('--')+1:] if '--' in sys.argv else sys.argv[1:])
data=json.loads((TMP/'indoor/layout.json').read_text('utf-8'))
bpy.ops.wm.read_factory_settings(use_empty=True)
bp=bpy.data
world=bp.worlds.new('室内漫射天光')
world.use_nodes=True
bg=world.node_tree.nodes.get('Background')
bg.inputs['Color'].default_value=(.84,.93,1.0,1)
bg.inputs['Strength'].default_value=.83
def image(path,linear=False):
 im=bp.images.load(str(path),check_existing=True)
 if linear:im.colorspace_settings.name='Non-Color'
 if not im.packed_file:im.pack()
 return im

names={'paint':'漆面','cloth':'织物','lamp':'灯具','window':'采光窗','iron':'金属','water':'池水','tile':'防滑地砖',
       'stucco':'墙面','wood':'木制家具','stone':'石材','boards':'木地板','blackboard':'黑板','signs':'门牌与文字'}
finishList=list(names)
surfaces={'tile':('square_floor',6.73,.31),'stucco':('plastered_wall_04',3.1,.31),
          'stone':('concrete_wall_007',2.87,.31),'boards':('wood_table_001',3.28,.21),'wood':('wood_table_001',1.39,.21)}
def material(tag):
 mat=bp.materials.new(names[tag]);mat.use_nodes=True
 nt=mat.node_tree
 shader=nt.nodes.get('Principled BSDF')
 def node(what,x,y):
  n=nt.nodes.new('ShaderNode'+what);n.location=x,y;return n
 attr=node('VertexColor',-920,360);attr.layer_name='Color'
 color=attr.outputs['Color']
 shader.inputs['Roughness'].default_value={'water':.125,'iron':.357,'window':.184,'wood':.51}.get(tag,.772)
 shader.inputs['Metallic'].default_value={'water':.18,'iron':.44,'window':.039}.get(tag,0)
 if tag=='signs':
  signs=node('TexImage',-579,19)
  signs.image=image(TMP/'indoor/labels.png');color=signs.outputs['Color']
 if tag in surfaces:
  prefix,repeat,scale=surfaces[tag]
  diffuse=node('TexImage',-948,110);diffuse.image=image(TMP/'maps'/(prefix+'-diff.jpg'))
  normal=node('TexImage',-955,-226);normal.image=image(TMP/'maps'/(prefix+'-normal.jpg'),True)
  mix=node('MixRGB',-489,235)
  mix.blend_type='MULTIPLY';mix.inputs[0].default_value=.73
  nt.links.new(color,mix.inputs[1]);nt.links.new(diffuse.outputs[0],mix.inputs[2])
  color=mix.outputs[0]
  bump=node('NormalMap',-501,-201);bump.inputs['Strength'].default_value=scale
  nt.links.new(normal.outputs['Color'],bump.inputs['Color']);nt.links.new(bump.outputs[0],shader.inputs['Normal'])
 if tag in ('lamp','window','signs'):
  nt.links.new(color,shader.inputs['Emission Color'])
  shader.inputs['Emission Strength'].default_value={'lamp':5.35,'window':1.87,'signs':.144}[tag]
 nt.links.new(color,shader.inputs['Base Color'])
 return mat
mats=[material(tag) for tag in finishList]

def mesh_data(name,v,idx,cl,uv,types):
 mesh=bp.meshes.new(name)
 for mat in mats:mesh.materials.append(mat)
 n=len(v)
 flat=idx.astype('i4',copy=False).ravel()
 mesh.vertices.add(n);mesh.vertices.foreach_set('co',v.astype('f').ravel())
 mesh.loops.add(flat.size);mesh.loops.foreach_set('vertex_index',flat)
 mesh.polygons.add(len(types))
 mesh.polygons.foreach_set('loop_start',np.arange(0,flat.size,3,dtype='i4'))
 mesh.polygons.foreach_set('material_index',types.astype('i4').ravel())
 col=mesh.color_attributes.new(name='Color',type='FLOAT_COLOR',domain='POINT')
 rgba=np.column_stack([cl,np.ones(n,'f')])
 col.data.foreach_set('color',rgba.astype('f').ravel());mesh.color_attributes.active_color=col
 points=mesh.uv_layers.new(name='UVMap')
 points.data.foreach_set('uv',uv.astype('f')[flat].ravel())
 mesh.update(calc_edges=True)
 return mesh

def template(d,name):
 if not d:return
 chunks=[];base=0
 for key,items in d.items():
  shape,finish=key.split('/')
  src=data['shapes'][shape]
  coords=np.array(src['vertices'],'f').reshape(-1,3)
  vv=np.array(items,'f')
  verts=coords[None,:,:]*vv[:,None,3:6]
  ca=np.cos(vv[:,6,None]);sa=np.sin(vv[:,6,None])
  x,y,z=verts[:,:,0].copy(),verts[:,:,1].copy(),verts[:,:,2].copy()
  verts[:,:,0]=x*ca-z*sa+vv[:,0,None]
  verts[:,:,1]=-x*sa-z*ca-vv[:,2,None]
  verts[:,:,2]=y+vv[:,1,None]
  tris=np.array(src['indices'],'i4').reshape(-1,3)
  ix=tris[None,:,:]+base+len(coords)*np.arange(len(items),dtype='i4')[:,None,None]
  base+=len(items)*len(coords)
  tint=np.repeat(vv[:,7:10],len(coords),axis=0)
  uv=np.tile(np.array(src['uv'],'f').reshape(-1,2),(len(items),1))
  if finish in surfaces and shape=='box':
   # Three BoxGeometry has 4 vertices per face, ordered +/-X, +/-Y and +/-Z.
   axes=[2,2,0,0,0,0];vaxes=[1,1,2,2,1,1]
   size=vv[:,3:6]
   factor=np.stack([size[:,axes],size[:,vaxes]],-1).repeat(4,axis=1)
   uv=uv*factor.reshape(-1,2)/surfaces[finish][1]
  tags=np.full(len(items)*len(tris),finishList.index(finish),'i4')
  chunks.append((verts.reshape(-1,3),ix.reshape(-1,3),tint,uv,tags))
 return mesh_data(name,*(np.concatenate(part) for part in zip(*chunks)))

def lettering(scene,col,layout):
 v=[];faces=[];uv=[];cols,rows=data['atlas']
 for room in layout['rooms']:
  for x,h,z,w,d,a,idx in room['signs']:
   base=len(v)
   for s,t in [(-1,-1),(1,-1),(1,1),(-1,1)]:
    v.append([x+s*w*.5*cos(a),-z-s*w*.5*sin(a),layout['z']+h+t*d*.5])
    uv.append([(idx%cols+.5+s*.481)/cols,1-(idx//cols+.5-t*.478)/rows])
   faces.extend([[base,base+1,base+2],[base,base+2,base+3]])
 if not v:return
 mesh=mesh_data('室内标识',np.array(v),np.array(faces),np.ones((len(v),3)),np.array(uv),
                np.full(len(faces),finishList.index('signs')))
 col.objects.link(bp.objects.new(scene.name+' · 铭牌',mesh))

def create_camera(col,name,at,aim,width=0):
 spec=bp.cameras.new(name)
 obj=bp.objects.new(name,spec);col.objects.link(obj)
 obj.location=at
 obj.rotation_euler=(Vector(aim)-Vector(at)).to_track_quat('-Z','Y').to_euler()
 spec.clip_start=.032;spec.clip_end=640;spec.display_size=.24
 if width:
  spec.type='ORTHO';spec.ortho_scale=width
 else:spec.lens=23
 return obj

# Test renders use only the requested floors. The editable release covers every floor.
shots=[
 ('23_天佑楼二层剖面','天佑楼',2,0),
 ('24_普通教室','天佑楼',2,1),
 ('25_科学楼实验室','科学楼',2,2),
 ('26_学生宿舍','学生宿舍 A',2,1),
 ('27_校史馆沙盘厅','四友图书馆',1,1),
 ('28_学生餐厅','芝庭堂',2,1),
 ('29_启沅楼阅览室','启沅楼',1,1),
 ('30_游泳馆','冯志强体艺楼',1,1),
 ('31_体育馆与舞台','冯志强体艺楼',2,1),
 ('32_科学楼计算机室','科学楼',2,1)
]
main=('天佑楼',2)
projects={};cache={};floors_by_mesh={}
cap=template({'box/paint':[[0,0,0,1,.15,1,0,.895,.892,.828]]},'分层预览 · 盖板')
def build(d,sc):
 name=d['name']+' · '+str(d['level']).zfill(2)+'F'
 sc.name=name;sc.world=world;sc.unit_settings.system='METRIC'
 sc.render.engine='CYCLES';sc.cycles.samples=args.samples
 sc.cycles.use_denoising=True;sc.cycles.use_preview_denoising=True;sc.cycles.preview_samples=16
 sc.cycles.max_bounces=6;sc.cycles.diffuse_bounces=3;sc.cycles.glossy_bounces=2
 sc.cycles.sample_clamp_indirect=5;sc.cycles.adaptive_threshold=.032
 sc.render.resolution_x=1920;sc.render.resolution_y=1280;sc.render.resolution_percentage=100
 sc.view_settings.view_transform='AgX';sc.view_settings.look='AgX - Medium High Contrast'
 sc.render.image_settings.file_format='PNG';sc.render.image_settings.color_mode='RGB'
 sc['用途']='室内示意 · 非测绘图。房间用途、编号、隔墙和家具布置含推定。'
 sc['楼层标高']=d['z'];sc['房间数量']=len(d['rooms'])
 def collection(label):
  c=bp.collections.new(name+' · '+label);sc.collection.children.link(c)
  return c
 geom=collection('01 房间与陈设')
 structure=collection('00 楼板、墙体与通道')
 for suffix in [' 楼层',' 连廊']:floors_by_mesh[name+suffix]=structure
 ceiling=collection('02 天花与灯具')
 cameras=collection('03 镜头')
 lights=collection('04 照明')
 z=d['z']
 views=[]
 ext=[]
 for r in d['rooms']:
  key=r['template']
  if key not in cache:
   t=data['templates'][key]
   cache[key]=[template(t[k],f'{key:03} {t["type"]} · '+('室内' if k=='body' else '天花')) for k in ['body','cover']]
  objname=d['name']+' '+r['number']+' '+r['title']
  x,y=r['at'];a=r['angle']
  for mesh,col in zip(cache[key],[geom,ceiling]):
   if mesh is None:continue
   obj=bp.objects.new(objname+(' · 顶' if col==ceiling else ''),mesh)
   obj.location=(x,-y,z);obj.rotation_euler.z=-a
   col.objects.link(obj)
   obj['室内参考']=r['source'];obj['编号为示意']=r['number']
  w,depth,h=r['size']
  # A top slab is present in the complete campus. In an isolated floor
  # supply a removable ceiling just for the standalone camera views.
  top=bp.objects.new(objname+' · 独立顶板',cap)
  top.location=(x,-y,z+h+.088);top.rotation_euler.z=-a
  top.scale=(w,depth,1);top['分层顶板']=True
  ceiling.objects.link(top)
  for side in [-1,1]:
   for far in [-1,1]:
    dz=depth*.5*far+(2.3 if far>0 else 0)
    ext.append(Vector((x+cos(a)*w*.5*side-sin(a)*dz,-y-sin(a)*w*.5*side-cos(a)*dz,z+h*.47)))
  ex,ey,tx,ty=r['eye']
  target=z+1.64-min(2.2,math.hypot(tx-ex,ty-ey)*(.083 if r['type'] in ['gym','pool'] else .137))
  views.append(create_camera(cameras,objname+' · 门口',(ex,-ey,z+1.64),(tx,-ty,max(z+.57,target))))
  lamp=bp.lights.new(objname+' · 漫射','AREA')
  lamp.shape='RECTANGLE';lamp.size=w*.673;lamp.size_y=depth*.68
  lamp.energy=w*depth*4.35;lamp.color=(1,.957,.872)
  spot=bp.objects.new(objname+' · 漫射',lamp);lights.objects.link(spot)
  spot.location=(x,-y,z+h-.613);spot.rotation_euler.z=-a
 lettering(sc,geom,d)
 v=np.array([tuple(p) for p in ext])
 center=Vector(((v.max(0)+v.min(0))*.5).tolist())
 angle=d['rooms'][0]['angle']
 direction=Vector((-sin(angle),-cos(angle),1.912)).normalized()
 side=Vector((cos(angle),-sin(angle),0))
 cross=direction.cross(side)
 width=max(np.ptp(v@np.array(side)),1.5*np.ptp(v@np.array(cross))+8)
 plan=create_camera(cameras,name+' · 剖面',center+direction*171,center,width*1.112+3.5)
 sc.camera=plan
 sc.view_layers[0].layer_collection.children[ceiling.name].exclude=True
 projects[d['name'],d['level']]=(sc,plan,views,ceiling.name)
floors=sorted(data['floors'],key=lambda d:0 if (d['name'],d['level'])==main else 1)
for d in floors:
 if args.test and not args.save and (d['name'],d['level']) not in {(s,f) for _,s,f,_ in shots}:continue
 build(d,bpy.context.scene if not projects else bp.scenes.new(d['name']+' '+str(d['level'])))
 if len(projects)%20==0:print('Created levels',len(projects),'Templates',len(cache),flush=True)
sys.path.append(str(OUT/'source'))
from blender_io import import_scene
import_scene(lambda layer,name:floors_by_mesh.get(name))
for name,col in floors_by_mesh.items():
 if name.endswith(' 楼层') and name not in col.objects:raise ValueError('楼层结构缺失 '+name)
active=projects[main][0]
if bpy.context.window:bpy.context.window.scene=active
for area in [a for s in bp.screens for a in s.areas if a.type=='VIEW_3D']:
 sp=area.spaces.active;sp.clip_start=.035;sp.clip_end=980
 sp.overlay.show_overlays=False;sp.shading.type='SOLID';sp.shading.color_type='VERTEX'
 sp.shading.show_cavity=True;sp.shading.cavity_type='WORLD';sp.shading.show_shadows=True
 sp.region_3d.view_perspective='CAMERA';sp.region_3d.view_camera_zoom=1
 sp.region_3d.view_distance=70;sp.region_3d.view_location=(70,100,4)
bp.texts.new('楼层浏览说明.txt').write('石门中学黄岐本部 · 室内分层示意\n在顶部场景选择器按楼名、楼层切换。每层以剖面相机打开。\n查看室内时勾选集合“02 天花与灯具”，再将场景相机改为对应房间的门口镜头。\n房间与屋顶各自独立。相似房间使用共享网格，单独修改前请先使该物体的数据独立。\n房号、隔墙、楼层配置均为浏览示意。场景和物体的自定义属性中记录标高及影像出处。\n单位为米。原点及朝向与校园外景一致。贴图已内嵌，来自 Poly Haven，CC0。')
print('Ready:',len(projects),'floors',sum(len(p[2]) for p in projects.values()),'rooms',len(cache),'templates',len(bp.objects),'objects',flush=True)
if args.save:
 assert len(projects)==len(data['floors'])
 bpy.context.preferences.filepaths.save_version=0
 dest=TMP/'tests' if args.test else OUT
 dest.mkdir(exist_ok=True,parents=True)
 bpy.ops.wm.save_as_mainfile(filepath=str(dest/'石门中学_室内分层.blend'),compress=True)
 print('Saved interior Blender project',flush=True)
if args.render:
 gpu=False
 try:
  settings=bpy.context.preferences.addons['cycles'].preferences
  settings.compute_device_type='OPTIX';settings.refresh_devices()
  for dev in settings.devices:dev.use=dev.type=='OPTIX'
  gpu=any(d.use for d in settings.devices)
 except Exception as e:print('Using CPU',str(e))
 folder=TMP/'tests' if args.test else OUT/'预览图'
 folder.mkdir(exist_ok=True,parents=True)
 for file,building,f,no in shots:
  sc,plan,views,ceiling=projects[building,f]
  sc.cycles.device='GPU' if gpu else 'CPU'
  sc.view_layers[0].layer_collection.children[ceiling].exclude=not bool(no)
  sc.camera=plan if no==0 else views[no-1]
  sc.render.resolution_percentage=max(1,round(args.scale*100))
  sc.render.filepath=str(folder/(file+'.png'))
  bpy.ops.render.render(scene=sc.name,write_still=True)
  print('Rendered',file,flush=True)
if not args.leave and standalone:
 bpy.ops.wm.read_factory_settings(use_empty=True)
