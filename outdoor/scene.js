import {streetTrees} from './south-street.js'
import {openStudios,buildStudios} from './studios.js'
import {lakeBridge} from './lake-bridge.js'
import {traffic} from './traffic.mjs'
import {fleet} from './vehicles.js'
import {landscape,turf} from './vegetation.js'
import {cement,marking,curb,roadMaps,roadNoise,concrete,wornPaint,stoneEdge} from './road-surface.js'
import {lakeShift,bankOffset,extendAdminRoad,modelGround,parkBenches,adminPorch,westPorch,internationalPorch} from './floors.mjs'
import {buildSouthGate} from './south-gate.js'
import {buildEastGate} from './east-gate.js'
import {Reflector} from 'three/addons/objects/Reflector.js'
import * as T from 'three'
import {actorShadows} from './actor-shadows.js'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
import {decodeLCP3,isLCP3} from './model-codec.js'
import {campusStudents} from './avatar.js'
import {buildClassrooms} from './classrooms.js'
import {buildHallExterior} from './hall-exterior.js'
import {buildHall} from './hall.js'
import {buildSurroundings} from './surroundings.js'
import {applyFinishDepth} from './finish-depth.js'
import {winterBranches} from './winter-branches.js'
import {makeSnow} from './snow.js'
async function saveCachedModel(url,cacheName,chunks){
  try{navigator.storage?.persist?.()}catch{}
 if(!url||!chunks.length)return
 try{
  const blob=new Blob(chunks,{type:'application/octet-stream'})
  if(window.caches){
   const cache=await caches.open(cacheName)
   const abs=new URL(url,location.href).href
   const keys=await cache.keys()
   await Promise.all(keys.filter(k=>k.url.includes('campus.bin')&&k.url!==abs).map(k=>cache.delete(k)))
   await cache.put(url,new Response(blob,{headers:{'Content-Type':'application/octet-stream','Content-Length':String(blob.size)}}))
   return
  }
 }catch{}
 try{
  const buf=await new Blob(chunks).arrayBuffer()
  const r=indexedDB.open('linchuan-campus-idb',1)
  r.onupgradeneeded=()=>{r.result.createObjectStore('models')}
  r.onsuccess=()=>{
   const tx=r.result.transaction('models','readwrite'),store=tx.objectStore('models')
   store.clear();store.put(buf,url)
  }
 }catch{}
}
export async function unpack(s,onProgress){
 if(typeof s!=='string'){
  const response=await s
  if(!response.ok)throw Error('Model download failed')
  const fromCache=!!window.__campusHit
  if(fromCache)return new Response(response.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer()
  const total=Number(response.headers.get('content-length'))||(typeof modelBytes==='number'?modelBytes:0)
  let stream=response.body
  if(typeof TransformStream!=='undefined'&&stream){
   let loaded=0,last=0
   const chunks=[]
   stream=stream.pipeThrough(new TransformStream({
    transform(chunk,controller){
     chunks.push(chunk.slice())
     loaded+=chunk.byteLength
     const now=performance.now()
     if(onProgress&&(now-last>50||loaded===total)){last=now;onProgress(loaded,total)}
     controller.enqueue(chunk)
    },
    flush(){
     if(window.__campusUrl)saveCachedModel(window.__campusUrl,window.__campusCache||'linchuan-campus-v1',chunks)
    }
   }))
  }
  return new Response(stream.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer()
 }
 let bytes
 if(Uint8Array.fromBase64)bytes=Uint8Array.fromBase64(s)
 else{
  const binary=atob(s)
  bytes=new Uint8Array(binary.length)
  for(let i=0;i<binary.length;i++)bytes[i]=binary.charCodeAt(i)
 }
 return new Response(new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer()
}
// Mirror the real skyline, trees, pavilion and bridge on the existing inland water footprint.
function lakeMirror(geometry,time){
 const source=Reflector.ReflectorShader
 const shader={...source,
  vertexShader:'varying vec2 bank;\n'+source.vertexShader.replace('vUv =','bank=position.xy; vUv ='),
  fragmentShader:'varying vec2 bank; uniform float clockTime;\n'+source.fragmentShader
   .replace('vec4 base = texture2DProj( tDiffuse, vUv );',`
     vec2 p=bank;
     float t=clockTime;
     float ripple=sin(p.y*3.2+.6*t+sin(p.x*1.5+.5*t))+.45*sin(p.y*5.1-.5*t+cos(p.x*2.1+.4*t));
     float wave=sin(p.x*2.0+p.y*2.8-.4*t)+.45*sin(p.y*4.6+sin(p.x*2.4)+.5*t);
     vec2 distortion=vec2(wave*.00045,ripple*.00085)*smoothstep(2.,18.,vUv.w);
     vec2 uv=clamp(vUv.xy/vUv.w+distortion,vec2(.002),vec2(.998));
     vec4 base=texture2D(tDiffuse,uv);
     float fresnel=1.-clamp(cameraPosition.y/max(vUv.w,.01),0.,1.);
     vec3 deep=color*(.88+.06*sin(p.x*.42+p.y*.28)+.04*wave);
     vec3 lake=mix(deep,base.rgb*vec3(.90,.95,.88),.42+.36*fresnel*fresnel);
     if(p.y>30.)lake=mix(vec3(.032,.057,.053),lake,.44);
     lake+=.022*pow(max(0.,ripple*.62),8.);
   `).replace('blendOverlay( base.rgb, color )','lake')
 }
 const geo=geometry.clone().translate(0,-.06,0).rotateX(Math.PI/2)
 const mirror=new Reflector(geo,{shader,color:0x3d5136,textureWidth:innerWidth>800?768:384,textureHeight:innerWidth>800?768:384,multisample:0,clipBias:.0001})
 mirror.rotation.x=-Math.PI/2
 mirror.position.y=.06
 mirror.material.uniforms.clockTime=time
 return mirror
}
// Partition only the continuous perimeter railing, so that getting near one gate
// does not submit the bars on all four sides of the campus.
function railSections(g){
 const p=g.attributes.position,idx=g.index.array,sections=new Map()
 for(let i=0;i<idx.length;i+=3){
  const cell=32*Math.floor(p.getX(idx[i])/80)+Math.floor(p.getZ(idx[i])/80)
  if(!sections.has(cell))sections.set(cell,[])
  sections.get(cell).push(idx[i],idx[i+1],idx[i+2])
 }
 return Array.from(sections.values(),indices=>{
  const section=new T.BufferGeometry()
  section.setAttribute('position',p)
  section.setAttribute('normal',g.attributes.normal)
  section.setIndex(indices)
  const bounds=new T.Box3(),point=new T.Vector3()
  for(const i of indices)bounds.expandByPoint(point.fromBufferAttribute(p,i))
  section.boundingBox=bounds
  section.boundingSphere=bounds.getBoundingSphere(new T.Sphere())
  return section
 })
}

// Keep the original meshes for picking and close views. Build a single vertex-coloured
// shell per distant building from its existing faces, without changing the GLB.
const roofFinish=/^(礼堂天蓝顶|屋顶石板|银灰金属顶|风雨操场白金属顶|金属屋顶|食堂混凝土顶|深炭平顶|公寓陶棕顶|宿舍浅陶瓦|泰柏棕红顶|国际部瓦面|西教蓝灰顶|国际部天蓝顶|五六教银灰坡顶|看台顶棚灰)$/
// Distant shells merge roofs and walls into one mesh. Preserve the roof mask
// when batching so the snow does not disappear as the camera pulls back.
function snowOnRoofs(material,frostLevel,merged){
 material.onBeforeCompile=shader=>{
  shader.uniforms.frostLevel=frostLevel
  const mask=merged?'roofMask':'1.0'
  shader.vertexShader=(merged?'attribute float roofMask;':'')+'varying float snowUp;\n'+shader.vertexShader.replace('#include <begin_vertex>',
   '#include <begin_vertex>\n snowUp='+mask+'*smoothstep(.45,.95,normal.y);')
  shader.fragmentShader='varying float snowUp; uniform float frostLevel;\n'+shader.fragmentShader.replace('#include <color_fragment>',
   '#include <color_fragment>\n diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.81,.87,.93),snowUp*frostLevel*frostLevel*.86);')
 }
}
function buildingLevels(scene,buildings,frostLevel){
 const blocks=new Map()
 for(const mesh of buildings){
  const id=mesh.userData.id
  if(!/^(TEACH_|DORM_|CONN_|INFO|HALL|STAFF|ADMIN|CANTEEN|GYM|YOUTH|U01)/.test(id))continue
  const m=mesh.material
  if(mesh.userData.nearOnly||m.transparent||m.map||/窗灯|灯罩|礼堂檐灯|走廊内墙|礼堂绿玻|采光透玻/.test(m.name))continue
  if(!blocks.has(id))blocks.set(id,[])
  blocks.get(id).push(mesh)
 }
 const levels=[],material=new T.MeshLambertMaterial({vertexColors:true})
 snowOnRoofs(material,frostLevel,true)
 const a=new T.Vector3(),b=new T.Vector3(),c=new T.Vector3()
 for(const parts of blocks.values()){
  const positions=[],normals=[],colors=[],indices=[],trim=[],roofMask=[]
  for(const {geometry:g,material:m} of parts){
   if(/楼梯不锈钢|不锈钢栏杆|楼梯踢面|楼梯防滑条|楼梯侧帮|梯间墙裙|楼梯间陶砖隔墙|教室内墙|教室门木|教室门框|门坎石|教室地砖|讲台台阶|西楼白灰|西楼墙砖|西楼小砖|隔间板|隔间开门板|米白布帘|布帘褶影|空位绿标|保洁蓝桶|拖把木杆|西窗铝框|卫生制度蓝|洗手图淡青|门厅白展板|宣传展板蓝|校庆横幅红|门厅黑板绿|温馨提示粉|西梯粉贴|东梯红石/.test(m.name))continue
   const {position:p,normal:n}=g.attributes,index=g.index.array
   const nArr=n.array,nScale=n.normalized?1/127:1
   const ids=new Int32Array(p.count).fill(-1)
   const roof=roofFinish.test(m.name)?1:0
   const rgb=m.color.toArray()
   if(/玻璃|浅窗/.test(m.name)){rgb[0]+=.03;rgb[1]+=.045;rgb[2]+=.06}
   function vertex(i){
    if(ids[i]<0){
     ids[i]=positions.length/3
     positions.push(p.getX(i),p.getY(i),p.getZ(i))
     normals.push(nArr[i*3]*nScale,nArr[i*3+1]*nScale,nArr[i*3+2]*nScale)
     colors.push(...rgb)
     roofMask.push(roof)
    }
    return ids[i]
   }
   // Drop sub-pixel trim on the repeated rectangular facade panels only.
   const panels=index.length%36===0&&p.count*3===index.length*2&&index.length>720
   const detail=/米白石材|深灰金属|屋顶石板|标语金字|朱红|楼牌边红|西梯钢网|圆顶缝线/.test(m.name)
   for(let i=0;i<index.length;i+=3){
    const u=index[i],v=index[i+1],w=index[i+2]
    let target=indices
    if(panels||detail){
     a.fromBufferAttribute(p,u)
     b.fromBufferAttribute(p,v).sub(a)
     c.fromBufferAttribute(p,w).sub(a)
     const area=b.cross(c).lengthSq()
     if(panels&&area<.09)continue
     if(detail&&area<.0036)target=trim
    }
    target.push(vertex(u),vertex(v),vertex(w))
   }
  }
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(positions,3))
  g.setAttribute('normal',new T.Float32BufferAttribute(normals,3))
  g.setAttribute('color',new T.Float32BufferAttribute(colors,3))
  g.setAttribute('roofMask',new T.Uint8BufferAttribute(roofMask,1))
  // Keep fine trim at the end of the same index buffer for a cheaper distant view.
  const coarseCount=indices.length
  for(const index of trim)indices.push(index)
  g.setIndex(indices);g.computeBoundingBox()
  const shell=new T.Mesh(g,material)
  shell.castShadow=shell.receiveShadow=true
  scene.add(shell)
  levels.push({shell,parts,bounds:g.boundingBox,coarseCount,far:true})
 }
 return (eye,view,walking)=>{
  for(const level of levels){
   const {shell,parts,bounds}=level
   const distance=bounds.distanceToPoint(eye)
   const far=level.far=distance>(level.far?40:48)&&!parts[0].material.wireframe
   shell.visible=far&&(!view||view.intersectsBox(bounds))
   shell.geometry.setDrawRange(0,walking&&distance>125?level.coarseCount:Infinity)
   for(const mesh of parts)mesh.visible=!far&&(mesh.material.name!=='楼梯不锈钢'||distance<28)
  }
 }
}

// The exported lawn also contains clipped hedges and eight cylindrical topiaries.
function refineGrounds({batches,mats}){
 for(const b of batches){
  const name=mats[b.m].name,p=b.pos
  // The exported hall tapers eastward. Match the straight extension wall at x=198.2.
  if(b.id==='HALL'&&['礼堂天蓝顶','屋顶石板','白模 · 主体'].includes(name)){
   for(let i=0;i<p.length;i+=3){
    if(p[i]>194.6&&p[i+1]>15.5)p[i]+=3.2*(256-p[i+2])/33.5
   }
  }
  if(b.id==='TEACH_TB'&&(name==='花坛深绿'||name==='灰白幕墙')){
   for(let i=0;i<p.length;i+=3){
    if(p[i]>=150.19&&p[i]<=153.81&&p[i+2]>209.5&&p[i+2]<210.5&&p[i+1]<1.2){
     p[i]=p[i]<152?153:154
     p[i+2]=p[i+2]<210?208.9:210.4
     if(p[i+1]>.1)p[i+1]+=.22
    }
   }
  }
  // Align the three shore treads with the lake paths.
  if(!b.id&&name==='风雨操场台阶灰'){
   for(let i=0;i<p.length;i+=3){
    if(Math.abs(p[i]+65)<3&&Math.abs(p[i+2]+41.5)<11&&p[i+1]>.1)p[i+1]-=.04
   }
  }
  if(!b.id&&name==='国旗红'){
   for(let i=0;i<p.length;i+=3){
    if(Math.abs(p[i]+67)<.2&&Math.abs(p[i+2]+46.5)<.5)p[i]+=.14
   }
  }
  let old
  if(!b.id&&['白模 · 主体','浅灰 · 暂估体块','屋顶石板','水沟压顶白'].includes(name)){
   old=i=>Math.abs(p[3*i]+65)<3.1&&Math.abs(p[3*i+2]+41.5)<9.1
  }
  // The shared wall material pushes markings into the asphalt. The east junction
  // uses its own paint, with the crosswalk aligned to the side street.
  if(!b.id&&name==='白模 · 主体'){
   const previous=old
   old=i=>previous(i)||(p[3*i]>261&&p[3*i+1]<0&&p[3*i+2]>-54&&p[3*i+2]<141)
  }
  if(b.id==='TEACH_W1'&&['东门台阶灰','楼间路缘石','深灰金属','不锈钢栏杆'].includes(name)){
   old=i=>p[3*i]>55.6&&p[3*i]<65.6&&p[3*i+2]>251.7&&p[3*i+1]<1.3
  }
  if(b.id==='TEACH_TB'&&(name==='门厅石材'||name==='不锈钢栏杆')){
   old=i=>p[3*i]>=145.9&&p[3*i]<=162.01&&p[3*i+2]>=206.49&&p[3*i+1]<1.7
  }
  // Flare the granite portal above its original footprint.
  if(b.id==='ADMIN'&&name==='门廊灰石'){
   for(let i=0;i<p.length;i+=3){
    if(p[i+1]>3.8&&p[i+2]>291)p[i+2]+=.87
   }
  }
  // Replace the old entrance steps and sloping rail, retaining the canopy and glazing.
  if(b.id==='ADMIN'&&(name==='门廊灰石'||name==='不锈钢栏杆')){
   old=i=>name==='门廊灰石'?p[3*i+1]<.71:
    Math.abs(p[3*i]-38.1)<.05&&p[3*i+2]>288.61&&p[3*i+1]<1.8
  }
  if(old){
   let count=0
   for(let i=0;i<b.idx.length;i+=3){
    if(old(b.idx[i])&&old(b.idx[i+1])&&old(b.idx[i+2]))continue
    for(let j=0;j<3;j++)b.idx[count++]=b.idx[i+j]
   }
   b.idx=b.idx.subarray(0,count)
  }
  if(['湖水面','北湖红砖岸','水沟块石','风雨操场红砖道','北湖草坪','风雨操场台阶灰','国旗红','苏铁棕干','苏铁深绿'].includes(name)){
   for(let i=0;i<p.length;i+=3){
    const x=p[i],z=p[i+2]
    if(name==='风雨操场台阶灰'||name==='国旗红'){
     if(Math.abs(x+65)<3&&Math.abs(z+41.5)<11)p[i+2]-=lakeShift+(name==='国旗红'?0:z<-40?1:-1)
    }else if(name.startsWith('苏铁')){
     if(x>-77&&x<-68&&z>-52&&z<-46)p[i+2]-=4.7
     if(x>-61.6&&x<-58.4&&z>-60&&z<-56)p[i+2]-=1.8
    }else if(name==='风雨操场红砖道'&&x>-71&&x<-67&&z<-54&&z>-58){
     // The approach terminates at the fixed diagonal road.
     p[i+2]-=Math.min(bankOffset(x,z),Math.max(0,z+56))
    }else p[i+2]-=bankOffset(x,z)
   }
  }
  if(name==='草坪'&&!b.id){
   const grass=[],hedge=[]
   for(let i=0;i<b.idx.length;i+=3){
    const a=b.idx[i],c=b.idx[i+1],d=b.idx[i+2]
    const top=Math.max(p[3*a+1],p[3*c+1],p[3*d+1])
    if(top>1)continue // Replaced with rounded crowns below.
    const group=top>.3?hedge:grass
    group.push(a,c,d)
   }
   b.idx=new Uint32Array(grass)
   if(hedge.length)batches.push({...b,m:mats.findIndex(m=>m.name==='庭院深绿篱'),idx:new Uint32Array(hedge)})
  }
  if(b.id==='TRACK'&&/^展板(白底|红饰|蓝饰|金饰)$/.test(name)){
   for(let i=2;i<p.length;i+=3)p[i]=41.66+(p[i]-41.66)/6
  }
  // Remove the two diagonal bank ends that cross the rectangular culvert.
  if(!b.id&&(name==='溪岸毛石'||name==='浅灰 · 暂估体块')){
   const end=j=>p[3*j]>-50&&p[3*j]<-47.4&&p[3*j+2]>=39.69&&p[3*j+2]<40.24
   let count=0
   for(let i=0;i<b.idx.length;i+=3){
    if(end(b.idx[i])||end(b.idx[i+1])||end(b.idx[i+2]))continue
    for(let j=0;j<3;j++)b.idx[count++]=b.idx[i+j]
   }
   b.idx=b.idx.subarray(0,count)
  }
  if(name==='湖水面'||name==='涵洞混凝土'||name==='涵洞锈红栏'){
   for(let i=0;i<p.length;i+=3){
    const x=p[i],z=p[i+2]
    if(name==='湖水面'){
     if(Math.abs(z-39.7)<.01&&x>-50&&x<-47){
      p[i]=x<-49?-50.83:-47.79
      p[i+2]=39.58
     }
    }else if(name==='涵洞锈红栏'){
     p[i+2]-=.34
     p[i+1]=.17+(p[i+1]-.09)*.55
    }else if(z>41){
     p[i]=x<-50.9?-50.92:x<-50?-50.4:x<-47.7?-48.34:-47.84
     p[i+1]=p[i+1]>.1?.43:.02
    }
   }
  }
  if(/^(旗台浓绿篱|庭院深绿篱|红叶绿篱\.001)$/.test(name)){
   for(let i=0;i<p.length;i+=3){
    if(Math.abs(p[i]-105)<8.5&&Math.abs(p[i+2]-65)<8.3&&p[i+1]>.5)
     p[i+1]=name.startsWith('红')?.84:.68
   }
  }
 }
}

function buildPorch(scene,pillars,porch){
 const slabs=[],rails=[]
 for(const [a,b,c,d,h,k,alongZ] of porch){
  const slab=new T.BoxGeometry(b-a,1,d-c),p=slab.attributes.position
  // Recess the ends of stacked courses to avoid coplanar faces.
  if(a===37.88)slab.translate((.7-h)*.006,0,0)
  for(let i=0;i<p.count;i++)p.setY(i,p.getY(i)<0?.035:(alongZ?p.getZ(i):p.getX(i))<0?h:k)
  slab.computeVertexNormals()
  slabs.push(slab.translate((a+b)/2,0,(c+d)/2))
 }
 // Granite slab joints run across the landing and continue down the risers.
 const stone=new T.MeshStandardMaterial({color:0xa5a39f,roughness:.78})
 stone.onBeforeCompile=s=>{
  s.vertexShader='varying vec3 porch;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nporch=position;')
  s.fragmentShader='varying vec3 porch;\n'+s.fragmentShader.replace('#include <map_fragment>',`
   vec3 n=abs(normalize(cross(dFdx(porch),dFdy(porch))));
   vec2 q=(porch.xz-vec2(43.8,292.2))/vec2(.96,.4);
   if(porch.x<57. && porch.z>252.2 && porch.z<256.81){
    q.x=(porch.x-54.6)/1.2;
    float rib=porch.z*26.;
    diffuseColor.rgb*=1.05-.13*smoothstep(.6,1.,cos(6.283185*rib))*(1.-smoothstep(.2,.55,fwidth(rib)));
    if(abs(porch.x-55.8)>1.)diffuseColor.rgb*=.55;
   }
   vec2 dist=abs(fract(q+.5)-.5),aa=max(fwidth(q),vec2(.0001));
   vec2 joint=1.-smoothstep(vec2(0.),aa+vec2(.005,.012),dist);
   float grain=fract(sin(dot(floor(porch*240.),vec3(9.13,53.1,71.7)))*4375.);
   diffuseColor.rgb*= (.75+.25*n.y)*(.91+.17*grain)*(1.-.32*max(joint.x*(1.-n.x),joint.y*(1.-n.z)));
  `)
 }
 const stairs=new T.Mesh(mergeGeometries(slabs),stone)
 stairs.receiveShadow=stairs.castShadow=true
 scene.add(stairs)
 function pipe(a,b,r){
  const delta=b.clone().sub(a)
  const tube=new T.CylinderGeometry(r,r,delta.length(),10)
  tube.applyQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),delta.normalize()))
  rails.push(tube.translate((a.x+b.x)/2,(a.y+b.y)/2,(a.z+b.z)/2))
 }
 function rail(x,y,z,u,v,w){
  const a=new T.Vector3(x,y,z),b=new T.Vector3(u,v,w),count=Math.ceil(a.distanceTo(b)/1.4)
  pillars.push(new T.Box3(new T.Vector3(Math.min(x,u)-.02,0,Math.min(z,w)-.02),new T.Vector3(Math.max(x,u)+.02,Math.max(y,v)+1,Math.max(z,w)+.02)))
  for(let i=0;i<=count;i++){
   const p=a.clone().lerp(b,i/count)
   pipe(p,p.clone().setY(p.y+.96),.023)
  }
  for(const h of [.15,.35,.55,.75,.96])pipe(a.clone().setY(y+h),b.clone().setY(v+h),h===.96?.033:.014)
 }
 if(porch===westPorch){
  for(const x of [54.7,56.9])rail(x,.5,252.2,x,.08,256.8)
 }else if(porch===internationalPorch){
  rail(151.4,.09,210.44,147.6,.33,210.44)
  rail(147.6,.33,210.44,146.06,.33,210.44)
  rail(146.06,.33,210.44,146.06,.33,207.36)
  rail(146.06,.33,207.36,147.6,.33,207.36)
  rail(147.6,.33,207.36,154,.6,207.36)
  rail(147.6,.33,208.9,154,.6,208.9)
 }else{
  rail(36.5,.08,292.14,33.1,.39,292.14)
  rail(33.1,.39,292.14,31.56,.39,292.14)
  rail(31.56,.39,292.14,31.56,.39,288.86)
  rail(31.56,.39,288.86,33.1,.39,288.86)
  rail(33.1,.39,288.86,37.88,.7,288.86)
  rail(33.1,.39,290.5,37.88,.7,290.5)
  rail(37.88,.7,290.5,37.88,.7,292.2)
 }
 const guard=new T.Mesh(mergeGeometries(rails),new T.MeshStandardMaterial({color:0xd1d5d6,metalness:.34,roughness:.26}))
 guard.castShadow=true
 scene.add(guard)
}

