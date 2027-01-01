import {fleet} from './vehicles.js'
import * as T from 'three'

// Keep the two crossings, scooter groups and the compound entrance clear.
export const streetTrees=[26,35,47,56,65,73,83,92,116,123.5,134,145,152,161,170,183]
 .map((x,i)=>[x,360,5.15+(x*13%15)*.1,i%4===1?0:3])

// The street faces north (-Z), so the east shops appear on the left from campus.
const east=['小糕学姐','膳当家 黄焖鸡饭','飞视眼镜','桃酥小铺','稻道湘','正新鸡排','南昌拌粉','鲜果茶饮','文具书店','烘焙坊','餐饮小馆','便利店','眼镜店','早餐铺','文印店']
const west=['淘优食品超市','朴香村','马得利餐饮','沙县小吃','古茗 GOODME','面包房','五谷渔粉','芝士烤薯','米粉店','书店','牛肉面','文具店','快餐店','便利店','药房']
const palette=['#edbd33','#223765','#79202a','#c44327','#14704d','#ae2022','#89353c','#347580','#254d56','#ce7437','#733d2b','#297559','#79202a','#cf5a25','#366080',
 '#892436','#921d2b','#853339','#c05926','#543623','#446673','#5b9a37','#aa3934','#815138','#153750','#ca6024','#2874a3','#a12f30','#427a51','#ae2824']

