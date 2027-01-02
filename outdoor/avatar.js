import * as T from 'three'
import {castActorShadow} from './actor-shadows.js'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'

// Metres, Y up, local forward -Z. Articulation points are in the parent frame.
const V=T.Vector3,up=new V(0,1,0),pi=Math.PI
const black=0x22202a,white=0xfffcf1,metal=0xbcc9d4,ink=0x243044
const gold=0xffcd60,brown=0x886137,green=0x468e31,lime=0xacf020,skin=0xffc499
const mats=new Map(),sphere=new T.SphereGeometry(1,24,16),tube=new T.CylinderGeometry(1,1,1,14)
function add(parent,obj=new T.Group(),x=0,y=0,z=0){
 parent.add(obj);obj.position.set(x,y,z);return obj
}
function fabric(c){
 if(!mats.has(c))mats.set(c,new T.MeshStandardMaterial({color:c,roughness:.74}))
 return mats.get(c)
}
function mesh(p,geo,c,x,y,z){
 return add(p,new T.Mesh(geo,fabric(c)),x,y,z)
}
function oval(p,c,x,y,z,w,h=w,d=w){
 const m=mesh(p,sphere,c,x,y,z);m.scale.set(w,h,d);return m
}
function profile(p,c,points,depth){
 const curve=new T.SplineCurve(points.map(([y,r])=>new T.Vector2(r,y)))
 const m=mesh(p,new T.LatheGeometry(curve.getPoints(36),40),c)
 m.scale.z=depth
 return m
}
function span(m,a,b,r){
 m.position.lerpVectors(a,b,.5)
 m.scale.set(r,a.distanceTo(b),r)
 m.quaternion.setFromUnitVectors(up,b.clone().sub(a).normalize())
}
function bar(p,c,r,a,b){
 const m=mesh(p,tube,c)
 span(m,new V(...a),new V(...b),r)
 return m
}
function limb(p,c,r){
 const m=mesh(p,tube,c),end=oval(p,c,0,0,0,r)
 return (a,b)=>{span(m,a,b,r);end.position.copy(b)}
}
function taperLimb(p,c,rA,rB,trim){
 // Shape the fabric over the thigh, calf and forearm, keeping joint radii matched.
 const geo=new T.CylinderGeometry(rB,rA,1,trim?.segments||12,6)
 const pos=geo.attributes.position
 for(let i=0;i<pos.count;i++){
  const u=pos.getY(i)+.5,k=1+(c===ink?.17:.09)*Math.sin(pi*u)*(1.4-u)
  pos.setXYZ(i,pos.getX(i)*k,pos.getY(i),pos.getZ(i)*k)
 }
 geo.computeVertexNormals()
 const m=mesh(p,geo,c),end=oval(p,c,0,0,0,rB)
 if(trim){
  const {side,wardrobe,part}=trim
  // A narrow longitudinal seam follows the taper in the rotating limb frame.
  const seam=arc(m,white,.009,Array.from({length:7},(_,k)=>{
   const u=k/6
   const radius=T.MathUtils.lerp(rA,rB,u)*(1+(c===ink?.17:.09)*Math.sin(pi*u)*(1.4-u))
   return [side*radius,u-.5,0]
  }))
  wardrobe.push(choice=>{
   const summer=choice==='summer'
   const color=choice==='winter'?c:part==='leg'?(summer?navy:coal):summer?skin:coal
   m.material=end.material=fabric(color)
   if(trim.trousers)m.visible=choice!=='winter'
   const width=part==='leg'?1:summer?.66:choice==='winter'?.84:1
   m.scale.x=m.scale.z=width
   end.scale.setScalar(rB*width)
   seam.visible=choice!=='winter'&&(!summer||part==='leg')
   seam.material=fabric(summer?white:sunflower)
  })
 }
 return (a,b)=>{
  if(trim?.trousers&&!m.visible){trim.trousers.fit(trim.side,a,b);end.position.copy(b);return}
  m.position.lerpVectors(a,b,.5)
  m.scale.y=a.distanceTo(b)
  m.quaternion.setFromUnitVectors(up,b.clone().sub(a).normalize())
  if(trim)alignSeam(m)
  end.position.copy(b)
 }
}
// Keep the seam on the outside of a swinging arm or leg, including at full extension.
const seamAxis=new V(),seamRotation=new T.Quaternion()
function alignSeam(m){
 seamAxis.set(1,0,0).applyQuaternion(seamRotation.copy(m.quaternion).invert())
 m.rotateY(Math.atan2(-seamAxis.z,seamAxis.x))
}
const unitBox=new T.BoxGeometry(1,1,1)
function tag(m,part){if(part)m.userData.part=part;return m}
function cube(p,c,x,y,z,w,h,d,part){
 const m=mesh(p,unitBox,c,x,y,z);m.scale.set(w,h,d);return tag(m,part)
}
function arc(p,c,r,points,part){
 return tag(mesh(p,new T.TubeGeometry(new T.CatmullRomCurve3(points.map(a=>new V(...a))),16,r,8),c),part)
}
// Soft-sided canvas compartments, rounded at the crown and flatter at the base.
function navyPack(pack){
 const navy=0x273851,edge=0x152338,brass=0xe6c48b
 function pocket(c,x,y,z,w,h,d){
  const g=new T.SphereGeometry(1,40,28),p=g.attributes.position
  const round=(v,k)=>Math.sign(v)*Math.abs(v)**k
  for(let i=0;i<p.count;i++){
   const a=p.getY(i),t=round(a,a>0?.63:.38)
   const b=a>0?Math.max(0,1-a*a)**.15:1
   p.setXYZ(i,w*round(p.getX(i),.44)*b*(1-.06*t),h*t,d*round(p.getZ(i),.48))
  }
  g.computeVertexNormals()
  mesh(pack,g,c,x,y,z)
 }
 pocket(navy,0,0,.06,.159,.197,.08)
 pocket(0x30435f,0,-.013,.131,.137,.161,.047)
 pocket(0x283a56,0,-.09,.155,.135,.085,.048)
 arc(pack,edge,.009,[[-.043,.172,.035],[-.033,.222,.035],[.032,.222,.035],[.043,.172,.035]])
 arc(pack,edge,.004,[[-.13,-.008,.165],[-.124,.079,.156],[-.083,.132,.152],[0,.144,.151],[.083,.132,.152],[.124,.079,.156],[.13,-.008,.165]])
 arc(pack,edge,.004,[[-.126,-.021,.184],[0,-.018,.197],[.126,-.021,.184]])
 function pull(x,y,z){
  oval(pack,brass,x,y,z,.0055,.007,.004)
  mesh(pack,new T.TorusGeometry(.005,.0016,6,12),brass,x,y-.014,z+.004).scale.y=2
 }
 for(const s of [-1,1]){
  pocket(edge,s*.151,-.085,.055,.028,.087,.068)
  pull(s*.012,.149,.156)
 }
 pull(-.093,-.019,.199)
 pull(.132,.019,.163)
 const charm=add(pack,undefined,.133,0,.172)
 bar(charm,brass,.002,[0,0,0],[.014,-.033,.026])
 const chick=add(charm,undefined,.016,-.059,.046)
 oval(chick,0xffc531,0,0,0,.039,.036,.034)
 for(const s of [-1,1]){
  oval(chick,0xffaf19,s*.036,-.006,0,.01,.017,.013).rotation.z=s*.42
  oval(chick,0x382519,s*.014,.007,.031,.0038,.005,.003)
  oval(chick,0xff8b1d,s*.012,-.034,.007,.008,.004,.009)
 }
 oval(chick,0xff8215,0,-.002,.034,.009,.005,.006)
 batchRigidParts(chick)
 return charm
}
function backpack(torso,girl,tw,td,bagStyle=0,detailed=false){
 const backZ=.232*td
 const mainC=girl?0xf1e8dc:0x243854
 const subC=girl?0xe27d6e:0x1b2b42
 const trimC=girl?0xc8d2dc:0xd9b37c
 const strapC=girl?0xe6d9c7:0x1e2f47
 const bottleC=girl?0xf2a7b4:0x5fb6a6
 const pack=add(torso,undefined,0,.24,detailed?backZ-.015:backZ)
 const w=girl?.245:.275,h=.315,d=.125
 let charm=null
 if(detailed)charm=navyPack(pack)
 else if(bagStyle===1){
  // Compact square canvas daypack with top flap & twin vertical front straps.
  cube(pack,mainC,0,-.01,.058,w*.94,h*.90,d*.92,'bagMain')
  cube(pack,subC,0,h*.28,.078,w*.97,.12,d*.88,'bagSub')
  cube(pack,subC,0,-h*.38,.062,w*.96,.048,d*.96,'bagSub')
  cube(pack,subC,0,-.085,.124,w*.72,.135,.036,'bagSub')
  cube(pack,trimC,0,-.02,.145,w*.68,.014,.008,'bagTrim')
  for(const s of [-1,1]){
   cube(pack,strapC,s*w*.24,.095,.134,.028,.24,.016,'bagStrap')
   cube(pack,trimC,s*w*.24,.02,.146,.036,.032,.010,'bagTrim')
   tag(oval(pack,subC,s*w*.49,-.07,.058,.022,.068,.044),'bagSub')
  }
  arc(pack,strapC,.0095,[[-.044,.152,.044],[-.036,.202,.044],[0,.212,.044],[.036,.202,.044],[.044,.152,.044]],'bagStrap')
 }else{
  // Rounded main compartment resting flush against jacket back (style 0 default, style 2 sporty).
  const sw=bagStyle===2?w*1.04:w,sh=bagStyle===2?h*1.06:h
  tag(oval(pack,mainC,0,0,.068,sw/2,sh/2,d*.56),'bagMain')
  cube(pack,mainC,0,-.01,.052,sw*.84,sh*.74,d*.76,'bagMain')
  const cap=tag(mesh(pack,new T.CylinderGeometry(sw*.42,sw*.42,d*.74,18),subC,0,sh*.30,.052),'bagSub')
  cap.rotation.x=pi/2;cap.scale.set(1,.42,1)
  cube(pack,subC,0,-sh*.38,.055,sw*.86,.042,d*.80,'bagSub')
  cube(pack,subC,0,-.055,.118,sw*.74,.138,.044,'bagSub')
  tag(oval(pack,subC,0,-.055,.134,sw*.37,.068,.026),'bagSub')
  tag(bar(pack,trimC,.0065,[-sw*.34,.006,.138],[sw*.34,.006,.138]),'bagTrim')
  tag(oval(pack,trimC,sw*.12,.004,.145,.009,.016,.005),'bagTrim')
  cube(pack,0xe8f0f6,0,-.108,.143,sw*.62,.016,.008)
  if(bagStyle===2){
   cube(pack,trimC,0,.065,.128,sw*.56,.022,.012,'bagTrim')
   tag(bar(pack,trimC,.006,[-sw*.30,.12,.118],[sw*.30,-.02,.126]),'bagTrim')
  }
  arc(pack,trimC,.006,[[-sw*.36,.075,.112],[-sw*.24,.138,.105],[0,.156,.098],[sw*.24,.138,.105],[sw*.36,.075,.112]],'bagTrim')
  arc(pack,strapC,.0095,[[-.044,.148,.042],[-.036,.198,.042],[0,.208,.042],[.036,.198,.042],[.044,.148,.042]],'bagStrap')
  for(const s of [-1,1])tag(oval(pack,subC,s*sw*.455,-.072,.052,.024,.068,.044),'bagSub')
 }
 if(!detailed){
  const bottle=tag(mesh(pack,new T.CylinderGeometry(.024,.024,.125,14),bottleC,w*.485,-.03,.054),'bottle')
  mesh(pack,new T.CylinderGeometry(.026,.026,.022,14),white,w*.485,.04,.054)
 }
 // Contoured shoulder straps wrapping seamlessly over shoulders and front chest.
 for(const s of [-1,1]){
  const strap=arc(torso,strapC,detailed?.028:.0185,[
   [s*.098*tw,.395,backZ+.018],
   [s*(detailed?.142:.118)*tw,detailed?.509:.495,backZ*.22],
   [s*(detailed?.15:.132)*tw,detailed?.497:.485,-.06*td],
   [s*(detailed?.145:.132)*tw,.39,-.19*td-(detailed?.002:.012)],
   [s*.148*tw,.27,-.164*td-(detailed?.004:.012)],
   [s*.19*tw,.17,-.10*td],
   [s*(detailed?.211:.232)*tw,.125,0],
   [s*.112*tw,.105,backZ+.018],
  ],'bagStrap')
  if(detailed){
   // Flatten the padded straps against the chest, taper to webbing at the waist.
   const g=strap.geometry,p=g.attributes.position,{path,tubularSegments,radialSegments}=g.parameters
   for(let j=0;j<=tubularSegments;j++){
    const t=j/tubularSegments,c=path.getPointAt(t),axis=path.getTangentAt(t)
    const across=new V(1,0,0).projectOnPlane(axis).normalize(),v=new V()
    for(let k=0;k<=radialSegments;k++){
     const i=j*(radialSegments+1)+k
     v.fromBufferAttribute(p,i).sub(c)
     const pad=.55*(1-T.MathUtils.smoothstep(t,.48,.66))
     const width=v.dot(across)*pad
     v.multiplyScalar(.42).addScaledVector(across,width).add(c)
     p.setXYZ(i,v.x,v.y,v.z)
    }
   }
   g.computeVertexNormals()
  }
 }
 // Cute dangling charm on girl's or sporty backpack.
 if(!detailed&&(girl||bagStyle===2)){
  charm=add(pack,undefined,-w*.46,-.01,.115)
  bar(charm,trimC,.003,[0,0,0],[0,-.042,0])
  tag(oval(charm,0xffd058,0,-.056,0,.022,.022,.010),'hairAcc')
  oval(charm,white,-.006,-.049,-.009,.005)
 }
 return {pack,charm}
}
function cycle(root){
 const frame=add(root),wheels=[],paint=0x177f8a
 const fork=add(frame,undefined,0,0,-.42)
 for(const z of [-.55,.55]){
  const mount=z<0?fork:frame,axle=z<0?-.13:z
  const wheel=add(mount,undefined,0,.34,axle)
  wheels.push(wheel)
  for(const [r,t,c] of [[.314,.026,black],[.281,.01,metal]]){
   mesh(wheel,new T.TorusGeometry(r,t,10,42),c).rotation.y=pi/2
  }
  for(let i=0;i<10;i++)bar(wheel,metal,.003,[0,0,0],[0,.28*Math.sin(i*pi/5),.28*Math.cos(i*pi/5)])
  for(let s of [-1,1])bar(mount,paint,.016,[s*.042,.34,axle],[0,.76,z>0?.14:0])
 }
 const crank=[0,.32,0],seat=[0,.76,.14],stem=[0,.76,-.42]
 for(const [a,b] of [[seat,stem],[crank,seat],[crank,stem],[crank,[0,.34,.55]]])bar(frame,paint,.024,a,b)
 bar(frame,metal,.019,[0,.76,.14],[0,.88,.175])
 oval(frame,black,0,.87,.15,.104,.046,.16)
 oval(frame,0xec4435,0,.81,.245,.044,.028,.02)
 bar(fork,paint,.024,[0,.76,0],[0,1,.04])
 bar(fork,metal,.018,[-.29,1,.04],[.29,1,.04])
 for(const s of [-1,1])bar(fork,black,.023,[s*.17,1,.04],[s*.29,1,.04])
 mesh(frame,new T.TorusGeometry(.092,.014,8,24),ink,0,.32,0).rotation.y=pi/2
 const pedals=[-1,1].map(s=>{
  const arm=bar(frame,metal,.013,[s*.085,.32,0],[s*.085,.17,0])
  const pad=oval(frame,black,s*.126,0,0,.057,.016,.054)
  return foot=>{
   pad.position.set(s*.126,foot.y-.079,foot.z-.034)
   span(arm,new V(s*.085,.32,0),new V(s*.085,pad.position.y,pad.position.z),.014)
  }
 })
 frame.traverse(o=>{o.userData.bike=true})
 return {frame,fork,wheels,pedals}
}
function jacketHood(torso,tw,td,largePack){
 // Cross sections from the neckline through the lining, over the lip and down the back.
 const rows=[
  [.103,.529,.046],[.131,.511,.111],[.145,.471,.17],
  [.154,.475,.217],[.157,.49,.233],[.16,.496,.244],
  [.164,.485,.256],[.166,.435,.274],[.152,.389,.302],
  [.126,.354,.314],[.09,.342,.308],[.05,.34,.279],[.008,.342,.243]
 ]
 const points=[],faces=[],edge=[],seam=[],n=32
 rows.forEach(([width,y,z],j)=>{
  for(let i=0;i<=n;i++){
   const a=(i/n-.5)*pi,c=Math.cos(a),x=Math.sin(a)
   const fold=.008*Math.sin(3*a)**2*c
   const drop=1-Math.pow(1-c,2)
   const v=new V(.88*width*tw*x,.514+(largePack?.4:.73)*(y-.514)*drop+fold*.5,.008+(.91*z+.232*(td-.66))*c-fold)
   points.push(...v.toArray())
   if(j===5)edge.push(v)
   if(i===n/2&&j>=5)seam.push(v)
   if(i&&j){
    const k=j*(n+1)+i,l=k-n-1
    faces.push(l-1,k-1,k,l-1,k,l)
   }
  }
 })
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(points,3))
 g.setIndex(faces);g.computeVertexNormals()
 mesh(torso,g,green)
 arc(torso,0x609338,.004,edge.map(v=>v.toArray()))
 arc(torso,0x3c792d,.0018,seam.map(v=>v.toArray()))
}
const phalanx=new T.CapsuleGeometry(1,2,5,12)
function studentHand(torso,s){
 const hand=add(torso)
 hand.scale.set(1.08,1.16,.94)
 oval(hand,skin,0,.006,0,.026,.058,.043)
 oval(hand,skin,-s*.009,.005,-.022,.02,.036,.024)
 const thumb=add(hand,undefined,-s*.014,.021,-.03)
 oval(thumb,skin,0,-.021,0,.014,.034,.014)
 oval(thumb,skin,s*.003,-.049,.003,.012,.022,.012)
 const fingers=[.074,.082,.076,.059].map((length,i)=>{
  const finger=add(hand,undefined,0,-.029+(i===3?.009:0),(i-1.5)*.021)
  const r=[.0105,.011,.01,.009][i]
  mesh(finger,phalanx,skin,0,-length*.26,0).scale.set(r,length*.184,r)
  const tip=add(finger,undefined,0,-length*.54,0)
  mesh(tip,phalanx,skin,0,-length*.19,0).scale.set(r*.91,length*.142,r*.91)
  return {finger,tip}
 })
 return {hand,pose(grip){
  thumb.rotation.set(.62-1.09*grip,0,-s*(.45+.22*grip))
  fingers.forEach(({finger,tip},i)=>{
   finger.rotation.set((1.5-i)*.046*(1-grip),0,-s*(.09+.055*i+grip*.96))
   tip.rotation.z=-s*(.28+.05*i+grip*1.19)
  })
 }}
}
// Bake rigid parts in their parent's local space. Animated subgroups stay independent.
const uniformParts=new T.MeshStandardMaterial({vertexColors:true,roughness:.74})
export function batchRigidParts(parent){
 // Keep the double-sided shoulder panels, hood and nested lapel trim separate.
 const parts=parent.children.filter(o=>o.isMesh&&!o.children.length&&o.material.side===T.FrontSide&&o.geometry.attributes.uv)
 const geometries=parts.map(o=>{
  o.updateMatrix()
  const g=o.geometry.clone().applyMatrix4(o.matrix)
  if(g.attributes.color)return g
  const color=new T.BufferAttribute(new Float32Array(g.attributes.position.count*3),3)
  for(let i=0;i<color.count;i++)o.material.color.toArray(color.array,i*3)
  g.setAttribute('color',color)
  return g
 })
 parent.remove(...parts)
 parent.add(new T.Mesh(mergeGeometries(geometries),uniformParts))
}
// Classic uniforms share the student skeleton and the existing backpack.
const navy=0x141c32,coal=0x202126,sunflower=0xffd316
export const uniforms={
 summer:{shirt:white,shoulder:navy,sleeve:navy,pants:navy},
 autumn:{shirt:sunflower,shoulder:coal,sleeve:coal,pants:coal},
 winter:{shirt:lime,shoulder:green,sleeve:lime,pants:ink}
}
function classicJersey(torso,tw,td,summer){
 const top=add(torso),base=summer?white:sunflower,dark=summer?navy:coal
 const rings=[[-.079,.204],[-.035,.211],[.13,.188],[.23,.203],[.32,.22],[.405,.226],[.47,.194],[.508,.118],[.514,.082]]
 profile(top,base,[[-.08,0],...rings,[.515,0]].map(([y,r])=>[y,r*tw]),td)
 // Raglan panels wrap around the shoulders from the underarm up to the collar.
 for(const side of [-1,1]){
  const vertices=[],indices=[]
  rings.slice(3).forEach(([y,r],j)=>{
   const angle=[.08,.52,.83,1.07,1.18,1.3][j]
   for(let k=0;k<=16;k++){
    const a=(k/8-1)*angle
    vertices.push(side*(r*tw+.009)*Math.cos(a),y,(r*tw*td+.008)*Math.sin(a))
    const i=j*17+k
    if(j&&k)indices.push(i-18,i-17,i,i-18,i,i-1)
   }
  })
  const patch=new T.BufferGeometry()
  patch.setAttribute('position',new T.Float32BufferAttribute(vertices,3))
  patch.setIndex(indices);patch.computeVertexNormals()
  const panel=mesh(top,patch,dark)
  panel.material=panel.material.clone();panel.material.side=T.DoubleSide
  arc(top,base,.009,[[side*.108*tw,.513,0],[side*.174*tw,.49,0],[side*.222*tw,.472,0],[side*.262*tw,.444,0]])
 }
 if(summer){
  profile(top,white,[[.476,.121],[.52,.108],[.553,.096],[.55,.077]],.9)
  for(const side of [-1,1]){
   const lapel=cube(top,white,side*.064,.493,-.097,.078,.102,.016)
   lapel.rotation.set(.43,side*-.36,side*-.57)
   for(const offset of [.019,.032])cube(lapel,navy,side*offset,0,-.009,.005,.102,.003)
  }
  cube(top,0xe2e0d7,0,.403,-.235*tw*td,.026,.137,.009)
  for(const y of [.445,.398,.351])oval(top,white,0,y,-.235*tw*td-.008,.007)
 }else{
  profile(top,coal,[[.48,.114],[.504,.122],[.581,.105],[.587,.085],[.5,.074]],.91)
  profile(top,coal,[[-.089,0],[-.085,.22*tw],[-.037,.23*tw],[-.031,0]],td+.025)
  arc(top,0xf1f0e8,.0065,rings.slice(0,7).map(([y,r])=>[0,y,-r*tw*td-.006]).concat([[0,.51,-.115],[0,.58,-.1]]))
  oval(top,metal,0,.542,-.114,.009,.023,.006)
 }
 // Three-loop chest emblem.
 for(let j=0;j<3;j++){
  const a=j*2*pi/3
  mesh(top,new T.TorusGeometry(.011,.0024,5,14),summer?0xb1484e:0x483919,-.089*tw+.009*Math.sin(a),.359+.009*Math.cos(a),-.222*td)
 }
 return top
}
// Sculpt the boy's profile in horizontal sections (half-width, height, front).
function studentFace(){
 const contour=new T.CatmullRomCurve3([
  [0,.205,0],[.106,.166,-.114],[.146,.106,-.155],[.153,.05,-.169],
  [.152,.022,-.172],[.151,-.009,-.163],[.154,-.034,-.166],
  [.151,-.058,-.168],[.143,-.078,-.169],[.136,-.093,-.169],
  [.129,-.106,-.1685],[.122,-.118,-.168],[.112,-.132,-.167],
  [.1,-.145,-.167],[.083,-.157,-.165],[.062,-.169,-.157],
  [.041,-.176,-.138],[.021,-.179,-.12],[0,-.18,-.093]
 ].map(v=>new V(...v)),false,'catmullrom')
 const n=128,rows=90
 const g=new T.SphereGeometry(1,n,rows),p=g.attributes.position
 const colors=[],base=new T.Color(0xf1b99b),tint=new T.Color()
 const lip=new T.Color(0xb9615b),shadow=new T.Color(0x582c25)
 for(let j=0;j<=rows;j++){
  const {x:w,y,z:front}=contour.getPoint(j/rows)
  const jaw=T.MathUtils.smoothstep(-y,.098,.18),center=.015-.108*jaw
  const rear=(.15-.052*T.MathUtils.smoothstep(-y,.041,.117))*Math.sqrt(Math.max(0,1-((y-.0125)/.1925)**2))
  for(let i=0;i<=n;i++){
   // Concentrate vertices down the midline for the bridge, philtrum and lips.
   const angle=pi-i*2*pi/n,a=angle-.55*Math.sin(angle),f=Math.cos(a)
   const x=Math.sin(a)*w*.924,u=Math.abs(x)
   let z=center+(f>0?(front-center)*(1-(1-f)**1.25):-rear*f)
   tint.copy(base)
   if(f>0&&j>0&&j<rows){
    const bump=(cx,cy,rx,ry)=>Math.exp(-(((u-cx)/rx)**2+((y-cy)/ry)**2))
    const socket=bump(.062,-.007,.045,.022),cheek=bump(.081,-.052,.044,.037)
    z+=.01*socket-.003*cheek-.005*bump(.057,.022,.05,.016)
    // Nasal bridge, rounded tip, wings and nostrils.
    const nostril=bump(.018,-.071,.0075,.0038)
    z-=.011*bump(0,-.009,.023,.05)+.021*bump(0,-.045,.02,.033)
     +.013*bump(0,-.062,.022,.015)+.009*bump(.022,-.065,.013,.012)-.0015*nostril
    const line=-.112+.003*Math.min(1,u/.044)**2+.0006*Math.sin(u*119)
    const upper=bump(0,line+.005,.036,.0055),lower=bump(0,line-.006,.033,.0055)
    const seam=bump(0,line,.046,.0021)
    z-=.009*bump(0,-.109,.055,.027)+.005*upper+.005*lower-.001*seam+.001*bump(.009,-.092,.008,.011)+.0055*bump(0,-.151,.055,.02)
    tint.multiplyScalar(1-.13*socket-.055*bump(.062,-.024,.031,.007)-.06*bump(0,-.13,.035,.007))
    tint.g*=1-.12*cheek-.09*bump(0,-.062,.032,.023)
    tint.b*=1-.08*cheek
    tint.lerp(lip,Math.min(1,1.58*upper+1.31*lower)).lerp(shadow,Math.min(1,1.46*seam+.85*nostril))
   }
   p.setXYZ(j*(n+1)+i,x,y+.009*jaw+.037*jaw*T.MathUtils.smoothstep(z,-.148,.035),z)
   colors.push(tint.r,tint.g,tint.b)
  }
 }
 g.computeVertexNormals()
 g.setAttribute('color',new T.Float32BufferAttribute(colors,3))
 return g
}

