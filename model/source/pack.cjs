/* npm install --prefix .work three@0.180.0 esbuild@0.25.10 */
const fs=require('node:fs'),path=require('node:path'),zlib=require('node:zlib');
const out=path.resolve(__dirname,'..'),root=path.resolve(out,'..'),deps=path.resolve(root,'.work/node_modules');
const bundler=require(require.resolve('esbuild',{paths:[deps,__dirname]}));
const loc=fn=>path.join(__dirname,fn);
const js=bundler.buildSync({entryPoints:[loc('view.js')],absWorkingDir:root,nodePaths:[deps],bundle:true,minify:true,platform:'browser',target:['chrome98','edge98','firefox115','safari17'],legalComments:'inline',write:false}).outputFiles[0].text;
const glb=zlib.gzipSync(fs.readFileSync(path.join(out,'石门中学_黄岐本部.glb')),{level:7}).toString('base64');
const points=fs.readFileSync(path.join(out,'地标.json'),'utf8'),css=fs.readFileSync(loc('viewer.css'),'utf8');
const license=fs.readFileSync(path.join(path.dirname(require.resolve('three',{paths:[deps,__dirname]})),'..','LICENSE'),'utf8');
const source=path.join(root,'figure','石门中学_黄岐本部','地图_OSM','黄岐本部_补全校界与16栋建筑.geojson');
const outlines=JSON.parse(fs.readFileSync(source,'utf8')).features.map(f=>({kind:f.properties.osm_type,rings:f.geometry.coordinates.map(r=>r.map(([lon,lat])=>[+((lon-113.17904)*102425).toFixed(3),+((23.12396-lat)*110750).toFixed(3)]))}));
const html=fs.readFileSync(loc('viewer.html'),'utf8').replace('__SCRIPT__',()=>('/* '+license+' */\n'+js.replaceAll('</script','<\\/script'))).replace('__POINTS__',()=>points).replace('__OSM__',()=>JSON.stringify(outlines)).replace('__CSS__',()=>css).replace('__GLB__',()=>glb);
fs.writeFileSync(path.join(out,'打开校园.html'),html);
console.log('Standalone viewer',Buffer.byteLength(html),'bytes');
