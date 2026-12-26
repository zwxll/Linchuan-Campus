const {chromium}=require('playwright-core'),fs=require('fs'),path=require('path'),assert=require('node:assert')
;(async()=>{
 const dir='../build/outdoor/'
 const shotDir='C:/Users/86177/.gemini/antigravity/brain/795b142b-9870-42e4-be7f-b50e9ee892b9/scratch'
 fs.mkdirSync(shotDir,{recursive:true})
 const src=fs.readFileSync('main.js','utf8').replace('function move(dx,dz){',`
 window.tbPlace=(x,z,y)=>{
  visit('TEACH_TB',true,[x,z],false)
  transition=null;stepGoal=null;focus.set(x,y,z)
  return [focus.x,focus.z,focus.y]
 }
 window.tbProbe=(x,z,y)=>{
  const h=surfaceAt(x,z,y)
  return {h,blocked:h===null?true:hitsWall(x,h,z)}
 }
 window.tbStep=(dx,dz)=>{move(dx,dz);return [focus.x,focus.z,focus.y]}
 window.tbShot=(cx,cy,cz,tx,ty,tz,fov=50)=>{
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
 window.tbFirstShot=(x,y,z,tx,ty,tz)=>{
  walking=true;tour=false;transition=null;firstPerson=true;
  focus.set(x,y,z);
  const dx=x-tx,dy=(y+1.45)-ty,dz=z-tz;
  yaw=Math.atan2(dx,dz);
  tilt=-Math.asin(Math.max(-0.85,Math.min(0.85,dy/Math.hypot(dx,dy,dz))));
  player.root.visible=false;
  camera.fov=72;camera.updateProjectionMatrix();
  camera.rotation.set(-tilt,yaw,0,'YXZ');
  camera.position.set(x,y+1.45,z);
  draw(clock,true,0.016,focus);
 }
 window.tbRedraw=()=>draw(clock,walking,0.016,walking?focus:null);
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
  await p.goto('http://localhost/?spot=TEACH_TB')
  await p.waitForSelector('#load',{state:'detached',timeout:30000})
  await p.keyboard.press('h')

  // Helper to step along a polyline using real move(dx, dz) calls in 0.25m increments.
  const walkPath=async(label,start,waypoints)=>{
   let cur=await p.evaluate(([x,z,y])=>window.tbPlace(x,z,y),start)
   for(const [tx,tz] of waypoints){
    const dx=tx-cur[0],dz=tz-cur[1],len=Math.hypot(dx,dz),steps=Math.max(1,Math.ceil(len/.25))
    for(let i=0;i<steps;i++){
     cur=await p.evaluate(([sx,sz])=>window.tbStep(sx,sz),[dx/steps,dz/steps])
    }
    const err=Math.hypot(cur[0]-tx,cur[1]-tz)
    if(err>.45){
     console.log(`FAIL ${label}: wanted (${tx},${tz}), stopped at (${cur[0].toFixed(2)},${cur[1].toFixed(2)}, y=${cur[2].toFixed(2)})`)
     throw new Error(`${label} blocked before (${tx},${tz})`)
    }
   }
   console.log(`PASS ${label}: reached (${cur[0].toFixed(2)}, ${cur[1].toFixed(2)}, y=${cur[2].toFixed(2)})`)
   return cur
  }

  // 1. Main staircase continuous ascent 1F (0.6) -> 6F (18.1)
  const mainWps=[]
  for(let f=0;f<5;f++){
   mainWps.push([158.62,199.6],[158.62,194.6],[160.75,194.6],[160.75,201.0],[158.62,201.0])
  }
  const mainTop=await walkPath('Main stair 1F->6F',[158.62,201.0,0.6],mainWps)
  assert(Math.abs(mainTop[2]-18.1)<0.2,`Expected main top y=18.1, got ${mainTop[2]}`)

  // 2. Main <-> South balcony <-> East loggia on 1F and 6F
  const bal1=await walkPath('1F balcony main->east loggia',[158.62,203.55,0.6],[[214.0,203.55],[214.0,194.5]])
  assert(Math.abs(bal1[2]-0.6)<0.2)
  const bal6=await walkPath('6F balcony main->east loggia',[158.62,203.55,18.1],[[214.0,203.55],[214.0,194.5]])
  assert(Math.abs(bal6[2]-18.1)<0.2)

  // 3. East staircase continuous ascent 1F (0.6) -> 6F (18.1)
  const eastWps=[]
  for(let f=0;f<5;f++){
   eastWps.push([217.02,199.6],[217.02,194.6],[218.88,194.6],[218.88,201.2],[217.02,201.2])
  }
  const eastTop=await walkPath('East stair 1F->6F',[217.02,201.2,0.6],eastWps)
  assert(Math.abs(eastTop[2]-18.1)<0.2,`Expected east top y=18.1, got ${eastTop[2]}`)

  // 4. Both 1F front-to-back through-passages
  await walkPath('Main 1F through-passage S->N',[155.8,211.0,0.0],[[155.8,207.5],[155.8,192.0],[155.8,188.0]])
  await walkPath('East 1F through-passage S->N',[214.0,210.5,0.0],[[214.0,207.0],[214.0,192.0],[214.0,188.0]])

  // 5. 1F right under-stair stainless cage must block entering
  const cageProbe=await p.evaluate(()=>window.tbProbe(160.75,198.5,0.6))
  console.log('1F main right cage probe:',cageProbe)
  assert(cageProbe.blocked===true,'1F main right under-stair cage should be blocked')

  // Wait a couple frames helper + screenshot
  const snap=async(name,fn,args)=>{
   await p.evaluate(fn,args)
   await p.waitForTimeout(300)
   await p.evaluate(()=>window.tbRedraw())
   await p.waitForTimeout(120)
   await p.screenshot({path:path.join(shotDir,name)})
   console.log('SHOT:',name)
  }

  // Fast-shot helper option: reuse already-verified walkability unless --walk is passed
  await snap('tb_east_ext.png',([cx,cy,cz,tx,ty,tz,fov])=>window.tbShot(cx,cy,cz,tx,ty,tz,fov),[214.0,4.5,216.5,216.2,9.5,204.5,72])
  await snap('tb_east_canopy.png',([cx,cy,cz,tx,ty,tz,fov])=>window.tbShot(cx,cy,cz,tx,ty,tz,fov),[214.5,2.3,215.2,216.0,2.5,206.0,58])
  await snap('tb_east_through.png',([x,y,z,tx,ty,tz])=>window.tbFirstShot(x,y,z,tx,ty,tz),[214.0,0.6,207.2,214.6,1.8,192.0])
  await snap('tb_east_stairs.png',([x,y,z,tx,ty,tz])=>window.tbFirstShot(x,y,z,tx,ty,tz),[216.2,0.6,202.0,217.9,3.2,195.8])
  await snap('tb_main_foyer.png',([x,y,z,tx,ty,tz])=>window.tbFirstShot(x,y,z,tx,ty,tz),[158.0,0.6,205.2,158.4,2.1,197.0])
  await snap('tb_main_portal.png',([cx,cy,cz,tx,ty,tz,fov])=>window.tbShot(cx,cy,cz,tx,ty,tz,fov),[160.5,3.0,221.5,158.2,4.6,206.5,64])
  await snap('tb_main_tower.png',([cx,cy,cz,tx,ty,tz,fov])=>window.tbShot(cx,cy,cz,tx,ty,tz,fov),[165.5,8.5,221.5,158.0,15.5,205.5,68])
  await snap('tb_6f_balcony.png',([x,y,z,tx,ty,tz])=>window.tbFirstShot(x,y,z,tx,ty,tz),[158.5,18.1,203.5,214.0,18.8,203.5])
  await snap('tb_6f_east_loggia.png',([x,y,z,tx,ty,tz])=>window.tbFirstShot(x,y,z,tx,ty,tz),[205.5,18.1,203.5,214.5,18.8,202.0])

  assert.deepEqual(errors,[])
  console.log('ALL TEACH_TB TESTS PASSED')
 }finally{await browser.close()}
})()
