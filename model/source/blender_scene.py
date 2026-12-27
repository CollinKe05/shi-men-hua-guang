"""Create the editable Blender scene from this project's binary glTF and render cameras.
Usage in Python with bpy 4.5: python blender_scene.py --save --render hero top
or blender -b -t 8 -P blender_scene.py -- --save --render hero top
"""
from pathlib import Path
import os,sys,json,math,struct,argparse
from math import *
ROOT=Path(__file__).resolve().parents[2]
OUT=ROOT/'model';TMP=ROOT/'.work'
if 'bpy' not in sys.modules and (TMP/'bpyenv').is_dir():sys.path.insert(0,str(TMP/'bpyenv'))
import bpy
import numpy as np
from mathutils import Vector
bp=bpy.data
def get_args():
 ap=argparse.ArgumentParser()
 ap.add_argument('--save',action='store_true');ap.add_argument('--render',nargs='*',default=[])
 ap.add_argument('--scale',type=float,default=1)
 ap.add_argument('--samples',type=int,default=32)
 ap.add_argument('--cpu',action='store_true');ap.add_argument('--test',action='store_true')
 ap.add_argument('--leave',action='store_true')
 return ap.parse_args(sys.argv[sys.argv.index('--')+1:] if '--' in sys.argv else sys.argv[1:])
args=get_args()
bpy.ops.wm.read_factory_settings(use_empty=True)
sc=bpy.context.scene
sc.name='石门中学 · 黄岐本部'
sc.unit_settings.system='METRIC';sc.unit_settings.length_unit='METERS'
sc.render.engine='CYCLES'
sc.cycles.samples=args.samples;sc.cycles.use_denoising=True;sc.cycles.max_bounces=5
sc.cycles.diffuse_bounces=2;sc.cycles.glossy_bounces=2;sc.cycles.sample_clamp_indirect=4
sc.cycles.use_adaptive_sampling=True;sc.cycles.adaptive_threshold=.028
sc.cycles.preview_samples=24;sc.cycles.use_preview_denoising=True
sc.render.resolution_percentage=100
sc.render.image_settings.file_format='PNG';sc.render.image_settings.color_mode='RGB'
sc.render.image_settings.color_depth='8';sc.render.image_settings.compression=38
sc.render.use_persistent_data=False
sc.view_settings.view_transform='AgX'
sc.view_settings.look='AgX - Medium High Contrast'
sc.view_settings.exposure=-.10
sc['经纬度原点']='113.17904° E，23.12396° N，WGS84 近似定位'
sc['版本']='黄岐本部 · 2024 校友日导览图为基准 · 目视重建'
sc['归属']='地图数据 © OpenStreetMap contributors, ODbL 1.0. 其他出处见项目说明。'
def newcollection(name):
 col=bp.collections.new(name);sc.collection.children.link(col);return col
def nodemat(m):
 mat=bp.materials.new(m['name']);mat.use_nodes=True
 props=m['pbrMetallicRoughness'];shader=mat.node_tree.nodes.get('Principled BSDF')
 mat.diffuse_color=(.67,.735,.73,1)
 shader.inputs['Roughness'].default_value=props['roughnessFactor']
 shader.inputs['Metallic'].default_value=props['metallicFactor']
 v=mat.node_tree.nodes.new('ShaderNodeVertexColor');v.layer_name='Color';v.location=(-330,260)
 mat.node_tree.links.new(v.outputs['Color'],shader.inputs['Base Color'])
 if m['name']=='水面':
  noise=mat.node_tree.nodes.new('ShaderNodeTexNoise');noise.location=(-775,-90)
  noise.inputs['Scale'].default_value=316;noise.inputs['Detail'].default_value=2.3
  bump=mat.node_tree.nodes.new('ShaderNodeBump');bump.location=(-341,-80)
  bump.inputs['Strength'].default_value=.26;bump.inputs['Distance'].default_value=.047
  mat.node_tree.links.new(noise.outputs['Fac'],bump.inputs['Height']);mat.node_tree.links.new(bump.outputs['Normal'],shader.inputs['Normal'])
  shader.inputs['Coat Weight'].default_value=.48
  shader.inputs['Coat Roughness'].default_value=.16
 if m['name']=='植被':
  shader.inputs['Emission Strength'].default_value=.061
  mat.node_tree.links.new(v.outputs['Color'],shader.inputs['Emission Color'])
 return mat
