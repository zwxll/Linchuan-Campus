const {chromium}=require('playwright-core')
const {pathToFileURL}=require('node:url')
const assert=require('node:assert/strict')

;(async()=>{
 const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader','--mute-audio']})
 try{
  for(const id of ['B_S','B_N']){
   const p=await browser.newPage({viewport:{width:960,height:640}})
   const errors=[]
   p.on('pageerror',e=>errors.push(e.message))
   p.setDefaultTimeout(60000)
   await p.goto(pathToFileURL('../build/outdoor/漫游临川一中.html').href+'?walk&spot='+id)
   await p.waitForSelector('#hoopPrompt')
   if(id==='B_N'){
    await p.keyboard.press('3')
    await p.click('#hoopPrompt')
   }else await p.keyboard.press('e')
   await p.waitForSelector('#shoot')
   assert.equal(await p.locator('#basketball input[type=range]').count(),0)
   const mark=()=>p.locator('.shot-meter').evaluate(el=>parseFloat(el.style.getPropertyValue('--target')))
   async function finishShot(expected,total){
    await p.evaluate(hit=>{
     const meter=document.querySelector('.shot-meter')
     document.querySelector('#basketball progress').value=hit?parseFloat(meter.style.getPropertyValue('--target'))/100:0
     window.dispatchEvent(new KeyboardEvent('keyup',{code:'Space'}))
    },expected)
    await p.keyboard.up('Space')
    if(expected){
     await p.waitForSelector('#rimScore')
     assert.equal(await p.textContent('#rimScore'),'+'+expected)
     await p.screenshot({path:'../build/outdoor/score-'+id+'-'+expected+'.jpg'})
    }
    await p.waitForFunction(()=>!document.querySelector('#shoot').disabled)
    await p.waitForSelector('#rimScore',{state:'hidden'})
    await p.waitForFunction(text=>document.querySelector('#basketball output').value.includes(text),total)
   }
   const near=await mark()
   await p.keyboard.down('Space')
   await finishShot(2,'2 分 · 命中 1 / 1')
   await p.keyboard.down('s')
   await p.waitForFunction(()=>parseFloat(document.querySelector('#basketball output').value)>7.2)
   await p.keyboard.up('s')
   await p.keyboard.down('d')
   const back=await mark()
   await p.waitForFunction(start=>parseFloat(document.querySelector('.shot-meter').style.getPropertyValue('--target'))>start+2,back)
   await p.keyboard.up('d')
   assert.ok(await mark()>near)
   await p.keyboard.down('Space')
   const locked=await mark()
   await p.keyboard.down('s')
   await p.waitForFunction(()=>document.querySelector('#basketball progress').value>.12)
   await p.keyboard.up('s')
   assert.equal(await mark(),locked)
   await finishShot(3,'5 分 · 命中 2 / 2')
   await p.keyboard.down('Space')
   await finishShot(0,'5 分 · 命中 2 / 3')
   await p.keyboard.press('Escape')
   await p.waitForSelector('#basketball',{state:'hidden'})
   await p.keyboard.press('e')
   assert.equal(await p.isVisible('#shoot'),false)
   assert.deepEqual(errors,[])
   console.log(id,'OK')
   await p.close()
  }
 }finally{await browser.close()}
})()