// One atlas keeps grilles readable at street level without thousands of thin meshes.
function streetAtlas(){
 const c=document.createElement('canvas')
 c.width=2048;c.height=1024
 const g=c.getContext('2d')
 let seed=203
 const random=()=> (seed=seed*16807%2147483647)/2147483647
 function tile(i,bg){
  g.setTransform(1,0,0,1,i%8*256,Math.floor(i/8)*128)
  g.fillStyle=bg;g.fillRect(0,0,256,128)
 }
 function label(s,size,color,y){
  g.font='bold '+size+'px "Microsoft YaHei",sans-serif'
  g.textAlign='center';g.fillStyle=color;g.fillText(s,128,y,232)
 }
 ;[...east,...west].forEach((s,i)=>{
  tile(i,palette[i])
  g.fillStyle='#ffffff44';g.fillRect(8,10,240,2);g.fillRect(8,114,240,2)
  label(s,Math.min(49,224/s.length),i===0?'#543c22':'#fff9dd',73)
  label(['欢迎光临  ·  学成路店','上顿渡店   营业中','临川一中对面'][i%3],13,i===0?'#543c22':'#fff1da',102)
 })
 tile(30,'#d9d4c6');label('文  景  苑',78,'#694722',93);label('文  景  苑',78,'#cca455',89)
 tile(31,'#ad2429');label('招租学生',46,'#ffdb76',57);label('房屋出租',31,'#fff9ef',103)
 for(let i=0;i<16;i++){
  tile(32+i,['#38454b','#5e6d73','#42474a','#475253'][i%4])
  g.fillStyle=i%3?'#ffffff2e':'#e7ddc699'
  g.fillRect(6,6,35+13*(i%5),116);g.fillRect(207,6,43,116)
  g.fillStyle='#252d32';g.fillRect(0,0,256,9);g.fillRect(0,0,8,128)
  g.fillStyle='#d5d1c5';g.fillRect(124,0,6,128);g.fillRect(0,38,256,4)
  g.strokeStyle='#dedbcd';g.lineWidth=7;g.strokeRect(4,4,248,120)
  if(i!==6&&i!==11){
   g.fillStyle='#e4e1d4c9'
   for(let k=8;k<256;k+=i<8?14:8)g.fillRect(k,0,2,128)
   for(let k=12;k<128;k+=18)g.fillRect(0,k,256,1.5)
  }
 }
 for(let i=0;i<6;i++){
  tile(48+i,'#1c272c')
  g.fillStyle='#445358';g.fillRect(4,7,248,40)
  for(let j=0;j<3;j++){
   g.fillStyle='#0d1519';g.fillRect(5,56+j*22,245,4)
   for(let k=0;k<20;k++){
    g.fillStyle=['#b55d38','#ffe2a0','#6c8a89','#af3030','#799448'][(k*k+j+i)%5]
    g.fillRect(k*12+8,46+j*22,8,10)
   }
  }
  g.fillStyle='#25292c';g.fillRect(i%2?16:134,14,95,114)
  const reflection=g.createLinearGradient(0,0,15,128)
  reflection.addColorStop(0,'#11182199');reflection.addColorStop(.4,'#a4c5d468');reflection.addColorStop(1,'#859b991e')
  g.fillStyle=reflection;g.fillRect(0,0,256,128)
  for(const x of (i%3===0?[10,211]:i%3===1?[211]:[])){
   g.fillStyle=['#f7ecda','#b34227','#dfb65c'][i%3];g.fillRect(x,33,34,53)
   g.fillStyle='#6c301c';g.beginPath();g.arc(x+17,56,13,0,Math.PI*2);g.fill()
   g.fillStyle='#f2b666'
   for(let k=0;k<22;k++)g.fillRect(x+8+random()*15,48+random()*15,3,3)
   g.fillStyle='#391f19';g.fillRect(x+4,74,26,3)
  }
  for(let k=0;k<6;k++){g.fillStyle='#bbb8ab';g.fillRect(k*50,0,3,128)}
  g.fillStyle=palette[i];g.fillRect(0,71,256,6)
 }
 tile(54,'#a6a5a2');g.fillStyle='#75736d'
 for(let k=0;k<128;k+=6)g.fillRect(0,k,256,2)
 tile(55,'#cec9bc');g.fillStyle='#3e4444';g.beginPath();g.ellipse(92,64,74,57,0,0,Math.PI*2);g.fill()
 g.strokeStyle='#959488';g.lineWidth=3
 for(let k=1;k<=6;k++){g.beginPath();g.ellipse(92,64,11*k,8*k,0,0,Math.PI*2);g.stroke()}
 tile(56,'white')
 // Four terracotta and two chalk render samples, one double-window bay per tile.
 for(let i=0;i<6;i++){
  tile(57+i,['#c0806c','#bf806d','#be7c65','#c5846e','#d3cfc4','#c9c6be'][i])
  for(let y=0;y<128;y+=5)for(let x=0;x<256;x+=10){
   g.fillStyle=random()<.5?'#ffffff09':'#401c160b';g.fillRect(x,y,9.5,4.6)
  }
  for(let k=0;k<260;k++){
   const x=random()*256,y=random()*128
   g.fillStyle='#402d2310';g.fillRect(x,y,random()*2,random()*27)
  }
  for(const x of [63,192]){
   const stain=g.createLinearGradient(0,87,0,128)
   stain.addColorStop(0,'#301b1639');stain.addColorStop(1,'#301b1600')
   g.fillStyle=stain;g.fillRect(x-32,87,64,41)
   for(let k=0;k<15;k++)g.fillRect(x-30+random()*58,87,1+random()*2,random()*40)
  }
  const edge=g.createLinearGradient(0,0,256,0)
  edge.addColorStop(0,'#321e1877');edge.addColorStop(.19,'#321e1800');edge.addColorStop(.86,'#321e1800');edge.addColorStop(1,'#321e1855')
  g.fillStyle=edge;g.fillRect(0,0,256,128)
 }
 const light=document.createElement('canvas')
 light.width=1024;light.height=512
 const l=light.getContext('2d')
 l.fillStyle='black';l.fillRect(0,0,1024,512)
 l.drawImage(c,0,0,2048,384,0,0,1024,192)
 l.drawImage(c,0,384,1792,128,0,192,896,64)
 l.drawImage(c,0,768,1536,128,0,384,768,64)
 for(const i of [33,36,42,45]){
  const x=i%8*128,y=Math.floor(i/8)*64
  l.fillStyle='#f4b871';l.fillRect(x+4,y+4,120,56)
  l.fillStyle='#422c23';l.fillRect(x+62,y+4,4,56);l.fillRect(x+4,y+19,120,3)
  for(let j=6;j<124;j+=6)l.fillRect(x+j,y+4,1,56)
 }
 const [map,emissiveMap]=[c,light].map(canvas=>{
  const t=new T.CanvasTexture(canvas);t.colorSpace=T.SRGBColorSpace;t.anisotropy=4;return t
 })
 return new T.MeshLambertMaterial({map,vertexColors:true,emissiveMap,emissive:0xffffff,emissiveIntensity:0})
}

