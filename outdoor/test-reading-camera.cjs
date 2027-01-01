const {chromium}=require('playwright-core'),fs=require('node:fs'),assert=require('node:assert/strict')
;(async()=>{
 const src=fs.readFileSync('main.js','utf8').replace('function move(dx,dz){',`
 window.readingView=(x,z,angle,pitch,first=false)=>{
  transition=null;firstPerson=first;followDistance=Infinity
  focus.set(x,14.4,z);yaw=heading=angle;tilt=pitch
  update(1/60,performance.now())
  return [...camera.position.toArray(),player.root.visible]
 }
 function move(dx,dz){`)
 const app=require('esbuild').buildSync({stdin:{contents:src,resolveDir:process.cwd()},bundle:true,minify:true,loader:{'.mp3':'binary'},write:false}).outputFiles[0].text
 const offline=fs.readFileSync('../build/outdoor/漫游临川一中.html','utf8')
 const html=offline.slice(0,offline.indexOf("';\n",offline.indexOf(",mask='"))+3)+app.replaceAll('</script','<\\/script')+'</script></body></html>'
 const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader','--mute-audio']})
 try{
  const p=await browser.newPage({viewport:{width:960,height:640}})
  p.on('pageerror',e=>console.error(e.message))
  await p.route('**/*',r=>r.request().isNavigationRequest()?r.fulfill({body:html,contentType:'text/html'}):r.abort())
  await p.goto('http://localhost/?walk&spot=B_S')
  await p.waitForSelector('#hoopPrompt',{timeout:50000})
  await p.click('#search');await p.fill('#query','阅览室');await p.click('#results button')
  const view=(...args)=>p.evaluate(a=>window.readingView(...a),args)
  const ceiling=await view(71.1,152,0,.59)
  console.log('ceiling',ceiling)
  await p.waitForTimeout(450)
  await p.screenshot({path:'../build/outdoor/reading-camera.jpg'})
  assert.ok(ceiling[1]<17.45&&ceiling[3])
  for(const a of [0,Math.PI/2,Math.PI,-Math.PI/2]){
   for(const pitch of [.3,.6,1.1]){
    const [x,y,z,visible]=await view(71.1,152,a,pitch)
    assert.ok(y<17.46&&x>65.5&&x<76.7&&z>147.35&&z<157.35&&visible)
   }
  }
  const beam=await view(68.35,153.5,0,.46)
  assert.ok(beam[1]<17.32)
  const wall=await view(71.2,156.558,0,.1)
  assert.ok(wall[2]<157.43)
  const door=await view(66.8,156.558,-Math.PI/2,.06)
  assert.ok(door[0]<65.25)
  const back=await view(64,156.558,Math.PI/2,.06)
  assert.ok(back[0]>65.55)
  const eye=await view(71.1,152,0,.59,true)
  assert.ok(Math.abs(eye[1]-16)<.05)
  console.log('ceiling, beam, turning, doorway and first person OK')
 }finally{await browser.close()}
})()
