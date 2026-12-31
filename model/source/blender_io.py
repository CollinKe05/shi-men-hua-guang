"""Share one GLB import path for both complete scenes and cutaways."""
from pathlib import Path
import struct,json
import bpy
import numpy as np
from mathutils import Vector
OUT=Path(__file__).resolve().parents[1]
bp=bpy.data
def nodemat(m,images):
 mat=bp.materials.new(m['name']);mat.use_nodes=True
 props=m['pbrMetallicRoughness'];shader=mat.node_tree.nodes.get('Principled BSDF')
 mat.diffuse_color=(.67,.735,.73,1)
 shader.inputs['Roughness'].default_value=props['roughnessFactor']
 shader.inputs['Metallic'].default_value=props['metallicFactor']
 v=mat.node_tree.nodes.new('ShaderNodeVertexColor');v.layer_name='Color';v.location=(-330,260)
 mat.node_tree.links.new(v.outputs['Color'],shader.inputs['Base Color'])
 if m['name'] in ('外窗','廊窗'):
  shader.inputs['Alpha'].default_value=props['baseColorFactor'][3]
 if m['name']=='透光窗':
  shader.inputs['Emission Color'].default_value=(.62,.77,.79,1)
  shader.inputs['Emission Strength'].default_value=.55
 if m['name'] in ['枝叶','树冠']:
  nt=mat.node_tree
  tex=nt.nodes.new('ShaderNodeTexImage')
  tex.image=images[props['baseColorTexture']['index']];tex.location=(-1030,-160)
  mul=nt.nodes.new('ShaderNodeMixRGB');mul.blend_type='MULTIPLY';mul.inputs[0].default_value=1
  mul.location=(-492,80);v.location=(-881,315)
  nt.links.new(v.outputs['Color'],mul.inputs[1]);nt.links.new(tex.outputs['Color'],mul.inputs[2])
  nt.links.new(mul.outputs[0],shader.inputs['Base Color'])
  shader.inputs['Emission Strength'].default_value=.127
  nt.links.new(mul.outputs[0],shader.inputs['Emission Color'])
  if m['name']=='枝叶':
   alpha=nt.nodes.new('ShaderNodeMath');alpha.operation='GREATER_THAN';alpha.inputs[1].default_value=m['alphaCutoff']
   alpha.location=(-407,-217);nt.links.new(tex.outputs['Alpha'],alpha.inputs[0])
   nt.links.new(alpha.outputs[0],shader.inputs['Alpha'])
 elif 'baseColorTexture' in props:
  nt=mat.node_tree
  def connect(typ,x,y):
   node=nt.nodes.new('ShaderNode'+typ);node.location=(x,y);return node
  def tex(idx,y):
   n=connect('TexImage',-1200,y);n.image=images[idx['index']];return n.outputs['Color']
  diffuse=tex(props['baseColorTexture'],500)
  normal=tex(m['normalTexture'],-190)
  arm=tex(props['metallicRoughnessTexture'],152)
  v.location=(-909,690)
  mix=connect('MixRGB',-649,485);mix.blend_type='MULTIPLY';mix.inputs[0].default_value=1
  nt.links.new(v.outputs['Color'],mix.inputs[1]);nt.links.new(diffuse,mix.inputs[2])
  sep=connect('SeparateColor',-893,159);nt.links.new(arm,sep.inputs[0])
  mult=connect('Math',-593,119);mult.operation='MULTIPLY';mult.inputs[1].default_value=props['roughnessFactor']
  nt.links.new(sep.outputs[1],mult.inputs[0]);nt.links.new(mult.outputs[0],shader.inputs['Roughness'])
  occ=connect('MixRGB',-319,482);occ.blend_type='MULTIPLY';occ.inputs[0].default_value=m['occlusionTexture']['strength']
  nt.links.new(mix.outputs[0],occ.inputs[1]);nt.links.new(sep.outputs[0],occ.inputs[2]);nt.links.new(occ.outputs[0],shader.inputs['Base Color'])
  n=connect('NormalMap',-366,-202);n.inputs['Strength'].default_value=m['normalTexture']['scale']
  nt.links.new(normal,n.inputs['Color']);nt.links.new(n.outputs['Normal'],shader.inputs['Normal'])
 if m['name']=='水面':
  tex=mat.node_tree.nodes.new('ShaderNodeTexImage');tex.location=(-850,-260)
  tex.image=images[m['normalTexture']['index']]
  bump=mat.node_tree.nodes.new('ShaderNodeNormalMap');bump.location=(-390,-230)
  bump.inputs['Strength'].default_value=.111
  mat.node_tree.links.new(tex.outputs['Color'],bump.inputs['Color'])
  for socket in ('Normal','Coat Normal'):mat.node_tree.links.new(bump.outputs['Normal'],shader.inputs[socket])
  # The GLB holds one open surface over a real pond bottom. Allow camera
  # rays to reach the koi, and let shadows pass through the thin sheet.
  shader.inputs['IOR'].default_value=1.333
  shader.inputs['Transmission Weight'].default_value=.418
  shader.inputs['Metallic'].default_value=.087
  shader.inputs['Roughness'].default_value=.079
  shader.inputs['Coat Weight'].default_value=.488
  shader.inputs['Coat Roughness'].default_value=.076
 if m['name']=='植被':
  shader.inputs['Emission Strength'].default_value=.061
  mat.node_tree.links.new(v.outputs['Color'],shader.inputs['Emission Color'])
 return mat