// Sweep flattened locks from a shallow off-centre part. Each follows a curve
// over the skull, then pulls away again at the tip.
function sweptHair(head){
 const hair=0x241c20
 const shell=new T.SphereGeometry(1,72,26)
 const p=shell.attributes.position
 for(let i=0;i<p.count;i++){
  const a=(.5-shell.attributes.uv.getX(i))*2*pi,u=1-shell.attributes.uv.getY(i)
  const f=Math.cos(a),edge=.147*T.MathUtils.smoothstep(f,.2,.9)-.115*T.MathUtils.smoothstep(-f,.2,.85)+.007*Math.sin(8*a)+.036*Math.exp(-((f/.27)**2))
  const v=u*Math.acos((edge-.02)/.214),r=u===1?0:Math.sin(v)
  const wave=.006*Math.sin(a*16+3*Math.sin(4*v))*r
  p.setXYZ(i,(.166+wave)*r*Math.sin(a),u===1?.02:.02+.222*Math.cos(v),.012-(.192+wave)*r*f)
 }
 shell.computeVertexNormals()
 mesh(head,shell,hair)
 function lock(points,width,depth){
  const path=new T.CatmullRomCurve3(points.map(v=>new V(...v)))
  const g=new T.SphereGeometry(1,12,17),pos=g.attributes.position
  const colors=[],base=new T.Color(0x302528)
  for(let j=0;j<=17;j++){
   const t=j/17,center=path.getPoint(t),dir=path.getTangent(t)
   const across=center.clone().cross(dir).normalize()
   const normal=dir.clone().cross(across)
   const radius=Math.sin(pi*t)**.85*(1.44-1.17*t)
   for(let k=0;k<=12;k++){
    const a=-k*pi/6+.26*Math.sin(6*t),groove=.89+.11*Math.sin(5*a+2*t)
    const v=center.clone().addScaledVector(across,width*radius*Math.cos(a))
     .addScaledVector(normal,depth*radius*Math.sin(a)*groove)
    pos.setXYZ(j*13+k,v.x,v.y,v.z)
    const light=(.62+.36*Math.sin(a*5+2*t)+.25*Math.sin(a))*(.43+.83*Math.sin(pi*t))
    colors.push(base.r*light,base.g*light,base.b*light)
   }
  }
  g.computeVertexNormals()
  g.setAttribute('color',new T.Float32BufferAttribute(colors,3))
  mesh(head,g,hair)
 }
 for(const s of [-1,1]){
  // Part at the upper right, then sweep back over the temples.
  const d=s<0?.012:-.006
  for(let j=0;j<6;j++){
   const z=-.12+j*.045,w=.006*Math.sin(j*5+s)
   lock([[.024,.164,z],[s*(.057+w),.207+d+w,z-.016],
    [s*(.123+w),.173+d-.009*j,z+.02],[s*(.153+w),.131-.011*j,z+.055],
    [s*(.148-j*.011),.071-.008*j,z+.061]],.062-j*.004,.027+w)
  }
  for(let j=0;j<6;j++){
   const y=.128-.017*j,w=.013*Math.cos(5*j+s)
   lock([[s*.084,y,-.128],[s*(.144+w*.4),y+w,-.079+j*.009],
    [s*(.162+w*.45),y+.021+w,-.023+j*.014],[s*.153,y+.008+w-j*.01,.071],
    [s*(.112+w),y-.042-j*.011,.132],[s*.066,y-.099-j*.001,.111]],.041+w,.013)
  }
  lock([[s*.088,.14,-.118],[s*.143,.072,-.105],[s*.158,.024,-.046],[s*.154,.051,.013]],.026,.013)
  lock([[s*.13,.101,-.066],[s*.157,.037,-.069],[s*.149,-.045,-.045]],.023,.011)
  for(let j=0;j<5;j++){
   const w=.009*Math.sin(j*5+s),x=.02+s*(.027+j*.016)
   lock([[.02,.157,-.09],[x,.191+d+w,-.146+j*.008],
    [x+s*(.024+w),.121+d+w,-.192+j*.017],[x+s*(.051-w),.063+w,-.17+j*.018],
    [x+s*.079,.044+w+j*.011,-.12+j*.029]],.042+w,.022+w)
  }
  lock([[s*.059,.134,-.165],[s*.104,.056,-.142],[s*.155,.016,-.109],[s*.167,.048,-.019]],.028,.014)
 }
 lock([[.047,.206,-.06],[-.007,.224,-.081],[-.092,.174,-.13],[-.158,.12,-.075],[-.146,.063,.022]],.034,.015)
 lock([[.031,.159,-.104],[.075,.207,-.11],[.126,.153,-.119],[.158,.111,-.057],[.164,.09,.036]],.023,.012)
 lock([[.015,.202,-.086],[-.035,.171,-.182],[-.049,.094,-.204],[-.022,.044,-.196],[-.014,.017,-.178]],.02,.012)
 lock([[.013,.195,-.107],[.041,.165,-.178],[.024,.114,-.199],[.021,.077,-.192],[.044,.048,-.183]],.015,.009)
 lock([[.024,.188,-.126],[.057,.117,-.189],[.048,.061,-.191],[.029,.035,-.172]],.012,.009)
 lock([[-.015,.183,-.125],[-.074,.095,-.17],[-.053,.061,-.191],[-.041,.018,-.18]],.015,.01)
 for(let j=-6;j<=6;j++){
  const x=j*.022,z=.182-x*x*3,w=.009*Math.cos(j*5)
  lock([[0,.198,.016],[x*.66-.024,.187+w,z-.064],[x+.019,.123+w,z+.008],
   [x-.016,.044+w,z+.021],[x*.96,-.043+w,z+.01],[x*.67,-.109+Math.abs(x)*.39+w,z-.083]],.043+w,.018)
 }
}

