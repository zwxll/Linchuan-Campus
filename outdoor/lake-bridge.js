import * as T from 'three'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
import {bridgeAngle,lakeShift} from './floors.mjs'

export function lakeBridge(scene,pillars){
 const bridge=new T.Group(),parts=[]
 bridge.position.set(-65,0,-41.5-lakeShift)
 bridge.rotation.y=bridgeAngle
 scene.add(bridge)
 bridge.updateMatrixWorld()
 function add(g,color){
  const c=new T.Color(color),rgb=new Float32Array(g.attributes.position.count*3)
  for(let i=0;i<rgb.length;i+=3)c.toArray(rgb,i)
  g.setAttribute('color',new T.BufferAttribute(rgb,3))
  parts.push(g.index?g.toNonIndexed():g)
 }
 const stone=0xb9b6a9,light=0xd3d0c2,shadow=0x96948a,base=0x64615c
 function box(x,y,z,w,h,d,c,a=0){
  add(new T.BoxGeometry(w,h,d).rotateY(a).translate(x,y,z),c)
 }
 // Cut corners leave room on both sides for outward-facing stone backrests.
 const outline=[[-1.34,-2.6],[1.34,-2.6],[2.96,-1.52],[2.96,1.52],[1.34,2.6],[-1.34,2.6],[-2.96,1.52],[-2.96,-1.52]]
 const shape=new T.Shape(outline.map(([x,z])=>new T.Vector2(x,-z)))
 for(const [y,h,c] of [[.48,.27,base],[.75,.13,stone]]){
  add(new T.ExtrudeGeometry(shape,{depth:h,bevelEnabled:false}).rotateX(-Math.PI/2).translate(0,y,0),c)
 }
 function post(x,z,h){
  box(x,h+.49,z,.19,.98,.19,stone)
  box(x,h+.09,z,.235,.18,.235,shadow)
  box(x,h+.97,z,.245,.07,.245,light)
  for(const [y,r,c] of [[1.03,.115,shadow],[1.15,.135,stone],[1.275,.15,light]]){
   add(new T.CylinderGeometry(r,r,y===1.15?.21:.045,12).translate(x,h+y,z),c)
  }
  for(let j=0;j<8;j++){
   const a=j*Math.PI/4
   add(new T.TorusGeometry(.047,.009,5,10).scale(1,1.48,1).translate(0,0,.133).rotateY(a).translate(x,h+1.15,z),shadow)
  }
 }
 function panel(x,z,u,v,h){
  const a=Math.atan2(u-x,v-z),l=Math.hypot(u-x,v-z),cx=(x+u)/2,cz=(z+v)/2
  function bar(y,w,t,d,c,offset=0){
   box(cx+Math.cos(a)*offset,h+y,cz-Math.sin(a)*offset,w,t,d,c,a)
  }
  bar(.365,.102,.48,l-.15,stone)
  bar(.135,.13,.065,l-.16,shadow)
  bar(.612,.14,.055,l-.16,light)
  bar(.868,.185,.115,l,light)
  for(const s of [-1,1]){
   bar(.37,.012,.38,l-.3,0xa5a296,s*.053)
   bar(.37,.012,.335,l-.345,stone,s*.061)
   box(cx+s*(u-x)*.29,h+.725,cz+s*(v-z)*.29,.11,.18,.105,stone,a)
  }
 }
 for(const s of [-1,1]){
  const end=s<0?9.66:9.86,len=end-3.02,mid=s*(end+3.02)/2
  box(0,.35,mid,2.69,.22,len,base)
  box(0,.51,mid,2.7,.1,len,stone)
  box(0,.48,s*2.81,2.7,.48,.42,stone)
  box(0,.38,s*2.25,2.7,.27,.36,base)
  for(const x of [-1.22,1.22]){
   for(let i=0;i<=5;i++){
    const z=s*(3.02+i*len/5)
    post(x,z,.56)
    if(i<5)panel(x,z,x,z+s*len/5,.56)
    if(i%2===0||i===5)add(new T.CylinderGeometry(.19,.21,.42,12).translate(x*.83,.08,z),base)
   }
   add(new T.BoxGeometry(.17,.12,.54).rotateX(s*.65).translate(x,1.59,s*2.81),light)
  }
  const path=[[1.22,-2.6],[2.82,-1.45],[2.82,0],[2.82,1.45],[1.22,2.6]]
  for(let i=0;i<path.length;i++){
   const [x,z]=path[i]
   post(s*x,z,.88)
   if(i)panel(s*path[i-1][0],path[i-1][1],s*x,z,.88)
  }
  for(const z of [-1.22,1.22]){
   box(s*2.35,.2,z,.54,.64,.54,base)
   box(s*2.35,1.08,z*.75,.44,.4,.17,shadow)
  }
  box(s*2.33,1.32,0,.55,.115,2.48,light)
  add(new T.BoxGeometry(.105,.5,2.48).rotateZ(-s*.24).translate(s*2.57,1.62,0),stone)
  const bounds=new T.Box3().setFromCenterAndSize(new T.Vector3(2.43*s,1.39,0),new T.Vector3(.74,1.02,2.48))
  pillars.push(bounds.applyMatrix4(bridge.matrixWorld))
 }
 // Continue the southern stairs across the new lawn to the gym apron.
 box(0,.035,12.44,2.65,.064,2.65,stone)
 const material=new T.MeshStandardMaterial({vertexColors:true,roughness:.93})
 material.onBeforeCompile=shader=>{
  shader.vertexShader='varying vec3 stonePos;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nstonePos=position;')
  shader.fragmentShader='varying vec3 stonePos;\n'+shader.fragmentShader.replace('#include <map_fragment>',`
   float grain=fract(sin(dot(floor(stonePos*180.),vec3(14.1,27.7,81.2)))*41237.);
   vec2 p=stonePos.xz;
   float streak=sin(37.*p.x+44.*p.y)+.65*sin(78.*p.x-63.*p.y+stonePos.y*5.);
   float stain=smoothstep(.38,1.55,streak+.28*grain);
   float edge=1.-smoothstep(.0,.16,abs(stonePos.y-(abs(p.y)>2.6?1.38:1.7)));
   diffuseColor.rgb*=(.91+.18*grain)*(1.-.09*stain);
   diffuseColor.rgb*=mix(vec3(1.),vec3(.57,.62,.44),stain*edge*.54);
   diffuseColor.rgb*=.68+.32*smoothstep(.1,.6,stonePos.y);
   if(abs(normalize(cross(dFdx(stonePos),dFdy(stonePos))).y)>.98 && stonePos.y<.89){
    vec2 q=stonePos.xz/vec2(.66,.45);
    vec2 grout=smoothstep(vec2(0.),fwidth(q)+.005,abs(fract(q+.5)-.5));
    diffuseColor.rgb*=.78+.22*min(grout.x,grout.y);
   }
  `)
 }
 const mesh=new T.Mesh(mergeGeometries(parts),material)
 mesh.castShadow=mesh.receiveShadow=true
 bridge.add(mesh)
 const canvas=document.createElement('canvas'),ctx=canvas.getContext('2d')
 canvas.width=384;canvas.height=288
 ctx.fillStyle='#13689d';ctx.fillRect(0,0,384,288)
 ctx.strokeStyle=ctx.fillStyle='white';ctx.lineWidth=6;ctx.strokeRect(9,9,366,270)
 ctx.textAlign='center'
 for(const [i,line] of ['温 馨 提 示','禁止下水','当心溺水'].entries()){
  ctx.font='bold '+(i?64:42)+'px sans-serif'
  ctx.fillText(line,192,69+86*i)
 }
 const map=new T.CanvasTexture(canvas)
 map.colorSpace=T.SRGBColorSpace
 const sign=new T.Mesh(new T.PlaneGeometry(.8,.6),new T.MeshBasicMaterial({map}))
 sign.rotation.y=Math.PI/2
 sign.position.set(1.332,1.02,5.21)
 bridge.add(sign)
}