def import_scene():
 # 导入本项目的交错方式固定的独立缓冲区，保留共享树种和楼栋几何
 raw=(OUT/'石门中学_黄岐本部.glb').read_bytes()
 ln=struct.unpack_from('<I',raw,12)[0];g=json.loads(raw[20:20+ln]);binpos=28+ln
 def ar(index):
  a=g['accessors'][index];v=g['bufferViews'][a['bufferView']]
  size={'VEC3':3,'VEC4':4,'SCALAR':1}[a['type']]
  return np.frombuffer(raw,dtype={5121:'u1',5123:'<u2',5125:'<u4',5126:'<f4'}[a['componentType']],offset=binpos+v['byteOffset'],count=size*a['count']).reshape(-1,size)
 materials=[nodemat(m) for m in g['materials']]
 parents=g['scenes'][0]['nodes']
 coll={i:newcollection(g['nodes'][i]['name']) for i in parents}
 cached={}
 for parent in parents:
  for idx in g['nodes'][parent]['children']:
   node=g['nodes'][idx];key=node['mesh']
   if key not in cached:
    src=g['meshes'][key];vert=[];faces=[];cols=[];matid=[];offset=0
    mesh=bp.meshes.new(src['name'])
    for j,p in enumerate(src['primitives']):
     a=p['attributes'];v=ar(a['POSITION'])[:,[0,2,1]].copy();v[:,1]*=-1
     ix=ar(p['indices']).astype(np.int32).reshape(-1,3)+offset
     colors=ar(a['COLOR_0']).astype(np.float32)/255.
     vert.append(v);cols.append(colors);faces.append(ix);offset+=len(v)
     matid.append(np.full(len(ix),j,'i4'));mesh.materials.append(materials[p['material']])
    v=np.concatenate(vert);f=np.concatenate(faces);cl=np.concatenate(cols)
    ctr=(v.min(0)+v.max(0))/2 if 'translation' not in node else np.zeros(3)
    ctr[2]=0
    mesh.vertices.add(len(v));mesh.vertices.foreach_set('co',(v-ctr).astype('f').ravel())
    mesh.loops.add(f.size);mesh.loops.foreach_set('vertex_index',f.ravel())
    mesh.polygons.add(len(f));mesh.polygons.foreach_set('loop_start',np.arange(0,f.size,3,dtype='i4'))
    mesh.polygons.foreach_set('material_index',np.concatenate(matid))
    attr=mesh.color_attributes.new(name='Color',type='FLOAT_COLOR',domain='POINT')
    attr.data.foreach_set('color',cl.ravel())
    mesh.color_attributes.active_color=attr
    mesh.update(calc_edges=True)
    cached[key]=(mesh,ctr)
   mesh,ctr=cached[key];obj=bp.objects.new(node['name'],mesh)
   coll[parent].objects.link(obj)
   x,y,z=node.get('translation',[0]*3)
   obj.location=Vector((x,-z,y))+Vector(ctr)
   if 'scale' in node:
    x,y,z=node['scale'];obj.scale=(x,z,y)
   if 'rotation' in node:
    x,y,z,w=node['rotation'];obj.rotation_mode='QUATERNION';obj.rotation_quaternion=(w,x,-z,y)
   if 'translation' not in node:
    obj['模型分区']=coll[parent].name
 print('Campus loaded:',len(cached),'shared meshes,',len(sc.objects),'objects',flush=True)
