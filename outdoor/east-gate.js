import * as T from 'three'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'

function tex(w,h,paint,aniso=4){
 const c=document.createElement('canvas')
 c.width=w;c.height=h
 paint(c.getContext('2d'),w,h)
 const m=new T.CanvasTexture(c)
 m.colorSpace=T.SRGBColorSpace
 m.anisotropy=aniso
 return m
}

function brickTex(){
 const t=tex(256,256,ctx=>{
  ctx.fillStyle='#9b5041';ctx.fillRect(0,0,256,256)
  let s=17
  const rnd=()=>{s=(Math.imul(s,1664525)+1013904223)>>>0;return s/4294967296}
  const rows=8,rh=256/rows,cols=4,cw=256/cols
  for(let r=0;r<rows;r++){
   const ox=(r%2)*cw/2
   for(let c=-1;c<=cols;c++){
    const v=Math.round((rnd()-.5)*22)
    ctx.fillStyle=`rgb(${156+v},${80+Math.round(v*.6)},${65+Math.round(v*.5)})`
    ctx.fillRect(c*cw+ox+2,r*rh+2,cw-4,rh-4)
   }
  }
  ctx.fillStyle='rgba(225,212,200,0.28)'
  for(let r=0;r<rows;r++)ctx.fillRect(0,r*rh,256,2)
 })
 t.wrapS=t.wrapT=T.RepeatWrapping
 return t
}

function fasciaSignTex(){
 return tex(2048,256,(ctx,w,h)=>{
  ctx.fillStyle='#1a3b6a';ctx.fillRect(0,0,w,h)
  const grad=ctx.createLinearGradient(0,0,0,h)
  grad.addColorStop(0,'rgba(255,255,255,0.08)')
  grad.addColorStop(0.5,'rgba(0,0,0,0)')
  grad.addColorStop(1,'rgba(0,0,0,0.18)')
  ctx.fillStyle=grad;ctx.fillRect(0,0,w,h)
  ctx.fillStyle='#dce7f7';ctx.fillRect(0,0,w,10);ctx.fillRect(0,h-12,w,12)
  ctx.fillStyle='#ffffff';ctx.textBaseline='middle'
  ctx.textAlign='left'
  ctx.font='bold 90px "Microsoft YaHei","SimHei",sans-serif'
  ctx.fillText('公安',180,h*0.43)
  ctx.font='bold 50px Arial,sans-serif'
  ctx.fillText('POLICE',170,h*0.79)
  ctx.fillStyle='rgba(255,255,255,0.55)'
  ctx.fillRect(420,42,4,h-84)
  ctx.fillStyle='#f8fbff';ctx.textAlign='left'
  ctx.font='bold 112px "Microsoft YaHei","SimHei",sans-serif'
  ctx.fillText('临川一中东门警务室',475,h*0.52,1380)
 },8)
}

function roundEntrySignTex(){
 return tex(256,256,(ctx,w,h)=>{
  ctx.clearRect(0,0,w,h)
  ctx.beginPath();ctx.arc(128,128,120,0,Math.PI*2);ctx.fillStyle='#ffffff';ctx.fill()
  ctx.beginPath();ctx.arc(128,128,108,0,Math.PI*2);ctx.fillStyle='#1659b0';ctx.fill()
  ctx.fillStyle='#ffffff';ctx.textAlign='center';ctx.textBaseline='middle'
  ctx.font='bold 88px "Microsoft YaHei",sans-serif'
  ctx.fillText('入口',128,132)
 })
}

