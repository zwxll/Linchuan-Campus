import * as T from 'three'
import {castActorShadow} from './actor-shadows.js'
import {tableOpponent} from './avatar.js'

// East court, beside the gate. Local Z points towards the player's baseline.
export const tennisCourt={x:-159.375,z:-119.25}
const {clamp,lerp,smoothstep}=T.MathUtils
const line=11.885,contact=11.68,ground=.078
function racket(){
 const grip=new T.Group(),paint=new T.MeshStandardMaterial({color:0xe84224})
 const rim=new T.Mesh(new T.TorusGeometry(.153,.014,8,36),paint)
 rim.scale.y=1.23;rim.position.y=.44;grip.add(rim)
 const shaft=new T.Mesh(new T.CylinderGeometry(.018,.022,.34,10),paint)
 shaft.position.y=.1;grip.add(shaft)
 const strings=[]
 for(let i=-6;i<=6;i++){
  const x=i*.022,y=Math.sqrt(.153**2-x*x)
  strings.push(x,.44-y*1.23,0,x,.44+y*1.23,0,-y,.44+x*1.23,0,y,.44+x*1.23,0)
 }
 const geo=new T.BufferGeometry()
 geo.setAttribute('position',new T.Float32BufferAttribute(strings,3))
 grip.add(new T.LineSegments(geo,new T.LineBasicMaterial({color:0xfffbe3})))
 return grip
}