import_scene()
studio=newcollection('10 摄影棚 · 灯光与背景')
cameras=newcollection('11 镜头 · 全景与地标')
def make_world():
 world=bp.worlds.new('晴天 · 漫射天光');sc.world=world;world.use_nodes=True
 nodes=world.node_tree.nodes
 bg=nodes.get('Background')
 bg.inputs['Color'].default_value=(.789,.881,1.0,1);bg.inputs['Strength'].default_value=.53
 tex=nodes.new('ShaderNodeTexCoord');tex.location=(-1000,50)
 sep=nodes.new('ShaderNodeSeparateXYZ');sep.location=(-773,66)
 mr=nodes.new('ShaderNodeMapRange');mr.location=(-592,87)
 mr.inputs['From Min'].default_value=-.35;mr.inputs['From Max'].default_value=.026
 ramp=nodes.new('ShaderNodeValToRGB');ramp.location=(-355,106)
 ramp.color_ramp.elements[0].color=(.368,.729,1.337,1)
 ramp.color_ramp.elements[1].color=(1.05,1.13,1.215,1)
 for o,i in [(tex.outputs['Generated'],sep.inputs[0]),(sep.outputs['Z'],mr.inputs[0]),(mr.outputs[0],ramp.inputs[0]),(ramp.outputs[0],bg.inputs[0])]:world.node_tree.links.new(o,i)
 mesh=bp.meshes.new('背景地台')
 mesh.from_pydata([(-4000,-4000,-6.36),(4000,-4000,-6.36),(4000,4000,-6.36),(-4000,4000,-6.36)],[],[(0,1,2,3)])
 obj=bp.objects.new('背景地台 · 可隐藏',mesh);studio.objects.link(obj)
 mat=bp.materials.new('背景 · 暖灰');mat.use_nodes=True
 mat.node_tree.nodes['Principled BSDF'].inputs['Base Color'].default_value=(.672,.721,.716,1)
 mat.node_tree.nodes['Principled BSDF'].inputs['Roughness'].default_value=1
 mesh.materials.append(mat)
 lamp=bp.lights.new('日光',type='SUN');lamp.energy=3.68;lamp.angle=.077;lamp.color=(1,.908,.76)
 obj=bp.objects.new('日光 · 可调方向',lamp);studio.objects.link(obj);obj.location=(144,280,377)
 return obj
sun=make_world()
def sunpos(deg,alt):
 t=radians(deg);a=radians(alt)
 sun.rotation_euler=Vector((-cos(a)*sin(t),-cos(a)*cos(t),-sin(a))).to_track_quat('-Z','Y').to_euler()
sunpos(121,52)

# Lens direction in clockwise degrees from north. Each camera includes a recommended sun angle.
views={
'hero':('01 全校鸟瞰',(6,-8,3),146,42,1120,753,3360,2296,105,43),
'top':('02 总平面 · 正北朝上',(17,-7,0),180,90,1100,684,2400,3120,140,64),
'axis':('03 入校中轴',(108,-185,6),44,32,168,0,2500,1600,82,50),
'gate':('04 北环路校门',(136.12,-214.38,5.22),44,1.5,32.44,0,2200,1440,62,29),
'library':('05 四友图书馆',(80.44,-156.43,5.91),54,3.85,23.96,0,2200,1440,44,45),
'lake':('06 钟麟湖与状元桥',(89.1,-38.3,9.01),137,32,145,0,2520,1575,98,46),
'bridge':('07 状元桥近景',(89.26,-36.01,6.93),96,3,51.6,0,2300,1440,106,51),
'south':('08 南区飞鸿楼',(-108,191,6),194,37,238,0,2520,1560,134,44),
'field':('09 主场',(-54,-150,5),98,25,186,0,2520,1620,85,42),
'court':('10 玉泉',(78.2,-91.6,3.41),278,9.5,17.2,0,2100,1420,166,74),
'west':('11 西区与宿舍',(-148,-76,7),286,42,275,0,2400,1560,284,46),
'inner':('12 清泉',(-80.61,36.08,2.8),154,27,13,0,2100,1420,165,66),
'fromgate':('13 北环路上空',(9,-28,2),38,38,1180,791,3000,1930,74,41),
'tower':('14 科学楼与教学区',(131,-129,13),108,29,193,0,2460,1620,120,41),
'dining':('15 芝庭堂',(91,37,13),340,15,87,0,2200,1440,34,41),
'art':('16 七彩广场雕塑',(94.42,-170.14,4.47),45,4.5,15.35,0,2200,1440,75,41)
}
def makecamera(key,v):
 name,p,az,el,d,ortho,w,h,sl,sa=v
 data=bp.cameras.new(name);cam=bp.objects.new(name,data);cameras.objects.link(cam)
 a,b=radians(az),radians(el)
 x,y,z=p;target=Vector((x,-y,z))
 cam.location=target+Vector((sin(a)*cos(b)*d,cos(a)*cos(b)*d,sin(b)*d))
 cam.rotation_euler=(target-cam.location).to_track_quat('-Z','Y').to_euler() if el<89.99 else (0,0,0)
 data.clip_start=.10;data.clip_end=6500
 data.lens=32 if key not in ['gate','library','bridge','court'] else 29
 data.passepartout_alpha=.85
 if ortho:data.type='ORTHO';data.ortho_scale=ortho
 cam['建议分辨率']=f'{w} x {h}';cam['太阳方位角']=sl;cam['太阳高度角']=sa
 return cam
