import {uniforms} from './avatar.js'
import * as T from 'three'

// Local +X faces the blackboard. Batch the class into one draw call.
export function lesson(group,students,teacher,seat,wardrobe){
 const parts=[],heads=[],arms=[],navy=0x243858,white=0xf5f5ef,ink=0x211d21
 const part=(c,x,y,z,w,h,d,angle=0)=>{
  const obj=new T.Object3D()
  obj.position.set(x,y,z);obj.scale.set(w,h,d);obj.rotation.z=angle
  parts.push({obj,c})
  return obj
 }
 function person([x,y,z],i,standing){
  const sign=standing?-1:1,h=standing?1.59:1.18+.035*Math.sin(i*7)
  const skin=[0xffd4af,0xeac09f,0xf3c9a6][i%3],hair=i%4?ink:0x392929
  const at=(c,a,b,d,...size)=>part(c,x+sign*a,y+b,z+d,...size)
  const shirt=standing?0x88aec6:'shirt',pants=standing?navy:'pants'
  const hip=standing?.89:.51
  at(shirt,.018,(hip+h-.15)/2,0,.139,(h-hip-.07)/2,.204,-sign*.09)
  at(pants,0,hip,0,.14,.09,.185)
  at(skin,.042,h-.16,0,.069,.092,.072)
  at(standing?navy:'shoulder',.036,h-.201,0,.098,.036,.111)
  for(const s of [-1,1]){
   if(!standing)at(pants,.14,.51,s*.095,.235,.074,.078)
   at(pants,standing?0:.285,hip/2,s*.095,.074,hip/2,.072)
   at(standing?ink:white,standing?.04:.32,.064,s*.095,.137,.057,.069)
   at(standing?shirt:'shoulder',.051,h-.34,s*.195,.071,.172,.071,-sign*.29)
   at(standing?shirt:'shoulder',.069,h-.414,s*.197,.069,.035,.072)
   if(standing&&s===1)continue
   at(standing?skin:{skin},.192,h-.425,s*.177,.161,.052,.05,sign*.16)
   at(skin,.324,h-.40,s*.117,.07,.04,.051)
   if(!standing&&s===1)arms.push(at(navy,.322,h-.365,.11,.012,.094,.012,.35))
  }
  const pivot=new T.Object3D(),start=parts.length
  pivot.position.set(x+sign*.054,y+h,z)
  at(skin,.054,h,0,.137,.17,.134)
  at(hair,.017,h+.056,0,.161,.151,.151)
  at(hair,-.04,h-.012,0,.109,.132,.139)
  if(!standing&&i%3===1){
   at(hair,-.142,h+.012,0,.067,.073,.07)
   at(hair,-.16,h-.105,0,.071,.153,.065,-.21)
  }
  for(const s of [-1,1]){
   at(skin,.045,h-.018,s*.129,.034,.045,.025)
   at(ink,.182,h-.009,s*.05,.009,.016,.011)
   if(standing)at(ink,.183,h-.008,s*.05,.008,.006,.054)
  }
  at(0x9b564d,.177,h-.073,0,.008,.008,.033)
  for(const {obj} of parts.slice(start)){obj.position.sub(pivot.position);pivot.add(obj)}
  heads.push(pivot)
 }
 students.forEach((p,i)=>person(p,i,false))
 person(teacher,0,true)
 const gesture=new T.Object3D()
 gesture.position.set(teacher[0]-.09,teacher[1]+1.13,teacher[2]+.21)
 gesture.add(part(0x88aec6,-.09,.11,.11,.067,.173,.064,.66),
             part(0xffd4af,-.18,.245,.20,.053,.075,.047),
             part(white,-.19,.32,.21,.012,.064,.012))
 const mesh=new T.InstancedMesh(new T.SphereGeometry(1,12,9),new T.MeshStandardMaterial({roughness:.85}),parts.length)
 wardrobe.push(choice=>{
  const suit=uniforms[choice],color=new T.Color()
  parts.forEach(({c},i)=>{
   const value=c.skin?(choice==='summer'?c.skin:suit.sleeve):suit[c]??c
   mesh.setColorAt(i,color.set(value))
  })
  mesh.instanceColor.needsUpdate=true
 })
 const moving=[]
 parts.forEach(({obj},i)=>{
  if(obj.parent||arms.includes(obj))moving.push([obj,i])
  else{obj.updateMatrix();mesh.setMatrixAt(i,obj.matrix)}
 })
 mesh.name='九班课堂';group.add(mesh)
 const peer=students.find(p=>Math.abs(p[0]-seat.x)<.04&&Math.abs(p[2]-seat.z-.84)<.01)
 return {seat,peer:new T.Vector3(...peer).add(new T.Vector3(0,1.17,0)),teacher:new T.Vector3(...teacher).add(new T.Vector3(0,1.48,0)),
  update(t,talking){
   heads.forEach((head,i)=>{
    const teacher=i===students.length,responding=talking==='peer'&&students[i]===peer
    head.rotation.y=responding?1.18:Math.sin(t*.81+i*7)*(teacher?.46:.115)
    head.rotation.z=teacher?.06*Math.sin(t*2):-.12-.19*Math.sin(.85*t+i*2.3)
    head.updateMatrixWorld()
   })
   arms.forEach((pen,i)=>pen.rotation.z=.4+.14*Math.sin(t*9+i))
   gesture.rotation.z=.52*Math.sin(t*2.2);gesture.updateMatrixWorld()
   moving.forEach(([obj,i])=>{
    if(!obj.parent)obj.updateMatrix()
    mesh.setMatrixAt(i,obj.parent?obj.matrixWorld:obj.matrix)
   })
   mesh.instanceMatrix.needsUpdate=true
  }}
}