function maleHead(view){
 const head=new T.Group()
 head.scale.set(.519,.53,.54)
 mesh(head,studentFace(),skin,0,0,0)
 const lids=add(head,undefined,0,-.01,0)
 add(head,view,0,-.01,-.166)
 sweptHair(head)
 for(const s of [-1,1]){
  // Outer rim, inner fold and tragus.
  oval(head,0xe2a98b,s*.14,-.026,.006,.022,.05,.03).rotation.x=.34
  oval(head,0xbf7f65,s*.156,-.024,.005,.01,.029,.021).rotation.x=.34
  arc(head,0xf0b795,.006,[[s*.157,-.056,-.005],[s*.164,-.04,.02],[s*.165,-.009,.032],
   [s*.162,.011,.024],[s*.16,.012,.004],[s*.16,.002,-.01],[s*.159,-.01,-.001]])
  arc(head,0xe3a17d,.004,[[s*.164,-.043,0],[s*.169,-.026,.014],[s*.168,-.008,.014],[s*.165,-.006,.006]])
  oval(head,0xe8a985,s*.158,-.029,-.011,.007,.009,.007)
  // The lids taper into the socket at both corners.
  const upper=[],crease=[],lower=[]
  const eye=new T.PlaneGeometry(1,1,32,12),p=eye.attributes.position
  const colors=[],iris=new T.Color(0x492d22),tint=new T.Color()
  for(let j=0;j<=12;j++)for(let i=0;i<=32;i++){
   const t=s<0?i/32:1-i/32,v=j/12,k=Math.sin(pi*t),x=.031+t*.058
   const y=-.002+.005*t+(.009-.017*v)*k**.81
   const z=-.154+.022*t*t-.007*k*(.3+.7*Math.sin(pi*v))
   p.setXYZ(j*33+i,s*x,y,z)
   if(j===0){
    upper.push([s*x,y,z-.002])
    crease.push([s*x,y+.006*k,z+.001])
   }
   if(j===12)lower.push([s*x,y,z])
   const d=Math.hypot(x-.061,y-.001)
   tint.setHex(0xe2d4ca).lerp(iris,1-T.MathUtils.smoothstep(d,.01,.012))
   tint.multiplyScalar((.67+.36*Math.sin(pi*v))*(.77+.23*k)*(.21+.79*T.MathUtils.smoothstep(d,.005,.007)))
   colors.push(tint.r,tint.g,tint.b)
  }
  eye.computeVertexNormals()
  eye.setAttribute('color',new T.Float32BufferAttribute(colors,3))
  mesh(lids,eye,white)
  oval(lids,white,s*.057,.003,-.157,.0019)
  arc(lids,0x422925,.002,upper)
  arc(lids,0xb97a65,.00135,crease)
  arc(lids,0xb47762,.00095,lower)
  arc(head,0x493029,.0039,[[s*.023,.022,-.169],[s*.043,.024,-.172],[s*.069,.028,-.161],[s*.085,.026,-.148],[s*.1,.017,-.123]])
 }
 return {head,lids,tail:add(head),twinTails:[]}
}

// Narrow the jaw and bring the chin forward. Shape the nose in the face surface.
function faceShape(high,capped){
 const g=new T.SphereGeometry(1,high?80:32,high?56:24),p=g.attributes.position
 for(let i=0;i<p.count;i++){
  const y=p.getY(i)*.207-.01,jaw=T.MathUtils.smoothstep(-y,.035,.214)
  const x=p.getX(i)*.17*(1-(capped?.045:.18)*jaw)
  let z=p.getZ(i)*.171-.005-.048*jaw
  if(p.getZ(i)<0){
   const bump=(w,h,cy)=>Math.exp(-((x/w)**2+((y-cy)/h)**2))
   z-=.014*bump(.02,.058,-.026)+.019*bump(.027,.019,-.051)
  }
  // Lift the underside of the jaw toward the ear and bring the chin forward.
  const jawline=capped?0:T.MathUtils.smoothstep(-y,.118,.217)
  if(!capped&&p.getZ(i)<0){
   const cheeks=Math.exp(-(((Math.abs(x)-.083)/.046)**2+((y+.052)/.036)**2))
   const bridge=Math.exp(-((x/.025)**2+((y+.023)/.055)**2))
   z-=.009*cheeks+.006*bridge
  }
  p.setXYZ(i,x,y+jawline*.042*T.MathUtils.smoothstep(z,-.142,.05),z-.033*jawline)
 }
 g.computeVertexNormals()
 return g
}

// Curve the hair tips forward and taper them along the forehead.
const fringe=new T.SphereGeometry(1,12,10)
const strands=fringe.attributes.position
for(let i=0;i<strands.count;i++){
 const y=strands.getY(i),t=(1-y)/2
 strands.setXYZ(i,strands.getX(i)*(1-.68*t)+.38*t*t,y,strands.getZ(i)-1.18*t)
}
fringe.computeVertexNormals()