cams={key:makecamera(key,v) for key,v in views.items()}
def select(key,factor=1):
 sc.camera=cams[key];v=views[key]
 sc.render.resolution_x=round(v[6]*factor);sc.render.resolution_y=round(v[7]*factor);sunpos(v[8],v[9])
select('hero')
for area in [a for s in bp.screens for a in s.areas if a.type=='VIEW_3D']:
 sp=area.spaces.active
 sp.clip_end=5500;sp.clip_start=.1
 sp.overlay.show_overlays=False
 sp.shading.type='SOLID';sp.shading.color_type='VERTEX'
 sp.shading.light='STUDIO';sp.shading.show_cavity=True;sp.shading.cavity_type='WORLD';sp.shading.show_shadows=True
 sp.region_3d.view_perspective='CAMERA';sp.region_3d.view_camera_zoom=1.3
 sp.region_3d.view_location=(0,6,8);sp.region_3d.view_distance=709
bp.texts.new('使用说明.txt').write('石门中学 · 黄岐本部\n米制，X 向东，Y 向北，Z 向上。各区位于独立集合中。切换相机可查看全校及地标。\n外观颜色保存在网格 Color 顶点颜色属性中。植被为共享网格，可单独移动或隐藏集合。\n依据 2024 校友日导览图和公开资料目视重建，细部与高程未经测量。资料及限制见随附说明。\n底图数据 © OpenStreetMap contributors，ODbL 1.0。')
if args.save:
 bpy.context.preferences.filepaths.save_version=0
 bpy.ops.wm.save_as_mainfile(filepath=str(OUT/'石门中学_黄岐本部.blend'),compress=True)
 print('Saved Blender project',flush=True)
if args.render:
 if not args.cpu:
  try:
   cp=bpy.context.preferences.addons['cycles'].preferences;cp.compute_device_type='OPTIX';cp.refresh_devices()
   for dev in cp.devices:dev.use=dev.type=='OPTIX'
   if any(d.use for d in cp.devices):sc.cycles.device='GPU'
  except Exception as e:print('Using CPU',str(e),flush=True)
 folder=TMP/'tests' if args.test else OUT/'预览图'
 folder.mkdir(exist_ok=True,parents=True)
 sc.render.use_persistent_data=True
 for key in args.render:
  select(key,args.scale)
  fname=key if args.test else views[key][0].replace(' ','_')
  sc.render.filepath=str(folder/(fname+'.png'))
  bpy.ops.render.render(write_still=True)
  print('Rendered',key,flush=True)
if not args.leave and 'bpyenv' in sys.path[0]:
 sys.stdout.flush();sys.stderr.flush();os._exit(0)
