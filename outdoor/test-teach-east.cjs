const {chromium}=require('playwright-core'),fs=require('fs'),path=require('path'),assert=require('node:assert')
;(async()=>{
 const dir='../build/outdoor/'
 const shotDir='C:/Users/86177/.gemini/antigravity/brain/795b142b-9870-42e4-be7f-b50e9ee892b9/scratch'
 fs.mkdirSync(shotDir,{recursive:true})
 const src=fs.readFileSync('main.js','utf8').replace('function move(dx,dz){',`
 window.tePlace=(x,z,y)=>{
  visit('TEACH_E1',true,[x,z],false)
  transition=null;stepGoal=null;focus.set(x,y,z)
  return [focus.x,focus.z,focus.y]
 }
 window.teStep=(dx,dz)=>{move(dx,dz);return [focus.x,focus.z,focus.y]}
 window.teProbe=(x,z,y)=>{const h=surfaceAt(x,z,y);return {h,blocked:h===null?true:hitsWall(x,h,z)}}
 window.teShot=(cx,cy,cz,tx,ty,tz,fov=54)=>{
  walking=false;tour=false;transition=null;eyeOffset=null;
  const dx=cx-tx,dy=cy-ty,dz=cz-tz;
  dist=Math.hypot(dx,dy,dz);
  yaw=Math.atan2(dx,dz);
  tilt=Math.asin(Math.max(-0.99,Math.min(0.99,dy/dist)));
  focus.set(tx,ty,tz);
  player.root.visible=false;
  camera.fov=fov;camera.updateProjectionMatrix();
  camera.rotation.set(-tilt,yaw,0,'YXZ');
  camera.position.copy(focus).add(new V(0,0,dist).applyQuaternion(camera.quaternion));
  draw(clock,false,0.016,null);
 }
 window.teRedraw=()=>draw(clock,walking,0.016,walking?focus:null);
 function move(dx,dz){`)
 const app=require('esbuild').buildSync({stdin:{contents:src,resolveDir:process.cwd()},bundle:true,minify:true,loader:{'.mp3':'binary'},write:false}).outputFiles[0].text
 const offline=fs.readFileSync(dir+'漫游临川一中.html','utf8')
 const html=offline.slice(0,offline.indexOf("';\n",offline.indexOf(",mask='"))+3)+app.replaceAll('</script','<\\/script')+'</script></body></html>'
 const browser=await chromium.launch({channel:'chrome',headless:true,args:['--enable-unsafe-swiftshader','--mute-audio']})
 try{
  const p=await browser.newPage({viewport:{width:1280,height:720}})
  const errors=[]
  p.on('pageerror',e=>{errors.push(e.message);console.log('PAGEERROR:',e.message.slice(0,250))})
  p.on('console',m=>{if(m.type()==='error')console.log('CONSOLE:',m.text().slice(0,200))})
  await p.route('**/*',r=>r.request().isNavigationRequest()?r.fulfill({body:html,contentType:'text/html'}):r.abort())
  await p.goto('http://localhost/?spot=TEACH_E1')
  await p.waitForSelector('#load',{state:'detached',timeout:45000})
  await p.keyboard.press('h')

  const walk=async(label,start,tx,tz)=>{
   let cur=await p.evaluate(([x,z,y])=>window.tePlace(x,z,y),start)
   const dx=tx-cur[0],dz=tz-cur[1],steps=Math.max(1,Math.ceil(Math.hypot(dx,dz)/.25))
   for(let i=0;i<steps;i++)cur=await p.evaluate(([sx,sz])=>window.teStep(sx,sz),[dx/steps,dz/steps])
   const err=Math.hypot(cur[0]-tx,cur[1]-tz)
   assert(err<.5,`${label} stopped at (${cur[0].toFixed(2)},${cur[1].toFixed(2)},y=${cur[2].toFixed(2)}) wanted (${tx},${tz})`)
   console.log(`PASS ${label}: reached (${cur[0].toFixed(2)}, ${cur[1].toFixed(2)}, y=${cur[2].toFixed(2)})`)
  }

  // 1. CONN_E1 1F open colonnade N-S walk (between the two locked 1F iron gates).
  await walk('CONN_E1 1F colonnade N->S',[143.0,132.0,0.30],143.0,150.0)
  // Verify locked 1F iron gates & enclosed south facades block entry (no open balconies on TEACH_E1/E2).
  for(const [label,x,z,y] of [
   ['TEACH_E1 locked north gate',140.25,129.0,0.30],
   ['TEACH_E2 locked south gate',140.25,153.0,0.30],
   ['TEACH_E1 enclosed 2F south',165.0,131.5,3.6],
   ['TEACH_E2 enclosed 2F south',165.0,176.0,3.6],
  ]){
   const pr=await p.evaluate(([px,pz,py])=>window.teProbe(px,pz,py),[x,z,y])
   console.log(label,'probe:',pr)
   assert(pr.blocked===true,`${label} should be blocked`)
  }
  // 2. 2F & 3F walk west from CONN_E1 onto projecting semicircular rotunda balconies
  await walk('CONN_E1 2F onto rotunda',[141.0,141.0,3.6],132.8,141.0)
  await walk('CONN_E1 3F onto rotunda',[141.0,141.0,7.2],132.8,141.0)
  // Verify curved parapet blocks walking off the edge on 2F
  const edge2=await p.evaluate(()=>window.teProbe(130.5,141.0,3.6))
  console.log('2F rotunda outer edge probe:',edge2)
  assert(edge2.blocked===true,'2F rotunda outer edge should be blocked')
  // 3. Walk up 1F semicircular podium steps from west brick forecourt
  await walk('1F forecourt up podium steps',[126.0,141.0,0.05],135.5,141.0)

  const snap=async(name,args)=>{
   await p.evaluate(([cx,cy,cz,tx,ty,tz,fov])=>window.teShot(cx,cy,cz,tx,ty,tz,fov),args)
   await p.waitForTimeout(300)
   await p.evaluate(()=>window.teRedraw())
   await p.waitForTimeout(120)
   await p.screenshot({path:path.join(shotDir,name)})
   console.log('SHOT:',name)
  }

  // 6 targeted QA screenshots reproducing Figs. 1, 3, 4 & Photos 2, 5, 6, 7
  await snap('te_fix_north_ent.png',[142.5,2.8,96.5,143.0,3.5,107.0,56])
  await snap('te_fix_north_full.png',[115.0,8.0,82.0,158.0,11.0,112.0,52])
  await snap('te_fix_conn_gate.png',[141.5,1.8,143.0,140.5,1.8,130.6,58])
  await snap('te_fix_south_enclosed.png',[170.0,3.2,181.5,170.0,9.5,175.0,68])
  await snap('te_fix_e1_south.png',[166.0,3.2,143.5,166.0,9.5,130.5,68])
  await snap('te_fix_rotunda.png',[124.5,2.2,152.5,139.0,7.2,139.5,60])
  await snap('te_fix_south_lane.png',[129.0,2.5,184.0,148.0,5.2,175.0,56])

  assert.deepEqual(errors,[])
  console.log('ALL TEACH_E TESTS PASSED')
 }finally{await browser.close()}
})()
