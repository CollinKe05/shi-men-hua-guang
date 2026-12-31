import {defineConfig} from 'vite'

export default defineConfig({
 server:{host:'127.0.0.1'},
 preview:{host:'127.0.0.1'},
 optimizeDeps:{include:['three','three/addons/controls/OrbitControls.js','three/addons/loaders/GLTFLoader.js',
   'three/addons/exporters/GLTFExporter.js','three/addons/postprocessing/Pass.js',
   'three-gpu-pathtracer','three-mesh-bvh','meshoptimizer/decoder']},
 build:{
  target:'es2022',assetsInlineLimit:1024,chunkSizeWarningLimit:880,
  // Keep the renderer and the campus survey independently cacheable.
  // Editing the interface no longer invalidates either download.
  rolldownOptions:{output:{codeSplitting:{
   includeDependenciesRecursively:false,
   groups:[
    {name:'three',test:/[\\/]node_modules[\\/]three[\\/]build[\\/]/},
    {name:'campus-plan',test:/[\\/]model[\\/][^/\\]+\.json$/}
   ]
  }}}
 }
})