export function studentHead(girl,style,view,sleep=false,capped=false){
 if(view&&!girl)return maleHead(view)
 const hair=girl?0x291e22:0x201c1d
 const head=new T.Group()
 if(capped)head.scale.set(.602,.623,.672)
 else head.scale.set(.506,.528,.596)
 mesh(head,faceShape(!!view||capped,capped),skin,0,0,0)
 const lids=add(head,undefined,0,-.01,0)
 if(view)add(head,view,0,-.01,-.166)
 // A swept fringe leaves the brow visible and follows the temples.
 tag(oval(head,hair,0,.06,.044,.186,.176,.164),'hair')
 tag(oval(head,hair,0,.132,-.024,.178,.105,.15),'hair')
 tag(oval(head,hair,0,-.014,.104,.151,.117,.092),'hair')
 if(!girl&&!capped){
  for(let i=-4;i<=4;i++){
   const a=i*.34
   const lock=tag(mesh(head,fringe,hair,.145*Math.sin(a),-.023+.052*Math.abs(a),.145*Math.cos(a)),'hair')
   lock.scale.set(.048,.115-.022*Math.abs(a)+.009*Math.sin(i*4),.039)
   lock.rotation.set(.06,pi+a,.15*Math.sin(i*2))
  }
 }
 const sweep=style===1?-.54:girl?.58:.42
 if(!capped)for(let i=-3;i<=3;i++){
  const x=i*.039,part=i===-2||i===-3
  const h=.076+.016*Math.cos(i*1.6+style)+.016*Math.abs(i)/3
  const lock=tag(mesh(head,fringe,hair,x,.134-.004*Math.abs(i),-.147+x*x*3.5),'hair')
  lock.scale.set(.043,h,.023)
  lock.rotation.set(.10,-x*3.8,part?-sweep:sweep*(.82-.12*i))
 }
 for(const s of [-1,1]){
  oval(head,skin,s*.164,-.016,0,.025,.043,.025)
  oval(head,0xd99570,s*.177,-.015,-.013,.01,.024,.009)
  if(girl){
   const lockH=style===2?.165:.093
   const lock=tag(oval(head,hair,s*(style===2?.168:.15),style===2?-.075:.011,style===2?-.025:-.068,style===2?.040:.026,lockH,.052),'hair')
   lock.rotation.z=s*(style===2?-.08:-.13)
  }else{
   tag(oval(head,hair,s*.158,style===2?.008:.041,-.043,.024,style===2?.084:.061,.051),'hair')
  }
  const eyeX=s*.061
  if(!sleep){
   oval(lids,0xf5e8dc,eyeX,0,-.164,.029,.009,.009).rotation.y=-s*.39
   oval(lids,0x44291f,eyeX,0,-.172,.011,.0105,.005)
   oval(lids,0x21191b,eyeX,0,-.175,.007,.008,.004)
   oval(lids,white,eyeX-.004,.004,-.179,.003)
  }
  arc(lids,0x412b25,.0035,[[s*.033,-.001,-.172],[eyeX,sleep?-.005:.009,-.174],[s*.091,.002,-.155]])
  arc(head,hair,.004,[[s*.032,.026,-.173],[s*.074,.033,-.161],[s*.103,.024,-.145]],'hair')
 }
 // Slim glasses on style 1 (both boy & girl).
 if(style===1){
  const gCol=girl?0x7c5a44:0x2b2d34
  for(const s of [-1,1]){
   const rim=mesh(head,new T.TorusGeometry(.044,.006,6,18),gCol,s*.066,-.005,-.176)
   rim.scale.set(1.06,.86,1)
   bar(head,gCol,.004,[s*.112,-.002,-.172],[s*.170,.008,-.018])
  }
  bar(head,gCol,.0045,[-.022,-.002,-.176],[.022,-.002,-.176])
 }
 oval(head,0xc67b69,0,-.111,-.175,.031,.006,.005)
 arc(head,0x773e36,.0025,[[-.04,-.101,-.17],[0,-.106,-.179],[.04,-.101,-.17]])
 // Hair back accessories: high ponytail (girl 0), twin low pigtails (girl 1), shoulder bob + clip (girl 2).
 const tail=add(head,undefined,0,.122,.152)
 const twinTails=[]
 if(girl&&style===0){
  tag(oval(tail,0xf27d6e,0,0,0,.068,.062,.054),'hairAcc')
  tag(oval(tail,hair,0,-.09,.072,.088,.175,.076),'hair').rotation.x=-.42
  tag(oval(tail,hair,0,-.22,.135,.060,.125,.058),'hair').rotation.x=-.34
 }else if(girl&&style===1){
  for(const s of [-1,1]){
   const pt=add(head,undefined,s*.165,-.03,.118)
   tag(oval(pt,0x5da4d8,0,0,0,.048,.044,.042),'hairAcc')
   tag(oval(pt,hair,s*.032,-.105,.045,.054,.128,.054),'hair').rotation.set(-.26,0,s*.22)
   tag(oval(pt,hair,s*.058,-.205,.082,.038,.092,.042),'hair').rotation.set(-.20,0,s*.16)
   twinTails.push(pt)
  }
 }else if(girl&&style===2){
  // Neat rounded shoulder-length bob cut + cute side hair clip.
  tag(oval(head,hair,0,-.062,.108,.208,.168,.125),'hair')
  tag(oval(head,hair,0,-.132,.116,.196,.092,.108),'hair')
  tag(cube(head,0xf2c14e,-.118,.082,-.142,.068,.022,.016),'hairAcc').rotation.z=.32
 }
 return {head,lids,tail,twinTails}
}

// One continuous surface for the player's winter trousers. The two legs
// share the centre seam from the back of the waistband through the crotch.
function winterTrousers(root,torso,tw){
 const g=new T.BufferGeometry(),indices=[],sides=[]
 const n=20,outer=12,rings=7
 let count=0
 for(const s of [-1,1]){
  const row=(k,i)=>k*n+i%n,ids=[]
  for(let k=0;k<=rings;k++)for(let i=0;i<n;i++){
   if(!k&&i>outer){ids.push(-1);continue}
   const shared=k===0&&(i===0||i===outer)||k===1&&(i===0||i>=outer)
   ids.push(s===1&&shared?sides[0][row(k,i)]:count++)
  }
  sides.push(ids)
  for(let k=0;k<rings;k++)for(let i=0;i<(k?n:outer);i++){
   const a=ids[row(k,i)],b=ids[row(k+1,i)],c=ids[row(k,i+1)],d=ids[row(k+1,i+1)]
   if(s>0)indices.push(a,b,c,c,b,d)
   else indices.push(a,c,b,c,d,b)
  }
 }
 const pos=new T.BufferAttribute(new Float32Array(count*3),3).setUsage(T.DynamicDrawUsage)
 g.setAttribute('position',pos);g.setIndex(indices)
 const pants=mesh(root,g,ink)
 pants.frustumCulled=false
 const v=new V(),p=new V(),down=new V(0,-1,0),turn=new T.Quaternion(),q=new T.Quaternion()
 return {pants,fit(s,hip,knee){
  const ids=sides[s>0?1:0]
  turn.setFromUnitVectors(down,v.subVectors(knee,hip).normalize())
  for(let i=0;i<n;i++){
   const a=pi*i/outer,x=s*tw*Math.sin(a),z=Math.cos(a)
   if(i<=outer){
    v.set(.157*x,.045,.092*z).applyQuaternion(torso.quaternion).add(torso.position)
    pos.setXYZ(ids[i],v.x,v.y,v.z)
    v.set(.18*x,-.045-.014*z*z,.109*z)
   }else{
    const b=pi*(i-outer)/(n-outer)
    v.set(0,-.059-.063*Math.sin(b),-.109*Math.cos(b))
   }
   v.add(torso.position)
   pos.setXYZ(ids[n+i],v.x,v.y,v.z)
  }
  for(let k=2;k<=rings;k++){
   const u=.27+.73*(k-2)/(rings-2),r=(.079-.018*u)*(1+.17*Math.sin(pi*u)*(1.4-u))
   const center=p.lerpVectors(hip,knee,u)
   q.identity().slerp(turn,Math.min(1,u*2.75))
   for(let i=0;i<n;i++){
    const a=2*pi*(i-1)/n
    v.set(s*r*Math.sin(a),0,r*Math.cos(a)).applyQuaternion(q).add(center)
    pos.setXYZ(ids[k*n+i],v.x,v.y,v.z)
   }
  }
  // Blend the first two rows into the raised leg, keeping the centre seam fixed.
  for(let k=2;k>=1;k--)for(let i=0;i<n;i++){
   if(k===1&&(i===0||i>=outer))continue
   const j=k*n+i
   v.fromBufferAttribute(pos,ids[j]).multiplyScalar(.42)
   v.addScaledVector(p.fromBufferAttribute(pos,ids[j-n]),.29)
   v.addScaledVector(p.fromBufferAttribute(pos,ids[j+n]),.29)
   pos.setXYZ(ids[j],v.x,v.y,v.z)
  }
  if(s>0){
   // Both legs are now posed. Round their shared seam symmetrically.
   for(let i=outer;i<=n;i++){
    const j=n+i%n,edge=i===outer||i===n
    v.fromBufferAttribute(pos,ids[j]).multiplyScalar(edge?.5:.6)
    for(const side of sides)v.addScaledVector(p.fromBufferAttribute(pos,side[j+n]),.2)
    if(edge)v.addScaledVector(p.fromBufferAttribute(pos,ids[j-n]),.1)
    pos.setXYZ(ids[j],v.x,v.y,v.z)
   }
   pos.needsUpdate=true;g.computeVertexNormals()
  }
 }}
}

