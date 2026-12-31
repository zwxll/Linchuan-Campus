import {studentHead,uniforms} from './avatar.js'
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js'
import {lesson} from './lesson.js'
import * as T from 'three'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'

function makeFixedLeftTex(){
 const c=document.createElement('canvas');c.width=512;c.height=384
 const x=c.getContext('2d')
 const g=x.createLinearGradient(0,0,512,384)
 g.addColorStop(0,'#24503a');g.addColorStop(.55,'#2a5a42');g.addColorStop(1,'#1f4632')
 x.fillStyle=g;x.fillRect(0,0,512,384)
 // Subtle chalk dust haze
 for(let i=0;i<18;i++){
  x.fillStyle=`rgba(235,244,236,${0.018+(i%3)*0.01})`
  x.fillRect(10+(i*37)%460,20+(i*53)%320,55+(i%4)*18,22)
 }
 // Far-left permanent daily schedule / homework grid (visible beside left sliding leaf, matching Fig. 2)
 x.fillStyle='rgba(242,247,238,0.88)';x.font='bold 18px "Microsoft YaHei",sans-serif'
 x.fillText('每日作业',22,38)
 x.strokeStyle='rgba(240,246,236,0.58)';x.lineWidth=1.8
 x.strokeRect(14,48,148,316)
 x.beginPath();x.moveTo(64,48);x.lineTo(64,364);x.stroke()
 x.font='14px "Microsoft YaHei",sans-serif'
 const rows=[['语文','背诵'],['数学','P42'],['英语','默写'],['物理','例题'],['化学','方程'],['生物','学案'],['政治','提纲'],['历史','笔记']]
 rows.forEach(([sub,txt],i)=>{
  const y=48+39*(i+1)
  x.beginPath();x.moveTo(14,y);x.lineTo(162,y);x.stroke()
  x.fillStyle='rgba(242,247,238,0.86)';x.fillText(sub,24,y-14)
  x.fillStyle='rgba(234,242,232,0.72)';x.fillText(txt,78,y-14)
 })
 const tex=new T.CanvasTexture(c);tex.colorSpace=T.SRGBColorSpace;return tex
}

function makeFixedRightTex(){
 const c=document.createElement('canvas');c.width=512;c.height=384
 const x=c.getContext('2d')
 const g=x.createLinearGradient(0,0,512,384)
 g.addColorStop(0,'#214935');g.addColorStop(.5,'#2a5841');g.addColorStop(1,'#1e4330')
 x.fillStyle=g;x.fillRect(0,0,512,384)
 for(let i=0;i<16;i++){
  x.fillStyle=`rgba(235,244,236,${0.018+(i%3)*0.012})`
  x.fillRect((i*41)%450,18+(i*47)%330,68,26)
 }
 x.fillStyle='rgba(240,246,236,0.62)';x.font='16px "Microsoft YaHei",sans-serif'
 x.fillText('值日生',428,44)
 x.fillText('周三：第三组',396,76)
 const tex=new T.CanvasTexture(c);tex.colorSpace=T.SRGBColorSpace;return tex
}

function makeSlideLeftTex(){
 const c=document.createElement('canvas');c.width=512;c.height=384
 const x=c.getContext('2d')
 const g=x.createLinearGradient(0,0,512,384)
 g.addColorStop(0,'#25543c');g.addColorStop(.48,'#2e6348');g.addColorStop(1,'#224c37')
 x.fillStyle=g;x.fillRect(0,0,512,384)
 for(let i=0;i<22;i++){
  x.fillStyle=`rgba(238,246,238,${0.02+(i%4)*0.012})`
  x.fillRect(16+(i*43)%440,18+(i*59)%320,66+(i%3)*26,24)
 }
 x.fillStyle='rgba(242,248,238,0.85)';x.font='bold 22px "Microsoft YaHei",sans-serif'
 x.fillText('今日作业',36,52)
 x.strokeStyle='rgba(240,246,236,0.48)';x.lineWidth=2
 x.beginPath();x.moveTo(32,64);x.lineTo(320,64);x.stroke()
 x.beginPath();x.moveTo(106,68);x.lineTo(106,336);x.stroke()
 x.font='19px "Microsoft YaHei",sans-serif'
 for(const [i,sub,txt] of [[0,'语文','背诵课文并预习'],[1,'数学','习题册 P42 1–6'],[2,'英语','单词默写 30 个'],[3,'物理','复习力学例题'],[4,'化学','方程式配平练习'],[5,'生物','完成导学案']]) {
  const y=106+i*42
  x.fillStyle='rgba(242,248,238,0.82)';x.fillText(sub,44,y)
  x.fillStyle='rgba(236,244,234,0.74)';x.fillText(txt,124,y)
  x.strokeStyle='rgba(238,245,236,0.18)';x.beginPath();x.moveTo(34,y+13);x.lineTo(466,y+13);x.stroke()
 }
 const tex=new T.CanvasTexture(c);tex.colorSpace=T.SRGBColorSpace;return tex
}

function makeSlideRightTex(){
 const c=document.createElement('canvas');c.width=512;c.height=384
 const x=c.getContext('2d')
 const g=x.createLinearGradient(0,0,512,384)
 g.addColorStop(0,'#24523b');g.addColorStop(.52,'#2f6549');g.addColorStop(1,'#214b36')
 x.fillStyle=g;x.fillRect(0,0,512,384)
 for(let i=0;i<24;i++){
  x.fillStyle=`rgba(238,246,238,${0.022+(i%4)*0.012})`
  x.fillRect(18+(i*47)%430,22+(i*53)%315,72+(i%3)*24,26)
 }
 x.fillStyle='rgba(242,248,238,0.74)';x.font='21px "Microsoft YaHei",sans-serif'
 x.fillText('鲜花 · 孤勇者',48,66)
 x.font='22px "Microsoft YaHei",sans-serif'
 x.fillText('f(x) = ax² + bx + c  (a ≠ 0)',48,128)
 x.fillText('Δ = b² - 4ac > 0',48,180)
 x.fillText('cell + 细胞 → tissue',48,236)
 x.strokeStyle='rgba(242,248,238,0.45)';x.lineWidth=2
 x.beginPath();x.moveTo(48,308);x.lineTo(256,308);x.moveTo(152,332);x.lineTo(152,262);x.stroke()
 x.strokeStyle='rgba(255,236,160,0.68)';x.lineWidth=2.5
 x.beginPath()
 for(let t=-70;t<=70;t+=5){const px=152+t,py=316-(t*t)/95;t===-70?x.moveTo(px,py):x.lineTo(px,py)}
 x.stroke()
 const tex=new T.CanvasTexture(c);tex.colorSpace=T.SRGBColorSpace;return tex
}

function makeMultimediaTex(mode=1){
 const c=document.createElement('canvas');c.width=768;c.height=512
 const x=c.getContext('2d')
 if(mode===0){
  x.fillStyle='#0c1118';x.fillRect(0,0,768,512)
  x.fillStyle='#14181e';x.fillRect(0,488,768,24)
  x.fillStyle='#ef4444';x.fillRect(736,497,8,6)
  const tex=new T.CanvasTexture(c);tex.colorSpace=T.SRGBColorSpace;return tex
 }
 if(mode===2){
  const bg=x.createLinearGradient(0,0,768,512)
  bg.addColorStop(0,'#17293d');bg.addColorStop(1,'#0e1b29')
  x.fillStyle=bg;x.fillRect(0,0,768,512)
  x.fillStyle='rgba(255,255,255,0.08)';x.fillRect(0,0,768,44)
  x.fillStyle='#ffe28a';x.font='bold 20px "Microsoft YaHei",sans-serif'
  x.fillText('九班 · 智慧课堂互动屏',22,29)
  x.fillStyle='#9fc4ee';x.font='16px "Microsoft YaHei",sans-serif'
  x.fillText('距高考 168 天',618,29)
  x.fillStyle='rgba(250,247,238,0.96)';x.fillRect(46,72,676,356)
  x.fillStyle='#1d4b3b';x.fillRect(46,72,676,58)
  x.fillStyle='#ffffff';x.font='bold 28px "Microsoft YaHei",sans-serif';x.textAlign='center'
  x.fillText('以梦为马 · 不负韶华 —— 九班晨读提纲',384,110)
  x.textAlign='left';x.fillStyle='#243642';x.font='bold 22px "Microsoft YaHei",sans-serif'
  x.fillText('今日重点任务',82,174)
  x.font='20px "Microsoft YaHei",sans-serif';x.fillStyle='#334955'
  const tasks=['1. 语文：《赤壁赋》《琵琶行》背诵抽查','2. 数学：导数压轴题综合演练（P78）','3. 英语：高频词汇 50 个 + 读后续写讲评','4. 理综：限时 45 分钟选择题专项训练']
  tasks.forEach((ln,i)=>x.fillText(ln,82,222+i*48))
  x.fillStyle='#0c1118';x.fillRect(0,446,768,42)
  x.fillStyle='#cfd8e4';x.font='15px sans-serif';x.fillText('九班  WiFi  07:30',612,472)
  x.fillStyle='#14181e';x.fillRect(0,488,768,24)
  x.fillStyle='#39e56a';x.fillRect(736,497,8,6)
  const tex=new T.CanvasTexture(c);tex.colorSpace=T.SRGBColorSpace;return tex
 }
 // Deep navy-slate interactive smartboard OS background
 const bg=x.createLinearGradient(0,0,768,512)
 bg.addColorStop(0,'#131c29');bg.addColorStop(.5,'#1b2a3f');bg.addColorStop(1,'#111a26')
 x.fillStyle=bg;x.fillRect(0,0,768,512)
 // Top status header
 x.fillStyle='rgba(255,255,255,0.08)';x.fillRect(0,0,768,40)
 x.fillStyle='#dbe9fa';x.font='bold 18px "Microsoft YaHei",sans-serif'
 x.fillText('临川一中智慧课堂 · 多媒体教学系统',20,26)
 x.fillStyle='#9fc4ee';x.font='15px "Microsoft YaHei",sans-serif'
 x.fillText('2026-12-21  星期一  第三节',532,25)
 // Center presentation slide area
 x.fillStyle='rgba(246,249,252,0.95)';x.fillRect(46,64,616,356)
 x.fillStyle='#1f4b7d';x.fillRect(46,64,616,48)
 x.fillStyle='#ffffff';x.font='bold 22px "Microsoft YaHei",sans-serif'
 x.fillText('二次函数的图象与性质  y = ax² + bx + c',68,95)
 // Function graph inside slide
 x.strokeStyle='#b8c4d0';x.lineWidth=1.5
 for(let gx=90;gx<=330;gx+=40){x.beginPath();x.moveTo(gx,138);x.lineTo(gx,378);x.stroke()}
 for(let gy=158;gy<=358;gy+=40){x.beginPath();x.moveTo(76,gy);x.lineTo(356,gy);x.stroke()}
 x.strokeStyle='#344252';x.lineWidth=2.4
 x.beginPath();x.moveTo(76,318);x.lineTo(358,318);x.moveTo(216,386);x.lineTo(216,130);x.stroke()
 x.strokeStyle='#d64030';x.lineWidth=3.5
 x.beginPath()
 for(let t=-110;t<=110;t+=4){const px=216+t,py=346-(t*t)/66;t===-110?x.moveTo(px,py):x.lineTo(px,py)}
 x.stroke()
 // Slide bullet notes
 x.fillStyle='#243140';x.font='bold 18px "Microsoft YaHei",sans-serif'
 x.fillText('核心要点',392,162)
 x.font='16px "Microsoft YaHei",sans-serif';x.fillStyle='#344556'
 x.fillText('1. 开口方向由 a 的符号决定',392,204)
 x.fillText('2. 对称轴：x = -b / (2a)',392,244)
 x.fillText('3. 顶点：( -b/2a , (4ac-b²)/4a )',392,284)
 x.fillText('4. 判别式：Δ = b² - 4ac',392,324)
 // QR badge card
 x.fillStyle='#e8eff6';x.fillRect(392,346,238,54)
 x.fillStyle='#1d2733';x.fillRect(404,355,36,36)
 x.fillStyle='#fff';x.fillRect(410,361,10,10);x.fillRect(424,361,10,10);x.fillRect(410,375,10,10)
 x.fillStyle='#284768';x.font='14px "Microsoft YaHei",sans-serif';x.fillText('扫码同步本节课件与练习',450,378)
 // Right floating whiteboard toolbar
 x.fillStyle='rgba(20,30,44,0.88)';x.fillRect(682,118,58,250)
 ;['#ffffff','#4da3ff','#f5b742','#ef6452','#69cc88'].forEach((col,i)=>{
  x.fillStyle=col;x.fillRect(697,138+i*42,28,24)
 })
 // Bottom dark Windows/multimedia taskbar
 x.fillStyle='#0c1118';x.fillRect(0,446,768,42)
 x.fillStyle='#3a96f5';x.fillRect(20,456,22,22)
 ;['#e8b048','#58c07c','#e46b5c','#9ab3cc','#b884e0'].forEach((col,i)=>{
  x.fillStyle=col;x.fillRect(64+i*40,458,20,18)
 })
 x.fillStyle='#cfd8e4';x.font='15px sans-serif';x.fillText('WiFi  10:25',674,472)
 // Bottom slim integrated speaker bezel bar with green power LED
 x.fillStyle='#14181e';x.fillRect(0,488,768,24)
 x.fillStyle='#39e56a';x.fillRect(736,497,8,6)
 // Subtle diagonal glass reflection sheen
 const sheen=x.createLinearGradient(0,0,768,512)
 sheen.addColorStop(0,'rgba(255,255,255,0.11)')
 sheen.addColorStop(.32,'rgba(255,255,255,0.03)')
 sheen.addColorStop(.5,'rgba(255,255,255,0)')
 sheen.addColorStop(.72,'rgba(255,255,255,0.06)')
 sheen.addColorStop(1,'rgba(255,255,255,0)')
 x.fillStyle=sheen;x.fillRect(0,0,768,488)
 const tex=new T.CanvasTexture(c);tex.colorSpace=T.SRGBColorSpace;return tex
}

