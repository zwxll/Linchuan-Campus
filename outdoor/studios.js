import * as T from 'three'
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'

// West teaching blocks share an east landing, 45 m apart.
export const studios=[
 {id:'TEACH_W2',name:'阅览室',address:'三教五楼东侧',keywords:'第三教学楼 子固楼 5楼 5层 5F 阅读 自习',y:14.4,door:156.558},
 {id:'TEACH_W1',name:'创客空间',address:'四教三楼东侧',keywords:'第四教学楼 子静楼 3楼 3层 3F 3D打印',y:7.2,door:111.558}
]

export function openStudios({batches,mats},decks){
 for(const {id,y,door} of studios){
  decks.push({x0:64.8,x1:65.6,z0:door-.8,z1:door+.8,y0:y},
   {x0:65.3,x1:76.85,z0:door-9.3,z1:door+1,y0:y})
  for(const b of batches.filter(b=>b.id===id)){
   const mat=mats[b.m].name.split('.')[0],p=b.pos
   const brick=mat==='陶砖',tile=mat==='西楼墙砖'
   const lining=id==='TEACH_W1'&&(tile||mat==='西楼白灰')
   const leaf=id==='TEACH_W2'&&['深灰金属','不锈钢栏杆','蓝绿玻璃','采光透玻'].includes(mat)
   if(!brick&&!lining&&!leaf)continue
   // Cut only the wall panel crossing the doorway, preserving the floors above and below.
   const x=brick?65.3:tile?65.174:65.19
   const z0=brick?(id==='TEACH_W2'?141:99):99.46,z1=brick?door+1.223:112.958
   const bottom=brick?3.6:y,top=brick?21.6:tile?8.72:10.46
   function remove(i){
    const u=p[3*i],h=p[3*i+1],z=p[3*i+2]
    if(leaf)return u>65.06&&u<65.26&&Math.abs(z-door)<.88&&h>y-.01&&h<y+2.7
    return u>x-.002&&u<x+(brick?.002:tile?.03:.062)&&h>bottom-.01&&h<top+.01&&z>z0-.01&&z<z1+.01
   }
   let n=0
   for(let i=0;i<b.idx.length;i+=3){
    if(remove(b.idx[i])&&remove(b.idx[i+1])&&remove(b.idx[i+2]))continue
    for(let j=0;j<3;j++)b.idx[n++]=b.idx[i+j]
   }
   if(n===b.idx.length)continue
   b.idx=b.idx.subarray(0,n)
   if(leaf)continue
   const width=brick?.025:tile?.028:.06
   function panel(a,c,l,r){
    if(c<=a)return
    const g=new T.BoxGeometry(width,c-a,r-l).translate(x+width/2,(a+c)/2,(l+r)/2)
    batches.push({...b,pos:g.attributes.position.array,idx:g.index.array,uv:g.attributes.uv.array,
     norm:Int8Array.from(g.attributes.normal.array,v=>v*127)})
   }
   panel(bottom,y,z0,z1)
   panel(y+2.66,top,z0,z1)
   panel(y,Math.min(y+2.66,top),z0,door-.86)
   panel(y,Math.min(y+2.66,top),door+.86,z1)
  }
 }
}

export function buildStudios(scene,boxes,cameraBoxes){
 return studios.map(({name,y,door})=>studio(scene,name,65.35,y,door-9.3,boxes,cameraBoxes))
}

