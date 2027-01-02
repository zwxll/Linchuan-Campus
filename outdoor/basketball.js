import * as T from 'three'
import {castActorShadow} from './actor-shadows.js'

// Match the south-facing end of the easternmost court in each group.
export const hoops=[
 {id:'B_N',name:'北篮球场',x:-158.3125,z:-29.955,y:3.05,board:-29.575,rim:.235,floor:.06},
 {id:'B_S',name:'南篮球场',x:-59.75,z:254.675,y:3.12,board:255.05,rim:.23,floor:.091},
]
// The painted arc joins the straight corner lines 6.6 m from the centre.
function shotValue(hoop,pos,scale){
 const dx=Math.abs(pos.x-hoop.x),dz=hoop.z-pos.z,d=Math.hypot(dx,dz)
 const paint=hoop.id==='B_N'?.03:.0375
 // Approximate the front and inner edges of the planted shoes.
 const toe=.19*scale,inside=(dx*(d-toe)-.16*scale*dz)/d
 const corner=dz<Math.sqrt(6.75**2-6.6**2)
 return (corner?inside>6.6+paint:d-toe>6.75+paint)?3:2
}
const radius=.12
export function basketball(scene,camera,player,focus,move,resetInput){
 const ui=document.getElementById('basketball')
 const shoot=ui.querySelector('#shoot')
 const power=ui.querySelector('progress'), status=ui.querySelector('output')
 const c=document.createElement('canvas');c.width=512;c.height=256
 const ink=c.getContext('2d')
 ink.fillStyle='#d7742a';ink.fillRect(0,0,512,256)
 for(let j=0;j<80;j++)for(let i=0;i<128;i++){
  ink.fillStyle=(i*31+j*41)%7<3?'#a84d20':'#e38c43'
  ink.fillRect(i*4+j%2*2,j*3.2,1.7,1.4)
 }
 ink.strokeStyle='#382619';ink.lineWidth=5
 for(const x of [0,128,256,384,512]){
  ink.beginPath();ink.moveTo(x,0);ink.bezierCurveTo(x+65,84,x-65,172,x,256);ink.stroke()
 }
 ink.fillStyle='#382619';ink.fillRect(0,126,512,4)
 const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace
 const ball=new T.Mesh(new T.SphereGeometry(radius,32,20),new T.MeshStandardMaterial({map,roughness:.8}))
 castActorShadow(ball);ball.visible=false;scene.add(ball)
 // One pickup per court. Keep the same mesh and material for the held ball.
 const pickups=hoops.map(h=>{
  const mesh=ball.clone()
  mesh.visible=true;mesh.position.set(h.x-.48,h.floor+radius,h.z-1.55)
  const ring=new T.Mesh(new T.RingGeometry(.31,.34,48),new T.MeshBasicMaterial({color:0xffce67}))
  ring.rotation.x=-Math.PI/2;ring.position.y=.012-radius;mesh.add(ring)
  scene.add(mesh)
  return mesh
 })
 function near(pos){
  return hoops.find((h,i)=>pos.distanceTo(pickups[i].position)<2.3)
 }
 const dots=new T.InstancedMesh(new T.SphereGeometry(.032,8,6),new T.MeshBasicMaterial({color:0xffe394}),48)
 dots.visible=false;dots.frustumCulled=false;scene.add(dots)
 const transform=new T.Matrix4(),hand=new T.Vector3(),origin=new T.Vector3()
 let role,scale,windup=0,lift=0
 const velocity=new T.Vector3(), prev=new T.Vector3(), normal=new T.Vector3()
 let hoop,charging=false,flight=false,elapsed=0,attempts=0,made=0,points=0,value=0,entered=false,scored=false
 const badge=ui.querySelector('#rimScore'),rimScreen=new T.Vector3()
 badge.onanimationend=()=>{badge.hidden=true}
 function showScore(){
  made++;points+=value
  status.value='+'+value+' 分 · '+summary()
  badge.textContent='+'+value
  badge.classList.toggle('three',value===3)
  badge.hidden=false
 }
 function summary(){return '累计 '+points+' 分 · 命中 '+made+' / '+attempts}
 function positionScore(){
  camera.updateMatrixWorld()
  const w=ui.clientWidth,h=ui.clientHeight
  const y=(1-rimScreen.set(hoop.x,hoop.y,hoop.z).project(camera).y)*h/2
  const edge=dx=>(1+rimScreen.set(hoop.x+dx,hoop.y,hoop.board).project(camera).x)*w/2
  const right=edge(-.9),left=edge(.9),gap=badge.offsetWidth/2+12
  badge.style.left=(right+2*gap<w?right+gap:left-gap)+'px'
  badge.style.top=Math.max(58,y)+'px'
 }
 function ready(){
  flight=charging=false;power.value=0;shoot.disabled=false
  windup=lift=0;bounce=.5;dots.visible=true;run.set(0,0)
  ball.rotation.set(0,0,0)
 }
 function start(target,id){
  role=id;scale=player.scale(id)
  pickups[hoops.indexOf(target)].visible=false
  player.root.visible=true;player.root.rotation.y=Math.PI
  shadow.visible=true
  hoop=target;attempts=made=points=0
  ui.querySelector('h2').textContent=target.name+' · 运球投篮'
  status.value='按住空格或投篮键蓄力，松手出球'
  ui.hidden=false;ball.visible=true;ready();frame(0,{},[0,0]);shoot.focus()
 }
 function close(){
  pickups[hoops.indexOf(hoop)].visible=true;dots.visible=false
  badge.hidden=true;resetInput();shadow.visible=false;ui.hidden=true;ball.visible=false;charging=flight=false;hoop=null
 }
 ui.querySelector('#leaveHoop').onclick=close
 function hold(){
  if(!hoop||flight||charging||windup)return false
  gathered.copy(hand);gather=0;run.set(0,0);charging=true;power.value=0;return true
 }
 function release(){
  if(!hoop||!charging)return
  value=shotValue(hoop,focus,scale)
  charging=false;windup=.212;shoot.disabled=true
  preview(power.value)
 }
 function socket(u){
  if(role===2)hand.set(-.12+.1*u,.88+.5*u,-.51+.12*u)
  else hand.set(-.18+.12*u,1.34+.49*u,-.46+.155*u)
 }
 const run=new T.Vector2(),input=new T.Vector2(),shot={ball:hand,dribble:true,side:0,forward:1}
 const meter=power.parentElement
 const clamp=T.MathUtils.clamp,jumpHeight=.22
 const shadow=new T.Mesh(new T.CircleGeometry(.13,20),new T.MeshBasicMaterial({color:0x241608,transparent:true,depthWrite:false}))
 shadow.rotation.x=-Math.PI/2;shadow.visible=false;scene.add(shadow)
 const gathered=new T.Vector3()
 let gather=0,bounce=0,ideal=0,range=0,angle=0
 function travel(dt,keys,joy){
  const x=focus.x,z=focus.z
  const r=+!!keys.KeyD-(+!!keys.KeyA)+joy[0],f=+!!keys.KeyW-(+!!keys.KeyS)-joy[1]
  const speed=keys.ShiftLeft||keys.ShiftRight?5.3:3.05
  input.set(-r,f).clampLength(0,1).multiplyScalar(speed)
  run.lerp(input,1-Math.exp(-12*dt))
  // Stay inside this court and away from both basket supports.
  let dx=clamp(x+run.x*dt-hoop.x,-7.25,7.25),dz=clamp(z+run.y*dt-hoop.z,-24,-.45)
  const d=Math.hypot(dx,dz)
  if(d<1.65){dx*=1.65/d;dz*=1.65/d}
  move(hoop.x+dx-x,hoop.z+dz-z)
  const mx=focus.x-x,mz=focus.z-z,distance=Math.hypot(mx,mz)
  if(distance>.001){
   const a=player.root.rotation.y
   shot.side=(mx*Math.cos(a)-mz*Math.sin(a))/distance
   shot.forward=-(mx*Math.sin(a)+mz*Math.cos(a))/distance
  }
  return distance
 }
 function setupShot(){
  const root=player.root.position
  range=Math.hypot(hoop.x-root.x,hoop.z-root.z)
  const yaw=Math.atan2(hoop.x-root.x,hoop.z-root.z)
  player.root.rotation.y=Math.PI+yaw
  socket(1)
  origin.copy(hand).multiplyScalar(scale).applyQuaternion(player.root.quaternion).add(root)
  origin.y+=jumpHeight
  const d=Math.hypot(hoop.x-origin.x,hoop.z-origin.z),rise=hoop.y-origin.y
  // Steepen close floaters and flatten long shots.
  const base=clamp(62-(d-4.8)*1.55,46,68)
  angle=Math.max(T.MathUtils.degToRad(base),Math.atan2(2*rise,d)+.12)
  const v=d/Math.cos(angle)*Math.sqrt(9.81/(2*(d*Math.tan(angle)-rise)))
  ideal=clamp((Math.sqrt(16+48*(v-4))-4)/24,0,1)
  meter.style.setProperty('--target',ideal*100+'%')
  const view=yaw*.76,side=Math.min(2.55,camera.aspect*2),back=3.8+Math.min(range*.12,2.4)
  camera.position.set(root.x-side*Math.cos(view)-back*Math.sin(view),root.y+2.1,root.z+side*Math.sin(view)-back*Math.cos(view))
  camera.lookAt(root.x+Math.sin(yaw)*range*.36,root.y+2.05+Math.max(0,range-6)*.09,root.z+Math.cos(yaw)*range*.36)
 }
 function launch(strength){
  const yaw=Math.atan2(hoop.x-origin.x,hoop.z-origin.z)
  const speed=4+4*strength+12*strength*strength
  velocity.set(Math.sin(yaw)*Math.cos(angle),Math.sin(angle),Math.cos(yaw)*Math.cos(angle)).multiplyScalar(speed)
 }
 function preview(strength){
  launch(strength)
  dots.count=0
  for(let i=1;i<=48;i++){
   const t=i*Math.max(.032,velocity.y/210),x=origin.x+velocity.x*t,y=origin.y+velocity.y*t-4.905*t*t,z=origin.z+velocity.z*t
   if(y<hoop.floor+radius||(z>hoop.board-radius&&Math.abs(x-hoop.x)<1.02&&y<hoop.y+1.02))break
   dots.setMatrixAt(dots.count++,transform.makeTranslation(x,y,z))
  }
  dots.instanceMatrix.needsUpdate=true
 }
 shoot.onpointerdown=e=>{
  if(e.button===0&&hold()){e.preventDefault();shoot.setPointerCapture(e.pointerId)}
 }
 shoot.onpointerup=release
 shoot.onpointercancel=()=>{charging=false;power.value=0}
 function key(e,down){
  if(e.code==='Escape'&&down){e.preventDefault();close()}
  if(e.code==='Space'){
   e.preventDefault()
   if(down){if(!e.repeat)hold()}else release()
  }
 }
 function frame(dt,keys,joy){
  if(!hoop)return
  const root=player.root.position,releasing=windup>0
  shot.dribble=!charging&&!releasing&&!flight
  const distance=shot.dribble?travel(dt,keys,joy):0
  root.set(focus.x,hoop.floor+.008,focus.z)
  if(camera.fov!==56){camera.fov=56;camera.updateProjectionMatrix()}
  if(shot.dribble)setupShot()
  if(charging){
   // Slow the meter close to the release mark, especially on long shots.
   const pace= Math.abs(power.value-ideal)<.055 ? .14/(1+range*.1) : .74
   power.value=Math.min(1,power.value+dt*pace)
  }
  if(releasing){
   windup=Math.max(0,windup-dt)
   lift=windup?T.MathUtils.lerp(lift,1,dt/(windup+dt)):1
  }else lift=T.MathUtils.damp(lift,flight?1-T.MathUtils.smoothstep(elapsed,.25,.85):charging?.76:0,9,dt)
  const time=flight?elapsed:windup
  const jump=releasing||flight?Math.max(0,jumpHeight-4.905*time*time):0
  root.y+=jump
  if(shot.dribble){
   bounce=(bounce+dt*1.36+distance*.15)%1
   const floor=(radius-.008)/scale,high=role===2?.78:1.03
   hand.set(.41,floor+(high-floor)*4*bounce*(1-bounce),role===2?-.31:-.26)
   ball.rotateX(dt*4)
  }else{
   socket(lift)
   if(!flight){
    gather=Math.min(1,gather+dt/.21)
    hand.lerp(gathered,1-T.MathUtils.smoothstep(gather,0,1))
    if(gather<.44)shot.dribble=true
   }
  }
  player.shootPose(dt,role,shot,distance,jump?{y:jump,vy:(flight?-1:1)*9.81*time}:null)
  if(!flight)ball.position.copy(hand).multiplyScalar(scale).applyQuaternion(player.root.quaternion).add(root)
  shadow.position.set(ball.position.x,hoop.floor+.009,ball.position.z)
  shadow.material.opacity=.42/(1+ball.position.y-hoop.floor)
  if(!flight){
   if(windup)return
   if(!releasing){
    preview(charging?power.value:ideal)
    const guide=charging?'对准绿线松手':attempts?summary():matchMedia('(pointer:coarse)').matches?'摇杆运球 · 按住投篮':'WASD 运球 · 空格蓄力'
    status.value=range.toFixed(1)+' m · '+guide
    return
   }
   flight=true;elapsed=0;entered=scored=false;attempts++
   status.value='第 '+attempts+' 球'
   return
  }
  elapsed+=dt
  const p=ball.position,steps=Math.max(1,Math.ceil(dt*240)),h=dt/steps
  for(let i=0;i<steps;i++){
   prev.copy(p);p.addScaledVector(velocity,h);p.y-=4.905*h*h;velocity.y-=9.81*h
   ball.rotateX(-h*5);ball.rotateZ(h*1.3)
   if(prev.z+radius<=hoop.board&&p.z+radius>hoop.board&&Math.abs(p.x-hoop.x)<.9+radius&&p.y>hoop.y-.15-radius&&p.y<hoop.y+.9+radius){
    dots.visible=false; p.z=hoop.board-radius;velocity.z*=-.76
   }
   const dx=p.x-hoop.x,dz=p.z-hoop.z,dist=Math.hypot(dx,dz)
   if(!scored&&dist>.001){
    normal.set(dx*(1-hoop.rim/dist),p.y-hoop.y,dz*(1-hoop.rim/dist))
    const gap=normal.length(),contact=radius+.016
    if(gap>.0001&&gap<contact){
     dots.visible=false;normal.multiplyScalar(1/gap);p.addScaledVector(normal,contact-gap)
     const speed=velocity.dot(normal)
     if(speed<0)velocity.addScaledVector(normal,-1.68*speed)
    }
   }
   if(!scored&&prev.y>hoop.y&&p.y<=hoop.y){
    const cross=(prev.y-hoop.y)/(prev.y-p.y)
    entered=Math.hypot(T.MathUtils.lerp(prev.x,p.x,cross)-hoop.x,T.MathUtils.lerp(prev.z,p.z,cross)-hoop.z)<hoop.rim-radius-.01
   }
   if(entered&&!scored&&p.y<hoop.y-.19){
    if(Math.hypot(p.x-hoop.x,p.z-hoop.z)<hoop.rim){
     dots.visible=false;scored=true;showScore()
     velocity.x*=.50;velocity.z*=.50;velocity.y*=.80
    }else entered=false
   }
   if(p.y<hoop.floor+radius){
    dots.visible=false;p.y=hoop.floor+radius;velocity.y=Math.abs(velocity.y)*.66
    velocity.x*=.78;velocity.z*=.78
   }
  }
  if(!badge.hidden)positionScore()
  if(elapsed>Math.max(3.6,range*.12+1.6)||p.distanceTo(camera.position)>40){
   if(!scored)status.value='未进球 · '+summary()
   ready()
  }
 }
 return {near,start,frame,key,cancelCharge(){charging=false;power.value=0},get active(){return !!hoop}}
}
