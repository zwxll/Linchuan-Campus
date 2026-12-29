import * as T from 'three'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
import {roadNoise,concrete} from './road-surface.js'

export function buildHallExterior(scene,buildings,pillars,closeDetails,roads,plant){
 const canvas=document.createElement('canvas')
 canvas.width=canvas.height=2048
 const ctx=canvas.getContext('2d')
 function rect(x,y,w,h,color){ctx.fillStyle=color;ctx.fillRect(x,y,w,h)}
 rect(0,0,2048,2048,'white')
 function label(msg,y,size,color,x=512){
  ctx.textAlign='center';ctx.font='bold '+size+'px Microsoft YaHei,sans-serif'
  ctx.lineWidth=10;ctx.strokeStyle='#fff';if(color!=='white')ctx.strokeText(msg,x,y)
  ctx.fillStyle=color;ctx.fillText(msg,x,y)
 }
 rect(0,0,1024,340,'#b1db9c');rect(18,18,988,304,'#dcefd7')
 label('临川一中校园超市',176,110,'#bd3342')
 label('主营：食品、文具、日用品百货',265,48,'#913237')
 rect(0,350,1024,520,'#e1f4ef')
 for(let i=0;i<32;i++)rect(i*32,760+44*Math.sin(i*.23),32,160,'#86bc85')
 label('全民动员   全民参与',487,52,'#ac3942')
 label('同创文明城市  共享和谐家园',632,70,'#b33840')
 rect(0,940,512,160,'#2376a9');rect(0,1100,512,180,'#ffdf64')
 label('P  非机动车',1055,77,'white',256);label('停 放 区',1220,72,'#282d36',256)
 rect(536,935,262,352,'#ab2226')
 ctx.textAlign='center'
 for(const [msg,y,size,c] of [['自行车',977,42,'white'],['专用停车区',1012,34,'white'],['高二停车区',1080,43,'#ffd272'],['高一停车区',1163,43,'#ffd272'],['发电房',1258,54,'white']]){
  ctx.font='bold '+size+'px Microsoft YaHei';ctx.fillStyle=c;ctx.fillText(msg,666,y)
 }
 rect(816,938,184,345,'#e3dfd1');rect(820,1159,176,4,'#777777')
 ctx.fillStyle='#9c2729';ctx.font='bold 43px Microsoft YaHei'
 ctx.fillText('消火栓',910,1030);ctx.fillText('灭火器',910,1230)
 // Brick and window tiles share the sign atlas.
 rect(1030,0,1000,1024,'#cbc5bc')
 for(let j=0;j<64;j++)for(let i=0;i<16;i++)
  rect(1060+i*60-j%2*30,j*16,58,14,['#b66b5e','#bd7365','#ac6155','#c17a6c','#b2675a'][(i*7+j*11+i*j)%5])
 for(let s=0;s<22;s++){
  const sx=1050+(s*97)%960,sw=14+(s*13)%28
  const g=ctx.createLinearGradient(0,0,0,1024)
  g.addColorStop(0,'rgba(42,26,22,0.14)')
  g.addColorStop(.28,'rgba(42,26,22,0.08)')
  g.addColorStop(1,'rgba(42,26,22,0.0)')
  ctx.fillStyle=g;ctx.fillRect(sx,0,sw,1024)
 }
 for(let k=0;k<3;k++){
  const x=k*630,y=1310
  const grad=ctx.createLinearGradient(0,y,0,2010)
  grad.addColorStop(0,k===2?'#9cdbd6':'#8aa7b7');grad.addColorStop(1,k===2?'#234c48':'#36434b')
  rect(x,y,610,700,grad)
  if(k===1){
   // Realistic light draped beige side curtains leaving wide clear blue-grey glass in the middle (Photos 8 & 11).
   for(const [cx0,cw] of [[x+12,118],[x+480,118]]){
    for(let j=0;j<8;j++){
     const px=cx0+j*(cw/8)
     rect(px,y+14,cw/8+.5,672,j%2?'rgba(195,178,154,.72)':'rgba(218,204,182,.72)')
    }
   }
  }
  for(const u of [0,200,400,600])rect(x+u,y,9,700,k===2?'#304a50':'#d5d7cf')
  for(const v of [0,165,528,690])rect(x,y+v,610,9,k===2?'#304a50':'#d5d7cf')
  if(k!==2)for(let j=1;j<20;j++)rect(x+j*30,y+544,4,150,'#d3d4cd')
 }
 // Fine dense weathered grey concrete honeycomb grass-grid pavers (植草砖) matching Figs 1, 2, 9.
 rect(1060,1050,900,240,'#9b9c96')
 for(let j=0;j<28;j++)for(let i=0;i<108;i++){
  const cx=1064+i*8.3+(j%2)*4.15,cy=1054+j*8.5
  ctx.fillStyle=['#4b6138','#5a6c40','#696f4a','#5f5a4a'][(i*5+j*3+(i*j)%7)%4]
  ctx.beginPath()
  ctx.moveTo(cx,cy-3.0);ctx.lineTo(cx+3.2,cy);ctx.lineTo(cx,cy+3.0);ctx.lineTo(cx-3.2,cy);ctx.closePath();ctx.fill()
 }
 for(let s=0;s<18;s++){
  const sx=1060+(s*131)%860,sy=1050+(s*73)%220
  const g=ctx.createRadialGradient(sx,sy,4,sx,sy,48)
  g.addColorStop(0,'rgba(72,62,48,0.28)');g.addColorStop(1,'rgba(72,62,48,0)')
  ctx.fillStyle=g;ctx.fillRect(sx-48,sy-48,96,96)
 }
 rect(1890,1320,150,110,'#f1da5d');rect(1890,1320,150,55,'#108bc1')
 label('P  停车',1362,36,'white',1965)
 // Cream-white horizontally louvered spandrel divider swatch (Photos 8 & 11).
 rect(1890,1450,150,220,'#e8e3d5')
 for(let j=0;j<11;j++){
  rect(1890,1456+j*20,150,7,'#cfc8b6')
  rect(1890,1450+j*20,150,6,'#f3efe3')
 }
 // Warm red cultural display board visible behind U01 1F terrace windows (Photos 5 & 7).
 rect(1890,1690,150,180,'#a92d2c')
 rect(1898,1704,58,68,'#f2eee4');rect(1966,1704,64,68,'#e8c468')
 rect(1898,1786,132,72,'#d94b42');rect(1910,1800,108,42,'#f6efe2')
 // Small white/yellow warning notice for parking pillar (Photo 11).
 rect(1890,1886,150,140,'#f4d03f');rect(1894,1890,142,40,'#2376a9');rect(1894,1938,142,84,'#f5f2e6')
 rect(1912,1952,106,10,'#444');rect(1912,1972,82,10,'#c0392b');rect(1912,1992,96,10,'#444')
 const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace;map.anisotropy=4
 // Crisp separate ceramic plaque texture for 「阶梯教室」 & 「配电房」.
 const pc=document.createElement('canvas');pc.width=512;pc.height=192
 const px=pc.getContext('2d')
 px.fillStyle='#edeae0';px.fillRect(0,0,512,192)
 px.strokeStyle='#b4ab97';px.lineWidth=8;px.strokeRect(8,8,496,176)
 px.fillStyle='#5c2f27';px.textAlign='center';px.textBaseline='middle'
 px.font='bold 96px "Microsoft YaHei",SimSun,serif';px.fillText('阶梯教室',256,98)
 const plaqueMap=new T.CanvasTexture(pc);plaqueMap.colorSpace=T.SRGBColorSpace;plaqueMap.anisotropy=4
 const pink=0xd98c80,plaster=0xd4d7d6,parts=[],cementParts=[],pinkParts=[],apronBrickParts=[],terraceTileParts=[],white=0xf3eee2,steel=0xc1cacb,dark=0x263338,brick=0xb4685a
 const vnoise='float _h2(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);} float _vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(_h2(i),_h2(i+vec2(1.,0.)),f.x),mix(_h2(i+vec2(0.,1.)),_h2(i+vec2(1.,1.)),f.x),f.y);}'
 let _wmId=0
 function worldMat(color,roughness,metalness,glsl,{vertexColors=true,roughGlsl='',emissive=0,emissiveIntensity=0}={}){
  const m=new T.MeshStandardMaterial({color,roughness,metalness,vertexColors,emissive,emissiveIntensity})
  const _wk='hall-wm-'+(++_wmId)
  m.customProgramCacheKey=()=>_wk
  m.onBeforeCompile=sh=>{
   sh.vertexShader='varying vec3 wp;\n'+sh.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n wp=position;')
   sh.fragmentShader='varying vec3 wp;\n'+vnoise+'\n'+sh.fragmentShader.replace('#include <color_fragment>','#include <color_fragment>\n'+glsl)
   if(roughGlsl)sh.fragmentShader=sh.fragmentShader.replace('#include <roughnessmap_fragment>','#include <roughnessmap_fragment>\n'+roughGlsl)
  }
  return m
 }
 const hallCementMat=new T.MeshStandardMaterial({color:0x898684,roughness:.92,metalness:0,vertexColors:true})
 hallCementMat.customProgramCacheKey=()=>'hall-cement-unified'
 hallCementMat.onBeforeCompile=sh=>{
  sh.uniforms.roadEdges=roads.roadEdges
  sh.uniforms.roadGrain=roads.roadGrain
  sh.vertexShader='varying vec3 wp;\n'+sh.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n wp=position;')
  sh.fragmentShader='varying vec3 wp;\n'+roadNoise+'\n'+sh.fragmentShader.replace('#include <color_fragment>','#include <color_fragment>\n'+concrete+'\n totalEmissiveRadiance+=vec3(.018,.018,.018)*(1.-smoothstep(292.5,295.0,wp.z));')
 }
 const terraceTileMat=worldMat(0xb6b9b9,.64,.06,`
  vec2 tp=wp.xz/.60;vec2 tid=floor(tp);
  vec2 sm=abs(fract(tp)-.5)/max(fwidth(tp),vec2(.001));
  float jn=1.-smoothstep(.04,.74,min(sm.x,sm.y));
  vec2 ep=wp.xz/3.0;vec2 esm=abs(fract(ep)-.5)/max(fwidth(ep),vec2(.001));
  float ejn=1.-smoothstep(.04,.55,min(esm.x,esm.y));
  float fbm=_vn(wp.xz*.22)*.50+_vn(wp.xz*.62)*.32+_vn(wp.xz*1.9)*.18;
  float spk=_h2(floor(wp.xz*30.));
  diffuseColor.rgb*=mix(.92,1.08,_h2(tid))*mix(.62,1.08,smoothstep(.24,.78,fbm))*(.94+.10*spk)*(1.-.26*jn)*(1.-.24*ejn);
 `,{vertexColors:false,roughGlsl:'float _dm=smoothstep(.48,.78,_vn(wp.xz*.28)*.6+_vn(wp.xz*.85)*.4);roughnessFactor=mix(roughnessFactor,.14,_dm);'})
 const hallPinkMat=worldMat(0xc4877d,.88,0,`
  float u=wp.x+wp.z;
  float chalk=_vn(vec2(u*.65,wp.y*.90))*.55+_vn(vec2(u*2.2,wp.y*2.8))*.30+_vn(vec2(u*7.5,wp.y*7.5))*.15;
  float dn=max(.001,_vn(vec2(u*2.8,1.7))*.65+_vn(vec2(u*8.2,4.3))*.35);
  float dropLen=.08+.34*pow(dn,1.4);
  float stain=smoothstep(3.41-dropLen,3.39,wp.y)*smoothstep(2.94,3.00,wp.y);
  float dampLow=mix(.70,1.,smoothstep(.05,.82,wp.y));
  vec3 tint=mix(vec3(.80,.74,.72),vec3(1.12,1.06,1.04),smoothstep(.28,.74,chalk));
  diffuseColor.rgb*=tint*dampLow*(1.-.68*stain);
 `)
 const hallApronBrickMat=worldMat(0x8e7668,.88,0,`
  vec2 tp=wp.xz/.22;vec2 tid=floor(tp);
  vec2 sm=abs(fract(tp)-.5)/max(fwidth(tp),vec2(.001));
  float jn=1.-smoothstep(.06,.78,min(sm.x,sm.y));
  float fbm=_vn(wp.xz*.30)*.60+_vn(wp.xz*.95)*.40;
  diffuseColor.rgb*=mix(.86,1.14,_h2(tid))*mix(.78,1.10,fbm)*(1.-.28*jn);
 `)
 function pushPart(arr,g,c=0xffffff){
  const n=g.attributes.position.count,col=new T.Color(c),colors=new Float32Array(n*3)
  for(let i=0;i<n;i++)col.toArray(colors,3*i)
  g.setAttribute('color',new T.BufferAttribute(colors,3));arr.push(g);return g
 }
 function pBox(arr,x,y,z,w,h,d,c=0xffffff,angle=0){
  return pushPart(arr,new T.BoxGeometry(w,h,d).rotateY(angle).translate(x,y,z),c)
 }
 function add(g,c,uv){
  const a=g.attributes.uv,col=new T.Color(c),colors=new Float32Array(a.count*3)
  const [x,y,w,h]=uv||[2010,1100,1,1]
  for(let i=0;i<a.count;i++){
   col.toArray(colors,3*i)
   if(c===plaster){
    const y=g.attributes.position.getY(i)
    for(let k=0;k<3;k++)colors[3*i+k]*=.32+.18*y
   }
   a.setXY(i,(x+w*a.getX(i))/2048,1-(y+h*(1-a.getY(i)))/2048)
  }
  g.setAttribute('color',new T.BufferAttribute(colors,3));parts.push(g)
 }
 function box(x,y,z,w,h,d,c,uv,angle=0){
  add(new T.BoxGeometry(w,h,d).rotateY(angle).translate(x,y,z),c,uv)
 }
 function block(x,y,z,w,h,d){
  pillars.push(new T.Box3(new T.Vector3(x-w/2,y-h/2,z-d/2),new T.Vector3(x+w/2,y+h/2,z+d/2)))
 }
 function batch(range){
  const g=mergeGeometries(parts.splice(0));g.computeBoundingBox()
  const mesh=new T.Mesh(g,new T.MeshStandardMaterial({map,vertexColors:true,roughness:.88}))
  mesh.receiveShadow=true;scene.add(mesh)
  if(range)closeDetails.push({mesh,range})
  else{mesh.userData.id='U01';mesh.castShadow=true;buildings.push(mesh)}
 }
 const masonry=[1070,5,910,1008],masonryPier=[1070,5,170,480],glass=k=>[k*630+2,1312,606,696]
 const louver=[1892,1452,146,216],redBoard=[1892,1692,146,176],pillarSign=[1892,1888,146,136]
 const ductMetal=0xc5ccd0,ductSeam=0x8d959b,concDark=0x7c5548,cream=0xe9e4d6
 // Three storeys above the open bicycle level, with a seven-bay return on the terrace.
 box(211,8.25,263,21,10.6,66,brick)
 block(211,8.25,263,21,10.6,66)
 box(211,13.6,263,21.4,.19,66.4,0x51575a)
 for(const side of [-1,1]){
  const x=211+side*10.51
  for(let j=0;j<16;j++){
   const z=230+(j+.5)*66/16
   box(x,8.3,z,.04,10.5,66/16,0xffffff,masonry)
   if(side===1&&z<249)continue
   if(side===-1)continue
   for(let f=0;f<3;f++){
    box(x+side*.065,4.97+3.23*f,z,.12,2.65,3.45,0xffffff,glass((j+f)%4===1?1:0))
    if(f===2)for(let l=0;l<10;l++)box(x+side*.12,10.3+l*.27,z+1.93,.18,.245,.46,white)
   }
   if(j%5===3&&side===1){
    box(221.86,6.56,z,.54,.59,.97,white)
    for(let k=0;k<6;k++)box(222.14,6.35+.082*k,z,.03,.035,.84,0x636965)
   }
   if(j%4===1)box(x+side*.13,8.23,z-1.91,.09,10.34,.09,white)
  }
  // The two western north bays are replaced by the recessed entry and projecting wing.
  if(side===-1){
   for(let j=2;j<5;j++)for(let f=0;f<3;f++)
    box(202.6+4.2*j,5+3.23*f,229.93,3.53,2.64,.13,0xffffff,glass(f%2))
  }
 }
 // Bridge HALL (x=198.0) and U01 (x=200.5) solidly behind z=230.22 (zero soffit Z-fighting, internal garage open!).
 box(199.25,8.255,246.61,2.6,10.59,32.78,brick);block(199.25,8.255,246.61,2.6,10.59,32.78)
 box(199.25,13.62,246.65,2.75,.20,32.9,0x51575a)
 box(199.25,13.86,230.25,2.75,.32,.24,brick)
 // Area 1 (Photos 5 & 7): 7-bay tall silver-framed clear-glazed facade on U01 west wall facing terrace & open lightwell.
 box(200.46,8.3,275.5,.06,10.7,18.2,0xffffff,masonry)
 for(let j=0;j<7;j++)for(let f=0;f<3;f++){
  const z=267.4+j*2.54,y=4.85+f*3.23
  if(f===0)box(200.44,y-.1,z,.05,2.55,1.88,0xffffff,redBoard)
  box(200.34,y,z,.20,2.87,2.04,0xffffff,glass(0))
  box(200.28,y+1.47,z,.12,.14,2.14,white)
 }
 // Area 1 (Photo 6): East stair tower smooth sloped brick parapet fin + green glass curtain wall + open scooter bay.
 box(192,9.8,263,8,13.6,5,0xffffff,masonry)
 block(192,9.8,263.35,8,13.6,5.7)
 {
  const sw=new T.BoxGeometry(8.0,2.8,5.0),sp=sw.attributes.position
  for(let i=0;i<sp.count;i++)if(sp.getY(i)>0&&sp.getX(i)<0)sp.setY(i,-1.4+.32)
  sw.computeVertexNormals()
  add(sw.translate(192.0,17.9,263.0),0xffffff,masonry)
 }
 for(let i=0;i<2;i++)box(189.65+i*3.3,8.52,265.88,3.3,10.22,.78,0xffffff,glass(2))
 box(195.45,9.65,265.55,.84,12.50,.19,0xffffff,glass(2))
 box(198.25,8.25,264.5,4.5,10.6,3,0xffffff,masonry)
 block(198.25,8.25,264.5,4.5,10.6,3)
 for(let j=0;j<2;j++)for(let f=0;f<3;f++)box(197.12+j*2.22,5+f*3.23,266.04,1.8,2.87,.13,0xffffff,glass(0))
 // Area 2 (Photos 8 & 9): U01 South Facade — cantilevered 4F + concrete ribs + glass stairwell + collapsible gate + wide open parking entrance!
 box(213.5,6.8,296.02,16.0,7.0,.06,0xffffff,masonry)
 // Enclose the stair core back to the first column line. Keep the bike passage clear.
 box(203,1.5,293,5,3,6,0xada899)
 block(202.95,1.5,293.13,5.1,3,6.26)
 box(200.45,.2,293,.18,.4,6.04,0xffffff,masonryPier)
 box(201.71,.2,296.12,2.70,.4,.24,0xffffff,masonryPier)
 // Wrap four panes around each face, sampling the green gradient without its printed bars.
 const levels=[.4,1.65,2.96,4.78,6.60,8.42,10.28]
 for(let i=1;i<levels.length;i++){
  const y=levels[i-1],h=levels[i]-y
  const uv=[1275,1488+(10.28-levels[i])*34,175,h*34]
  const w=i<=2?2.55:5
  box(200.5+w/2,y+h/2,296.12,w,h,.24,0xffffff,uv)
  box(200.44,y+h/2,293.12,.16,h,6.24,0xffffff,uv)
  box(200.5+w/2,y,296.245,w,.025,.02,dark)
  box(200.355,y,293.12,.02,.025,6.24,dark)
 }
 for(let i=0;i<=4;i++){
  const y=i>2?2.96:.4
  box(200.5+i*1.25,(10.28+y)/2,296.245,.025,10.28-y,.022,dark)
  box(200.355,5.34,290+i*1.56,.022,9.88,.025,dark)
 }
 // Recessed folding gate with paired diagonal links and waist rails.
 box(204.21,1.5,296.04,2.32,2.92,.1,0x273533)
 for(const x of [203.08,205.34])box(x,1.5,296.19,.08,2.92,.12,steel)
 for(const y of [.15,1.34,1.48,2.92])box(204.21,y,296.19,2.26,.06,.08,steel)
 for(let j=0;j<=10;j++){
  const x=203.11+j*.22
  box(x,1.52,296.16,.034,2.8,.04,steel)
  if(j<10)for(const y of [.32,2.06])for(const dx of [-.11,.11])
   railBar(x+.11+dx,y,296.20,x+.11-dx,y+.54,296.20,.016)
 }
 // Ground-floor stilt opening: brick piers ONLY at x=205.8, 209.4, 221.0 (NO middle pillar in main 3-bay entrance!).
 for(const [x,w] of [[205.8,.85],[209.4,.85],[221.0,.96]]){
  box(x,1.65,295.85,w,3.3,.85,0xffffff,masonryPier);block(x,1.65,295.85,w,3.3,.85)
 }
 // Left pedestrian/bike bay spandrel sign (P 非机动车).
 box(207.6,3.55,296.12,1.18,.78,.05,0xffffff,[1891,1321,148,108])
 box(209.4,2.82,296.28,.44,.28,.04,0xffffff,pillarSign)
 // 2F & 3F windows: 2 rows × 4 bays of clear glass with subtle partial draped curtains.
 for(let f=0;f<2;f++)for(let j=0;j<4;j++){
  box(207.6+j*3.8,5.15+f*3.15,296.08,2.95,2.45,.12,0xffffff,glass((j===1||j===2||(f===0&&j===3))?1:0))
 }
 // Cantilevered 4th Floor (overhanging south to z=297.4) with 7 pale-grey concrete ribs underneath!
 box(211.0,12.15,296.40,21.2,3.75,2.05,0xffffff,masonry)
 box(211.0,14.08,296.40,21.5,.20,2.25,0x51575a)
 box(211,10.26,296.72,21.2,.09,1.42,0xc8c7c1)
 for(let i=0;i<7;i++)box(201.8+i*3.05,10.16,296.62,.36,.32,1.35,0xc8c7c1)
 // 1 narrow vertical window above stairwell + 4-bay continuous horizontal ribbon window with 3 cream-white louver dividers!
 box(203.2,12.15,297.45,1.25,1.85,.12,0xffffff,glass(0))
 for(let j=0;j<4;j++)box(207.55+j*3.85,12.05,297.45,2.95,2.05,.12,0xffffff,glass(j===1?1:0))
 for(let j=0;j<3;j++)box(209.48+j*3.85,12.05,297.44,.90,2.05,.11,0xffffff,louver)
 // 3 west-facing 4F windows on U01 south cantilevered wing (aerial Photos 5 & 6).
 for(const wz of [287.2,290.6,294.0])box(200.42,12.05,wz,.12,2.05,2.15,0xffffff,glass(0))
 // Continuous permeable grass-grid pavers + brick-jointed divider strips across the full south entrance (Photos 8 & 9).
 box(213.5,.102,297.8,16.2,.024,3.4,0xffffff,[1061,1052,880,229])
 for(const x of [205.8,209.4,215.2,221.0])pBox(apronBrickParts,x,.106,297.8,.72,.024,3.4,0xc48b7a)
 // SE corner shade trees with whitewashed trunks (Photo 9).
 for(const [tx,tz,tr,th] of [[226.8,291.5,3.2,7.4],[228.5,282.0,3.5,8.2],[226.0,271.5,3.0,7.0],[229.0,261.0,3.4,7.8],[226.5,298.8,2.7,6.4]]){
  add(new T.CylinderGeometry(.17,.23,th*.46,7).translate(tx,th*.23,tz),0x52453b)
  add(new T.CylinderGeometry(.19,.24,1.15,7).translate(tx,.575,tz),0xeceae2)
  plant(new T.SphereGeometry(tr,8,6).scale(1.05,.82,1.05).translate(tx,th*.62,tz),'香樟')
  plant(new T.SphereGeometry(tr*.72,8,6).translate(tx+tr*.32,th*.72,tz-tr*.2),'香樟')
  block(tx,1.5,tz,.5,3,.5)
 }
 // Area 3 (Photo 10): HALL North Wall (z=222.5, x=145.5..198.0) — clean brick, twin massive roofline HVAC ducts, 2 concrete exterior stairs, central parking opening, east shutter!
 box(171.75,9.55,222.42,52.6,12.3,.12,0xffffff,masonry)
 box(171.75,15.82,222.36,53.0,.52,.36,0xc9c7c0)
 box(171.75,16.12,222.32,53.2,.18,.44,0x7f8589)
 // Ground floor solid red-brick flanks + wide open central bike entrance (x=166.5..177.0) + east rolling shutter door.
 box(156.0,1.7,222.48,21.0,3.4,.32,0xffffff,masonry);block(156.0,1.7,222.48,21.0,3.4,.32)
 box(187.5,1.7,222.48,21.0,3.4,.32,0xffffff,masonry);block(187.5,1.7,222.48,21.0,3.4,.32)
 box(171.75,3.55,222.30,1.35,.85,.05,0xffffff,[1891,1321,148,108])
 // East ground rolling shutter door (x=188.6, directly beneath east 3F landing!) + small east door/window & wall AC unit.
 box(188.6,1.33,222.28,3.0,2.65,.12,0xe8eae6)
 for(let i=0;i<16;i++)box(188.6,.12+i*.162,222.20,2.92,.025,.04,0xb7beba)
 // North apron is now unified 校内铺装 (src/01_terrain_roads.py) so color, tile grid & shadows match seamlessly.
 // Twin massive galvanized silver-grey sheet-metal HVAC ducts stepping down west -> east (Photo 10).
 for(const dy of [0,1.02]){
  box(158.0,13.95+dy,221.62,22.5,.72,.82,ductMetal)
  box(183.0,12.55+dy,221.62,28.5,.72,.82,ductMetal)
  // 90-degree vertical elbow transition at x=169.0
  box(169.0,13.25+dy,221.62,.85,2.15,.82,ductMetal)
  // Flange seam ribs every ~2.0 m + steel wall brackets underneath.
  for(let x=147.5;x<=168.0;x+=2.0)box(x,13.95+dy,221.60,.07,.80,.90,ductSeam)
  for(let x=170.0;x<=196.5;x+=2.0)box(x,12.55+dy,221.60,.07,.80,.90,ductSeam)
 }
 for(let x=148.0;x<=196.0;x+=6.0){
  const by=x<169?13.56:12.16
  box(x,by,221.82,.08,.08,1.02,ductSeam)
  box(x,by-.28,222.28,.08,.56,.08,ductSeam)
 }
 // Upturned end-elbow tips at east end of twin ducts (Photo 10).
 for(const dy of [0,1.02])box(197.1,13.15+dy,221.62,.85,1.25,.82,ductMetal)
 // Symmetrical two-tier switchback concrete evacuation staircases flanking P 停车 (Photo 2).
 function railBar(ax,ay,az,bx,by,bz,r=.024){
  const a=new T.Vector3(ax,ay,az),b=new T.Vector3(bx,by,bz)
  const v=b.clone().sub(a)
  const g=new T.CylinderGeometry(r,r,v.length(),6)
  g.applyQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),v.normalize()))
  add(g.translate(...a.clone().lerp(b,.5).toArray()),steel)
 }
 function fenceRun(ax,az,bx,bz,yBase,h=1.05,step=.30){
  const len=Math.hypot(bx-ax,bz-az),n=Math.max(2,Math.round(len/step))
  for(const dy of [.16,.58,h])railBar(ax,yBase+dy,az,bx,yBase+dy,bz,.022)
  for(let i=0;i<=n;i++){
   const t=i/n
   box(ax+(bx-ax)*t,yBase+h/2,az+(bz-az)*t,.032,h,.032,steel)
  }
 }
 function extStair(xMid0,xMid1,xTop0,xTop1,dir,hasUpperWin){
  const midC=(xMid0+xMid1)/2,midW=xMid1-xMid0
  const topC=(xTop0+xTop1)/2,topW=xTop1-xTop0
  const zFront=218.50,zWall=222.34,landD=zWall-zFront,landZ=(zFront+zWall)/2
  const zUpC=219.45,zUpD=1.86,zLoC=221.40,zLoD=1.84
  // Flight start/end X: lower climbs inward toward mid-landing, upper climbs outward to 3F upper landing.
  const xFlightInner=dir<0?xMid0:xMid1
  const xFlightOuter=dir<0?xTop1:xTop0
  const span=Math.abs(xFlightInner-xFlightOuter),nSteps=15,dx=span/nSteps,dy=3.0/nSteps
  // 1) Mid-landing (y=3.0m) with chunky weathered dark terracotta-brown concrete fascia.
  box(midC,2.72,landZ,midW,.56,landD,concDark)
  // Shadowed recessed low support wall beneath mid-landing/lower flight inner side (matches Photo 2).
  box(midC,1.22,221.45,midW-.2,2.44,1.65,0x5f3c31)
  block(midC,1.22,221.45,midW-.2,2.44,1.65)
  // 2) Lower flight (tucked along north brick wall, climbs ground 0 -> mid-landing 3.0m).
  for(let s=0;s<nSteps;s++){
   const sx=xFlightOuter-dir*(s+.5)*dx,topY=(s+1)*dy
   box(sx,topY/2,zLoC,dx+.01,topY,zLoD,concDark)
  }
  block((xFlightOuter+xFlightInner)/2,1.5,zLoC,span,3.0,zLoD)
  // 3) Upper flight (front/north side, OPEN underneath! climbs mid-landing 3.0m -> 3F upper landing 6.0m).
  for(let s=0;s<nSteps;s++){
   const sx=xFlightInner+dir*(s+.5)*dx,topY=3.0+(s+1)*dy,treadH=.44
   box(sx,topY-treadH/2,zUpC,dx+.02,treadH,zUpD,concDark)
  }
  const slopeLen=Math.hypot(span,3.0),slopeAng=Math.atan2(3.0,span)*(dir<0?-1:1)
  add(new T.BoxGeometry(slopeLen,.36,zUpD-.04).rotateZ(slopeAng).translate((xFlightInner+xFlightOuter)/2,4.28,zUpC),concDark)
  // 4) 3F Upper landing (y=6.0m) with chunky weathered concrete fascia beam.
  box(topC,5.69,landZ,topW,.62,landD,concDark)
  // 5) Chunky weathered dark terracotta-brown concrete piers (concDark, NEVER white!).
  const midInnerPierX=dir<0?xMid1-.35:xMid0+.35
  box(midInnerPierX,1.50,zFront+.36,.56,3.00,.56,concDark)
  block(midInnerPierX,1.50,zFront+.36,.56,3.00,.56)
  if(dir>0){
   // East stair: pier beneath mid-landing/upper-flight corner + tall outer-east pier keeping shutter bay open!
   box(xMid1-.32,1.50,zFront+.36,.56,3.00,.56,concDark)
   block(xMid1-.32,1.50,zFront+.36,.56,3.00,.56)
   box(xTop1-.30,3.00,zFront+.36,.58,6.00,.58,concDark)
   block(xTop1-.30,3.00,zFront+.36,.58,6.00,.58)
  }else{
   // West stair: twin tall piers flanking 3F upper landing bay.
   for(const px of [xTop0+.32,xTop1-.32]){
    box(px,3.00,zFront+.36,.58,6.00,.58,concDark)
    block(px,3.00,zFront+.36,.58,6.00,.58)
   }
  }
  // 6) Dense stainless-steel pipe guardrails on BOTH flights and BOTH landings.
  const xMidEdge=dir<0?xMid1-.08:xMid0+.08
  const xTopEdge=dir<0?xTop0+.08:xTop1-.08
  // Mid-landing front & inner side rails
  fenceRun(xFlightInner,zFront+.08,xMidEdge,zFront+.08,3.0,1.06,.30)
  fenceRun(xMidEdge,zFront+.08,xMidEdge,zWall-.10,3.0,1.06,.34)
  // Upper landing front & outer side rails
  fenceRun(xFlightOuter,zFront+.08,xTopEdge,zFront+.08,6.0,1.06,.30)
  fenceRun(xTopEdge,zFront+.08,xTopEdge,zWall-.10,6.0,1.06,.34)
  // Upper flight BOTH sides sloped rails + dense vertical balusters
  for(const rz of [zUpC-zUpD/2+.08,zUpC+zUpD/2-.08]){
   for(const dyR of [.18,.62,1.06])railBar(xFlightInner,3.0+dyR,rz,xFlightOuter,6.0+dyR,rz,.022)
   for(let i=0;i<=14;i++){
    const t=i/14
    box(xFlightInner+(xFlightOuter-xFlightInner)*t,3.0+t*3.0+.53,rz,.032,1.06,.032,steel)
   }
  }
  // Lower flight front sloped rail + vertical balusters
  const lzR=zLoC-zLoD/2+.06
  for(const dyR of [.18,.60,1.04])railBar(xFlightOuter,dyR,lzR,xFlightInner,3.0+dyR,lzR,.022)
  for(let i=0;i<=12;i++){
   const t=i/12
   box(xFlightOuter+(xFlightInner-xFlightOuter)*t,t*3.0+.52,lzR,.032,1.04,.032,steel)
  }
  // 7) 3F Exit doorway + flat cantilevered concrete canopy + optional upper window above canopy.
  box(topC,7.18,222.28,1.72,2.35,.10,0x4d342d)
  box(topC,8.62,221.60,3.55,.18,1.58,0xcbc8be)
  for(const dxB of [-1.25,1.25])box(topC+dxB,8.35,222.02,.07,.38,.78,ductSeam)
  if(hasUpperWin)box(topC,10.65,222.30,2.55,1.70,.10,0xffffff,glass(0))
 }
 extStair(162.2,166.0,153.1,156.7,-1,true)
 extStair(177.5,181.3,186.8,190.4,1,false)
 // Recessed north bicycle entry between the projecting U01 bay and HALL.
 const tile=[1070,8,894,992]
 box(206.8,6.77,227.2,4.2,13.54,5.6,0xffffff,tile)
 block(206.8,6.77,227.2,4.2,13.54,5.6)
 box(206.8,13.6,227.18,4.32,.19,5.66,0x51575a)
 for(let i=0;i<3;i++)box(206.8,5+3.23*i,224.34,3.53,2.64,.14,0xffffff,glass(i%2))
 box(201.35,7.16,229.94,6.7,9.52,.28,0xffffff,masonry)
 box(201.35,12,229.95,6.7,.16,.36,0x77736c)
 box(201.35,2.65,230.21,6.7,.5,.58,0x524b47)
 block(201.35,6.8,229.94,6.7,8.8,.28)
 box(199.29,1.2,229.95,2.22,2.4,.3,brick)
 block(199.29,1.2,229.95,2.22,2.4,.3)
 box(198.21,6.48,226.1,.08,12.84,7.4,0xffffff,masonry)
 box(201.4,12.81,229.99,6.6,1.46,.08,0xffffff,[1070,4,910,154])
 add(new T.CylinderGeometry(.068,.068,11.55,12).translate(204.53,5.79,229.66),cream)
 for(let y=1;y<12;y+=2.5)box(204.53,y,229.66,.17,.05,.17,white)
 function windowBay(x,y,z,w,h,bars=false){
  box(x,y,z,w,h,.09,steel)
  box(x,y,z-.055,w-.1,h-.1,.04,0xffffff,[12,1494,180,330])
  box(x,y,z-.085,.045,h,.04,steel)
  if(bars){
   for(let i=1;i<w/.14;i++)box(x-w/2+i*.14,y,z-.12,.021,h,.025,dark)
   for(const dy of [-.4,.4])box(x,y+dy,z-.12,w,.026,.025,dark)
  }
 }
 windowBay(206.8,1.55,224.35,3.62,1.89,true)
 for(const y of [4.64,8.28])windowBay(202,y,229.75,1.73,1.52)
 windowBay(192.4,1.35,222.28,1.72,1.85,true)
 windowBay(194.52,1.45,222.28,1.6,1.48)
 box(196.52,1.07,222.25,1.13,2.14,.13,cream)
 box(196.12,1,222.15,.12,.06,.12,dark)
 box(196.4,2.6,221.74,2.4,.14,1.25,0x97938a)
 function condenser(x,y,z){
  box(x,y,z,1.05,.72,.43,cream)
  add(new T.CylinderGeometry(.29,.29,.04,24).rotateX(Math.PI/2).translate(x+.13,y,z-.23),dark)
  for(let i=-5;i<=5;i++)box(x+.13,y+i*.05,z-.26,.61,.014,.018,steel)
  for(const dx of [-.37,.37])box(x+dx,y-.39,z,.046,.06,.54,dark)
 }
 condenser(197.26,5.23,222.09)
 box(195.97,4.93,222.16,.34,.27,.22,dark)
 box(195.97,4.93,222.04,.27,.19,.03,0xffe4a3)
 for(const x of [205.48,206.69])condenser(x,3.11,224.16)
 box(199.34,5.97,229.23,2.16,.15,1.22,0x918d85)
 condenser(199.05,6.45,229.5)
 box(199.35,4.28,229.73,1.94,2.24,.13,0x392522)
 for(const s of [-1,1]){
  const x=199.35+s*.45
  box(x,4.26,229.64,.88,2.16,.08,0x713e36)
  for(const y of [3.66,4.76])box(x,y,229.58,.67,.86,.045,0x5e332e)
  box(199.35+s*.096,4.2,229.54,.044,.25,.07,0xdcb675)
 }
 const sign=document.createElement('canvas')
 sign.width=384;sign.height=224
 const ink=sign.getContext('2d')
 ink.fillStyle='#264d83';ink.fillRect(0,0,384,82)
 ink.fillStyle='#ac3927';ink.fillRect(0,82,384,142)
 ink.textAlign='center';ink.fillStyle='white';ink.font='bold 59px Microsoft YaHei';ink.fillText('P  自行车',192,62)
 ink.fillStyle='#ffdb69';ink.font='bold 73px Microsoft YaHei';ink.fillText('高中部入口',192,181)
 const tex=new T.CanvasTexture(sign);tex.colorSpace=T.SRGBColorSpace
 const panel=new T.Mesh(new T.PlaneGeometry(1.15,.67),new T.MeshStandardMaterial({map:tex}))
 panel.rotation.y=Math.PI;panel.position.set(202,2.94,229.77);scene.add(panel)
 // Two straight flights with a full landing. Keep the bike aisle clear on the east.
 const stone=0x99958e
 for(const [z,y] of [[221.5,.09],[225.5,1.62]]){
  for(let i=0;i<9;i++){
   const h=y+.17*(i+1),front=z+i*.3
   box(199.35,(h-.08)/2,front+.15,2.1,h-.08,.3,concDark)
   box(199.35,h-.08,front+.14,2.12,.16,.32,stone)
   box(199.35,h-.02,front-.023,2.12,.023,.012,cream)
  }
  box(199.35,(y+1.53)/2,z+3.35,2.1,y+1.53,1.3,concDark)
  box(199.35,y+1.49,z+3.35,2.12,.09,1.3,stone)
  for(const x of [198.36,200.34]){
   block(x,2.1,z+2,.065,4.2,4)
   for(const [a,b,h,k] of [[z,z+2.7,y,y+1.53],[z+2.7,z+4,y+1.53,y+1.53]]){
    for(const r of [.24,.91,1.06])railBar(x,h+r,a,x,k+r,b,r===1.06?.035:.018)
    const n=Math.ceil((b-a)/.15)
    for(let i=0;i<n;i++){
     const v=h+(k-h)*i/n,u=a+(b-a)*i/n
     railBar(x,v,u,x,v+1.06,u,i%6?.012:.029)
    }
   }
  }
 }
 box(199.35,3.07,229.64,2.1,.16,.3,stone)
 box(202.55,.088,226.6,4.3,.024,10.2,0x888682)
 box(206.8,.088,222.95,4.2,.024,2.9,0x888682)
 box(201.35,.088,217.5,6.7,.024,8,0x888682)
 box(206.8,.088,217.5,8,.024,4.2,0xffffff,[1061,1052,540,229],Math.PI/2)
 for(let i=0;i<18;i++)box(200.56+i*.22,.125,222.65,.22,.05,.17,i%3?0x373638:0xc59947)
 // Area 4 (Photo 11): HALL West Wall (x=145.5, z=222.5..256.0) — twin 8-bay ribbon windows, cream louver dividers, 「阶梯教室」 plaque, 2 north shutters, wide open south parking bay!
 box(145.44,9.55,239.25,.12,12.3,33.6,0xffffff,masonry)
 box(145.38,15.82,239.25,.36,.52,34.0,0xc9c7c0)
 box(145.34,16.12,239.25,.44,.18,34.2,0x7f8589)
 // Twin continuous 8-bay horizontal ribbon window bands (2F y=6.4, 3F y=11.3, z=223.8..254.6).
 for(const fy of [6.4,11.3]){
  for(let j=0;j<8;j++){
   const wz=225.7+j*3.85
   box(145.33,fy,wz,.12,3.15,2.90,0xffffff,glass(j===2||j===5?0:1))
   if(j<7)box(145.34,fy,wz+1.925,.11,3.15,.96,0xffffff,louver)
  }
  for(const z of [224.22,254.18])box(145.34,fy,z,.11,3.15,.32,cream)
  box(145.30,fy-1.64,239.25,.18,.14,30.9,0xd5d2c9)
  box(145.30,fy+1.64,239.25,.18,.14,30.9,0xd5d2c9)
 }
 // Center ceramic plaque 「阶梯教室」 between 2F and 3F ribbon windows.
 const plaqueMesh=new T.Mesh(new T.PlaneGeometry(2.85,1.02),new T.MeshStandardMaterial({map:plaqueMap,roughness:.55}))
 plaqueMesh.rotation.y=-Math.PI/2
 plaqueMesh.position.set(145.26,8.85,239.25)
 scene.add(plaqueMesh)
 // Wall-mounted AC outdoor unit + blue/yellow P 非机动车 sign on west wall.
 box(145.0,4.05,244.8,.52,.78,1.05,white)
 box(144.73,4.05,244.8,.03,.60,.60,0x4e5659)
 box(145.28,3.95,249.6,.05,.82,1.22,0xffffff,[1891,1321,148,108])
 // Ground floor solid north wall (z=222.5..236.8) with TWO white rolling shutter doors; south z=236.8..256 is wide open!
 box(145.55,1.7,229.65,.32,3.4,14.3,0xffffff,masonry);block(145.55,1.7,229.65,.32,3.4,14.3)
 for(const sz of [226.2,232.9]){
  box(145.35,1.35,sz,.12,2.7,3.1,0xe8eae6)
  for(let i=0;i<16;i++)box(145.27,.12+i*.165,sz,.04,.025,3.0,0xb7beba)
 }
 // Prominent white plastered square column inside open west parking entrance with yellow notice!
 box(145.85,1.7,245.5,.78,3.4,.78,plaster);block(145.85,1.7,245.5,.78,3.4,.78)
 box(145.45,1.85,245.5,.03,.52,.44,0xffffff,pillarSign)
 // West apron is now unified 校内铺装 (src/01_terrain_roads.py).
 box(135.25,.14,246.8,.18,.18,19.0,0xd3cfc5)
 // One shuttered shop bay and a separate noticeboard, both on the east path.
 box(218,1.5,242,7,3,24,brick);block(218,1.5,242,7,3,24)
 box(221.6,8.2,248,.14,10.15,2.1,0xffffff,glass(2))
 box(221.61,1.44,243,.21,2.88,4.15,0xb3bcb4)
 for(let i=0;i<34;i++)box(221.724,.08+i*.083,243,.018,.018,4.08,0x76817b)
 for(let z of [241.32,242.46,243.55,244.68]){
  for(let i=0;i<15;i++){
   const width=.09+Math.abs(i-5)*.063
   box(221.76,.1+i*.19,z,.09,.198,width,i===5?0x58362a:0x977451)
  }
 }
 box(221.88,4.18,243,.72,1.91,5.85,0xffffff,[5,5,1014,330])
 box(221.6,1.47,237.6,.15,2.83,5.4,0xffffff,[4,354,1016,510])
 for(let z of [233,248,252]){
  box(221.56,1.36,z,.1,1.97,3.52,0xffffff,glass(0))
  for(let j=-8;j<=8;j++)box(221.66,1.36,z+.2*j,.04,2,.033,steel)
 }
 box(224,.38,241.6,.44,.76,1.48,0xcf3437)
 for(let i=-1;i<=1;i++)box(224.23,.52,241.6+i*.45,.02,.15,.24,white)
 add(new T.CylinderGeometry(.025,.18,.71,10).translate(224,.37,240.3),dark)
 box(224.5,1.94,246,.09,3.9,.09,steel)
 add(new T.SphereGeometry(.25,10,6).translate(224.5,4,246),white)
 // Structural grid and slab soffits leaving SW pocket (x<155, z>277) lush green lawn per Photos 5 & 6.
 for(const [x,z,w,d] of [[172.0,249.0,53,56],[177.5,281.0,45,8],[210.85,263,21.7,66],[197.8,290.5,4.4,11]]){
  pBox(cementParts,x,.036,z,w,.078,d,0xf0f2f2)
 }
 // South approach and east drive meet in a quarter turn around the open bays.
 const curb=0xd3cfc5
 pBox(cementParts,183,.051,301.25,78,.08,10.5)
 pBox(cementParts,228.25,.051,262,12.5,.08,64)
 pushPart(cementParts,new T.CircleGeometry(12.5,24,-Math.PI/2,Math.PI/2).rotateX(-Math.PI/2).translate(222,.091,294))
 for(let i=0;i<20;i++){
  const t=(i+.5)*Math.PI/40
  box(222+12.5*Math.cos(t),.13,294+12.5*Math.sin(t),.18,.18,1,curb,null,-t)
 }
 box(234.5,.13,262,.16,.18,64,curb)
 pBox(cementParts,180,.052,309,72,.08,5,0xf5f5f3)
 box(180,.13,311.5,72,.18,.18,curb)
 box(180,.1,306.5,72,.012,.09,white)
 for(let i=0;i<=25;i++)box(145+i*2.8,.1,309,.09,.012,5.17,white,null,.27)
 for(const x of [161,202,216]){
  box(x,.1,301,3,.012,.13,white)
  for(const s of [-1,1])box(x-1.22,.1,301+s*.19,.82,.012,.13,white,null,-s*.5)
 }
 for(const z of [239,260,281]){
  box(230,.1,z,.13,.012,3,white)
  for(const s of [-1,1])box(230+s*.19,.1,z+1.22,.13,.012,.82,white,null,-s*.5)
 }
 const pavers=[1061,1052,880,229]
 for(const [a,b] of [[230,240],[246,254],[262,273],[273,284],[284,296]]){
  box(223.25,.08,(a+b)/2,b-a,.046,3.5,0xffffff,pavers,Math.PI/2)
  box(225,.11,(a+b)/2,.12,.12,b-a,curb)
 }
 for(let x of [203,209,215,220])box(x,.099,297,x===220?4:6,.02,2,0xffffff,pavers)
 for(const z of [239,249,265,277,290]){
  box(224.2,.11,z,1.3,.04,1.3,0x65523a)
 }
 for(let i=0;i<14;i++)box(222.35,.122,254.75+i*.5,.34,.08,.49,i%2?dark:0xffc13a)
 // A planted island separates the stairs from the two-way bicycle entrance.
 pBox(cementParts,185,.046,290.5,8,.08,11,0xe0ded8)
 for(const [x,w] of [[179.3,3.4],[192.3,6.6]]){
  plant(new T.BoxGeometry(w,.09,11).translate(x,.065,290.5),'若士楼草坪')
  pBox(apronBrickParts,x,.09,295.15,w,.09,1.7)
  box(x,.13,296,w,.17,.13,curb)
 }
 // Curb storm-drain grates along south curb, east wing grass-grid apron & planted island edge (Figs 1, 2, 3 & 11).
 for(const [dx,dz] of [[154,311.20],[178,311.20],[202,311.20],[195.8,296.05],[185.0,296.25],[211.0,299.65]]){
  box(dx,.092,dz,.80,.02,.50,0xb5b3ac)
  box(dx,.098,dz,.64,.012,.34,0x26292d)
  for(let k=-3;k<=3;k++)box(dx+k*.088,.102,dz,.032,.01,.32,0x62686e)
 }
 for(const x of [181,189])box(x,.12,290.5,.14,.16,11,curb)
 for(const [x,z,r] of [[178.6,292,1],[179.6,289,.9],[190,291,.92],[193,293,1.15]]){
  plant(new T.SphereGeometry(r,9,6).scale(1,.8,1).translate(x,.88,z),'山茶灌木')
 }
 for(const x of [180.35,189.65]){
  plant(new T.BoxGeometry(.98,.64,4.6).translate(x,.46,287.6),'若士楼红檵木')
  plant(new T.BoxGeometry(.98,.64,3.85).translate(x,.46,292.15),'若士楼冬青')
 }

 // Area 1 & Fig. 4 (Photos 5, 6, 7 & aerial Photos 5–6): 6 exact suspended slabs matching terrace_xy!
 // Leaves both the open-air parking lightwell (x=184..200.5, z=266..276.5) AND SW green lawn (x<155, z>276.95) clear!
 for(const [x,z,w,d] of [
  [171.75,239.25,52.5,33.5],
  [164.75,262.0,38.5,12.0],
  [164.0,272.475,40.0,8.95],
  [191.25,261.0,14.5,10.0],
  [166.0,280.975,22.0,8.05],
  [188.75,280.3,23.5,7.6],
 ]){
  box(x,3.18,z,w,.46,d,0xb7b4af)
  terraceTileParts.push(new T.PlaneGeometry(w,d).rotateX(-Math.PI/2).translate(x,3.414,z))
 }
 // Exposed concrete drop-off beam along north edge of east south terrace + supporting piers & hanging red parking sign (Photo 7).
 pBox(pinkParts,192.25,3.18,276.5,16.5,.48,.22)
 for(const px of [186,193,199.8])pier(px,276.6,pink)
 box(192.25,2.45,276.7,1.4,.7,.08,0xffffff,[536,935,262,190])
 // Single continuous stainless steel ball-finial guardrails: lightwell north/west + SW deck west edge (x=155).
 for(const [x,z,w,d] of [[192.18,276.58,16.35,.08],[184.0,273.08,.08,7.0],[155.0,280.88,.08,8.05]]){
  block(x,3.94,z,w,1.08,d)
  for(const y of [3.53,4.29,4.45])box(x,y,z,w,.052,d,steel)
 }
 // Collision guards matching the GLB's south terrace rail (z=283.85) & west wing south rail (z=276.85).
 block(188.88,3.94,283.85,22.95,1.08,.12)
 block(149.4,3.94,276.85,10.6,1.08,.12)
 // Landscaped low rounded shrubs in the SW lawn pocket below the west wing terrace (aerial Photos 5 & 6).
 for(const [sx,sz,sr] of [[146.5,280.0,1.05],[149.2,281.5,.9],[152.0,280.2,.85],[147.8,284.0,1.1],[151.0,286.2,.95]]){
  plant(new T.SphereGeometry(sr,8,6).scale(1.1,.72,1.1).translate(sx,.58,sz),'山茶灌木')
 }
 // Open-air parking courtyard floor under lightwell with crisp white lane lines (Photo 7).
 pBox(cementParts,192.25,.055,271.25,16.5,.06,10.5,0xe4e2dc)
 for(const [x,z,w,d] of [[186.2,271.25,.12,9.8],[194.2,271.25,.12,9.8],[190.2,266.6,8.2,.12],[190.2,275.8,8.2,.12]]){
  box(x,.092,z,w,.012,d,white)
 }
 function pier(x,z,c){
  if(c===pink)pBox(pinkParts,x,1.48,z,.64,2.96,.64)
  else box(x,1.48,z,.64,2.96,.64,c)
  block(x,1.48,z,.64,2.96,.64)
  box(x,.19,z,.66,.23,.66,0x787570)
 }
 for(let z=225;z<=265;z+=8){
  const bx=z===265?165.5:171,bw=z===265?37:48
  box(bx,2.81,z,bw,.3,.49,plaster)
  for(let x=147;x<=195;x+=8)if((z<265||x>=155)&&(z<265||x<=184))pier(x,z,plaster)
 }
 // Longitudinal under-deck plaster beams start at z=223.2 (clear of north brick facade!).
 for(let x=147;x<=195;x+=8){
  const d=x<=184?44.6:36.6,cz=x<=184?245.5:241.5
  box(x,2.82,cz,.49,.28,d,plaster)
 }
 for(let z=231;z<=290;z+=7){
  box(211,2.81,z,21,.3,.49,plaster)
  for(let x of [201,211,221])if(x!==221||z>254)pier(x,z,x===211?plaster:pink)
 }
 for(let x of [201,211,221])box(x,2.82,260.4,.5,.28,59.2,plaster)
 for(let x of [146,154,162,170,178])pier(x,276.45,plaster)
 for(let x of [156,166,181.2,188.8,195,199])pier(x,284.0,pink)
 // Generator room, U01 north wall east of the bicycle passage — internal cross-garage stays open!
 for(const [x,z,w,d,c] of [[153,229.5,15,14,brick],[187.5,223,21.0,.28],[160.4,229.5,.3,14],[153,236.5,15,.3],[213.1,230.36,16.8,.36]]){
  box(x,1.48,z,w,2.96,d,c||plaster);block(x,1.48,z,w,2.96,d)
 }
 // Use brick color without stretched mortar UV across wide faces.
 box(198.0,1.7,226.3,.36,3.4,7.6,brick);block(198.0,1.7,226.3,.36,3.4,7.6)
 box(213.1,1.7,230.14,16.8,3.4,.12,brick)
 // Readable shaded interior garage floor so open north, east & west parking bays read cleanly with depth (Figs 2 & 14).
 pBox(cementParts,172.0,.085,239.5,51.0,.02,32.5,0xa8abae)
 add(new T.CylinderGeometry(.13,.15,.86,12).translate(139,.49,254.7),0xc43e31)
 add(new T.SphereGeometry(.21,12,6).scale(1,.55,1).translate(139,.92,254.7),0xce4432)
 add(new T.CylinderGeometry(.078,.078,.49,10).rotateZ(Math.PI/2).translate(139,.69,254.7),0xb53226)
 block(139,.5,254.7,.4,1,.4)
 box(188.15,1.02,283.6,.65,1.92,.47,0xd4d3c7)
 block(188.15,1.02,283.6,.65,1.92,.47)
 // Real terrace edge fascias matching Photos 5 & 6 (west wing z=276.95, center deck west edge x=155, east deck z=284.1).
 pBox(pinkParts,149.5,3.17,276.95,11.0,.47,.10)
 pBox(pinkParts,155.0,3.17,280.975,.10,.47,8.05)
 pBox(pinkParts,188.75,3.17,284.1,23.5,.47,.10,0xf0e4e0)
 for(let x of [181.2,188.8])box(x,3.13,284.20,1.14,.69,.085,0xffffff,[3,945,504,330])
 for(let x of [155,177])for(const [z,y] of [[295,1.14],[291,2.7],[289,2.7],[285,4.4]])add(new T.SphereGeometry(.11,8,6).translate(x,y,z),steel)
 for(let i=0;i<14;i++)box(181.75+i*.5,.114,287,.49,.08,.36,i%2?dark:0xffc13a)
 for(let s of [-1,1]){
  const x=185+1.55*s
  box(x,.087,290,.14,.012,2.2,white)
  for(let a of [-1,1])box(x+a*.21,.088,290-s*.88,.115,.012,.73,white,null,a*s*.67)
 }
 // Keep stainless lightwell & SW terrace drop-off guardrails in main batch so they never pop out at 32m.
 for(let i=0;i<=82;i++){
  const x=184.0+i*.2,r=i%10?.022:.06
  box(x,3.94,276.58,r,1.08,r,steel)
  if(i%10===0)add(new T.SphereGeometry(.075,8,5).translate(x,4.52,276.58),steel)
 }
 for(let i=0;i<=35;i++){
  const z=269.6+i*.2,r=i%10?.022:.06
  box(184.0,3.94,z,r,1.08,r,steel)
  if(i%10===0)add(new T.SphereGeometry(.075,8,5).translate(184.0,4.52,z),steel)
 }
 for(let i=0;i<=40;i++){
  const z=276.85+i*.2,r=i%10?.022:.06
  box(155.0,3.94,z,r,1.08,r,steel)
  if(i%10===0)add(new T.SphereGeometry(.075,8,5).translate(155.0,4.52,z),steel)
 }
 batch()
 for(const [arr,mat,cast] of [[cementParts,hallCementMat,false],[pinkParts,hallPinkMat,true],[apronBrickParts,hallApronBrickMat,false],[terraceTileParts,terraceTileMat,false]]){
  if(!arr.length)continue
  const g=mergeGeometries(arr);g.computeBoundingBox()
  const mesh=new T.Mesh(g,mat)
  mesh.receiveShadow=true;mesh.castShadow=cast
  scene.add(mesh)
 }
 // Pale granite paving tiles rendered via terraceTileMat above; keep lighting/props below.
 for(const z of [239,249,265,277,290])add(new T.CylinderGeometry(.17,.21,1.2,8).translate(224.2,.72,z),white)
 box(224.2,1.92,294,.1,3.82,.1,white)
 box(224.2,.51,294,.16,1,.16,0x387ca6)
 add(new T.SphereGeometry(.24,10,6).translate(224.2,4,294),white)
 box(224.2,.62,295,.57,1.03,.86,steel)
 box(224.2,1.18,295,.66,.13,.98,dark)
 for(const x of [180.35,189.65])for(let i=0;i<18;i++){
  const z=285.6+i*.48
  plant(new T.SphereGeometry(.55,7,5).scale(1.07,.67,1).translate(x,.77+.045*Math.sin(i*4),z),z<290?'若士楼红檵木':'若士楼冬青')
 }
 box(188.15,1.02,283.85,.62,1.86,.03,0xffffff,[820,942,176,336])
 for(const [x,z,w,d] of [[173,245,54,46],[210.75,263,21.5,66],[178.5,276.5,43,17]]){
  const g=new T.PlaneGeometry(w,d,Math.ceil(w),Math.ceil(d)).rotateX(-Math.PI/2).translate(x,.08,z)
  const aoParts=[]
  pushPart(aoParts,g,0xd6d8da)
  const {position,color}=g.attributes
  for(let i=0;i<position.count;i++){
   const u=position.getX(i),v=position.getZ(i)
   const edge=Math.min(Math.abs(u-221),Math.abs(u-146),Math.abs(v-285),Math.hypot(Math.max(178-u,u-196,0),v-279))
   const light=.68+.42*Math.max(0,1-edge/6)+.10*(1+Math.cos((u-151)*Math.PI/4)*Math.cos((v-229)*Math.PI/4))
   color.setXYZ(i,color.getX(i)*light,color.getY(i)*light,color.getZ(i)*light)
  }
  const aoMesh=new T.Mesh(aoParts[0],hallCementMat)
  aoMesh.receiveShadow=true;aoMesh.castShadow=false;scene.add(aoMesh)
 }
 for(const [x,z0,z1] of [[151,237,270],[159,237,270],[167,225,270],[175,225,270],[183,225,270],[191,225,270],[206,234,295],[216,255,295]]){
  box(x,2.58,(z0+z1)/2,.12,.07,z1-z0,0x625e56)
  for(let z=z0+1;z<z1;z+=8){
   box(x,2.76,z,.025,.38,.025,dark)
   box(x,2.51,z,1.65,.08,.23,steel)
   box(x,2.46,z,1.56,.04,.16,new T.Color(4,4.2,4.5))
  }
 }
 for(const [x,z,k] of [[155,241,0],[163,241,0],[163,257,0],[179,241,1],[187,257,1],[211,259,2],[211,280,2],[211,294,2]]){
  for(const s of [-1,1])box(x,1.94,z+s*.34,.63,k?.28:.59,.05,0xffffff,[541,941+k*83,251,79])
 }
 for(const [x,z,w,d] of [[182.2,282,.1,6],[187.65,281.75,.1,6.5],[186.35,275,14.7,.1],[190.7,278.5,12.6,.1],[193.7,271,.1,8],[197,273,.1,11]]){
  box(x,.092,z,w,.012,d,white)
 }
 // Parked bicycles and step-through e-bikes. Use low-sided tubes for the frames.
 const V=T.Vector3
 function tube(a,b,r,c){
  const dir=b.clone().sub(a)
  const g=new T.CylinderGeometry(r,r,dir.length(),5)
  g.applyQuaternion(new T.Quaternion().setFromUnitVectors(new V(0,1,0),dir.normalize()))
  add(g.translate(...a.clone().lerp(b,.5).toArray()),c)
 }
 for(const [start,z,n,motor] of [[148,238,12,0],[149,255,12,0],[149,261,17,0],[163,231,7,0],[163,243,7,0],[163,251,7,0],[173,227,22,1],[173,239,14,1],[173,251,18,1],[184,259,12,1],[154,271,15,0],[202,257,8,1],[212,273,8,1],[202,287,8,1]]){
  const paint=motor?0xf63d31:white
  for(const s of [-1,1]){
   box(start+(n-1)*.44,.093,z+s*1.1,n*.88,.012,.08,paint)
   box(start+(n-1)*.44+s*n*.44,.093,z,.08,.012,2.26,paint)
  }
  for(let i=0;i<n;i++){
   const x=start+i*.88
   if((i*3+z)%8<3||pillars.some(b=>b.min.x<x+.33&&b.max.x>x-.33&&b.min.z<z+.95&&b.max.z>z-.95&&b.min.y<1.3))continue
   block(x,.65,z,.62,1.3,1.85)
   add(new T.CircleGeometry(.5,10).rotateX(-Math.PI/2).scale(.62,1,1.87).translate(x,.086,z),0x373737)
   const r=motor?.215:.32,c=(motor?[0x96afa4,0xeae3d5,0x303436,0xf2eee6,0x756861]:[0x47535c,0x852d32,0x22292e,0xe7e6d6,0x347993])[i%5]
   const p=(h,d)=>new V(x,h,z+d)
   for(const d of [-.57,.57]){
    add(new T.TorusGeometry(r,motor?.067:.032,4,12).rotateY(Math.PI/2).translate(x,r+.11,z+d),0x181e23)
    tube(p(.11,d),p(2*r+.11,d),.012,steel)
    tube(p(r+.11,d-r),p(r+.11,d+r),.012,steel)
   }
   tube(p(r+.11,.57),p(1.09,.36),.037,c)
   tube(p(.36,0),p(r+.11,-.57),.036,c)
   if(!motor)tube(p(.81,-.18),p(.79,.45),.025,c)
   tube(p(.36,0),p(.91,-.21),.034,steel)
   tube(p(.36,0),p(motor?.36:.79,.45),.038,c)
   tube(p(r+.11,-.57),p(.81,-.18),.027,c)
   box(x,1.09,z+.36,.57,.052,.055,dark)
   add(new T.SphereGeometry(1,8,4).scale(motor?.24:.12,.075,motor?.39:.16).translate(x,.92,z-.24),dark)
   if(motor){
    box(x,.34,z,.4,.08,.7,dark)
    for(const s of [-1,1]){
     tube(new V(x+s*.18,1.08,z+.36),new V(x+s*.29,1.31,z+.4),.014,dark)
     box(x+s*.29,1.31,z+.4,.14,.09,.045,dark)
    }
    box(x,.61,z-.27,.41,.49,.67,c)
    add(new T.SphereGeometry(1,8,5).scale(.24,.38,.15).translate(x,.72,z+.46),c)
    box(x,.93,z+.59,.25,.12,.07,white)
   }
  }
 }
 batch(32)
}
