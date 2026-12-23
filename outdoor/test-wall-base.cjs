const fs=require('fs'),z=require('zlib'),assert=require('assert')
;(async()=>{
const {decodeLCP3}=await import('data:text/javascript;base64,'+fs.readFileSync('model-codec.js').toString('base64'))
const raw=z.gunzipSync(fs.readFileSync('../docs/campus.bin'))
const {batches,mats}=decodeLCP3(raw.buffer.slice(raw.byteOffset,raw.byteOffset+raw.length))
let checked=0,overlaps=0
for (const [x0,x1,wall] of [[-24.2,53,99],[-24.2,53,144],[-24.2,53,187.5],[-24.2,53,231],[133.5,196.5,107],[133.5,196.5,151.5]]){
 const faces=[]
 for(const {m,pos:p,idx} of batches){
 const name=mats[m].name
 if(!['米白石材','陶砖'].includes(name))continue
 for(let i=0;i<idx.length;i+=3){
 const a=3*idx[i],b=3*idx[i+1],c=3*idx[i+2],d=p[a+2]
 if(Math.abs(d-wall)>.05||p[b+2]!==d||p[c+2]!==d)continue
 if(Math.min(p[a+1],p[b+1],p[c+1])>.15||Math.max(p[a+1],p[b+1],p[c+1])<.15)continue
 faces.push([name,d,Math.min(p[a],p[b],p[c]),Math.max(p[a],p[b],p[c])])
 }}
 let count=0
 for(let x=x0+.25;x<x1;x+=.5){
 const at=name=>faces.find(([n,d,l,r])=>n===name&&l<=x&&x<=r)
 const brick=at('陶砖'),trim=at('米白石材')
 if(!brick)continue
 count++
 if(!trim||brick[1]-trim[1]<.02)overlaps++
 }
 console.log(wall,count)
 assert(count>0);checked+=count
}
console.log({checked,overlaps});assert.equal(overlaps,0)
})()