function student(root,girl,view,style=0,wardrobe){
 const tw=girl?.86:.94,td=girl?.61:.66
 const torso=add(root),bike=cycle(root)
 torso.scale.x=girl?.9:.875
 const winter=add(torso)
 let outfit='winter'
 // Adjacent panels share their edge rings, including the narrow chest stripe.
 const body=[[-.025,.206],[.008,.208],[.1,.19],[.16,.185],[.23,.199],[.295,.209]]
 const yoke=[[.308,.21],[.37,.216],[.411,.215],[.457,.196],[.485,.158],[.508,.121],[.526,.116]]
 const panel=(color,points)=>profile(winter,color,points.map(([y,r])=>[y,r*tw]),td)
 panel(ink,[[-.046,0],[-.046,.181],[-.044,.202],body[0]])
 panel(lime,body)
 panel(white,[body.at(-1),yoke[0]])
 panel(green,[...yoke,[.535,.116],[.536,.084],[.51,0]])
 jacketHood(winter,tw,td,view&&!girl)
 const depth=tw*td
 arc(winter,0x6aa331,.005,[...body,...yoke].map(([y,r])=>[0,y,-r*depth-.002]))
 oval(winter,metal,0,.46,-.196*depth-.006,.009,.019,.005)
 for(const s of [-1,1])arc(winter,0x76ad33,.0045,[
  [s*.113*tw,.042,-.17*depth],[s*.13*tw,.092,-.142*depth],[s*.148*tw,.143,-.115*depth]])
 // Angle the crest along the left chest, inside the shoulder strap.
 const crest=(color,r,h,z)=>{
  oval(winter,color,-.076*tw-z*.36,.395,-.203*depth-z,r,h,.005).rotation.y=.37
 }
 crest(white,.031,.031,0)
 crest(0x179c98,.023,.023,.004)
 crest(white,.008,.015,.008)
 const tops={winter,summer:classicJersey(torso,tw,td,true),autumn:classicJersey(torso,tw,td,false)}
 // NPCs are rendered as individual instances, so set visibility on each mesh.
 wardrobe.push(choice=>{
  outfit=choice
  for(const [id,group] of Object.entries(tops))group.traverse(o=>o.visible=id===choice)
 })
 // Backpack worn on torso back with contoured straps & optional charm.
 const bag=backpack(torso,girl,tw,td,style,view&&!girl)
 let collarNeck
 if(view){
  // Radius, height and fore/aft offset from collar to the base of the skull.
  const curve=new T.CatmullRomCurve3((girl?[
   [.058,.49,.003],[.048,.525,.003],[.042,.55,.001],[.041,.563,-.002],
   [.042,.575,-.005],[.046,.584,-.01],[.052,.591,-.017],[.057,.603,-.021],[.055,.623,-.019],[.047,.654,-.019]
  ]:[
   [.069,.49,.004],[.058,.522,.004],[.053,.542,.004],[.051,.553,.003],
   [.052,.562,.001],[.055,.57,-.002],[.058,.578,-.006],[.061,.589,-.01],
   [.061,.61,-.009],[.055,.63,-.009],[.041,.654,-.009]
  ]).map(v=>new V(...v)))
  const neck=new T.CylinderGeometry(1,1,1,28,20,true),p=neck.attributes.position
  for(let i=0;i<p.count;i++){
   const {x:r,y,z}=curve.getPoint(p.getY(i)+.5)
   p.setXYZ(i,p.getX(i)*r,y,z+p.getZ(i)*r)
  }
  neck.computeVertexNormals()
  collarNeck=mesh(torso,neck,girl?0xf6bc91:0xeab196)
 }else mesh(torso,new T.CylinderGeometry(.048,.062,.194,24),skin,0,.578,-.009).rotation.x=-.18
 const {head,lids,tail,twinTails}=studentHead(girl,style,view)
 head.scale.x/=torso.scale.x
 torso.add(head)
 // The waistband bridges the jacket hem and both trouser legs.
 const waist=oval(torso,ink,0,-.052,0,.181*tw,.095,.098)
 const trousers=view&&winterTrousers(root,torso,tw)
 if(trousers)wardrobe.push(choice=>{
  waist.visible=choice!=='winter'
  trousers.pants.visible=!waist.visible
 })
 if(view)for(const part of [head,lids,bag.pack,...Object.values(tops)])batchRigidParts(part)
 const sides=[-1,1].map((s,i)=>{
  const leg={side:s,wardrobe,part:'leg'},armTrim={side:s,wardrobe,part:'arm',segments:view?24:12}
  const thigh=taperLimb(root,ink,.079,.061,{...leg,trousers}),shin=taperLimb(root,ink,.062,.045,leg)
  const shoulder=new V(.206*tw*s,.414,.009)
  const upper=taperLimb(torso,green,.066,.056,armTrim),sleeve=taperLimb(torso,lime,.055,.046,armTrim)
  const short=mesh(torso,new T.CylinderGeometry(.065,.073,1,16),navy)
  arc(short,white,.009,[[s*.072,-.5,0],[s*.07,0,0],[s*.065,.49,0]])
  const cuff=oval(torso,white,0,0,0,.048,.018,.048)
  const cap=oval(torso,green,...shoulder.toArray(),.068)
  wardrobe.push(choice=>{
   const jacket=choice==='winter'
   shoulder.x=(jacket?.19:.206)*tw*s
   cap.position.copy(shoulder)
   cap.scale.setScalar(jacket?.057:.068)
   const radius=jacket?.041:.048
   cuff.scale.set(radius,.018,radius)
   cap.material=fabric(jacket?green:choice==='summer'?navy:coal)
   cuff.material=fabric(choice==='winter'?white:coal)
   cuff.visible=choice!=='summer'
   short.traverse(o=>o.visible=choice==='summer')
  })
  const {hand,pose:curl}=studentHand(torso,s)
  if(view&&!girl&&s===-1){
   const watch=add(hand,undefined,0,.042,0)
   mesh(watch,new T.CylinderGeometry(.037,.037,.026,24),0x161a21).scale.x=.87
   mesh(watch,new T.CylinderGeometry(.019,.019,.008,24),metal,-.032,0,0).rotation.z=pi/2
   mesh(watch,new T.CylinderGeometry(.016,.016,.009,24),black,-.033,0,0).rotation.z=pi/2
   bar(watch,white,.0014,[-.038,0,.009],[-.038,0,0])
   bar(watch,white,.0014,[-.038,0,0],[-.038,.007,-.002])
   batchRigidParts(watch)
   wardrobe.push(choice=>watch.visible=choice==='summer')
  }
  const shoe=add(root)
  shoe.scale.set(.8,1,.94)
  for(let i=0;i<3;i++)bar(shoe,0xb3c2cb,.004,[-.031,.039-i*.002,-.04-i*.019],[.031,.039-i*.002,-.04-i*.019])
  oval(shoe,white,0,-.012,-.038,.076,.056,.142)
  oval(shoe,0xd1dce6,0,-.048,-.038,.079,.026,.146)
  tag(oval(shoe,girl?0xe27d6e:0x3f7894,0,.008,.052,.056,.030,.044),'shoeAcc')
  tag(oval(shoe,girl?0xe27d6e:0x3f7894,0,-.006,-.098,.052,.024,.040),'shoeAcc')
  return (phase,amount,ride,run=0,first,step,jump,shot)=>{
   const swing=Math.sin(phase)*s*amount,rest=(ride||first||step||jump?.y>0)?0:1-amount
   const hip=new V(s*.09*tw+torso.position.x,torso.position.y-.034,torso.position.z)
   shoe.rotation.x=0
   shoe.rotation.y=ride||step?0:-s*.11*(1-amount)
   const foot=shoe.position
   if(ride){
    foot.set(s*.126,.399+s*.15*Math.cos(phase),.034-s*.15*Math.sin(phase))
    bike.pedals[i](foot)
    foot.x=s*T.MathUtils.lerp(.265,.126,amount*amount)
    foot.y=T.MathUtils.lerp(.074,foot.y,amount)
    foot.z=T.MathUtils.lerp(-.08,foot.z,amount)
   }else if(step){
    const p=step(s)
    shoe.rotation.x=0
    foot.set(s*.106*tw,.074+p.y,-p.forward)
   }else{
    const stride=.72+.58*run,contact=1.04-.44*run
    const u=(phase/pi+(s<0?0:1)+contact/2)%2
    const recovery=Math.max(0,(u-contact)/(2-contact))
    const lift=Math.sin(pi*recovery)*amount
    const reach=stride*(contact/2-u+2*T.MathUtils.smoothstep(recovery,0,1))
    const roll=u<contact?.15*(1-T.MathUtils.smoothstep(u,0,.18))-.28*T.MathUtils.smoothstep(u,contact-.22,contact)
     :T.MathUtils.lerp(-.28,.15,recovery)
    const pitch=roll*amount-lift*(.12+.34*run+.29*Math.cos(pi*recovery))
    shoe.rotation.x=pitch
    const sole=Math.abs(Math.sin(pitch))*(pitch<0?.14:.08)
    foot.set(s*(.114-.027*amount-.033*run)*tw,.08+sole+lift*(.09+.16*run+.09*run*Math.cos(pi*recovery)),-reach*amount)
    if(shot?.paddle){
     foot.x+=s*.055+reach*amount*.4
     foot.z*=.08;shoe.rotation.x=0
    }
    if(shot?.dribble){
     foot.x+=shot.side*.5*reach*amount
     foot.z*=shot.forward
     shoe.rotation.x*=shot.forward
    }
    foot.z+=.12*run*lift+s*.027*rest
   }
   const airB=jump&&!ride?T.MathUtils.clamp((jump.y||0)/.16,0,1):0
   const airDir=jump&&!ride?T.MathUtils.clamp((jump.vy||0)/5.4,-1,1):0
   const rec=jump&&!ride?(jump.recoil||0):0
   if(airB>.001){
    const lead=Math.sin(phase)>=0?1:-1
    const isLead=s*lead>0
    const tuckY=.08+(.28+(isLead?.10:-.02))*(.65+.35*Math.max(0,airDir))
    const tuckZ=(isLead?-.14:.16)*(.7+.3*Math.abs(airDir))
    foot.x=T.MathUtils.lerp(foot.x,s*.105*tw,airB)
    foot.y=T.MathUtils.lerp(foot.y,tuckY,airB)
    foot.z=T.MathUtils.lerp(foot.z,tuckZ,airB)
    shoe.rotation.x=T.MathUtils.lerp(shoe.rotation.x,-.34,airB)
   }
   if(jump?.kick!==undefined){
    const a=s>0?jump.kick:0
    foot.set(s*.12,.08+.79*(1-Math.cos(a)),-.79*Math.sin(a))
    shoe.rotation.x=a*.72
   }
   // Two equal leg segments solve towards the ankle, knee bends forward.
   const delta=foot.clone().sub(hip),d=Math.min(.82,delta.length())
   // Relax the knees when standing instead of keeping a crouched cycling pose.
   const segment=(ride||step) ? .413 : T.MathUtils.lerp(d*.5+.002,.413,Math.max(amount,airB))
   const knee=hip.clone().lerp(foot,.5).addScaledVector(new V(0,-delta.z,delta.y),Math.sqrt(Math.max(0,segment**2-d*d/4))/Math.max(.001,d))
   thigh(hip,knee);shin(knee,foot)
   const wrist=hand.position,elbow=new V()
   curl(ride?1:airB>.2?.35:.16+.46*run)
   if(shot?.paddle){
    if(s>0)wrist.copy(shot.paddle)
    else wrist.set(-.31,1.05,-.29)
    wrist.y-=torso.position.y;wrist.x/=torso.scale.x
    elbow.lerpVectors(shoulder,wrist,.5);elbow.x+=s*.105;elbow.y-=.1;elbow.z+=.09
    hand.rotation.set(1.4,0,1.45*s);curl(.9)
   }else if(shot?.dribble&&s>0){
    wrist.set(.41/torso.scale.x,Math.max(.84,shot.ball.y+.14)-torso.position.y,-.25)
    elbow.lerpVectors(shoulder,wrist,.48);elbow.x+=.06;elbow.z+=.17
    hand.rotation.set(1.36,0,1.5)
   }else if(shot&&!shot.dribble){
    wrist.copy(shot.ball);wrist.y-=torso.position.y+.044;wrist.z+=.045;wrist.x=(wrist.x+s*.115)/torso.scale.x
    const dy=wrist.y-shoulder.y,dz=wrist.z-shoulder.z,d=Math.hypot(dy,dz)
    const bend=Math.sqrt(Math.max(0,.29**2-d*d/4))
    elbow.lerpVectors(shoulder,wrist,.5).addScaledVector(new V(.28*s,dz/d,-dy/d).normalize(),bend)
    hand.rotation.set(2.45,-s*.45,0)
   }else if(ride){
    wrist.set(s*.231,1.037,.04).applyQuaternion(bike.fork.quaternion).add(bike.fork.position)
    wrist.sub(torso.position).applyAxisAngle(new V(1,0,0),-torso.rotation.x)
    wrist.x/=torso.scale.x
    elbow.lerpVectors(shoulder,wrist,.51)
    elbow.x+=s*.038;elbow.z+=.112;elbow.y-=.095
    hand.rotation.set(pi/2,s*pi/2,0)
    hand.quaternion.premultiply(bike.fork.quaternion).premultiply(torso.quaternion.clone().invert())
   }else{
    let arm=-.15+s*.06*rest-.28*run-(.43+.13*run)*swing
    let bend=.32+s*.025*rest+.11*amount+1.14*run-.12*swing+(first?.18:0)*Math.max(0,-swing)
    if(airB>.001||rec>.005){
     arm=T.MathUtils.lerp(arm,-.28+.44*airDir,airB)-.22*rec
     bend=T.MathUtils.lerp(bend,.58+.14*Math.max(0,airDir),airB)+.28*rec
    }
    if(jump?.kick!==undefined)arm-=s*jump.kick*.55
    const flare=s*(.071+.024*run+.14*airB+.04*rec)
    elbow.set(shoulder.x+flare,shoulder.y-.295*Math.cos(arm),-.295*Math.sin(arm))
    wrist.set(elbow.x-s*(.008+.055*run)+s*.06*airB,elbow.y-.272*Math.cos(arm+bend),elbow.z-.272*Math.sin(arm+bend))
    hand.rotation.set(arm+bend,-s*.32*(1-amount),-s*.04*(1-amount))
   }
   const cuffPt=wrist.clone().lerp(elbow,outfit==='summer'?.05:.18)
   cuff.quaternion.setFromUnitVectors(up,elbow.clone().sub(wrist).normalize())
   if(outfit==='summer'){span(short,shoulder,shoulder.clone().lerp(elbow,.76),1);alignSeam(short)}
   upper(shoulder,elbow);sleeve(elbow,cuffPt);cuff.position.copy(cuffPt)
  }
 })
 return (t,phase,amount,ride,flight,remaining,run=0,first=false,lean=0,steer=0,step,jump=null,shot)=>{
  bike.fork.rotation.y=steer
  // Hide the head from the eye camera without losing its silhouette.
  if(head.layers.isEnabled(0)===first)head.traverse(o=>first?o.layers.disable(0):o.layers.enable(0))
  bike.frame.visible=ride
  const airB=jump&&!ride?T.MathUtils.clamp((jump.y||0)/.16,0,1):0
  const airDir=jump&&!ride?T.MathUtils.clamp((jump.vy||0)/5.4,-1,1):0
  const rec=jump&&!ride?(jump.recoil||0):0
  if(ride)for(const w of bike.wheels)w.rotation.x=-phase*2.6
  if(ride)torso.position.set(0,T.MathUtils.lerp(.89,.993,amount),T.MathUtils.lerp(-.095,.15,amount))
  else torso.position.set(first?0:-.025*amount*Math.cos(phase),
   .91+amount*((.021-.06*run)*Math.cos(2*phase)-.012*run)+.003*(1-amount)*Math.sin(2.6*t)+.03*airB-.09*rec,0)
  torso.rotation.x=ride?T.MathUtils.lerp(-.12,-.39,amount):-amount*(.082+.20*run)-.18*lean+airB*(-.10-.09*airDir)-.08*rec
  if(step){
   torso.position.y-=.055*amount
   torso.rotation.x-=step.lean
  }
  torso.rotation.z=ride||first?0:(.032+.015*run)*amount*Math.sin(phase)-.016*(1-amount)
  torso.rotation.y=ride||first?0:-(.09+.055*run)*amount*Math.sin(phase-.12)
  if(outfit==='winter'){
   // Let the hem ride up when the thigh lifts, keeping the collar in place.
   const lift=ride?.064:Math.max(amount*(.017+.027*run),.045*airB)
   winter.scale.y=1-lift/.53
   winter.position.y=lift
  }
  const idle=ride||first?0:1-amount
  lids.scale.y=1-.965*Math.pow(Math.max(0,Math.cos(1.63*t+.38*Math.sin(t))),175)
  head.rotation.y=-.74*torso.rotation.y+.12*idle*Math.sin(t*1.24)
  head.position.y=(outfit==='winter'?.654:outfit==='autumn'?.688:.674)+.006*idle*Math.sin(2.9*t)-(ride?0:.045*lean)
  head.position.z=(view?(girl?-.019:-.009):-.031)-(ride?0:.115*lean)
  head.rotation.x=-torso.rotation.x*.8+.02*Math.sin(t*2)
  if(view&&!girl){
   // Keep the throat curve just under the jaw across collar heights.
   collarNeck.position.y=head.position.y-.654+(ride?0:.045*lean)+.02*Math.max(0,head.rotation.x)
   head.rotation.x-=.028
  }
  tail.rotation.x=(.22+.24*run)*amount*Math.cos(phase*2)+.26*run+.05*Math.sin(t*2.4)-airDir*.34*airB+.15*rec
  tail.rotation.z=(.08+.06*run)*amount*Math.sin(phase)
  for(const pt of twinTails){
   pt.rotation.x=(.18+.22*run)*amount*Math.cos(phase*2)+.20*run+.04*Math.sin(t*2.4)-airDir*.36*airB+.16*rec
   pt.rotation.z=(.07+.05*run)*amount*Math.sin(phase)
  }
  // Lively subtle backpack bounce & girl charm sway + jump lag.
  bag.pack.position.y=.24+(.012+.018*run)*amount*Math.sin(phase*2)-airDir*.026*airB+.015*rec
  bag.pack.rotation.x=ride?-.04:-(.035+.05*run)*amount*Math.cos(phase*2)-airDir*.08*airB
  if(bag.charm)bag.charm.rotation.z=(.18+.18*run)*amount*Math.sin(phase-.4)+.06*Math.sin(t*3)+airB*.22*Math.sin(t*9)
  if(shot){torso.rotation.set(0,0,0);head.rotation.set(shot.paddle?-.18:.22,0,0)}
  sides.forEach(f=>f(phase,amount,ride,run,first,step,jump,shot))
 }
}

