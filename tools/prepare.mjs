import {NodeIO} from '@gltf-transform/core'
import './sky.mjs'
import {ALL_EXTENSIONS,EXTMeshoptCompression} from '@gltf-transform/extensions'
import {dedup,reorder,quantize} from '@gltf-transform/functions'
import {MeshoptEncoder,MeshoptDecoder} from 'meshoptimizer'
import {mkdir,readFile,writeFile,copyFile,stat,readdir,unlink} from 'node:fs/promises'
import {createHash} from 'node:crypto'
import {gzipSync} from 'node:zlib'
import {join} from 'node:path'

const input='model/石门中学_黄岐本部.glb'
const root='public/assets'
const meta='src/generated.json'
const hash=bytes=>createHash('sha256').update(bytes).digest('hex').slice(0,12)
const source=await readFile(input)
// Existing Windows working trees may predate .gitattributes.
const normalized=async path=>Buffer.from((await readFile(path,'utf8')).replaceAll('\r\n','\n'))
const signature=hash(Buffer.concat([source,await normalized(new URL(import.meta.url)),await normalized('package-lock.json')]))
await mkdir('src',{recursive:true})
await mkdir(root,{recursive:true})
const prev=await readFile(meta,'utf8').then(JSON.parse).catch(()=>({}))
if(prev.signature===signature && (await stat(join(root,prev.file)).catch(()=>null))?.size===prev.bytes){
 console.log('已复用校园资源 '+prev.file)
}else{
 await Promise.all([MeshoptEncoder.ready,MeshoptDecoder.ready])
 const io=new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({
   'meshopt.encoder':MeshoptEncoder,'meshopt.decoder':MeshoptDecoder
 })
 const doc=await io.readBinary(new Uint8Array(source))
 // Keep colour bytes exact. Quantize per mesh instead of over the full campus.
 const before=doc.getRoot().listNodes().map(n=>n.getName()).filter(n=>n.startsWith('铁门'))
 // UV coordinates span many wall and paving tiles. Keep their metre scale.
 // Several materials deliberately share a PBR colour but serve different
 // roles (e.g. petals vs. masonry). The runtime uses these names for LOD
 // and walkable surfaces, so material equality alone is insufficient.
 await doc.transform(dedup({keepUniqueNames:true}),reorder({encoder:MeshoptEncoder,target:'size'}),quantize({
   pattern:/^(POSITION|NORMAL|TANGENT|COLOR_0)$/,quantizePosition:16,quantizeNormal:12,
   quantizeColor:8,quantizationVolume:'mesh'
 }))
 doc.createExtension(EXTMeshoptCompression).setRequired(true).setEncoderOptions({
   method:EXTMeshoptCompression.EncoderMethod.QUANTIZE
 })
 const glb=await io.writeBinary(doc)
 // Portable binary transport. It is deliberately not marked Content-Encoding:
 // Pages, file:// and object stores all decode exactly once, in the same way.
 const out=gzipSync(glb,{level:9})
 if(out.length>=25*1024*1024)throw new Error('压缩模型超过 Pages 单文件上限 '+out.length)
 const proof=await io.readBinary(glb),meshes=proof.getRoot().listMeshes()
 if(!before.every(k=>proof.getRoot().listNodes().some(n=>n.getName()===k))||meshes.length<80)throw new Error('未能保留全部独立部件')
 for(const mesh of meshes)for(const part of mesh.listPrimitives()){
   if(!part.getAttribute('POSITION') || !part.getIndices() || !part.getMaterial())throw new Error(mesh.getName()+' 缺少索引或材质')
 }
 const materials=new Set(proof.getRoot().listMaterials().map(m=>m.getName()))
 for(const name of ['水面','花瓣','树冠','枝叶','街墙','鱼鳞','羽毛','廊窗','外窗'])if(!materials.has(name))throw new Error('压缩后材质丢失 '+name)
 const file='campus-'+hash(out)+'.bin'
 const entry={file,bytes:out.length,unpacked:glb.length,signature,triangles:meshes.flatMap(m=>m.listPrimitives()).reduce((s,p)=>s+p.getIndices().getCount()/3,0)}
 await writeFile(join(root,file),out)
 await writeFile(meta,JSON.stringify(entry)+'\n')
 // Only remove stale hash-named outputs of this tool.
 for(const other of await readdir(root)){
   if(other!==file && /^campus-[a-f0-9]{12}\.(glb|bin)$/.test(other))await unlink(join(root,other))
 }
 console.log('校园 GLB · '+source.length+' → '+glb.length+' B · gzip '+out.length+' B · '+entry.triangles+' 独立三角面')
}