function makerWall(){
 const c=document.createElement('canvas')
 c.width=2048;c.height=512
 const a=c.getContext('2d'),blue='#292f70'
 a.textAlign='center';a.textBaseline='middle'
 function text(t,x,y,h,color=blue){
  a.fillStyle=color;a.font='bold '+h+'px Microsoft YaHei, sans-serif';a.fillText(t,x,y)
 }
 for(const [x,y,t] of [[780,101,'无限创意'],[1165,101,'勇于创新'],[537,345,'乐于实践']]){
  a.save();a.translate(x,y);a.fillStyle=blue
  for(let j=0;j<12;j++){a.rotate(Math.PI/6);a.fillRect(-11,-87,22,22)}
  a.beginPath();a.arc(0,0,76,0,Math.PI*2);a.arc(0,0,57,0,Math.PI*2,true);a.fill()
  text(t.slice(0,2),0,-19,35);text(t.slice(2),0,19,35);a.restore()
 }
 text('⚒',553,145,148);text('✈',957,100,112)
 text('⚙',1404,210,204);text('创客空间',971,265,155,'#171945')
 a.fillStyle=blue;a.fillRect(825,350,535,82);a.fillRect(673,447,687,50)
 a.fillStyle='#f3bd24';a.fillRect(710,350,109,82)
 text('✦',765,392,74);text('M A K E R',1094,393,95,'white')
 text('酷爱机械—热衷实践   分享技术—交流思想',1016,471,33,'white')
 for(const [i,t] of ['3D打印实验室管理规范','3D打印实验室管理规定','机器人活动室管理制度','创客实验室管理制度'].entries()){
  const x=[12,209,1650,1847][i]
  a.fillStyle='#caa663';a.fillRect(x,71,188,310)
  a.fillStyle='#fafafa';a.fillRect(x+3,74,182,304)
  a.fillStyle='#2397b6';a.fillRect(x+3,74,182,20);a.fillRect(x+3,365,182,13)
  text(t,x+94,113,15,'#ac3032')
  a.fillStyle='#78797a'
  for(let j=0;j<24;j++)a.fillRect(x+14,134+j*9,j%5===4?113:160,2)
 }
 const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace;map.anisotropy=4
 const sign=new T.Mesh(new T.PlaneGeometry(6.7,1.67),new T.MeshBasicMaterial({map,transparent:true,depthWrite:false}))
 sign.rotation.y=Math.PI/2;sign.position.set(.19,2.11,5)
 return sign
}

