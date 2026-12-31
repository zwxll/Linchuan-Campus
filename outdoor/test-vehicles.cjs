const assert=require('node:assert/strict'),T=require('three')
const src=require('esbuild').buildSync({entryPoints:['vehicles.js'],platform:'node',bundle:true,write:false,external:['three']}).outputFiles[0].text
const {fleet}=new Function('require','module',src+';return module.exports')(require,{})
for(const [type,w,h,d] of [['car',4.6,1.5,2.2],['bike',.7,1.1,1.85],['scooter',.75,1.3,1.85]]){
 const group=new T.Group(),v=fleet(group,type,2),lod=[]
 v.place(0,0,0,0,0,0xffffff)
 v.finish(lod,32)
 const bounds=group.children.slice(0,2).reduce((b,m)=>b.union(m.boundingBox),new T.Box3()),size=bounds.getSize(new T.Vector3())
 console.log(type,size.toArray(),bounds.min.y)
 assert(Math.abs(bounds.min.y)<.003)
 assert(size.x<=w&&size.y<=h&&size.z<=d)
 assert.equal(group.children.length,type==='car'?3:2)
 for(const mesh of group.children)assert(mesh.geometry.attributes.position.array.every(Number.isFinite))
 v.place(0,5,0,2,Math.PI,0xffffff)
 for(const mesh of group.children)assert.equal(mesh.instanceMatrix.array[12],5)
}