def pond_material(water):
 # Let the shallow basin show through from above while preserving the
 # grazing highlights when the camera looks across the plaza.
 mat=water.copy();mat.name='锦鲤池 · 浅水'
 nt=mat.node_tree;bsdf=nt.nodes.get('Principled BSDF')
 bsdf.inputs['Transmission Weight'].default_value=.119
 f=nt.nodes.new('ShaderNodeFresnel');f.location=(-744,-640)
 f.inputs['IOR'].default_value=1.333
 a=nt.nodes.new('ShaderNodeMath');a.operation='MULTIPLY_ADD';a.location=(-461,-641)
 a.inputs[1].default_value=.745;a.inputs[2].default_value=.255
 nt.links.new(f.outputs[0],a.inputs[0]);nt.links.new(a.outputs[0],bsdf.inputs['Alpha'])
 return mat

def import_scene(collection_for):
 # 导入本项目的交错方式固定的独立缓冲区，保留共享树种和楼栋几何
 raw=(OUT/'石门中学_黄岐本部.glb').read_bytes()
 ln=struct.unpack_from('<I',raw,12)[0];g=json.loads(raw[20:20+ln]);binpos=28+ln
 def ar(index):
  a=g['accessors'][index];v=g['bufferViews'][a['bufferView']]
  size={'VEC2':2,'VEC3':3,'VEC4':4,'SCALAR':1}[a['type']]
  if a['componentType']==5122:
   return np.frombuffer(raw,dtype='<i2',offset=binpos+v['byteOffset'],count=4*a['count']).reshape(-1,4)[:,:size].astype(np.float32)/32767.
  return np.frombuffer(raw,dtype={5121:'u1',5123:'<u2',5125:'<u4',5126:'<f4'}[a['componentType']],offset=binpos+v['byteOffset'],count=size*a['count']).reshape(-1,size)
 images=[]
 for d in g['images']:
  view=g['bufferViews'][d['bufferView']];off=binpos+view['byteOffset'];size=view['byteLength']
  leaf=d['mimeType']=='image/png'
  im=bp.images.new(d['name'],width=1,height=1,alpha=leaf)
  im.source='FILE';im.filepath='//maps/'+d['name']+('.png' if leaf else '.jpg')
  im.pack(data=raw[off:off+size],data_len=size)
  im.colorspace_settings.name='sRGB' if d['name'].endswith('-diff') or d['name'] in ('canopy','leaf-spray') else 'Non-Color'
  images.append(im)
 materials=[nodemat(m,images) for m in g['materials']]
 parents=g['scenes'][0]['nodes']
 cached={}
 for parent in parents:
  for idx in g['nodes'][parent]['children']:
   node=g['nodes'][idx];key=node['mesh']
   coll=collection_for(g['nodes'][parent]['name'],node['name'])
   if coll is None:continue
   if key not in cached:
    src=g['meshes'][key];vert=[];faces=[];cols=[];matid=[];offset=0;uvs=[];textured=False
    mesh=bp.meshes.new(src['name'])
    normals=[];smooth=[]
    for j,p in enumerate(src['primitives']):
     a=p['attributes'];v=ar(a['POSITION'])[:,[0,2,1]].copy();v[:,1]*=-1
     ix=ar(p['indices']).astype(np.int32).reshape(-1,3)+offset
     colors=ar(a['COLOR_0']).astype(np.float32)/255.
     ns=ar(a['NORMAL'])[:,[0,2,1]].copy();ns[:,1]*=-1
     normals.append(ns)
     smooth.append(np.full(len(ix),materials[p['material']].name in ('铜像','树冠','羽毛','鱼鳞'),dtype=bool))
     if 'TEXCOORD_0' in a:
      uv=ar(a['TEXCOORD_0']).copy();uv[:,1]=1-uv[:,1];textured=True
     else:uv=np.zeros((len(v),2),np.float32)
     uvs.append(uv)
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
    if textured:
     loop_uv=mesh.uv_layers.new(name='Surface UV')
     loop_uv.data.foreach_set('uv',np.concatenate(uvs)[f.ravel()].ravel())
    mesh.update(calc_edges=True)
    if any(a.any() for a in smooth):
     mesh.polygons.foreach_set('use_smooth',np.concatenate(smooth))
     mesh.normals_split_custom_set_from_vertices(np.concatenate(normals).tolist())
    cached[key]=(mesh,ctr)
   mesh,ctr=cached[key];obj=bp.objects.new(node['name'],mesh)
   coll.objects.link(obj)
   for slot in obj.material_slots:
    if slot.material.name!='水面':continue
    obj.visible_shadow=False
    if '锦鲤池' in node['name']:
     pool=bp.materials.get('锦鲤池 · 浅水') or pond_material(slot.material)
     slot.link='OBJECT';slot.material=pool
   if node.get('extras',{}).get('swim'):
    obj['游动路径']=json.dumps(node['extras']['swim'],ensure_ascii=False,separators=(',',':'))
   x,y,z=node.get('translation',[0]*3)
   obj.location=Vector((x,-z,y))+Vector(ctr)
   if 'scale' in node:
    x,y,z=node['scale'];obj.scale=(x,z,y)
   if 'rotation' in node:
    x,y,z,w=node['rotation'];obj.rotation_mode='QUATERNION';obj.rotation_quaternion=(w,x,-z,y)
   if 'translation' not in node:
    obj['模型分区']=coll.name
 print('Campus loaded:',len(cached),'shared meshes,',len(bp.objects),'objects',flush=True)
