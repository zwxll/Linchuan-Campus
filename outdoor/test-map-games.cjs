const {chromium}=require('playwright-core'),assert=require('node:assert/strict')
const {pathToFileURL}=require('node:url')
;(async()=>{
 const browser=await chromium.launch({channel:'chrome',args:['--mute-audio','--enable-unsafe-swiftshader']})
 try{
  const p=await browser.newPage({viewport:{width:1280,height:900}})
  const errors=[]
  p.on('pageerror',e=>errors.push(e.message))
  p.setDefaultTimeout(40000)
  await p.goto(pathToFileURL('../build/outdoor/漫游临川一中.html').href)
  for(const [i,game] of ['运球投篮','点球挑战','带球突破','乒乓球','网球'].entries()){
   await p.click('#search')
   await p.click('#gamePlaces')
   const rows=p.locator('#results button')
   assert.equal(await rows.count(),5)
   if(!i){
    await p.screenshot({path:'../build/outdoor/map-games.jpg'})
    await p.fill('#query','足球')
    assert.equal(await rows.count(),2)
    await p.fill('#query','')
    await p.click('#enterablePlaces')
    assert.ok(await rows.count()>0)
    await p.click('#allPlaces')
    assert.ok(await rows.count()>20)
    await p.click('#gamePlaces')
   }
   await rows.filter({hasText:game}).click()
   const title=p.locator(i===4?'#tennis h2':i===3?'#pingpong h2':i?'#football h2':'#basketball h2')
   await title.waitFor()
   assert.ok((await title.innerText()).includes(game))
   assert.equal(await p.isVisible('#footballModes'),false)
   await p.keyboard.press('Escape')
   await p.waitForSelector('#hoopPrompt')
   console.log(game,'OK')
  }
  assert.deepEqual(errors,[])
 }finally{await browser.close()}
})()
