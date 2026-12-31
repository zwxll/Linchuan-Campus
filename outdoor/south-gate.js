import {studentHead,batchRigidParts} from './avatar.js'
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
  const dx=east?11.8:10.0,dz=east?7.5:-5.4,angle=-Math.atan2(dz,dx)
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
 for(const x of [65,140])for(let k=x===65?1:0;k<4;k++)box(x,.049,317+k*2.7,.10,.015,1.9,0xe0dacb)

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
 const tex=(w,h,draw)=>{
  const c=document.createElement('canvas');c.width=w;c.height=h
  draw(c.getContext('2d'),w,h)
  const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=4;return t
 }
 // Two steps and a furled umbrella between the west balustrade and the floodlight.
 {
  const x=64.08,z=316.45,yaw=.49,base=0x25252a
  const local=(g,c,u,h,v,m)=>put(g.rotateY(yaw),c,x+u*Math.cos(yaw)+v*Math.sin(yaw),h,z-u*Math.sin(yaw)+v*Math.cos(yaw),m)
  for(const [w,d,h] of [[1.78,1.48,.04],[1.41,1.13,.226]]){
   local(new T.BoxGeometry(w,.17,d),base,0,h+.085,0)
   local(new T.BoxGeometry(w+.018,.016,d+.018),0x605e59,0,h+.178,0)
  }
  block(x,z,2.12,2.02,.42)
  const label=new T.MeshBasicMaterial({map:tex(512,112,(ctx,w,h)=>{
   ctx.fillStyle='#18191f';ctx.fillRect(0,0,w,h)
   ctx.fillStyle='white';ctx.font='bold 94px "Microsoft YaHei",sans-serif'
   ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText('护 学 岗',w/2,h/2)
  })})
  const plaque=new T.Mesh(new T.PlaneGeometry(.7,.152),label)
  plaque.name='南门护学岗';plaque.rotation.y=yaw
  plaque.position.set(x+.569*Math.sin(yaw),.311,z+.569*Math.cos(yaw));scene.add(plaque)
  const stem=(r,h,y,c)=>local(new T.CylinderGeometry(r,r,h,20),c,-.485,y,-.31)
  stem(.17,.065,.444,iron);stem(.062,.12,.532,silver);stem(.026,2.42,1.79,silver)
  block(x-.575,z-.045,.35,.35,3.05)
  const cloth=new T.CylinderGeometry(.076,.169,1.93,32,8,true)
  const p=cloth.attributes.position
  for(let i=0;i<p.count;i++){
   const y=p.getY(i),k=(i%33)%2?.83:1.12
   const f=k*(1-.31*Math.exp(-((y+.42)**2)/.024))
   p.setXYZ(i,p.getX(i)*f,y+(y<-.94?.055*Math.cos(i%33*Math.PI/2):0),p.getZ(i)*f)
  }
  cloth.computeVertexNormals()
  local(cloth,0x1e2a49,-.485,2.038,-.31)
  stem(.117,.075,1.62,0x111932)
  local(new T.SphereGeometry(.082,16,8),0x1e2a49,-.485,3,-.31)
 }
 for(const [mat,list] of parts){
  const mesh=new T.Mesh(mergeGeometries(list),mat)
  mesh.receiveShadow=true
  mesh.castShadow=mat!==bulbs
  scene.add(mesh)
 }

 // --- Guardhouse transparent glass, interior furnishings & 4 security guards ---
 const boothGroup=new T.Group();boothGroup.name='南门警务室 · 室内与保安'
 const boothMat=new T.MeshStandardMaterial({color:0xffffff,emissive:0x242628,emissiveIntensity:1,roughness:.78})
 const boothLed=new T.MeshStandardMaterial({color:0xffffff,emissive:0xf4f8ff,emissiveIntensity:.85,roughness:.25})
 const glassMat=new T.MeshStandardMaterial({color:0xbce0f2,transparent:true,opacity:.22,roughness:.08,metalness:.18,depthWrite:false,side:T.DoubleSide})
 const bBox=(w,h,d,col,x,y,z,ry=0,mat=boothMat)=>{
  const m=new T.Mesh(new T.BoxGeometry(w,h,d),mat===boothMat?new T.MeshStandardMaterial({color:col,emissive:0x242628,emissiveIntensity:.75,roughness:.72}):mat)
  m.position.set(x,y,z);m.rotation.y=ry;m.receiveShadow=true;boothGroup.add(m);return m
 }
 const bCyl=(rt,rb,h,col,x,y,z,seg=12,mat)=>{
  const m=new T.Mesh(new T.CylinderGeometry(rt,rb,h,seg),mat||new T.MeshStandardMaterial({color:col,emissive:0x242628,emissiveIntensity:.65,roughness:.62}))
  m.position.set(x,y,z);boothGroup.add(m);return m
 }
 // Tiled ceramic floor + baseboard trim.
 const tileMap=tex(256,256,(c,w,h)=>{
  c.fillStyle='#e5e1d8';c.fillRect(0,0,w,h)
  c.strokeStyle='#c7c2b8';c.lineWidth=3
  for(let k=0;k<=w;k+=64){c.beginPath();c.moveTo(k,0);c.lineTo(k,h);c.stroke();c.beginPath();c.moveTo(0,k);c.lineTo(w,k);c.stroke()}
 })
 tileMap.wrapS=tileMap.wrapT=T.RepeatWrapping;tileMap.repeat.set(3,4)
 const floorM=new T.Mesh(new T.PlaneGeometry(4.36,6.06).rotateX(-Math.PI/2),new T.MeshStandardMaterial({map:tileMap,emissive:0x2a2926,emissiveIntensity:.55,roughness:.48}))
 floorM.position.set(74.40,.148,307.25);floorM.receiveShadow=true;boothGroup.add(floorM)
 bBox(4.36,.10,.03,0x585e66,74.40,.19,304.235)
 bBox(4.36,.10,.03,0x585e66,74.40,.19,310.265)
 bBox(.03,.10,6.06,0x585e66,72.235,.19,307.25)
 // Ceiling LED panel.
 bBox(1.20,.04,.65,0xffffff,74.40,3.01,307.50,0,boothLed)
 // L-shaped duty desk (oak top + white pedestals).
 bBox(.82,.04,3.10,0xcfa878,76.13,.90,308.15)
 bBox(.74,.74,.05,0xe6e7e4,76.13,.51,306.66)
 bBox(.74,.74,.45,0xe6e7e4,76.13,.51,309.42)
 bBox(.04,.70,2.72,0xdcded9,76.48,.51,308.05)
 bBox(2.57,.04,.77,0xcfa878,74.435,.90,309.835)
 bBox(.42,.74,.70,0xe6e7e4,73.38,.51,309.835)
 bBox(2.10,.70,.04,0xdcded9,74.64,.51,310.17)
 // Glowing dual CCTV surveillance monitors.
 const cctvMap=tex(256,160,(c,w,h)=>{
  c.fillStyle='#0c1a28';c.fillRect(0,0,w,h)
  const cols=[['#2b4a5e','#486d53'],['#3a4e68','#5b5246']]
  for(let r=0;r<2;r++)for(let k=0;k<2;k++){
   const x=6+k*124,y=6+r*76
   c.fillStyle=cols[r][k];c.fillRect(x,y,118,70)
   c.strokeStyle='#7cc8ff';c.lineWidth=1.5;c.strokeRect(x,y,118,70)
   c.fillStyle='#00000088';c.fillRect(x,y,54,15)
   c.fillStyle='#e0f4ff';c.font='bold 10px sans-serif';c.fillText(`CAM 0${r*2+k+1}`,x+6,y+11)
   c.fillStyle='#8cf5b0';c.beginPath();c.arc(x+108,y+10,3,0,7);c.fill()
  }
  c.fillStyle='#8cd6ff';c.font='9px monospace';c.fillText('2026-12-27  12:30:05',8,155)
 })
 const scrMat=new T.MeshStandardMaterial({map:cctvMap,emissiveMap:cctvMap,emissive:0xffffff,emissiveIntensity:.85,roughness:.2})
 const addMon=(x,z,ry)=>{
  bBox(.18,.02,.14,0x25282c,x,.93,z,ry)
  bBox(.04,.16,.04,0x25282c,x,1.02,z,ry)
  bBox(.56,.34,.035,0x1d2024,x,1.16,z,ry)
  const sc=new T.Mesh(new T.PlaneGeometry(.51,.29),scrMat)
  sc.position.set(x+Math.sin(ry)*.021,1.16,z+Math.cos(ry)*.021);sc.rotation.y=ry;boothGroup.add(sc)
 }
 addMon(76.12,307.40,-Math.PI/2+.50)
 addMon(75.38,309.72,Math.PI-.55)
 // Keyboard, mouse, visitor register logbook, pen cup & intercom.
 bBox(.16,.02,.42,0x26292e,75.88,.93,308.12)
 bBox(.06,.02,.09,0x26292e,75.88,.93,308.45)
 bBox(.32,.025,.24,0xf4f0e4,76.30,.932,308.35,.12)
 bBox(.28,.006,.20,0x43689a,76.30,.947,308.35,.12)
 bCyl(.04,.036,.10,0x2b5080,76.22,.97,309.10,10)
 bBox(.18,.09,.15,0x2c3036,75.95,.965,309.15,.2)
 // Swivel office chair.
 bCyl(.28,.28,.03,0x26292e,75.15,.18,308.25,10)
 bCyl(.03,.03,.30,0x444950,75.15,.34,308.25,8)
 bBox(.46,.07,.46,0x22262b,75.15,.50,308.25)
 bBox(.07,.54,.44,0x22262b,74.93,.80,308.25)
 // North back wall: gear locker, water dispenser, duty board & wall clock.
 bBox(1.10,1.90,.50,0x9ca4ad,72.95,1.09,304.52)
 bBox(.02,1.80,.02,0x555c63,72.95,1.09,304.775)
 bBox(.04,.16,.03,0x40454a,72.86,1.09,304.79)
 bBox(.04,.16,.03,0x40454a,73.04,1.09,304.79)
 bBox(.34,1.00,.34,0xf1f3f5,73.98,.64,304.52)
 bBox(.22,.20,.04,0x2a3138,73.98,.86,304.69)
 bCyl(.135,.14,.44,0x6db9e8,73.98,1.36,304.52,14,new T.MeshStandardMaterial({color:0x6db9e8,transparent:true,opacity:.72,roughness:.18}))
 bCyl(.045,.045,.08,0x2c6eb5,73.98,1.16,304.52,10)
 const boardMap=tex(512,320,(c,w,h)=>{
  c.fillStyle='#f8f9fa';c.fillRect(0,0,w,h)
  c.fillStyle='#16356b';c.fillRect(0,0,w,64)
  c.fillStyle='#ffffff';c.font='bold 34px "Microsoft YaHei",sans-serif';c.textAlign='center'
  c.fillText('校园安保值班制度',w/2,44)
  c.fillStyle='#1f2933';c.font='20px "Microsoft YaHei",sans-serif';c.textAlign='left'
  ;['一、严格执行门卫值班登记制度','二、外来人员凭证件核验后入校','三、严禁携带危险物品进入校园','四、保持通讯畅通，定时巡查校园','五、值班电话：0794-821xxxx'].forEach((s,i)=>c.fillText(s,28,112+i*40))
  c.strokeStyle='#16356b';c.lineWidth=8;c.strokeRect(4,4,w-8,h-8)
 })
 const dutyBoard=new T.Mesh(new T.PlaneGeometry(1.45,.95),new T.MeshStandardMaterial({map:boardMap,emissiveMap:boardMap,emissive:0xffffff,emissiveIntensity:.25,roughness:.6}))
 dutyBoard.position.set(74.75,1.92,304.27);boothGroup.add(dutyBoard)
 const clockMap=tex(128,128,(c,w,h)=>{
  c.fillStyle='#24354f';c.beginPath();c.arc(64,64,60,0,7);c.fill()
  c.fillStyle='#fffdf8';c.beginPath();c.arc(64,64,52,0,7);c.fill()
  c.strokeStyle='#222';c.lineWidth=4;for(let i=0;i<12;i++){const a=i*Math.PI/6;c.beginPath();c.moveTo(64+40*Math.sin(a),64-40*Math.cos(a));c.lineTo(64+48*Math.sin(a),64-48*Math.cos(a));c.stroke()}
  c.lineWidth=5;c.beginPath();c.moveTo(64,64);c.lineTo(64,34);c.stroke()
  c.lineWidth=3.5;c.beginPath();c.moveTo(64,64);c.lineTo(86,64);c.stroke()
 })
 const wClock=new T.Mesh(new T.CircleGeometry(.22,20),new T.MeshStandardMaterial({map:clockMap,emissive:0x222222,emissiveIntensity:.5}))
 wClock.position.set(75.85,2.38,304.27);boothGroup.add(wClock)
 // West interior wall: fire extinguisher, 2 traffic cones & riot shield/fork rack.
 bCyl(.085,.085,.50,0xc92a2a,72.48,.39,309.75,12)
 bCyl(.03,.04,.08,0x222528,72.48,.68,309.75,8)
 for(const cz of [308.9,309.3]){
  bBox(.28,.03,.28,0xd95f1e,72.55,.155,cz)
  bCyl(.025,.10,.46,0xf26419,72.55,.40,cz,10)
  bCyl(.052,.072,.08,0xf8f9fa,72.55,.42,cz,10)
 }
 bBox(.06,.08,.90,0x4a525c,72.32,1.55,305.80)
 const shield=new T.Mesh(new T.BoxGeometry(.03,.92,.54),new T.MeshStandardMaterial({color:0xa8d4f0,transparent:true,opacity:.48,roughness:.2}))
 shield.position.set(72.38,1.10,305.58);boothGroup.add(shield)
 bBox(.035,.10,.46,0x1d2228,72.40,1.25,305.58)
 bCyl(.016,.016,1.65,0xcfd6de,72.38,1.02,306.10,8)
 bBox(.03,.04,.24,0xcfd6de,72.38,1.86,306.10)
 for(const dz of [-.11,.11])bBox(.03,.20,.03,0xcfd6de,72.38,1.95,306.10+dz)
 // Exterior notice plaque above east service window ('进出校门  请自觉登记').
 const plaqueMap=tex(512,128,(c,w,h)=>{
  c.fillStyle='#ffffff';c.fillRect(0,0,w,h)
  c.strokeStyle='#b82924';c.lineWidth=10;c.strokeRect(5,5,w-10,h-10)
  c.fillStyle='#b82924';c.font='bold 42px "Microsoft YaHei",sans-serif';c.textAlign='center';c.textBaseline='middle'
  c.fillText('进出校门  请自觉登记',w/2,h/2+2)
 })
 const plaque=new T.Mesh(new T.PlaneGeometry(1.52,.34),new T.MeshStandardMaterial({map:plaqueMap,roughness:.45}))
 plaque.rotation.y=Math.PI/2;plaque.position.set(76.925,2.725,308.1);boothGroup.add(plaque)
 // Transparent glass panes & slim sliding sash rails.
 const pane=(w,h,x,y,z,ry=0)=>{
  const m=new T.Mesh(new T.PlaneGeometry(w,h),glassMat)
  m.position.set(x,y,z);m.rotation.y=ry;m.renderOrder=2;boothGroup.add(m)
 }
 pane(3.00,1.30,74.40,1.83,310.42,0)
 pane(1.20,1.27,76.70,1.815,307.30,Math.PI/2)
 pane(1.20,1.27,76.70,1.815,308.90,Math.PI/2)
 pane(1.80,1.17,72.10,1.835,307.60,Math.PI/2)
 for(const sz of [307.90,308.30])bBox(.045,1.27,.035,0xf2f4f7,76.70,1.815,sz)
 // One rigid leaf swings inward from the booth jamb. North is -Z.
 const door=new T.Group(),width=2.62
 door.name='南门内开小门'
 door.position.set(76.94,0,308)
 const steelFrame=new T.MeshStandardMaterial({color:0x424b4b,roughness:.42,metalness:.46})
 const bars=[]
 for(const x of [.035,width-.035])bars.push(new T.BoxGeometry(.07,1.52,.07).translate(x,.93,0))
 for(const y of [.245,1.65])bars.push(new T.BoxGeometry(width-.14,.08,.07).translate(width/2,y,0))
 for(let j=1;j<19;j++)bars.push(new T.CylinderGeometry(.016,.016,1.33,12).translate(.07+j*(width-.14)/19,.945,0))
 for(const side of [-1,1]){
  bars.push(new T.CylinderGeometry(.016,.016,.26,12).translate(width-.144,1,side*.106))
  for(const y of [.88,1.12])bars.push(new T.BoxGeometry(.13,.022,.084).translate(width-.104,y,side*.068))
 }
 door.add(new T.Mesh(mergeGeometries(bars),steelFrame))
 door.add(bBox(width-.14,.09,.063,0x88232a,width/2,.17,0))
 for(const y of [.36,1.48]){
  bBox(.14,.085,.075,0x414949,76.88,y,308)
  bCyl(.049,.049,.16,0x414949,76.94,y,308)
 }
 scene.add(door)
 let progress=0,admitted=false,exiting=false
 function hitsDoor(x,y,z,angle=door.rotation.y){
  if(y>1.69||x<76.5||x>80||z<304.9||z>308.42)return false
  const dx=x-door.position.x,dz=z-door.position.z,c=Math.cos(angle),s=Math.sin(angle)
  const along=T.MathUtils.clamp(dx*c-dz*s,0,width)
  return (dx-along*c)**2+(dz+along*s)**2<.36**2
 }
 function swingDoor(dt,player){
  if(!player||Math.hypot(player.x-78.6,player.z-308)>5||(exiting?player.z>310.8:player.z<304.8))admitted=false
  const next=T.MathUtils.clamp(progress+(admitted?1:-1)*dt/1.55,0,1)
  if(next===progress)return
  const angle=T.MathUtils.smoothstep(next,0,1)*Math.PI/2
  if(player&&hitsDoor(player.x,player.y,player.z,angle)){
   if(!admitted)admitted=true
   return
  }
  progress=next
  door.rotation.y=angle
 }

 scene.add(boothGroup)

 // 4 Security Guards (1 seated duty inside, 3 standing at gate entrances).
 const gShade=tex(64,64,(c)=>{
  const g=c.createRadialGradient(32,32,0,32,32,32)
  g.addColorStop(0,'#18132599');g.addColorStop(1,'#18132500');c.fillStyle=g;c.fillRect(0,0,64,64)
 })
 const gShadeMat=new T.MeshBasicMaterial({map:gShade,transparent:true,depthWrite:false})
 const gMats=new Map(),gBox=new T.BoxGeometry(1,1,1),gSph=new T.SphereGeometry(1,14,10),gCyl=new T.CylinderGeometry(1,1,1,10)
 const gMat=(c,r=.72)=>{const k=c+'|'+r;if(!gMats.has(k))gMats.set(k,new T.MeshStandardMaterial({color:c,roughness:r}));return gMats.get(k)}
 const guardAnims=[],guards=[]
 function makeGuard(x,y,z,yaw,{seated=false,vest=false,phase=0,canTalk=false}={}){
  const root=new T.Group();root.position.set(x,y,z);root.rotation.y=yaw
  const add=(p,geo,c,px,py,pz,sx,sy,sz,r=.72)=>{
   const m=new T.Mesh(geo,gMat(c,r));m.position.set(px,py,pz);m.scale.set(sx,sy,sz);m.castShadow=!seated;m.receiveShadow=true;p.add(m);return m
  }
  const navy=0x182234,shirt=vest?0x1c2f4f:0x5c8ec4,skin=0xebb892,dark=0x181a1e,goldC=0xe6b84c,lime=0xd4e83a,band=0xc92a2a
  const hip=seated?.50:.91
  const chest=new T.Group();chest.position.set(0,hip,0);root.add(chest)
  // Tailored uniform, waist belt and collar.
  const shape=(color,rings,depth)=>{
   const geo=new T.LatheGeometry(rings.map(([h,r])=>new T.Vector2(r,h)),28)
   add(chest,geo,color,0,0,0,1,1,depth)
  }
  add(chest,gSph,navy,0,.015,0,.183,.108,.122)
  shape(shirt,[[.06,.17],[.14,.18],[.21,.173],[.36,.202],[.45,.215],[.493,.189],[.533,.083],[.533,0]],.65)
  shape(dark,[[.065,.182],[.12,.185]],.68)
  add(chest,gBox,0xcfd6de,0,.093,-.127,.065,.044,.012,.3)
  add(chest,gBox,dark,.176,.12,-.055,.052,.115,.07)
  add(chest,gCyl,skin,0,.554,0,.058,.132,.06)
  if(vest){
   shape(lime,[[.126,.187],[.35,.211],[.456,.221],[.506,.14]],.68)
   for(const [h,r] of [[.2,.199],[.37,.215]])shape(0xeef2f5,[[h,r],[h+.035,r+.004]],.69)
  }else{
   add(chest,gBox,navy,0,.37,-.14,.038,.23,.016).rotation.x=-.066
   add(chest,gSph,navy,0,.488,-.13,.026,.032,.022)
  }
  for(const s of [-1,1]){
   add(chest,gBox,0x93b9dc,s*.045,.494,-.098,.058,.071,.013).rotation.set(.48,-s*.28,-s*.58)
   add(chest,gBox,navy,s*.158,.504,0,.084,.016,.069).rotation.z=-s*.27
   add(chest,gBox,goldC,s*.164,.514,0,.012,.008,.065).rotation.z=-s*.27
   if(!vest){
    add(chest,gBox,0x507eaa,s*.097,.317,-.112,.083,.084,.012).rotation.y=-s*.34
    add(chest,gBox,0x80a9cb,s*.097,.354,-.12,.088,.021,.013).rotation.y=-s*.34
    add(chest,gBox,navy,s*.097,.395,-.124,.072,.025,.012).rotation.y=-s*.34
   }
  }
  add(chest,gSph,goldC,-.092,.397,-.136,.017,.018,.007,.35)
  // Arms.
  for(const s of [-1,1]){
   const arm=new T.Group();arm.position.set(s*.207,.44,0);chest.add(arm)
   if(seated){
    arm.rotation.x=.55
    add(arm,gCyl,shirt,0,-.15,0,.052,.28,.052)
    add(arm,gSph,skin,0,-.29,-.02,.042,.042,.042)
   }else{
    arm.rotation.z=s*.105
    add(arm,gSph,shirt,0,0,0,.069,.064,.075)
    add(arm,new T.CylinderGeometry(.071,.055,.30,16),shirt,0,-.146,0,1,1,1)
    if(s===-1)add(arm,gCyl,band,0,-.132,0,.068,.068,.068)
    add(arm,gSph,shirt,0,-.298,0,.056,.058,.056)
    add(arm,new T.CylinderGeometry(.056,.038,.244,16),shirt,0,-.414,-.027,1,1,1).rotation.x=.23
    add(arm,gCyl,navy,0,-.535,-.055,.041,.031,.041).rotation.x=.23
    add(arm,gSph,skin,0,-.582,-.064,.031,.059,.044)
    add(arm,gSph,skin,-s*.019,-.589,-.097,.015,.041,.016)
    for(let j=0;j<4;j++)add(arm,gSph,skin,0,-.63,-.095+j*.02,.013,.041-j*.002,.011)
   }
  }
  // Legs & boots.
  for(const s of [-1,1]){
   if(seated){
    add(root,gCyl,navy,s*.10,hip-.02,-.20,.068,.38,.068).rotation.x=Math.PI/2
    add(root,gCyl,navy,s*.10,.26,-.36,.058,.40,.058)
    add(root,gBox,dark,s*.10,.06,-.42,.10,.09,.22,.42)
   }else{
    add(root,new T.CylinderGeometry(.085,.069,.47,16),navy,s*.10,.666,0,1,1,1)
    add(root,new T.CylinderGeometry(.07,.057,.397,16),navy,s*.10,.254,0,1,1,1)
    add(root,gSph,dark,s*.10,.056,-.052,.074,.058,.144,.42)
   }
  }
  const {head,lids}=studentHead(false,0,null,false,true)
  head.scale.set(.64,.645,.661)
  head.position.set(0,.682,-.018)
  chest.add(head)
  add(head,gCyl,navy,0,.115,0,.193,.103,.202)
  add(head,gSph,0x243450,0,.172,-.01,.222,.062,.229)
  add(head,gCyl,goldC,0,.086,0,.196,.01,.205,.35)
  add(head,gSph,dark,0,.061,-.185,.156,.013,.113,.26).rotation.x=-.12
  add(head,gSph,goldC,0,.128,-.21,.034,.038,.01,.28)
  add(head,gSph,navy,0,.13,-.217,.02,.023,.007)
  batchRigidParts(head);batchRigidParts(lids);batchRigidParts(chest)
  if(!seated){
   const sh=new T.Mesh(new T.PlaneGeometry(.76,.76).rotateX(-Math.PI/2),gShadeMat)
   sh.position.set(0,.012,0);root.add(sh)
   block(x,z,.55,.55,1.8)
  }
  scene.add(root)
  const guard=canTalk&&{
   // Talk through the campus-side service window, even when the desk hides the officer.
   position:seated?new T.Vector3(76.82,y,307.08):root.position,
   height:seated?1.35:1.58,name:seated?'值班保安':'南门保安',topic:seated?'exitGate':'gate',
   inReach(p){return seated?p.z<308&&p.x>76.8:p.z>=308},
   openDoor(){exiting=seated;admitted=true}
  }
  if(guard)guards.push(guard)
  guardAnims.push({head,lids,chest,hip,phase,guard})
 }
 makeGuard(75.20,.14,308.25,-Math.PI/2-.10,{seated:true,vest:false,phase:0,canTalk:true})
 makeGuard(78.95,.08,309.55,Math.PI+.22,{seated:false,vest:false,phase:1.7,canTalk:true})
 makeGuard(90.6,.04,309.3,Math.PI-.28,{seated:false,vest:true,phase:3.1})
 makeGuard(116.9,.04,309.3,Math.PI+.25,{seated:false,vest:true,phase:4.6})

 return {lights,guards,hitsDoor,update(t,dt,player,active){
  swingDoor(dt,player)
  for(const g of guardAnims){
   const talking=g.guard&&active===g.guard
   g.head.rotation.y=talking?-.22:Math.sin(t*.42+g.phase)*.16
   g.head.rotation.x=talking?.066*Math.sin(t*4):0
   g.lids.scale.y=1-.96*Math.max(0,Math.cos(t*1.55+g.phase))**180
   g.chest.position.y=g.hip+Math.sin(t*1.6+g.phase)*.005
  }
 },setTheme(i){
  bulbs.emissiveIntensity=[0,.65,2][i]
  boothLed.emissiveIntensity=[.85,1.35,1.9][i]
  boothMat.emissiveIntensity=[.55,.85,1.25][i]
  stone.emissive.set(0x391c12)
  stone.emissiveIntensity=[0,.27,.78][i]
 }}
}
