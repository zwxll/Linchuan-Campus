const {chromium}=require('playwright-core'),fs=require('node:fs'),assert=require('node:assert/strict')
;(async()=>{
 const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']})
 try{
  const page=await browser.newPage()
  const ui=fs.readFileSync('page.html','utf8').match(/<section id="tennis"[\s\S]*?<\/section>/)[0]
  await page.setContent(ui)
  const app=require('esbuild').buildSync({stdin:{contents:`
   import {tennis,tennisCourt} from './tennis.js'
   import * as T from 'three'
   const game=tennis(new T.Scene(),new T.PerspectiveCamera(),{root:new T.Group(),scale:()=>1,shootPose(){}},()=>{})
   const hit=()=>game.key({code:'Space',preventDefault(){}},true)
   const score=document.querySelector('strong'),status=document.querySelector('output'),button=document.querySelector('#tennisHit')
   Math.random=()=>.4
   const result=document.querySelector('#tennisResult')
   game.start(tennisCourt,0)
   window.playPoint=(win,index)=>{
    const serve=button.textContent
    hit()
    if(!result.hidden)throw Error('unexpected result on start')
    const before=score.textContent
    // At fixed 60 Hz the toss lasts 39 frames. The serve lands at the
    // receiver after another 76 frames, then a normal return takes 84.
    const receiving=Math.floor((index+1)/2)%2===1
    const last=receiving?115:199
    for(let i=0;i<420&&score.textContent===before;i++){
     let dx=0
     if(win){
      if(receiving)dx=i>=last-3?(index%2?-1:1):0
      else if(i>=115&&i<115+(index%2?8:31))dx=-1
      else if(i>=last-3)dx=index%2?-1:1
     }else dx=1
     game.frame(1/60,{KeyD:dx>0,KeyA:dx<0})
     if(win&&status.value.includes('现在可加力'))hit()
    }
    if(result.hidden||!button.disabled)throw Error('no score pause')
    hit()
    for(let i=0;i<110;i++)game.frame(1/60,{})
    if(result.hidden)throw Error('skipped result')
    const msg=result.textContent
    for(let i=0;i<15;i++)game.frame(1/60,{})
    if(button.disabled)throw Error('stuck after point')
    return [serve,score.textContent,msg]
   }
  `,resolveDir:process.cwd()},bundle:true,write:false}).outputFiles[0].text
  await page.addScriptTag({content:app})
  let a=0,b=0
  for(let i=0;i<15;i++){
   const win=i>=12||i%2===0
   const [serve,score,msg]=await page.evaluate(([w,n])=>playPoint(w,n),[win,i%14])
   console.log(i,serve,msg)
   if(i===14){assert.equal(serve,'再来一局');a=b=0}
   else assert.equal(serve,Math.floor((i+1)/2)%2?'准备接球':'发球')
   if(win)a++;else b++
   assert.equal(score,'你  '+a+' : '+b+'  对手')
   if(i===13)assert.match(msg,/本局获胜/)
  }
 }finally{await browser.close()}
})()
