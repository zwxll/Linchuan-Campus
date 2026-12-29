const {chromium}=require('playwright-core'),fs=require('fs'),assert=require('node:assert')
;(async()=>{
 const dir='../build/outdoor/'
 const src=fs.readFileSync('main.js','utf8').replace('function move(dx,dz){',`
 window.shiftWalk=(dx,dz)=>{
  move(dx,dz)
  return [focus.x,focus.z,focus.y]
 }
 window.testWalk=(x,z,dx,dz)=>{
  visit('HALL',true,[x,z],false)
  return window.shiftWalk(dx,dz)
 }
 function move(dx,dz){`)
 const app=require('esbuild').buildSync({stdin:{contents:src,resolveDir:process.cwd()},bundle:true,minify:true,loader:{'.mp3':'binary'},write:false}).outputFiles[0].text
 const offline=fs.readFileSync(dir+'漫游临川一中.html','utf8')
 const html=offline.slice(0,offline.indexOf("';\n",offline.indexOf(",mask='"))+3)+app.replaceAll('</script','<\\/script')+'</script></body></html>'
 const browser=await chromium.launch({channel:'chrome',headless:true,args:['--enable-unsafe-swiftshader','--mute-audio']})
 try{
  const p=await browser.newPage({viewport:{width:1080,height:600}})
  const errors=[]
  p.on('pageerror',e=>{errors.push(e.message);console.log(e.message.slice(0,250))})
  p.on('console',m=>{if(m.type()==='error')console.log(m.text().slice(0,200))})
  await p.route('**/*',r=>r.request().isNavigationRequest()?r.fulfill({body:html,contentType:'text/html'}):r.abort())
  await p.goto('http://localhost/?spot=HALL')
  await p.waitForSelector('#load',{state:'detached',timeout:30000})
  await p.keyboard.press('h')
  // Ground-level route runs straight through the hollow lightwell, while the south terrace sits at 3.4 m behind the north rail.
  for(const [a,expected] of [
   [[203,219,0,16],[203,235,0]],
   [[199.35,219,0,6],[199.35,225,1.62]],
   [[199.35,219,0,10],[199.35,229,3.15]],
   [[194,272,0,-5],[194,267,0]],
   [[155,301,75,0],[230,301,0]],
   [[230,301,0,-68],[230,233,0]],
   [[215,302,0,-21],[215,281,0]],
   [[185,301,0,-39],[185,262,0]],
   [[182,297,0,-35],[182,262,0]],
   [[166,298,0,-34],[166,264,3.4]],
   [[229,268,-36,0],[193,268,0]],
   [[140,248,41,0],[181,248,0]],
   [[171.75,217,0,15],[171.75,232,0]]
  ]){
   const result=await p.evaluate(a=>window.testWalk(...a),a)
   console.log(a,result)
   assert(result.every((v,i)=>Math.abs(v-expected[i])<.05))
  }
  const turns=await p.evaluate(()=>{
   window.testWalk(182,297,0,-19)
   window.shiftWalk(24,0)
   return window.shiftWalk(0,-10)
  })
  console.log('court',turns)
  assert(Math.abs(turns[0]-206)<.05&&Math.abs(turns[1]-268)<.05&&turns[2]===0)
  const terraceWalk=await p.evaluate(()=>{
   window.testWalk(166,298,0,-17)
   const along=window.shiftWalk(28,0)
   const blocked=window.shiftWalk(0,-8)
   return {along,blocked}
  })
  console.log('terrace',terraceWalk)
  assert(Math.abs(terraceWalk.along[0]-194)<.05&&Math.abs(terraceWalk.along[2]-3.4)<.05)
  assert(terraceWalk.blocked[1]>276.5&&Math.abs(terraceWalk.blocked[2]-3.4)<.05)
  const [x]=await p.evaluate(()=>window.testWalk(230,243,-12,0))
  assert(x>221.5&&x<222.3)
  assert.deepEqual(errors,[])
 }finally{await browser.close()}
})()
