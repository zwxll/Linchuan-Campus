const {chromium}=require('playwright-core'),http=require('http'),fs=require('fs')
;(async()=>{
const html=fs.readFileSync('../docs/index.html'),model=fs.readFileSync('../docs/campus.bin')
const server=http.createServer((req,res)=>{
const bin=req.url.includes('campus.bin')
res.writeHead(200,{'Content-Type':bin?'application/octet-stream':'text/html; charset=utf-8','Content-Length':bin?model.length:html.length})
res.end(bin?model:html)
}).listen(18889,'127.0.0.1')
const b=await chromium.launch({channel:'chrome',headless:true,args:['--enable-unsafe-swiftshader']})
try{
for(const touch of [false,true]){
const p=await b.newPage({viewport:touch?{width:390,height:844}:{width:1280,height:720},hasTouch:touch})
p.on('pageerror',e=>console.error(e.message));p.on('console',m=>{if(m.type()==='error')console.error(m.text().slice(0,200))})
const c=await p.context().newCDPSession(p)
await c.send('Network.enable')
await c.send('Network.emulateNetworkConditions',{offline:false,latency:80,downloadThroughput:2e6,uploadThroughput:1e6})
await p.addInitScript(()=>{
const remove=Element.prototype.remove
Element.prototype.remove=function(){if(this.id==='load')window.readyAt=performance.now();return remove.call(this)}
})
await p.goto('http://127.0.0.1:18889/')
await p.waitForFunction(()=>window.readyAt,null,{timeout:60000})
console.log(touch?'touch':'desktop',model.length,await p.evaluate(()=>{const r=performance.getEntriesByType('resource').find(e=>e.name.includes('campus.bin'));return [r.startTime,r.responseEnd,window.readyAt].map(Math.round)}))
await p.click('#mini');await p.waitForSelector('#atlas[open]')
await p.close()
}
}finally{await b.close();server.close()}
})()