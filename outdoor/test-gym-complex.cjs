const {chromium}=require('playwright-core'),fs=require('fs'),path=require('path'),assert=require('node:assert')
;(async()=>{
 const dir='../build/outdoor/'
 const shotDir='C:/Users/86177/.gemini/antigravity/brain/795b142b-9870-42e4-be7f-b50e9ee892b9/scratch'
 fs.mkdirSync(shotDir,{recursive:true})
 const src=fs.readFileSync('main.js','utf8').replace('function move(dx,dz){',`
 window.gcPlace=(x,z,y=0)=>{
  visit('GYM',true,[x,z],false)
  transition=null;stepGoal=null;focus.set(x,y,z)
  return [focus.x,focus.z,focus.y]
 }
 window.gcStep=(dx,dz)=>{move(dx,dz);return [focus.x,focus.z,focus.y]}
 window.gcShot=(cx,cy,cz,tx,ty,tz,fov=58)=>{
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
 window.gcRedraw=()=>draw(clock,walking,0.016,walking?focus:null);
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
  await p.goto('http://localhost/?spot=GYM')
  await p.waitForSelector('#load',{state:'detached',timeout:45000})
  await p.keyboard.press('h')

  const walkSeg=async(label,start,waypoints,minY=null)=>{
   let cur=start?await p.evaluate(([x,z,y])=>window.gcPlace(x,z,y),start):null
   for(const [tx,tz] of waypoints){
    const dx=tx-cur[0],dz=tz-cur[1],steps=Math.max(1,Math.ceil(Math.hypot(dx,dz)/.25))
    for(let i=0;i<steps;i++)cur=await p.evaluate(([sx,sz])=>window.gcStep(sx,sz),[dx/steps,dz/steps])
    const err=Math.hypot(cur[0]-tx,cur[1]-tz)
    assert(err<.85,`${label} stopped at (${cur[0].toFixed(2)},${cur[1].toFixed(2)},y=${cur[2].toFixed(2)}) wanted (${tx},${tz})`)
   }
   if(minY!==null)assert(cur[2]>=minY,`${label} height ${cur[2].toFixed(2)} < ${minY}`)
   console.log(`PASS ${label}: reached (${cur[0].toFixed(2)}, ${cur[1].toFixed(2)}, y=${cur[2].toFixed(2)})`)
  }

  // 1. South GYM entrance into interior courts
  await walkSeg('GYM South door S->N',[-75.5,29.0,0.04],[[-75.5,14.0],[-75.5,1.0],[-89.0,1.0]],0.08)
  // 2. East GYM entrance from east brick promenade into basketball court
  await walkSeg('GYM East door E->W',[-43.2,3.5,0.04],[[-52.0,3.5]],0.08)
  // 3. South cross_path culvert bridge crossing
  await walkSeg('South culvert road W->E',[-58.0,35.8,0.04],[[-40.0,35.8]])
  // 4. North Lake open hexagonal stone bridge W->center->E
  await walkSeg('North Lake hex bridge W->center',[-86.0,-44.5,0.04],[[-76.5,-42.5],[-65.0,-40.0]],0.50)
  await walkSeg('North Lake hex bridge center->E',[-65.0,-40.0,0.55],[[-54.0,-37.8],[-44.0,-35.0]])

  const snap=async(name,args)=>{
   await p.evaluate(([cx,cy,cz,tx,ty,tz,fov])=>window.gcShot(cx,cy,cz,tx,ty,tz,fov),args)
   await p.waitForTimeout(300)
   await p.evaluate(()=>window.gcRedraw())
   await p.waitForTimeout(120)
   await p.screenshot({path:path.join(shotDir,name)})
   console.log('SHOT:',name)
  }

  // 8 targeted QA screenshots matching Figs 3-11 (split Fig 10 ground view & Fig 11 high aerial!)
  await snap('gym_culvert_fig3.png',[-49.3,2.2,35.5,-50.2,1.4,48.0,60])
  await snap('gym_east_canal_fig4.png',[-41.5,2.4,24.0,-41.8,4.5,-18.0,58])
  await snap('gym_south_facade_fig5.png',[-60.0,2.4,37.5,-94.0,6.0,22.0,58])
  await snap('gym_east_door_fig6.png',[-34.5,2.6,10.0,-47.0,5.2,3.5,64])
  await snap('gym_interior_courts_fig78.png',[-96.0,2.6,-12.0,-72.0,3.8,12.0,66])
  await snap('gym_interior_annex_fig9.png',[-74.0,2.8,6.0,-112.0,4.2,-10.0,68])
  await snap('gym_north_facade_fig10.png',[-104.0,2.6,-36.0,-72.0,6.2,-25.0,62])
  await snap('gym_north_lake_aerial_fig11.png',[-36.0,38.0,-14.0,-82.0,5.0,-48.0,64])

  assert.deepEqual(errors,[])
  console.log('ALL GYM COMPLEX TESTS PASSED')
 }finally{await browser.close()}
})()
