const {chromium}=require('playwright-core')
const {pathToFileURL}=require('node:url')
const assert=require('node:assert/strict')

;(async()=>{
 const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader','--mute-audio']})
 try{
  const p=await browser.newPage({viewport:{width:960,height:640}})
  const errors=[]
  p.on('pageerror',e=>errors.push(e.message))
  p.setDefaultTimeout(45000)
  await p.goto(pathToFileURL('../build/outdoor/漫游临川一中.html').href)
  await p.click('#search')
  await p.fill('#query','点球')
  await p.click('#results button')
  await p.waitForSelector('#hoopPrompt')
  assert.match(await p.innerText('#hoopPrompt'),/足球/)
  await p.keyboard.press('e')
  await p.waitForSelector('#footballModes')
  assert.equal(await p.isVisible('#kick'),false)
  await p.screenshot({path:'../build/outdoor/football-modes.jpg'})
  await p.keyboard.press('Escape')
  await p.waitForSelector('#hoopPrompt')
  await p.click('#hoopPrompt')
  await p.click('#playBreak')
  assert.equal(await p.innerText('#football h2'),'带球突破')
  await p.keyboard.press('Escape')
  await p.waitForSelector('#hoopPrompt')
  await p.keyboard.press('e')
  await p.waitForSelector('#footballModes')
  await p.keyboard.press('1')
  await p.waitForSelector('#kick')
  const status=p.locator('#football output')
  for(const [power,expected] of [[.86,'进球！'],[.56,'被扑出'],[1,'打高了'],[.94,'击中横梁'],[.86,'进球！']]){
   await p.keyboard.down('Space')
   await p.evaluate(strength=>{
    // Set release power and keep the keeper central for reproducible outcomes.
    document.querySelector('#football progress').value=strength
    const random=Math.random
    Math.random=()=>0
    try{window.dispatchEvent(new KeyboardEvent('keyup',{code:'Space'}))}
    finally{Math.random=random}
   },power)
   await p.keyboard.up('Space')
   await p.waitForFunction(()=>['进球！','被扑出','打高了','击中横梁','偏出球门'].includes(document.querySelector('#football output').value))
   console.log(power,await status.textContent())
   assert.equal(await status.textContent(),expected)
   await p.waitForFunction(()=>!document.querySelector('#kick').disabled)
  }
  assert.match(await status.textContent(),/本轮进球 2/)
  await p.keyboard.down('Space')
  assert.match(await p.textContent('#kickScore'),/0 球 .*0 脚/)
  await p.keyboard.up('Space')
  await p.keyboard.press('Escape')
  await p.waitForSelector('#hoopPrompt')
  assert.deepEqual(errors,[])
  console.log('penalties OK')
 }finally{await browser.close()}
})()
