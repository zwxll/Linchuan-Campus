import * as T from 'three'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'

// Deterministic aggregate, with a coarser weathering layer on the road.
function finish(base,grain,paint){
 const c=document.createElement('canvas')
 c.width=c.height=512
 const ctx=c.getContext('2d'),pixels=ctx.createImageData(512,512)
 let seed=42
 for(let i=0;i<pixels.data.length;i+=4){
  seed=(Math.imul(seed,1664525)+1013904223)>>>0
  const d=(seed/4294967296-.5)*grain
  for(let k=0;k<3;k++)pixels.data[i+k]=base[k]+d
  pixels.data[i+3]=255
 }
 ctx.putImageData(pixels,0,0)
 paint?.(ctx)
 const map=new T.CanvasTexture(c)
 map.wrapS=map.wrapT=T.RepeatWrapping
 map.colorSpace=T.SRGBColorSpace
 map.anisotropy=4
 return map
}

export function buildSouthGate(scene,pillars,surfaces,fencePosts){
 const asphalt=finish([123,120,116],55,c=>{
  for(let i=0;i<55;i++){
   const x=i*179%512,y=i*i*37%512
   const g=c.createRadialGradient(x,y,0,x,y,65)
   g.addColorStop(0,i%2?'#47393410':'#e6dacb10');g.addColorStop(1,'transparent')
   c.fillStyle=g;c.fillRect(x-65,y-65,130,130)
  }
 })
 const plaza=surfaces.find(s=>s.material.name==='南门沥青道路')
 if(!plaza)return null
 asphalt.wrapS=asphalt.wrapT=T.MirroredRepeatWrapping
 const p=plaza.geometry.attributes.position,uv=[]
 for(let i=0;i<p.count;i++)uv.push(p.getX(i)/6,p.getZ(i)/6)
 plaza.geometry.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
 plaza.material.map=asphalt
 plaza.material.color.set(0xffffff)

 const granite=finish([152,94,83],48,c=>{
  c.fillStyle='#583633';c.fillRect(0,0,10,512);c.fillRect(0,0,512,10)
  c.fillStyle='#c89380';c.fillRect(10,10,4,502);c.fillRect(10,10,502,4)
 })
 const relief=finish([176,172,159],28,c=>{
  // Two offset strokes give the floral carving a lit edge and a recessed edge.
  for(const offset of [3,-2]){
   c.save();c.translate(256,256+offset);c.scale(1,3.4)
   c.strokeStyle=offset>0?'#e2dece':'#817e73';c.lineWidth=2
   for(const dx of [-157,0,157]){
    c.save();c.translate(dx,0)
    c.beginPath();c.ellipse(0,0,dx?56:86,56,0,0,2*Math.PI);c.stroke()
    if(!dx)c.scale(1.46,1)
    for(let j=0;j<8;j++){
     c.rotate(Math.PI/4);c.beginPath();c.ellipse(0,27,10,22,0,0,2*Math.PI);c.stroke()
    }
    c.restore()
   }
   c.restore()
  }
 })
 const stone=new T.MeshStandardMaterial({vertexColors:true,map:granite,roughness:.5})
 const carved=new T.MeshStandardMaterial({vertexColors:true,map:relief})
 const body=new T.MeshStandardMaterial({vertexColors:true})
 const steel=new T.MeshStandardMaterial({vertexColors:true,metalness:.32,roughness:.36})
 const bulbs=new T.MeshStandardMaterial({vertexColors:true,emissive:0xffe6ae})
 const parts=new Map(),lights=[]
 function put(g,color,x,y,z,m=body){
  const n=g.attributes.position.count,colors=new Float32Array(n*3),tint=new T.Color(color)
  for(let i=0;i<n;i++)tint.toArray(colors,i*3)
  g.setAttribute('color',new T.BufferAttribute(colors,3))
  if(!parts.has(m))parts.set(m,[])
  parts.get(m).push(g.translate(x,y,z))
 }
 const box=(x,y,z,w,h,d,col,m)=>put(new T.BoxGeometry(w,h,d),col,x,y,z,m)
 const pole=(x,y,z,r,h,col,m)=>put(new T.CylinderGeometry(r,r,h,16),col,x,y,z,m)
 const block=(x,z,w,d,h)=>pillars.push(new T.Box3(new T.Vector3(x-w/2,0,z-d/2),new T.Vector3(x+w/2,h,z+d/2)))
 const white=0xfff9e9,iron=0x414346,silver=0xbfc3bf
 // Keep the original extruded Kai lettering at z=307.95..308.03.
 for(const [y,h,w,d,col] of [[.18,.36,28,1.62,0xc0abab],[1.74,2.76,27.96,1.4,0xffffff]]){
  const g=new T.BoxGeometry(w,h,d),a=g.attributes.position
  for(let i=0;i<a.count;i++){
   if(a.getY(i)>0&&h>1)a.setX(i,a.getX(i)*.971)
   g.attributes.uv.setXY(i,g.attributes.uv.getX(i)*40,g.attributes.uv.getY(i)*h/.69)
  }
  g.computeVertexNormals()
  put(g,col,103.75,y,307.25,stone)
 }
 block(103.75,307.25,28,1.6,3.12)
 box(103.75,2.68,308.08,26.6,.17,.32,0x613a34)
 box(103.75,2.55,307.995,26.55,.09,.08,0x332426)
 for(let i=-10;i<=10;i++)box(103.75+i*1.26,2.565,308.07,1.21,.035,.08,white,bulbs)

 // Match every perimeter brick pillar exported from campus_railings() with warm globe lamps.
 const postCoords=Array.isArray(fencePosts)&&fencePosts.length?fencePosts:(()=>{
  const pts=[]
  for(const [start,end] of [[-32,61.8],[143.2,238]]){
   const bays=Math.ceil((end-start)/4.2)
   for(let j=0;j<=bays;j++)pts.push([start+(end-start)*j/bays,315.5])
  }
  return pts
 })()
 for(const [x,z] of postCoords){
  pole(x,2.415,z,.105,.14,0x594a37)
  put(new T.SphereGeometry(.18,10,8),0xffdb83,x,2.63,z,bulbs)
 }
 // Bridge returns and bank follow the canal offsets used by the walking mask.
 const grey=0xaca99d,cap=0xc1bdaf
 function rail(x,z,u,v){
  const angle=-Math.atan2(v-z,u-x),len=Math.hypot(u-x,v-z),count=Math.round(len/2.24),step=len/count
  function piece(s,y,w,h,d,col,m){
   put(new T.BoxGeometry(w,h,d).rotateY(angle),col,x+s*Math.cos(angle),y,z-s*Math.sin(angle),m)
  }
  piece(len/2,.13,len,.18,.27,grey)
  piece(len/2,1.03,len,.105,.17,cap)
  for(let j=0;j<count;j++){
   const s=j*step
   piece(s,.67,.2,1.24,.2,grey)
   piece(s,1.16,.225,.06,.225,cap)
   piece(s,1.31,.24,.08,.24,cap)
   piece(s+step/2,.485,step-.2,.53,.115,0xffffff,carved)
   piece(s+step/2,.86,.11,.24,.12,grey)
   piece(s+step/2,.94,.23,.075,.14,cap)
  }
 }
 const bank=[[-135.32,337.95],[-109.3,333.94],[-54.58,325],[-31.95,324.5],[62.36,324.5],[62.36,315.6]]
 for(let i=1;i<bank.length;i++)rail(...bank[i-1],...bank[i])
 rail(142.64,315.6,142.64,324.5)
 rail(142.64,324.5,239,324.5)
 block(191,324.5,96.8,.25,1.35)
 box(62.36,.67,315.65,.2,1.24,.2,grey)
 box(62.36,1.31,315.65,.24,.08,.24,cap)
 box(239,.67,324.5,.2,1.24,.2,grey)
 for(const x of [62.36,142.64]){
  block(x,320,.25,9,1.35)
  const side=x<100?1:-1
  const ring=new T.TorusGeometry(.335,.065,8,36)
  for(let j=0;j<4;j++){
   const band=new T.TorusGeometry(.335,.071,8,4,.19)
   put(band.rotateZ(Math.PI/4+j*Math.PI/2).rotateY(Math.PI/2),white,x+side*.18,.72,318.93)
  }
  put(ring.rotateY(Math.PI/2),0xe8391d,x+side*.18,.72,318.93)
  pole(x+side*.85,.12,325,.23,.16,grey)
  put(new T.SphereGeometry(.235,16,10),cap,x+side*.85,.37,325)
  block(x+side*.85,325,.45,.45,.61)
 }
 // Stepped limestone surrounds with paired wrought-iron scrolls.
 for(const east of [false,true]){
  const dx=east?11.8:11.5,dz=east?7.5:-5,angle=-Math.atan2(dz,dx)
  const count=east?5:4
  for(let i=0;i<count;i++){
   const t=(i+.5)/count
   const x=(east?131.2:62)+t*dx,z=(east?308:315.5)+t*dz
   function inset(g,col,u,y,depth){
    put(g.translate(u,y,depth).rotateY(angle),col,x,0,z)
   }
   inset(new T.BoxGeometry(.91,1.04,.07),0x2d2920,0,1.43,.29)
   for(const side of [-1,1]){
    inset(new T.BoxGeometry(.075,.86,.085),white,side*.47,1.43,.34)
    inset(new T.BoxGeometry(.79,.075,.085),white,0,1.43+side*.55,.34)
    for(const dir of [-1,1]){
     inset(new T.BoxGeometry(.18,.075,.085),white,side*.417,1.43+dir*.417,.34)
     inset(new T.BoxGeometry(.075,.17,.085),white,side*.36,1.43+dir*.48,.34)
     inset(new T.TorusGeometry(.175,.014,4,18),0xb29454,side*.18,1.43+dir*.2,.35)
    }
   }
   inset(new T.BoxGeometry(.022,1,.025),0xcba564,0,1.43,.35)
  }
 }
 const warning=finish([246,201,45],8,c=>{
  c.strokeStyle='#8e2817';c.lineWidth=10;c.strokeRect(15,15,482,482)
  c.fillStyle='#8e2817';c.font='bold 101px sans-serif';c.textAlign='center'
  ;['水深危险','注意安全','禁止攀爬'].forEach((s,i)=>c.fillText(s,256,138+i*153))
 })
 const sign=new T.MeshStandardMaterial({map:warning,vertexColors:true})
 for(const [x,a] of [[62.36,1],[142.64,-1]]){
  box(x,1.49,321.15,.04,.98,.045,iron)
  put(new T.BoxGeometry(.49,.59,.045).rotateY(a*Math.PI/2),white,x+a*.035,1.79,321.15,sign)
 }
 // Recessed covers and the narrow reflective bands on the existing bollards.
 for(const x of [68,96,112,137]){
  pole(x,.047,327,.41,.014,iron)
  pole(x,.056,327,.365,.008,0x625e56)
  for(let k=-4;k<=4;k++)box(x,.063,327+k*.072,2*Math.sqrt(.112-k*k*.0052),.008,.02,iron)
  box(x,.05,331,.88,.016,.42,iron)
  for(let k=-6;k<=6;k++)box(x+k*.061,.062,331,.028,.01,.39,0x797875)
 }
 for(let x=65;x<=141;x+=2){
  if((x>73&&x<90)||(x>118&&x<130))continue
  pole(x,.35,329,.153,.62,silver,steel)
  pole(x,.788,329,.153,.06,silver,steel)
  block(x,329,.31,.31,.85)
 }
 for(const x of [65,140])for(let k=0;k<4;k++)box(x,.049,317+k*2.7,.10,.015,1.9,0xe0dacb)

 // Four projector heads on each crown and swan-neck street lights.
 for(const x of [66.3,137.1]){
  const z=x<100?314.6:312.96
  lights.push([x,z,11])
  block(x,z,.36,.36,11)
  pole(x,.28,z,.21,.48,grey)
  put(new T.CylinderGeometry(.059,.114,10.6,12),white,x,5.75,z,steel)
  put(new T.TorusGeometry(.86,.036,6,24).rotateX(Math.PI/2),silver,x,10.92,z,steel)
  for(let i=0;i<4;i++){
   const a=i*Math.PI/2,dx=Math.sin(a),dz=Math.cos(a)
   put(new T.BoxGeometry(.052,.06,.9).rotateY(a),silver,x+dx*.45,10.91,z+dz*.45,steel)
   put(new T.BoxGeometry(.44,.15,.46).rotateX(.48).rotateY(a),iron,x+dx*.89,11.04,z+dz*.89)
   put(new T.BoxGeometry(.39,.04,.41).rotateX(.48).rotateY(a),white,x+dx*.85,10.955,z+dz*.85,bulbs)
  }
 }
 for(const x of [54,148]){
  lights.push([x,332.93,8.31])
  block(x,330,.25,.25,8.5)
  pole(x,4.3,330,.082,8.5,white,steel)
  put(new T.TorusGeometry(.73,.035,6,18,Math.PI).rotateZ(-Math.PI/2).rotateY(-Math.PI/2),white,x,7.33,330,steel)
  put(new T.BoxGeometry(.09,.085,2.85).rotateX(-.115),white,x,8.22,331.4,steel)
  box(x,8.39,332.93,.37,.12,.95,iron)
  box(x,8.31,332.93,.32,.055,.88,white,bulbs)
 }
 for(const [mat,list] of parts){
  const mesh=new T.Mesh(mergeGeometries(list),mat)
  mesh.receiveShadow=true
  mesh.castShadow=mat!==bulbs
  scene.add(mesh)
 }
 return {lights,setTheme(i){
  bulbs.emissiveIntensity=[0,.65,2][i]
  stone.emissive.set(0x391c12)
  stone.emissiveIntensity=[0,.27,.78][i]
 }}
}