function makeRearWallTex(){
 const c=document.createElement('canvas');c.width=2048;c.height=512
 const x=c.getContext('2d')
 x.textAlign='center';x.textBaseline='middle'
 x.font='bold 65px KaiTi,serif'
 Array.from('团结奋进共创辉煌').forEach((ch,i)=>{
  const u=1024+(i<4?i-4:i-3)*95
  x.fillStyle='#c62422';x.fillRect(u-45,0,90,84)
  x.fillStyle='#ffe46b';x.fillText(ch,u,44)
 })
 x.fillStyle='#642b21';x.fillRect(982,0,84,84)
 x.fillStyle='#fffdf4';x.beginPath();x.arc(1024,42,36,0,2*Math.PI);x.fill()
 x.strokeStyle='#312824';x.lineWidth=4;x.beginPath();x.moveTo(1006,30);x.lineTo(1024,42);x.lineTo(1046,22);x.stroke()
 x.drawImage(makeRearBoardTex().image,512,94,1024,320)
 x.fillStyle='#c52021';x.fillRect(460,424,1128,79)
 x.fillStyle='#ffe471';x.font='bold 51px KaiTi,serif'
 x.fillText('切问近思  博学笃志  团结友爱  共同奋进',1024,466)
 for(let i=0;i<9;i++){
  const u=76+i%3*137,v=56+Math.floor(i/3)*133
  x.fillStyle=i%2?'#8f1a24':'#ae2822';x.strokeStyle='#ffcb57';x.lineWidth=7
  x.beginPath();x.moveTo(u,v);x.lineTo(u+116,v);x.lineTo(u+58,v+116);x.closePath();x.fill();x.stroke()
  x.fillStyle='#ffd770';x.font='bold 20px KaiTi,serif'
  x.fillText(['文明班级','流动红旗','运动会'][i%3],u+58,v+23)
  x.fillText('优胜',u+58,v+52)
 }
 const tex=new T.CanvasTexture(c);tex.colorSpace=T.SRGBColorSpace;return tex
}

function makeRearBoardTex(){
 const c=document.createElement('canvas');c.width=1024;c.height=288
 const x=c.getContext('2d')
 x.fillStyle='#a87f4d';x.fillRect(0,0,1024,288)
 x.fillStyle='#1e3d2c';x.fillRect(14,14,996,260)
 for(let k=0;k<5;k++){
  x.beginPath()
  for(let u=18;u<1006;u++)x.lineTo(u,250+k*5+9*Math.sin(u*.027+k*.37)+4*Math.cos(u*.041))
  x.strokeStyle=['#9ce4e4','#6fc5d7','#649abf','#548fb6','#487ca3'][k];x.lineWidth=4;x.stroke()
 }
 // Decorative border chalk frame
 x.strokeStyle='rgba(255,222,140,0.55)';x.lineWidth=3;x.strokeRect(26,26,972,236)
 x.textAlign='center';x.textBaseline='middle'
 x.fillStyle='#f5d87d';x.font='bold 42px "Microsoft YaHei",sans-serif'
 x.fillText('青春梦想 · 砥砺前行',512,72)
 x.textAlign='left';x.font='bold 20px "Microsoft YaHei",sans-serif'
 for(const [cx,head,col,lines] of [
  [64,'学习园地','#9cd4ff',['本周目标：高效课堂','错题整理 · 每日复盘','互助小组 · 共同进步']],
  [376,'班级公约','#ffb8a8',['按时到校 · 严守纪律','勤学好问 · 尊重师长','保持整洁 · 爱护公物']],
  [690,'光荣榜','#ffe48a',['月考之星 · 进步之星','卫生标兵 · 文明宿舍','志愿服务先进个人']],
 ]){
  x.fillStyle=col;x.fillText(head,cx,132)
  x.strokeStyle=col;x.lineWidth=2;x.beginPath();x.moveTo(cx,148);x.lineTo(cx+230,148);x.stroke()
  x.fillStyle='rgba(240,244,238,0.72)';x.font='16px "Microsoft YaHei",sans-serif'
  lines.forEach((ln,i)=>x.fillText(ln,cx,172+i*24))
  x.font='bold 20px "Microsoft YaHei",sans-serif'
 }
 const tex=new T.CanvasTexture(c);tex.colorSpace=T.SRGBColorSpace;return tex
}

function makeBannerTex(){
 const c=document.createElement('canvas');c.width=1024;c.height=128
 const x=c.getContext('2d')
 x.fillStyle='#edeae2';x.fillRect(0,0,1024,128)
 x.beginPath();x.arc(72,64,34,0,Math.PI*2);x.fillStyle='#fafaf8';x.fill();x.lineWidth=4;x.strokeStyle='#4a4c4e';x.stroke()
 x.strokeStyle='#222';x.lineWidth=3
 x.beginPath();x.moveTo(72,64);x.lineTo(72,42);x.moveTo(72,64);x.lineTo(90,68);x.stroke()
 const leftChars=['崇','德','求','实'],rightChars=['博','学','创','新']
 x.textAlign='center';x.textBaseline='middle';x.font='bold 48px "Microsoft YaHei",sans-serif'
 const drawTile=(cx,ch)=>{
  x.fillStyle='#f8f6f2';x.fillRect(cx-34,26,68,76)
  x.strokeStyle='#d02824';x.lineWidth=3.5;x.strokeRect(cx-32,28,64,72)
  x.fillStyle='#c9221e';x.fillText(ch,cx,66)
 }
 leftChars.forEach((ch,i)=>drawTile(168+i*76,ch))
 rightChars.forEach((ch,i)=>drawTile(656+i*76,ch))
 const fx=458,fy=22,fw=128,fh=84
 x.fillStyle='#de2910';x.fillRect(fx,fy,fw,fh)
 const star=(sx,sy,r,rot)=>{
  x.save();x.translate(sx,sy);x.rotate(rot);x.beginPath()
  for(let i=0;i<10;i++){const a=i*Math.PI/5-Math.PI/2,rr=i%2?r*.38:r;x[i?'lineTo':'moveTo'](Math.cos(a)*rr,Math.sin(a)*rr)}
  x.closePath();x.fillStyle='#ffde00';x.fill();x.restore()
 }
 star(fx+22,fy+24,11,0)
 star(fx+42,fy+12,4,.4);star(fx+49,fy+22,4,.7);star(fx+47,fy+34,4,0);star(fx+40,fy+42,4,-.4)
 const tex=new T.CanvasTexture(c);tex.colorSpace=T.SRGBColorSpace;return tex
}

function corridorFinish(surface){
 const c=document.createElement('canvas'),scale=surface==='rail'?160:320
 c.width=9.6*scale;c.height=3*scale
 const x=c.getContext('2d')
 x.scale(scale,scale)
 if(surface==='floor'){
  x.fillStyle='#999a98';x.fillRect(0,0,9.60,3)
  for(let i=0;i<390000;i++){
   x.fillStyle=i%2?'#27262a54':'#fafafa77'
   x.fillRect(Math.random()*9.60,Math.random()*3,.006,.006)
  }
  x.fillStyle='#615f5b'
  for(const v of [.14,2.73])x.fillRect(0,v,9.60,.13)
  for(const u of [0,4.80])x.fillRect(u,0,.065,3)
  x.fillStyle='#837c7355'
  for(let i=0;i<12;i++)x.fillRect(i*.8,0,.006,3)
  for(let i=1;i<=3;i++)x.fillRect(0,i*.8,9.60,.006)
 }else{
  x.fillStyle='#efefeb';x.fillRect(0,0,9.60,3)
  x.fillStyle='#b0afa9';x.fillRect(0,1.5,9.60,1.5)
  for(let i=0;i<25;i++)for(let j=0;j<4;j++){
   x.fillStyle=j%2?'#fafaf6':'#f6f6f1';x.fillRect(.4*i,1.51+.375*j,.394,.369)
  }
  x.fillStyle='#494846';x.fillRect(0,2.94,9.6,.06)
  if(surface==='wall'){
   for(const u of [1.25,8.35])x.clearRect(u-.67,.10,1.34,3)
   for(const u of [3.25,6.35])x.clearRect(u-.80,.10,1.60,1.99)
   x.textAlign='center';x.fillStyle='#252326';x.font='.155px KaiTi,serif'
   for(const [u,line] of [[2.26,'今朝勤学苦'],[2.02,'明日跃龙门']])
    Array.from(line).forEach((s,i)=>x.fillText(s,u,.47+i*.2+(u<2.15?.20:0)))
   x.fillStyle='#982d2b'
   for(const [i,s] of ['拼搏','努力','奋斗','前进'].entries())x.fillText(s,4.80,.55+.18*i)
   x.fillStyle='#21473e';x.fillRect(4.57,1.21,.46,.18)
   x.fillStyle='white';x.font='.105px sans-serif';x.fillText('出口 →',4.80,1.34)
  }
 }
 const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace;map.anisotropy=4
 return new T.MeshStandardMaterial({map,alphaTest:.5,roughness:surface==='floor'?.38:.45})
}

function makePlaqueAtlas(){
 const c=document.createElement('canvas');c.width=896;c.height=1920
 const x=c.getContext('2d')
 x.textAlign='center';x.textBaseline='middle';x.font='bold 63px KaiTi,serif'
 for(let f=1;f<=6;f++)for(let r=1;r<=7;r++){
  const u=(r-1)*128,v=(f-1)*320
  x.fillStyle='#493726';x.fillRect(u,v,128,320)
  x.fillStyle='#f4deb2';x.fillRect(u+7,v+7,114,306)
  x.fillStyle='#271e17'
  const lines=r===7?['高','三','(9)','班']:[f+'0'+r,'教','室']
  lines.forEach((s,i)=>x.fillText(s,u+64,v+(i+.5)*320/lines.length,108))
 }
 const tex=new T.CanvasTexture(c);tex.colorSpace=T.SRGBColorSpace;return tex
}

function makeSwitchLabelTex(){
 const c=document.createElement('canvas');c.width=256;c.height=128
 const x=c.getContext('2d')
 x.fillStyle='#f2f1eb';x.fillRect(0,0,256,128)
 x.strokeStyle='#cfd2cd';x.lineWidth=4;x.strokeRect(4,4,248,120)
 x.fillStyle='#2a3338';x.font='bold 24px "Microsoft YaHei",sans-serif';x.textAlign='center';x.textBaseline='middle'
 x.fillText('照明',76,26);x.fillText('吊扇',180,26)
 const tex=new T.CanvasTexture(c);tex.colorSpace=T.SRGBColorSpace;return tex
}

function makeCurtainTex(tint='north'){
 const c=document.createElement('canvas');c.width=256;c.height=512
 const x=c.getContext('2d')
 const g=x.createLinearGradient(0,0,256,0)
 const colors=tint==='north'?['#aa9180','#ebd1ba','#fff1dc','#d8baa3']:['#302f39','#585867','#75737e','#484856']
 for(let i=0;i<=24;i++)g.addColorStop(i/24,colors[i%4])
 x.fillStyle=g;x.fillRect(0,0,256,512)
 x.fillStyle='#44383844';x.fillRect(0,479,256,33)
 const tex=new T.CanvasTexture(c);tex.colorSpace=T.SRGBColorSpace;return tex
}

