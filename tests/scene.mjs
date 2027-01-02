import {source} from '../tools/source.mjs'
export {source}
import {readFile} from 'node:fs/promises'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import {MeshoptDecoder} from 'meshoptimizer/decoder'
import {Texture} from 'three'
import {gunzipSync} from 'node:zlib'

export async function campus({includeCurb=true}={}){
 const {batchShared,District,Habitat,CampusNav,Gates,eyeHeight,fromLocal,toLocal,buildings}=await source(
   "export * from './src/navigation.ts'; export * from './src/batch.ts'; export * from './src/district.ts'; export * from './src/habitat.ts'; export * from './src/plans.ts'")
 // Run tests against the model people actually download, with metre-scale transforms.
 const meta=JSON.parse(await readFile('src/generated.json','utf8'))
 const bytes=gunzipSync(await readFile('public/assets/'+meta.file))
 await MeshoptDecoder.ready
 const loader=new GLTFLoader().setMeshoptDecoder(MeshoptDecoder)
 loader.register(()=>({name:'testGeometryOnly',loadTexture:()=>Promise.resolve(new Texture())}))
 const gltf=await loader.parseAsync(bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.byteLength),'')
 const root=gltf.scene
 root.updateMatrixWorld(true)
 for(const layer of root.children)if(/^(08|09)/.test(layer.name))batchShared(layer)
 const district=new District(root,false,includeCurb),habitat=new Habitat(root)
 const gates=new Gates(root)
 const nav=new CampusNav(root,gates)
 return {root,nav,district,habitat,gates,eyeHeight,fromLocal,toLocal,buildings}
}
