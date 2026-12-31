import * as T from 'three'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'

const rubber=0x20232a,trim=0x343b44,alloy=0xc0cbd0,glass=0x466477,red=0xe02e27,white=0xfff6d9
const V=T.Vector3,pi=Math.PI
// One paint mesh and one fixed-colour mesh per fleet, independent of vehicle count.
export function fleet(parent,type,capacity){
 const panels=[],details=[]
 function part(g,c,x,y,z){
  g.translate(x,y,z)
  if(c===undefined){panels.push(g);return}
  const colors=new Float32Array(g.attributes.position.count*3),tint=new T.Color(c)
  for(let i=0;i<colors.length;i+=3)tint.toArray(colors,i)
  g.setAttribute('color',new T.BufferAttribute(colors,3))
  details.push(g)
 }
 const box=(x,y,z,w,h,d,c)=>part(new T.BoxGeometry(w,h,d),c,x,y,z)
 const oval=(x,y,z,w,h,d,c)=>part(new T.SphereGeometry(1,12,8).scale(w,h,d),c,x,y,z)
 function rod(a,b,r,c){
  const p=new V(...a),q=new V(...b),dir=q.clone().sub(p)
  const g=new T.CylinderGeometry(r,r,dir.length(),6)
  g.applyQuaternion(new T.Quaternion().setFromUnitVectors(new V(0,1,0),dir.normalize()))
  part(g,c,...p.lerp(q,.5).toArray())
 }
 // Chamfered horizontal sections, with a separate shoulder, belt and roof line.
 function shell(rows,c){
  const vertices=[],indices=[]
  for(const [y,l,r,w,k] of rows){
   const n=vertices.length/3
   for(const [x,z] of [[l+k,-w],[l,-w+k],[l,w-k],[l+k,w],[r-k,w],[r,w-k],[r,-w+k],[r-k,-w]])vertices.push(x,y,z)
   if(n)for(let i=0;i<8;i++){
    const a=n+i,b=n+(i+1)%8
    indices.push(a-8,b-8,b,a-8,b,a)
   }
  }
  const end=vertices.length/3-8
  for(let i=1;i<7;i++)indices.push(0,i+1,i,end,end+i,end+i+1)
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(vertices,3))
  g.setAttribute('uv',new T.BufferAttribute(new Float32Array(vertices.length/3*2),2))
  g.setIndex(indices);g.computeVertexNormals();part(g,c,0,0,0)
 }
 if(type==='car'){
  shell([[.19,-2.14,2.12,.79,.17],[.34,-2.26,2.26,.91,.19],[.67,-2.25,2.24,.93,.17],[.81,-2.2,2.14,.9,.18],[.92,-1.94,1.39,.86,.16]])
  shell([[.916,-1.85,1.36,.857,.15],[1.37,-1.18,.65,.73,.13],[1.43,-1.04,.48,.69,.1]],glass)
  shell([[1.395,-1.15,.61,.74,.13],[1.47,-.95,.42,.67,.14]])
  box(2.25,.515,0,.025,.25,1.06,trim)
  for(const s of [-1,1]){
   box(2.24,.697,s*.61,.055,.12,.32,white)
   box(-2.245,.705,s*.59,.054,.155,.36,red)
   box(s*2.264,.49,0,.025,.136,.44,0x366494)
   box(s*2.24,.305,0,.065,.085,1.43,trim)
   box(0,.265,s*.894,2.17,.088,.04,trim)
   rod([-.32,.92,s*.86],[-.36,1.4,s*.724],.046,trim)
   rod([1.24,.92,s*.837],[.54,1.413,s*.696],.038)
   rod([-1.68,.932,s*.85],[-1.07,1.4,s*.7],.058)
   oval(.91,.989,s*.958,.142,.066,.115)
   for(const x of [-1,.01])box(x,.809,s*.905,.17,.027,.025,alloy)
   for(const x of [-1.43,1.43]){
    part(new T.CylinderGeometry(.355,.355,.225,28).rotateX(pi/2),rubber,x,.355,s*.85)
    part(new T.CylinderGeometry(.233,.233,.026,24).rotateX(pi/2),trim,x,.355,s*.97)
    for(let i=0;i<3;i++)part(new T.BoxGeometry(.434,.048,.02).rotateZ(i*pi/3),alloy,x,.355,s*.99)
    part(new T.TorusGeometry(.225,.019,5,24),alloy,x,.355,s*.988)
   }
  }
 }else{
  const motor=type==='scooter',r=motor?.245:.335,t=motor?.058:.024
  for(const z of [-.55,.55]){
   part(new T.TorusGeometry(r-t,t,7,28).rotateY(pi/2),rubber,0,r,z)
   part(new T.TorusGeometry(r-2*t,.012,5,28).rotateY(pi/2),alloy,0,r,z)
   for(let i=0;i<(motor?3:7);i++){
    const a=i*pi/(motor?3:7),dy=Math.sin(a)*(r-2*t),dz=Math.cos(a)*(r-2*t)
    rod([0,r-dy,z-dz],[0,r+dy,z+dz],motor?.016:.005,alloy)
   }
   rod([-.072,r,z],[.072,r,z],motor?.06:.025,trim)
   for(const s of [-1,1])rod([s*.069,r,z],[s*.045,z>0?.78:.32,z>0?.43:0],.018,trim)
  }
  rod([0,.74,.43],[0,1.025,.37],.028,alloy)
  rod([-.305,1.025,.37],[.305,1.025,.37],.018,alloy)
  for(const s of [-1,1])rod([s*.19,1.025,.37],[s*.32,1.025,.33],.026,rubber)
  if(motor){
   box(0,.265,.08,.405,.075,.75,trim)
   box(0,.344,-.194,.336,.17,.51,trim)
   oval(0,.51,-.324,.236,.267,.438)
   oval(0,.715,-.31,.226,.09,.414,rubber)
   part(new T.SphereGeometry(1,16,10).scale(.226,.358,.112).rotateX(-.23),undefined,0,.593,.462)
   oval(0,.51,.552,.109,.053,.23)
   oval(0,1.025,.392,.186,.112,.135)
   oval(0,1.026,.487,.138,.079,.053,white)
   oval(0,.596,-.714,.142,.053,.043,red)
   box(0,.733,-.675,.32,.042,.26,trim)
   oval(0,.833,-.674,.205,.135,.181,0xece6d9)
   oval(0,.846,-.674,.209,.023,.184,trim)
   for(const s of [-1,1]){
    rod([s*.16,1.03,.37],[s*.263,1.224,.39],.011,trim)
    oval(s*.27,1.232,.39,.083,.054,.032,trim)
    oval(s*.27,1.232,.374,.071,.044,.023,alloy)
    oval(s*.15,.678,.538,.032,.023,.027,0xffad34)
    rod([s*.16,.7,-.56],[s*.16,.73,-.71],.018,alloy)
   }
  }else{
   const hub=[0,.295,-.06],seat=[0,.79,-.193],head=[0,.776,.424]
   for(const [a,b] of [[hub,seat],[seat,head],[hub,head],[seat,[0,r,-.55]],[hub,[0,r,-.55]]])rod(a,b,.021)
   rod([0,.744,.43],head,.026)
   rod(seat,[0,.905,-.222],.018,alloy)
   oval(0,.912,-.205,.102,.044,.159,rubber)
   part(new T.TorusGeometry(.095,.012,5,18).rotateY(pi/2),trim,.06,.295,-.06)
   for(const s of [-1,1]){
    rod([.06,r+s*.03,-.55],[.06,.295+s*.095,-.06],.007,trim)
    rod([s*.065,.295,-.06],[s*.065,.295+s*.11,-.06],.012,alloy)
    box(s*.105,.295+s*.11,-.06,.1,.025,.06,rubber)
   }
   rod([-.069,.295,-.06],[.069,.295,-.06],.018,trim)
   box(0,.85,-.232,.067,.036,.026,red)
  }
 }
 const meshes=[panels,details].map((parts,i)=>{
  const mesh=new T.InstancedMesh(mergeGeometries(parts),new T.MeshLambertMaterial({vertexColors:!!i}),capacity)
  mesh.name=type+(i?' details':' paint');mesh.count=0;mesh.receiveShadow=true
  mesh.frustumCulled=type!=='car';parent.add(mesh)
  return mesh
 })
 if(type==='car'){
  // A soft contact shadow also works when real-time shadows are disabled.
  const g=new T.PlaneGeometry(5.25,2.55,12,8).rotateX(-pi/2).translate(0,.006,0)
  const p=g.attributes.position,rgba=[]
  for(let i=0;i<p.count;i++){
   const edge=Math.max(Math.abs(p.getX(i))/2.625,Math.abs(p.getZ(i))/1.275)
   rgba.push(0,0,0,.53*(1-T.MathUtils.smoothstep(edge,.58,1)))
  }
  g.setAttribute('color',new T.Float32BufferAttribute(rgba,4))
  const shadow=new T.InstancedMesh(g,new T.MeshBasicMaterial({vertexColors:true,transparent:true,depthWrite:false}),capacity)
  shadow.frustumCulled=false;shadow.count=0;parent.add(shadow);meshes.push(shadow)
 }
 const obj=new T.Object3D(),color=new T.Color()
 function place(i,x,y,z,yaw,c){
  obj.position.set(x,y,z);obj.rotation.y=yaw;obj.updateMatrix()
  if(i>=meshes[0].count)meshes[0].setColorAt(i,color.set(c))
  for(const mesh of meshes){
   mesh.count=Math.max(mesh.count,i+1);mesh.setMatrixAt(i,obj.matrix)
   mesh.instanceMatrix.needsUpdate=true
  }
 }
 function finish(closeDetails,range){
  for(const mesh of meshes){mesh.computeBoundingBox();closeDetails.push({mesh,range})}
 }
 return {place,finish}
}