function makeAcFrontTex(display='25°'){
 const c=document.createElement('canvas');c.width=192;c.height=512
 const x=c.getContext('2d')
 x.fillStyle='#f4f4f1';x.fillRect(0,0,192,512)
 x.strokeStyle='#d6d6d0';x.lineWidth=4;x.strokeRect(6,6,180,500)
 // Upper dark louver vent
 x.fillStyle='#2b3036';x.fillRect(28,34,136,128)
 x.fillStyle='#485058'
 for(let y=46;y<154;y+=16)x.fillRect(34,y,124,6)
 // Circular LED display badge
 x.beginPath();x.arc(96,214,28,0,Math.PI*2);x.fillStyle='#252a30';x.fill()
 x.fillStyle='#72e0ff';x.font='bold 18px sans-serif';x.textAlign='center';x.textBaseline='middle'
 if(display)x.fillText(display,96,214)
 // Decorative silver stripe
 x.fillStyle='#c4c8cc';x.fillRect(14,274,164,8)
 // Lower intake grille
 x.fillStyle='#d8dad6'
 for(let y=340;y<486;y+=12)x.fillRect(28,y,136,5)
 const tex=new T.CanvasTexture(c);tex.colorSpace=T.SRGBColorSpace;return tex
}

function deskPrint(subject,color){
 const c=document.createElement('canvas')
 c.width=512;c.height=768
 const ctx=c.getContext('2d')
 ctx.fillStyle='#f8f4e7';ctx.fillRect(0,0,512,768)
 if(subject){
  ctx.fillStyle=color;ctx.fillRect(0,0,512,640)
  ctx.fillStyle='#ffffff20';ctx.fillRect(14,0,6,640)
  ctx.fillStyle='#fff9eb';ctx.font='26px sans-serif';ctx.fillText('普通高中教科书',54,72)
  ctx.font='bold 92px serif';ctx.fillText(subject,54,199)
  ctx.font='30px sans-serif';ctx.fillText('必修 · 第一册',58,258)
  ctx.strokeStyle='#fff3c7';ctx.lineWidth=6
  for(let i=0;i<6;i++){
   ctx.beginPath();ctx.ellipse(306,450,156,64,i*Math.PI/6,0,Math.PI*2);ctx.stroke()
  }
  ctx.fillStyle='#0003';ctx.fillRect(0,585,512,55)
  ctx.fillStyle=color;ctx.fillRect(0,640,512,12);ctx.fillRect(0,753,512,15)
  ctx.fillStyle='#b9ad96';for(let y=663;y<752;y+=13)ctx.fillRect(0,y,512,3)
 }else{
  ctx.fillStyle='#d2c9b9';ctx.fillRect(252,0,8,640)
  for(const x of [20,276]){
   ctx.fillStyle='#345778';ctx.font='bold 23px serif'
   ctx.fillText(x===20?'函数与图象':'课堂练习',x,51)
   for(let i=0;i<19;i++){
    ctx.fillStyle=i%5?'#9d9b91':'#566582'
    ctx.fillRect(x,78+i*28,i%5?210:145,3)
   }
  }
  ctx.fillStyle='#f8f4e7';ctx.fillRect(35,225,180,124)
  ctx.strokeStyle='#345778';ctx.lineWidth=3;ctx.beginPath()
  ctx.moveTo(40,297);ctx.lineTo(206,297);ctx.moveTo(120,229);ctx.lineTo(120,348)
  ctx.moveTo(54,237);ctx.quadraticCurveTo(120,438,186,237);ctx.stroke()
 }
 const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace;map.anisotropy=8
 const geo=boxGeo(subject?.181:.30,1,subject?.252:.242)
 const uv=geo.attributes.uv
 for(let i=0;i<uv.count;i++){
  const v=uv.getY(i)
  uv.setY(i,i>=8&&i<12?1/6+v*5/6:.002+v*.162)
  if(subject&&i>=4&&i<8)uv.setY(i,.86+v*.02)
 }
 geo.rotateY(-Math.PI/2)
 return {geo,mat:new T.MeshLambertMaterial({map})}
}

function makeWindowTex(){
 const c=document.createElement('canvas');c.width=512;c.height=320
 const x=c.getContext('2d')
 // Subtle sky-tinted glass base with diagonal specular reflection sheen.
 const g=x.createLinearGradient(0,0,512,320)
 g.addColorStop(0,'rgba(190,220,238,0.28)')
 g.addColorStop(.36,'rgba(242,250,255,0.40)')
 g.addColorStop(.48,'rgba(182,214,232,0.22)')
 g.addColorStop(1,'rgba(196,222,238,0.28)')
 x.fillStyle=g;x.fillRect(0,0,512,320)
 x.fillStyle='#b3afa6'
 for(const u of [0,252,504])x.fillRect(u,0,9,320)
 for(const v of [0,101,312])x.fillRect(0,v,512,8)
 x.strokeStyle='#686764';x.lineWidth=2
 for(const u of [8,260]){x.strokeRect(u,8,244,93);x.strokeRect(u,109,244,203)}
 x.fillStyle='#53524e';x.fillRect(242,192,7,23)
 const tex=new T.CanvasTexture(c);tex.colorSpace=T.SRGBColorSpace;return tex
}

function makeTransomTex(){
 const c=document.createElement('canvas');c.width=384;c.height=192
 const x=c.getContext('2d')
 // Dark glazed interior backing with subtle glass sheen (Fig 4).
 const g=x.createLinearGradient(0,0,384,192)
 g.addColorStop(0,'rgba(24,30,34,0.82)')
 g.addColorStop(.45,'rgba(44,54,60,0.74)')
 g.addColorStop(1,'rgba(20,25,28,0.86)')
 x.fillStyle=g;x.fillRect(0,0,384,192)
 // Lower horizontal grille band + upper 65% dense 45-degree diamond security lattice (菱形防盗窗花).
 const splitY=128
 x.save()
 x.beginPath();x.rect(12,12,360,splitY-12);x.clip()
 const drawLattice=(color,lw,ox=0,oy=0)=>{
  x.strokeStyle=color;x.lineWidth=lw;x.beginPath()
  for(let u=-160;u<=544;u+=28){
   x.moveTo(u+ox,12+oy);x.lineTo(u+116+ox,splitY+oy)
   x.moveTo(u+ox,splitY+oy);x.lineTo(u+116+ox,12+oy)
  }
  x.stroke()
 }
 drawLattice('#443c34',5.5,1,1)
 drawLattice('#827668',3.0,0,0)
 x.restore()
 // Lower band horizontal rail + vertical bars.
 x.fillStyle='#443c34';x.fillRect(12,splitY-3,360,7)
 x.fillStyle='#726658';x.fillRect(12,splitY-2,360,4)
 x.strokeStyle='#443c34';x.lineWidth=4.5;x.beginPath()
 for(let u=28;u<372;u+=28){x.moveTo(u+1,splitY);x.lineTo(u+1,180)}
 x.stroke()
 x.strokeStyle='#827668';x.lineWidth=2.5;x.beginPath()
 for(let u=28;u<372;u+=28){x.moveTo(u,splitY);x.lineTo(u,180)}
 x.moveTo(12,154);x.lineTo(372,154);x.stroke()
 // Recessed dark-taupe outer frame.
 x.fillStyle='#5a5045'
 x.fillRect(0,0,384,12);x.fillRect(0,180,384,12)
 x.fillRect(0,0,12,192);x.fillRect(372,0,12,192)
 x.strokeStyle='#3d352d';x.lineWidth=2;x.strokeRect(12,12,360,168)
 const tex=new T.CanvasTexture(c);tex.colorSpace=T.SRGBColorSpace;return tex
}

function makeDoorLeafTex(){
 const c=document.createElement('canvas');c.width=256;c.height=512
 const x=c.getContext('2d')
 x.fillStyle='#9e917e';x.fillRect(0,0,256,512)
 // Subtle vertical wood / matte painted-steel grain streaks.
 for(let i=0;i<256;i+=2){
  const v=((Math.sin(i*1.73)*43758.5)%1+1)%1
  x.fillStyle=v>.5?`rgba(255,248,236,${(v-.5)*.08})`:`rgba(52,44,36,${(.5-v)*.10})`
  x.fillRect(i,0,2,512)
 }
 // Subtle horizontal stile/rail groove lines.
 x.strokeStyle='rgba(70,60,48,0.28)';x.lineWidth=2
 x.strokeRect(20,24,216,464)
 x.beginPath();x.moveTo(20,270);x.lineTo(236,270);x.stroke()
 // Lower kick-zone scuff darkening.
 const kick=x.createLinearGradient(0,410,0,512)
 kick.addColorStop(0,'rgba(48,40,32,0)')
 kick.addColorStop(1,'rgba(42,35,28,0.28)')
 x.fillStyle=kick;x.fillRect(0,410,256,102)
 const tex=new T.CanvasTexture(c);tex.colorSpace=T.SRGBColorSpace;return tex
}

function boxGeo(w,h,d,tx=0,ty=0,tz=0){
 const g=new T.BoxGeometry(w,h,d)
 g.translate(tx,ty,tz)
 return g
}

function colorGeo(g,hex){
 const out=g.index?g.toNonIndexed():g.clone()
 if(out.attributes.uv)out.deleteAttribute('uv')
 const c=new T.Color(hex),n=out.attributes.position.count
 const arr=new Float32Array(n*3)
 for(let i=0;i<n;i++){arr[i*3]=c.r;arr[i*3+1]=c.g;arr[i*3+2]=c.b}
 out.setAttribute('color',new T.BufferAttribute(arr,3))
 return out
}

// Local origin at the stool, facing the blackboard (+X).
function studyStudent(pose,choice){
 const {shirt,shoulder,sleeve,pants}=uniforms[choice],summer=choice==='summer'
 const parts=[],sleep=pose==='nap',standing=pose==='stand',desk=pose==='desk'
 const white=0xf6f4ea,skin=0xffc499
 const ball=(c,x,y,z,w,h,d,a=0)=>parts.push(colorGeo(new T.SphereGeometry(1,10,7).scale(w,h,d).rotateZ(a).translate(x,y,z),c))
 const limb=(c,a,b,r)=>{
  const start=new T.Vector3(...a),v=new T.Vector3(...b).sub(start),mid=start.addScaledVector(v,.5)
  const g=new T.SphereGeometry(1,8,6).scale(r,v.length()/2+r*.48,r)
  g.applyQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),v.normalize()))
  parts.push(colorGeo(g.translate(...mid),c))
 }
 const hip=standing?.9:.52,sx=sleep?.245:desk?.13:.045,sy=hip+(sleep?.33:.45)
 const hx=sx+(sleep?.16:desk?.10:.055),hy=sy+(sleep?.115:.196)
 ball(pants,0,hip,0,.13,.1,.174)
 const length=Math.hypot(sx,sy-hip),lean=Math.atan2(-sx,sy-hip)
 const rings=[ [.17,-.045],[.178,.01],[.157,.12],[.177,length-.129],[.19,length-.043],[.183,length-.015],[.134,length+.013],[.077,length+.035] ]
 const torso=new T.LatheGeometry(rings.map(([r,y])=>new T.Vector2(r,y)),24).scale(.67,1,1)
 parts.push(colorGeo(torso.rotateZ(lean).translate(0,hip,0),shirt))
 limb(skin,[sx,sy,0],[hx,hy,0],.055)
 ball(shoulder,sx,sy+.014,0,.086,summer?.033:.055,.096,lean)
 if(!summer){
  const zip=boxGeo(.008,length-.04,.009,.115,length/2-.01,0)
  parts.push(colorGeo(zip.rotateZ(lean).translate(0,hip,0),white))
 }
 const {head,tail}=studentHead(desk||standing,standing?1:0,null,sleep)
 if(desk)tail.rotation.x=.78
 head.position.set(hx,hy,0)
 head.rotation.set(0,-Math.PI/2,sleep?-1.42:desk?-.78:-.39,'ZYX')
 head.updateMatrixWorld()
 head.traverse(o=>{
  if(!o.isMesh)return
  const g=o.geometry.type==='SphereGeometry'&&o.geometry.parameters.widthSegments===24
   ?new T.SphereGeometry(1,10,7):o.geometry.clone()
  parts.push(colorGeo(g.applyMatrix4(o.matrixWorld),o.material.color))
 })
 for(const side of [-1,1]){
  const z=side*.092,knee=[standing?0:.29,.485,z]
  limb(pants,[0,hip,z],knee,.084)
  limb(pants,knee,[standing?-.025:.245,.105,z],.072)
  ball(white,standing?.016:.29,.063,z,.13,.062,.069)
  limb(shoulder,[sx,sy-.006,side*.091],[sx,sy-.049,side*.169],.046)
  if(summer&&!sleep)ball(white,sx+.067,sy-.013,side*.057,.017,.045,.033,.52)
  const elbow=[sleep?.27:.185,desk||sleep?.8:hip+.296,side*.21]
  const hand=sleep?[.344,.795,-side*.135]:desk?[.44,.78,side*.159]:[.357,hip+.437,side*.157]
  limb(shoulder,[sx,sy-.029,side*.157],elbow,summer?.066:.073)
  const cuff=hand.map((v,i)=>v+(elbow[i]-v)*.14)
  limb(summer?skin:sleeve,elbow,summer?hand:cuff,summer?.045:.055)
  if(!summer)ball(shoulder,...cuff,.049,.05,.05)
  ball(skin,...hand,.046,.03,.025)
  const [px,py,pz]=hand
  if(sleep)continue
  ball(skin,px-.017,py+.02,pz-side*.018,.025,.014,.015)
  for(let i=0;i<4;i++)ball(skin,px+.032,py+.021-i*.013,pz-side*.012,.024,.007,.011)
  const page=(c,x,y,w,h,d)=>{
   const g=boxGeo(w,h,d,x,y,side*.077).rotateX(-side*.1).rotateZ(desk?0:1.03)
   parts.push(colorGeo(g.translate(.39,desk?.77:hip+.46,0),c))
  }
  page(desk?0x277e84:0xb74d3b,0,0,.221,.012,.154)
  page(0xfff8df,0,.013,.212,.016,.148)
  for(let i=0;i<5;i++)page(0x7a8790,.065-i*.024,.022,.004,.002,.11)
 }
 return mergeGeometries(parts)
}

