import './prepare.mjs'
import {readFile,writeFile} from 'node:fs/promises'
import {build} from 'esbuild'
import {licenses} from './licenses.mjs'
const {file}=JSON.parse(await readFile('src/generated.json','utf8'))
const script=await build({
  entryPoints:['model/source/view.js'],format:'iife',bundle:true,minify:true,platform:'browser',charset:'utf8',
  target:['chrome110','edge110','firefox121','safari17'],legalComments:'inline',write:false,loader:{'.jpg':'dataurl'},
  define:{'import.meta.env.VITE_ASSET_BASE_URL':'""','import.meta.env.PROD':'true','import.meta.env.DEV':'false'}
})
const css=await Promise.all(['model/source/viewer.css','src/ui.css'].map(p=>readFile(p,'utf8')))
const glb=(await readFile('public/assets/'+file)).toString('base64')
const js=script.outputFiles[0].text.replace(/<\/script/gi,'<\\/script')
const credits=(await licenses()).replaceAll('*/','* /')
const html=(await readFile('index.html','utf8'))
 .replace('<link rel="stylesheet" href="/model/source/viewer.css">',()=>'<style>'+css.join('\n')+'</style>')
 .replace('<link rel="stylesheet" href="/src/ui.css">','')
 .replace('<script type="module" src="/model/source/view.js"></script>',()=>
  '<script type="text/plain" id="binary">'+glb+'</script>\n<script>/*\n'+credits+'\n*/\n'+js+'</script>')
 .replaceAll('\r\n','\n')
if(/<(?:link|script)[^>]+(?:src|href)="\//.test(html)||!html.includes('id="binary"'))throw Error('离线包存在外部运行依赖')
await writeFile('model/打开校园.html',html)
console.log('离线校园 · '+Buffer.byteLength(html)+' B')
