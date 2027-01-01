const {chromium}=require('playwright-core'),fs=require('node:fs'),assert=require('node:assert/strict')
;(async()=>{
 const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']})
 try{
  const page=await browser.newPage()
  const ui=fs.readFileSync('page.html','utf8').match(/<section id="pingpong"[\s\S]*?<\/section>/)[0]
  await page.setContent(ui)
  const app=require('esbuild').buildSync({stdin:{contents:`
   import {tableTennis,table} from './table-tennis.js'
   import * as T from 'three'
   const game=tableTennis(new T.Scene(),new T.PerspectiveCamera(),{root:new T.Group(),scale:()=>1,shootPose(){}},()=>{})
   const hit=()=>game.key({code:'Space',preventDefault(){}},true)
   const score=document.querySelector('strong'),status=document.querySelector('output'),button=document.querySelector('#rallyHit')
   Math.random=()=>.4
   if(!game.near({x:table.x,z:table.z+2})||game.near({x:table.x-5.55,z:table.z+2}))throw Error('wrong table')
   game.start(table,0)
   window.playPoint=win=>{
    const serve=button.textContent
    hit()
    const before=score.textContent
    for(let i=0;i<300&&score.textContent===before;i++){
     game.frame(1/60,{KeyD:!win})
     if(win&&status.value.includes('现在可加力'))hit()
    }
    const message=status.value,result=document.querySelector('#rallyResult')
    if(!button.disabled||!result||result.hidden)throw Error('missing rally pause')
    if(!win&&!result.textContent.includes('本回合失败'))throw Error('missing loss feedback')
    hit()
    for(let i=0;i<114;i++)game.frame(1/60,{})
    if(!button.disabled||result.hidden||status.value!==message)throw Error('skipped pause')
    for(let i=0;i<12;i++)game.frame(1/60,{})
    if(button.disabled||button.textContent!=='再来一局'&&!result.hidden)throw Error('not ready')
    return [serve,score.textContent,message]
   }
  `,resolveDir:process.cwd()},bundle:true,write:false}).outputFiles[0].text
  await page.addScriptTag({content:app})
  let a=0,b=0
  for(let i=0;i<23;i++){
   const win=i>=20||i%2===0
   const [serve,score,message]=await page.evaluate(win=>playPoint(win),win)
   if(i===22){assert.equal(serve,'再来一局');a=b=0}
   else assert.equal(serve,(i>=20?i:Math.floor(i/2))%2?'准备接球':'发球')
   if(win)a++;else b++
   assert.equal(score,'你  '+a+'  :  '+b+'  对手')
   if(i===21)assert.match(message,/你赢了/)
  }
  console.log('single table, movement, returns, power shots, deuce and rematch OK')
 }finally{await browser.close()}
})()