function rectEntrySignTex(){
 return tex(192,320,(ctx,w,h)=>{
  ctx.fillStyle='#1659b0';ctx.fillRect(0,0,w,h)
  ctx.strokeStyle='#ffffff';ctx.lineWidth=10;ctx.strokeRect(10,10,w-20,h-20)
  ctx.fillStyle='#ffffff';ctx.textAlign='center';ctx.textBaseline='middle'
  ctx.font='bold 42px "Microsoft YaHei",sans-serif'
  ctx.fillText('进',w/2,88);ctx.fillText('校',w/2,150)
  ctx.beginPath();ctx.moveTo(w/2,262);ctx.lineTo(w/2,202);ctx.strokeStyle='#fff';ctx.lineWidth=12;ctx.stroke()
  ctx.beginPath();ctx.moveTo(w/2-28,224);ctx.lineTo(w/2,190);ctx.lineTo(w/2+28,224);ctx.fill()
 })
}

function noEntrySignTex(){
 return tex(256,256,(ctx)=>{
  ctx.clearRect(0,0,256,256)
  ctx.beginPath();ctx.arc(128,128,120,0,Math.PI*2);ctx.fillStyle='#fff';ctx.fill()
  ctx.beginPath();ctx.arc(128,128,108,0,Math.PI*2);ctx.fillStyle='#c92d2d';ctx.fill()
  ctx.fillStyle='#fff';ctx.fillRect(46,104,164,48)
 })
}

function posterTex(title,accent,idx){
 return tex(256,320,(ctx,w,h)=>{
  ctx.fillStyle='#f8f8f5';ctx.fillRect(0,0,w,h)
  ctx.strokeStyle='#d6d3cb';ctx.lineWidth=6;ctx.strokeRect(6,6,w-12,h-12)
  ctx.fillStyle=accent;ctx.fillRect(16,16,w-32,58)
  ctx.fillStyle='#ffffff';ctx.textAlign='center';ctx.textBaseline='middle'
  ctx.font='bold 28px "Microsoft YaHei",sans-serif'
  ctx.fillText(title,w/2,46,w-46)
  ctx.fillStyle='#cfd7e3';ctx.fillRect(24,90,w-48,46)
  ctx.fillStyle=accent;ctx.fillRect(24,90,10,46)
  ctx.fillStyle='#6e747d'
  for(let r=0;r<7;r++){
   const lw=(r%3===2)?w-86:w-52
   ctx.fillRect(26,154+r*20,lw,8)
  }
  ctx.fillStyle='#9aa0a8';ctx.font='18px sans-serif'
  ctx.fillText(`临川一中 · 0${idx+1}`,w/2,296)
 })
}

function easelTex(){
 return tex(256,340,(ctx,w,h)=>{
  ctx.fillStyle='#f4f7fc';ctx.fillRect(0,0,w,h)
  ctx.fillStyle='#1f5ea8';ctx.fillRect(0,0,w,58)
  ctx.fillStyle='#fff';ctx.textAlign='center';ctx.textBaseline='middle'
  ctx.font='bold 28px "Microsoft YaHei",sans-serif'
  ctx.fillText('校园安全公示牌',w/2,29)
  ctx.fillStyle='#5c6c82'
  for(let r=0;r<10;r++)ctx.fillRect(24,78+r*21,w-48-(r%3)*26,9)
  ctx.fillStyle='#2c8f5e';ctx.fillRect(0,h-26,w,26)
 })
}

function extrudeWorld(shape,y0,y1,curveSegments=32){
 const g=new T.ExtrudeGeometry(shape,{depth:y1-y0,bevelEnabled:false,curveSegments})
 g.rotateX(-Math.PI/2)
 g.translate(0,y0,0)
 return g
}

function boothShape(cx,cz,R,backZ,extra=0){
 const s=new T.Shape()
 const r=R+extra
 const zN=backZ-extra
 // Coordinates in shape space: (x, -z) so rotateX(-PI/2) yields world (x, y, z)
 s.moveTo(cx-r,-zN)
 s.lineTo(cx+r,-zN)
 s.lineTo(cx+r,-cz)
 // Arc from east (0) through south (+PI/2 in world -> -PI/2 in shape) to west (+PI -> -PI)
 s.absarc(cx,-cz,r,0,-Math.PI,true)
 s.lineTo(cx-r,-zN)
 return s
}

