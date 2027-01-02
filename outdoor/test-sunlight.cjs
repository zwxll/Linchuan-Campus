// Run after node build.cjs. Observe the projection used by the rendered campus.
const {chromium}=require('playwright-core'),assert=require('node:assert/strict')
const {pathToFileURL}=require('node:url')
;(async()=>{
 const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader','--mute-audio']})
 try{
  const p=await browser.newPage({viewport:{width:1152,height:768}})
  const errors=[]
  p.on('pageerror',e=>errors.push(e.message))
  p.on('console',m=>{if(m.type()==='error'||/INVALID_/.test(m.text()))errors.push(m.text())})
  await p.addInitScript(()=>{
   const gl=WebGL2RenderingContext.prototype,lookup=gl.getUniformLocation,send=gl.uniformMatrix4fv
   const matrices=new WeakSet()
   gl.getUniformLocation=function(program,name){
    const location=lookup.call(this,program,name)
    if(location&&name==='actorMatrix')matrices.add(location)
    return location
   }
   gl.uniformMatrix4fv=function(location,transpose,data){
    if(matrices.has(location))window.projection=Array.from(data)
    return send.apply(this,arguments)
   }
  })
  await p.goto(pathToFileURL('../build/outdoor/漫游临川一中.html').href+'?walk&spot=TRACK',{timeout:60000})
  await p.waitForFunction(()=>window.projection,{},{timeout:60000})
  const capture=async minute=>{
   await p.evaluate(m=>{
    const slider=document.getElementById('timeSlider')
    if(document.getElementById('runTime').textContent==='暂停')document.getElementById('runTime').click()
    slider.value=m
    slider.dispatchEvent(new Event('input'))
    return new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>resolve())))
   },minute)
   await p.screenshot({path:'../build/outdoor/sunlight-'+minute+'.jpg',quality:92})
   return p.evaluate(()=>projection)
  }
  const morning=await capture(430),noon=await capture(735),afternoon=await capture(960)
  // The depth axis of the orthographic projection points away from the sun.
  assert.ok(morning[2]<0&&afternoon[2]>0&&Math.abs(noon[2])<.0001)
  assert.ok(-noon[6]>-morning[6]&&-noon[6]>-afternoon[6])
  await p.keyboard.down('a')
  await p.waitForFunction(v=>Math.hypot(projection[12]-v[12],projection[13]-v[13])>.001,afternoon,{timeout:12000})
  await p.keyboard.up('a')
  await capture(1040)
  await capture(1150)
  assert.deepEqual(errors,[])
  console.log('Morning, noon, afternoon, movement, sunset and night OK')
 }finally{await browser.close()}
})()
