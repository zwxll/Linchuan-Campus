import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'
import {extendAdminRoad,modelGround,walkFloors} from './floors.mjs'

const read=path=>readFileSync(new URL(path,import.meta.url))
const {decodeLCP3}=await import('data:text/javascript;base64,'+read('./model-codec.js').toString('base64'))
const raw=gunzipSync(read('../docs/campus.bin'))
const decoded=decodeLCP3(raw.buffer.slice(raw.byteOffset,raw.byteOffset+raw.byteLength))
extendAdminRoad(decoded)
const ground=modelGround(decoded)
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

// Concrete continues beyond both ends of the marked row to the school tower.
for(const x of [8,32,61,64,66])for(const z of [302,303.5,305,306])assert.equal(surface(x,z),.035,`Admin road at ${x},${z}`)
// Each parking bay opens to the clear lane in front of the administration building.
for(let i=0;i<18;i++){
 const x=10+2.75*(i+.5)
 for(const z of [301,304,306])assert.equal(surface(x,z),.035)
 assert.notEqual(surface(x,298),null)
}

// Administrative porch: front, east return and both legs of the switchback.
for(const [x,z,h] of [[43,293.2,.235],[43,292.8,.39],[43,292.4,.545],[43,292,.7],
 [50.7,291.8,.235],[50.3,291.8,.39],[49.9,291.8,.545],[49.5,291.8,.7],
 [34.8,291.3,.235],[32.3,290.5,.39],[35.49,289.6,.545],[38.4,289.6,.7]]){
 assert(Math.abs(surfaceAt(x,z,h,true)-h)<.001,`Porch at ${x},${z}`)
}
assert.equal(surface(39.3,290),null)

// Four risers, the long approach, and both sides of the International switchback.
for(const [x,z,h] of [[62,253.6,.185],[62,253.2,.29],[62,252.8,.395],[62,252.4,.5],
 [55.8,254.5,.29],[55.8,252.2,.5],[156,210.2,.195],[156,209.8,.33],[156,209.4,.465],
 [156,209,.6],[149.5,209.8,.21],[146.8,208.9,.33],[150.8,208.1,.465]]){
 for(const tread of [false,true])assert(Math.abs(surfaceAt(x,z,h,tread)-h)<.001,`Entry at ${x},${z}`)
}

// North lake bridge, including the two short flights up to the viewing platform.
for(const [d,h] of [[0,.88],[2.48,.88],[2.8,.72],[3.3,.56],[7,.56],[10.5,.33],[10.9,.17]]){
 for(const sign of [-1,1]){
  const x=-65+sign*d*2/Math.hypot(2,19.4),z=-45.6+sign*d*19.4/Math.hypot(2,19.4)
  assert(Math.abs(surface(x,z)-h)<.001,`Lake bridge at ${x},${z}`)
 }
}

// The old gym-side water is now dry, and the widened west arm is off limits.
assert.equal(surface(-76,-49),null)
for(const [x,z] of [[-77,-34.2],[-72,-33.6],[-67,-34.6],[-61,-35.8],[-56,-36.3],[-50,-35.9]]){
 assert.notEqual(surface(x,z),null,`Gym lakeside path at ${x},${z}`)
}
assert.equal(surface(-65,-45.6),.88)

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
