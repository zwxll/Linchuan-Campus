const {chromium}=require('playwright-core'),fs=require('fs'),assert=require('node:assert')
;(async()=>{
 const dir='../build/outdoor/'
 const src=fs.readFileSync('main.js','utf8').replace('function move(dx,dz){',`
 window.streetState=()=>{
  const m=scene.getObjectByName('学成路 · 文景苑沿街立面')
  return [m.visible,m.material.emissiveIntensity]
 }
 window.goldVisible=()=>scene.children.some(m=>m.material?.name==='南门题金'&&m.visible)
 window.gateView=(x,y,z,r,t,d)=>{focus.set(x,y,z);yaw=r;tilt=t;dist=d}
 window.testWalk=(x,z,dx,dz)=>{
  visit('GATE',true,[x,z],false)
  move(dx,dz)
  return [focus.x,focus.z]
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
  await p.goto('http://localhost/?spot=GATE')
  await p.waitForSelector('#load',{state:'detached',timeout:30000})
  await p.keyboard.press('h')
  for(const [key,...v] of [['front',103.75,3.2,308,0,.005,20],['west',62.35,1,320,1.1,.09,7],['east',141,1.5,316,-.82,.07,11],['wide',102,4,309,.09,.14,58],['street',105,13,365,Math.PI,-.235,48],['shops',105,4,365,Math.PI,-.11,19],
   ['aerial',103,10,363,Math.PI,.52,139],['side',64,15,365,2.2,-.205,58],
   ['night',103.75,2,308,0,.02,19],['street-night',105,11,365,Math.PI,-.19,46]]){
   if(key==='night'){await p.keyboard.press('h');await p.locator('#light').evaluate(el=>{el.click();el.click()});await p.keyboard.press('h')}
   await p.evaluate(v=>window.gateView(...v),v)
   await p.waitForTimeout(1150)
   if(key==='street'||key==='street-night'){
    const [visible,light]=await p.evaluate(()=>window.streetState())
    assert(visible);assert.equal(light>0,key==='street-night')
   }
   if(key==='wide')assert(await p.evaluate(()=>window.goldVisible()),'School name missing at 58 m')
   await p.screenshot({path:dir+'south-'+key+'.jpg',quality:91})
   console.log(key)
  }
  for(const [x,z,dx,dz] of [[84,327,0,-22],[124,327,0,-22],[65,320,-5,0],[140,320,5,0],[104,317,0,-12]]){
   const [u,v]=await p.evaluate(a=>window.testWalk(...a),[x,z,dx,dz])
   console.log('walk',x,z,'->',u,v)
   if(z===327)assert(v<307)
   else if(dx)assert(Math.abs(u-x)<3)
   else assert(v>308)
  }
  assert.deepEqual(errors,[])
 }finally{await browser.close()}
})()