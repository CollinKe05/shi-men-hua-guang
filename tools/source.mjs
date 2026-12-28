import {build} from 'esbuild'
// Share the same Three module with the Node GLTFLoader so instanceof works.
export async function source(contents){
 const bundle=await build({
   stdin:{contents,resolveDir:process.cwd(),loader:'ts'},
   bundle:true,format:'esm',platform:'node',write:false,legalComments:'none',
   plugins:[{name:'esm-modules',setup(b){
    b.onResolve({filter:/^[^./]/},args=>({path:import.meta.resolve(args.path),external:true}))
   }}]
 })
 try{return await import('data:text/javascript;base64,'+Buffer.from(bundle.outputFiles[0].contents).toString('base64'))}
 catch(e){throw Error(e.message)}
}
