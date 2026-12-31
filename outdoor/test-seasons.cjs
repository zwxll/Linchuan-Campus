const {chromium}=require('playwright-core'),assert=require('node:assert/strict')
;(async()=>{
 const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader','--mute-audio']})
 try{
 const p=await browser.newPage({viewport:{width:970,height:694},hasTouch:true})
 p.setDefaultTimeout(10000)
 const errors=[]
 p.on('pageerror',e=>{errors.push(e.message);console.log(e.stack.slice(0,300))})
 p.on('console',m=>{if(m.type()==='error')console.log(m.text().slice(0,350))})
 // Observe the actual snow draw calls and animation clock without exposing game internals.
 await p.addInitScript(()=>{
  const gl=WebGL2RenderingContext.prototype,draw=gl.drawArrays
  const clocks=new WeakMap()
  // Each winter tree has six limbs with eight four-sided, open cylinders per limb.
  window.branchFrames=0
  const instanced=gl.drawElementsInstanced
  gl.drawElementsInstanced=function(mode,count,type,offset,instances){
   if(instances>500&&count===6*8*4*6)window.branchFrames++
   return instanced.call(this,mode,count,type,offset,instances)
  }
  window.snowFrames=0
  gl.drawArrays=function(mode,...args){
   if(mode===this.POINTS){
    const program=this.getParameter(this.CURRENT_PROGRAM)
    if(!clocks.has(program))clocks.set(program,this.getUniformLocation(program,'time'))
    const clock=clocks.get(program)
    if(clock){
     window.snowFrames++;window.snowTime=this.getUniform(program,clock)
     window.snowCount=args[1]
     window.flakeScale=this.getUniform(program,this.getUniformLocation(program,'flakeScale'))
    }
   }
   return draw.call(this,mode,...args)
  }
 })
 await p.goto(require('node:url').pathToFileURL('../build/outdoor/漫游临川一中.html').href)
 await p.waitForSelector('#load',{state:'detached',timeout:50000})
 const shot=async name=>{await p.waitForTimeout(850);await p.screenshot({path:'../build/outdoor/'+name+'.jpg',quality:93});console.log(name)}
 const select=async (key,id)=>{if(!await p.isVisible('#seasonMenu'))await p.click('#seasons');await p.click('[data-'+key+'="'+id+'"]')}
 const season=id=>select('season',id)
 const uniform=id=>select('uniform',id)
 const outfit=async id=>assert.equal(await p.textContent('#uniformName'),await p.textContent('[data-uniform='+id+']'))
 await outfit('winter')
 await uniform('auto')
 await season('spring');await outfit('autumn');await shot('green')
 const radar=()=>p.locator('#radar').evaluate(c=>c.toDataURL())
 const green=await radar()
 await season('summer');await shot('summer');const summer=await radar();assert.notEqual(green,summer)
 await season('autumn');await outfit('autumn');await shot('autumn');assert.notEqual(green,await radar())
 assert.equal(await p.evaluate(()=>branchFrames),0)
 assert.equal(await p.evaluate(()=>snowFrames),0)
 assert(await p.isHidden('#snowControls'))
 await season('winter');await outfit('winter');await shot('winter')
 const preset=value=>select('snow',value)
 const amount=async value=>{
  assert.equal(await p.inputValue('#snowIntensity'),String(value))
  assert.equal(await p.textContent('#snowValue'),value+'%')
 }
 await amount(50)
 const normal=await p.evaluate(()=>snowCount)
 assert(normal>0)
 assert(await p.evaluate(()=>branchFrames>0))
 const snowy=await radar()
 await preset(0);await amount(0);await outfit('winter')
 await shot('winter-dry');assert.notEqual(snowy,await radar())
 const stopped=await p.evaluate(()=>snowFrames)
 await p.waitForTimeout(350)
 assert.equal(await p.evaluate(()=>snowFrames),stopped)
 await preset(25);await amount(25)
 await p.waitForFunction(n=>snowCount>0&&snowCount<n&&flakeScale<1,normal)
 await preset(100);await amount(100);await shot('winter-snow')
 await p.waitForFunction(n=>snowCount>n&&flakeScale>1,normal)
 await p.locator('#snowIntensity').press('ArrowLeft')
 await amount(99)
 await season('spring');assert(await p.isHidden('#snowControls'))
 await season('winter');await amount(99)
 await preset(50);await p.waitForFunction(n=>snowCount===n&&flakeScale===1,normal)
 const snowTime=()=>p.evaluate(()=>window.snowTime)
 await p.waitForFunction(t=>window.snowTime>t,await snowTime())
 await p.keyboard.press('p')
 const frozen=await snowTime()
 await p.waitForTimeout(350)
 assert.equal(await snowTime(),frozen)
 await p.keyboard.press('p')
 await p.waitForFunction(t=>window.snowTime>t,frozen)
 await season('summer');assert.equal(summer,await radar())
 const bareFrames=await p.evaluate(()=>branchFrames)
 await p.waitForTimeout(400)
 assert.equal(await p.evaluate(()=>branchFrames),bareFrames)
 const frames=await p.evaluate(()=>snowFrames)
 await p.waitForTimeout(350)
 assert.equal(await p.evaluate(()=>snowFrames),frames)
 await season('winter')
 await p.waitForFunction(n=>snowFrames>n,frames)
 await uniform('summer');await season('autumn');await outfit('summer')
 await uniform('auto');await outfit('autumn')
 await p.click('#walk');await p.click('#depart');await p.waitForTimeout(900);await p.keyboard.press('c')
 for(const id of ['autumn','spring','summer','winter']){
  await season(id);await outfit(id==='spring'?'autumn':id);await p.click('#seasons')
  if(id==='summer')await p.keyboard.press('2')
  await shot('look-'+id)
 }
 await p.setViewportSize({width:375,height:812});await season('spring');await shot('season-mobile')
 await p.setViewportSize({width:820,height:390});await season('winter')
 await p.tap('[data-snow="100"]');await amount(100);await shot('season-landscape')
 const box=await p.locator('#seasonMenu').boundingBox()
 assert(box.y+box.height<=390)
 await p.tap('#seasons');await p.tap('#seasons');await p.tap('[data-season=autumn]');await outfit('autumn')
 await p.reload();await p.waitForSelector('#load',{state:'detached',timeout:50000})
 await season('winter');await amount(100)
 assert.deepEqual(errors,[])
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
