const {chromium}=require('playwright-core'),fs=require('node:fs'),assert=require('node:assert/strict')
;(async()=>{
 const src=fs.readFileSync('main.js','utf8').replace('function move(dx,dz){',`
 window.tryJump=(x,z,dx,dz,frames,jump=true)=>{
  visit('B_S',true,[x,z],false)
  transition=null;stepGoal=null;yaw=heading=-Math.PI/2
  focus.set(x,surface(x,z)??0,z)
  if(jump)$('jump').onclick()
  const path=[]
  for(let i=0;i<54;i++){
   if(i<frames)move(dx/frames,dz/frames)
   update(1/60,i*1000/60)
   path.push(player.root.position.y)
  }
  return {x:focus.x,y:focus.y,z:focus.z,top:Math.max(...path),feet:path.at(-1)}
 }
 window.walkTop=(dx,dz)=>{
  move(dx,dz)
  const drop=jumpY
  for(let i=0;i<32;i++)update(1/60,i*1000/60)
  return [focus.x,focus.y,focus.z,drop]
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
  const jump=(...args)=>p.evaluate(a=>window.tryJump(...a),args)
  const walk=(x,z)=>p.evaluate(a=>window.walkTop(...a),[x,z])
  const stop=await jump(-50.8,238,.8,0,30,false)
  assert.ok(stop.x<-50.2)
  const landed=await jump(-50.8,238,.8,0,30)
  console.log('south',landed)
  assert.equal(landed.y,.52)
  assert.ok(landed.top<.91&&Math.abs(landed.feet-.528)<.01)
  await p.screenshot({path:'../build/outdoor/bench-landing.jpg'})
  assert.equal((await walk(0,.66))[1],.52)
  const off=await walk(.65,0)
  assert.ok(off[1]<.12&&off[3]>.35)
  const pit=await jump(-48.6,238.22,.77,0,27)
  assert.equal(pit.y,.22)
  assert.equal((await walk(.16,0))[1],.12)
  assert.equal((await walk(-.16,0))[1],.22)
  assert.ok((await walk(.85,0))[0]<-47.5)
  for(const [x,z,dx,dz,h] of [[2.2,277,.8,0,.56],[18.7,257.85,0,.9,.52],[-43.9,11.6,-.83,0,.54],[-17.5,257.6,0,.8,.52],[171.5+.8,-22,-.8,0,.5]]){
   const result=await jump(x,z,dx,dz,31)
   console.log(x,z,result.y)
   assert.equal(result.y,h)
  }
 }finally{await browser.close()}
})()