const cheekZ=x=>-.162+4.25*x*x

// Paint the belly and the shading on one surface so no shells intersect.
function babySkin(body){
 // Sections from the reference views: height, half-width, back and front depths.
 const sections=[
  [-.04,0,.034,-.034],[-.035,.081,.116,.057],[.004,.19,.213,.18],
  [.085,.278,.283,.269],[.173,.316,.311,.31],[.254,.325,.312,.321],
  [.371,.311,.286,.287],[.489,.271,.26,.218],[.579,.231,.245,.162],
  [.657,.18,.224,.136],[.727,.157,.207,.14],[.785,.146,.19,.145],
  [.817,.143,.18,.146],[.844,.14,.171,.146],[.871,.136,.16,.145],
  [.901,.129,.146,.142],[.936,.112,.122,.115],[.968,.078,.083,.084],
  [.985,.035,.038,.041],[.989,.012,.011,.016],[.99,0,-.002,.002]]
 const outline=new T.SplineCurve(sections.map(([y,r])=>new T.Vector2(r,y)))
 const depths=new T.SplineCurve(sections.map(([,,b,f])=>new T.Vector2(b,f)))
 const rows=180,cols=128,geo=new T.LatheGeometry(outline.getPoints(rows),cols)
 const pos=geo.attributes.position,colors=[],cream=new T.Color(0xffdb9b),amber=new T.Color(0xefab50),yellow=new T.Color(gold),peach=new T.Color(0xffcea2)
 const smooth=T.MathUtils.smoothstep
 const offsets=depths.getPoints(rows),smiling=pos.clone()
 for(let i=0;i<=cols;i++){
  const facing=-Math.cos(2*pi*i/cols)
  for(let j=0;j<=rows;j++){
   const k=i*(rows+1)+j,x=pos.getX(k),y=pos.getY(k)
   const {x:back,y:front}=offsets[j]
   // Keep the slight chin recess and taper the projecting lips into the cheeks.
   const lip=Math.exp(-((y-.833)**2)/.00042-((x/.074)**2))*Math.max(0,facing)
   pos.setZ(k,(back-front-(back+front)*facing)/2-.048*Math.exp(-((y-.834)**2)/.0026-((x/.11)**2))*Math.max(0,facing))
   // Recess the muzzle behind the open mouth, retaining the chin and cheeks.
   const recess=smooth(facing,.14,.51)*smooth(y,.578,.70)*(1-smooth(y,.896,.96))
   smiling.setZ(k,T.MathUtils.lerp(pos.getZ(k),cheekZ(x),recess))
   const patch=(x/.287)**2+((y-.356)/.228)**2
   const c=amber.clone().lerp(yellow,smooth(y,.04,.69))
   c.lerp(cream,(1-smooth(patch,.87,1.12))*smooth(facing,0,.42))
   c.lerp(peach,lip*.72)
   colors.push(c.r,c.g,c.b)
  }
 }
 geo.setAttribute('color',new T.Float32BufferAttribute(colors,3))
 geo.setAttribute('position',smiling)
 geo.computeVertexNormals()
 geo.morphAttributes.normal=[geo.attributes.normal.clone()]
 geo.setAttribute('position',pos)
 geo.morphAttributes.position=[smiling]
 geo.computeVertexNormals()
 return add(body,new T.Mesh(geo,new T.MeshStandardMaterial({vertexColors:true,roughness:.84})))
}