function curvedRibbonGeo(pts,y0,y1){
 const pos=[],uv=[],idx=[]
 let total=0
 const lens=[0]
 for(let i=1;i<pts.length;i++){
  total+=Math.hypot(pts[i][0]-pts[i-1][0],pts[i][1]-pts[i-1][1])
  lens.push(total)
 }
 for(let i=0;i<pts.length;i++){
  const [x,z]=pts[i]
  const u=lens[i]/total
  pos.push(x,y0,z,x,y1,z)
  uv.push(u,0,u,1)
 }
 for(let i=0;i<pts.length-1;i++){
  const a=i*2,b=a+2,c=a+3,d=a+1
  idx.push(a,b,c,a,c,d)
 }
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(pos,3))
 g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
 g.setIndex(idx)
 g.computeVertexNormals()
 return g
}

export function buildEastGate(scene,pillars){
 const group=new T.Group()
 group.name='east_gate_detail'
 const bodyMat=new T.MeshStandardMaterial({vertexColors:true,roughness:.78})
 const metalMat=new T.MeshStandardMaterial({vertexColors:true,metalness:.38,roughness:.38})
 const brickMap=brickTex()
 const brickMat=new T.MeshStandardMaterial({map:brickMap,roughness:.88})
 const buckets=new Map()
 const put=(geo,color,x=0,y=0,z=0,mat=bodyMat)=>{
  const g=geo.index?geo.toNonIndexed():geo
  if(x||y||z)g.translate(x,y,z)
  const n=g.attributes.position.count,col=new Float32Array(n*3),c=new T.Color(color)
  for(let i=0;i<n;i++)c.toArray(col,i*3)
  g.setAttribute('color',new T.BufferAttribute(col,3))
  if(!buckets.has(mat))buckets.set(mat,[])
  buckets.get(mat).push(g)
 }
 const box=(x,y,z,w,h,d,c,m=bodyMat)=>put(new T.BoxGeometry(w,h,d),c,x,y,z,m)
 const cyl=(x,y,z,r,h,c,seg=12,m=metalMat)=>put(new T.CylinderGeometry(r,r,h,seg),c,x,y,z,m)
 const block=(x,z,w,d,h=3.6)=>pillars.push(new T.Box3(new T.Vector3(x-w/2,0,z-d/2),new T.Vector3(x+w/2,h,z+d/2)))
 const brickWall=(x,z,w,d,h)=>{
  const g=new T.BoxGeometry(w,h,d)
  const p=g.attributes.position,u=g.attributes.uv
  for(let i=0;i<p.count;i++){
   const nx=Math.abs(g.attributes.normal.getX(i))
   const horiz=nx>.5?p.getZ(i)+d/2:p.getX(i)+w/2
   u.setXY(i,horiz/1.2,(p.getY(i)+h/2)/1.1)
  }
  const m=new T.Mesh(g,brickMat)
  m.position.set(x,h/2,z);m.castShadow=true;m.receiveShadow=true
  group.add(m)
 }

 // 1. Continuous concrete threshold apron covering the gate/booth zone (receiveShadow only, zero shadow-acne/Z-fighting).
 const apron=new T.Mesh(
  new T.BoxGeometry(11.0,.016,34.8),
  new T.MeshStandardMaterial({color:0xc2c3be,roughness:.88,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1})
 )
 apron.position.set(238.5,.040,34.5);apron.receiveShadow=true;apron.castShadow=false;group.add(apron)
 // North red-brick connector wall joining campus_railings (z=6.0) to police booth (z=17.4).
 brickWall(240.0,11.7,0.48,11.4,2.40)
 box(240.0,2.46,11.7,0.58,0.12,11.5,0x63676c)
 brickWall(240.0,11.7,0.68,0.68,2.54)
 box(240.0,2.60,11.7,0.78,0.12,0.78,0xd6d3cb)
 block(240.0,11.7,0.72,11.5,2.7)

 // 2. Curved white-and-navy police booth (临川一中东门警务室) — smooth Cylinder drum + Box back (no diagonal facet bands!).
 const cx=239.2,cz=22.3,R=3.45,backZ=17.2
 const drumLayer=(y0,y1,extra,col)=>{
  const r=R+extra,h=y1-y0,ym=(y0+y1)/2,zN=backZ-extra,boxD=cz-zN
  const cylG=new T.CylinderGeometry(r,r,h,40,1,false,-Math.PI/2,Math.PI)
  const m=new T.MeshStandardMaterial({color:col,roughness:.78})
  const cm=new T.Mesh(cylG,m);cm.position.set(cx,ym,cz);cm.castShadow=true;cm.receiveShadow=true;group.add(cm)
  const bm=new T.Mesh(new T.BoxGeometry(r*2,h,boxD),m);bm.position.set(cx,ym,(cz+zN)/2);bm.castShadow=true;bm.receiveShadow=true;group.add(bm)
 }
 drumLayer(0,3.25,0,0xf0f1ee)
 drumLayer(0,0.92,.03,0x1e4276)
 drumLayer(0.92,1.03,.035,0xf6f7f4)
 drumLayer(1.03,1.12,.032,0x1e4276)
 // Curved overhanging navy fascia canopy + soffit + white roof lip + parapet rail.
 drumLayer(3.16,3.22,.52,0xc8cdd4)
 drumLayer(3.22,4.02,.55,0x1a3b6a)
 drumLayer(4.02,4.10,.59,0xf3f5f7)
 // Slim top stainless parapet rail around curved front & east wall.
 const railPts=[]
 for(let i=0;i<=24;i++){
  const a=Math.PI*(1-i/24)
  railPts.push([cx+(R+.50)*Math.cos(a),cz+(R+.50)*Math.sin(a)])
 }
 railPts.push([cx+(R+.50),backZ-.44])
 for(let i=0;i<railPts.length;i++){
  const [px,pz]=railPts[i]
  if(i%3===0||i===railPts.length-1)cyl(px,4.22,pz,.025,.24,0xd6dbe0,6)
  if(i<railPts.length-1){
   const [qx,qz]=railPts[i+1]
   const dx=qx-px,dz=qz-pz,len=Math.hypot(dx,dz)
   const bar=new T.BoxGeometry(len,.035,.035)
   bar.rotateY(-Math.atan2(dz,dx))
   put(bar,0xdde2e8,(px+qx)/2,4.34,(pz+qz)/2,metalMat)
  }
 }
 // Curved CanvasTexture fascia sign: reads left-to-right from 才都大道 (+x/+z looking west).
 const signPts=[]
 for(let i=0;i<=28;i++){
  const a=0.56*Math.PI*(1-i/28)
  signPts.push([cx+(R+.565)*Math.cos(a),cz+(R+.565)*Math.sin(a)])
 }
 signPts.push([cx+(R+.565),17.45])
 const signMesh=new T.Mesh(
  curvedRibbonGeo(signPts,3.25,3.99),
  new T.MeshStandardMaterial({map:fasciaSignTex(),roughness:.42,metalness:.08})
 )
 group.add(signMesh)

 // Barred dark-glass service window facing south-east on curved drum.
 const winA=0.38*Math.PI,wx=cx+(R+.02)*Math.cos(winA),wz=cz+(R+.02)*Math.sin(winA)
 const winRot=-winA
 const winFrame=(w,h,d,y,c,ox=0,mat=metalMat)=>{
  const g=new T.BoxGeometry(d,h,w)
  g.translate(ox,0,0)
  g.rotateY(winRot)
  put(g,c,wx,y,wz,mat)
 }
 winFrame(2.05,1.25,.10,1.96,0x273542)
 for(const dy of [-.64,.64])winFrame(2.14,.06,.14,1.96+dy,0xd2d6dc)
 for(let k=-4;k<=4;k++){
  const g=new T.BoxGeometry(.04,1.22,.03)
  g.translate(.07,0,k*.22);g.rotateY(winRot)
  put(g,0xcfd4da,wx,1.96,wz,metalMat)
 }
 for(const dy of [-.28,.12,.48])winFrame(2.02,.03,.04,1.96+dy,0xcfd4da,.07)

 // Silver-grey steel security door on the east straight wall (facing 才都大道).
 box(242.68,1.16,19.4,.12,2.16,1.12,0x858d96,metalMat)
 box(242.73,1.16,19.4,.05,2.02,.96,0x9aa2ab,metalMat)
 box(242.77,1.10,19.72,.06,.14,.05,0x353b42,metalMat)
 box(242.90,.06,19.4,.52,.12,1.32,0xbcbab2)
 // Warm orange-red vertical plaque & small poster on SE east wall.
 box(242.70,2.05,21.25,.05,.62,.42,0xc87a40)
 const wallPoster=new T.Mesh(
  new T.PlaneGeometry(.58,.78),
  new T.MeshStandardMaterial({map:posterTex('警务提示','#1a4c91',0),roughness:.6})
 )
 wallPoster.rotation.y=Math.PI/2
 wallPoster.position.set(242.70,2.0,22.05)
 group.add(wallPoster)

 // Free-standing blue-framed campus notice easel (公示牌) in front of booth SE curve.
 const ex=243.1,ez=23.25
 const easelG=new T.Group()
 easelG.position.set(ex,0,ez);easelG.rotation.y=Math.PI*.42
 const eLeg=new T.MeshStandardMaterial({color:0xb8bfc7,metalness:.5,roughness:.35})
 for(const dx of [-.48,.48]){
  const l=new T.Mesh(new T.CylinderGeometry(.024,.024,1.42,8),eLeg)
  l.position.set(dx,.71,0);easelG.add(l)
  const f=new T.Mesh(new T.BoxGeometry(.06,.05,.46),eLeg)
  f.position.set(dx,.025,0);easelG.add(f)
 }
 const board=new T.Mesh(new T.BoxGeometry(.96,1.24,.05),new T.MeshStandardMaterial({color:0x1f5ea8,roughness:.45}))
 board.position.set(0,.98,0);easelG.add(board)
 const face=new T.Mesh(new T.PlaneGeometry(.88,1.16),new T.MeshStandardMaterial({map:easelTex(),roughness:.5}))
 face.position.set(0,.98,.028);easelG.add(face)
 const faceB=face.clone();faceB.rotation.y=Math.PI;faceB.position.z=-.028;easelG.add(faceB)
 group.add(easelG)
 // Collision block for curved police booth footprint.
 block(cx,21.5,7.0,8.6,4.2)

 // 3. Pedestrian wrought-iron picket gate + tall red-brick gate pillar.
 for(const y of [.22,1.10,1.96])box(240.0,y,27.45,.07,.06,2.95,0x2a2e33,metalMat)
 for(let z=26.15;z<=28.75;z+=.24)box(240.0,1.08,z,.035,1.82,.035,0x2f343a,metalMat)
 // Red-white base bar at bottom of pedestrian gate.
 for(let i=0;i<6;i++)box(240.0,.09,26.22+i*.48,.08,.12,.48,i%2?0xf2f2ee:0xb83128)
 // Tall red-brick gate pillar (z=29.55).
 brickWall(240.1,29.55,1.04,1.04,3.30)
 box(240.1,.18,29.55,1.16,.36,1.16,0xbcb9b1)
 box(240.1,3.38,29.55,1.20,.16,1.20,0xdad7cf)
 block(240.1,29.55,1.12,1.12,3.6)

 // 4. Central wide vehicular driveway (x=240..259.6, z=30.2..50.9).
 // Background electric telescoping gate wings (leave z=35.0..44.8 wide open for walking!).
 for(const [z0,z1] of [[30.2,35.0],[44.8,50.7]]){
  const zc=(z0+z1)/2,span=z1-z0
  for(const y of [.24,.96,1.68])box(240.0,y,zc,.12,.06,span,0x454f5a,metalMat)
  for(let z=z0+.18;z<=z1-.12;z+=.26)box(240.0,.96,z,.045,1.50,.05,0x505b66,metalMat)
  const nb=Math.max(3,Math.round(span/1.1)),bw=span/nb
  for(let i=0;i<nb;i++){
   const a=z0+i*bw,b=a+bw
   const len=Math.hypot(bw,1.34),ang=Math.atan2(1.34,bw)
   for(const s of [-1,1]){
    const g=new T.BoxGeometry(.035,.035,len)
    g.rotateX(s*ang)
    put(g,0x64707d,240.0,.96,(a+b)/2,metalMat)
   }
  }
  box(240.0,.96,z1-.16,.28,1.82,.30,0x2f363d,metalMat)
 }
 // White license-plate/barrier column (道闸机) + yellow/black island + red/white arm.
 for(let i=0;i<4;i++)box(243.65,.11,40.5+i*.32,.68,.22,.32,i%2?0x23262b:0xf0c928)
 box(243.65,.92,41.0,.42,1.42,.36,0xf4f5f2)
 box(243.65,1.30,41.19,.32,.22,.04,0x232a32)
 box(243.65,.92,41.0,.44,.14,.38,0xf0c928)
 for(let i=0;i<9;i++)box(243.65,.96,40.48-i*.52,.06,.11,.52,i%2?0xf6f6f2:0xd4382c)
 block(243.65,41.0,.78,1.35,1.8)

 // Two parallel east-west rows of white steel crowd-control channelizer barriers.
 for(const bz of [33.8,38.2]){
  for(let p=0;p<3;p++){
   const bx0=241.6+p*3.65,bx1=bx0+3.45,bxc=(bx0+bx1)/2
   for(const y of [.22,1.08])box(bxc,y,bz,3.45,.055,.055,0xf2f4f6,metalMat)
   for(let x=bx0+.16;x<=bx1-.10;x+=.24)box(x,.65,bz,.026,.86,.026,0xe8ecef,metalMat)
   for(const exP of [bx0,bx1]){
    box(exP,.58,bz,.06,1.12,.06,0xf2f4f6,metalMat)
    box(exP,.045,bz,.16,.09,.44,0x2b2e33)
   }
  }
 }
 // Blue 入口 traffic sign pole between the two white barrier rows (signs mounted cleanly in front of pole!).
 cyl(252.8,1.58,36.0,.042,3.16,0x9fa6ad,8)
 const mountDoubleSign=(x,y,z,geo,texMap)=>{
  const matFront=new T.MeshStandardMaterial({map:texMap,roughness:.4,side:T.FrontSide})
  const f=new T.Mesh(geo,matFront)
  f.rotation.y=Math.PI/2;f.position.set(x+.058,y,z);group.add(f)
  const b=new T.Mesh(geo,matFront)
  b.rotation.y=-Math.PI/2;b.position.set(x-.058,y,z);group.add(b)
  const plate=new T.Mesh(geo,new T.MeshStandardMaterial({color:0xd0d6dc,roughness:.5}))
  plate.rotation.y=Math.PI/2;plate.position.set(x+.046,y,z);group.add(plate)
  const plateB=plate.clone();plateB.rotation.y=-Math.PI/2;plateB.position.set(x-.046,y,z);group.add(plateB)
 }
 mountDoubleSign(252.8,2.92,36.0,new T.CircleGeometry(.34,24),roundEntrySignTex())
 mountDoubleSign(252.8,2.14,36.0,new T.PlaneGeometry(.44,.70),rectEntrySignTex())

 // Red 禁止驶入 sign pole on south side near wall.
 cyl(241.8,1.32,48.4,.038,2.64,0xa1a8b0,8)
 mountDoubleSign(241.8,2.42,48.4,new T.CircleGeometry(.29,24),noEntrySignTex())

 // Yellow-and-black folding metal saw-horse roadblocks (黄色防撞拒马) aligned N-S parallel to gate/boom barrier (Photo 4).
 for(let r=0;r<3;r++){
  const rx=246.8,rz=42.2+r*1.82
  const frameG=new T.Group();frameG.position.set(rx,0,rz);frameG.rotation.y=Math.PI/2
  const yMat=new T.MeshStandardMaterial({color:0xf2c629,metalness:.25,roughness:.4})
  const bMat=new T.MeshStandardMaterial({color:0x22252a,roughness:.6})
  const top=new T.Mesh(new T.BoxGeometry(1.75,.07,.07),yMat);top.position.y=1.02;frameG.add(top)
  const mid=new T.Mesh(new T.BoxGeometry(1.75,.06,.06),yMat);mid.position.y=.18;frameG.add(mid)
  for(let k=0;k<4;k++){
   const st=new T.Mesh(new T.BoxGeometry(.22,.075,.075),bMat)
   st.position.set(-.62+k*.42,1.02,0);frameG.add(st)
  }
  for(const lx of [-.78,-.26,.26,.78]){
   for(const s of [-1,1]){
    const leg=new T.Mesh(new T.BoxGeometry(.055,.94,.055),yMat)
    leg.position.set(lx,.54,s*.19);leg.rotation.x=s*.36;frameG.add(leg)
   }
  }
  for(const lx of [-.78,.78]){
   const d=new T.Mesh(new T.BoxGeometry(.05,1.02,.05),bMat)
   d.position.set(lx*.48,.58,0);d.rotation.z=lx>0?.65:-.65;frameG.add(d)
  }
  group.add(frameG)
 }

 // Painted white directional entry arrow on concrete driveway pointing WEST (-x).
 box(253.8,.048,42.3,3.8,.012,.24,0xf1f2ed)
 const arrowHead=new T.Shape()
 arrowHead.moveTo(0,0);arrowHead.lineTo(1.15,.58);arrowHead.lineTo(1.15,-.58);arrowHead.closePath()
 put(extrudeWorld(arrowHead,.042,.054,1),0xf1f2ed,250.9,0,42.3)

 // Street-curb silver/yellow-banded anti-collision bollards along 才都大道.
 for(let z=27.5;z<=52.8;z+=1.95){
  cyl(259.6,.31,z,.11,.62,0xd3d8de,12)
  cyl(259.6,.48,z,.114,.12,0xf0c928,12)
  cyl(259.6,.39,z,.114,.05,0x25282c,12)
 }

 // 5. South red-brick flanking wall (z=51.0..63.2) + 4 white-framed campus notice boards.
 brickWall(239.8,57.1,0.56,12.2,2.55)
 box(239.8,2.62,57.1,0.68,0.14,12.4,0x5c6066)
 for(const pz of [51.1,63.0]){
  brickWall(239.8,pz,0.78,0.78,2.68)
  box(239.8,2.75,pz,0.88,0.14,0.88,0xd6d3cb)
 }
 block(239.8,57.1,0.82,12.4,2.8)
 const pTitles=['校园公告','文明规范','安全须知','师德师风']
 const pColors=['#b5362c','#1e549f','#2a7b56','#8f5521']
 for(let i=0;i<4;i++){
  const pz=53.0+i*2.2
  box(240.11,1.48,pz,.06,1.56,1.28,0xf6f6f3)
  const poster=new T.Mesh(
   new T.PlaneGeometry(1.14,1.42),
   new T.MeshStandardMaterial({map:posterTex(pTitles[i],pColors[i],i),roughness:.58})
  )
  poster.rotation.y=Math.PI/2
  poster.position.set(240.15,1.48,pz)
  group.add(poster)
 }

 for(const [mat,list] of buckets){
  const merged=mergeGeometries(list,false)
  const m=new T.Mesh(merged,mat)
  m.castShadow=true;m.receiveShadow=true
  group.add(m)
 }
 scene.add(group)
 return group
}