function adminForecourt(scene,mats,pillars){
 // Leave a 5.8 m driving aisle between the tiled apron and the bays.
 const lines=[]
 for(let i=0;i<=18;i++)lines.push(new T.BoxGeometry(.1,.006,5.1).translate(10+2.75*i,.039,303.6))
 for(const z of [301,306.2])lines.push(new T.BoxGeometry(49.6,.006,.1).translate(34.75,.039,z))
 const paint=new T.Mesh(mergeGeometries(lines),new T.MeshStandardMaterial({color:0xeeeae1}))
 paint.receiveShadow=true
 scene.add(paint)

 const rim=new T.Mesh(new T.CylinderGeometry(1.36,1.4,.15,32),new T.MeshStandardMaterial({color:0x91857e}))
 rim.position.set(66.8,.12,294.3)
 const bed=new T.Mesh(new T.CylinderGeometry(1.24,1.24,.02,32),mats.find(m=>m.name==='北湖草坪'))
 bed.position.set(66.8,.2,294.3)
 bed.receiveShadow=rim.receiveShadow=true
 scene.add(rim,bed)
 pillars.push(new T.Box3(new T.Vector3(65.7,0,293.2),new T.Vector3(67.9,.21,295.4)))

 const red=[],gold=[]
 for(const x of [35.62,51.98]){
  red.push(new T.BoxGeometry(.52,7.2,.32).translate(x,4.03,288.65))
  for(const dx of [-.22,.22])gold.push(new T.BoxGeometry(.018,7.08,.016).translate(x+dx,4.03,288.82))
 }
 for(const x of [41.55,43.05,44.55,46.05]){
  red.push(new T.SphereGeometry(.56,24,14).scale(1,.8,1).translate(x,3.31,291.1),
   new T.CylinderGeometry(.09,.14,.34,12).translate(x,2.64,291.1))
  gold.push(new T.CylinderGeometry(.025,.025,.18,8).translate(x,3.81,291.1))
  for(const y of [2.87,3.75])gold.push(new T.CylinderGeometry(.19,.19,.09,16).translate(x,y,291.1))
  for(let i=0;i<6;i++)gold.push(new T.TorusGeometry(.562,.007,4,32).scale(1,.8,1).rotateY(i*Math.PI/6).translate(x,3.31,291.1))
 }
 for(const [parts,color] of [[red,0xba1719],[gold,0xf2b044]]){
  const trim=new T.Mesh(mergeGeometries(parts),new T.MeshStandardMaterial({color,emissive:color,emissiveIntensity:.18}))
  trim.castShadow=true
  scene.add(trim)
 }
}

function detailGrounds(scene,plants){
 const bushes=[]
 for(const x of [92.8,115.2])for(const z of [273,276,283,286]){
  bushes.push(new T.SphereGeometry(1,18,12).scale(.72,.61,.72).translate(x,.68,z))
 }
 for(const [x,z] of [[-81,-32],[-75,-31.5],[-71,-31.4],[-68,-31.8],[-60,-32.2],[-56,-32.8]]){
  for(const dx of [-.65,0,.7])bushes.push(new T.SphereGeometry(1,12,8).scale(.8,dx?.56:.82,.72).translate(x+dx,.46,z))
 }
 plants.hall(mergeGeometries(bushes),'圆球绿篱')
 // Keep the existing 48 cm flag platform and both approaches clear.
 for(const [radius,base,height,color] of [
  [2.92,.48,.14,0xa6a49f],[2.48,.62,.035,0x686b6c],
  [.64,.78,.12,0xb6b4ad],[.42,.9,.08,0x777d80],[.24,.98,.18,0xc3c6c6]
 ]){
  const stone=new T.Mesh(new T.CylinderGeometry(radius-.018,radius,height,64),new T.MeshStandardMaterial({color}))
  stone.position.set(105,base+height/2,65)
  stone.receiveShadow=stone.castShadow=true
  scene.add(stone)
 }
}

