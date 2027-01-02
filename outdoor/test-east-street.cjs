const {chromium}=require('playwright-core'),fs=require('fs'),assert=require('node:assert/strict')
;(async()=>{
 const dir='../build/outdoor/'
 const src=fs.readFileSync('main.js','utf8').replace('function loop(t){',`
 window.view=([x,y,z,a,b,c,fov])=>{
  window.frozen=true
  player.root.visible=false
  camera.fov=fov;camera.updateProjectionMatrix()
  camera.position.set(x,y,z);camera.lookAt(a,b,c)
  draw(clock,false,.016,null)
 }
 window.checkStreets=()=>{
  const city=scene.getObjectByName('surrounding-city')
  const ray=(x,y,z,dx,dy,dz,far)=>new T.Raycaster(new T.Vector3(x,y,z),new T.Vector3(dx,dy,dz),0,far).intersectObject(city,true)
  const surface=ray(320,3,41,0,-1,0,4)[0],color=new T.Color()
  surface.object.getColorAt(surface.instanceId,color)
  return {
   closed:[3.4,7,10.6].every(z=>ray(300,1.4,z,1,0,0,5).length>0),
   concrete:Math.min(color.r,color.g,color.b)>.32,
   shops:Array.from({length:13},(_,i)=>{
     const z=61+i*20
     const top=x=>ray(x,16,z,0,-1,0,16)[0]?.point.y
     return {ridge:top(301.5),eave:top(298),floors:[2,5.5,8.6].every(y=>ray(296,y,z-2.5,1,0,0,3).length>0)}
   }),
   clearEnd:ray(296,2,316,1,0,0,10).length===0,
   canal:[-281,-278,-275].map(x=>ray(x,55,-112,0,-1,0,55).length),
   lane:[38,41,44].map(z=>ray(288,1.5,z,1,0,0,185).length),
   road:[289,304,320,353,395,456].map(x=>ray(x,3,41,0,-1,0,5)[0]?.point.y)
  }
 }
 function loop(t){if(window.frozen)return;`)
 const app=require('esbuild').buildSync({stdin:{contents:src,resolveDir:process.cwd()},bundle:true,minify:true,loader:{'.mp3':'binary'},write:false}).outputFiles[0].text
 const offline=fs.readFileSync(dir+'漫游临川一中.html','utf8')
 const html=offline.slice(0,offline.indexOf("';\n",offline.indexOf(",mask='"))+3)+app.replaceAll('</script','<\\/script')+'</script></body></html>'
 const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader','--mute-audio']})
 try{
  const p=await browser.newPage({viewport:{width:1152,height:680}})
  const errors=[]
  p.on('pageerror',e=>{console.log(e.message);errors.push(e.message)})
  p.on('console',m=>{if(m.type()==='error'||/INVALID_/.test(m.text())){if(!errors.length)console.log(m.text());errors.push(m.text().slice(0,100))}})
  await p.route('**/*',r=>r.request().isNavigationRequest()?r.fulfill({body:html,contentType:'text/html'}):r.abort())
  await p.goto('http://localhost/?spot=EAST_GATE')
  await p.waitForSelector('#load',{state:'detached',timeout:60000})
  await p.evaluate(()=>{
   if(document.getElementById('runTime').textContent==='暂停')document.getElementById('runTime').click()
   const s=document.getElementById('timeSlider');s.value=860;s.dispatchEvent(new Event('input'))
   document.querySelectorAll('body>*:not(canvas)').forEach(o=>o.style.visibility='hidden')
  })
  for(const [name,view] of Object.entries({
   canal:[-227,52,-53,-274,6,-112,42],
   row:[99,90,93,301,6,163,44],
   rowEnd:[236,25,339,301,6,281,39],
   front:[205,28,60,305,6,48,38],
   frontage:[256,19,39,302,5.8,77,32],
   east:[210,65,61,325,8,39,47],
   gate:[201,1.82,42,291,8,32,31],
   apartments:[226,4,68,310,13,7,31],
   plaza:[70,48,65,255,12,60,32]
  })){
   await p.evaluate(v=>window.view(v),view)
   await p.screenshot({path:dir+'district-'+name+'.jpg',quality:93})
  }
  const {canal,lane,road,closed,concrete,shops,clearEnd}=await p.evaluate(()=>window.checkStreets())
  console.log({canal,lane,road,closed,concrete,shops,errors:errors.length})
  assert.deepEqual(canal,[0,0,0])
  assert.deepEqual(lane,[0,0,0])
  assert.ok(road.every(y=>Math.abs(y+.03)<.02))
  assert.ok(closed,'north wall must be continuous')
  assert.ok(concrete,'side street should be light concrete')
  assert.ok(clearEnd,'leave the end of the block clear')
  assert.ok(shops.every(({ridge,eave,floors})=>floors&&eave>10&&ridge>eave+.8&&ridge<13),'three storeys and pitched roofs along the avenue')
  assert.equal(errors.length,0,errors[0])
 }finally{await browser.close()}
})()