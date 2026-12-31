import * as T from 'three'

export const turf=/^(场地|路缘绿地|庭院北绿带|操场草角|.*草坪|.*绿坪|足球[深浅]绿草)$/
const shrub=/绿篱|红叶篱|红檵|石楠|冬青|灌木|女贞|香樟|花坛深绿|东庭亮绿|行政东嫩绿|浓绿篱|苏铁深绿|棕榈深绿/
const noise=`
float patchNoise(vec2 p){
 vec2 f=fract(p),i=floor(p);
 f=f*f*(3.-2.*f);
 vec4 a=vec4(0.,12.9898,78.233,91.2228)+dot(i,vec2(12.9898,78.233));
 vec4 h=fract(sin(a)*4375.3);
 return mix(mix(h.x,h.y,f.x),mix(h.z,h.w,f.x),f.y);
}`
const grass=`
 vec2 p=groundPos.xz+groundPos.y*vec2(.71,.93);
 float dry=smoothstep(.24,.77,.47*patchNoise(p*.18)+.32*patchNoise(p*.86)+.21*patchNoise(p*4.7));
 float blades=texture2D(detailMap,p*.49).r+texture2D(detailMap,mat2(.51,-.73,.73,.51)*p).r;
 diffuseColor.rgb*=mix(vec3(.56,.79,.71),vec3(1.32,1.12,1.13),dry)*(.20+.76*blades)*(.76+.48*patchNoise(p*12.));
`
const leaves=`
 vec3 p=groundPos*.68;
 vec3 w=pow(abs(normalize(cross(dFdx(p),dFdy(p)))),vec3(4.));
 w/=max(.001,w.x+w.y+w.z);
 float l=dot(w,vec3(texture2D(detailMap,p.yz).r,texture2D(detailMap,p.xz).r,texture2D(detailMap,p.xy).r));
 vec2 q=p.xz+p.y;
 diffuseColor.rgb*=(.11+1.42*l)*(.36+.82*patchNoise(q*3.)+.43*patchNoise(q*12.))*mix(.36,1.,smoothstep(.13,.82,groundPos.y));
`
export function landscape(scene,bankLeaves,closeDetails){
 let seed=537
 const rnd=()=>(seed=seed*48271%2147483647)/2147483647
 const canvas=document.createElement('canvas')
 canvas.width=canvas.height=512
 const c=canvas.getContext('2d')
 c.fillStyle='#777';c.fillRect(0,0,512,512)
 for(let i=0;i<62000;i++){
  const x=rnd()*512,y=rnd()*512,a=rnd()*6.28,r=2+rnd()*10,k=25+rnd()*210
  c.strokeStyle='rgb('+k+','+k+','+k+')'
  c.lineWidth=.6+rnd()*1.6
  c.beginPath();c.moveTo(x,y);c.lineTo(x+r*Math.cos(a),y+r*Math.sin(a));c.stroke()
 }
 const blades=new T.CanvasTexture(canvas)
 blades.wrapS=blades.wrapT=T.RepeatWrapping
 blades.anisotropy=bankLeaves.anisotropy=4
 // The grove exports two panels across each frond, the north beds one.
 const fern=document.createElement('canvas')
 fern.width=256;fern.height=512
 const pen=fern.getContext('2d')
 pen.fillStyle='#ddd';pen.fillRect(123,0,10,512)
 for(let i=0;i<42;i++)for(const side of [-1,1]){
  const y=524-i*12.5
  pen.fillStyle=['#aaa','#eee','#bbb','#fff'][i%4]
  pen.beginPath();pen.moveTo(128,y);pen.lineTo(128+side*126,y-33-i*.33)
  pen.lineTo(128+side*90,y-17-i*.33);pen.lineTo(128,y+9);pen.fill()
 }
 const fronds=new T.CanvasTexture(fern)
 function feather(g,m){
  const split=m.name!=='苏铁深绿',rows=split?16:3,cols=split?2:1
  const uv=new T.BufferAttribute(new Float32Array(g.attributes.position.count*2),2)
  const ids=g.index.array
  for(let i=0;i<ids.length;i+=6){
   const j=i/6,col=j%cols,row=Math.floor(j/cols)%rows
   const u=col/cols,v=row/rows
   uv.setXY(ids[i],u,v)
   uv.setXY(ids[i+1],split?u:u+1,split?v+1/rows:v)
   uv.setXY(ids[i+2],u+1/cols,v+1/rows)
   uv.setXY(ids[i+5],split?u+.5:u,split?v:v+1/rows)
  }
  g.setAttribute('uv',uv)
  m.map=fronds;m.alphaTest=.38;m.side=T.DoubleSide
 }
 function finish(m){
  const n=m.name.replace(/\.\d+$/,''),lawn=turf.test(n)
  if(!lawn&&!shrub.test(n))return false
  const red=/红|紫/.test(n)
  m.color.set(lawn?(/足球深/.test(n)?0x62733e:/足球浅/.test(n)?0x798c4e:0x798748):
   red?0x643e4a:/亮绿|嫩绿|女贞/.test(n)?0x889343:/香樟|苏铁|棕榈/.test(n)?0x455937:0x516440)
  m.customProgramCacheKey=()=>lawn?'meadow':'evergreen'
  m.onBeforeCompile=s=>{
   s.uniforms.detailMap={value:lawn?blades:bankLeaves}
   s.vertexShader='varying vec3 groundPos;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\ngroundPos=position;')
   s.fragmentShader='varying vec3 groundPos;uniform sampler2D detailMap;\n'+noise+'\n'+s.fragmentShader.replace('#include <map_fragment>','#include <map_fragment>\n'+(lawn?grass:leaves))
  }
  return true
 }
 // Surface samples stay on the original planting beds. Batch by location to limit overdraw.
 const tiles=new Map(),a=new T.Vector3(),b=new T.Vector3(),d=new T.Vector3(),normal=new T.Vector3(),point=new T.Vector3()
 function scatter(g,m){
  const lawn=turf.test(m.name),tree=m.name.startsWith('香樟')
  if(!/^(庭院草坪|五六教草坪|一教前草坪|行政东草坪|若士楼草坪|庭院北绿带)$/.test(m.name)&&(!shrub.test(m.name)||/苏铁|棕榈/.test(m.name)))return
  const p=g.attributes.position,index=g.index.array
  for(let i=0;i<index.length;i+=3){
   a.fromBufferAttribute(p,index[i]);b.fromBufferAttribute(p,index[i+1]).sub(a);d.fromBufferAttribute(p,index[i+2]).sub(a)
   const area=normal.crossVectors(b,d).length()*.5
   normal.normalize()
   if(normal.y<(lawn?.96:-.55))continue
   const count=Math.floor(area*(lawn?3:tree?4:32)+rnd())
   for(let j=0;j<count;j++){
    const u=Math.sqrt(rnd()),v=rnd()*u
    point.copy(a).addScaledVector(b,u-v).addScaledVector(d,v)
    const {x,y,z}=point
    if(m.name==='若士楼草坪'&&z>294.22)continue
    const key=[Math.floor(x/28),Math.floor(z/28),lawn].join(',')
    if(!tiles.has(key))tiles.set(key,{lawn,items:[]})
    const flower=/山茶|圆球灌木/.test(m.name)&&rnd()<.063
    tiles.get(key).items.push([x+(flower?.11*normal.x:0),y+(flower?.11*normal.y:0),z+(flower?.11*normal.z:0),flower?0xff4261:m.color,flower?.09:tree?.72:lawn?.12:.25,normal.y])
   }
  }
 }
 const hallMaterials=[],detailMats=[]
 function hall(g,name){
  let m=hallMaterials.find(mat=>mat.name===name)
  if(!m){
   m=new T.MeshStandardMaterial({name,roughness:.9})
   finish(m);hallMaterials.push(m)
  }
  scatter(g,m)
  const mesh=new T.Mesh(g,m)
  mesh.receiveShadow=true;mesh.castShadow=!turf.test(name)
  scene.add(mesh)
 }
 function flush(){
  const quad=new T.PlaneGeometry(1,1),obj=new T.Object3D(),color=new T.Color()
  for(const lawn of [false,true]){
   const tex=document.createElement('canvas')
   tex.width=tex.height=128
   const ctx=tex.getContext('2d')
   for(let i=0;i<(lawn?36:68);i++){
    const angle=rnd()*6.28,r=Math.sqrt(rnd())*49,k=70+rnd()*182
    ctx.fillStyle='rgb('+k+','+k+','+k+')'
    ctx.beginPath()
    if(lawn){
     const x=rnd()*104+12
     ctx.moveTo(x,128);ctx.lineTo(x+rnd()*42-21,rnd()*88);ctx.lineTo(x+4,128)
    }else ctx.ellipse(64+r*Math.cos(angle),64+r*Math.sin(angle),7+rnd()*7,3+rnd()*4,angle+rnd(),0,6.29)
    ctx.fill()
   }
   const mat=new T.MeshLambertMaterial({map:new T.CanvasTexture(tex),side:T.DoubleSide,alphaTest:.42})
   detailMats.push(mat)
   if(lawn)mat.onBeforeCompile=s=>{
    s.vertexShader=s.vertexShader.replace('#include <defaultnormal_vertex>','#include <defaultnormal_vertex>\ntransformedNormal=mat3(viewMatrix)*vec3(0.,1.,0.);')
    s.fragmentShader=s.fragmentShader.replace('#include <normal_fragment_begin>','#include <normal_fragment_begin>\nnormal*=faceDirection;')
   }
   for(const tile of tiles.values()){
    if(tile.lawn!==lawn)continue
    const mesh=new T.InstancedMesh(quad,mat,tile.items.length)
    tile.items.forEach(([x,y,z,tint,size,up],i)=>{
     const r=size*(.73+.6*rnd())
     obj.position.set(x,y+(lawn?.16*r:.022),z)
     obj.rotation.set(lawn?0:(rnd()-.5)*2.9,rnd()*6.28,lawn?0:rnd()*3.14,'YXZ')
     obj.scale.set(r,r*(lawn?.43:.8),1);obj.updateMatrix()
     mesh.setMatrixAt(i,obj.matrix)
     mesh.setColorAt(i,color.set(tint).multiplyScalar(lawn?1.53:(1.5+.44*up)*(.71+.93*rnd())))
    })
    mesh.name=lawn?'grass-tufts':'leaf-sprays'
    mesh.receiveShadow=true;mesh.computeBoundingBox()
    closeDetails.push({mesh,range:lawn?15:40})
    scene.add(mesh)
   }
  }
  tiles.clear()
 }
 return {finish,feather,scatter,hall,flush,hallMaterials,season(name){
  detailMats[0].color.set(name==='winter'?0xa6a48c:name==='summer'?0xdce6cf:0xffffff)
  detailMats[1].visible=name!=='winter'
  detailMats[1].color.set(name==='autumn'?0xffd380:0xffffff)
 }}
}
