const {chromium}=require('playwright-core'),fs=require('node:fs'),assert=require('node:assert/strict')
;(async()=>{
 const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']})
 try{
  const page=await browser.newPage()
  const ui=fs.readFileSync('page.html','utf8').match(/<section id="football"[\s\S]*?<\/section>/)[0]
  await page.setContent(ui)
  const app=require('esbuild').buildSync({stdin:{contents:`
   import {football,goals} from './football.js'
   import * as T from 'three'
   const scene=new T.Scene(),player={root:new T.Group(),pose(){}}
   const game=football(scene,new T.PerspectiveCamera(),player,()=>{})
   const frames=(n,keys={},joy)=>{for(let i=0;i<n;i++)game.frame(1/60,keys,joy)}
   const space=down=>game.key({code:'Space',preventDefault(){}},down)
   Math.random=()=>0
   window.play=(end,dir,power)=>{
    game.start(goals[end],0)
    document.querySelector('#playBreak').click()
    frames(1)
    const start=player.root.position.clone()
    if(dir==='walk')frames(185,{KeyW:true})
    else{
     frames(24,{},[dir,0])
     space(true)
     document.querySelector('progress').value=power
     space(false)
     frames(110)
    }
    const outcome=document.querySelector('output').value,shift=player.root.position.clone().sub(start)
    frames(160)
    document.querySelector('#changePlay').click()
    if(document.querySelector('h2').textContent!=='点球挑战')throw Error('switch failed')
    game.key({code:'Escape',preventDefault(){}},true)
    return [outcome,shift.x,shift.z,game.active]
   }
  `,resolveDir:process.cwd()},bundle:true,write:false}).outputFiles[0].text
  await page.addScriptTag({content:app})
  for(const end of [0,1]){
   for(const dir of ['walk',-1,1,0]){
    const result=await page.evaluate(([end,dir])=>play(end,dir,.83),[end,dir])
    console.log(end,dir,result)
    assert.equal(result[3],false)
    if(dir==='walk')assert.ok(result[0]==='被抢断'&&result[2]*(end?1:-1)>2)
    else{
     assert.equal(result[0],dir<0?'后卫封堵':'进球！')
     if(dir)assert.ok(result[1]*dir*(end?-1:1)>1)
    }
   }
  }
 }finally{await browser.close()}
})()
