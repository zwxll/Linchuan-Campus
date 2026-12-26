const {chromium}=require('playwright-core'),fs=require('fs'),path=require('path'),assert=require('node:assert')
;(async()=>{
 const dir='../build/outdoor/'
 const shotDir='C:/Users/86177/.gemini/antigravity/brain/795b142b-9870-42e4-be7f-b50e9ee892b9/scratch'
 fs.mkdirSync(shotDir,{recursive:true})
 const src=fs.readFileSync('main.js','utf8').replace('function move(dx,dz){',`
 window.tsPlace=(x,z,y=0)=>{
  visit('TRACK',true,[x,z],false)
  transition=null;stepGoal=null;focus.set(x,y,z)
  return [focus.x,focus.z,focus.y]
 }
 window.tsStep=(dx,dz)=>{move(dx,dz);return [focus.x,focus.z,focus.y]}
 window.tsShot=(cx,cy,cz,tx,ty,tz,fov=56)=>{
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
 window.tsRedraw=()=>draw(clock,walking,0.016,walking?focus:null);
 function move(dx,dz){`)
 const app=require('esbuild').buildSync({stdin:{contents:src,resolveDir:process.cwd()},bundle:true,minify:true,loader:{'.mp3':'binary'},write:false}).outputFiles[0].text
 const offline=fs.readFileSync(dir+'漫游临川一中.html','utf8')
 const html=offline.slice(0,offline.indexOf("';\n",offline.indexOf(",mask='"))+3)+app.replaceAll('</script','<\\/script')+'</script></body></html>'
 const browser=await chromium.launch({channel:'chrome',headless:true,args:['--enable-unsafe-swiftshader','--mute-audio']})
 try{
  const p=await browser.newPage({viewport:{width:1280,height:720}})
  const errors=[]
  p.on('pageerror',e=>{errors.push(e.message);console.log('PAGEERROR:',e.message.slice(0,250))})
  p.on('console',m=>{if(m.type()==='error'){errors.push(m.text());console.log('CONSOLE:',m.text().slice(0,200))}})
  await p.route('**/*',r=>r.request().isNavigationRequest()?r.fulfill({body:html,contentType:'text/html'}):r.abort())
  await p.goto('http://localhost/?spot=TRACK')
  await p.waitForSelector('#load',{state:'detached',timeout:45000})
  await p.keyboard.press('h')

  const walk=async(label,start,tx,tz,minY=null)=>{
   let cur=await p.evaluate(([x,z,y])=>window.tsPlace(x,z,y),start)
   const dx=tx-cur[0],dz=tz-cur[1],steps=Math.max(1,Math.ceil(Math.hypot(dx,dz)/.25))
   for(let i=0;i<steps;i++)cur=await p.evaluate(([sx,sz])=>window.tsStep(sx,sz),[dx/steps,dz/steps])
   const err=Math.hypot(cur[0]-tx,cur[1]-tz)
   assert(err<.75,`${label} stopped at (${cur[0].toFixed(2)},${cur[1].toFixed(2)},y=${cur[2].toFixed(2)}) wanted (${tx},${tz})`)
   if(minY!==null)assert(cur[2]>=minY,`${label} height ${cur[2].toFixed(2)} < ${minY}`)
   console.log(`PASS ${label}: reached (${cur[0].toFixed(2)}, ${cur[1].toFixed(2)}, y=${cur[2].toFixed(2)})`)
  }
  const expectBlocked=async(label,start,tx,tz)=>{
   let cur=await p.evaluate(([x,z,y])=>window.tsPlace(x,z,y),start)
   const dx=tx-cur[0],dz=tz-cur[1],steps=Math.max(1,Math.ceil(Math.hypot(dx,dz)/.25))
   for(let i=0;i<steps;i++)cur=await p.evaluate(([sx,sz])=>window.tsStep(sx,sz),[dx/steps,dz/steps])
   const err=Math.hypot(cur[0]-tx,cur[1]-tz)
   assert(err>1.0,`${label} unexpectedly reached (${cur[0].toFixed(2)},${cur[1].toFixed(2)})`)
   console.log(`PASS ${label} (blocked): stopped at (${cur[0].toFixed(2)}, ${cur[1].toFixed(2)})`)
  }

  // All 4 track perimeter gates open!
  await walk('NW gate N->S',[-147.0,39.5,0.05],-147.0,48.0)
  await walk('South gate S->N',[-100.0,226.0,0.05],-100.0,218.0)
  await walk('East-Center gate E->W',[-45.0,133.0,0.05],-55.0,133.0)
  await walk('East-South gate E->W',[-45.0,182.0,0.05],-55.0,182.0)
  // Climb grandstand 24-step narrow staircase from track level to top aisle!
  await walk('Grandstand stair E->W',[-151.0,170.75,0.06],-161.8,170.75,4.4)
  // Walk enlarged garbage station apron & interior bay, verify back wall blocked
  await walk('Garbage apron & bay N->S',[-169.1,38.0,0.05],-169.1,49.0)
  await expectBlocked('Garbage back wall',[-169.1,49.0,0.05],-169.1,56.5)
  // Verify shifted GYM interior doorway still reachable
  await walk('Shifted GYM entry S->N',[-75.5,26.0,0.04],-75.5,14.0)

  const snap=async(name,args)=>{
   await p.evaluate(([cx,cy,cz,tx,ty,tz,fov])=>window.tsShot(cx,cy,cz,tx,ty,tz,fov),args)
   await p.waitForTimeout(300)
   await p.evaluate(()=>window.tsRedraw())
   await p.waitForTimeout(120)
   await p.screenshot({path:path.join(shotDir,name)})
   console.log('SHOT:',name)
  }

  // 7 targeted QA screenshots matching Figs 1-12
  await snap('ts2_stand_stairs.png',[-139.0,2.8,171.0,-157.5,2.6,171.0,56])
  await snap('ts2_nw_gate_gap.png',[-132.0,22.0,72.0,-152.0,1.0,44.0,58])
  await snap('ts2_garbage_front.png',[-169.1,2.8,31.0,-169.1,2.6,49.0,58])
  await snap('ts2_nw_space_overview.png',[-142.0,42.0,88.0,-168.0,2.0,12.0,58])
  await snap('ts2_youth_detail.png',[-182.0,17.0,42.0,-196.0,5.0,-2.0,60])
  await snap('ts2_east_two_gates.png',[-102.0,22.0,152.0,-46.0,2.0,152.0,62])
  await snap('ts2_aerial_overview.png',[4.0,64.0,148.0,-112.0,2.0,148.0,60])

  assert.deepEqual(errors,[])
  console.log('ALL TRACK STADIUM V2 TESTS PASSED')
 }finally{await browser.close()}
})()