export async function makeScene(canvas,onStage){
 const renderer=new T.WebGLRenderer({canvas,antialias:true,alpha:false,powerPreference:'high-performance'})
 renderer.toneMapping=T.ACESFilmicToneMapping
 renderer.toneMappingExposure=1.05
 renderer.shadowMap.enabled=true
 renderer.shadowMap.type=T.PCFSoftShadowMap
 renderer.shadowMap.autoUpdate=false
 const scene=new T.Scene(),camera=new T.PerspectiveCamera(49,1,.15,2200)
 const fromCache=!!window.__campusHit
 if(!fromCache)onStage?.('download',0,typeof modelBytes==='number'?modelBytes:0)
 const raw=await unpack(dataGLB,(loaded,total)=>onStage?.('download',loaded,total))
 if(!isLCP3(raw))throw new Error('Unsupported campus model format')
 if(!window.__campusHit){
  onStage?.('build')
  await new Promise(r=>requestAnimationFrame(r))
 }
 const decoded=decodeLCP3(raw)
 refineGrounds(decoded)
 openStudios(decoded,plan.decks)
 extendAdminRoad(decoded)
 const floorHeight=modelGround(decoded)
 const sun=new T.DirectionalLight(),hemi=new T.HemisphereLight()
 sun.target.position.set(0,0,105)
 scene.add(sun,sun.target,hemi)
 sun.castShadow=true
 const sr=Math.min(renderer.capabilities.maxTextureSize,innerWidth>800?3072:1536)
 sun.shadow.mapSize.set(sr,sr)
 Object.assign(sun.shadow.camera,{left:-388,right:388,top:370,bottom:-370,near:10,far:1500})
 sun.shadow.camera.updateProjectionMatrix()
 sun.shadow.normalBias=.075
 sun.shadow.bias=-.00012
 let lake,mirror
 const closeDetails=[],streetDetails=[],surfaces=[],buildings=[],pillars=[],lamps=new Set(),time={value:0},evening={value:0}
 for(const [x0,y0,z0,x1,y1,z1] of decoded.pillars)pillars.push(new T.Box3(new T.Vector3(x0,y0,z0),new T.Vector3(x1,y1,z1)))
 let netTex=null
 if(decoded.netBytes){
  const blobUrl=URL.createObjectURL(new Blob([decoded.netBytes],{type:decoded.netMime||'image/png'}))
  const img=new Image()
  netTex=new T.Texture(img)
  netTex.flipY=false;netTex.wrapS=netTex.wrapT=T.RepeatWrapping;netTex.colorSpace=T.SRGBColorSpace
  img.onload=()=>{netTex.needsUpdate=true;URL.revokeObjectURL(blobUrl)}
  img.src=blobUrl
 }
 // Tile a single canopy of overlapping leaf sprays over the canal hedges.
 const leaves=document.createElement('canvas')
 leaves.width=leaves.height=512
 const lc=leaves.getContext('2d')
 let leafSeed=612
 const leafRand=()=>((leafSeed=Math.imul(1664525,leafSeed)+1013904223>>>0)/4294967296)
 lc.fillStyle='#343434';lc.fillRect(0,0,512,512)
 for(let i=0;i<1300;i++){
  const x=leafRand()*512,y=leafRand()*512,dir=leafRand()*6.283,tone=70+leafRand()*116
  for(let j=0;j<6;j++){
   const a=dir+j*2.4,r=6+leafRand()*7,c=Math.floor(tone+leafRand()*56)
   const u=x+r*Math.cos(a),v=y+r*Math.sin(a)
   for(const dx of u<18?[0,512]:u>494?[0,-512]:[0]){
    for(const dy of v<18?[0,512]:v>494?[0,-512]:[0]){
     lc.beginPath();lc.ellipse(u+dx,v+dy,r,r*.48,a,0,Math.PI*2)
     lc.fillStyle='rgb('+c+','+c+','+c+')';lc.fill()
     lc.strokeStyle='#17171766';lc.stroke()
    }
   }
  }
 }
 const bankLeaves=new T.CanvasTexture(leaves)
 bankLeaves.wrapS=bankLeaves.wrapT=T.RepeatWrapping
 const frostLevel={value:0}
 const plants=landscape(scene,bankLeaves,closeDetails)
 const roads=roadMaps(decoded)
 // Keep facing brick and window shadow settings local to teaching blocks and links.
 const facing=new Map()
 for(const b of decoded.batches){
  const info=decoded.mats[b.m]
  if(!/^(TEACH_|CONN_)/.test(b.id)||!/^(陶砖|砖红|连廊深红砖|蓝绿玻璃|浅窗)$/.test(info.name))continue
  if(!facing.has(b.m))facing.set(b.m,decoded.mats.push({...info,facade:/蓝绿玻璃|浅窗/.test(info.name)?'teaching-glass':'teaching-brick'})-1)
  b.m=facing.get(b.m)
 }
 const mats=decoded.mats.map(info=>{
  const n=info.name,porch=!!info.porch
  const m=new T.MeshStandardMaterial({name:n,roughness:info.rough,metalness:info.metal})
  applyFinishDepth(m)
  m.color.setRGB(info.color[0],info.color[1],info.color[2])
  if(porch&&n.includes('白模'))m.color.set(0x919396)
  if(n==='西窗磨砂'){m.emissive=new T.Color(0xc8e6ec);m.emissiveIntensity=.65}
  
  if(n==='礼堂米黄石')m.color.set(0xb4b3ad)
  if(n==='网球白网'){m.color.set(0x182734);m.transparent=true;m.opacity=.26;m.depthWrite=false}
  if(n==='菱形球网'){
   m.transparent=true;m.opacity=info.opacity
   if(netTex)m.map=netTex
  }
  m.side=n==='菱形球网'?T.DoubleSide:T.FrontSide;m.roughness=n==='黑花岗岩'?.38:n==='汉白玉'?.68:.93
  const bn=n.replace(/\.\d+$/,'')
  const isCampusCement=cement.test(n),isPaint=marking.test(bn),isCurb=curb.test(bn)
  if(isCampusCement){m.color.set(0x898684);m.roughness=.92;m.metalness=0}
  if(bn==='北场透明篮板'){m.color.set(0x588083);m.transparent=true;m.opacity=.32;m.depthWrite=false;m.roughness=.22}
  if(bn==='西楼白灰'){m.color.set(0xe4e3df);m.roughness=.96;m.emissive.set(0xbcb8ae);m.emissiveIntensity=.19}
  if(bn==='走廊内墙'||bn==='教室内墙')m.color.set(0xebeae5)
  if(bn==='楼梯侧帮'||bn==='梯间墙裙')m.color.set(0xcac7bf)
  if(bn==='西楼墙砖'){m.color.set(0xe8e7e2);m.roughness=.31;m.metalness=.04;m.emissive=new T.Color(0x6e6a60);m.emissiveIntensity=.28}
  if(bn==='西楼小砖'){m.roughness=.24;m.emissive=new T.Color(0x767a7e);m.emissiveIntensity=.46}
  if(bn==='西楼灰砖'){m.color.set(0x908e89);m.roughness=.34;m.metalness=.08;m.emissive=new T.Color(0x52565a);m.emissiveIntensity=.42}
  if(bn==='隔间板'||bn==='隔间开门板'){m.roughness=.42;m.emissive=new T.Color(0x464240);m.emissiveIntensity=.40}
  if(bn==='西窗铝框'){m.roughness=.22;m.metalness=.42;m.emissive=new T.Color(0x525a60);m.emissiveIntensity=.28}
  if(bn==='米白布帘'){m.roughness=.92;m.emissive=new T.Color(0xa69d85);m.emissiveIntensity=.42}
  if(bn==='布帘褶影'){m.roughness=.94;m.emissive=new T.Color(0x8a8068);m.emissiveIntensity=.34}
  if(bn==='卫生制度蓝'||bn==='洗手图淡青'){m.roughness=.65;m.emissive=new T.Color(0x6b8896);m.emissiveIntensity=.38}
  if(bn==='门厅白展板'){m.roughness=.78;m.emissive=new T.Color(0xa6a49e);m.emissiveIntensity=.38}
  if(bn==='宣传展板蓝'){m.roughness=.60;m.emissive=new T.Color(0x285582);m.emissiveIntensity=.34}
  if(bn==='校庆横幅红'){m.roughness=.70;m.emissive=new T.Color(0x7a1a16);m.emissiveIntensity=.32}
  if(bn==='门厅黑板绿'){m.roughness=.72;m.emissive=new T.Color(0x163329);m.emissiveIntensity=.28}
  if(bn==='温馨提示粉'||bn==='西梯粉贴'){m.roughness=.75;m.emissive=new T.Color(0xa88288);m.emissiveIntensity=.34}
  if(bn==='东梯红石'){m.roughness=.32;m.emissive=new T.Color(0x4a241f);m.emissiveIntensity=.28}
  if(n==='菱形球网'){m.depthWrite=false;m.forceSinglePass=true}
  if(n==='楼梯不锈钢'||n==='不锈钢栏杆'){m.roughness=.22;m.metalness=.38}
  if(n==='青少翠绿幕墙'){m.color.set(0x2f8e68);m.roughness=.08;m.metalness=.42}
  if(n==='南场篮板'||n==='采光透玻'||n==='场馆透玻'){m.transparent=true;m.opacity=.36;m.roughness=.12;m.metalness=.15;m.side=T.DoubleSide;m.depthWrite=false}
  if(n==='宣传栏顶棚玻'){m.transparent=true;m.opacity=.56;m.roughness=.18;m.metalness=.22;m.side=T.DoubleSide;m.depthWrite=false}
  if(n==='国际部金牌'){m.roughness=.22;m.metalness=.68}
  if(n==='宣传栏米白'){m.roughness=.78;m.emissive=new T.Color(0x8a8576);m.emissiveIntensity=.20}
  if(n==='宣传栏红头'||n==='引路人红'||n==='楼牌边红'){m.roughness=.55;m.emissive=new T.Color(0x521210);m.emissiveIntensity=.14}
  if(n==='宣传栏铜花'||n==='引路人金'){m.roughness=.32;m.metalness=.48}
  if(n==='规范字蓝牌'){m.roughness=.62;m.emissive=new T.Color(0x1e4a62);m.emissiveIntensity=.18}
  if(n==='树干涂白'){m.roughness=.92;m.emissive=new T.Color(0x888884);m.emissiveIntensity=.14}
  if(n==='庭院红檵木'||n==='溪岸红檵木'||n==='行政东红檵木'){m.roughness=.95;m.emissive=new T.Color(0x3a202b);m.emissiveIntensity=.20}
  if(n==='灯柱暖黄板'){m.roughness=.78;m.emissive=new T.Color(0x6e582c);m.emissiveIntensity=.14}
  if(n==='文化柱灯箱'){m.roughness=.52;m.emissive=new T.Color(0xa68542);m.emissiveIntensity=.24}
  if(n==='风雨操场透青玻'){m.transparent=true;m.opacity=.40;m.roughness=.10;m.metalness=.25;m.side=T.DoubleSide;m.depthWrite=false}
  if(n==='球馆内白墙'){m.emissive=new T.Color(0x464542);m.emissiveIntensity=.38;m.roughness=.88}
  if(n==='球馆深灰顶棚'){m.color.set(0x3a434d);m.emissive=new T.Color(0x2d3640);m.emissiveIntensity=.75;m.roughness=.78;m.side=T.DoubleSide}
  if(/球馆深绿地胶|羽球场蓝|篮球地胶|篮球三秒区褐/.test(n)){m.emissive=m.color.clone();m.emissiveIntensity=.16;m.roughness=.36;m.metalness=.08}
  if(n==='礼堂幕墙透玻'){m.transparent=true;m.color.set(0x509e91);m.opacity=.52;m.roughness=.12;m.metalness=.26;m.side=T.DoubleSide;m.depthWrite=false}
  if(n==='礼堂采光透玻'||n==='本初楼雨棚透玻'){m.transparent=true;m.opacity=.22;m.roughness=.10;m.metalness=.18;m.side=T.DoubleSide;m.depthWrite=false}
  if(n==='教室玻璃'){m.transparent=true;m.opacity=.28;m.roughness=.08;m.metalness=.28;m.side=T.DoubleSide;m.depthWrite=false}
  if(n==='教室内墙'||n==='教室地砖'||n==='若士楼白框'){m.emissive=new T.Color(0x282520);m.emissiveIntensity=.24;m.roughness=.92;m.side=T.DoubleSide}
  if(n==='教室地砖'){m.color.set(0xd4d3c9);m.roughness=.43}
  if(n==='教室门木'){m.roughness=.58;m.metalness=.04}
  if(n==='教室门框'){m.roughness=.62;m.metalness=.05}
  if(n==='若士楼地砖'){m.emissive=new T.Color(0x2a261e);m.emissiveIntensity=.22;m.roughness=.38;m.metalness=.06;m.side=T.DoubleSide}
  if(/窗灯|灯罩|礼堂檐灯|文化柱灯箱/.test(n))lamps.add(m)
  const isWater=n.includes('水面')
  const landmark=/^(花岗灰座|碑名红石|深灰玄武岩|汉白玉|屏前花砖|雕塑暖石)$/.test(n)
  if(plants.finish(m))return m
  let cacheKey=''
  if(roofFinish.test(n)){
   snowOnRoofs(m,frostLevel,false)
  }else if(info.facade||/^(西楼白灰|教室内墙)$/.test(bn)||n==='教室门木'||isCampusCement||isPaint||isCurb||landmark||/^南场(水泥|花砖|绿胶|红胶)$/.test(n)||porch||isWater||/^西楼(墙砖|小砖|灰砖)$/.test(bn)||/^行政(前庭砖|青砖)$/.test(n)||n==='西南林土'||n.startsWith('青少')||/宿舍旧灰墙|宿舍沥青路|灰白幕墙|本初楼灰花岗岩|本初楼平台石|风雨操场灰白板|风雨操场红砖道|东侧红砖步道|东侧混凝土大道|食堂西道|西侧水泥路|水沟块石|球馆深灰顶棚|青少翠绿幕墙|青少水泥坪|西北绿坪|北门水泥广场|北门旧水泥|庭院风化水泥|庭院深灰步道|庭院北绿带|庭院红檵木|庭院冬青|溪岸砖坪|溪岸红檵木|溪岸冬青|行政东道|行政东草坪|行政东红檵木|行政东冬青|球场红底|球场绿内|网球蓝底|网球青内|红叶绿篱|陶砖|砖红|垃圾站红砖|铺装|场地|草坪|玻璃|浅窗|窗灯|礼堂绿玻|走廊内墙|教室地砖|若士楼地砖|礼堂米黄石|礼堂灰花岗台阶|礼堂粉红混凝土|广场浅灰石|旗台广场石|本初楼前庭砖|广场红石嵌线|广场深灰嵌边|广场蓝石条|本初楼暖褐台阶|北广场沥青道/.test(n)){
   cacheKey=info.facade||(/^(西楼白灰|教室内墙)$/.test(bn)?bn:n==='教室门木'?'classroom-door':isCampusCement?(n.startsWith('青少')?'campus-cement-youth':'campus-cement'):isPaint?'road-paint':isCurb?'road-curb':landmark?n:n==='宿舍旧灰墙'||n==='宿舍沥青路'?n:n==='北门旧水泥'?'yard-concrete':n==='食堂西道'?'canteen-west-road':n==='西侧水泥路'?'west-cement-road':n==='北湖草坪'?'lake-turf':n==='西南林土'?'grove':n.startsWith('南场')?n:/^西楼(墙砖|小砖|灰砖)$/.test(bn)?bn:n.startsWith('行政东')?(n==='行政东道'?'yard-concrete':n==='行政东草坪'?'yard-turf':'yard-hedge'):n.startsWith('行政')?'admin-tile':isWater?'water':porch?'hall-stone':n==='本初楼灰花岗岩'?'info-granite':n==='本初楼平台石'?'info-terrace':n==='风雨操场灰白板'?'gym-panel':n==='风雨操场红砖道'?'gym-brick':n.startsWith('东侧红砖步道')?'east-pattern-brick':n==='东侧混凝土大道'?'east-avenue-road':n==='水沟块石'?'canal-stone':n==='球馆深灰顶棚'?'gym-ceil':n==='青少翠绿幕墙'?'youth-emerald':n==='青少水泥坪'?'youth-apron':/青少林荫道|青少砂土|青少深顶|青少红砖/.test(n)?'youth-'+n:n.startsWith('青少')?'youth-solid':n==='西北绿坪'?'nw-turf':n==='北门水泥广场'?'nw-concrete':n==='庭院风化水泥'?'yard-concrete':n==='庭院深灰步道'?'yard-walk':(n==='庭院草坪'||n==='庭院北绿带')?'yard-turf':(n==='庭院红檵木'||n==='庭院冬青'||n==='溪岸红檵木'||n==='溪岸冬青')?'yard-hedge':n==='溪岸砖坪'?'bank-pave':/球场红底|球场绿内|网球蓝底|网球青内/.test(n)?n:n.includes('幕墙')?'curtain':n.includes('绿篱')?'hedge':n==='礼堂绿玻'?'hall-glass':n==='走廊内墙'?'corridor':/玻璃|窗灯|浅窗|翠绿玻璃/.test(n)?'glass':n==='教室地砖'?'tile60':n==='若士楼地砖'?'tile80':n==='礼堂米黄石'?'hall-seam':n==='礼堂灰花岗台阶'?'hall-step':n==='礼堂粉红混凝土'?'hall-pink':n==='广场浅灰石'?'plaza-tile':n==='旗台广场石'?'court-tile':n==='本初楼前庭砖'?'fore-tile':n==='本初楼暖褐台阶'?'step-tile':n==='广场蓝石条'?'blue-band':n==='北广场沥青道'?'north-road':/广场红石嵌线|广场深灰嵌边/.test(n)?'inlay-tile':n.includes('铺装')?'pave':/场地|草坪/.test(n)?'turf':'brick')
   m.onBeforeCompile=shader=>{
    shader.uniforms.clockTime=time;shader.uniforms.evening=evening
    shader.vertexShader='varying vec3 wp;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n wp=position;')
    // Offset only the shadow lookup on layered facades, courts and entrance surfaces.
    if(info.facade||/^(court-wear|youth-.+|campus-cement-youth|nw-turf)$/.test(cacheKey))
     shader.vertexShader=shader.vertexShader.replace('#include <shadowmap_vertex>','#include <shadowmap_vertex>\n#if defined(USE_SHADOWMAP) && NUM_DIR_LIGHT_SHADOWS > 0\n vDirectionalShadowCoord[0].z-='+ ((info.facade||cacheKey.startsWith('youth-')||cacheKey==='campus-cement-youth')?'.00045':'.00024') +';\n#endif\n')
    const noise='float grain=fract(sin(dot(floor(wp*5.0),vec3(12.9898,78.233,57.39)))*43758.5);'
    const vnoiseFn='float _h2(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);} float _vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(_h2(i),_h2(i+vec2(1.,0.)),f.x),mix(_h2(i+vec2(0.,1.)),_h2(i+vec2(1.,1.)),f.x),f.y);}'
    const style=isWater?'if(wp.z< -30.)diffuseColor.rgb=vec3(.032,.057,.053);diffuseColor.rgb*=1.+.04*sin(wp.z*5.+sin(wp.x*2.)+clockTime);'
    :isCampusCement?concrete:isPaint?wornPaint:isCurb?stoneEdge
    :n==='花岗灰座'||n==='碑名红石'||n==='深灰玄武岩'?`
      vec2 stoneUV=vec2(wp.x+wp.z,wp.y)+vec2(1.37,-.62)*wp.z;
      vec3 h=fract(floor(stoneUV.xyx*106.)*vec3(.1031,.1030,.0973));
      h+=dot(h,h.yzx+33.33);
      float fleck=fract((h.x+h.y)*h.z);
      float visible=1.-smoothstep(.008,.046,length(fwidth(stoneUV)));
      diffuseColor.rgb*=1.+visible*(fleck-.5)*.63;
      diffuseColor.rgb+=vec3(.28)*smoothstep(.87,1.,fleck)*visible;
    `
    :n==='汉白玉'?`
      float veins=_vn(wp.xy*3.+wp.z);
      diffuseColor.rgb*=.94+.055*_vn(wp.xy*84.)+.044*sin(veins*7.+wp.y*8.);
    `
    :n==='屏前花砖'||n==='雕塑暖石'?`
      vec2 tile=wp.xz/${n==='屏前花砖'?'vec2(.24,.16)':'vec2(.62)'};
      vec2 edge=abs(fract(tile)-.5)/max(fwidth(tile),vec2(.001));
      diffuseColor.rgb*=(.86+.16*_h2(floor(tile))+.08*grain)*(1.-.25*(1.-smoothstep(.04,.8,min(edge.x,edge.y))));
    `
    :porch?`
      vec2 center=wp.xz-vec2(172.,255.);
      float radial=length(center/vec2(25.,20.));
      float edge=abs(radial-1.)*20.;
      float fascia=exp(-abs(wp.y-11.64)*5.-edge*.85);
      float cornice=exp(-abs(wp.y-14.85)*3.);
      float arch=exp(-edge*.42)*(.36+.64*pow(abs(cos(atan(center.y,center.x)*8.)),4.));
      totalEmissiveRadiance+=evening*vec3(1.,.64,.26)*(1.85*fascia+.42*cornice+.41*arch)*smoothstep(0.,5.,center.y);
      vec2 st=vec2((wp.x+wp.z)/.78,wp.y/.78);
      vec2 sg=abs(fract(st)-.5)/max(fwidth(st),vec2(.001));
      float jn=1.-smoothstep(.04,.72,min(sg.x,sg.y));
      float pt=_h2(floor(st));
      float stk=_vn(vec2((wp.x+wp.z)*.65,wp.y*.14));
      float spk=_h2(floor(vec2(wp.x+wp.z,wp.y)*28.));
      float dampB=mix(.74,1.,smoothstep(.05,.85,mod(wp.y,3.4)));
      diffuseColor.rgb*=mix(.86,1.10,pt)*mix(.76,1.08,stk)*(.93+.12*spk)*dampB*(1.-.34*jn);
     `
    :n==='宿舍旧灰墙'?'vec2 q=vec2(wp.x+wp.z,wp.y);float streak=_vn(q*vec2(5.,.58));float stain=_vn(q*2.5)*.5+streak*.36+_vn(q*25.)*.14;diffuseColor.rgb*=mix(.68,1.27,smoothstep(.25,.65,stain))*mix(.58,1.,smoothstep(.2,.9,q.y));'
    :n==='宿舍沥青路'?'diffuseColor.rgb*=.77+.28*_vn(wp.xz*1.7)+.21*_vn(wp.xz*34.);'
    :n==='本初楼灰花岗岩'?'vec2 uv=vec2((wp.x+wp.z)/1.12,wp.y/0.72);vec2 bid=floor(uv);vec2 seam=abs(fract(uv)-.5)/max(fwidth(uv),vec2(.001));float sline=1.-smoothstep(.08,.90,min(seam.x,seam.y));float dotS=1.-smoothstep(.05,.12,length(fract(uv)-.5));float streak=_vn(vec2((wp.x+wp.z)*.52,wp.y*.12));float pat=_vn(vec2(wp.x+wp.z,wp.y)*.30);float bv=_h2(bid);diffuseColor.rgb*=mix(.86,1.12,bv)*mix(.66,1.14,streak*.64+pat*.36)*(1.-.34*sline)*(1.-.22*dotS);'
    :n==='本初楼平台石'?'vec2 tp=wp.xz/vec2(.85,.85);vec2 cell=abs(fract(tp)-.5);float tline=smoothstep(.465,.495,max(cell.x,cell.y));float fbm=_vn(wp.xz*.22)*.55+_vn(wp.xz*.68)*.30+_vn(wp.xz*1.9)*.15;diffuseColor.rgb*=mix(.72,1.14,smoothstep(.24,.78,fbm))*(1.-.12*tline);'
    :n==='风雨操场灰白板'?'vec2 uv=vec2((wp.x+wp.z)/1.15,wp.y/0.78);vec2 bid=floor(uv);vec2 seam=abs(fract(uv)-.5)/max(fwidth(uv),vec2(.001));float sline=1.-smoothstep(.08,.86,min(seam.x,seam.y));float streak=_vn(vec2((wp.x+wp.z)*.45,wp.y*.14));diffuseColor.rgb*=mix(.94,1.04,_h2(bid))*mix(.88,1.06,streak)*(1.-.26*sline);'
    :n==='风雨操场红砖道'?'vec2 tp=wp.xz/vec2(.22,.11);vec2 tid=floor(tp);vec2 cell=abs(fract(tp)-.5)/max(fwidth(tp),vec2(.001));float tline=1.-smoothstep(.10,.86,min(cell.x,cell.y));float fbm=_vn(wp.xz*.18)*.60+_vn(wp.xz*.55)*.40;diffuseColor.rgb*=mix(.90,1.08,_h2(tid))*mix(.84,1.08,smoothstep(.24,.78,fbm))*(1.-.22*tline);'
    :n.startsWith('东侧红砖步道')?`
      vec2 tile=wp.xz/.32, f=fract(tile)-.5, q=abs(f);
      vec2 px=fwidth(tile);
      float aa=max(.001,max(px.x,px.y));
      float seam=.5-max(q.x,q.y);
      float r=length(q), corner=length(.5-q);
      float rings=min(abs(r-.135),min(abs(r-.28),abs(r-.425)));
      vec2 gridDist=abs(fract(tile*8.+.5)-.5)/8.;
      float gridLine=min(gridDist.x,gridDist.y);
      float motif=f.x*f.y>0.?min(rings,abs(corner-.275)):min(gridLine,abs(corner-.43));
      float groove=min(seam-.004,min(abs(r-.135),motif));
      float cut=(1.-smoothstep(.002,.009+aa*.6,groove))*(1.-smoothstep(.025,.14,aa));
      float wear=.55*_vn(wp.xz*.7)+.3*_vn(wp.xz*4.)+.15*_vn(wp.xz*37.);
      vec3 clay=mix(vec3(.142,.089,.079),vec3(.30,.218,.198),wear);
      diffuseColor.rgb=clay*mix(.91,1.08,_h2(floor(tile)))*(1.-.49*cut);
      float guide=(1.-smoothstep(.009,.022,abs(wp.x-80.06)))*step(94.,wp.z)*step(wp.z,253.);
      diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.67,.65,.62),guide*smoothstep(.36,.76,wear)*.65);
    `
    :n==='东侧混凝土大道'||n==='食堂西道'?'vec2 tp=wp.xz/vec2(4.4,4.5);vec2 sm=abs(fract(tp)-.5)/max(fwidth(tp),vec2(.001));float jn=1.-smoothstep(.04,.46,min(sm.x,sm.y));float fbm=_vn(wp.xz*.16)*.52+_vn(wp.xz*.48)*.30+_vn(wp.xz*1.4)*.18;diffuseColor.rgb*=mix(.84,1.12,smoothstep(.20,.80,fbm))*(.95+.07*grain)*(1.-.26*jn);'
    :n==='水沟块石'?'vec2 uv=vec2((wp.x+wp.z)/0.55,wp.y/0.22);vec2 bid=floor(uv);vec2 seam=abs(fract(uv)-.5)/max(fwidth(uv),vec2(.001));float sline=1.-smoothstep(.08,.85,min(seam.x,seam.y));diffuseColor.rgb*=mix(.86,1.10,_h2(bid))*(1.-.28*sline);'
    :n==='球馆深灰顶棚'?'float rib=.90+.10*sin(wp.z*9.5);diffuseColor.rgb*=rib;'
    :n==='青少翠绿幕墙'?'vec2 uv=vec2((wp.x+wp.z)/1.35,wp.y/1.25);vec2 sm=abs(fract(uv)-.5)/max(fwidth(uv),vec2(.001));float ln=1.-smoothstep(.04,.52,min(sm.x,sm.y));vec3 ray=reflect(normalize(wp-cameraPosition),normalize(cross(dFdx(wp),dFdy(wp))));diffuseColor.rgb+=vec3(.055,.105,.12)+vec3(.20,.39,.39)*smoothstep(-.15,.42,ray.y);float canopy=_vn(ray.xz*8.+wp.xy*.16)*.65+_vn(ray.xy*21.+wp.xy*.43)*.35;diffuseColor.rgb*=mix(.48,1.1,smoothstep(.24,.78,canopy+ray.y*.68))*(1.-.42*ln);'
    :n==='青少水泥坪'?'float fbm=_vn(wp.xz*.28)*.60+_vn(wp.xz*.95)*.40;diffuseColor.rgb*=mix(.88,1.08,fbm)*(.96+.06*grain);'
    :n==='青少红砖'?`
     vec2 b=vec2((wp.x+wp.z)/.26,wp.y/.092);
     vec2 scale=max(fwidth(b),vec2(.001));
     b.x+=.5*mod(floor(b.y),2.);
     vec2 joint=abs(fract(b)-.5)/scale;
     float fade=1.-smoothstep(.26,.9,scale.y);
     diffuseColor.rgb*=.91+.14*_vn(wp.xy*.42)+fade*(.085*(_h2(floor(b))-.5)+.19*(1.-smoothstep(.03,.56,min(joint.x,joint.y))));`
    :n==='青少深顶'?'diffuseColor.rgb*=.72+.35*_vn(wp.xz*.78)+.24*_vn(wp.xz*4.)+.18*(grain-.5);'
    :n==='西南林土'?`
      vec2 soil=mat2(.81,.58,-.58,.81)*wp.xz;
      soil+=vec2(_vn(soil*.63),_vn(soil*.85+23.))*.65;
      float moss=smoothstep(.44,.75,.53*_vn(soil*.48)+.32*_vn(soil*2.7)+.15*_vn(soil*16.));
      diffuseColor.rgb*=mix(vec3(1.07,.95,.90),vec3(.52,.86,.41),moss);
      diffuseColor.rgb*=.58+.56*_vn(soil*3.)+.28*_h2(floor(soil*74.));
      vec2 cell=floor(soil*7.);
      float seed=_h2(cell);
      vec2 uvLeaf=fract(soil*7.)-.5;
      vec2 axis=vec2(cos(seed*81.),sin(seed*81.));
      if(seed>.86 && length(vec2(dot(uvLeaf,axis),dot(uvLeaf,vec2(axis.y,-axis.x))*2.8))<.27)
        diffuseColor.rgb*=vec3(1.85,1.4,.91);
    `
    :/青少林荫道|青少砂土/.test(n)?'float wear=_vn(wp.xz*.36)*.55+_vn(wp.xz*1.6)*.3+_vn(wp.xz*9.)*.15;diffuseColor.rgb*=.70+.58*wear+.12*(_h2(floor(wp.xz*28.))-.5);'
    :cacheKey==='youth-solid'?''
    :n==='北门水泥广场'?'vec2 tp=wp.xz/vec2(4.5,4.5);vec2 sm=abs(fract(tp)-.5)/max(fwidth(tp),vec2(.001));float jn=1.-smoothstep(.03,.42,min(sm.x,sm.y));float fbm=_vn(wp.xz*.28)*.50+_vn(wp.xz*.85)*.32+_vn(wp.xz*2.4)*.18;diffuseColor.rgb*=mix(.88,1.08,smoothstep(.22,.78,fbm))*(.95+.08*grain)*(1.-.26*jn);'
     :n==='西侧水泥路'?'vec2 tp=wp.xz/vec2(4.2,3.8);vec2 sid=floor(tp);vec2 sm=abs(fract(tp)-.5)/max(fwidth(tp),vec2(.001));float jn=1.-smoothstep(.04,.46,min(sm.x,sm.y));float fbm=_vn(wp.xz*.14)*.48+_vn(wp.xz*.45)*.32+_vn(wp.xz*1.6)*.20;float grit=_vn(wp.xz*14.)*.65+_h2(floor(wp.xz*26.))*.35;vec3 slabTint=mix(vec3(.96,.95,.93),vec3(1.04,1.02,.98),_h2(sid));vec3 damp=mix(vec3(.82,.82,.80),vec3(1.10,1.07,1.02),smoothstep(.22,.78,fbm));diffuseColor.rgb*=slabTint*damp*(.93+.14*grit)*(1.-.28*jn);'
     :n==='庭院风化水泥'||n==='行政东道'||n==='北门旧水泥'?'vec2 tp=wp.xz/3.4;vec2 sid=floor(tp);vec2 sm=abs(fract(tp)-.5)/max(fwidth(tp),vec2(.001));float jn=1.-smoothstep(.04,.48,min(sm.x,sm.y));float fbm=_vn(wp.xz*.16)*.52+_vn(wp.xz*.48)*.30+_vn(wp.xz*1.4)*.18;diffuseColor.rgb*=mix(.91,1.07,_h2(sid))*mix(.76,1.13,smoothstep(.22,.78,fbm))*(.95+.07*grain)*(1.-.28*jn);'
    :n==='庭院深灰步道'?'vec2 tp=wp.xz/vec2(2.4,3.4);vec2 sm=abs(fract(tp)-.5)/max(fwidth(tp),vec2(.001));float jn=1.-smoothstep(.04,.50,min(sm.x,sm.y));float fbm=_vn(wp.xz*.20)*.50+_vn(wp.xz*.58)*.30+_vn(wp.xz*1.7)*.20;diffuseColor.rgb*=mix(.76,1.14,smoothstep(.20,.80,fbm))*(.94+.09*grain)*(1.-.34*jn);'
    :n==='溪岸砖坪'?'vec2 r=vec2(wp.x-wp.z,wp.x+wp.z)*0.70710678/0.22;vec2 row=floor(r);float par=mod(row.x+row.y,2.);vec2 local=vec2(par>0.5?r.x*0.5:r.x,par>0.5?r.y:r.y*0.5);vec2 bid=floor(local);vec2 fw=max(fwidth(r),vec2(.001))*vec2(par>0.5?0.5:1.0,par>0.5?1.0:0.5);vec2 sm=abs(fract(local)-.5)/fw;float seam=1.-smoothstep(.06,.75,min(sm.x,sm.y));float tone=_h2(bid+vec2(par*17.,par*31.));float fbm=_vn(wp.xz*.22)*.55+_vn(wp.xz*.70)*.30+_vn(wp.xz*2.2)*.15;vec3 bcol=mix(vec3(.86,.86,.82),vec3(1.18,1.05,.74),smoothstep(.32,.68,tone));diffuseColor.rgb*=bcol*mix(.72,1.14,smoothstep(.22,.78,fbm))*(.92+.12*_vn(wp.xz*11.))*(1.-.32*seam);'
    :n==='南场水泥'?`
      vec2 uv=wp.xz/vec2(4.2,4.8);
      vec2 seam=abs(fract(uv)-.5)/max(fwidth(uv),vec2(.001));
      float shade=_vn(wp.xz*.51)*.45+_vn(wp.xz*3.)*.25+_vn(wp.xz*16.)*.3;
      diffuseColor.rgb*=.70+.47*shade+.105*_h2(floor(uv+.5))-.28*(1.-smoothstep(.15,1.,min(seam.x,seam.y)));
    `:n==='南场花砖'?`
      vec2 uv=wp.xz/.42;
      vec2 p=abs(fract(uv)-.5);
      float d=length(max(p-.12,0.));
      float groove=min(abs(d-.15),abs(d-.24));
      float edge=min(.5-max(p.x,p.y),groove);
      float aa=max(fwidth(uv.x),fwidth(uv.y));
      diffuseColor.rgb*=.83+.19*_h2(floor(uv))+.12*grain-.43*(1.-smoothstep(.006,.018+aa,edge))*(1.-smoothstep(.04,.23,aa));
    `:n==='南场绿胶'||n==='南场红胶'?`
      vec2 q=vec2(mod(wp.x+124.5,18.5)-9.25,abs(wp.z-242.25)-10.);
      float wear=1.-smoothstep(.6,4.7,length(q*vec2(1.,1.12)));
      float grit=_vn(wp.xz*1.9)*.48+_vn(wp.xz*8.)*.32+_vn(wp.xz*28.)*.20;
      diffuseColor.rgb*=.74+.25*_vn(wp.xz*.42)+.25*grit;
      diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.65,.57,.40),.55*smoothstep(.84,1.33,wear*(.55+.3*_vn(wp.xz*.32))+grit));
    `
    :/球场红底|球场绿内/.test(n)?`
      float wear=_vn(wp.xz*.38)*.54+_vn(wp.xz*1.4)*.3+_vn(wp.xz*5.)*.16;
      vec2 court=mod(wp.xz+vec2(227.,96.),vec2(19.625,35.75))-vec2(9.8125,17.875);
      float key=1.-smoothstep(.4,2.55,length(vec2(court.x,abs(court.y)-11.9)));
      float fade=smoothstep(.46,.76,wear+.14*key+.09*(grain-.5));
      diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.52,.46,.36),fade*key*.48);
      diffuseColor.rgb*=mix(.79,1.04,smoothstep(.20,.68,wear))*(.93+.13*grain);
     `
    :/网球蓝底|网球青内/.test(n)?'float fbm=_vn(wp.xz*.16)*.58+_vn(wp.xz*.52)*.28+_vn(wp.xz*1.4)*.14;diffuseColor.rgb*=mix(.84,1.08,smoothstep(.24,.76,fbm))*(.96+.06*grain);'
    :n.includes('幕墙')?'vec2 uv=vec2(wp.x+wp.z,wp.y)/1.18; vec2 seam=abs(fract(uv)-.5)/max(fwidth(uv),vec2(.001)); diffuseColor.rgb*=.94+.055*grain-.24*(1.-smoothstep(.0,.95,min(seam.x,seam.y)));'
    :n==='礼堂绿玻'?`
      vec3 view=normalize(cameraPosition-wp);
      vec3 outward=normalize(vec3((wp.x-172.)/484.,0.,(wp.z-255.)/289.));
      vec3 reflected=reflect(-view,outward);
      float fresnel=pow(1.-abs(dot(view,outward)),3.);
      float skyline=smoothstep(-.06,.12,reflected.y+.03*sin(reflected.x*32.));
      diffuseColor.rgb=mix(vec3(.016,.075,.068),vec3(.15,.32,.34),skyline*.7+fresnel*.3);
      float az=atan((wp.z-255.)/17.,(wp.x-172.)/22.);
      float bay=fract(az*10.186);
      float horizon=.13+.026*sin(27.*reflected.x)+.02*cos(81.*reflected.x);
      float trees=smoothstep(-.02,.02,horizon-abs(reflected.y));
      totalEmissiveRadiance+=(1.-evening)*vec3(.04,.075,.074)*(1.-trees)*(.6+fresnel);
      float band=abs(wp.y-11.66);
      float spill=exp(-band*1.6)+exp(-abs(wp.y-14.72)*1.2);
      float pane=fract(az*5.093+.06*reflected.x);
      float strips=(1.-smoothstep(.03,.09,abs(wp.y-6.8+.26*reflected.y)))*(1.-smoothstep(.18,.24,abs(pane-.5)));
      totalEmissiveRadiance+=evening*(vec3(.13,.079,.032)*spill+vec3(1.,.96,.72)*strips
        +vec3(.18,.22,.16)*(.3+.7*bay)*(.35+.65*smoothstep(9.,13.,17.-wp.y))+vec3(.065,.13,.18)*skyline);
     `
    :cacheKey==='teaching-brick'?`
      vec3 facadeNormal=normalize(cross(dFdx(wp),dFdy(wp)));
      vec2 p=abs(facadeNormal.y)>.7?wp.xz:vec2(wp.x+wp.z,wp.y);
      vec2 t=p/vec2(.238,.075);
      t.x+=.5*mod(floor(t.y),2.);
      vec2 d=abs(fract(t+.5)-.5)*vec2(.238,.075);
      vec2 aa=max(fwidth(p),vec2(.0001));
      vec2 grout=(1.-smoothstep(vec2(.001),.002+aa,d))*min(vec2(1.),.006/aa);
      float fade=1.-smoothstep(.018,.095,aa.y);
      float stain=_vn(p*vec2(3.,.8))*.7+_vn(p*8.)*.3;
      diffuseColor.rgb*=vec3(.93,1.04,1.09)*(.84+.29*stain+.18*fade*(_h2(floor(t))-.5));
      diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.55,.41,.34),.56*max(grout.x,grout.y)*fade);
      if(facadeNormal.y<-.9)diffuseColor.rgb=vec3(.72,.71,.67)*(.93+.12*stain);
    `
    :bn==='西楼灰砖'||bn==='教室地砖'?`
      vec2 uv=wp.xz/${bn==='西楼灰砖'?'.75':'.60'};
      vec2 edge=abs(fract(uv+.5)-.5)/max(fwidth(uv),vec2(.0001));
      float joint=1.-smoothstep(.05,.92,min(edge.x,edge.y));
      float cloud=.6*_vn(wp.xz*1.5)+.4*_vn(wp.xz*6.);
      float chip=gritAt(wp.xz*156.)-.5;
      float visible=1.-smoothstep(.004,.027,length(fwidth(wp.xz)));
      float sheen=pow(1.-abs(normalize(cameraPosition-wp).y),3.);
      diffuseColor.rgb*=.83+.24*cloud+.09*_h2(floor(uv))-.24*joint+chip*visible*${bn==='西楼灰砖'?'1.38':'.30'};
      diffuseColor.rgb+=vec3(.13,.14,.15)*sheen*(.4+cloud)*(1.-joint);
    `
    :bn==='西楼白灰'||bn==='教室内墙'||bn==='西楼墙砖'||bn==='走廊内墙'?`
      vec3 face=normalize(cross(dFdx(wp),dFdy(wp)));
      vec2 uv=abs(face.y)>.7?wp.xz:vec2(wp.x+wp.z,wp.y);
      float h=wp.y<3.6?max(0.,wp.y-.30):mod(wp.y,3.6);
      float plasterNoise=.55*_vn(uv*1.3)+.30*_vn(uv*6.)+.15*_vn(uv*35.);
      diffuseColor.rgb*=.88+.21*plasterNoise-.12*smoothstep(2.8,3.4,h);
      if(abs(face.y)<.3 && ${bn==='西楼墙砖'?'true':bn==='教室内墙'?'h<1.5':'false'}){
       vec2 t=vec2(uv.x/.40,h/.30);
       vec2 edge=abs(fract(t+.5)-.5)/max(fwidth(t),vec2(.001));
       float joint=1.-smoothstep(.08,.86,min(edge.x,edge.y));
       float scuff=(1.-smoothstep(.015,.19,h))*(1.-plasterNoise);
       diffuseColor.rgb*=.97+.06*_h2(floor(t))-.29*joint-.65*scuff;
       diffuseColor.rgb+=vec3(.105)*pow(1.-abs(dot(normalize(cameraPosition-wp),face)),3.)*(1.-joint);
      }
      ${bn==='走廊内墙'?'totalEmissiveRadiance+=evening*vec3(.94,.68,.39)*(.08+.037*h*h)*(.72+.28*cos(wp.x*.8));':''}
    `
    :/玻璃|窗灯|浅窗|翠绿玻璃/.test(n)?`
      vec3 ray=reflect(normalize(wp-cameraPosition),normalize(cross(dFdx(wp),dFdy(wp))));
      float lightSky=smoothstep(-.12,.42,ray.y);
      diffuseColor.rgb+=vec3(.10,.16,.21)*lightSky;
      totalEmissiveRadiance*=.83+.17*smoothstep(.0,.72,fract(wp.y/3.6));
     `
    :n==='若士楼地砖'?'vec2 tp=wp.xz/.60;vec2 tid=floor(tp);vec2 cell=abs(fract(tp)-.5)/max(fwidth(tp),vec2(.001));float jn=1.-smoothstep(.04,.76,min(cell.x,cell.y));float fbm=_vn(wp.xz*.18)*.52+_vn(wp.xz*.58)*.30+_vn(wp.xz*1.9)*.18;float spk=_h2(floor(wp.xz*30.));diffuseColor.rgb*=mix(.92,1.08,_h2(tid))*mix(.78,1.10,smoothstep(.24,.78,fbm))*(.94+.10*spk)*(1.-.28*jn);'
    :n==='礼堂米黄石'?'vec2 st=vec2((wp.x+wp.z)/.78,wp.y/.78);vec2 sg=abs(fract(st)-.5)/max(fwidth(st),vec2(.001));float jn=1.-smoothstep(.04,.72,min(sg.x,sg.y));float stk=_vn(vec2((wp.x+wp.z)*.65,wp.y*.14));float spk=_h2(floor(vec2(wp.x+wp.z,wp.y)*28.));float dampB=mix(.74,1.,smoothstep(.05,.85,mod(wp.y,3.4)));diffuseColor.rgb*=mix(.86,1.10,_h2(floor(st)))*mix(.76,1.08,stk)*(.93+.12*spk)*dampB*(1.-.34*jn);'
    :n==='礼堂灰花岗台阶'?'vec2 st=vec2((wp.x+wp.z)/.85,wp.y/.17);vec2 sg=abs(fract(st)-.5)/max(fwidth(st),vec2(.001));float jn=1.-smoothstep(.06,.75,min(sg.x,sg.y));float fbm=_vn(wp.xz*.35+wp.y*.6)*.55+_vn(wp.xz*1.4)*.45;float upFace=smoothstep(.65,.95,abs(normalize(cross(dFdx(wp),dFdy(wp))).y));diffuseColor.rgb*=mix(.86,1.10,_h2(floor(st)))*mix(.80,1.12,fbm)*(1.+.10*upFace)*(1.-.28*jn);'
    :n==='礼堂粉红混凝土'?'float _u=wp.x+wp.z;float chalk=_vn(vec2(_u*.65,wp.y*.90))*.55+_vn(vec2(_u*2.2,wp.y*2.8))*.30+_vn(vec2(_u*7.5,wp.y*7.5))*.15;float dn=max(0.,_vn(vec2(_u*2.8,1.7))*.65+_vn(vec2(_u*8.2,4.3))*.35);float dropLen=.08+.34*pow(dn,1.4);float stain=smoothstep(3.41-dropLen,3.39,wp.y)*smoothstep(2.94,3.00,wp.y);float dampLow=mix(.70,1.,smoothstep(.05,.82,wp.y));diffuseColor.rgb*=mix(vec3(.80,.74,.72),vec3(1.12,1.06,1.04),smoothstep(.28,.74,chalk))*dampLow*(1.-.68*stain);'
    :n==='广场浅灰石'?'vec2 tp=wp.xz/vec2(.45,.30);vec2 tid=floor(tp);vec2 cell=abs(fract(tp)-.5)/max(fwidth(tp),vec2(.001));float tline=1.-smoothstep(.12,.92,min(cell.x,cell.y));float tv=_h2(tid);float fbm=_vn(wp.xz*.085)*.50+_vn(wp.xz*.24)*.30+_vn(wp.xz*.72)*.20;float blotch=smoothstep(.28,.76,fbm);diffuseColor.rgb*=mix(.97,1.03,tv)*mix(.74,1.09,blotch)*(1.-.19*tline);'
    :n==='旗台广场石'?'vec2 tp=wp.xz/vec2(.50,.50);vec2 tid=floor(tp);vec2 cell=abs(fract(tp)-.5)/max(fwidth(tp),vec2(.001));float tline=1.-smoothstep(.12,.92,min(cell.x,cell.y));float tv=_h2(tid);float fbm=_vn(wp.xz*.10)*.55+_vn(wp.xz*.30)*.30+_vn(wp.xz*.85)*.15;float blotch=smoothstep(.26,.78,fbm);diffuseColor.rgb*=mix(.975,1.025,tv)*mix(.74,1.09,blotch)*(1.-.19*tline);'
    :bn==='西楼小砖'?`
      vec2 uv=vec2(wp.x+wp.z,wp.x-wp.z)*5.;
      vec2 seam=abs(fract(uv+.5)-.5)/max(fwidth(uv),vec2(.001));
      diffuseColor.rgb*=mix(.95,1.05,_h2(floor(uv)))*(1.-.30*(1.-smoothstep(.06,.78,min(seam.x,seam.y))));`
    :cacheKey==='admin-tile'?`
      vec2 uv=wp.xz*5.;
      vec2 aa=max(fwidth(uv),vec2(.001));
      vec2 joint=abs(fract(uv+.5)-.5)/aa;
      float line=(1.-smoothstep(.05,.76,min(joint.x,joint.y)))*(1.-smoothstep(.32,.95,max(aa.x,aa.y)));
      diffuseColor.rgb*=mix(.94,1.05,_h2(floor(uv)))*(1.-.44*line);`
    :n==='本初楼前庭砖'?'vec2 tp=wp.xz/vec2(.28,.17);vec2 tid=floor(tp);vec2 cell=abs(fract(tp)-.5)/max(fwidth(tp),vec2(.001));float tline=1.-smoothstep(.10,.82,min(cell.x,cell.y));float tv=_h2(tid);float fbm=_vn(wp.xz*.16)*.60+_vn(wp.xz*.50)*.40;diffuseColor.rgb*=mix(.91,1.07,tv)*mix(.88,1.07,smoothstep(.24,.76,fbm))*(1.-.38*tline);'
    :n==='本初楼暖褐台阶'?'vec2 tp=vec2(wp.x/.78,wp.z/.42);vec2 cell=abs(fract(tp)-.5)/max(fwidth(tp),vec2(.001));float tline=1.-smoothstep(.10,.88,min(cell.x,cell.y));float wear=_vn(vec2(wp.x*.42,wp.z*.18));float fbm=_vn(wp.xz*.35)*.60+_vn(wp.xz*1.2)*.40;diffuseColor.rgb*=mix(.72,1.10,wear*.60+fbm*.40)*(1.-.15*tline);'
    :n==='广场蓝石条'?'vec2 tp=wp.xz/vec2(.24,.24);vec2 tid=floor(tp);vec2 cell=abs(fract(tp)-.5)/max(fwidth(tp),vec2(.001));float tline=1.-smoothstep(.10,.86,min(cell.x,cell.y));float fbm=_vn(wp.xz*.14)*.60+_vn(wp.xz*.42)*.40;diffuseColor.rgb*=mix(.94,1.05,_h2(tid))*mix(.86,1.10,smoothstep(.26,.76,fbm))*(1.-.22*tline);'
    :n==='北广场沥青道'?'vec2 tp=wp.xz/vec2(4.2,4.0);vec2 sid=floor(tp);vec2 sm=abs(fract(tp)-.5)/max(fwidth(tp),vec2(.001));float jn=1.-smoothstep(.04,.46,min(sm.x,sm.y));float fbm=_vn(wp.xz*.13)*.44+_vn(wp.xz*.42)*.30+_vn(wp.xz*1.35)*.16+_vn(wp.xz*3.8)*.10;float grit=_vn(wp.xz*15.)*.55+_h2(floor(wp.xz*30.))*.45;vec3 slab=mix(vec3(.94,.93,.91),vec3(1.06,1.05,1.02),_h2(sid));vec3 damp=mix(vec3(.70,.69,.67),vec3(1.12,1.10,1.07),smoothstep(.20,.78,fbm));diffuseColor.rgb*=slab*damp*(.91+.16*grit)*(1.-.30*jn);'
    :/广场红石嵌线|广场深灰嵌边/.test(n)?'vec2 tp=wp.xz/vec2(.35,.35);vec2 tid=floor(tp);vec2 cell=abs(fract(tp)-.5)/max(fwidth(tp),vec2(.001));float tline=1.-smoothstep(.12,.92,min(cell.x,cell.y));float fbm=_vn(wp.xz*.12)*.60+_vn(wp.xz*.38)*.40;diffuseColor.rgb*=mix(.97,1.03,_h2(tid))*mix(.86,1.10,smoothstep(.28,.75,fbm))*(1.-.10*tline);'
    :n.includes('铺装')?'vec2 tp=wp.xz/vec2(4.2,3.8);vec2 sid=floor(tp);vec2 sm=abs(fract(tp)-.5)/max(fwidth(tp),vec2(.001));float jn=1.-smoothstep(.04,.46,min(sm.x,sm.y));float fbm=_vn(wp.xz*.14)*.48+_vn(wp.xz*.45)*.32+_vn(wp.xz*1.6)*.20;float grit=_vn(wp.xz*14.)*.65+_h2(floor(wp.xz*26.))*.35;vec3 slabTint=mix(vec3(.96,.95,.93),vec3(1.04,1.02,.98),_h2(sid));vec3 damp=mix(vec3(.82,.82,.80),vec3(1.10,1.07,1.02),smoothstep(.22,.78,fbm));diffuseColor.rgb*=slabTint*damp*(.93+.14*grit)*(1.-.26*jn);'
    :cacheKey==='classroom-door'?`
      vec3 dfn=normalize(cross(dFdx(wp),dFdy(wp)));
      vec2 duv=abs(dfn.y)>.7?wp.xz:vec2(wp.x+wp.z,wp.y);
      float dh=wp.y<3.6?max(0.,wp.y-.30):mod(wp.y,3.6);
      float grainV=_vn(vec2(duv.x*42.,duv.y*2.4))*.65+_vn(vec2(duv.x*96.,duv.y*6.))*.35;
      float panelLine=(1.-smoothstep(.015,.045,abs(dh-1.22)))*.10+(1.-smoothstep(.012,.035,abs(fract(duv.x*1.12)-.5)))*.06;
      float kick=(1.-smoothstep(.02,.36,dh))*(.32+.28*_vn(duv*vec2(14.,28.)));
      diffuseColor.rgb*=.92+.14*grainV-panelLine-.22*kick;
    `
    :/场地|草坪/.test(n)?'diffuseColor.rgb*=.94+.12*grain+.052*sin(wp.x*.55)*cos(wp.z*.63);'
    :'diffuseColor.rgb*=.92+.1*grain+.03*sin(wp.y*32.);'
    shader.fragmentShader='varying vec3 wp; uniform float clockTime,evening;\n'+vnoiseFn+'\n'+shader.fragmentShader.replace('#include <color_fragment>', '#include <color_fragment>\n'+noise+style)
    if(isCampusCement||isPaint||isCurb||bn==='西楼灰砖'||bn==='教室地砖'){
     Object.assign(shader.uniforms,roads)
     shader.fragmentShader=roadNoise+shader.fragmentShader
     if(isCampusCement)shader.fragmentShader=shader.fragmentShader.replace('#include <roughnessmap_fragment>','#include <roughnessmap_fragment>\nroughnessFactor=mix(.93,.55,wet);')
    }
   }
   m.customProgramCacheKey=()=>cacheKey
  }
  return m
 })
 for(const b of decoded.batches){
  const m=mats[b.m],id=b.id,range=b.r
  // Replaced below by the full row on the tree side of the lane.
  if(m.name==='车位白线'&&b.pos[2]>297&&b.pos[2]<304)continue
  const g=new T.BufferGeometry()
  // Remove only the old fixed pedestrian grille baked into the three gate batches.
  if(id==='GATE'&&['朱红','白模 · 主体','浅灰 · 暂估体块'].includes(m.name)){
   const grille=i=>{
    const x=b.pos[i*3],y=b.pos[i*3+1],z=b.pos[i*3+2]
    return x>=76.85&&x<=77.67&&y<1.67&&Math.abs(z-308)<.05
   }
   let count=0
   for(let i=0;i<b.idx.length;i+=3){
    if(grille(b.idx[i])&&grille(b.idx[i+1])&&grille(b.idx[i+2]))continue
    for(let j=0;j<3;j++)b.idx[count++]=b.idx[i+j]
   }
   b.idx=b.idx.subarray(0,count)
  }
  // Centre the nine raised characters over the granite wall, keeping the original strokes.
  if(m.name==='南门题金'){
   for(let i=0;i<b.pos.length;i+=3){
    const x=b.pos[i]-103.78,centre=Math.round(x/1.61)*1.61
    b.pos[i]=103.75+centre*1.36+(x-centre)*1.58
    b.pos[i+1]=1.44+(b.pos[i+1]-1.428)*1.36
   }
  }
  g.setAttribute('position',new T.BufferAttribute(b.pos,3))
  g.setAttribute('normal',new T.Int8BufferAttribute(b.norm,3,true))
  if(b.uv)g.setAttribute('uv',new T.BufferAttribute(b.uv,2))
  g.setIndex(new T.BufferAttribute(b.idx,1))
  g.computeBoundingBox()
  g.computeBoundingSphere()
  const mesh=new T.Mesh(g,m)
  if(/^苏铁(深绿|[012])$/.test(m.name))plants.feather(g,m)
  else plants.scatter(g,m)
  if(b.rail){
   mesh.receiveShadow=true
   closeDetails.push({mesh,range})
   scene.add(mesh)
   continue
  }
  if(range){
   mesh.userData.nearOnly=true
   closeDetails.push({mesh,range})
  }
  // At pedestrian height distant lettering and court lines are below reading size.
  if(!range&&/^(文化柱墨字|引路人红|引路人金|校训金字|铜字|北门白标线|北场白线|跑道标线白|篮筐橙)$/.test(m.name))streetDetails.push(mesh)
  if(m.name==='湖水面'){
   lake=mesh
   mirror=lakeMirror(mesh.geometry,time)
   scene.add(mirror)
  }
  mesh.userData.id=id
  mesh.castShadow=!cement.test(m.name)&&!curb.test(m.name)&&!marking.test(m.name)&&!/宿舍沥青路|楼间沥青道路|本初楼屋面灰|南场(水泥|花砖|绿胶|红胶|篮板)|行政前庭砖|行政青砖|行政东道|行政东草坪|场馆透玻|风雨操场透青玻|风雨操场红砖道|东侧红砖步道|东侧混凝土大道|食堂西道|西侧水泥路|东侧绿带草坪|宣传栏顶棚玻|北门水泥广场|北门黄标线|北门白标线|庭院风化水泥|庭院深灰步道|庭院北绿带|溪岸砖坪|青少水泥坪|青少迎宾红|青少林荫道|青少砂土|西北绿坪|球场红底|球场绿内|网球蓝底|网球青内|球馆深绿地胶|羽球场蓝|篮球地胶|篮球三秒区褐|球线|羽球黄线|菱形球网|网球菱形网|教室玻璃|礼堂幕墙透玻|礼堂采光透玻|本初楼雨棚透玻|本初楼平台石|路缘绿地|场地|草坪|铺装|水面|道路|广场浅灰石|广场深灰嵌边|广场红石嵌线|旗台广场石|本初楼前庭砖|广场蓝石条|北广场沥青道|路中黄线|广场暖红砖|跑道塑胶红|跑道标线白|跑道接力黄|跑道混凝土边|足球深绿草|足球浅绿草|球场白线|跳远沙坑|操场草角|东门红砖地|垃圾站地坪|垃圾站黄线/.test(m.name)
  mesh.receiveShadow=true
  if(id)buildings.push(mesh)
  if(/场地|草坪|铺装|水面|道路|球场|跑道|东侧红砖步道|东侧混凝土大道|食堂西道|西侧水泥路|北广场沥青道|楼间沥青道路|庭院风化水泥|庭院深灰步道|庭院北绿带|溪岸砖坪|行政东道|行政东草坪|礼堂灰花岗台阶/.test(m.name))surfaces.push(mesh)
  scene.add(mesh)
 }
 // Bilingual fascia on the south canopy of the international department.
 const sign=document.createElement('canvas')
 sign.width=1536;sign.height=216
 const ink=sign.getContext('2d')
 ink.fillStyle='#105ba9';ink.fillRect(0,0,1536,216)
 for(const [r,color] of [[92,'#cc3037'],[89,'white'],[74,'#cf323a'],[71,'#ffe070'],[39,'#c82932'],[30,'#ffe070']]){
  ink.fillStyle=color;ink.beginPath();ink.arc(119,108,r,0,Math.PI*2);ink.fill()
 }
 ink.fillStyle='#315d43';ink.fillRect(116,68,6,86)
 for(const s of [-1,1]){
  ink.beginPath();ink.ellipse(119+14*s,61,19,7,-s*.61,0,Math.PI*2);ink.fill()
 }
 ink.fillStyle='#c82932';ink.fillRect(84,150,70,6)
 ink.font='bold 14px Arial';ink.fillText('1955',103,172)
 ink.fillStyle='white';ink.font='bold 104px "Microsoft YaHei",sans-serif'
 ;[...'临川第一中学国际部'].forEach((ch,i)=>ink.fillText(ch,260+139*i,124))
 ink.font='bold 46px Arial';ink.fillText('LinChuan No. 1 Middle School International Department',262,186,1220)
 const face=new T.CanvasTexture(sign)
 face.colorSpace=T.SRGBColorSpace;face.anisotropy=4
 const fascia=new T.Mesh(new T.PlaneGeometry(7.65,1.07),new T.MeshBasicMaterial({map:face}))
 fascia.position.set(158,4.60,209.27)
 scene.add(fascia)
 // Crisp CanvasTexture plaques for 本初楼 (INFO) & 临川一中校史馆 (matching Photos 5 & 6).
 const makePlaque=(text,w,h,bg,fg,fontPx,x,y,z)=>{
  const c=document.createElement('canvas')
  c.width=512;c.height=Math.round(512*h/w)
  const ct=c.getContext('2d')
  ct.fillStyle=bg;ct.fillRect(0,0,c.width,c.height)
  ct.strokeStyle='#c99a3d';ct.lineWidth=14;ct.strokeRect(10,10,c.width-20,c.height-20)
  ct.fillStyle=fg;ct.textAlign='center';ct.textBaseline='middle'
  ct.font=`bold ${fontPx}px "Microsoft YaHei","SimHei",sans-serif`
  ct.fillText(text,256,c.height/2,460)
  const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=4
  const m=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshStandardMaterial({map:t,roughness:.45}))
  m.position.set(x,y,z);scene.add(m)
 }
 makePlaque('本初楼',2.24,1.18,'#dfd2b4','#3a2a1e',120,114.8,5.49,15.86)
 makePlaque('临川一中校史馆',4.36,0.82,'#442f1f','#f3cf74',56,106.0,6.76,14.94)
 // West-facing lake walk sign, framed in red.
 {
  const c=document.createElement('canvas');c.width=384;c.height=480
  const ctx=c.getContext('2d')
  ctx.fillStyle='#faf5e9';ctx.fillRect(0,0,384,480)
  for(let i=0;i<3;i++){
   ctx.fillStyle=['#c4d6d3','#83a6a6','#476f76'][i]
   ctx.beginPath();ctx.moveTo(18,248)
   for(let x=18;x<367;x++)ctx.lineTo(x,146+i*34+30*Math.cos(x*.037+i)+15*Math.sin(x*.061))
   ctx.lineTo(366,255);ctx.fill()
  }
  ctx.textAlign='center';ctx.fillStyle='#81382e';ctx.font='bold 54px "Microsoft YaHei"'
  ctx.fillText('自我减压',192,335)
  ctx.font='26px "Microsoft YaHei"';ctx.fillText('讲文明 · 树新风',192,404)
  const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace
  const sign=new T.Mesh(new T.PlaneGeometry(1.07,1.38),new T.MeshStandardMaterial({map:t}))
  sign.rotation.y=-Math.PI/2;sign.position.set(-90.056,1.44,-38);scene.add(sign)
 }
 // Crisp white-on-navy signage on U02 North Gate Police Guardhouse fascia (Fig 13)
 {
  const c=document.createElement('canvas');c.width=768;c.height=128
  const ct=c.getContext('2d');ct.fillStyle='#16386c';ct.fillRect(0,0,768,128)
  ct.fillStyle='#ffffff';ct.textAlign='center';ct.textBaseline='middle'
  ct.font='bold 42px "Microsoft YaHei",sans-serif';ct.fillText('POLICE   一体化警务室',384,66,720)
  const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=4
  const sm=new T.Mesh(new T.PlaneGeometry(5.6,0.52),new T.MeshBasicMaterial({map:t}))
  const a=31*Math.PI/180
  sm.position.set(-100+6*Math.cos(a)-(-3.55)*Math.sin(a),3.36,-(77+6*Math.sin(a)+(-3.55)*Math.cos(a)))
  sm.rotation.y=a
  scene.add(sm)
 }
 // The lake and narrow canal share a single mesh. Its bounding sphere covers
 // most of the campus, so test smaller pieces before paying for a second view.
 const waterTiles=new Map(),frustum=new T.Frustum(),vp=new T.Matrix4()
 if(lake){
  const g=lake.geometry,p=g.attributes.position,idx=g.index.array,point=new T.Vector3()
  for(let i=0;i<idx.length;i+=3){
   const tile=Math.floor(p.getZ(idx[i])/20)
   if(!waterTiles.has(tile))waterTiles.set(tile,new T.Box3())
   const bounds=waterTiles.get(tile)
   for(let j=0;j<3;j++)bounds.expandByPoint(point.fromBufferAttribute(p,idx[i+j]))
  }
 }
 const waterBounds=[...waterTiles.values()]
 let mirrorReady=false,preparingMirror=false
 function updateWater(){
  // Reflector draws the whole scene into a linear target with different shaders.
  // Keep normal water visible while those programs link in the background.
  const near=waterBounds.some(box=>box.distanceToPoint(camera.position)<(box.max.x-box.min.x>14?48:14)&&frustum.intersectsBox(box))
  if(near&&!preparingMirror){
   preparingMirror=true
   if(renderer.extensions.has('KHR_parallel_shader_compile')){
    const previous=renderer.getRenderTarget()
    renderer.setRenderTarget(mirror.getRenderTarget())
    renderer.compileAsync(scene,camera).then(()=>{mirrorReady=true})
    renderer.setRenderTarget(previous)
   }else mirrorReady=true
  }
  mirror.visible=near&&mirrorReady
  lake.visible=!mirror.visible
 }
 // Mirror texture coordinates are stored alongside the previous reflection,
 // so a static camera only needs to refresh moving objects occasionally.
 if(mirror){
  const renderMirror=mirror.onBeforeRender,lastView=new T.Matrix4()
  const eye=new T.Vector3(),orientation=new T.Quaternion()
  let refreshed=-Infinity
  mirror.onBeforeRender=function(...args){
   const now=performance.now()
   const stable=lastView.equals(vp)
   const smallPan=camera.position.y>8&&eye.distanceToSquared(camera.position)<16&&orientation.angleTo(camera.quaternion)<.08
   if(!this.forceUpdate&&now-refreshed<(stable?250:smallPan?100:50))return
   lastView.copy(vp);eye.copy(camera.position);orientation.copy(camera.quaternion);refreshed=now
   renderMirror.apply(this,args)
  }
 }
 const updateLevels=buildingLevels(scene,buildings,frostLevel)
 const sky=new T.Mesh(new T.SphereGeometry(1650,40,20),new T.ShaderMaterial({
   side:T.BackSide,depthWrite:false,uniforms:{zen:{value:new T.Color()},edge:{value:new T.Color()},brightness:{value:1},clockTime:time,sunDir:{value:new T.Vector3()},beam:{value:1}},
   vertexShader:'varying vec3 v;void main(){v=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
   fragmentShader:`varying vec3 v;uniform vec3 zen,edge,sunDir;uniform float brightness,clockTime,beam;
   float hash(vec2 p){return fract(sin(dot(p,vec2(36.2,13.72)))*4382.31);}
   float noise(vec2 p){vec2 i=floor(p),u=smoothstep(0.,1.,fract(p));return mix(mix(hash(i),hash(i+vec2(1,0)),u.x),mix(hash(i+vec2(0,1)),hash(i+1.),u.x),u.y);}
   void main(){vec3 d=normalize(v);vec2 uv=d.xz/(.1+max(d.y,0.))*2.5+vec2(clockTime*.0028,clockTime*.0012);float c=noise(uv)*.6+noise(uv*2.7)*.3+noise(uv*7.)*.1;
   vec3 col=mix(edge,zen,smoothstep(0.,mix(.78,.38,(1.-smoothstep(.15,.56,sunDir.y))*beam),d.y));col=mix(col,vec3(1.,.97,.93),brightness*.86*smoothstep(.54,.81,c)*smoothstep(.02,.25,d.y));
   float alignment=clamp(dot(d,sunDir),0.,1.);
   vec3 glow=mix(vec3(1.,.48,.16),vec3(1.,.92,.76),smoothstep(.12,.55,sunDir.y));
   col+=glow*(pow(alignment,14.)*.36+pow(alignment,280.)*.76)*beam;
   col=mix(col,vec3(1.,.98,.89),smoothstep(.99988,.99995,alignment)*beam);
   if(brightness<.2)col=mix(col,vec3(.085,.134,.21),smoothstep(.37,.83,c)*.63*smoothstep(.01,.32,d.y));
   gl_FragColor=vec4(col,1.);
   #include <colorspace_fragment>
   }`}))
 scene.add(sky)
 const ground=new T.Mesh(new T.PlaneGeometry(3200,3200),new T.MeshLambertMaterial({color:0x7d9978}))
 ground.rotation.x=-Math.PI/2;ground.position.y=-1.76;ground.receiveShadow=true;scene.add(ground)
 const box=new T.BoxGeometry()
 const surroundings=buildSurroundings(scene,plan,closeDetails,pillars),cityGround=new T.Color(0xd7dfda)
 const moves=[]
 const wardrobe=[]
 const students=campusStudents(scene,camera,frustum,wardrobe,floorHeight)
 const roadTraffic=traffic(fleet(scene,'car',14))
 // Campus micro-props (swjtu-3d): park benches & paired recycling bins.
 {
  const dm=new T.Object3D(),cc=new T.Color()
  const benchCoords=parkBenches
  const bWood=new T.InstancedMesh(box,new T.MeshLambertMaterial({color:0x9c6b43}),benchCoords.length*2)
  const bIron=new T.InstancedMesh(box,new T.MeshLambertMaterial({color:0x2b333b}),benchCoords.length*2)
  const bins=new T.InstancedMesh(box,new T.MeshLambertMaterial({color:0xffffff}),benchCoords.length*2)
  benchCoords.forEach(([x,z,ry],i)=>{
   const cs=Math.cos(ry),sn=Math.sin(ry)
   // Seat slat + backrest slat
   dm.position.set(x,.46,z);dm.rotation.set(0,ry,0);dm.scale.set(1.7,.08,.48);dm.updateMatrix();bWood.setMatrixAt(i*2,dm.matrix)
   dm.position.set(x-sn*.21,.76,z-cs*.21);dm.rotation.set(0,ry,0);dm.scale.set(1.7,.34,.06);dm.updateMatrix();bWood.setMatrixAt(i*2+1,dm.matrix)
   // Two side iron legs
   for(const [k,lx] of [[0,-.68],[1,.68]]){
    dm.position.set(x+cs*lx,.24,z-sn*lx);dm.rotation.set(0,ry,0);dm.scale.set(.08,.46,.42);dm.updateMatrix();bIron.setMatrixAt(i*2+k,dm.matrix)
   }
   // Paired green/blue recycling bins beside every bench
   for(const [k,lx,hex] of [[0,1.25,0x2e7d52],[1,1.62,0x2e6ca4]]){
    dm.position.set(x+cs*lx,.42,z-sn*lx);dm.rotation.set(0,ry,0);dm.scale.set(.30,.78,.28);dm.updateMatrix()
    bins.setMatrixAt(i*2+k,dm.matrix);bins.setColorAt(i*2+k,cc.setHex(hex))
   }
  })
  bWood.castShadow=bIron.castShadow=bins.castShadow=true;scene.add(bWood,bIron,bins)
 }
 // Natural swjtu-3d-inspired instanced forest: branched trunks, 1024px 5-species atlas incl. weeping willows (sp=4)
 function buildForest(items){
  if(!items||!items.length)return {leafMat:null,topMat:null,cover:null,shadows:null}
  let s=4235;const rnd=()=>(s=(48271*s)%2147483647)/2147483647
  const atlas=document.createElement('canvas');atlas.width=atlas.height=2048
  const ac=atlas.getContext('2d');ac.scale(2,2)
  const cw=1024/3,ch=512
  const palettes=[
   ['#273726','#435538','#637441','#899858'],
   ['#34452c','#546934','#748949','#9eaa64'],
   ['#607639','#ac996f','#ecb9aa','#ffe5d9'],
   ['#183623','#265232','#3c723e','#5b924e'],
   ['#3a5b24','#557e2e','#7ba33b','#a5c653'], // weeping willow (垂柳)
  ]
  const summer=[
   ['#123c24','#225a2c','#347236','#548845'],
   ['#234925','#39632b','#51853a','#7da844'],
   ['#29572d','#397337','#64953f','#91b950'],
   palettes[3],['#24532a','#407b32','#72a33b','#90bc52']]
  const autumn=[
   ['#76361b','#ac5821','#d5842d','#f6b354'],
   ['#646328','#98852b','#d2ab33','#f1cc60'],
   ['#8d3518','#bc4822','#e57623','#ffad35'],
   palettes[3],['#605c22','#8b8628','#b5a842','#dfbc5d']]
  let greens=palettes
  const crownSeed=s
  function paintCrowns(season){
   greens=season==='summer'?summer:season==='autumn'?autumn:palettes
   ac.clearRect(0,0,1024,1024)
   s=crownSeed
   greens.forEach((pal,q)=>{
    if(season==='winter'&&q!==3)return
    const ox=(q%3)*cw,oy=Math.floor(q/3)*ch,cx=ox+cw/2
    if(q===4){
     // Natural rounded weeping willow dome with wispy short trailing fronds (trunk stays visible below).
     ac.strokeStyle='#4c3a2a';ac.lineCap='round'
     for(const [dx,dy,w] of [[0,-165,10],[-62,-130,7],[65,-128,7],[-104,-82,5],[106,-84,5]]){
      ac.lineWidth=w;ac.beginPath();ac.moveTo(cx,oy+472);ac.quadraticCurveTo(cx+dx*.4,oy+472+dy*.62,cx+dx,oy+318+dy*.45);ac.stroke()
     }
     // Rounded leafy upper crown dome (oy+55..oy+325)
     for(let j=0;j<280;j++){
      const a=rnd()*Math.PI*2,rad=Math.pow(rnd(),.58)
      const lx=cx+Math.cos(a)*rad*(cw*.42)+(rnd()-.5)*16
      const ly=oy+192+Math.sin(a)*rad*128+(rnd()-.5)*14
      if(ly>oy+332||ly<oy+48||lx<ox+18||lx>ox+cw-18)continue
      const tier=Math.min(3,Math.max(0,Math.floor((1-(ly-oy)/345)*3.4+rnd()*.9)))
      ac.fillStyle=pal[tier]
      ac.save();ac.translate(lx,ly);ac.rotate(rnd()*Math.PI)
      ac.beginPath();ac.ellipse(0,0,10+rnd()*14,5+rnd()*8,0,0,Math.PI*2);ac.fill();ac.restore()
     }
     // Delicate short draping willow shoots hanging just below the crown edge
     for(let j=0;j<42;j++){
      const sx=ox+34+rnd()*(cw-68)
      const dist=Math.abs(sx-cx)/(cw*.44)
      if(dist>1)continue
      const topY=oy+158+dist*dist*68+rnd()*36
      const len=65+rnd()*60
      const sway=(rnd()-.5)*14
      ac.strokeStyle=pal[Math.min(3,Math.floor(rnd()*3.2))]
      ac.lineWidth=1.8+rnd()*1.0
      ac.beginPath();ac.moveTo(sx,topY);ac.quadraticCurveTo(sx+sway,topY+len*.55,sx+sway*.5,Math.min(oy+362,topY+len));ac.stroke()
      for(let k=0;k<7;k++){
       const tt=k/6,lx=sx+sway*tt*(1-tt*.3),ly=topY+len*tt
       if(ly>oy+362)break
       ac.fillStyle=pal[Math.min(3,Math.max(0,Math.floor((1-tt)*2.2+rnd()*1.5)))]
       ac.beginPath();ac.ellipse(lx+(rnd()-.5)*4,ly,3.5+rnd()*3.0,5.0+rnd()*4.0,(rnd()-.5)*.5,0,Math.PI*2);ac.fill()
      }
     }
     return
    }
    for(let j=0;j<(season==='summer'?320:season==='autumn'?175:235);j++){
     const a=rnd()*Math.PI*2,rad=Math.pow(rnd(),.60)
     const lx=cx+Math.cos(a)*rad*(cw*.42)+(rnd()-.5)*22
     const ly=oy+212+Math.sin(a)*rad*175+(rnd()-.5)*20
     if(ly>oy+408||ly<oy+26||lx<ox+18||lx>ox+cw-18)continue
     const tier=Math.min(3,Math.max(0,Math.floor((1-(ly-oy)/430)*3.4+rnd()*.95)))
     const spread=10+rnd()*22
     for(let k=0;k<60;k++){
      const angle=rnd()*6.28,r=Math.sqrt(rnd())*spread
      ac.fillStyle=pal[Math.min(3,Math.max(0,tier+Math.floor(rnd()*3)-1))]
      ac.beginPath();ac.ellipse(lx+r*Math.cos(angle),ly+r*.72*Math.sin(angle),1.6+rnd()*3,.75+rnd()*1.6,angle,0,6.29);ac.fill()
     }
    }
   })
  }
  paintCrowns('spring')
  const treeTex=new T.CanvasTexture(atlas);treeTex.colorSpace=T.SRGBColorSpace;treeTex.anisotropy=4
  const leafMat=new T.MeshLambertMaterial({map:treeTex,alphaTest:.40,side:T.DoubleSide,vertexColors:true})
  leafMat.shadowSide=T.DoubleSide
  leafMat.onBeforeCompile=shader=>{
   shader.uniforms.clockTime=time
   shader.uniforms.frostLevel=frostLevel
   shader.vertexShader='uniform float clockTime; varying float vAlign;\n'+shader.vertexShader.replace('#include <project_vertex>',`
    float gust=sin(clockTime*1.45+transformed.x*.42+transformed.z*.31)*.65+sin(clockTime*2.35-transformed.x*.19)*.35;
    float lift=clamp((transformed.y-1.8)/7.0,0.0,1.0);
    transformed.x+=gust*.11*lift;
    transformed.z+=gust*.05*lift;
    #include <project_vertex>
    vec3 fn=normalize(normalMatrix*objectNormal);
    vAlign=abs(dot(fn,normalize(mvPosition.xyz)));
   `)
   shader.fragmentShader='uniform float frostLevel; varying float vAlign;\n'+shader.fragmentShader.replace('#include <map_fragment>','#include <map_fragment>\nif(vAlign<.16)discard; diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.81,.89,.94),frostLevel*smoothstep(.024,.17,diffuseColor.g)*.83);')
  }
  const topCan=document.createElement('canvas');topCan.width=topCan.height=192
  const tc=topCan.getContext('2d')
  for(let j=0;j<420;j++){
   const a=rnd()*Math.PI*2,r=Math.sqrt(rnd())*76,x=96+Math.cos(a)*r,y=96+Math.sin(a)*r
   const lum=Math.min(252,Math.floor(210-r*.90+42*rnd()+.22*(x-y)))
   for(let i=0;i<14;i++){
    const k=lum*(.65+rnd()*.68)
    tc.fillStyle='rgb('+k+','+k+','+k+')';tc.beginPath();tc.ellipse(x+rnd()*18-9,y+rnd()*18-9,3,1.7,rnd()*3,0,6.29);tc.fill()
   }

  }
  const topTex=new T.CanvasTexture(topCan);topTex.colorSpace=T.SRGBColorSpace
  const topMat=new T.MeshBasicMaterial({map:topTex,alphaTest:.34})
  const shCan=document.createElement('canvas');shCan.width=shCan.height=96
  const sc=shCan.getContext('2d'),sg=sc.createRadialGradient(48,48,0,48,48,47)
  sg.addColorStop(0,'#0e1b08c8');sg.addColorStop(.3,'#1220107a');sg.addColorStop(.74,'#1825102c');sg.addColorStop(1,'#18251000')
  sc.fillStyle=sg;sc.fillRect(0,0,96,96)
  const shMat=new T.MeshBasicMaterial({map:new T.CanvasTexture(shCan),transparent:true,depthWrite:false,opacity:.68})
  const trunkMat=new T.MeshLambertMaterial({color:0x635144})
  const whiteMat=new T.MeshLambertMaterial({color:0xd6d3bf})
  for(const mat of [trunkMat,whiteMat]){
   mat.onBeforeCompile=s=>{
    s.uniforms.bark={value:bankLeaves}
    s.vertexShader='varying vec2 barkUV;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nbarkUV=uv;')
    s.fragmentShader='varying vec2 barkUV; uniform sampler2D bark;\n'+s.fragmentShader.replace('#include <map_fragment>',`#include <map_fragment>
     float ridge=texture2D(bark,barkUV*vec2(2.,.5)).r;
     diffuseColor.rgb*=(.51+.84*ridge)*(.68+.32*smoothstep(.0,.22,barkUV.y));`)
   }
  }
  // Taper before compressing the shared branch mesh into trunk-local height.
  const mainT=new T.CylinderGeometry(.083,.20,1,10)
  const boughs=[0,2.1,4.2,1.1,3.25].map((ba,i)=>{
   const length=2.1-.13*i
   const bg=new T.CylinderGeometry(.018,.093,length,7)
   bg.translate(0,length/2,0);bg.rotateZ(.52+i*.12);bg.scale(1,.26,1);bg.rotateY(ba);bg.translate(0,.09+i*.061,0)
   return bg
  })
  const branches=new T.InstancedMesh(mergeGeometries(boughs),trunkMat,items.length)
  const cards=6,n=items.length,pos=[],uv=[],col=[],idx=[]
  const trunks=new T.InstancedMesh(mainT,trunkMat,n)
  const distantTrunk=new T.CylinderGeometry(.11,.20,1,6,1,true)
  const sleeves=new T.InstancedMesh(new T.CylinderGeometry(.196,.214,1.02,8),whiteMat,n)
  const shadows=new T.InstancedMesh(new T.PlaneGeometry(1,1).rotateX(-Math.PI/2),shMat,n)
  const cover=new T.InstancedMesh(new T.PlaneGeometry(1,1).rotateX(-Math.PI/2),topMat,n)
  const dummy=new T.Object3D(),tint=new T.Color()
  const southWalls=plan.classrooms.filter(r=>r[1]===1)
  items.forEach(([x,z,h,sp=0],k)=>{
   const room=southWalls.find(r=>x>=r[3]&&x<r[4]&&z>-r[9]+3&&z<-r[9]+8)
   const clearance=room?Math.max(.12,z+room[9]+(x-room[8])*1.5/103.8-3.05):Infinity
   const spIdx=Math.min(4,Math.max(0,sp))
   const canalRow=x>-39&&x<-37&&Math.abs(z)<=25
   const girth=canalRow ? .46 : Math.min(1.18,h*.135)
   const ang=rnd()*Math.PI,w=h*(canalRow ? .64 : spIdx===2?.70:spIdx===4?.92:.88)*(.86+rnd()*.26)
   const u0=(spIdx%3)/3,v0=spIdx<3?.5:0
   const shade0=.82+rnd()*.24
   const c=new T.Color(shade0*(.94+rnd()*.1),shade0,shade0*(.92+rnd()*.1))
   for(let j=0;j<cards;j++){
    const th=ang+j*Math.PI/cards,cs=Math.cos(th),sn=Math.sin(th),st=pos.length/3
    const pitch=spIdx===4?(j%2===0?.22:-.24):(j%2===0?.24:-.28)
    for(const [a,b] of [[0,0],[1,0],[1,1],[0,1]]){
     const tx=(a-.5)*w*(j>2?.93:1),tz=(b-.35)*w*pitch
     const y=spIdx===4?h*(.24+b*.76):h*(.20+b*.82*(j>2?.95:1))
     pos.push(x+cs*tx+tz*sn,canalRow ? y*.76+h*.24 : y,z+Math.max(-clearance,-sn*tx+tz*cs))
     uv.push(u0+.006+a*(1/3-.012),v0+.006+b*(.5-.012))
     const br=b?1.16:(spIdx===4?.85:.74)
     col.push(c.r*br,c.g*br,c.b*br)
    }
    idx.push(st,st+1,st+2,st,st+2,st+3)
   }
   dummy.position.set(x,h*.28,z);dummy.rotation.set(0,ang,0);dummy.scale.set(girth,h*.56,girth);dummy.updateMatrix()
   trunks.setMatrixAt(k,dummy.matrix)
   dummy.position.set(x,canalRow ? .76 : .51,z);dummy.scale.set(girth,canalRow ? 1.5 : 1,girth);dummy.updateMatrix()
   sleeves.setMatrixAt(k,dummy.matrix)
   dummy.position.set(x,.055,z);dummy.rotation.set(0,0,0);dummy.scale.set(w*1.32,1,w*1.22);dummy.updateMatrix()
   shadows.setMatrixAt(k,dummy.matrix)
   dummy.position.set(x,h*.75,z);dummy.rotation.set(0,room?0:ang,0);dummy.scale.set(w*.86,1,Math.min(w*.82,2*clearance));dummy.updateMatrix()
   cover.setMatrixAt(k,dummy.matrix)
   tint.set(greens[spIdx][2+k%2])
   cover.setColorAt(k,tint)
  })
  const fg=new T.BufferGeometry()
  fg.setAttribute('position',new T.Float32BufferAttribute(pos,3))
  fg.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
  fg.setAttribute('color',new T.Float32BufferAttribute(col,3))
  fg.setIndex(idx);fg.computeVertexNormals()
  const foliage=new T.Mesh(fg,leafMat)
  foliage.name="campus-foliage"
  foliage.castShadow=trunks.castShadow=sleeves.castShadow=true
  foliage.receiveShadow=trunks.receiveShadow=sleeves.receiveShadow=true
  cover.visible=false
  branches.receiveShadow=true
  branches.frustumCulled=false
  const branchOrigin=new T.Vector3(Infinity,0,Infinity)
  scene.add(trunks,branches,sleeves,foliage,shadows,cover)
  // Species 3 keeps its leaves. Hide both the side cards and the aerial
  // canopy over deciduous trees, so bare branches also show from above.
  const evergreen=items.map(t=>t[3]===3)
  const leafyIndex=fg.index
  const winterIndex=new T.BufferAttribute(leafyIndex.array.filter((_,i)=>evergreen[Math.floor(i/(cards*6))]),1)
  const allTops=cover.instanceMatrix.array.slice()
  let bare,current='spring'
  const snowTint=new T.Color('#dce8ed')
  function frost(amount){
   bare.frost(amount)
   for(let i=0;i<n;i++)if(evergreen[i]){
    cover.setColorAt(i,tint.set('#385943').lerp(snowTint,amount*.66))
   }
   cover.instanceColor.needsUpdate=true
  }
  function setSeason(season){
   if(current===season)return
   current=season
   const winter=season==='winter'
   if(winter&&!bare){
    bare=winterBranches(items.filter((_,i)=>!evergreen[i]))
    scene.add(bare.mesh)
   }
   if(bare)bare.mesh.visible=winter
   fg.setIndex(winter?winterIndex:leafyIndex)
   paintCrowns(season)
   treeTex.needsUpdate=true
   cover.instanceMatrix.array.set(allTops)
   for(let i=0;i<n;i++){
    if(winter&&!evergreen[i])cover.instanceMatrix.array.fill(0,i*16,i*16+16)
    const palette=greens[items[i][3]]||greens[0]
    cover.setColorAt(i,tint.set(palette[2+i%2]))
   }
   cover.instanceMatrix.needsUpdate=cover.instanceColor.needsUpdate=true
  }
  return {leafMat,topMat,cover,shadows,setSeason,frost,update(altitude){
   trunks.geometry=altitude>18?distantTrunk:mainT
   branches.visible=current!=='winter'&&altitude<=18
   // Keep the main trunks everywhere. Rebuild nearby branches only after moving.
   if(branches.visible&&branchOrigin.distanceToSquared(camera.position)>36){
    branchOrigin.copy(camera.position)
    branches.count=0
    for(let i=0;i<n;i++){
     const [x,z]=items[i]
     if((x-branchOrigin.x)**2+(z-branchOrigin.z)**2>85**2)continue
     trunks.getMatrixAt(i,dummy.matrix)
     branches.setMatrixAt(branches.count++,dummy.matrix)
    }
    branches.instanceMatrix.needsUpdate=true
   }
   sleeves.visible=altitude<65
  }}
 }
 const gate=buildSouthGate(scene,pillars,surfaces,plan.fencePosts)
 const encounter={people:[...gate.guards,...students.walkers],active:null}
 buildEastGate(scene,pillars,mats.find(m=>m.name==='铺装'))
 const gold=mats.find(m=>m.name==='南门题金')
 if(gold){gold.color.set(0xffd379);gold.roughness=.32;gold.metalness=.26}
 for(const tree of plan.tree_list){
  if(tree[0]===-77&&tree[1]===-49)tree[1]=-52.65
  if(tree[0]===-73&&tree[1]===-52)tree[1]=-54.1
  if(tree[0]===-84&&tree[1]===-47)tree[1]=-48.5
  if(tree[0]===-62&&tree[1]===-58)tree[1]=-59.7
 }
 const forest=buildForest([
  ...plan.tree_list.filter(([x,z])=>!(x>145&&x<238&&z>285&&z<312&&x!==151.5||x>234&&x<238&&z>230&&z<=285)),
  [66.8,294.3,7.6,0],[17,308.5,8.4,0],[31,308.5,8.6,0],[45,308.5,8.2,0],[59,308.5,8.5,0],
  [-82,-32,6,3],[-74,-31.45,5.7,3],[-68,-31.65,5,1],[-59,-32,6,3],
  [179.55,289,8,0],[192,289,8,0],[233,305,8,0],[227,310,7,0],
  ...[239,249,265,277,290].map(z=>[224.2,z,7.4,0]),
  ...[155,174,193,213].map(x=>[x,313.5,8,0]),
  ...streetTrees,...surroundings.streetTrees
 ])
 // White plaster returns around the classroom end wall at each west-block stair landing.
 const plaster=mats.find(m=>m.name==='西楼白灰.191')
 for(const z of [112.958,157.958,201.458,244.958]){
  const endWall=new T.Mesh(new T.BoxGeometry(1.24,21.04,.32),plaster)
  endWall.position.set(53.58,10.82,z-.11)
  endWall.receiveShadow=true
  scene.add(endWall)
 }
 const studioCameraBoxes=[],studios=buildStudios(scene,pillars,studioCameraBoxes)
 const classrooms=buildClassrooms(scene,plan.classrooms,wardrobe)
 encounter.people.push(...(classrooms.classmates||[]))
 // Restore full paving width where the original path was clipped by the gym apron.
 const bank=[[-81.5,-33.48],[-80.56,-33.03],[-79.64,-32.62],[-78.68,-32.2],[-77.68,-31.82],[-76.59,-31.51],[-75.52,-31.28],[-74.42,-31.14],[-73.34,-31.074],[-72.26,-31.09],[-71.12,-31.185],[-69.95,-31.38],[-68.82,-31.62],[-67.69,-31.89],[-66.56,-32.19],[-65.43,-32.49],[-64.3,-32.8],[-63.17,-33.13],[-62.04,-33.48],[-60.91,-33.84],[-59,-34.5]]
 const paving=[],indices=[]
 for(const [x,z] of bank){
  const edge=z-bankOffset(x,z),i=paving.length/3
  paving.push(x,.061,edge-.1,x,.061,edge+1.7)
  if(i)indices.push(i-2,i-1,i,i,i-1,i+1)
 }
 const pathGeometry=new T.BufferGeometry()
 pathGeometry.setAttribute('position',new T.Float32BufferAttribute(paving,3))
 pathGeometry.setIndex(indices)
 pathGeometry.computeVertexNormals()
 const lakeside=new T.Mesh(pathGeometry,mats.find(m=>m.name==='风雨操场红砖道'))
 lakeside.receiveShadow=true
 scene.add(lakeside)
 lakeBridge(scene,pillars)
 buildHallExterior(scene,buildings,pillars,closeDetails,roads,plants.hall)
 adminForecourt(scene,mats,pillars)
 detailGrounds(scene,plants)
 for(const porch of [adminPorch,westPorch,internationalPorch])buildPorch(scene,pillars,porch)
 plants.flush()
 const hall=buildHall(scene,plan.hallRails)
 // Signs face south, towards the entrances.
 function venueSign(text,x,y,z,w,h,bg){
  const c=document.createElement('canvas')
  c.width=1024;c.height=Math.round(1024*h/w)
  const ctx=c.getContext('2d')
  ctx.fillStyle=bg;ctx.fillRect(0,0,c.width,c.height)
  ctx.fillStyle='#ffe5a3';ctx.fillRect(0,c.height-9,c.width,9)
  ctx.textAlign='center';ctx.textBaseline='middle';ctx.font='bold '+Math.floor(c.height*.47)+'px Microsoft YaHei'
  ctx.fillText(text,512,c.height/2,900)
  const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace
  const panel=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map}))
  panel.geometry.translate(x,y,z);panel.geometry.computeBoundingBox();scene.add(panel);closeDetails.push({mesh:panel,range:75})
 }
 venueSign('临川一中   ·   羽毛球混合团体赛',-87,2.45,-26.22,13,3.5,'#ba4930')
 const stalls=['面点','粉面','家常菜','小炒','套餐','蒸菜','汤品']
 for(let i=0;i<13;i++) venueSign(String(i+1).padStart(2,'0')+'   '+stalls[i%7],-21+i*4,3.31,-39.87,3.9,.7,'#83442c')
 const glow=new T.Group()
 const sprite=document.createElement('canvas');sprite.width=sprite.height=128
 const ctx=sprite.getContext('2d'),gradient=ctx.createRadialGradient(64,64,0,64,64,64)
 for(let [p,c] of [[0,'#fff6bc'],[.12,'#ffcb7299'],[.46,'#ffad5333'],[1,'#ffa64e00']])gradient.addColorStop(p,c)
 ctx.fillStyle=gradient;ctx.fillRect(0,0,128,128)
 const map=new T.CanvasTexture(sprite),pool=new T.MeshBasicMaterial({map,color:0xffd298,transparent:true,depthWrite:false,blending:T.AdditiveBlending,opacity:.41})
 const halo=new T.SpriteMaterial({map,transparent:true,blending:T.AdditiveBlending,depthWrite:false})
 // A narrow highlight follows the eye on wet paving. Batch all lamp footprints together.
 const bulbs=[]
 for(const [x,z,h] of gate?.lights||[]){
   const star=new T.Sprite(halo);star.position.set(x,h,z)
   star.scale.setScalar(5);glow.add(star)
   bulbs.push([x,z,.105,h])
 }
 for(const [x,z,kind=0,...offsets] of plan.lights){
   for(const dx of offsets.length?offsets:[0]){
     const star=new T.Sprite(halo);star.position.set(x+dx,kind===1?6.81:kind===2?3.85:5.05,z)
     star.scale.setScalar(kind===0?6:4.2);glow.add(star)
     bulbs.push([x+dx,z,.105,star.position.y])
   }
 }
 // The curved entrance is above grade, with a separate lower landing at the foot of the stairs.
 for(let j=-3;j<=3;j++){
   bulbs.push([172+5.8*j,255+20*Math.sqrt(1-(5.8*j/25)**2),3.43,11.6])
   if(j>=-2&&j<=0)bulbs.push([172+5.8*j,296,.09,11.6])
 }
 const patch=new T.PlaneGeometry(1,1).rotateX(-Math.PI/2)
 const pools=new T.InstancedMesh(patch,pool,bulbs.length)
 const glints=new T.InstancedMesh(patch,pool.clone(),bulbs.length)
 glints.material.opacity=.86;glints.frustumCulled=false
 const blot=new T.Object3D()
 bulbs.forEach(([x,z,y],i)=>{
   blot.position.set(x,y,z);blot.scale.set(y>3?7:18,1,y>3?7:18);blot.updateMatrix();pools.setMatrixAt(i,blot.matrix)
 })
 glow.add(pools,glints)
 moves.push(()=>{
   if(!glow.visible)return
   const eye=camera.position
   glints.visible=eye.y<55
   if(!glints.visible)return
   bulbs.forEach(([x,z,y,h],i)=>{
     const a=eye.x-x,b=eye.z-z,d=Math.max(.1,Math.hypot(a,b))
     const length=Math.min(y>3?4:13,d*(h-y)/(h+Math.max(0,eye.y)-y))
     blot.position.set(x+.38*length*a/d,y+.006,z+.38*length*b/d)
     blot.rotation.y=Math.atan2(a,b);blot.scale.set(1.18,1,length*1.52)
     blot.updateMatrix();glints.setMatrixAt(i,blot.matrix)
   })
   glints.instanceMatrix.needsUpdate=true
 })
 scene.add(glow)
 scene.fog=new T.FogExp2()
 let lightPeriod=-1,minute=430
 const tint=new T.Color()
 function daylight(){
  const winter=seasonName==='winter',summer=seasonName==='summer',autumn=seasonName==='autumn'
  const u=sky.material.uniforms,smooth=T.MathUtils.smoothstep
  // Campus coordinates: east +X, south +Z. A lower winter arc gives longer shadows.
  const noon=T.MathUtils.degToRad(winter?40:summer?79:autumn?53:64)
  const hour=(minute-370)*Math.PI/730
  const height=Math.sin(hour)*Math.sin(noon)
  const warm=1-smooth(height,.19,.72),night=smooth(minute,1082,1140)
  const beam=smooth(height,-.02,.20)
  const direction=u.sunDir.value
  direction.set(Math.cos(hour),Math.max(.075,height),Math.sin(hour)*Math.cos(noon)).normalize()
  if(minute>=1140)direction.set(.48,.68,.55).normalize()
  sun.position.copy(sun.target.position).addScaledVector(direction,700)
  const mix=(color,day,dusk,dark)=>color.set(day).lerp(tint.set(dusk),warm).lerp(tint.set(dark),night)
  mix(sun.color,winter?0xfff8f0:autumn?0xffe6c0:0xfff0db,0xffb071,0xb6ceff)
  sun.intensity=(winter?2.04:2.48)*beam+.40*smooth(minute,1140,1170)
  sun.shadow.intensity=.90-.14*warm-.34*night
  mix(hemi.color,0xdaf0ff,0xc4d7ff,0xa7cafa)
  mix(hemi.groundColor,0xd8c9ae,0xefbd95,0x9596b0)
  hemi.intensity=1.24-.05*warm-.73*night
  mix(u.zen.value,winter?0x92acc6:summer?0x327fd0:0x4b96df,0x727fbc,0x071326)
  mix(u.edge.value,0xcce4f5,minute<735?0xffd4ad:0xffb483,0x35485d)
  u.brightness.value=1-.32*warm-.654*night
  u.beam.value=smooth(height,0,.12)
  if(forest.leafMat){
   mix(forest.leafMat.color,0xffffff,0xffedda,0x8297ab)
   forest.leafMat.emissive.set(0x0c1a1c).multiplyScalar(night)
   mix(forest.topMat.color,0xffffff,0xffe9d0,0x758c9d)
   forest.shadows.material.opacity=(winter?.24:summer?.64:.49)*(1-.53*warm)*(1-night)
  }
  evening.value=smooth(minute,1010,1140)
  for(const m of lamps){
   const fixture=/灯罩|檐灯/.test(m.name)
   m.emissiveIntensity=evening.value*(fixture?3.2:1.12)
  }
  scene.fog.color.copy(u.edge.value)
  scene.fog.base=(.00074+.00041*warm+.00080*night)*(winter?1.12:1)
  renderer.toneMappingExposure=1.05-.03*warm-.06*night
  renderer.shadowMap.needsUpdate=true
 }
 function light(i,m=430){
   // Reuse the static map between clock ticks and once the moon has risen.
   const next=Math.min(m,1170)
   if(minute===next&&lightPeriod===i)return
   minute=next
   daylight()
   if(lightPeriod===i)return
   lightPeriod=i
   glow.visible=i===2
   gate?.setTheme(i)
   gold?.emissive.set([0x492900,0x865015,0xffbd49][i])
   surroundings.setTheme(i)
   classrooms.setTheme(i)
   hall.setTheme(i)
   if(mirror)mirror.material.uniforms.color.value.set([0x4b7064,0x4d4b30,0x142629][i])
   for(const m of lamps){
     m.emissive.set(m.name==='自习窗灯'?0xfff2d4:m.name==='灯罩'?0xffecd2:m.name==='礼堂檐灯'?0xffae48:0xffc481)
   }
   if(mirror)mirror.forceUpdate=true
 }
 // Start linking materials for close views after the first frame, before a camera flight.
 if(renderer.extensions.has('KHR_parallel_shader_compile')){
  requestAnimationFrame(()=>renderer.compileAsync(scene,camera))
 }
 // Tint planted surfaces only. Keep buildings and sports markings legible.
 const planting=[]
 for(const m of [...mats,...plants.hallMaterials]){
  const lawn=turf.test(m.name)&&!m.name.startsWith('足球')
  const tree=/^香樟/.test(m.name)
  if(lawn||tree||/山茶|若士楼冬青|花坛深绿|连廊灌木深|溪岸灌木|溪岸芦苇|金叶女贞|绿篱|庭院冬青|溪岸冬青|行政东冬青/.test(m.name)){
   planting.push({m,spring:m.color.clone(),summer:m.color.clone().multiplyScalar(.79),
    autumn:new T.Color(lawn?0xafa35e:tree?0x476638:0x897838),
    winter:new T.Color(lawn?0x969260:tree?0x304e39:0x626b43),coverage:lawn?.92:tree?.38:.65})
  }
 }
 let groundTint=0x7d9978,snow,seasonName='spring'
 const snowColor=new T.Color(0xe3ecf2)
 function setSnow(amount){
  if(amount>0&&!snow){
   snow=makeSnow(renderer,buildings,time,evening)
   scene.add(snow.points)
  }
  snow?.setIntensity(amount)
  frostLevel.value=amount
  if(seasonName==='winter'){
   forest.frost?.(amount)
   surroundings.setSnow(amount)
   groundTint=new T.Color(0x878663).lerp(snowColor,amount*.78).getHex()
   for(const item of planting)item.m.color.copy(item.winter).lerp(snowColor,amount*item.coverage)
  }
  if(mirror)mirror.forceUpdate=true
 }
 function setSeason(season){
  seasonName=season
  forest.setSeason?.(season)
  plants.season(season)
  surroundings.setSeason(season)
  groundTint=season==='autumn'?0xad965e:season==='summer'?0x648358:0x7d9978
  for(const item of planting)item.m.color.copy(item[season])
  daylight()
 }
 light(0)
 const updateShadows=actorShadows(renderer,scene,sun,mats.filter(m=>!m.transparent))
 function render(focus){
  updateShadows(focus)
  renderer.render(scene,camera)
 }
 return {render,encounter,hitsDoor:gate.hitsDoor,hitsCar:roadTraffic.hitsCar,ground:floorHeight,wardrobe,setSeason,setSnow,scene,camera,renderer,buildings,surfaces,pillars,studioCameraBoxes,classrooms,hall,light,draw(t,walking=false,dt=.016,player=null,riding=false){
   roadTraffic.update(t,player,riding)
   ground.material.color.set(groundTint).lerp(cityGround,T.MathUtils.smoothstep(camera.position.y,70,345)*(1-evening.value))
   scene.fog.density=scene.fog.base*Math.min(1,700/Math.max(700,camera.position.y*1.32))
   const near=walking?.06:Math.max(.12,camera.position.y*.034)
   if(camera.near!==near){camera.near=near;camera.updateProjectionMatrix()}
   forest.update?.(camera.position.y)
   if(forest.cover)forest.cover.visible=camera.position.y>46
   camera.updateMatrixWorld()
   frustum.setFromProjectionMatrix(vp.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse))
   if(mirror)updateWater()
   // A long street's bounding sphere can reach behind the camera. Test its actual box.
   // Reflection and shadow passes also need objects outside the main view.
   const view=mirror?.visible||renderer.shadowMap.needsUpdate?null:frustum
   updateLevels(camera.position,view,walking)
   for(const mesh of streetDetails){
    const bounds=mesh.geometry.boundingBox
    mesh.visible=(!walking||bounds.distanceToPoint(camera.position)<110)&&(!view||view.intersectsBox(bounds))
   }
   for(const {mesh,range} of closeDetails){
    const bounds=mesh.boundingBox||mesh.geometry.boundingBox
    mesh.visible=bounds.distanceToPoint(camera.position)<range&&(!view||view.intersectsBox(bounds))
   }
   gate.update(t,dt,player,encounter.active)
   for(const room of studios)room.visible=camera.position.distanceTo(room.position)<55
   time.value=t;sky.position.copy(camera.position);students.update(t,player,encounter.active);moves.forEach(f=>f(t));classrooms.update(t,camera,frustum,dt);hall.update(t,camera);render(player)
 }}
}