const paw=0x6c6045
// Sweep rounded, tapering arms through the moving shoulder, elbow and wrist.
function babyArm(body,s){
 const rings=32,n=24,geo=new T.BufferGeometry(),indices=[]
 const pos=new T.BufferAttribute(new Float32Array((rings+1)*n*3),3)
 for(let i=0;i<rings;i++)for(let j=0;j<n;j++){
  const a=i*n+j,b=i*n+(j+1)%n
  indices.push(a,b,a+n,b,b+n,a+n)
 }
 geo.setIndex(indices);geo.setAttribute('position',pos)
 const colors=[],cRoot=new T.Color(0xf8c258),cMid=new T.Color(gold),cPaw=new T.Color(paw)
 for(let i=0;i<=rings;i++){
  const t=i/rings
  const c=cRoot.clone().lerp(cMid,T.MathUtils.smoothstep(t,0,.22)).lerp(cPaw,T.MathUtils.smoothstep(t,.74,.98))
  for(let j=0;j<n;j++)colors.push(c.r,c.g,c.b)
 }
 geo.setAttribute('color',new T.Float32BufferAttribute(colors,3))
 const arm=add(body,new T.Mesh(geo,new T.MeshStandardMaterial({vertexColors:true,roughness:.84})))
 arm.frustumCulled=false
 const shoulder=new V(s*.108,.565,.022)
 const blendN=new V(s*.80,.56,.05).normalize(),tmpN=new V()
 const path=new T.CatmullRomCurve3([shoulder,new V(),new V(),new V(),new V()])
 const axis=new V(),side=new V(),point=new V()
 return (elbow,wrist)=>{
  path.points[1].lerpVectors(shoulder,elbow,.44).addScaledVector(new V(s,1,0),.022)
  path.points[2].copy(elbow)
  path.points[3].lerpVectors(elbow,wrist,.48).y-=.018
  path.points[4].copy(wrist)
  for(let i=0;i<=rings;i++){
   const t=i/rings,tangent=path.getTangent(t)
   path.getPoint(t,point)
   if(i===0)axis.set(0,1,0).cross(tangent).normalize()
   else axis.crossVectors(side,tangent).normalize()
   side.crossVectors(tangent,axis)
   const radius=(.084-.034*T.MathUtils.smoothstep(t,.42,1))*Math.sqrt(Math.min(1,t*18+.10))
   for(let j=0;j<n;j++){
    const angle=j*2*pi/n,a=radius*Math.cos(angle),b=radius*Math.sin(angle)
    pos.setXYZ(i*n+j,point.x+a*axis.x+b*side.x,point.y+a*axis.y+b*side.y,point.z+a*axis.z+b*side.z)
   }
  }
  pos.needsUpdate=true;geo.computeVertexNormals()
  const norm=geo.attributes.normal
  for(let i=0;i<=rings;i++){
   const t=i/rings
   if(t>=.28)break
   const w=1-T.MathUtils.smoothstep(t,0,.28)
   for(let j=0;j<n;j++){
    const k=i*n+j
    tmpN.fromBufferAttribute(norm,k).lerp(blendN,w*.85).normalize()
    norm.setXYZ(k,tmpN.x,tmpN.y,tmpN.z)
   }
  }
  norm.needsUpdate=true
 }
}
// Draw curved bands on the same cheek surface as the smiling morph.
function smile(body){
 const face=add(body),jaw=add(face,undefined,0,.866,0)
 function band(width,top,bottom,color,depth){
  const geo=new T.PlaneGeometry(2,1,64,1),p=geo.attributes.position
  for(let i=0;i<p.count;i++){
   const u=p.getX(i),x=u*width
   p.setXYZ(i,x,p.getY(i)>0?top(u):bottom(u),cheekZ(x)-depth)
  }
  geo.computeVertexNormals()
  add(jaw,new T.Mesh(geo,new T.MeshStandardMaterial({color,side:T.BackSide})))
 }
 const edge=u=>Math.sqrt(Math.max(0,1-u*u))
 band(.104,u=>-.04+.04*edge(u),u=>-.04-.12*edge(u)**1.53,0x351318,.0015)
 band(.088,u=>-.009-.024*u*u,u=>-.026-.016*u*u-.004*Math.abs(Math.sin(4*pi*u)),0xfff3df,.003)
 band(.047,u=>-.133+.025*edge(u),u=>-.133-.022*edge(u),0xe77271,.003)
 for(const s of [-1,1]){
  const lid=[[.047,.894],[.068,.906],[.088,.907],[.111,.887]]
  arc(face,0x442217,.005,lid.map(([x,y])=>[s*x,y,cheekZ(x)-.003]))
 }
 return {face,jaw}
}
function baby(root,girl,view){
 // Bank about the belly so the feet follow the turn without sliding off the hips.
 const pivot=add(root,undefined,0,.66,0),rig=add(pivot,undefined,0,-.66,0)
 const body=add(rig,undefined,0,.39,0),skin=babySkin(body)
 const eyes=add(body),{face,jaw}=smile(body)
 add(body,view,0,.895,-.178)
 const mouth=add(body)
 // Deadpan subtle horizontal slit tucked under the softly protruding snout (Fig. 5).
 arc(mouth,0x4b2c25,.0024,[[-.050,.831,-.167],[-.028,.833,-.188],[0,.834,-.195],[.028,.833,-.188],[.050,.831,-.167]])
 oval(mouth,0x381f1e,0,.833,-.194,.022,.0026,.0016)
 const sides=[-1,1].map(s=>{
  // Soft matte sage-olive sclera eyes matching Fig. 5 turnaround sheet (no blush!).
  const eye=add(eyes,undefined,.084*s,.898,-.108)
  eye.rotation.y=-s*.56
  eye.rotation.z=-s*.24
  oval(eye,0x9ba97d,0,0,0,.039,.043,.025)
  oval(eye,0x11100d,-s*.010,-.003,-.022,.021,.022,.009)
  oval(eye,white,-s*.015,.006,-.029,.0038)
  const arm=babyArm(body,s),hand=add(body)
  oval(hand,paw,0,0,0,.054,.048,.036)
  for(let i=-1;i<=1;i++)oval(hand,paw,-s*(.059-.007*i*i),.022*i,-.014,.046,.013,.017).rotation.z=s*(.18-.082*i)
  oval(hand,paw,-s*.038,.045,-.005,.037,.013,.017).rotation.z=-s*.26
  const leg=add(rig,undefined,s*.152,.43,0)
  const calf=profile(leg,gold,[[-.38,0],[-.344,.032],[-.275,.054],[-.146,.092],[-.022,.100],[.045,.074],[.105,0]],.93)
  const tones=[],{position:vertices,normal}=calf.geometry.attributes
  for(let i=0;i<vertices.count;i++){
   const y=vertices.getY(i)
   // Match the underside shading at the hip without locking the leg to the body.
   const x=leg.position.x+vertices.getX(i),z=vertices.getZ(i)
   const blend=T.MathUtils.smoothstep(y-.055*(Math.abs(x)/.27)**2,-.16,-.055)
   const hipNormal=new V(x,-.31,z-.025).normalize()
   new V().fromBufferAttribute(normal,i).lerp(hipNormal,blend).normalize().toArray(normal.array,i*3)
   const c=new T.Color(paw).lerp(new T.Color(0xefab50),T.MathUtils.smoothstep(y,-.34,-.20))
   tones.push(c.r,c.g,c.b)
  }
  calf.geometry.setAttribute('color',new T.Float32BufferAttribute(tones,3))
  calf.material=skin.material
  const foot=add(leg,undefined,0,-.379,0)
  foot.rotation.y=-s*.21
  // Flat, sleek duck-like 3-toed feet matching Fig. 5 detail view.
  oval(foot,paw,0,-.010,-.032,.074,.032,.112)
  oval(foot,paw,0,.008,.004,.044,.036,.054)
  for(let i=-1;i<=1;i++)oval(foot,paw,.046*i,-.018,-.108+.015*i*i,.028,.020,.072)
  return (t,phase,amount,flight,ha,pulse,run=0,step,shot,kick)=>{
   eye.scale.y=1-.93*Math.pow(Math.max(0,Math.cos(1.78*t)),180)
   const swing=s*Math.sin(phase)*amount,lift=Math.max(0,s*Math.cos(phase))*amount
   leg.rotation.x=(.58+.16*run)*swing
   if(kick!==undefined&&s>0)leg.rotation.x=kick
   leg.rotation.z=0
   leg.position.y=.43+(body.position.y-.39)+(.042+.028*run)*lift-.14*(1-Math.cos(leg.rotation.x))
   foot.rotation.x=-(.74+.14*run)*leg.rotation.x-(.20+.08*run)*lift
   if(step){
    const p=step(s)
    leg.rotation.x=Math.asin(T.MathUtils.clamp(p.forward/.379,-1,1))
    leg.position.y=.042+p.y+.379*Math.cos(leg.rotation.x)
    foot.rotation.x=-leg.rotation.x
   }
   if(flight){
    const {speed,rise,lift:h}=flight
    const sp=Math.min(1.25,speed),glide=T.MathUtils.clamp(sp,0,1)
    const kick=s*Math.sin(phase*1.65+.65)
    const hoverX=-.38+.26*kick
    const flyX=-.76-.22*sp+.18*kick-.12*rise
    leg.rotation.x=h*T.MathUtils.lerp(hoverX,flyX,glide)
    leg.rotation.z=s*h*(.09+.05*Math.cos(phase)-.04*glide)
    leg.position.y=.43+h*(.025+.025*kick)
    foot.rotation.x=-h*(.58+.16*glide+.12*s*Math.sin(phase*1.65))
   }
   const elbow=new V(s*.297,.399,-.132),wrist=hand.position
   wrist.set(s*.151,.307,-.319)
   hand.rotation.set(0,-s*.28,0)
   if(flight&&!ha){
    const {lift:h,speed,bank,rise}=flight
    const glide=T.MathUtils.clamp(speed,0,1)
    const stroke=phase+s*.22,flap=Math.sin(stroke),trail=Math.sin(stroke-.72)
    // Graceful 3D paddling oval when hovering -> swept-back undulating glider wings when soaring forward.
    const hoverEl=new V(s*(.34+.045*flap),.49+.12*flap+.04*s*bank,-.05+.11*Math.cos(stroke))
    const hoverWr=new V(s*(.47+.055*trail),.48+.22*trail+.06*s*bank,-.09+.20*Math.cos(stroke-.72))
    const flyEl=new V(s*(.33+.03*flap),.46+.06*flap+.04*s*bank+.05*rise,.14+.06*Math.cos(stroke))
    const flyWr=new V(s*(.48+.05*trail),.38+.09*trail+.07*s*bank+.08*rise,.32+.08*Math.cos(stroke-.72))
    elbow.lerp(hoverEl.lerp(flyEl,glide),h)
    wrist.lerp(hoverWr.lerp(flyWr,glide),h)
    hand.rotation.set(
     h*T.MathUtils.lerp(-.9+.36*flap,-1.35+.20*trail,glide),
     -s*(.28+h*T.MathUtils.lerp(1.4,2.1,glide)),
     s*h*(.26-.42*trail),'YXZ'
    )
   }else if(ha){
    const press=Math.sin(pulse+s*.36)
    elbow.set(s*(.299+.017*press),.395+.036*press,-.16)
    wrist.set(s*(.164+.014*press),.323+.026*press+.009*s,-.314+.012*press)
    hand.rotation.z=s*(.13+.105*press)
   }else if(amount){
    // Relaxed curved arm swing -> energetic higher pumping arms when running.
    const lead=s*Math.sin(phase+.2),trail=s*Math.sin(phase-.2)
    elbow.lerp(new V(s*(.33+.025*run),.39+.045*lead*lead+.03*run,(.18+.06*run)*lead+.05*run),amount)
    wrist.lerp(new V(s*(.37-.04*trail*trail-.02*run),.165+.15*run+(.14+.04*run)*trail*trail-.03*trail,(.33+.11*run)*trail-.045-.05*run),amount)
    hand.rotation.set(-(.88+.25*run)*trail*amount,-s*.28,s*amount*(1.15+.14*lead),'XYZ')
   }
   if(shot?.paddle&&s>0){
    wrist.copy(shot.paddle);wrist.y-=body.position.y
    elbow.set(.32,.4,-.14);hand.rotation.set(0,0,1.35)
   }else if(shot?.dribble&&s>0){
    wrist.set(.41,Math.max(.60,shot.ball.y+.14)-body.position.y,-.28)
    elbow.set(.32,.42,-.1);hand.rotation.set(0,0,1.35)
   }else if(shot&&!shot.dribble&&!shot.paddle){
    wrist.copy(shot.ball);wrist.x+=s*.13;wrist.y-=body.position.y+.04;wrist.z+=.04
    elbow.set(s*.26,.38+.55*(wrist.y-.38),-.21);hand.rotation.set(0,-s*.28,0)
   }
   arm(elbow,wrist)
  }
 })
 return (t,phase,amount,ride,flight,remaining,run=0,first=false,lean=0,steer=0,step,jump,shot)=>{
  const ha=remaining>0,elapsed=3-remaining
  const strength=ha?T.MathUtils.smoothstep(elapsed,0,.32)*T.MathUtils.smoothstep(remaining,0,.32):0
  const pulse=elapsed*17+.62*Math.sin(elapsed*5),beat=Math.sin(pulse)
  const rocking=Math.sin(elapsed*5.9-.9)
  eyes.visible=mouth.visible=!first&&!ha
  face.visible=!first&&ha
  skin.morphTargetInfluences[0]=ha?1:0
  jaw.scale.y=.22+strength*(.64+.16*beat+.08*rocking)
  const h=flight?.lift||0
  const sp=flight?Math.min(1.25,flight.speed):0
  if(flight&&!ha){
   const {bank,rise}=flight
   const bob=T.MathUtils.lerp(.13*Math.sin(t*2.6),.07*Math.sin(phase-.45),T.MathUtils.clamp(sp,0,1))
   pivot.position.y=.66+h*bob
   pivot.rotation.set(
    h*(-.26-.64*sp+.28*rise+.05*Math.sin(phase-.4)),
    h*.06*Math.sin(phase*.72),
    h*(.56*bank+.06*Math.sin(t*2.1)),'ZXY'
   )
  }else{
   pivot.position.y=.66
   pivot.rotation.set(0,0,-(.095+.065*run)*Math.sin(phase)*amount)
  }
  body.rotation.x=ha?strength*(.205+.205*rocking+.064*beat):-amount*(.105+.165*run)-(flight?0:.42*lean)
  body.rotation.y=ha?.081*strength*Math.sin(elapsed*5):-(.145+.065*run)*amount*Math.sin(phase)
  body.rotation.z=ha?.092*strength*Math.sin(elapsed*4):.045*amount*Math.cos(phase)
  body.position.y=.39+(ha?strength*(.015*beat-.022*(1-rocking)):(.024+.022*run)*Math.abs(Math.sin(phase))*amount)
  body.scale.z=1+(ha?strength*.041*beat:.011*Math.sin(t*3))
  if(step){
   pivot.rotation.z*=.35
   body.rotation.x-=step.lean
  }
  sides.forEach(f=>f(t,phase,amount,flight,ha,pulse,run,step,shot,jump?.kick))
 }
}
// Use the player rig for pedestrians and cyclists, with shared low-poly geometry.
// X/Z coordinates are straight, unobstructed stretches on the walk grid.
export function campusStudents(scene,camera,frustum,wardrobe,ground){
 const paths=[
  ['z',83.2,85,284,1.42],['z',121,85,284,1.36],['z',-44.2,92,214,1.48],
  ['x',316,76,135,1.28],['x',34.4,-130,-42,1.38],['z',169,-70,35,1.32],
  ['z',86.0,81,255,4.6],['z',118.8,81,255,4.9],['z',-46.0,92,214,4.4],
  ['x',36.8,-134,-42,4.5],['z',225,-17,180,4.7]
 ]
 const routes=Array.from({length:47},(_,j)=>paths[j<34?j%6:6+(j-34)%5])
 const batches=new Map(),material=new T.MeshLambertMaterial()
 const geoSig=g=>{
  if(g===sphere)return 'S'
  if(g===tube)return 'T'
  if(g===unitBox)return 'B'
  const pos=g.attributes.position,n=pos.count,a=pos.array
  const r=v=>Math.round(v*1000)
  return `${g.type}|${n}|${r(a[0])},${r(a[1])},${r(a[2])}|${r(a[n*3-3])},${r(a[n*3-2])},${r(a[n*3-1])}|${r(a[(n>>1)*3])},${r(a[(n>>1)*3+1])}`
 }
 // Each route always uses one rig. Allocate and upload only its own instances.
 const rigIds=routes.map((_,j)=>((j+Math.floor(j/6))%2)*3+(j*5+Math.floor(j/2))%3)
 const rigs=[[false,0],[false,1],[false,2],[true,0],[true,1],[true,2]].map(([girl,style],id)=>{
  const copies=rigIds.filter(k=>k===id).length
  const group=new T.Group(),pose=student(group,girl,null,style,wardrobe),pieces=[]
  group.traverse(o=>{
   if(!o.isMesh)return
   const g=o.geometry,p=g.parameters,key=geoSig(g)
   if(!batches.has(key)){
    let geo=g
    if(g===sphere)geo=new T.SphereGeometry(1,8,6)
    else if(g===tube)geo=new T.CylinderGeometry(1,1,1,6)
    else if(g===phalanx)geo=new T.CapsuleGeometry(1,2,2,5)
    else if(g.type==='CylinderGeometry'&&p.heightSegments===6)geo=new T.CylinderGeometry(p.radiusTop,p.radiusBottom,1,7,2)
    else if(g.type==='LatheGeometry')geo=new T.LatheGeometry(p.points.filter((_,i)=>i%6===0),10)
    else if(g.type==='TorusGeometry')geo=new T.TorusGeometry(p.radius,p.tube,5,18)
    else if(g.type==='TubeGeometry')geo=new T.TubeGeometry(p.path,8,p.radius,4)
    batches.set(key,{geo,capacity:0})
   }
   const batch=batches.get(key)
   batch.capacity+=copies
   pieces.push({o,batch,detail:g===sphere?o.scale.x<.055:g===tube?o.scale.x<.011:g.type==='TubeGeometry'||g===unitBox&&o.scale.x<.05})
  })
  return {group,pose,pieces}
 })
 for(const b of batches.values()){
  b.mesh=new T.InstancedMesh(b.geo,material,b.capacity)
  castActorShadow(b.mesh)
  b.mesh.frustumCulled=false
  b.mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
  scene.add(b.mesh)
 }
 const contacts=new T.InstancedMesh(new T.PlaneGeometry(1,1).rotateX(-pi/2),shadowMaterial(),routes.length)
 contacts.frustumCulled=false;scene.add(contacts)
 const footPrint=new T.Object3D()
 const position=new V(),bounds=new T.Sphere(position,2.2)
 const complexion=new T.Color(),hairCol=new T.Color(),hairAccCol=new T.Color()
 const bagMainCol=new T.Color(),bagSubCol=new T.Color(),bagStrapCol=new T.Color(),shoeAccCol=new T.Color()
 const hairPals=[0x1d1a22,0x2f212c,0x3b261d,0x261f1e,0x4a3123]
 const hairAccPals=[0xf27d6e,0x5da4d8,0xf2c14e,0x6dbf8b,0xb98ad6]
 const bagPals=[
  [0x243854,0x1b2b42,0x1e2f47], // navy
  [0xf1e8dc,0xe27d6e,0xe6d9c7], // cream + coral
  [0x6e2e36,0x4f2026,0x5e282f], // burgundy
  [0x3c6352,0x294639,0x335345], // forest sage
  [0x4c7fa6,0x355e7e,0x416f92], // sky blue
  [0xc79a40,0x8f6b24,0xa98030], // warm mustard
  [0x3c434d,0x2a2f36,0x333942], // charcoal slate
 ]
 const shoePals=[0x3f7894,0xe27d6e,0x4f916c,0xd4963f,0x5c688a]
 // Space starts around each round trip, even on short paths.
 const phases=routes.map((path,j)=>{
  const peers=routes.filter(r=>r===path).length
  const index=routes.slice(0,j).filter(r=>r===path).length
  return 2*(path[3]-path[2])*(index+.25)/peers
 })
 const people=routes.map(()=>new V()),passSide=new Int8Array(routes.length)
 const walkers=[{position:people[0],name:'同学',topic:'school'},{position:people[1],name:'同学',topic:'sport'}]
 let last=0
 function update(t,player,active){
  const elapsed=t-last;last=t
  contacts.count=0
  for(const b of batches.values())b.mesh.count=0
  routes.forEach(([axis,fixed,lo,hi,speed],j)=>{
   const chatting=active?.position===people[j]&&player
   if(chatting)phases[j]-=elapsed*speed
   const ride=speed>3,span=hi-lo,travel=t*speed+phases[j]
   const u=travel%(2*span),forward=u<span,p=lo+(forward?u:2*span-u)
   // Opposite flows keep right and change lanes gradually at each turnaround.
   const lane=fixed+(forward?1:-1)*.55*T.MathUtils.smoothstep(Math.min(p-lo,hi-p),0,1.6)
   if(axis==='z')position.set(lane,.055,p)
   else position.set(p,.055,lane)
   if(chatting)position.copy(people[j])
   else if(player&&player.y<1.7){
    const across=axis==='z'?'x':'z',gap=lane-player[across],ahead=Math.abs(p-player[axis])
    const width=ride?1.25:.88
    if(ahead>=3||Math.abs(gap)>width*2)passSide[j]=0
    else{
     if(!passSide[j])passSide[j]=gap<0?-1:1
     const side=passSide[j]
     position[across]+=side*Math.max(0,width-side*gap)*(1-T.MathUtils.smoothstep(ahead,width,3))
    }
   }else passSide[j]=0
   // Resolve remaining overlaps before culling, including riders sharing a path.
   for(let i=0;!chatting&&i<j;i++){
    const other=people[i],dx=position.x-other.x,dz=position.z-other.z
    const gap=ride?1.42:.78
    if(dx*dx+dz*dz>=gap*gap)continue
    const d=Math.hypot(dx,dz)
    if(d<.001)position.x+=gap
    else{position.x+=dx*(gap/d-1);position.z+=dz*(gap/d-1)}
   }
   position.y=ground(position.x,position.z,.055)+.005
   people[j].copy(position)
   const distance=position.distanceTo(camera.position)
   if(distance>180||!frustum.intersectsSphere(bounds))return
   const rig=rigIds[j],girl=Math.floor(rig/3),variant=rig%3
   const {group,pose,pieces}=rigs[rig]
   group.position.copy(position)
   group.rotation.y=chatting?Math.atan2(position.x-player.x,position.z-player.z):(axis==='z'?0:pi/2)+(forward?pi:0)
   group.scale.setScalar(.90+(j%5)*.019)
   footPrint.rotation.y=group.rotation.y
   footPrint.scale.set(ride?.86:1.1,1,ride?2.3:1.12)
   contacts.setMatrixAt(contacts.count++,footPrint.matrix.compose(position,footPrint.quaternion,footPrint.scale))
   pose(t+j,travel/(ride?.884:.72/pi)+j,chatting?0:1,ride,null,0)
   group.updateMatrixWorld()
   // Keep individual skin tones and accessories when changing uniforms.
   complexion.set([0xf1be92,0xd9a782,0xffccab][j%3])
   hairCol.set(hairPals[(j*3+variant)%hairPals.length])
   hairAccCol.set(hairAccPals[(j*2+variant)%hairAccPals.length])
   const bp=bagPals[(j*3+girl*2+variant)%bagPals.length]
   bagMainCol.set(bp[0]);bagSubCol.set(bp[1]);bagStrapCol.set(bp[2])
   shoeAccCol.set(shoePals[(j+variant*2)%shoePals.length])
   for(const {o,batch,detail} of pieces){
    if(!o.visible||detail&&distance>32||o.geometry===phalanx&&distance>12)continue
    const m=batch.mesh
    if(!ride&&o.userData.bike)continue
    m.setMatrixAt(m.count,o.matrixWorld)
    const pt=o.userData.part
    const col=pt==='hair'?hairCol
     :pt==='hairAcc'?hairAccCol
     :pt==='bagMain'?bagMainCol
     :pt==='bagSub'?bagSubCol
     :pt==='bagStrap'?bagStrapCol
     :pt==='shoeAcc'?shoeAccCol
     :o.material===mats.get(skin)?complexion
     :o.material.color
    m.setColorAt(m.count++,col)
   }
  })
  contacts.instanceMatrix.needsUpdate=true
  for(const {mesh} of batches.values())if(mesh.count){
   for(const attr of [mesh.instanceMatrix,mesh.instanceColor]){
    attr.clearUpdateRanges()
    attr.addUpdateRange(0,mesh.count*attr.itemSize)
    attr.needsUpdate=true
   }
  }
 }
 return {walkers,update}
}

