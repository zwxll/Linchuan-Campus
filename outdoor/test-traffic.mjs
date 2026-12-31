import assert from 'node:assert/strict'
import {traffic} from './traffic.mjs'

const positions=[]
const sim=traffic({place(i,x,y,z){positions[i]={x,z}}})
let t=0
function run(n,player,ride=false){
 for(let step=0;step<n;step++){
  sim.update(t+=.08,player,ride)
  if(player)assert(!sim.hitsCar(player.x,player.y,player.z,ride))
  for(let i=0;i<14;i++)for(let j=0;j<i;j++){
   const a=positions[i],b=positions[j]
   if(j<6&&a.z===b.z)assert(Math.abs(a.x-b.x)>=5.99)
   if(i>=6&&a.x===b.x)assert(Math.abs(a.z-b.z)>=5.99)
  }
 }
}
sim.update(0,null)
assert.equal(positions[1].x,-4)
run(600,{x:14,y:0,z:350})
assert(Math.abs(positions[1].x-9.9)<.01)
assert(sim.hitsCar(10,0,351))
assert(!sim.hitsCar(10,2,350))
const stop=positions[1].x
sim.update(t,null)
assert.equal(positions[1].x,stop)
run(10,null)
assert(positions[1].x>stop&&positions[1].x<stop+2)
run(1200,{x:280.8,z:0,y:0},true)
assert(positions.some(p=>p.x===280.8&&Math.abs(p.z-4.8)<.01))
run(1200,{x:268.2,z:-305,y:0})
assert(positions.some(p=>p.x===268.2&&p.z>320))
console.log('Traffic yielding, queue spacing, collision, restart and route wrap passed')