export function tennis(scene,camera,player,resetInput){
 const ui=document.getElementById('tennis'),score=ui.querySelector('strong')
 const status=ui.querySelector('output'),action=ui.querySelector('#tennisHit'),result=ui.querySelector('#tennisResult')
 const court=new T.Group(),match=new T.Group(),bat=racket(),other=bat.clone()
 const {x,z}=tennisCourt
 court.position.set(x,0,z);scene.add(court);court.add(match);match.visible=false
 // The exported surface already has the doubles perimeter and net.
 const white=new T.MeshBasicMaterial({color:0xf8f8e9})
 function mark(u,v,w,h){
  const stripe=new T.Mesh(new T.PlaneGeometry(w,h),white)
  stripe.rotation.x=-Math.PI/2;stripe.position.set(u,.071,v);court.add(stripe)
 }
 for(const s of [-1,1]){mark(4.115*s,0,.085,line*2);mark(0,6.4*s,8.23,.085)}
 mark(0,0,.075,12.8)
 const mesh=[]
 for(let i=-58;i<=58;i++)mesh.push(i*.1,.18,0,i*.1,1.04,0)
 for(let i=2;i<=10;i++)mesh.push(-5.8,i*.1,0,5.8,i*.1,0)
 const net=new T.BufferGeometry()
 net.setAttribute('position',new T.Float32BufferAttribute(mesh,3))
 const meshNet=new T.LineSegments(net,new T.LineBasicMaterial({color:0x15232d,transparent:true,opacity:.53}))
 const westNet=meshNet.clone()
 westNet.position.x=-20.75
 court.add(meshNet,westNet)
 const ball=new T.Mesh(new T.SphereGeometry(.089,18,12),new T.MeshBasicMaterial({color:0xeaff29}))
 castActorShadow(ball)
 const p=ball.position
 const shadow=new T.Mesh(new T.CircleGeometry(.13,24),new T.MeshBasicMaterial({color:0x142836,transparent:true,opacity:.55}))
 const ring=new T.Mesh(new T.RingGeometry(.34,.41,36),new T.MeshBasicMaterial({color:0xffdc55}))
 shadow.rotation.x=ring.rotation.x=-Math.PI/2
 match.add(ball,bat,other,shadow,ring)
 const marker=ring.clone(),spare=ball.clone()
 marker.position.set(0,.086,12.65);spare.position.set(0,.14,12.65)
 court.add(marker,spare)
 const hand=new T.Vector3(),awayHand=new T.Vector3()
 let role,rival,me,bot,mine,theirs,server,phase,age,hitter,rally,boost,turn=0
 let from,to,height,speed,bounce,delay,serving
 const finished=()=>Math.max(mine,theirs)>=7&&Math.abs(mine-theirs)>=2
 function tally(){score.textContent='你  '+mine+' : '+theirs+'  对手'}
 function ready(){
  const n=mine+theirs
  server=Math.floor((n+1)/2)%2?-1:1
  me=n%2?-1.3:1.3;bot=-me
  phase='ready';age=rally=0;boost=false
  p.set(server===1?me-.5:bot+.5,1.24,server*contact)
  action.disabled=false;action.textContent=server===1?'发球':'准备接球'
  status.value=(server===1?'你发球':'对手发球')+' · 抢七，领先 2 分获胜'
  result.hidden=true;ring.visible=false;tally()
 }
 function start(site,id){
  role=id;mine=theirs=turn=0
  if(!rival)rival=tableOpponent(match)
  marker.visible=spare.visible=false;match.visible=player.root.visible=true;ui.hidden=false
  ready();frame(0,{});action.focus()
 }
 function close(){
  match.visible=false;marker.visible=spare.visible=ui.hidden=true;turn=0;resetInput()
 }
 ui.querySelector('#leaveTennis').onclick=close
 function point(){
  const won=hitter===1
  if(won)mine++;else theirs++
  tally();age=0;phase='result';ring.visible=false
  result.hidden=false;result.classList.toggle('lost',!won)
  result.querySelector('b').textContent=finished()?(won?'本局获胜':'本局失败'):(won?'本回合得分':'本回合失败')
  result.querySelector('span').textContent=score.textContent+' · '+rally+' 拍'
  status.value=won?'对手未能接回':'漏接，对手得分'
  action.disabled=true;action.textContent=finished()?'本局结束':'下一球准备中'
 }
 function hit(){
  if(phase==='end'){mine=theirs=0;ready()}
  if(phase==='ready'){
   phase='toss';age=0;status.value=server===1?'抛球发球':'准备接发球'
  }else if(phase==='flight'&&hitter===-1&&p.z>=0){
   boost=true;status.value='已准备加力'
  }
 }
 action.onclick=hit
 for(const button of ui.querySelectorAll('[data-turn]')){
  button.onpointerdown=e=>{button.setPointerCapture(e.pointerId);turn=Number(button.dataset.turn)}
  button.onlostpointercapture=()=>{turn=0}
 }
 function key(e,down){
  if(e.code==='Escape'&&down)close()
  if(e.code==='Space'){e.preventDefault();if(down&&!e.repeat)hit()}
 }
 function strike(side,dir,serve=false){
  hitter=side;serving=serve;phase='flight';age=0;rally++
  from=p.x;height=p.y
  const fast=side===1&&boost
  if(serve)to=-Math.sign(from)*(1.35+Math.random()*1.5)
  else if(side===1){
   const aim=dir||-Math.sign(from)||1
   to=aim*(fast?3.95:2.9)
  }else to=(Math.random()<.5?-1:1)*(1.05+Math.random()*2.75)
  speed=serve?18.6:fast?23:16.5+Math.min(rally*.32,2.6)
  delay=.18+.14*Math.random()
  const depth=serve?5.65:8.3
  bounce=(contact+depth)/speed
  ring.visible=true;ring.position.set(lerp(from,to,(contact+depth)/(2*contact)),.085,-side*depth)
  action.textContent='加力';boost=false
  status.value=rally+' 拍 · '+(side===1?(fast?'加力回击':'对手接球'):'准备回击')
 }
 function fly(dt,dir){
  age+=dt
  const duration=2*contact/speed,t=Math.min(age,duration)
  p.x=lerp(from,to,t/duration);p.z=hitter*(contact-speed*t)
  // Gravity to the chosen landing point, then a damped bounce.
  const base=ground+.089,vy=(base-height)/bounce+4.905*bounce
  if(t<bounce)p.y=height+t*(vy-4.905*t)
  else{
   const u=t-bounce
   p.y=base+u*(.74*(9.81*bounce-vy)-4.905*u)
   ring.visible=false
  }
  if(hitter===1&&age>delay)bot+=clamp(to-bot,-4.45*dt,4.45*dt)
  if(hitter===-1){
   const hint=Math.abs(to-me)<=1.12?'已对准':to<me?'← 向左接球':'向右接球 →'
   const text=rally+' 拍 · '+hint+(boost?' · 已加力':p.z>=0?' · 现在可加力':'')
   if(status.value!==text)status.value=text
  }
  if(age>=duration){
   const gap=Math.abs(to-(hitter===1?bot:me))
   if(gap>(hitter===1?.91:1.12))point()
   else strike(-hitter,dir)
  }
 }
 function pose(side,xPos,bat,wrist){
  const incoming=phase==='flight'&&hitter!==side
  const approach=incoming?smoothstep(side*p.z,6,contact):0
  const follow=phase==='flight'&&!incoming?Math.max(0,1-age/.34):0
  const toss=phase==='toss'&&server===side?age/.65:0
  const overhead=server===side?toss||(!incoming&&serving?follow:0):0
  const strikeY=incoming?p.y:follow?height:1
  const offset=(incoming?to:from)-xPos
  const reach=approach+follow
  const center=xPos+(reach?clamp(offset,-1.12,1.12)*reach:0)
  const y=lerp(1.12,strikeY,reach)
  const angle=(1-overhead)*clamp(1.24+(1.1-y)*1.6,.45,2.3)
  bat.rotation.set(0,side*(.95*Math.sin(approach*Math.PI)-1.18*Math.sin(follow*Math.PI)),-side*angle,'YXZ')
  const gripY=lerp(y-.44*Math.cos(angle),1.8,overhead)
  const gripZ=.39+.24*Math.sin(follow*Math.PI)-.21*Math.sin(approach*Math.PI)
  const scale=side===1?player.scale(role):1
  const rootX=center-side*(.36+.44*Math.sin(angle))
  bat.position.set(rootX+side*.36,gripY,side*(contact+.48-gripZ))
  wrist.set(.36/scale,(gripY-ground)/scale,-gripZ/scale)
  return rootX
 }
 function frame(dt,keys){
  if(phase==='result'){
   age+=dt
   if(age<2)return
   if(finished()){phase='end';action.disabled=false;action.textContent='再来一局'}
   else ready()
  }
  if(phase==='end')return
  const dir=turn||(+!!(keys.KeyD||keys.ArrowRight)-(+!!(keys.KeyA||keys.ArrowLeft)))
  const old=me,prev=bot
  if(phase==='toss'){
   age=Math.min(.65,age+dt)
   p.y=1.24+age*(4.72-4.905*age)
   p.x=lerp(server===1?me-.5:bot+.5,server===1?me:bot,age/.65)
   if(age>=.65)strike(server,0,true)
  }else if(phase==='flight'){
   me=clamp(me+dir*dt*6.6,-4.6,4.6)
   fly(dt,dir)
   if(phase==='result')return
  }
  const px=pose(1,me,bat,hand),ox=pose(-1,bot,other,awayHand)
  player.root.position.set(x+px,ground,z+contact+.48);player.root.rotation.y=0
  player.shootPose(dt,role,{paddle:hand},Math.abs(me-old))
  rival(ox,ground,-contact-.48,awayHand,Math.abs(bot-prev))
  shadow.position.set(p.x,.085,p.z)
  const fov=Math.max(44,2*Math.atan(.60/camera.aspect)*180/Math.PI)
  if(camera.fov!==fov||camera.near!==.06){camera.fov=fov;camera.near=.06;camera.updateProjectionMatrix()}
  camera.position.set(x+me*.32,8.8,z+20.2)
  camera.lookAt(x+me*.14,1,z+7.95)
 }
 return {start,frame,key,cancelCharge(){turn=0},get active(){return match.visible},
  near:pos=>Math.hypot(pos.x-x,pos.z-z-12.65)<2.65?tennisCourt:null}
}