export function buildClassrooms(scene,rooms,wardrobe=[]){
 if(!rooms||!rooms.length)return {update(){},setTheme(){},hitsFurniture(){return false},room302:null}
 const fixedLeftMat=new T.MeshLambertMaterial({map:makeFixedLeftTex()})
 const fixedRightMat=new T.MeshLambertMaterial({map:makeFixedRightTex()})
 const slideLeftMat=new T.MeshLambertMaterial({map:makeSlideLeftTex()})
 const slideRightMat=new T.MeshLambertMaterial({map:makeSlideRightTex()})
 const mmTex1=makeMultimediaTex(1),mmTex2=makeMultimediaTex(2),mmTex0=makeMultimediaTex(0)
 const mmScreenMat=new T.MeshStandardMaterial({map:mmTex1,roughness:.22,metalness:.06,emissive:0x101c2c,emissiveIntensity:.45})
 const trackAlumMat=new T.MeshLambertMaterial({color:0xb69564})
 const trackGrooveMat=new T.MeshLambertMaterial({color:0x26292e})
 const handleMat=new T.MeshLambertMaterial({color:0xc8cdd2})
 const rearWallG=new T.PlaneGeometry(9.6,2.4)
 const rearBbMat=new T.MeshLambertMaterial({map:makeRearWallTex(),alphaTest:.45})
 const bannerMat=new T.MeshLambertMaterial({map:makeBannerTex()})
 const plaqueMat=new T.MeshLambertMaterial({map:makePlaqueAtlas()})
 const wallFinish=corridorFinish('wall'),floorFinish=corridorFinish('floor'),railFinish=corridorFinish('rail')
 const parapet=new T.PlaneGeometry(11.522,.98)
 const uvRail=parapet.attributes.uv
 for(let i=0;i<uvRail.count;i++)uvRail.setXY(i,uvRail.getX(i),uvRail.getY(i)*.316)
 const shelfParts=[0,.39,.78,1.17,1.56].map(y=>colorGeo(boxGeo(.41,.032,1.35,0,y,0),0xb29474))
 for(const z of [-.66,0,.66])shelfParts.push(colorGeo(boxGeo(.41,1.56,.03,0,.78,z),0x98826d))
 for(let i=0;i<8;i++){
  const h=.11+(i*7%5)*.045,y=Math.floor(i/2)*.39+.02,z=i%2?.32:-.32
  shelfParts.push(colorGeo(boxGeo(.32,h,.51,0,y+h/2,z),0xf2ead9),
   colorGeo(boxGeo(.33,.018,.52,0,y+h,z),[0x7794ac,0x8bafa4,0xc58b78][i%3]))
 }
 const shelfG=mergeGeometries(shelfParts)
 const northCurtainMat=new T.MeshLambertMaterial({map:makeCurtainTex('north'),side:T.DoubleSide})
 const southCurtainMat=new T.MeshLambertMaterial({map:makeCurtainTex('south'),side:T.DoubleSide})
 const acFrontMat=new T.MeshLambertMaterial({map:makeAcFrontTex()})
 const winPaneMat=new T.MeshBasicMaterial({map:makeWindowTex(),transparent:true,side:T.DoubleSide,depthWrite:false})
 const transomMat=new T.MeshBasicMaterial({map:makeTransomTex(),transparent:true,side:T.DoubleSide,depthWrite:false})

 const ledMat=new T.MeshBasicMaterial({color:0xfff9ea})
 const ledFrameMat=new T.MeshLambertMaterial({color:0xd7b78c})
 const metalMat=new T.MeshLambertMaterial({color:0x8e959c})
 const rodMat=new T.MeshLambertMaterial({color:0xc4c8cc})
 const darkMat=new T.MeshLambertMaterial({color:0x23262a})
 const furnVCMat=new T.MeshLambertMaterial({vertexColors:true})

 const sideStandMat=new T.MeshLambertMaterial({color:0xb58958})
 const acMat=new T.MeshLambertMaterial({color:0xf2f2ef})
 const fanMat=new T.MeshLambertMaterial({color:0xd4d3cc})
 const covers=[['数学','#315984'],['语文','#ac5044'],['英语','#327a74'],['物理','#595184']].map(([name,color])=>deskPrint(name,color))
 const workbook=deskPrint()
 const plantMat=new T.MeshLambertMaterial({color:0x3f7841})
 const whiteTrimMat=new T.MeshLambertMaterial({color:0xf0efe9})

 // Merged vertex-colored desk & stool geometries (1 draw call each instead of 3–4!).
 const deskMetalG=mergeGeometries([
  boxGeo(.036,.72,.036,-.19,.36,-.24),boxGeo(.036,.72,.036,.19,.36,-.24),
  boxGeo(.036,.72,.036,-.19,.36,.24),boxGeo(.036,.72,.036,.19,.36,.24),
  boxGeo(.40,.032,.036,0,.02,-.24),boxGeo(.40,.032,.036,0,.02,.24),
  boxGeo(.38,.16,.50,0,.62,0),boxGeo(.024,.34,.52,.19,.52,0),
 ])
 const bookBoxG=boxGeo(.36,.13,.46,-.02,.62,0)
 const deskTopG=boxGeo(.46,.026,.58,0,.73,0)
 const deskRimG=boxGeo(.485,.030,.605,0,.726,0)
 const deskBodyG=mergeGeometries([
  colorGeo(deskMetalG,0x8e959c),
  colorGeo(bookBoxG,0xd8d0be),
  colorGeo(deskRimG,0x597cde),
  colorGeo(deskTopG,0xffe6a9),
  colorGeo(boxGeo(.018,.004,.16,.185,.745,0),0x486ecf),
  colorGeo(boxGeo(.065,.004,.06,.17,.745,.23),0x486ecf),
 ])
 const stoolMetalG=mergeGeometries([
  boxGeo(.03,.43,.03,-.12,.215,-.13),boxGeo(.03,.43,.03,.12,.215,-.13),
  boxGeo(.03,.43,.03,-.12,.215,.13),boxGeo(.03,.43,.03,.12,.215,.13),
  boxGeo(.25,.026,.026,0,.11,-.13),boxGeo(.25,.026,.026,0,.11,.13),
  boxGeo(.026,.026,.27,-.12,.11,0),boxGeo(.026,.026,.27,.12,.11,0),
 ])
 const stoolTopG=boxGeo(.30,.024,.32,0,.44,0)
 const stoolRimG=boxGeo(.322,.022,.342,0,.436,0)
 const stoolBodyG=mergeGeometries([
  colorGeo(stoolMetalG,0x8e959c),
  colorGeo(stoolRimG,0x2b72c6),
  colorGeo(stoolTopG,0xe2cfa9),
 ])
 // 3-fold pleated curtain wing geometry
 const curtainWingG=mergeGeometries([
  boxGeo(.16,2.08,.04,-.15,0,0),
  boxGeo(.16,2.08,.04,0,0,.05),
  boxGeo(.16,2.08,.04,.15,0,0),
 ])
 const rodG=new T.CylinderGeometry(.016,.016,3.30,6);rodG.rotateZ(Math.PI/2)
 const fanBladeG=mergeGeometries([
  boxGeo(.06,.26,.06,0,-.13,0),
  boxGeo(.60,.018,.11,.30,-.26,0),
  ...[-1,1].map(s=>{const bg=boxGeo(.60,.018,.11,.30,-.26,0);bg.rotateY(s*Math.PI*2/3);return bg}),
 ])
 const ledBoxG=boxGeo(.26,.06,1.12)
 const ledRimG=boxGeo(.32,.07,1.18,0,.015,0)
 const acG=boxGeo(.48,1.76,.38)
 const sideStandG=mergeGeometries([
  boxGeo(.50,.72,.56,0,.36,0),
  boxGeo(.56,.04,.62,0,.74,0),
 ])
 const lecternG=mergeGeometries([
  colorGeo(boxGeo(.56,1.02,.96,0,.51,0),0xd1cdc2),
  colorGeo(boxGeo(.66,.05,1.08,0,1.04,0),0xaf6539),
  colorGeo(boxGeo(.58,.018,1,0,1.07,0),0xe0dacf),
  colorGeo(boxGeo(.08,.28,.40,.20,1.20,0),0x656669),
 ])
 const ring=(r,h,y,c)=>colorGeo(new T.CylinderGeometry(r,r,h,16).translate(0,y,0),c)
 const bottleG=mergeGeometries([
  ring(.039,.171,.09,0xfafafa),ring(.04,.012,.006,0x646974),
  ring(.036,.012,.179,0xc1cad0),ring(.032,.012,.19,0x424956),
  ring(.037,.034,.211,0x656b77),ring(.033,.005,.23,0xd5dbe1),
  colorGeo(boxGeo(.016,.022,.006,0,.203,.036),0xffffff),
  colorGeo(boxGeo(.018,.008,.002,0,.121,.039),0x525666)
 ])
 const penG=mergeGeometries([
  colorGeo(boxGeo(.009,.009,.14),0x263953),
  colorGeo(boxGeo(.01,.01,.025,0,0,.052),0x5779a4),
  colorGeo(boxGeo(.006,.006,.012,0,0,-.076),0xbbafa1)
 ])
 const pouch=(w,h,d,r,y,z,c)=>colorGeo(new RoundedBoxGeometry(w,h,d,1,r).translate(0,y,z),c)
 const bagG=mergeGeometries([
  pouch(.25,.34,.125,.052,0,0,0xdddddd),
  pouch(.243,.31,.045,.022,-.009,-.047,0x53545a),
  pouch(.236,.299,.045,.022,-.009,-.054,0xffffff),
  pouch(.206,.144,.059,.029,-.071,-.083,0xb4b8be),
  colorGeo(boxGeo(.174,.009,.005,0,-.039,-.113),0x383842),
  colorGeo(boxGeo(.012,.032,.008,.061,-.052,-.117),0xffffff),
  colorGeo(boxGeo(.065,.026,.007,0,.066,-.08),0xffffff),
  colorGeo(boxGeo(.018,.018,.115,0,.193,.045),0x757a82),
  colorGeo(boxGeo(.018,.034,.018,0,.205,-.013),0x757a82),
  colorGeo(new T.TorusGeometry(.045,.01,5,12).translate(0,.171,0),0x454452)
 ])
 const speakerG=boxGeo(.22,.34,.20)
 const potG=new T.CylinderGeometry(.10,.075,.22,8)
 const bushG=mergeGeometries([
  new T.IcosahedronGeometry(.14,0),
  new T.IcosahedronGeometry(.11,0).translate(.09,.05,.07),
  new T.IcosahedronGeometry(.10,0).translate(-.08,.06,-.06),
 ])
 const cardG=mergeGeometries([
  colorGeo(boxGeo(.43,.46,.048),0x797773),
  colorGeo(boxGeo(.39,.36,.014,0,.024,.03),0x252831),
  colorGeo(boxGeo(.035,.008,.01,.14,-.19,.03),0x80d09a),
 ])
 const switchG=boxGeo(.03,.13,.36)
 const ctrlBoxG=boxGeo(.09,.30,.24)
 // Enlarged 6.20m × 1.56m 3D double-track sliding blackboard + recessed 86" multimedia screen (local -X faces room).
 const bbOuterFrameG=mergeGeometries([
  boxGeo(.13,.068,6.28,-.065,.805,0),
  boxGeo(.16,.056,6.32,-.08,-.80,0),
  boxGeo(.018,.028,6.32,-.152,-.77,0),
  boxGeo(.13,1.66,.065,-.065,0,-3.11),
  boxGeo(.13,1.66,.065,-.065,0,3.11),
 ])
 const bbTrackDarkG=mergeGeometries([
  boxGeo(.015,1.54,6.16,-.012,0,0),
  boxGeo(.014,.016,6.16,-.045,.768,0),
  boxGeo(.014,.016,6.16,-.098,.768,0),
  boxGeo(.014,.016,6.16,-.045,-.768,0),
  boxGeo(.014,.016,6.16,-.098,-.768,0),
  boxGeo(.048,1.40,2.22,-.042,0,0),
 ])
 const bbSlideFrame=(zc,w)=>mergeGeometries([
  boxGeo(.024,1.46,w,-.094,0,zc),
  boxGeo(.032,.034,w,-.102,.713,zc),
  boxGeo(.032,.034,w,-.102,-.713,zc),
  boxGeo(.032,1.46,.034,-.102,0,zc-w/2+.017),
  boxGeo(.032,1.46,.034,-.102,0,zc+w/2-.017),
 ])
 const bbSlideTrimG=mergeGeometries([bbSlideFrame(-1.84,1.44),bbSlideFrame(2.04,1.82)])
 const bbHandleG=mergeGeometries([
  boxGeo(.014,.34,.022,-.118,0,-1.16),
  boxGeo(.014,.34,.022,-.118,0,1.17),
  boxGeo(.016,.024,.06,-.104,.745,-2.48),
  boxGeo(.016,.024,.06,-.104,.745,-1.20),
  boxGeo(.016,.024,.06,-.104,.745,1.22),
  boxGeo(.016,.024,.06,-.104,.745,2.86),
  boxGeo(.016,.024,.06,-.104,-.745,-2.48),
  boxGeo(.016,.024,.06,-.104,-.745,-1.20),
  boxGeo(.016,.024,.06,-.104,-.745,1.22),
  boxGeo(.016,.024,.06,-.104,-.745,2.86),
 ])
 const bbFace=(w,h,tx,ty,tz)=>{const g=new T.PlaneGeometry(w,h);g.rotateY(-Math.PI/2);g.translate(tx,ty,tz);return g}
 const mmScreenG=bbFace(2.10,1.28,-.068,.02,0)
 const fixedLeftG=bbFace(1.94,1.46,-.028,0,-2.08)
 const fixedRightG=bbFace(1.94,1.46,-.028,0,2.08)
 const slideLeftG=bbFace(1.37,1.39,-.113,0,-1.84)
 const slideRightG=bbFace(1.75,1.39,-.113,0,2.04)
 const bannerFaceG=bbFace(5.80,.44,-.015,0,0)
 const bbLampG=mergeGeometries([
  boxGeo(.09,.05,1.25),
  boxGeo(.02,.22,.02,0,.12,-.45),
  boxGeo(.02,.22,.02,0,.12,.45),
 ])

 const byBld=new Map()
 for(const rm of rooms){
  const k=rm[0]
  if(!byBld.has(k))byBld.set(k,[])
  byBld.get(k).push(rm)
 }
 const buildingGroups=[],floorGroups=[],roomCenters=[],roomColliders=[]
 const dummy=new T.Object3D()
 let room302=null,rm302Ctx=null

 const addInst=(parent,geo,mat,list,fn)=>{
  if(!list.length)return null
  const im=new T.InstancedMesh(geo,mat,list.length)
  list.forEach((item,i)=>fn(im,i,item))
  im.instanceMatrix.needsUpdate=true
  if(im.instanceColor)im.instanceColor.needsUpdate=true
  parent.add(im);return im
 }
 const put=(im,i,x,y,z,ry=0,sx=1,sy=1,sz=1)=>{dummy.position.set(x,y,z);dummy.rotation.set(0,ry,0);dummy.scale.set(sx,sy,sz);dummy.updateMatrix();im.setMatrixAt(i,dummy.matrix)}

 const slope=1.5/103.8
 const doorGap=(rc,x)=>Math.min(Math.abs(x-rc.doorBackX),Math.abs(x-rc.doorFrontX))
 const inStorey=(rc,y)=>y>=rc.baseY-.35&&y<rc.baseY+3.15
 const classmates=[]
 // Share each outfit across all room batches, without moving students on a season change.
 const poses=['hold','desk','nap','stand'].map(name=>{
  const models={autumn:studyStudent(name,'autumn')},meshes=[]
  wardrobe.push(choice=>{
   const geo=models[choice]??=studyStudent(name,choice)
   for(const mesh of meshes)mesh.geometry=geo
  })
  return [name,models.autumn,meshes]
 })
 for(const [bk,list] of byBld){
  const talkRooms=new Set()
  for(const level of new Set(list.map(r=>r[1]))){
   const options=list.filter(r=>r[1]===level&&!(bk==='TEACH_W2'&&level===3&&r[2]===2))
   talkRooms.add(options[Math.floor(Math.random()*options.length)])
  }
  const bBox=new T.Box3()
  const winGroup=new T.Group(),mid=new T.Group()
  const boards=[],banners=[],bbLamps=[],speakers=[],switches=[],ctrlBoxes=[],cards=[],facades=[],rods=[],nCurtains=[],sCurtains=[],leds=[],sWins=[],nWins=[],transoms=[]
  const byFloor=new Map()

  for(const rm of list){
   const [,floor,idx,x0,x1,ysIn,ynIn,zf,doorFrontX,ysFront,hasNorthWin]=rm
   const baseY=floor===1?.30:zf
   const zS=-ysIn,zN=-ynIn,zMid=(zS+zN)/2,roomD=zS-zN,roomW=x1-x0
   const is302=(bk==='TEACH_W2'&&floor===3&&idx===2)
   bBox.expandByPoint(new T.Vector3(x0,baseY,zN)).expandByPoint(new T.Vector3(x1,baseY+3.4,zS))
   roomCenters.push({x:(x0+x1)/2,y:baseY+2.45,z:zMid,x0,x1,zN,zS,baseY,is302})
   const rcBoxes=[]
   // Avoid submitting the desks of the entire corridor for one visible room.
   const batch=is302?'302':floor+'-'+Math.floor((idx-1)/2)
   if(!byFloor.has(batch))byFloor.set(batch,{bounds:new T.Box3(),midY:baseY+1.7,desks:[],stools:[],study:{hold:[],desk:[],nap:[],stand:[]},books:covers.map(()=>[]),pens:[],papers:[],bottles:[],bags:[],fans:[],acs:[],acFronts:[],lecterns:[],stands:[],pots:[],shelves:[]})
   const fl=byFloor.get(batch)
   fl.bounds.expandByPoint(new T.Vector3(x0,baseY,zN)).expandByPoint(new T.Vector3(x1,baseY+3.4,zS))

   // Front wall enlarged 6.2m 3D sliding blackboard + recessed multimedia screen + motto banner + speakers.
   const fx=x1-.174,boardZ=zMid-.28
   if(!is302){
    boards.push([fx,baseY+1.81,boardZ])
    bbLamps.push([fx-.55,zf+2.98,boardZ-1.55],[fx-.55,zf+2.98,boardZ+1.55])
    switches.push([fx-.02,baseY+1.32,boardZ+3.44])
   }
   banners.push([fx,baseY+2.88,boardZ])
   speakers.push([fx-.11,baseY+2.82,boardZ-3.48],[fx-.11,baseY+2.82,boardZ+3.48])
   ctrlBoxes.push([fx-.04,baseY+1.72,boardZ-3.46])

   // Rear classroom blackboard (黑板报) on west interior wall facing +X.
   const rb=new T.Mesh(rearWallG,rearBbMat)
   fl.shelves.push([x0+.37,baseY,zMid-3.23])
   rcBoxes.push(new T.Box3(new T.Vector3(x0+.15,baseY,zMid-3.92),new T.Vector3(x0+.59,baseY+1.6,zMid-2.54)))
   rb.position.set(x0+.20,zf+1.85,zMid);rb.rotation.y=Math.PI/2;mid.add(rb)

   const wallZ=x=>-ysFront-slope*(x-doorFrontX)
   const center=(x0+x1)/2
   facades.push([center,baseY,wallZ(center),zf,idx===1?.50:0])
   const pqG=new T.PlaneGeometry(.22,.55)
   const uv=pqG.attributes.uv
   for(let i=0;i<uv.count;i++)uv.setXY(i,((is302?6:idx-1)+uv.getX(i))/7,1-floor/6+uv.getY(i)/6)
   const pq=new T.Mesh(pqG,plaqueMat)
   pq.position.set(doorFrontX-.84,zf+1.99,wallZ(doorFrontX-.84)+.18)
   pq.rotation.y=slope;mid.add(pq)
   cards.push([doorFrontX+.90,zf+1.46,wallZ(doorFrontX+.90)+.18])

   // Standing white AC + potted plant + wooden side stand (front-left corner).
   fl.acs.push([x1-.48,baseY+.88,zN+.48])
   if(!is302)fl.acFronts.push([x1-.725,baseY+.88,zN+.48])
   fl.pots.push([x1-.48,baseY+1.88,zN+.48])
   rcBoxes.push(new T.Box3(new T.Vector3(x1-.78,baseY,zN+.20),new T.Vector3(x1-.16,baseY+1.80,zN+.76)))
   fl.stands.push([x1-.52,baseY,zN+1.26])
   rcBoxes.push(new T.Box3(new T.Vector3(x1-.80,baseY,zN+.95),new T.Vector3(x1-.24,baseY+.78,zN+1.56)))

   // Teacher's wooden lectern centered on the 75% raised 0.18m podium.
   const lx=x1-1.44,lz=boardZ
   fl.lecterns.push([lx,baseY+.18,lz])
   rcBoxes.push(new T.Box3(new T.Vector3(lx-.30,baseY+.18,lz-.50),new T.Vector3(lx+.30,baseY+1.25,lz+.50)))

   // 2x3 LED lights + 3 spinning ceiling fans (302 mounts its own interactive lights & fans).
   if(!is302){
    for(const xf of [.28,.55,.80])for(const zf2 of [.30,.70])leds.push([x0+roomW*xf,zf+3.08,zN+roomD*zf2])
    for(const xf of [.28,.54,.78])fl.fans.push([x0+roomW*xf,zf+3.14,zMid])
   }

   // North exterior windows + curtain rods + curtains.
   const doorBackX=x0+(x1-doorFrontX)
   const cMidX=(doorBackX+doorFrontX)/2
   if(hasNorthWin){
    for(const offset of [-3.15,0,3.15]){
     const wx=center+offset*1.2
     nWins.push([wx,zf+1.92,zN-.22])
     rods.push([wx,baseY+2.94,zN+.07,0])
     if(!is302)for(const s of [-1,1])nCurtains.push([wx+s*.864,zf+1.88,zN+.10])
    }
   }
   for(const sWx of [cMidX-1.86,cMidX+1.86]){
    const wz=-(ysFront+slope*(sWx-doorFrontX))+.03
    sWins.push([sWx,zf+1.925,wz+.05])
    rods.push([sWx,baseY+2.92,wz-.11,slope])
    if(!is302)for(const s of [-1,1]){
     const width=.35+((idx+floor+(sWx<cMidX?1:0))%3)*.21
     const offset=s*(1.04-width/2)
     sCurtains.push([sWx+offset,zf+1.90,wz-.32-slope*offset,width])
    }
   }
   for(const dX of [doorBackX,doorFrontX]){
    const dz=-(ysFront+slope*(dX-doorFrontX))+.01
    transoms.push([dX,zf+(floor===1?2.74:2.645),dz,floor===1?.32:.51])
   }

   // Build exclusive interactive rig for TEACH_W2 302 (九班).
   if(is302){
    const g302=new T.Group(),pickables=[]
    const tag302=(obj,id)=>{obj.traverse(o=>{if(o.isMesh){o.userData.room302=id;pickables.push(o)}});return obj}
    const doorWoodMat=new T.MeshLambertMaterial({map:makeDoorLeafTex()})
    const doorFrameMat=new T.MeshLambertMaterial({color:0x6e6357})
    const doorIronMat=new T.MeshLambertMaterial({color:0x343a40})
    const doorGlassMat=new T.MeshBasicMaterial({color:0x4a6270,transparent:true,opacity:.55,side:T.DoubleSide})
    const zDoorFront=-ysFront+.02
    const zDoorBack=-(ysFront+slope*(doorBackX-doorFrontX))+.02
    const makeDoorLeaf=(pivotX,pivotZ,dir,id)=>{
     const pivot=new T.Group();pivot.position.set(pivotX,baseY,pivotZ)
     const leaf=new T.Mesh(new T.BoxGeometry(1.488,2.32,.052),doorWoodMat)
     leaf.position.set(dir*.744,1.16,0);pivot.add(leaf)
     // Viewing glass pane + dark-taupe 4-sided rim + 3 iron hinges + escutcheon & lever handles on both faces.
     const pane=new T.Mesh(new T.PlaneGeometry(.30,.38),doorGlassMat)
     pane.position.set(dir*.78,1.52,.033);pivot.add(pane)
     const paneB=pane.clone();paneB.position.z=-.033;pivot.add(paneB)
     const frameM=new T.Mesh(new T.BoxGeometry(.36,.44,.058),doorFrameMat)
     frameM.position.set(dir*.78,1.52,0);pivot.add(frameM)
     for(const hy of [.34,1.16,1.98]){
      const hg=new T.Mesh(new T.BoxGeometry(.045,.10,.066),doorIronMat)
      hg.position.set(dir*.025,hy,0);pivot.add(hg)
     }
     const esc=new T.Mesh(new T.BoxGeometry(.048,.20,.064),doorIronMat)
     esc.position.set(dir*1.32,.96,0);pivot.add(esc)
     for(const sz of [-1,1]){
      const hBar=new T.Mesh(new T.BoxGeometry(.13,.028,.045),doorIronMat)
      hBar.position.set(dir*1.26,1.01,sz*.048);pivot.add(hBar)
     }
     tag302(pivot,id);g302.add(pivot);return pivot
    }
    const frontDoorPivot=makeDoorLeaf(doorFrontX+.744,zDoorFront,-1,'frontDoor')
    const backDoorPivot=makeDoorLeaf(doorBackX-.744,zDoorBack,1,'backDoor')

    // Wall switch panel mounted on the interior south wall to the LEFT of the front door (when entering, facing -Z).
    const swGroup=new T.Group()
    swGroup.position.set(doorFrontX-.90,baseY+1.32,zDoorFront-.24)
    swGroup.rotation.y=slope
    const swPlate=new T.Mesh(new T.BoxGeometry(.36,.18,.04),new T.MeshLambertMaterial({map:makeSwitchLabelTex()}))
    swGroup.add(swPlate)
    const rockerMatL=new T.MeshStandardMaterial({color:0xf8f8f5,roughness:.38,emissive:0xffcf55,emissiveIntensity:.35})
    const rockerMatF=new T.MeshStandardMaterial({color:0xf8f8f5,roughness:.38,emissive:0x66d4a8,emissiveIntensity:.35})
    const ledDotL=new T.Mesh(new T.BoxGeometry(.055,.012,.015),new T.MeshBasicMaterial({color:0xffc438}))
    const ledDotF=new T.Mesh(new T.BoxGeometry(.055,.012,.015),new T.MeshBasicMaterial({color:0x4ce0a0}))
    const rockL=new T.Mesh(new T.BoxGeometry(.10,.085,.028),rockerMatL);rockL.position.set(-.07,-.018,-.024)
    const rockF=new T.Mesh(new T.BoxGeometry(.10,.085,.028),rockerMatF);rockF.position.set(.07,-.018,-.024)
    ledDotL.position.set(-.07,.014,-.038);ledDotF.position.set(.07,.014,-.038)
    rockL.userData.room302='light';rockF.userData.room302='fan'
    ledDotL.userData.room302='light';ledDotF.userData.room302='fan'
    swPlate.userData.room302='light'
    pickables.push(swPlate,rockL,rockF,ledDotL,ledDotF)
    swGroup.add(rockL,rockF,ledDotL,ledDotF);g302.add(swGroup)

    // Interactive LED panels & blackboard spotlights for 302.
    const led302Mat=new T.MeshBasicMaterial({color:0xfff9ea})
    for(const xf of [.28,.55,.80])for(const zf2 of [.30,.70]){
     const lm=new T.Mesh(ledBoxG,led302Mat);lm.position.set(x0+roomW*xf,zf+3.08,zN+roomD*zf2)
     const lr=new T.Mesh(ledRimG,ledFrameMat);lr.position.copy(lm.position)
     g302.add(lm,lr)
    }
    for(const bz of [boardZ-1.55,boardZ+1.55]){
     const bl=new T.Mesh(bbLampG,led302Mat);bl.position.set(fx-.55,zf+2.98,bz);g302.add(bl)
    }

    // Interactive spinning ceiling fans for 302.
    const fans302=[]
    for(const xf of [.28,.54,.78]){
     const fm=new T.Mesh(fanBladeG,fanMat);fm.position.set(x0+roomW*xf,zf+3.14,zMid)
     g302.add(fm);fans302.push(fm)
    }

    // Interactive pleated curtains on north & south windows.
    const curWings=[]
    if(hasNorthWin){
     for(const offset of [-3.15,0,3.15]){
      const wx=center+offset*1.2
      const L=new T.Mesh(curtainWingG,northCurtainMat);L.position.set(wx-1.00,baseY+1.88,zN+.10)
      const R=new T.Mesh(curtainWingG,northCurtainMat);R.position.set(wx+1.00,baseY+1.88,zN+.10)
      tag302(L,'curtain');tag302(R,'curtain');g302.add(L,R)
      curWings.push({m:L,cx:wx,side:-1,openOff:1.00,z:zN+.10,ry:0,slope:0})
      curWings.push({m:R,cx:wx,side:1,openOff:1.00,z:zN+.10,ry:0,slope:0})
     }
    }
    for(const sWx of [cMidX-1.86,cMidX+1.86]){
     const wz=-(ysFront+slope*(sWx-doorFrontX))+.03-.32
     const L=new T.Mesh(curtainWingG,southCurtainMat);L.position.set(sWx-.69,baseY+1.90,wz);L.rotation.y=Math.PI
     const R=new T.Mesh(curtainWingG,southCurtainMat);R.position.set(sWx+.69,baseY+1.90,wz);R.rotation.y=Math.PI
     tag302(L,'curtain');tag302(R,'curtain');g302.add(L,R)
     curWings.push({m:L,cx:sWx,side:-1,openOff:.69,z:wz,ry:Math.PI,slope})
     curWings.push({m:R,cx:sWx,side:1,openOff:.69,z:wz,ry:Math.PI,slope})
    }

    // Interactive 6.2m sliding blackboard + 86" multimedia screen.
    const bb302=new T.Group();bb302.position.set(fx,baseY+1.81,boardZ)
    bb302.add(new T.Mesh(bbOuterFrameG,trackAlumMat))
    bb302.add(new T.Mesh(bbTrackDarkG,trackGrooveMat))
    bb302.add(new T.Mesh(fixedLeftG,fixedLeftMat))
    bb302.add(new T.Mesh(fixedRightG,fixedRightMat))
    const mm302Mat=new T.MeshStandardMaterial({map:mmTex1,roughness:.22,metalness:.06,emissive:0x101c2c,emissiveIntensity:.55})
    const mm302Mesh=new T.Mesh(mmScreenG,mm302Mat);tag302(mm302Mesh,'screen');bb302.add(mm302Mesh)
    const slLeft=new T.Group()
    slLeft.add(new T.Mesh(bbSlideFrame(0,1.44),trackAlumMat))
    const slLFace=new T.Mesh(bbFace(1.37,1.39,-.113,0,0),slideLeftMat);slLeft.add(slLFace)
    slLeft.add(new T.Mesh(boxGeo(.014,.34,.022,-.118,0,.68),handleMat))
    slLeft.position.z=-1.84;tag302(slLeft,'board');bb302.add(slLeft)
    const slRight=new T.Group()
    slRight.add(new T.Mesh(bbSlideFrame(0,1.82),trackAlumMat))
    const slRFace=new T.Mesh(bbFace(1.75,1.39,-.113,0,0),slideRightMat);slRight.add(slRFace)
    slRight.add(new T.Mesh(boxGeo(.014,.34,.022,-.118,0,-.87),handleMat))
    slRight.position.z=2.04;tag302(slRight,'board');bb302.add(slRight)
    g302.add(bb302)
    const ac=new T.Group(),wind=new T.Group()
    ac.position.set(x1-.726,baseY+.88,zN+.48);ac.rotation.y=-Math.PI/2
    const offTex=makeAcFrontTex(''),onTex=makeAcFrontTex('26°')
    const panel=new T.Mesh(new T.PlaneGeometry(.46,1.72),new T.MeshLambertMaterial({map:offTex}))
    ac.add(tag302(panel,'ac'),wind);wind.visible=false
    const blade=boxGeo(.31,.02,.075,0,0,.0375),silver=new T.MeshLambertMaterial({color:0xb4c3c9})
    for(let i=-1;i<=1;i++){
     const flap=new T.Mesh(blade,silver);flap.position.set(0,.53+i*.12,.004);wind.add(flap)
    }
    for(let i=-2;i<=2;i++){
     const path=new T.CatmullRomCurve3([
      new T.Vector3(i*.06,.51,.08),new T.Vector3(i*.14,.46,.55),
      new T.Vector3(i*.29,.25,1.12),new T.Vector3(i*.40,-.12,1.65)])
     wind.add(new T.Mesh(new T.TubeGeometry(path,32,.018,5,false),
      new T.MeshBasicMaterial({color:0x98efff,transparent:true,depthWrite:false})))
    }
    g302.add(ac)
    scene.add(g302)

    const st={frontDoor:true,backDoor:true,light:true,fan:true,curtain:0,board:true,screen:1,ac:false}
    const ph={frontDoor:1,backDoor:1,curtain:0,board:1,fanAng:0,fanSpd:2.4}
    const seat=new T.Vector3(x0+2.33-.395,baseY,zMid)
    const pupils=[]
    const items=[
     {id:'ac',name:'空调',anchor:new T.Vector3(x1-.78,baseY+1.18,zN+.48),getState:()=>st.ac,label:()=>st.ac?'关闭空调':'开启空调'},
     {id:'frontDoor',name:'前门',anchor:new T.Vector3(doorFrontX,baseY+1.35,zDoorFront+.08),getState:()=>st.frontDoor,label:()=>st.frontDoor?'关前门':'开前门'},
     {id:'backDoor',name:'后门',anchor:new T.Vector3(doorBackX,baseY+1.35,zDoorBack+.08),getState:()=>st.backDoor,label:()=>st.backDoor?'关后门':'开后门'},
     {id:'light',name:'灯光',anchor:new T.Vector3(doorFrontX-1.02,baseY+1.52,zDoorFront-.28),getState:()=>st.light,label:()=>st.light?'关灯':'开灯'},
     {id:'fan',name:'吊扇',anchor:new T.Vector3(doorFrontX-.78,baseY+1.52,zDoorFront-.28),getState:()=>st.fan,label:()=>st.fan?'关吊扇':'开吊扇'},
     {id:'curtain',name:'窗帘',anchor:new T.Vector3(x0+roomW*.50,baseY+1.85,zN+.18),getState:()=>st.curtain>.5,label:()=>st.curtain>.5?'拉开窗帘':'拉上窗帘'},
     {id:'board',name:'黑板',anchor:new T.Vector3(fx-.25,baseY+1.85,boardZ-1.45),getState:()=>st.board,label:()=>st.board?'合上黑板':'拉开黑板'},
     {id:'screen',name:'多媒体',anchor:new T.Vector3(fx-.20,baseY+1.85,boardZ),getState:()=>st.screen>0,label:()=>st.screen===0?'打开屏幕':st.screen===1?'切换课件':'关闭屏幕'},
    ]
    const applySwitchVisual=()=>{
     rockL.rotation.x=st.light?-.18:.18;rockF.rotation.x=st.fan?-.18:.18
     rockerMatL.emissiveIntensity=st.light?.38:0;ledDotL.material.color.set(st.light?0xffc438:0x4a4e54)
     rockerMatF.emissiveIntensity=st.fan?.38:0;ledDotF.material.color.set(st.fan?0x4ce0a0:0x4a4e54)
     led302Mat.color.set(st.light?0xfff9ea:0x60656c)
    }
    const applyScreen=()=>{
     mm302Mat.map=st.screen===2?mmTex2:st.screen===1?mmTex1:mmTex0
     mm302Mat.emissiveIntensity=st.screen===0?0:.58
     mm302Mat.needsUpdate=true
    }
    applySwitchVisual()
    rm302Ctx={
     center:new T.Vector3((x0+x1)/2,baseY+1.6,zMid),
     updateAC(t){
      if(!st.ac)return
      for(let i=0;i<3;i++)wind.children[i].rotation.x=.26+.22*Math.sin(t*1.8)
      for(let i=3;i<wind.children.length;i++){
       const jet=wind.children[i],p=(t*.82+i*.37)%1
       // Each tube segment has five faces with six indices each.
       jet.geometry.setDrawRange(Math.max(0,Math.floor(46*p)-14)*30,420)
       jet.material.opacity=.55*Math.sin(Math.PI*p)
      }
     },
     g302,st,ph,doorFrontX,doorBackX,zS,zDoorFront,zDoorBack,slope,baseY,frontDoorPivot,backDoorPivot,curWings,slLeft,slRight,fans302,
     inZone:p=>p.x>=x0-1.0&&p.x<=x1+1.0&&p.z>=zN-1.0&&p.z<=zS+3.2&&p.y>=baseY-.8&&p.y<=baseY+3.6,
     doorBlocked:(x,y,z)=>{
      if(y<baseY-.4||y>baseY+2.4)return false
      if(ph.frontDoor<.45&&x>=doorFrontX-.78&&x<=doorFrontX+.78&&z>=zDoorFront-.28&&z<=zDoorFront+.26)return true
      if(ph.backDoor<.45&&x>=doorBackX-.78&&x<=doorBackX+.78&&z>=zDoorBack-.28&&z<=zDoorBack+.26)return true
      return false
     },
    }
    room302={
     items,pupils,seat,st,
     curtainHit(ray){
      const hit=ray.intersectObjects(curWings.map(w=>w.m),false)[0]
      return hit&&curWings.find(w=>w.m===hit.object)
     },
     pull(v){st.curtain=ph.curtain=T.MathUtils.clamp(v,0,1)},
     inZone:rm302Ctx.inZone,
     inRoom:p=>p.x>=x0-.2&&p.x<=x1+.2&&p.z>=zN-.2&&p.z<=zDoorFront+.15&&p.y>=baseY-.5&&p.y<=baseY+3.5,
     pick(raycaster){
      const hit=raycaster.intersectObjects(pickables,false).find(h=>h.distance<6.5&&h.object.visible)
      return hit?.object.userData.room302||null
     },
     toggle(id,playerPos){
      if(id==='frontDoor'||id==='backDoor'){
       const dx=id==='frontDoor'?doorFrontX:doorBackX
       const dz=id==='frontDoor'?zDoorFront:zDoorBack
       if(st[id]&&playerPos&&Math.abs(playerPos.x-dx)<.72&&Math.abs(playerPos.z-dz)<.58)
        return {ok:false,msg:'请先离开门口再关门'}
       st[id]=!st[id]
       return {ok:true,msg:`九班 · 已${st[id]?'打开':'关闭'}${id==='frontDoor'?'前门':'后门'}`}
      }
      if(id==='ac'){
       st.ac=!st.ac;wind.visible=st.ac;panel.material.map=st.ac?onTex:offTex
       return {ok:true,msg:st.ac?'空调已开启 · 26°C':'空调已关闭'}
      }
      if(id==='light'){st.light=!st.light;applySwitchVisual();return {ok:true,msg:`九班 · 已${st.light?'开灯':'关灯'}`}}
      if(id==='fan'){st.fan=!st.fan;applySwitchVisual();return {ok:true,msg:`九班 · 已${st.fan?'开启':'关闭'}吊扇`}}
      if(id==='curtain'){st.curtain=st.curtain>.5?0:1;return {ok:true,msg:`九班 · 已${st.curtain?'拉上':'拉开'}窗帘`}}
      if(id==='board'){st.board=!st.board;return {ok:true,msg:`九班 · 已${st.board?'拉开':'合上'}黑板`}}
      if(id==='screen'){
       st.screen=st.screen===1?2:st.screen===2?0:1
       if(st.screen>0&&!st.board)st.board=true
       applyScreen()
       return {ok:true,msg:st.screen===0?'九班 · 多媒体已息屏':st.screen===2?'九班 · 切换晨读课件':'九班 · 切换数学课件'}
      }
      return {ok:false,msg:''}
     },
    }
   }

   // Stable per-room layout, with both outer banks following the walls.
   const roomSeed=Number(bk.slice(-1))*100+floor*10+idx
   let state=roomSeed
   const rand=()=>((state=Math.imul(state,1664525)+1013904223>>>0)/4294967296)
   const bounds=new T.Box3(new T.Vector3(x0,baseY-.2,zN),new T.Vector3(x1,baseY+3.5,zS))
   const seats=new Map()
   const aisle=Math.floor(Math.random()*8)*9+3
   if(!is302){
    // Reserve an aisle seat for a reader, then sample other seats without replacement.
    seats.set(aisle,Math.random()<.5?'hold':'desk')
    const count=4+Math.floor(Math.random()*4)
    while(seats.size<count){
     const seat=Math.floor(Math.random()*72)
     if(!seats.has(seat))seats.set(seat,seats.size===1?'nap':Math.random()<.5?'desk':'hold')
    }
    if(Math.random()<.35){
     const z=zMid+Math.random()*3-1.5
     fl.study.stand.push([x0+.44,baseY,z])
     rcBoxes.push(new T.Box3(new T.Vector3(x0+.2,baseY,z-.25),new T.Vector3(x0+.87,baseY+1.8,z+.25)))
    }
   }
   const deskPitchZ=.84
   for(let row=0;row<8;row++){
    const dx=x0+2.33+row*.92
    const blocks=[zMid-4.5*deskPitchZ-1.04,zMid-1.5*deskPitchZ,zMid+1.5*deskPitchZ+1.04].map(z0=>({n:3,z0}))
    for(const blk of blocks){
     const bzEnd=blk.z0+blk.n*deskPitchZ
     rcBoxes.push(new T.Box3(
      new T.Vector3(dx-.55,baseY,blk.z0+.015),
      new T.Vector3(dx+.26,baseY+.78,bzEnd-.015)
     ))
     for(let j=0;j<blk.n;j++){
      const dz=blk.z0+(j+.5)*deskPitchZ
      const seed=(roomSeed*17+row*7+j*5+Math.round(blk.z0*10))%13
      const jx=((seed%3)-1)*.03,jr=((seed%5)-2)*.05
      if(is302){
       const stool=[dx-.395+jx*.4,baseY,dz]
       if(!row&&Math.abs(dz-zMid)<.01)room302.seat.fromArray(stool)
       else if(!(row<=2&&Math.abs(dz-zMid)<.01)&&(!row||seed!==4))room302.pupils.push(stool)
      }
      fl.desks.push([dx,baseY,dz,deskPitchZ])
      fl.stools.push([dx-.395+jx*.4,baseY,dz,jr])
      const seat=row*9+blocks.indexOf(blk)*3+j,pose=seats.get(seat)
      if(pose){
       const pos=[dx-.395+jx*.4,baseY,dz]
       fl.study[pose].push(pos)
       if(seat===aisle&&talkRooms.has(rm))classmates.push({name:'同学',topic:pose==='desk'?'quiet':'reading',position:new T.Vector3(...pos),height:1.22,room:bounds})
       continue
      }
      const top=baseY+.743,side=rand()<.5?-1:1
      const pile=(s,count)=>{
       const x=dx+(rand()-.5)*.17,z=dz+s*(.279+rand()*.01)
       let y=top,subject=0
       for(let k=0;k<count;k++){
        const h=.014+rand()*.017
        subject=(subject+1+Math.floor(rand()*(k?3:4)))%4
        fl.books[subject].push([x+rand()*.012,y+h/2,z+rand()*.01-.005,rand()*.18-.09,h])
        y+=h
       }
      }
      if(rand()<.88)pile(side,1+Math.floor(rand()*5))
      if(rand()<.69){
       fl.bottles.push([dx+.04+rand()*.145,top,dz-side*(.23+rand()*.105),rand(),.79+rand()*.36])
      }else if(rand()<.55)pile(-side,1+Math.floor(rand()*2))
      if(is302||rand()<.84){
       fl.papers.push([dx-.059+rand()*.045,top+.004,dz+rand()*.02-.01,rand()*.12-.06,.008])
       if(!is302&&rand()<.65)fl.pens.push([dx-.045,top+.013,dz+rand()*.087-.045,rand()*1.8-.9])
      }
      if((j===0&&blk!==blocks[0]||j===2&&blk!==blocks[2])&&rand()<.44){
       fl.bags.push([dx+rand()*.075-.04,baseY+.50,dz+(j===0?-1:1)*.486,j===0?0:Math.PI])
      }
     }
    }
   }
   if(is302){
    const crowd=room302.crowd=new T.Group()
    rm302Ctx.g302.add(crowd)
    const teacher=[lx+.42,baseY+.18,lz-.15]
    const actors=room302.lesson=lesson(crowd,room302.pupils,teacher,room302.seat,wardrobe)
    rcBoxes.push(new T.Box3(new T.Vector3(teacher[0]-.18,baseY,teacher[2]-.23),new T.Vector3(teacher[0]+.18,baseY+1.94,teacher[2]+.23)))
    for(const [id,name,label] of [['teacher','老师','向老师提问'],['peer','同桌','和同桌说话'],['seat','后排','坐下听课']]){
     const anchor=actors[id].clone()
     if(id==='seat')anchor.y+=.82
     room302.items.push({id,name,anchor,getState:()=>id==='seat'?room302.st.seated:room302.st.talking===id,
      label:()=>id==='seat'&&room302.st.seated?'起身':label})
    }
   }
   // The corridor deck overlaps the wall. Only the two door reveals are passable.
   roomColliders.push({x0,x1,zN,baseY,wallZ,doorBackX,doorFrontX,floorBounds:fl.bounds,
    bounds,
    boxes:rcBoxes,
   })
  }

  addInst(mid,ledBoxG,ledMat,leds,(im,i,[x,y,z])=>put(im,i,x,y,z))
  addInst(mid,ledRimG,ledFrameMat,leds,(im,i,[x,y,z])=>put(im,i,x,y,z))
  addInst(mid,bbOuterFrameG,trackAlumMat,boards,(im,i,[x,y,z])=>put(im,i,x,y,z))
  addInst(mid,bbTrackDarkG,trackGrooveMat,boards,(im,i,[x,y,z])=>put(im,i,x,y,z))
  addInst(mid,bbSlideTrimG,trackAlumMat,boards,(im,i,[x,y,z])=>put(im,i,x,y,z))
  addInst(mid,bbHandleG,handleMat,boards,(im,i,[x,y,z])=>put(im,i,x,y,z))
  addInst(mid,mmScreenG,mmScreenMat,boards,(im,i,[x,y,z])=>put(im,i,x,y,z))
  addInst(mid,fixedLeftG,fixedLeftMat,boards,(im,i,[x,y,z])=>put(im,i,x,y,z))
  addInst(mid,fixedRightG,fixedRightMat,boards,(im,i,[x,y,z])=>put(im,i,x,y,z))
  addInst(mid,slideLeftG,slideLeftMat,boards,(im,i,[x,y,z])=>put(im,i,x,y,z))
  addInst(mid,slideRightG,slideRightMat,boards,(im,i,[x,y,z])=>put(im,i,x,y,z))
  addInst(mid,bannerFaceG,bannerMat,banners,(im,i,[x,y,z])=>put(im,i,x,y,z))
  addInst(mid,bbLampG,whiteTrimMat,bbLamps,(im,i,[x,y,z])=>put(im,i,x,y,z))
  addInst(mid,speakerG,darkMat,speakers,(im,i,[x,y,z])=>put(im,i,x,y,z))
  addInst(mid,switchG,whiteTrimMat,switches,(im,i,[x,y,z])=>put(im,i,x,y,z))
  addInst(mid,ctrlBoxG,whiteTrimMat,ctrlBoxes,(im,i,[x,y,z])=>put(im,i,x,y,z))
  addInst(mid,parapet,railFinish,facades,(im,i,[x,y,z,h,extra])=>{
   // Extend the first bay to the stair column. Ground-floor paving starts 30 cm above the slab.
   const height=h===0?.78:.98
   put(im,i,x+.047-extra/2,y+height/2,z+2.745+extra*slope/2,Math.PI+slope,1+extra/11.522,height/.98)
  })
  addInst(mid,cardG,furnVCMat,cards,(im,i,[x,y,z])=>put(im,i,x,y,z,slope))
  addInst(mid,new T.PlaneGeometry(11.522,3),wallFinish,facades,(im,i,[x,y,z,h])=>put(im,i,x,h+1.5,z+.154,slope))
  addInst(mid,new T.PlaneGeometry(11.522,2.64).rotateX(-Math.PI/2),floorFinish,facades,(im,i,[x,y,z])=>put(im,i,x+.025,y+.012,z+1.46,slope))
  addInst(mid,rodG,rodMat,rods,(im,i,[x,y,z,ry])=>put(im,i,x,y,z,ry,ry?.648:.936))
  addInst(mid,curtainWingG,northCurtainMat,nCurtains,(im,i,[x,y,z])=>put(im,i,x,y,z,0,2.46))
  addInst(mid,curtainWingG,southCurtainMat,sCurtains,(im,i,[x,y,z,w])=>put(im,i,x,y,z,Math.PI+slope,w/.46))
  addInst(winGroup,new T.PlaneGeometry(1.92,1.95),winPaneMat,sWins,(im,i,[x,y,z])=>put(im,i,x,y,z,slope))
  addInst(winGroup,new T.PlaneGeometry(2.52,2.00),winPaneMat,nWins,(im,i,[x,y,z])=>put(im,i,x,y,z,0))
  addInst(winGroup,new T.PlaneGeometry(1.44,.55),transomMat,transoms,(im,i,[x,y,z,h])=>put(im,i,x,y,z,slope,1,h/.55))

  // Furniture batches span at most two rooms on the same floor.
  for(const fl of byFloor.values()){
   const desksGrp=new T.Group(),microGrp=new T.Group()
   for(const [pose,geo,meshes] of poses){
    const mesh=addInst(desksGrp,geo,furnVCMat,fl.study[pose],(im,i,pos)=>put(im,i,...pos))
    if(mesh){mesh.name='study-'+pose;meshes.push(mesh)}
   }
   addInst(desksGrp,shelfG,furnVCMat,fl.shelves,(im,i,[x,y,z])=>put(im,i,x,y,z))
   addInst(desksGrp,deskBodyG,furnVCMat,fl.desks,(im,i,[x,y,z,pitch])=>put(im,i,x,y,z,0,1.07,1,(pitch-.014)/.605)).name="student-desks"
   addInst(desksGrp,stoolBodyG,furnVCMat,fl.stools,(im,i,[x,y,z,r])=>put(im,i,x,y,z,r))
   addInst(desksGrp,acG,acMat,fl.acs,(im,i,[x,y,z])=>put(im,i,x,y,z))
   addInst(desksGrp,new T.PlaneGeometry(.46,1.72),acFrontMat,fl.acFronts,(im,i,[x,y,z])=>put(im,i,x,y,z,-Math.PI/2))
   addInst(desksGrp,lecternG,furnVCMat,fl.lecterns,(im,i,[x,y,z])=>put(im,i,x,y,z))
   addInst(desksGrp,sideStandG,sideStandMat,fl.stands,(im,i,[x,y,z])=>put(im,i,x,y,z))
   addInst(desksGrp,potG,acMat,fl.pots,(im,i,[x,y,z])=>put(im,i,x,y,z))
   addInst(desksGrp,bushG,plantMat,fl.pots,(im,i,[x,y,z])=>put(im,i,x,y+.22,z))
   const print=(im,i,[x,y,z,a,h])=>put(im,i,x,y,z,a,1,h,1)
   covers.forEach(({geo,mat},i)=>addInst(microGrp,geo,mat,fl.books[i],print))
   addInst(microGrp,workbook.geo,workbook.mat,fl.papers,print)
   addInst(microGrp,penG,furnVCMat,fl.pens,(im,i,p)=>put(im,i,...p))
   addInst(microGrp,bottleG,furnVCMat,fl.bottles,(im,i,[x,y,z,a,h])=>{
    put(im,i,x,y,z,-1.57+a-.5,1,h,1)
    im.setColorAt(i,new T.Color([0x74acbc,0xf8ede4,0xe4a7aa,0x6981a4,0xb1c98d][Math.floor(a*5)]))
   })
   addInst(microGrp,bagG,furnVCMat,fl.bags,(im,i,[x,y,z,a])=>{
    put(im,i,x,y,z,a)
    im.setColorAt(i,new T.Color([0x48648a,0xb58063,0x578571,0xa45565,0x606477][Math.floor(Math.abs(x*733))%5]))
   })
   const fanMesh=addInst(microGrp,fanBladeG,fanMat,fl.fans,(im,i,[x,y,z])=>put(im,i,x,y,z))
   scene.add(desksGrp,microGrp)
   floorGroups.push({bounds:fl.bounds,midY:fl.midY,desksGrp,microGrp,fanMesh,fans:fl.fans})
  }
  scene.add(winGroup,mid)
  // Keep the gallery finishes visible when looking out away from the classrooms.
  bBox.min.x-=.50
  bBox.max.z+=3
  buildingGroups.push({bounds:bBox,winGroup,mid})
 }

 const roomLight=new T.PointLight(0xfff5e4,0,18,1.4)
 const probe=new T.Box3()
 scene.add(roomLight)
 let theme=0

 return {
  room302,classmates,
  setTheme(i){
   theme=i
   ledMat.color.set(i===2?0xfff1c9:0xfff9ea)
  },
  // Guide an approach through the opening, including the narrower rear aisle.
  doorSlide(x,y,z,dz){
   for(const rc of roomColliders){
    if(x<rc.x0||x>rc.x1||!inStorey(rc,y))continue
    const distance=z-rc.wallZ(x)
    if(distance*dz>=0||Math.abs(distance+dz)>.98)continue
    const gap=doorGap(rc,x)
    if(gap<=.02||gap>.59)continue
    const door=x<(rc.x0+rc.x1)/2?rc.doorBackX:rc.doorFrontX
    return Math.sign(door-x)*Math.min(Math.abs(dz),gap-.02)
   }
   return 0
  },
  // Window panes and the balcony finish are instanced separately from the
  // shell. Test the slanted facade itself so the camera cannot slip between bars.
  cameraLimit(origin,dir,length){
   const rate=dir.z+slope*dir.x
   for(const rc of roomColliders){
    if(origin.x+length<rc.x0||origin.x-length>rc.x1||
       origin.y+length<rc.baseY||origin.y-length>rc.baseY+3.4)continue
    const depth=origin.z-rc.wallZ(origin.x)
    if(Math.abs(depth)>length+4&&Math.abs(origin.z-rc.zN)>length)continue
    for(let i=0;i<3;i++){
     const north=i===0,facade=i===1,parapet=i===2
     const speed=north?dir.z:rate
     if(Math.abs(speed)<1e-6)continue
     const t=(north?rc.zN-origin.z:facade?-depth:2.745-depth)/speed
     if(t<0||t>length+.3)continue
     const x=origin.x+t*dir.x,h=origin.y+t*dir.y-rc.baseY
     if(x<rc.x0||x>rc.x1||h<0||h>3.4)continue
     if(facade&&doorGap(rc,x)<.5&&h<2.25&&!rm302Ctx?.doorBlocked(x,rc.baseY,rc.wallZ(x)))continue
     if(parapet&&(rc.baseY<1||speed<0))continue
     length=Math.min(length,Math.max(0,t-.3))
    }
   }
   return length
  },
  hitsFurniture(x,y,z){
   if(rm302Ctx?.doorBlocked(x,y,z))return true
   probe.min.set(x-.24,y+.25,z-.24)
   probe.max.set(x+.24,y+1.05,z+.24)
   for(const rc of roomColliders){
    if(x>=rc.x0&&x<=rc.x1&&inStorey(rc,y)){
     const depth=z-rc.wallZ(x)
     if(Math.abs(depth)<.54&&doorGap(rc,x)>.31)return true
     if(Math.abs(z-rc.zN)<.35)return true
     if(z>=rc.zN&&depth<=0&&Math.min(x-rc.x0,rc.x1-x)<.4)return true
    }
    if(!rc.bounds.intersectsBox(probe))continue
    if(rc.boxes.some(b=>b.intersectsBox(probe)))return true
   }
   return false
  },
  update(t,camera,frustum,dt=.016){
   const eye=camera.position
   for(const bg of buildingGroups){
    const d=bg.bounds.distanceToPoint(eye)
    const inView=!frustum||frustum.intersectsBox(bg.bounds)
    bg.winGroup.visible=inView&&d<220
    bg.mid.visible=inView&&d<46
   }
   // Closed floors and side walls hide the furniture in adjacent classrooms.
   const indoor=roomColliders.find(rc=>rc.bounds.containsPoint(eye))
   for(const fg of floorGroups){
    if(indoor&&fg.bounds!==indoor.floorBounds){
     fg.desksGrp.visible=fg.microGrp.visible=false
     continue
    }
    const fd=fg.bounds.distanceToPoint(eye)
    const inView=!frustum||frustum.intersectsBox(fg.bounds)
    const floorNear=eye.y<22?Math.abs(eye.y-fg.midY)<3.8:false
    fg.desksGrp.visible=inView&&fd<24&&floorNear
    fg.microGrp.visible=inView&&fd<15&&floorNear
    if(fg.microGrp.visible&&fg.fanMesh){
     fg.fans.forEach(([x,y,z],i)=>{
      dummy.position.set(x,y,z);dummy.rotation.set(0,t*2.4+i,0);dummy.scale.set(1,1,1);dummy.updateMatrix()
      fg.fanMesh.setMatrixAt(i,dummy.matrix)
     })
     fg.fanMesh.instanceMatrix.needsUpdate=true
    }
   }
   if(rm302Ctx){
    const {g302,st,ph,frontDoorPivot,backDoorPivot,curWings,slLeft,slRight,fans302}=rm302Ctx
    g302.visible=eye.distanceTo(rm302Ctx.center)<56
    if(g302.visible)rm302Ctx.updateAC(t)
    room302.crowd.visible=eye.distanceTo(rm302Ctx.center)<23&&Math.abs(eye.y-rm302Ctx.center.y)<4
    if(room302.crowd.visible)room302.lesson.update(t,st.talking)
    const damp=(cur,tgt,k)=>T.MathUtils.damp(cur,tgt,k,dt)
    ph.frontDoor=damp(ph.frontDoor,st.frontDoor?1:0,8)
    ph.backDoor=damp(ph.backDoor,st.backDoor?1:0,8)
    ph.curtain=damp(ph.curtain,st.curtain,7)
    ph.board=damp(ph.board,st.board?1:0,7)
    ph.fanSpd=damp(ph.fanSpd,st.fan?2.4:0,3.2)
    ph.fanAng+=ph.fanSpd*dt
    frontDoorPivot.rotation.y=rm302Ctx.slope-1.62*ph.frontDoor
    backDoorPivot.rotation.y=rm302Ctx.slope+1.62*ph.backDoor
    for(const w of curWings){
     const sx=T.MathUtils.lerp(1.0,w.ry?1.8:2.55,ph.curtain)
     const off=T.MathUtils.lerp(w.openOff,w.ry?.41:.58,ph.curtain)
     w.m.position.x=w.cx+w.side*off*1.2
     w.m.scale.x=sx*1.2
    }
    slLeft.position.z=T.MathUtils.lerp(-.73,-1.84,ph.board)
    slRight.position.z=T.MathUtils.lerp(.89,2.04,ph.board)
    fans302.forEach((fm,i)=>{fm.rotation.y=ph.fanAng+i})
   }
   let best=null,bestD=12
   for(const rc of roomCenters){
    const inside=eye.x>=rc.x0-.5&&eye.x<=rc.x1+.5&&eye.z>=rc.zN-.5&&eye.z<=rc.zS+3.2&&eye.y>=rc.baseY-.5&&eye.y<=rc.baseY+3.8
    const d=Math.hypot(eye.x-rc.x,eye.y-rc.y,eye.z-rc.z)+(inside?0:4)
    if(d<bestD){bestD=d;best=rc}
   }
   if(best){
    roomLight.position.set(best.x,best.y,best.z)
    if(best.is302&&rm302Ctx){
     const lit=rm302Ctx.st.light
     const dim=1-.65*rm302Ctx.ph.curtain
     roomLight.intensity=lit?(theme===2?4.2:theme===1?3.6:3.4):(theme===2?.06:.12*dim)
    }else roomLight.intensity=theme===2?3.2:theme===1?2.5:2.0
   }else roomLight.intensity=0
  }
 }
}
