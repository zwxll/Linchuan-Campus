const assert=require('node:assert/strict'),T=require('three')
const contents=require('fs').readFileSync('avatar.js','utf8')+'\nexport {student}'
const src=require('esbuild').buildSync({stdin:{contents,resolveDir:__dirname},platform:'node',bundle:true,write:false,external:['three']}).outputFiles[0].text
const {student}=new Function('require','module',src+';return module.exports')(require,{})

// A continuous pair of trousers has exactly three open edges: waist and two knees.
function openings(g){
 const edges=new Map(),loops=[]
 for(let i=0;i<g.index.count;i+=3)for(let j=0;j<3;j++){
  const a=g.index.getX(i+j),b=g.index.getX(i+(j+1)%3)
  if(!edges.delete(b+','+a))edges.set(a+','+b,[a,b])
 }
 const next=new Map(edges.values())
 while(next.size){
  let start=next.keys().next().value,i=start
  const loop=[]
  do{
   assert(next.has(i))
   loop.push(i);i=next.get(i);next.delete(loop.at(-1))
  }while(i!==start)
  loops.push(loop)
 }
 return loops
}
for(const girl of [false,true]){
 const root=new T.Group(),wardrobe=[],pose=student(root,girl,new T.Object3D(),0,wardrobe)
 const wear=id=>wardrobe.forEach(f=>f(id))
 wear('winter')
 const pants=root.children.find(o=>o.isMesh&&o.geometry.attributes.position.usage===T.DynamicDrawUsage)
 assert(pants?.visible,'missing continuous winter waist and legs')
 const loops=openings(pants.geometry)
 assert.equal(loops.length,3)
 const knees=root.children.filter(o=>o.geometry?.type==='SphereGeometry'&&o.scale.x===.061)
 assert.equal(knees.length,2)
 const p=pants.geometry.attributes.position,v=new T.Vector3()
 for(let i=0;i<64;i++){
  pose(0,i*Math.PI/32,1,false,null,0,1)
  assert(p.array.every(Number.isFinite))
  for(const knee of knees)assert(loops.some(loop=>loop.every(j=>
   Math.abs(v.fromBufferAttribute(p,j).distanceTo(knee.position)-knee.scale.x)<.0001
  )),'trouser leg detached from the knee')
 }
 for(const id of ['summer','autumn','winter']){
  wear(id)
  assert.equal(pants.visible,id==='winter')
 }
}
console.log('Winter trousers: both students, 128 sprint poses and uniform changes passed')
