"""Create the editable Blender scene from this project's binary glTF and render cameras.
Usage in Python with bpy 4.5: python blender_scene.py --save --render hero top
or blender -b -t 8 -P blender_scene.py -- --save --render hero top
"""
from pathlib import Path
import os,sys,json,math,struct,argparse
from math import *
ROOT=Path(__file__).resolve().parents[2]
OUT=ROOT/'model';TMP=ROOT/'.work'
standalone='bpy' not in sys.modules
if standalone and (TMP/'bpyenv').is_dir():sys.path.insert(0,str(TMP/'bpyenv'))
import bpy
import numpy as np
from mathutils import Vector
bp=bpy.data
def get_args():
 ap=argparse.ArgumentParser()
 ap.add_argument('--save',action='store_true');ap.add_argument('--render',nargs='*',default=[])
 ap.add_argument('--scale',type=float,default=1)
 ap.add_argument('--threads',type=int,default=0)
 ap.add_argument('--samples',type=int,default=32)
 ap.add_argument('--cpu',action='store_true');ap.add_argument('--test',action='store_true')
 ap.add_argument('--leave',action='store_true')
 ap.add_argument('--furnish',action='store_true',help='Append the matching furniture collections from the indoor project')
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
sys.path.append(str(OUT/'source'))
from blender_io import import_scene
partitions={}
def collections(layer,_):
 if layer not in partitions:partitions[layer]=newcollection(layer)
 return partitions[layer]
import_scene(collections)
if args.furnish:
 indoor=OUT/'石门中学_室内分层.blend'
 rooms=newcollection('14 室内陈设与灯具')
 with bp.libraries.load(str(indoor),link=False) as (src,dst):
  dst.collections=[c for c in src.collections if ' · 01 房间与陈设' in c or ' · 02 天花与灯具' in c]
 for col in dst.collections:
  for obj in list(col.objects):
   if obj.get('分层顶板'):col.objects.unlink(obj)
  rooms.children.link(col)
 sc['室内陈设']='含逐层家具和灯具，分区 14 可独立隐藏。房间配置与标注依据公开影像及用途推定。'
 print('Loaded furniture',len(dst.collections),'collections',flush=True)