export function southStreet(group,addSolid,addSlab,closeDetails,pillars){
 const mat=streetAtlas(),cube=new T.BoxGeometry()
 const tint=new T.Color(),pos=[],uv=[],rgb=[],norm=[],idx=[]
 // Front faces use an atlas cell, sides take their plain return colour.
 const box=(...args)=>part(cube,...args)
 function part(shape,x,y,z,w,h,d,color,tile=56,side=false){
  const first=pos.length/3,a=shape.attributes
  for(let j=0;j<a.position.count;j++){
   const front=side?Math.abs(a.normal.getX(j))>.9:a.normal.getZ(j)<0,k=front?tile:56
   pos.push(x+a.position.getX(j)*w,y+a.position.getY(j)*h,z+a.position.getZ(j)*d)
   norm.push(a.normal.getX(j),a.normal.getY(j),a.normal.getZ(j))
   tint.set(front&&k!==56?0xffffff:color)
   rgb.push(tint.r,tint.g,tint.b)
   uv.push((k%8+.025+.95*a.uv.getX(j))/8,1-(Math.floor(k/8)+.035+.93*(1-a.uv.getY(j)))/8)
  }
  for(const j of shape.index.array)idx.push(first+j)
 }
 const ivory=0xe0dbcf,grey=0x8c8983,dark=0x3e4141,brick=0xc48168
 // The surrounding city helpers use a foundation datum 1.7 m below the street.
 const solid=(x,y,z,w,h,d,color)=>addSolid(x,z,w,d,h,color,y-h/2+1.7)
 solid(105,-.87,368,164,1.82,24,0xaaa49d)
 solid(105,-.91,395,164,1.84,30,0x8b8981)
 for(const x of [48,105,162]){
  addSlab(x,405,48,11,21,0xc6a581)
  solid(x,19.48,405,48.6,.38,11.6,grey)
  for(const s of [-1,1])solid(x+s*13,20.55,405,4,1.8,5,ivory)
 }
 for(const x of [98,112]){
  solid(x,1.03,387,6,2,1,0x695a50)
  solid(x,2.13,387,6.1,.2,1.1,grey)
 }
 for(const side of [-1,1]){
  const center=105+side*46
  const annexX=105+side*7.75,sideX=105+side*5.12
  const towerW=76.5,towerCenter=105+side*48.75,bayW=towerW/5
  solid(center,2.29,371.5,82,4.52,15,0x554c45)
  solid(center,4.56,371.5,82.4,.3,15.8,0xb89b82)
  solid(annexX,4.74,371.5,5.4,.08,14.8,0x76746f)
  solid(annexX,4.94,364.15,5.5,.46,.24,0xc2bcb0)
  solid(annexX,5.20,364.15,5.6,.08,.32,grey)
  solid(annexX,4.94,378.85,5.5,.46,.24,0xc2bcb0)
  solid(annexX,5.20,378.85,5.6,.08,.32,grey)
  solid(sideX,4.94,371.5,.24,.46,14.9,0xc2bcb0)
  solid(sideX,5.20,371.5,.32,.08,15.0,grey)
  solid(towerCenter,18.21,372,towerW,27,14,brick)
  solid(towerCenter,34.71,372,towerW,6,14,ivory)
  solid(towerCenter,37.8,372,towerW+.2,.18,14.25,grey)
  for(const z of [365.1,378.9])solid(towerCenter,38.2,z,towerW,.64,.16,ivory)
  for(let j=0;j<15;j++){
   const x=105+side*(5+(j+.5)*82/15),id=j+(side<0?15:0)
   box(x,3.59,363.72,5.43,1.48,.68,dark,id)
   box(x,1.45,363.98,5.19,2.8,.12,dark,j%8===3?54:48+id%6)
   box(x-2.6,1.46,363.8,.22,2.86,.49,grey)
   box(x,2.82,363.44,5.42,.1,.86,dark)
   box(x,4.34,363.31,5.44,.07,.28,grey)
   if(j%8!==3){
    const door=x+(id%2?.97:-.97)
    for(const s of [-1,1]){
     box(door+s*.09,1.21,363.86,.035,.58,.065,ivory)
     box(x+s*2.39,1.44,363.87,.085,2.74,.13,ivory)
    }
    box(door,.105,363.61,1.98,.12,.68,grey)
   }
  }
  for(let j=0;j<5;j++){
   const x=towerCenter+(j-2)*bayW
   solid(x,21.22,364.65,4.35,33.02,.75,ivory)
   solid(x,39.05,373.5,4.3,2.3,4,0xd3cec2)
   solid(x,40.28,373.5,4.6,.18,4.3,grey)
   for(const s of [-1,1]){
    box(x+s*2.08,22.2,364.17,.23,35,.35,ivory)
    box(x+s*4.85,21.2,364.9,.115,33,.14,0xe6ccae)
    box(x+s*1.36,39.21,364.2,.16,3,.2,ivory)
   }
   for(let k=0;k<5;k++)box(x,38.03+k*.33,364.22,4,.13,.17,grey)
   for(let f=0;f<11;f++){
    const y=6.21+f*3,b=j*11+f+(side+1)*3
    for(const s of [-1,1]){
     box(x+s*4.91,y,364.986,5.48,3,.024,brick,f<9?57+(b+(s+1)*1.5)%4:61+b%2)
     box(x+s*4.85,y-.66,364.82,.15,.086,.18,grey)
    }
    box(x,y,364.21,3.9,2.54,.17,dark,40+(b*3+j*f)%8)
    box(x,y-1.32,364.11,4,.12,.3,ivory)
    if(f>0&&f<6&&b%3===1)box(x,y-.42,364.08,2.34,1.05,.08,grey,31)
    if(f%2===0)box(x,y-1.45,364.965,bayW,.104,.09,ivory)
    for(const [i,dx] of [-6.20,-3.45,3.45,6.20].entries()){
     const n=b*7+i*3+(f*j)%5
     box(x+dx,y,364.94,1.72,1.44,.14,grey,32+n%8)
     if(n%5<3){
      const u=x+dx+Math.sign(dx)*.44
      box(u,y-1.07,364.73,.87,.51,.55,ivory,55)
      box(u,y-1.36,364.7,.97,.055,.64,dark)
      const pipe=x+Math.sign(dx)*4.85
      box((pipe+u)/2,y-1.12,364.8,Math.abs(pipe-u),.047,.05,0xd6bfa5)
      for(const s of [-1,1])box(u+s*.29,y-1.51,364.83,.05,.29,.09,0x51433c)
     }
     box(x+dx,y,379.03,1.67,1.5,.08,dark,32+(n+3)%8)
    }
    box(x,y,379.1,3.9,2.5,.22,grey,40+b%8)
    if(j<4)box(x+bayW/2,y,364.97,.79,2.74,.09,0x55382f)
   }
  }
  for(const s of [-1,1]){
   const x=towerCenter+s*(towerW/2+.03)
   for(let f=0;f<11;f++){
    const y=6.21+f*3
    for(const offset of [-4.25,0,4.25]){
     const tile=offset===0||f>=9?61+f%2:57+f%4
     box(x,y,372+offset,.14,3,4.25,ivory,tile,true)
    }
    box(x+s*.09,y,372,.09,1.55,1.35,dark,32+f%8,true)
    if(f%2===0)box(x+s*.08,y-1.45,372,.07,.104,13.95,ivory)
   }
  }
 }
 // Short cross streets at the ends, pavement joints and parking strip.
 for(const x of [18,194]){
  solid(x,-.91,382,9.8,1.8,52,0x686666)
  for(let i=-4;i<=4;i++)box(x+i,.005,358,.52,.02,3.6,ivory)
  for(let i=0;i<7;i++)box(x,.005,364+i*6,.13,.02,2.7,ivory)
 }
 for(const x of [62,148]){
  box(x,.053,357.55,77,.02,3,0x757371)
  for(let j=0;j<=13;j++)box(x-37.7+j*5.8,.071,357.55,.08,.015,2.6,ivory)
  box(x,.07,359,76,.022,.09,ivory)
 }
 for(let x=24;x<187;x+=3)box(x,.047,361.5,.025,.013,4.8,grey)
 for(const [x] of streetTrees){
  pillars.push(new T.Box3(new T.Vector3(x-.21,0,359.79),new T.Vector3(x+.21,3,360.21)))
  box(x,.075,360,1.56,.07,1.56,0x695745)
  for(const s of [-1,1]){
   box(x+s*.8,.12,360,.1,.16,1.7,grey)
   box(x,.12,360+s*.8,1.5,.16,.1,grey)
  }
 }
 // A small row of parked electric scooters leaves a clear walking strip by the shops.
 const scooters=fleet(group,'scooter',27)
 let parkedCount=0
 for(const start of [42,69,86,96,111,120,139,153,178]){
  pillars.push(new T.Box3(new T.Vector3(start-.23,0,359.05),new T.Vector3(start+2.11,1.14,360.78)))
  for(let j=0;j<3;j++){
   const x=start+j*.94,z=359.8+j%2*.23
   const paint=[0x973838,0xe1d6b5,0x377185,0x3f5365,0xc58370][(start+j)%5]
   scooters.place(parkedCount++,x,.045,z,Math.PI,paint)
  }
 }
 scooters.finish(closeDetails,60)
 // Hatching on the school side, inside the bollards and clear of the traffic lanes.
 const stripe=new T.BoxGeometry(.095,.009,3.22)
 for(const s of [-1,1]){
  const diagonal=stripe.clone().rotateY(s*Math.PI/4)
  for(let j=-4;j<=4;j++)part(diagonal,104+j*2.28,.056+s*.005,330.49,1,1,1,0xd8ac49)
  box(104,.067,330.49+s*1.14,20.6,.012,.1,0xd8ac49)
  box(104+s*10.26,.067,330.49,.1,.012,2.26,0xd8ac49)
 }
 // Stone gateway, recessed lintel, tiled coping and central crest.
 for(const x of [100.62,109.38]){
  solid(x,3.3,366.8,.63,6.6,.8,grey)
  solid(x,.45,366.8,.97,.9,1.1,dark)
  solid(x,6.05,366.8,.94,1.18,1.05,ivory)
 }
 solid(105,5.26,366.8,10,.34,1.2,dark)
 solid(105,5.96,366.8,10,1.06,1,ivory)
 for(const x of [101.42,108.58]){
  box(x,6.21,366.17,.15,1.95,.32,grey)
  box(x,7.21,366.17,.28,.15,.35,dark)
 }
 box(105,5.96,366.24,4.2,1,.18,grey,30)
 for(let j=0;j<3;j++)solid(105,6.58+j*.17,366.8,9.92-j*.64,.17,1.63-j*.32,dark)
 solid(105,7.25,366.8,1.17,.51,.95,ivory)
 solid(105,7.58,366.8,1.38,.15,1.12,dark)
 const geo=new T.BufferGeometry()
 for(const [name,values,size] of [['position',pos,3],['uv',uv,2],['color',rgb,3],['normal',norm,3]])
  geo.setAttribute(name,new T.Float32BufferAttribute(values,size))
 geo.setIndex(idx);geo.computeBoundingBox()
 const mesh=new T.Mesh(geo,mat)
 mesh.name='学成路 · 文景苑沿街立面'
 mesh.receiveShadow=true
 group.add(mesh)
 closeDetails.push({mesh,range:200})
 // Municipal median traffic guardrail + double yellow centerline on 学成路 (z = 344.0).
 {
  const segs=[[-17,72],[84,120],[132,258]],cz=344.0,dum=new T.Object3D()
  const steelMat=new T.MeshStandardMaterial({color:0xdde2e6,roughness:.38,metalness:.42})
  const capMat=new T.MeshStandardMaterial({color:0xc2c9d0,roughness:.4,metalness:.48})
  const baseMat=new T.MeshStandardMaterial({color:0x25282c,roughness:.9,metalness:.08})
  const yellowMat=new T.MeshStandardMaterial({color:0xd4a93d,roughness:.85,metalness:0})
  const steel=[],caps=[],flanges=[],pyramids=[],yellows=[]
  const push=(arr,x,y,z,sx,sy,sz)=>arr.push([x,y,z,sx,sy,sz])
  for(const [lo,hi] of segs){
   const len=hi-lo,mid=.5*(lo+hi),n=Math.round(len/3),step=len/n
   push(steel,mid,.96,cz,len,.044,.048)
   push(steel,mid,.21,cz,len,.042,.044)
   push(yellows,mid,-.020,cz-.14,len,.012,.09)
   push(yellows,mid,-.020,cz+.14,len,.012,.09)
   for(let i=0;i<=n;i++){
    const x=lo+i*step
    push(flanges,x,-.012,cz,.38,.036,.42)
    push(pyramids,x,.075,cz,.92,1,1.06)
    push(steel,x,.56,cz,.062,.96,.062)
    push(caps,x,1.045,cz,.074,.026,.074)
    if(i<n){
     for(let k=1;k<=14;k++)push(steel,x+k/15*step,.585,cz,.022,.75,.026)
    }
   }
  }
  const addInst=(name,geo,m,list,cast=true)=>{
   const im=new T.InstancedMesh(geo,m,list.length)
   im.name=name
   im.castShadow=cast
   im.receiveShadow=true
   list.forEach(([x,y,z,sx,sy,sz],i)=>{
    dum.position.set(x,y,z);dum.scale.set(sx,sy,sz);dum.rotation.set(0,0,0)
    dum.updateMatrix();im.setMatrixAt(i,dum.matrix)
   })
   im.instanceMatrix.needsUpdate=true
   im.computeBoundingSphere()
   group.add(im)
  }
  const unit=new T.BoxGeometry(1,1,1)
  const pyr=new T.CylinderGeometry(.10,.25,.14,4).rotateY(Math.PI/4)
  addInst('学成路 · 护栏杆件',unit,steelMat,steel,true)
  addInst('学成路 · 护栏立柱顶盖',unit,capMat,caps,true)
  addInst('学成路 · 护栏底座板',unit,baseMat,flanges,true)
  addInst('学成路 · 护栏配重座',pyr,baseMat,pyramids,true)
  addInst('学成路 · 双黄线',unit,yellowMat,yellows,false)
 }
 return mat
}
