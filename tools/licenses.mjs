import {readFile} from 'node:fs/promises'
export async function licenses(){
 const list=[
 '石门华光 · 非官方黄岐本部参考模型',
 '地图数据 © OpenStreetMap contributors · ODbL 1.0 · https://www.openstreetmap.org/copyright',
 '模型按公开地图、2024 校友日图、校园照片及招生片近似复原，未使用佛山西站新校区素材。',
 '贴图 © Poly Haven, CC0 1.0 · https://polyhaven.com/license',
 '天空环境 · https://polyhaven.com/a/kloofendal_48d_partly_cloudy_puresky',
 ...['red_brick','concrete_wall_007','aerial_grass_rock','asphalt_02','plastered_wall_04','square_floor','wood_table_001','island_tree_02'].map(n=>'https://polyhaven.com/a/'+n)
 ]
 for(const file of ['three/LICENSE','three-gpu-pathtracer/LICENSE','three-mesh-bvh/LICENSE','meshoptimizer/LICENSE.md']){
  list.push('\n'+file.split('/')[0]+'\n'+await readFile('node_modules/'+file,'utf8'))
 }
 return list.join('\n')
}