studio=newcollection('15 摄影棚 · 灯光与背景')
cameras=newcollection('16 镜头 · 全景与地标')
def make_world():
 world=bp.worlds.new('晴天 · 漫射天光');sc.world=world;world.use_nodes=True
 nodes=world.node_tree.nodes
 bg=nodes.get('Background')
 bg.inputs['Color'].default_value=(.789,.881,1.0,1);bg.inputs['Strength'].default_value=.53
 tex=nodes.new('ShaderNodeTexCoord');tex.location=(-1000,50)
 sep=nodes.new('ShaderNodeSeparateXYZ');sep.location=(-773,66)
 mr=nodes.new('ShaderNodeMapRange');mr.location=(-592,87)
 mr.inputs['From Min'].default_value=-.196;mr.inputs['From Max'].default_value=.018
 ramp=nodes.new('ShaderNodeValToRGB');ramp.location=(-355,106)
 ramp.color_ramp.elements[0].color=(.384,.947,1.964,1)
 ramp.color_ramp.elements[1].color=(1.17,1.39,1.69,1)
 sky=nodes.new('ShaderNodeTexEnvironment');sky.location=(-898,-300)
 sky.image=bp.images.load(str(ROOT/'src/generated-sky.jpg'));sky.image.pack()
 camera=nodes.new('ShaderNodeLightPath');camera.location=(-690,-584)
 gain=nodes.new('ShaderNodeVectorMath');gain.operation='SCALE';gain.location=(-530,-312)
 gain.inputs['Scale'].default_value=3.1
 mix=nodes.new('ShaderNodeMixRGB');mix.location=(-80,90)
 for o,i in [(tex.outputs['Generated'],sep.inputs[0]),(sep.outputs['Z'],mr.inputs[0]),(mr.outputs[0],ramp.inputs[0]),
             (ramp.outputs[0],mix.inputs[1]),(camera.outputs['Is Camera Ray'],mix.inputs[0]),
             (sky.outputs['Color'],gain.inputs[0]),(gain.outputs[0],mix.inputs[2]),(mix.outputs[0],bg.inputs[0])]:
  world.node_tree.links.new(o,i)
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
'art':('16 七彩广场雕塑',(94.42,-170.14,4.47),45,4.5,15.35,0,2200,1440,75,41),
'kong':('17 孔子像',(118.42,-124.77,2.12),328,5.5,6.56,0,1920,1440,283,39),
'li':('18 李景宗铜像',(89.058,-158.733,1.42),58,6,4.346,0,1800,1440,73,44),
'he':('19 何维孜铜像',(106.68,-120.43,1.42),5,5,4.346,0,1800,1440,54,49),
'rest':('20 科学楼前凉亭',(105.49,-149.21,2.82),252,12,12.24,0,2100,1440,207,48),
'iron':('21 花坛与铁门',(126.69,-204.61,3.34),223,12.41,22.01,0,2200,1440,228,43),
'fan':('22 状元桥扇阶',(112,-14,3.97),75,19,41.3,0,2200,1440,91,51),
'waterside':('34 魁星亭临湖入口',(176.43,-72.08,3.28),117,4.5,13.47,0,2100,1440,142,39),
'terrace':('35 滴水园石环',(145.6,-97.62,1.04),192,61,29.6,0,2200,1440,136,47),
'southgate':('37 洪湖路南门',(-114.74,77.43,3.37),173,4,23.7,0,2280,1440,147,47),
'across':('38 飞鸿楼北入口',(-113.11,101.56,2.61),2,6.1,22.38,0,2280,1440,57,47),
'quay':('39 江堤锦鲤',(179.32,-259.28,.55),223,68,22.41,0,2200,1440,94,39),
'swans':('40 钟麟湖水鸟',(68.59,-29.176,.627),177,12,13.667,0,2280,1440,153,38),
'english':('41 竹林英语角',(67.12,-139.145,1.665),207,21,15.15,0,2200,1440,212,46),
'canopy':('42 通往四号楼的风雨廊',(-63.11,-45.15,1.77),10,3,12.28,0,2200,1440,23,35),
'hq':('43 黄岐街区与江岸',(89,-128,5),148,53,1680,1556,3240,2310,97,36),
'fish':('44 广场锦鲤池',(96.55,-173.77,.501),45,55,5.656,0,2200,1440,86,52),
'road':('45 正门与北环路',(158.42,-243,4.12),202,39,147,0,2450,1580,135,58),
'lane':('46 操场与宿舍',(-66,-150,8),98,14,196,0,2352,1470,126,36),
'emblem':('47 校徽塔',(126.5,-113,28.1),317,17,39,0,2240,1440,253,51),
'avenue':('49 洪湖路街景',(-182,90.53,4.37),91,2.5,26.57,0,2400,1470,134,41),
'river':('50 江堤与黄岐大桥',(198,-276,7.6),229,7.71,86,0,2490,1500,223,49),
'neighbors':('51 中北路街坊',(-163,-94,10),104,27,274,0,2520,1575,145,42),
'notice':('48 我在石门',(-18.26,-67.61,2.37),286,4,6.3,0,2030,1440,251,42)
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
bp.texts.new('使用说明.txt').write('石门中学 · 黄岐本部\n米制，X 向东，Y 向北，Z 向上。分区集合，切换相机可查看全校、雕像和地标。\n颜色保存在 Color 属性。贴图已打包，使用材质预览或渲染模式查看。树木、住宅、车辆和水鸟共用网格。分区 12 为水生动物，13 为黄岐周边，14 为室内陈设。周边楼高和外形按影像估计。\n2024 校友日导览图为基准。室内分层和房间导览请用配套网页或室内分层文件。底图 © OpenStreetMap contributors，ODbL 1.0。纹理来自 Poly Haven，CC0。')
if args.save:
 bpy.context.preferences.filepaths.save_version=0
 dest=TMP/'tests' if args.test else OUT
 dest.mkdir(exist_ok=True,parents=True)
 bpy.ops.wm.save_as_mainfile(filepath=str(dest/'石门中学_黄岐本部.blend'),compress=True)
 print('Saved Blender project',flush=True)
if args.render:
 if args.threads>0:
  sc.render.threads_mode='FIXED';sc.render.threads=args.threads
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
if not args.leave and standalone:
 sc.render.use_persistent_data=False
 bpy.ops.wm.read_factory_settings(use_empty=True)