function studio(scene,name,x0,y0,z0,boxes,cameraBoxes){
 const reading=name==='阅览室',group=new T.Group(),parts=[],lights=[]
 group.position.set(x0,y0,z0)
 const white=0xf8f5ee,wood=0xd9af79,steel=0x383a40,grey=0x545965,navy=0x253d7e
 function add(g,color,lit=false){
  const rgb=new T.Color(color),v=new Float32Array(g.attributes.position.count*3)
  for(let i=0;i<v.length;i+=3)rgb.toArray(v,i)
  g.setAttribute('color',new T.BufferAttribute(v,3))
  ;(lit?lights:parts).push(g.index?g.toNonIndexed():g)
 }
 function box(x,y,z,w,h,d,c,r=0,lit=false){
  const g=r?new RoundedBoxGeometry(w,h,d,1,r):new T.BoxGeometry(w,h,d)
  g.translate(x,y,z)
  // Keep walls, columns and overhead fixtures separate for the chase camera
  // before the reading room is merged into a single furniture mesh.
  if(reading&&(h>=2||y>2&&h>=.05)){
   g.computeBoundingBox()
   cameraBoxes.push(g.boundingBox.clone().translate(group.position).expandByScalar(.09))
  }
  add(g,c,lit)
 }
 function block(x,z,w,d){
  boxes.push(new T.Box3(new T.Vector3(x0+x-w/2,y0,z0+z-d/2),new T.Vector3(x0+x+w/2,y0+1.3,z0+z+d/2)))
 }
 function sofa(x,z,s,cream=false){
  const c=cream?0xffedc6:grey
  box(x,.19,z,2.05,.29,.76,c,.045)
  for(const a of [-1,1]){
   box(x+a*.45,.4,z-s*.06,.89,.16,.61,c,.055)
   box(x+a*.45,.67,z+s*.3,.89,.57,.2,c,.06)
   box(x+a*.96,.47,z,.16,.73,.8,c,.05)
   if(!cream)box(x+a*.55,.64,z+s*.1,.36,.35,.14,reading?0xb4b675:white,.065)
  }
 }
 function table(x,z,w,d,h){
  box(x,h,z,w,.055,d,wood,.012)
  for(const a of [-1,1]){
   for(const b of [-1,1])box(x+a*(w/2-.14),h/2,z+b*(d/2-.08),.05,h,.05,steel)
   box(x+a*(w/2-.14),.04,z,.05,.05,d-.12,steel)
  }
 }
 // The west doorway leads from the landing into the aisle behind the seats.
 box(5.76,-.055,5.1,11.52,.12,10.2,reading?wood:0xe8dfcf)
 box(-.21,-.05,9.3,.56,.11,1.7,0xbab8b2)
 box(5.76,3.25,5.1,11.52,.15,10.2,white)
 for(const z of [0,10.25]){
  box(5.76,1.6,z,11.52,3.2,.1,white)
  block(5.76,z,11.52,.1)
 }
 box(11.45,1.6,5.1,.12,3.2,10.2,white)
 block(11.45,5.1,.12,10.2)
 box(.07,1.6,4.22,.14,3.2,8.44,white)
 box(.07,2.92,9.3,.14,.56,1.72,white)
 for(const z of [8.48,10.12])box(-.08,1.33,z,.32,2.66,.08,steel)
 for(const h of [2.24,2.63])box(-.08,h,9.3,.32,.08,1.72,steel)
 box(-.08,2.44,9.3,.035,.32,1.56,0x607e87)
 const label=document.createElement('canvas')
 label.width=512;label.height=128
 const ctx=label.getContext('2d')
 ctx.fillStyle='#214d56';ctx.fillRect(0,0,512,128)
 ctx.fillStyle='white';ctx.textAlign='center';ctx.font='bold 76px Microsoft YaHei';ctx.fillText(name,256,91)
 const map=new T.CanvasTexture(label);map.colorSpace=T.SRGBColorSpace
 const plaque=new T.Mesh(new T.PlaneGeometry(1.24,.31),new T.MeshBasicMaterial({map}))
 plaque.rotation.y=-Math.PI/2;plaque.position.set(-.255,2.44,9.3);group.add(plaque)
 for(const x of [1.98,5.76,9.54]){
  box(x,1.78,.065,2.5,2.54,.02,0xdaf1ff,0,true)
  box(x,1.78,.087,.045,2.54,.04,white)
  box(x,2.28,.087,2.5,.045,.04,white)
 }
 for(const x of [1.98,5.76,9.54]){
  for(const side of [-1,1])for(let i=0;i<(reading?7:17);i++){
   box(x+side*(1.2-i*.072),1.77,.15+.042*(i%2),.085,2.65,.09,
    reading?(i%2?0xceb39a:0xf2ddc2):(i%2?0x8298b9:0xa3b8ce),.02)
  }
 }
 for(const x of [1.6,4.4,7.2,10])for(const z of [1.8,5,8.2]){
  if(!reading)box(x,3.24,z,1.48,.23,.13,white)
  box(x,3.107,z,reading?.64:1.46,.05,reading?.64:.12,white,0,true)
 }
 if(reading){
  for(let i=0;i<50;i++)box(5.76,.018,.15+i*.2,11.23,.01,.199,[0xd3ad7f,0xd8b889,0xe7c695,0xd0ae81][i%4])
  box(5.76,3.16,5.05,11.23,.05,10,white)
  for(let i=1;i<18;i++)box(.15+i*.62,3.13,5,.009,.012,9.95,0xc8c6bf)
  for(let i=1;i<16;i++)box(5.76,3.13,i*.62,11.22,.012,.009,0xc8c6bf)
  for(const x of [3,8.52]){
   box(x,1.58,4.45,.42,3.15,.42,white)
   box(x,2.99,5,.32,.14,9.94,white)
   box(x,3.09,5,.31,.05,9.94,0xffdd94,0,true)
  }
  for(const x of [1.88,4.12,7.4,9.64]){
   block(x,4.45,2.24,.43)
   box(x,.59,4.45,1.82,1.18,.035,0xc9bca8)
   for(let j=0;j<4;j++)box(x,.06+j*.37,4.45,1.85,.036,.39,white)
   for(const dx of [-.91,0,.91])box(x+dx,.61,4.45,.035,1.14,.38,white)
   for(let j=0;j<3;j++)for(let i=0;i<30;i++){
    const h=.24+.018*((i*7+j)%5),u=x-.84+i*.058+(i<15?-.015:.015)
    box(u,.08+j*.37+h/2,4.45,.054,h,.316,[navy,white,0x96343c,0x42495a,0x388a86,wood,white][(Math.floor(i/3)+j*2+Math.floor(x*4))%7])
    box(u,.14+j*.37,4.45,.054,.032,.32,white)
   }
  }
  for(const x of [1.79,4.37,7.15,9.73])for(const z of [2,6.85]){
   table(x,z,1.92,.84,.75)
   for(const s of [-1,1]){
    sofa(x,z+s*.94,s,z===2)
    if(z===2)box(x,.615,z+s*1.38,2.13,1.23,.065,wood)
   }
   block(x,z,2.09,2.8)
  }
 }else{
  group.add(makerWall())
  // Rotate the sofa against the west wall.
  const start=parts.length
  sofa(0,0,1)
  for(const g of parts.slice(start))g.rotateY(-Math.PI/2).translate(.62,0,5)
  table(1.75,5,.64,1.65,.44);block(1.15,5,1.93,2.1)
  box(11.32,1.79,5,.085,1.85,3.5,0x222934)
  for(const [x,z] of [[2,1.95],[2,7.85],[5.65,4.88],[8.95,2.45],[8.95,7.32]]){
   block(x,z,2.5,2.03)
   for(const s of [-1,1])for(const t of [-1,1]){
    box(x+s*.49,.79,z+t*.47,.978,.065,.938,s===t?0x88a9ed:0xb9de61)
    box(x+s*.9,.39,z+t*.86,.048,.78,.048,steel)
    for(const [u,v] of [[s*1.05,t*.39],[s*.39,t*.91]]){
     add(new T.CylinderGeometry(.175,.175,.06,16).translate(x+u,.46,z+v),navy)
     add(new T.CylinderGeometry(.032,.032,.42,8).translate(x+u,.23,z+v),steel)
     for(const a of [0,Math.PI/2])add(new T.BoxGeometry(.36,.04,.04).rotateY(a).translate(x+u,.04,z+v),steel)
    }
   }
   box(x,.92,z,.44,.2,.39,0xbec4ca)
   box(x,1.03,z,.46,.025,.41,navy)
   for(const s of [-1,1])box(x+s*.224,.93,z,.015,.1,.17,steel)
  }
  // Printer gantry, carriage, print bed and filament spool.
  box(1.5,.87,1.62,.65,.1,.55,white)
  for(const x of [1.23,1.77])box(x,1.19,1.62,.065,.57,.066,steel)
  box(1.5,1.47,1.62,.64,.065,.09,white)
  box(1.5,1.26,1.62,.54,.04,.04,steel)
  box(1.5,1.24,1.64,.12,.16,.13,white)
  box(1.5,1,1.62,.43,.035,.4,steel)
  add(new T.CylinderGeometry(.15,.15,.11,20).rotateZ(1.57).translate(1.84,1.17,1.62),0xb73329)
  box(6,.57,.56,1.8,1.13,.52,wood)
  for(let i=0;i<3;i++)for(let j=0;j<4;j++)box(5.4+j*.4,.2+i*.35,.81,.37,.29,.08,j?steel:0xa73731)
  box(10.4,.56,.58,1.45,1.06,.72,white,.045)
  box(10.4,.76,.95,1.31,.53,.05,navy)
  block(6,.55,1.8,.58);block(10.4,.58,1.45,.77)
 }
 for(const [list,material] of [[parts,new T.MeshLambertMaterial({vertexColors:true,emissive:0x383532})],[lights,new T.MeshBasicMaterial({vertexColors:true})]]){
  group.add(new T.Mesh(mergeGeometries(list),material))
 }
 scene.add(group)
 return group
}
