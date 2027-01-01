import * as T from 'three'
import {tableOpponent} from './avatar.js'

// First table beside the eastern path at the south courts.
export const table={x:-54,z:275}
const {clamp,lerp,smoothstep}=T.MathUtils
const reach=1.46,deck=.803,floor=.062
function paddle(group){
 const bat=new T.Group()
 const blade=new T.Mesh(new T.CylinderGeometry(.092,.092,.018,32),new T.MeshStandardMaterial({color:0xe32d27}))
 blade.rotation.x=Math.PI/2;blade.scale.z=1.1
 const handle=new T.Mesh(new T.CylinderGeometry(.019,.016,.14),new T.MeshStandardMaterial({color:0xe8bc7e}))
 handle.position.y=-.145
 bat.add(blade,handle);group.add(bat)
 return bat
}

export function tableTennis(scene,camera,player,resetInput){
 const ui=document.getElementById('pingpong'),score=ui.querySelector('strong')
 const status=ui.querySelector('output'),action=ui.querySelector('#rallyHit')
 const result=ui.querySelector('#rallyResult')
 const court=new T.Group(),bat=paddle(court),other=paddle(court)
 const ball=new T.Mesh(new T.SphereGeometry(.032,20,14),new T.MeshBasicMaterial({color:0xff9820}))
 const shadow=new T.Mesh(new T.CircleGeometry(.04,20),new T.MeshBasicMaterial({color:0x112540,transparent:true,opacity:.48}))
 shadow.rotation.x=-Math.PI/2
 court.add(ball,shadow);scene.add(court);court.visible=false
 // Leave a bat and ball on the one playable table when walking past.
 const marker=new T.Group(),rest=bat.clone(),spare=ball.clone()
 rest.rotation.set(-Math.PI/2,0,-.63);rest.position.set(.35,.796,1.04)
 spare.position.set(.19,deck,1.04);marker.add(rest,spare)
 marker.position.set(table.x,0,table.z);scene.add(marker)
 const p=ball.position
 let site,role,rival,me,bot,mine,theirs,server,phase,turn=0,rally,attack,delay
 let from,to,speed,age,serving,hitter,initialY
 const wrist=new T.Vector3(),opponentWrist=new T.Vector3()
 function updateScore(){score.textContent='你  '+mine+'  :  '+theirs+'  对手'}
 function ready(){
  const total=mine+theirs
  server=(total>=20?total:Math.floor(total/2))%2?-1:1
  me=bot=rally=0;phase='ready';attack=false
  result.hidden=true;action.disabled=false;updateScore()
  status.value=(server===1?'你发球':'对手发球')+' · 11 分制，领先 2 分获胜'
  action.textContent=server===1?'发球':'准备接球'
  p.set(0,1.235,server*reach)
 }
 function start(target,id){
  site=target;marker.visible=false;role=id;mine=theirs=turn=0
  if(!rival)rival=tableOpponent(court)
  court.position.set(site.x,0,site.z);court.visible=true
  player.root.visible=true;ui.hidden=false
  ready();frame(0,{});action.focus()
 }
 function close(){
  site=null;marker.visible=true;court.visible=false;ui.hidden=true;turn=0;resetInput()
 }
 ui.querySelector('#leaveTable').onclick=close
 const matchOver=()=>Math.max(mine,theirs)>=11&&Math.abs(mine-theirs)>=2
 function point(won){
  if(won)mine++;else theirs++
  phase='result';age=0;updateScore()
  const end=matchOver()
  result.classList.toggle('lost',!won)
  result.querySelector('b').textContent=end?(won?'本局获胜':'本局失败'):(won?'本回合得分':'本回合失败')
  result.querySelector('span').textContent=score.textContent+' · '+rally+' 拍'
  result.hidden=false
  status.value=end?(won?'你赢了！':'对手获胜'):(won?'对手漏接，你得分':'漏接，对手得分')
  action.disabled=true;action.textContent=end?'本局结束':'下一球准备中'
 }
 // Aim for a position at the receiving baseline. The ball travels at
 // constant horizontal speed, with gravity between successive contacts.
 function strike(side,serve=false){
  phase='play';hitter=side;serving=serve;age=0;from=p.x;initialY=p.y
  const smash=side===1&&attack&&!serve
  if(side===1){
   to=clamp(-me*.85+(me-from)*2.3,-.71,.71)
   if(smash)to=to<0?-.73:.73
  }else{
   to=(Math.random()>.5?1:-1)*(.15+Math.random()*(rally<2?.18:.53))
  }
  speed=serve?3.4:smash?5.55:3.75+Math.min(rally*.09,.85)
  delay=.22+Math.random()*.13
  attack=false;rally++
  status.value=rally+' 拍 · '+(smash?'加力击球':side===1?'对手接球':'移动到来球方向')
  action.textContent='加力'
 }
 function hit(){
  if(phase==='end'){mine=theirs=0;ready()}
  if(phase==='ready'){
   phase='toss';age=0
   status.value=server===1?'你发球':'对手发球'
  }
  else if(phase==='play'&&hitter===-1&&p.z>=0){
   attack=true;status.value='已准备加力'
  }
 }
 action.onclick=hit
 for(const [i,b] of [...ui.querySelectorAll('[data-shift]')].entries()){
  b.onpointerdown=e=>{b.setPointerCapture(e.pointerId);turn=i?1:-1}
  b.onlostpointercapture=()=>{turn=0}
 }
 function key(e,down){
  if(e.code==='Escape'&&down)close()
  if(e.code==='Space'){
   e.preventDefault()
   if(down&&!e.repeat)hit()
  }
 }
 function fly(dt){
  age+=dt
  const end=2*reach/speed,t=Math.min(age,end)
  const bounce=(reach+.83)/speed,first=serving?(reach-.83)/speed:0
  p.x=lerp(from,to,t/end);p.z=hitter*(reach-speed*t)
  const startY=serving?0:initialY-deck
  if(t<first)p.y=deck+(initialY-deck)*(1-t/first)+4.905*t*(first-t)
  else if(t<bounce)p.y=deck+startY*(bounce-t)/(bounce-first)+4.905*(t-first)*(bounce-t)
  else{
   const rebound=.87*(4.905*(bounce-first)+startY/(bounce-first))
   p.y=deck+(t-bounce)*(rebound-4.905*(t-bounce))
  }
  if(hitter===1&&age>delay)bot+=clamp(to-bot,-dt*1.52,dt*1.52)
  if(hitter===-1&&p.z>=0&&p.z<dt*speed&&!attack)status.value=rally+' 拍 · 现在可加力'
  if(age>=end){
   const gap=Math.abs(to-(hitter===1?bot:me))
   if(gap>(hitter===1?.24:.31))point(hitter===1)
   else strike(-hitter)
  }
 }
 function pose(side,x,b,w){
  const incoming=phase==='play'&&hitter!==side
  const approach=incoming?smoothstep(side*p.z,.42,reach):0
  const swing=phase==='play'&&!incoming?Math.max(0,1-age/.28):0
  const contact=incoming?approach:swing
  const offset=contact?clamp((incoming?to:from)-x,-.29,.29):0
  b.position.set(x+offset*contact,lerp(1.06,incoming?p.y:initialY||1.06,contact),
   side*(reach+.045+.11*Math.sin(approach*Math.PI)-.115*Math.sin(swing*Math.PI)))
  if(phase==='toss'&&server===side)b.position.z+=side*.105*Math.sin(age*Math.PI/.4)
  b.rotation.z=-side*.65;b.rotation.y=side*(.23-.55*swing)
  const scale=side===1?player.scale(role):1
  w.set((.31+side*offset*contact)/scale,(b.position.y-floor-.117)/scale,(side*b.position.z-1.94)/scale)
 }
 function frame(dt,keys){
  if(phase==='result'){
   age+=dt
   if(age<2)return
   if(matchOver()){
    phase='end';action.disabled=false;action.textContent='再来一局'
   }else ready()
  }
  if(phase==='end')return
  const last=me,old=bot
  const dir=turn||(+!!(keys.KeyD||keys.ArrowRight)-(+!!(keys.KeyA||keys.ArrowLeft)))
  if(phase!=='toss'||server!==1)me=clamp(me+dir*dt*1.95,-.79,.79)
  if(phase==='play'){
   fly(dt)
   if(phase==='result')return
  }
  else if(phase==='toss'){
   age=Math.min(.4,age+dt)
   p.y=1.235+1.525*age-4.905*age*age
   if(age>=.4)strike(server,true)
  }else if(server===1)p.x=me
  pose(1,me,bat,wrist);pose(-1,bot,other,opponentWrist)
  player.root.position.set(site.x+me-.40,floor,site.z+1.94);player.root.rotation.y=0
  player.shootPose(dt,role,{paddle:wrist},Math.abs(me-last))
  rival(bot+.40,floor,-1.94,opponentWrist,Math.abs(bot-old))
  shadow.visible=Math.abs(p.z)<1.37;shadow.position.set(p.x,.783,p.z)
  const fov=camera.aspect<1?Math.max(48,2*Math.atan(.45/camera.aspect)*180/Math.PI):43
  if(camera.fov!==fov||camera.near!==.06){camera.fov=fov;camera.near=.06;camera.updateProjectionMatrix()}
  camera.position.set(site.x+.48,3.28,site.z+4.28)
  camera.lookAt(site.x,.87,site.z+.17)
 }
 return {start,frame,key,cancelCharge(){turn=0},get active(){return !!site},
  near:pos=>Math.abs(pos.x-table.x)<1.65&&Math.abs(pos.z-table.z)<2.55?table:null}
}
