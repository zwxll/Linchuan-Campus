import * as T from 'three'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'

// Build once on first winter. The existing trunks end at 56% of tree height.
export function winterBranches(trees){
 const parts=[],up=new T.Vector3(0,1,0)
 function branch(a,b,r){
  const g=new T.CylinderGeometry(r*.52,r,a.distanceTo(b),4,1,true)
  g.applyQuaternion(new T.Quaternion().setFromUnitVectors(up,b.clone().sub(a).normalize()))
  g.translate(...a.clone().lerp(b,.5).toArray())
  parts.push(g)
 }
 const fork=new T.Vector3(0,.49,0)
 for(let i=0;i<6;i++){
  const angle=i*2.4
  const at=(r,y,twist=0)=>new T.Vector3(Math.cos(angle+twist)*r,y,Math.sin(angle+twist)*r)
  const elbow=at(.10+i*.012,.58+i*.033),tip=at(.31-i*.032,.77+.046*i,.24)
  branch(fork,elbow,.014)
  branch(elbow,tip,.008)
  for(const side of [-1,1]){
   const end=at(.36-i*.034,tip.y+.038*side,side*.52)
   branch(elbow.clone().lerp(tip,.38),end,.0048)
   branch(end,at(.38-i*.036,end.y+.062,side*.62),.0028)
   branch(end,at(.32-i*.034,end.y+.078,side*.45),.0022)
  }
 }
 const geometry=mergeGeometries(parts)
 const mat=new T.MeshLambertMaterial({vertexColors:true})
 const mesh=new T.InstancedMesh(geometry,mat,trees.length)
 const pose=new T.Object3D()
 trees.forEach(([x,z,h],i)=>{
  pose.position.set(x,0,z)
  pose.rotation.y=x*3+z
  const span=h*(.82+.16*Math.sin(x+z))
  pose.scale.set(span,h,span)
  pose.updateMatrix()
  mesh.setMatrixAt(i,pose.matrix)
 })
 const normal=geometry.attributes.normal
 const color=new T.BufferAttribute(new Float32Array(normal.count*3),3)
 geometry.setAttribute('color',color)
 const bark=new T.Color(0x574339),ice=new T.Color(0xe3edf3),tone=new T.Color()
 mesh.castShadow=true
 mesh.receiveShadow=true
 function frost(amount){
  for(let i=0;i<color.count;i++){
   tone.copy(bark).lerp(ice,amount*T.MathUtils.smoothstep(normal.getY(i),-.1,.65))
   color.setXYZ(i,tone.r,tone.g,tone.b)
  }
  color.needsUpdate=true
 }
 return {mesh,frost}
}
