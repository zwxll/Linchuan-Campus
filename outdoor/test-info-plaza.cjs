const {chromium}=require('playwright-core'),fs=require('fs'),path=require('path'),assert=require('node:assert')
;(async()=>{
 const dir='../build/outdoor/'
 const shotDir='C:/Users/86177/.gemini/antigravity/brain/795b142b-9870-42e4-be7f-b50e9ee892b9/scratch'
 fs.mkdirSync(shotDir,{recursive:true})
 const src=fs.readFileSync('main.js','utf8').replace('function move(dx,dz){',`
 window.ipPlace=(x,z,y=0)=>{
  visit('INFO',true,[x,z],false)
  transition=null;stepGoal=null;focus.set(x,y,z)
  return [focus.x,focus.z,focus.y]
 }
 window.ipStep=(dx,dz)=>{move(dx,dz);return [focus.x,focus.z,focus.y]}
 window.ipShot=(cx,cy,cz,tx,ty,tz,fov=56)=>{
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
 window.ipRedraw=()=>draw(clock,walking,0.016,walking?focus:null);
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
  await p.goto('http://localhost/?spot=INFO')
  await p.waitForSelector('#load',{state:'detached',timeout:45000})
  await p.keyboard.press('h')

  const walkSeg=async(label,start,waypoints,minY=null)=>{
   let cur=start?await p.evaluate(([x,z,y])=>window.ipPlace(x,z,y),start):null
   for(const [tx,tz] of waypoints){
    const dx=tx-cur[0],dz=tz-cur[1],steps=Math.max(1,Math.ceil(Math.hypot(dx,dz)/.25))
    for(let i=0;i<steps;i++)cur=await p.evaluate(([sx,sz])=>window.ipStep(sx,sz),[dx/steps,dz/steps])
    const err=Math.hypot(cur[0]-tx,cur[1]-tz)
    assert(err<.75,`${label} stopped at (${cur[0].toFixed(2)},${cur[1].toFixed(2)},y=${cur[2].toFixed(2)}) wanted (${tx},${tz})`)
   }
   if(minY!==null)assert(cur[2]>=minY,`${label} height ${cur[2].toFixed(2)} < ${minY}`)
   console.log(`PASS ${label}: reached (${cur[0].toFixed(2)}, ${cur[1].toFixed(2)}, y=${cur[2].toFixed(2)})`)
  }

  // Climb INFO 3-sided grand staircase from ALL THREE ground approaches onto deep terrace (y=3.52)!
  await walkSeg('INFO grand stair S->N',[106.0,29.6,0.04],[[106.0,18.0]],3.4)
  await walkSeg('INFO grand stair W->E->N',[91.0,26.5,0.04],[[99.5,26.5],[101.0,24.4],[106.0,18.0]],3.4)
  await walkSeg('INFO grand stair E->W->N',[121.0,26.5,0.04],[[112.5,26.5],[111.0,24.4],[106.0,18.0]],3.4)
  // Walk out onto deep left flanking terrace balcony!
  await walkSeg('INFO terrace center->left wing',[106.0,18.0,3.52],[[95.5,18.5],[95.5,23.2]],3.4)
  // Verify Flagpole raised circular terrace & 3-step N/S access (zero drop-off!)
  await walkSeg('Flagpole S steps->platform',[105.0,74.5,0.05],[[105.0,68.8]],0.44)
  await walkSeg('Flagpole terrace around E->N',[105.0,68.8,0.48],[[108.5,65.0],[105.0,61.2]],0.44)
  await walkSeg('Flagpole N steps descent',[105.0,61.2,0.48],[[105.0,55.5]])
  // Verify dual plazas & expanded forecourt walkability
  await walkSeg('PLAZA_1 walk',[30.0,70.0,0.05],[[48.0,70.0]])
  await walkSeg('PLAZA_2 walk',[160.0,70.0,0.05],[[182.0,70.0]])
  await walkSeg('INFO forecourt E->W',[128.0,34.0,0.05],[[84.0,34.0]])

  const snap=async(name,args)=>{
   await p.evaluate(([cx,cy,cz,tx,ty,tz,fov])=>window.ipShot(cx,cy,cz,tx,ty,tz,fov),args)
   await p.waitForTimeout(300)
   await p.evaluate(()=>window.ipRedraw())
   await p.waitForTimeout(120)
   await p.screenshot({path:path.join(shotDir,name)})
   console.log('SHOT:',name)
  }

  // 4 targeted QA screenshots matching Figs 1-5
  await snap('ip4_flag_steps.png',[105.0,2.3,75.5,105.0,0.7,65.0,56])
  await snap('ip4_forecourt_front.png',[106.0,2.8,50.5,106.0,4.6,18.0,58])
  await snap('ip4_forecourt_oblique.png',[98.0,2.4,38.5,124.0,0.4,36.5,56])
  await snap('ip4_aerial_north.png',[105.0,32.0,82.0,105.0,1.5,42.0,60])

  assert.deepEqual(errors,[])
  console.log('ALL INFO PLAZA V4 TESTS PASSED')
 }finally{await browser.close()}
})()