function shadowMaterial(){
 const shade=document.createElement('canvas');shade.width=shade.height=64
 const ctx=shade.getContext('2d'),g=ctx.createRadialGradient(32,32,0,32,32,32)
 g.addColorStop(0,'#00000085');g.addColorStop(.46,'#00000035');g.addColorStop(1,'#00000000');ctx.fillStyle=g;ctx.fillRect(0,0,64,64)
 return new T.MeshBasicMaterial({map:new T.CanvasTexture(shade),transparent:true,depthWrite:false})
}

// The keeper faces the spot (+Z). The hip is the pivot for the dive.
export function tableOpponent(parent){
 const root=add(parent),clothes=[],pose=student(root,true,null,1,clothes)
 clothes.forEach(change=>change('summer'))
 root.rotation.y=pi
 const shadow=add(root,new T.Mesh(new T.PlaneGeometry(1.3,1.1),shadowMaterial()))
 shadow.rotation.x=-pi/2
 castActorShadow(root)
 let phase=0
 return (x,y,z,paddle,step)=>{
  root.position.set(x,y,z);phase+=step*5
  pose(performance.now()*.001,phase,Math.min(1,step*28),false,null,0,0,false,0,0,null,null,{paddle})
 }
}

export function defender(parent,jersey){
 const root=add(parent),rig=add(root,undefined,0,.86,0)
 const shadow=add(root,new T.Mesh(new T.PlaneGeometry(1.18,.83),shadowMaterial()),0,.005,0)
 shadow.rotation.x=-pi/2
 profile(rig,jersey,[[0,.16],[.29,.18],[.48,.225],[.53,.105]],.65)
 oval(rig,ink,0,0,0,.18,.13,.14)
 oval(rig,skin,0,.55,0,.075,.09,.07)
 const {head}=studentHead(false,0,null)
 add(rig,head,0,.69,0);head.rotation.y=pi
 const limbs=[]
 for(const s of [-1,1]){
  const leg=add(rig,undefined,s*.1),arm=add(rig,undefined,s*.19,.44)
  bar(leg,ink,.098,[0,0,0],[s*.055,-.39,.1])
  bar(leg,white,.066,[s*.055,-.39,.1],[s*.09,-.77,0])
  oval(leg,black,s*.09,-.79,.055,.075,.063,.15)
  bar(arm,jersey,.076,[0,0,0],[s*.105,-.27,-.045])
  bar(arm,skin,.054,[s*.105,-.27,-.045],[s*.16,-.46,.13])
  oval(arm,skin,s*.16,-.46,.13,.062)
  limbs.push({s,leg,arm})
 }
 castActorShadow(rig)
 let stride=0
 return {root,track(ball,distance){
  stride+=distance*5
  rig.rotation.y=Math.atan2(ball.x-root.position.x,ball.z-root.position.z)
  const swing=distance?Math.sin(stride)*.48:0
  rig.position.y=.86+.09*Math.abs(swing)
  for(const {s,leg,arm} of limbs){
   leg.rotation.x=s*swing;arm.rotation.x=-s*swing
  }
 }}
}

export function goalkeeper(parent){
 const rig=add(parent),jersey=0xff7826
 const shade=add(parent,new T.Mesh(new T.PlaneGeometry(1,1),shadowMaterial()))
 shade.rotation.x=-pi/2
 profile(rig,jersey,[[0,.155],[.28,.18],[.48,.226],[.53,.105]],.65)
 oval(rig,ink,0,0,0,.185,.13,.145)
 oval(rig,skin,0,.545,0,.077,.09,.074)
 const {head}=studentHead(false,0,null)
 add(rig,head,0,.69,0);head.rotation.y=pi
 const arms=[]
 for(const s of [-1,1]){
  const hip=[s*.105,0,0],knee=[s*.22,-.39,.155],ankle=[s*.32,-.765,0]
  bar(rig,ink,.099,hip,knee)
  bar(rig,jersey,.068,knee,ankle)
  oval(rig,ink,s*.22,-.39,.155,.084,.105,.08)
  oval(rig,black,s*.32,-.793,.058,.075,.062,.151)
  const arm=add(rig,undefined,s*.19,.435,0)
  bar(arm,jersey,.075,[0,0,0],[s*.295,0,.035])
  oval(arm,jersey,0,0,0,.084)
  bar(arm,ink,.06,[s*.295,0,.035],[s*.537,0,.16])
  oval(arm,white,s*.59,0,.17,.12,.085,.065)
  arms.push(arm)
 }
 castActorShadow(rig)
 return {rig,pose(side,u){
  rig.position.set(side*1.91*u,.86+.32*Math.sin(pi*u)-.26*u,-10.48)
  shade.position.set(rig.position.x,.004,-10.48)
  shade.scale.set(1.5+1.4*u,.95,1)
  rig.rotation.z=-side*1.27*u
  arms.forEach((a,i)=>a.rotation.z=(i?1:-1)*(-.83+2.18*u))
 }}
}

export function makePlayer(scene,wardrobe){
 const root=add(scene),models=[student,student,baby].map((create,i)=>{
  const group=add(root)
  if(i===1)group.scale.setScalar(.956)
  const view=new T.Object3D()
  return {group,view,pose:create(group,i===1,view,0,wardrobe)}
 })
 const shadow=add(root,new T.Mesh(new T.PlaneGeometry(1,1),shadowMaterial()))
 shadow.rotation.x=-pi/2
 castActorShadow(root)
 let phase=0,amount=0,stroke=0,run=0
 return {root,scale:id=>models[id].group.scale.x,
 shootPose(dt,id,shot,distance,jump){
  this.pose(dt,performance.now()*.001,id,distance,false,null,0,distance>dt*3.5,false,0,0,null,jump,shot)
 },
 eye:(id,out)=>models[id].view.getWorldPosition(out),pose(dt,t,id,distance,ride,flight,remaining,sprint=false,first=false,tilt=0,steer=0,steps,jump=null,shot){
  if(flight)stroke+=dt*(4.35+1.45*flight.speed+1.8*Math.abs(flight.rise))
  else stroke=0
  const airJump=!!(jump&&jump.y>.001&&!ride)
  run=T.MathUtils.damp(run,sprint&&!remaining&&!flight&&!ride?1:0,10,dt)
  const stride=id===2?.39:.52
  const rate=steps?pi/stride:id===2?(3.9-.65*run):pi/(.72+.58*run)
  if(!remaining&&!flight&&!airJump)phase+=ride?distance/.884:Math.min(dt*(14+4*run),distance*rate)
  amount=T.MathUtils.damp(amount,distance>.001&&!remaining&&!flight&&!airJump?1:0,14,dt)
  if(airJump){
   const sc=Math.max(.55,1-jump.y*.38)
   shadow.scale.set(1.08*sc,.84*sc,1)
   shadow.position.y=-jump.y
  }else{
   shadow.scale.set(ride?.92:1.08,ride?2.48:.84,1)
   shadow.position.y=0
  }
  shadow.material.opacity=airJump?Math.max(.10,1-jump.y):1
  shadow.visible=!flight
  models.forEach(({group},i)=>group.visible=i===id)
  const lean=first?T.MathUtils.smoothstep(tilt,.92,1.5):0
  let step
  if(steps&&!airJump){
   const scale=models[id].group.scale.x
   step=s=>{
    const cycle=((phase+pi/2)/pi+(s<0?1:0))%2
    const u=cycle%1,span=stride*amount,side=s*(id===2?.152:.1)
    let forward=(.5-u)*span,y
    if(cycle<1){
     const from=forward-span,to=forward+span
     const a=steps.height(from,side),b=steps.height(to,side)
     forward=T.MathUtils.lerp(from,to,T.MathUtils.smoothstep(u,0,1))
     y=T.MathUtils.lerp(a,b,T.MathUtils.smoothstep(u,b>a?0:.4,b>a?.6:1))
     y+=Math.sin(pi*u)*amount*(id===2?.105:.15)
    }else y=steps.height(forward,side)
    // Keep the swinging foot and both ends of the sole clear of step edges.
    y=Math.max(y,steps.height(forward,side),steps.height(forward+.15*scale,side),steps.height(forward-.08*scale,side))
    return {forward:forward/scale,y:(y-root.position.y)/scale}
   }
   step.lean=T.MathUtils.clamp(steps.rise*.55,-.06,.16)*amount
  }
  models[id].pose(t,flight?stroke:phase,amount,ride,flight,remaining,run,first,lean,steer,step,jump,shot)
 }}
}
