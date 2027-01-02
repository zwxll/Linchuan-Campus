import * as T from 'three'
import {castActorShadow} from './actor-shadows.js'
import {goalkeeper,defender} from './avatar.js'

// Local coordinates run from the spot at z=0 to the goal line at z=-11.
export const goals=[{x:-99.75,z:98.5,yaw:0},{x:-99.75,z:176.5,yaw:Math.PI}]
const radius=.11,clamp=T.MathUtils.clamp
function matchBall(){
 const geo=new T.IcosahedronGeometry(radius,24),pos=geo.attributes.position
 const vertices=new T.IcosahedronGeometry(1).attributes.position
 const v=new T.Vector3(),n=new T.Vector3(),colors=[]
 for(let i=0;i<pos.count;i++){
  v.fromBufferAttribute(pos,i).normalize()
  let dot=0
  for(let j=0;j<vertices.count;j++)dot=Math.max(dot,v.dot(n.fromBufferAttribute(vertices,j)))
  const shade=dot>.945?.014:.97
  colors.push(shade,shade,shade)
 }
 geo.setAttribute('color',new T.Float32BufferAttribute(colors,3))
 return new T.Mesh(geo,new T.MeshStandardMaterial({vertexColors:true}))
}

export function football(scene,camera,player,resetInput){
 const ui=document.getElementById('football'),kick=ui.querySelector('#kick')
 const meter=ui.querySelector('progress'),message=ui.querySelector('output'),score=ui.querySelector('#kickScore')
 const ball=matchBall(),pitch=new T.Group(),keeper=goalkeeper(pitch)
 castActorShadow(ball)
 scene.add(pitch);pitch.add(ball);pitch.visible=false
 const pickups=goals.map(g=>{
  const marker=new T.Group(),b=ball.clone()
  marker.position.set(g.x,.084,g.z);b.position.y=radius
  const ring=new T.Mesh(new T.RingGeometry(.35,.39,48),new T.MeshBasicMaterial({color:0xffce67}))
  ring.rotation.x=-Math.PI/2;marker.add(b,ring);scene.add(marker)
  return marker
 })
 const target=new T.Mesh(new T.RingGeometry(.17,.22,40),new T.MeshBasicMaterial({color:0xffdf62,depthTest:false,transparent:true}))
 target.renderOrder=10;pitch.add(target)
 const shade=new T.Mesh(new T.CircleGeometry(.115,24),new T.MeshBasicMaterial({color:0x09190c,transparent:true}))
 shade.rotation.x=-Math.PI/2;pitch.add(shade)
 const p=ball.position,v=new T.Vector3(),body=new T.Vector3(),hit=new T.Vector3()
 let goal,role,aim,turn=0,charging=false,phase,time,side,dive,shots,goalsMade,result
 const change=ui.querySelector('#changePlay'),backs=[],spot=new T.Vector3()
 let openPlay=false,live=false,travel=0
 function tally(){score.textContent=goalsMade+' 球 / '+shots+(openPlay?' 次进攻':' 脚')}
 function ready(){
  phase='aim';time=aim=turn=dive=side=0;result='';charging=false
  live=false;travel=0
  p.set(0,radius,openPlay?6:0);spot.copy(p)
  backs.forEach(({root,track},i)=>{
   root.visible=openPlay
   root.position.set(i?2.6:-1.8,0,i?-5:-1)
   track(p,0)
  })
  change.disabled=false
  v.set(0,0,0);meter.value=0
  kick.disabled=false;target.visible=true;keeper.pose(0,0)
  message.value='第 '+(shots+1)+' / 5 球 · '+(matchMedia('(pointer:coarse)').matches?'左右瞄准':'A/D 瞄准')+' · 松开射门'
  if(openPlay)message.value=(matchMedia('(pointer:coarse)').matches?'摇杆':'WASD')+' 带球 · 自动瞄准 · 按住射门'
 }
 const modes=ui.querySelector('#footballModes')
 function setPlay(enabled){
  openPlay=enabled
  if(enabled&&!backs.length)backs.push(defender(pitch,0x2457c6),defender(pitch,0x2457c6))
  ui.classList.toggle('dribbling',enabled)
  ui.querySelector('h2').textContent=enabled?'带球突破':'点球挑战'
  change.textContent=enabled?'切回点球':'带球突破'
  resetInput();shots=goalsMade=0;tally();ready()
 }
 change.onclick=()=>{setPlay(!openPlay);kick.focus()}
 function start(g,id,mode){
  goal=g;role=id
  ui.classList.remove('dribbling')
  ui.hidden=false
  if(mode)choose(mode==='break')
  else modes.showModal()
 }
 function choose(enabled){
  modes.close()
  const g=goal
  pickups[goals.indexOf(g)].visible=false
  pitch.position.set(g.x,.081,g.z);pitch.rotation.y=g.yaw;pitch.visible=true
  player.root.visible=true;setPlay(enabled);frame(0,{});kick.focus()
 }
 ui.querySelector('#playPenalty').onclick=()=>choose(false)
 ui.querySelector('#playBreak').onclick=()=>choose(true)
 ui.querySelector('#cancelFootball').onclick=close
 modes.oncancel=e=>{e.preventDefault();close()}
 function close(){
  modes.close()
  pickups[goals.indexOf(goal)].visible=true
  resetInput();goal=null;charging=false;turn=0;ui.hidden=true;pitch.visible=false
 }
 ui.querySelector('#leavePitch').onclick=close
 function hold(){
  if(phase!=='aim'||charging)return
  if(shots===5){shots=goalsMade=0;tally()}
  if(openPlay)live=true
  charging=true;meter.value=0
 }
 function release(){
  if(!charging)return
  spot.copy(p);change.disabled=true
  charging=false;phase='run';time=0;kick.disabled=true;target.visible=false
  side=Math.random()<.18?0:Math.random()<.5?-1:1
  message.value='助跑中'
 }
 function cancelCharge(){charging=false;turn=0;if(phase==='aim')meter.value=0}
 for(const [i,button] of [...ui.querySelectorAll('.kick-row button')].entries()){
  button.onpointerdown=e=>{
   if(e.button!==0||phase!=='aim')return
   e.preventDefault();button.setPointerCapture(e.pointerId)
   if(button===kick)hold()
   else{turn=i-1;aim=clamp(aim+turn*.24,-4.4,4.4)}
  }
  button.onpointerup=()=>{if(button===kick)release();else turn=0}
  button.onpointercancel=cancelCharge
 }
 function key(e,down){
  if(e.code==='Escape'&&down){e.preventDefault();close();return}
  if(modes.open){
   if(down&&!e.repeat&&['Digit1','Digit2'].includes(e.code))choose(e.code==='Digit2')
   return
  }
  if(e.code==='Space'){e.preventDefault();if(!down)release();else if(!e.repeat)hold()}
 }
 function dribble(dt,keys,joy){
  const x=joy[0]+(+!!keys.KeyD)-(+!!keys.KeyA),z=joy[1]+(+!!(keys.KeyS||keys.ArrowDown))-(+!!(keys.KeyW||keys.ArrowUp))
  const step=dt*(charging?2.6:5.4)/Math.max(1,Math.hypot(x,z))
  const dx=clamp(p.x+x*step,-12,12)-p.x,dz=clamp(p.z+z*step,-8,16)-p.z
  const distance=Math.hypot(dx,dz)
  if(distance&&!live){
   live=true
   if(shots===5){shots=goalsMade=0;tally()}
   message.value='躲开蓝队 · 左右箭头微调 · 按住射门'
  }
  travel+=distance;p.x+=dx;p.z+=dz
  ball.rotation.x+=dz/radius;ball.rotation.z-=dx/radius
  spot.copy(p)
  return distance
 }
 function defend(dt){
  backs.forEach(({root,track},i)=>{
   if(result)return
   const q=root.position
   // The nearest line presses, the deeper player protects the shooting lane.
   const cover=i&&p.z>-.5
   const dx=(cover?p.x*.57:p.x)-q.x,dz=(cover?-4.8:p.z)-q.z
   const d=Math.hypot(dx,dz),step=Math.min(d,dt*(i?2.55:2.95))
   if(d){q.x+=dx*step/d;q.z+=dz*step/d}
   track(p,step)
   if(Math.hypot(q.x-p.x,q.z-p.z)<.56){
    phase='lost';time=0;charging=false;kick.disabled=change.disabled=true
    target.visible=false;shots++;decide('被抢断')
    v.set(q.x>p.x?-3:3,1.2,2)
   }
  })
 }
 function strike(){
  const power=meter.value,speed=9+21*power
  const dx=aim-spot.x,dz=11+spot.z,length=Math.hypot(dx,dz)
  const scale=speed/(openPlay?length:11)
  v.set(dx*scale,1.1+power*power*7.5,-dz*scale)
  phase='flight';time=0;shots++;tally();message.value='射门！'
 }
 function decide(text){
  result=text
  if(text==='进球！')goalsMade++
  tally();message.value=text
 }
 function fly(dt){
  const steps=Math.ceil(dt*240)
  for(let i=0;i<steps;i++){
   const h=dt/steps,oldZ=p.z
   v.y-=9.81*h;p.addScaledVector(v,h);ball.rotation.x-=h*16
   if(p.y<radius){
    p.y=radius;v.y=Math.abs(v.y)*.5;v.x*=.9996;v.z*=.9996
   }
   if(openPlay&&!result&&p.y<1.82&&backs.some(({root:{position:q}})=>Math.hypot(p.x-q.x,p.z-q.z)<.41)){
    decide('后卫封堵');v.multiplyScalar(-.35);v.y=2
   }
   if(!result&&oldZ>-10.21&&p.z<=-10.21){
    // Test against the diving keeper's torso, outstretched arms and legs.
    hit.copy(p).sub(keeper.rig.position).applyAxisAngle(new T.Vector3(0,0,1),-keeper.rig.rotation.z)
    const x=Math.abs(hit.x),y=hit.y
    if((x<.32&&y>-.22&&y<.95)||(x<.44&&y>=-.9&&y<0)||
       (dive>.5&&x<.55&&y>.4&&y<1.18)){
     decide('被扑出');v.z*=-.34;v.x+=side*2;v.y=2.1
    }
   }
   if(!result&&Math.abs(p.z+11)<.18){
    const post=Math.abs(Math.abs(p.x)-3.66)<.175&&p.y<2.44
    const bar=Math.abs(p.y-2.38)<.175&&Math.abs(p.x)<3.73
    if(post||bar){decide(post?'击中门柱':'击中横梁');v.z*=-.55;v.y*=.42}
   }
   if(!result&&p.z<-11-radius){
    decide(Math.abs(p.x)<3.66-radius&&p.y<2.38-radius?'进球！':p.y>2.38?'打高了':'偏出球门')
   }
   if(result==='进球！'){
    const net=-12.92+.41*p.y
    if(p.y>2.2){p.y=2.2;v.y=-Math.abs(v.y)*.28}
    if(p.z<net){p.z=net;v.z=Math.abs(v.z)*.12;v.x*=.25;v.y*=.25}
    if(Math.abs(p.x)>3.53){p.x=Math.sign(p.x)*3.53;v.x*=-.15}
   }
  }
 }
 function frame(dt,keys,joy=[0,0]){
  let distance=0
  if(modes.open)return
  time+=dt
  if(phase==='aim'){
   if(openPlay)distance=dribble(dt,keys,joy)
   const dir=turn||(+!!((!openPlay&&keys.KeyD)||keys.ArrowRight)-(+!!((!openPlay&&keys.KeyA)||keys.ArrowLeft)))
   aim=clamp(aim+dir*dt*4.3,-4.4,4.4)
   if(charging){
    meter.value=Math.min(1,meter.value+dt/1.35)
    message.value=meter.value>.88?'注意高度 · 松开射门':'蓄力 '+Math.round(meter.value*100)+'% · 松开射门'
   }
   const power=charging?meter.value:.65,t=(openPlay?Math.hypot(aim-p.x,11+p.z):11)/(9+21*power)
   target.position.set(aim,Math.max(.22,radius+(1.1+power*power*7.5)*t-4.905*t*t),-10.96)
  }
  if(openPlay&&live&&(phase==='aim'||phase==='run'))defend(dt)
  const run=phase==='aim'||phase==='lost'?0:phase==='run'?Math.min(1,time/(openPlay?.23:.82)):1
  const swing=phase==='flight'?Math.sin(Math.min(1,time/.62)*Math.PI)*.92:
   -.77*Math.sin(Math.PI*T.MathUtils.smoothstep(run,.85,1))
  const kickPose=run>.85?{kick:swing}:null
  body.set(-.13-.72*(1-run),0,.235+2.65*(1-run*run))
  const angle=Math.atan2(spot.x-aim,11+spot.z)
  if(openPlay){
   const gap=.235+(1-run)*(.34+.09*Math.sin(travel*5))
   body.set(spot.x-.13*Math.cos(angle)+gap*Math.sin(angle),0,spot.z+.13*Math.sin(angle)+gap*Math.cos(angle))
  }
  player.root.position.copy(pitch.localToWorld(body))
  player.root.rotation.y=goal.yaw+(openPlay?angle:-.2*(1-run)-aim*.022)
  player.pose(dt,performance.now()*.001,role,phase==='run'&&run<.9?dt*(openPlay?1.6:1+4*run):distance,false,null,0,false,false,0,0,null,kickPose)
  if(phase==='run'&&run===1)strike()
  else if(phase==='flight'||phase==='lost'){
   dive=side?T.MathUtils.smoothstep(time,.065,.53):0
   keeper.pose(side,dive)
   fly(dt)
   if(time>2.45){
    const end=shots===5
    ready()
    if(end)message.value='本轮进球 '+goalsMade+' / 5 · '+(openPlay?'移动或射门再来一轮':'按住射门再来一轮')
   }
  }
  shade.position.set(p.x,.005,p.z);shade.material.opacity=.5/(1+p.y)
  const fov=camera.aspect<1?65:40
  if(camera.fov!==fov){camera.fov=fov;camera.updateProjectionMatrix()}
  const push=phase==='flight'?T.MathUtils.smoothstep(time,0,.9):0
  if(openPlay){
   const back=5.2-1.7*push
   camera.position.copy(pitch.localToWorld(body.set(spot.x+back*Math.sin(angle)+.95*Math.cos(angle),2.65,spot.z+back*Math.cos(angle)-.95*Math.sin(angle))))
   camera.lookAt(pitch.localToWorld(body.set(spot.x-3*Math.sin(angle),.87,spot.z-3*Math.cos(angle))))
   return
  }
  camera.position.copy(pitch.localToWorld(body.set(1.1,2.26,8.4-3.5*push)))
  camera.lookAt(pitch.localToWorld(body.set(0,1.04,-6)))
 }
 return {start,key,frame,cancelCharge,near:pos=>goals.find(g=>Math.hypot(pos.x-g.x,pos.z-g.z)<2.65),get active(){return !!goal}}
}
