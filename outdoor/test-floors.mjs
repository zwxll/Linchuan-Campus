import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'
import {modelGround,walkFloors} from './floors.mjs'

const read=path=>readFileSync(new URL(path,import.meta.url))
const {decodeLCP3}=await import('data:text/javascript;base64,'+read('./model-codec.js').toString('base64'))
const raw=gunzipSync(read('../docs/campus.bin'))
const ground=modelGround(decodeLCP3(raw.buffer.slice(raw.byteOffset,raw.byteOffset+raw.byteLength)))
const grid=read('../build/outdoor/walk.bin')
const {decks}=JSON.parse(read('../build/outdoor/plan.json'))
const {surface,surfaceAt,base}=walkFloors(grid,decks,ground,()=>null)

// Enter the same covered walkway from the road or any upper gallery.
assert.equal(surfaceAt(62.5,134,0),.3)
assert.equal(surface(62.5,134),.3)
for(const y of [3.6,7.2,10.8,14.4,18])assert.equal(surfaceAt(62.5,134,y),y)
assert.equal(surface(52.5,132),.147)
assert.equal(surfaceAt(172,263,3.4),3.52)
for(const d of decks){
 const x=(d.x0+d.x1)/2+(d.rMin?(d.rMin+d.r)/2:0),z=(d.z0+d.z1)/2,y=(d.y0+(d.y1??d.y0))/2
 const h=surfaceAt(x,z,y)
 assert(h!==null&&Math.abs(h-y)<=.72,JSON.stringify(d))
}

let open=0
for(let i=0;i<grid.length;i++){
 const x=i%1120/2-280,z=Math.floor(i/1120)/2-300,y=surface(x,z)
 if(base(x,z)===null){
  assert.equal(y,null)
  continue
 }
 open++
 assert(Number.isFinite(y))
 assert.equal(surfaceAt(x,z,y),y,`Unstable spawn at ${x},${z}`)
 const sole=surfaceAt(x,z,y,true)
 assert(sole!==null&&sole>=ground(x,z,0)-.001,`Buried feet at ${x},${z}`)
}
console.log(`Checked ${open} open cells, ${grid.length-open} blocked cells and ${decks.length} decks/ramps.`)
