// Sweep a moving camera over actual overlapping faces in the published model.
const {chromium}=require('playwright-core'),assert=require('node:assert/strict')
const {outputFiles}=require('esbuild').buildSync({
 stdin:{contents:`import * as T from 'three'
 import {decodeLCP3} from './model-codec.js'
 import {applyFinishDepth} from './finish-depth.js'
 Object.assign(window,{T,decodeLCP3,applyFinishDepth})`,resolveDir:__dirname},
 bundle:true,write:false
})
;(async()=>{
 const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']})
 try{
  const page=await browser.newPage()
  await page.addScriptTag({content:outputFiles[0].text})
  const results=await page.evaluate(async data=>{
   const packed=Uint8Array.from(atob(data),c=>c.charCodeAt(0))
   const stream=new Blob([packed]).stream().pipeThrough(new DecompressionStream('gzip'))
   const {mats,batches}=decodeLCP3(await new Response(stream).arrayBuffer())
   const renderer=new T.WebGLRenderer()
   renderer.setSize(65,65)
   renderer.setViewport(-508,-508,1081,1081)
   const gl=renderer.getContext(),pixel=new Uint8Array(4),camera=new T.PerspectiveCamera(49,1,.06,2200)
   return [
    ['楼梯侧帮','米白石材',2,56.84333,1.76333,104.958],
    // The former east-wing wooden door is gone. Sample the remaining door / landing seam.
    ['教室门木','米白石材',1,164.48084,18.1,202.41167],
    ['若士楼红梯','若士楼地砖',2,162.694,3.481,256.4],
    ['食堂红台阶','若士楼地砖',1,-.1229,.51,14.9947],
    ['米白石材','教室内墙',0,148.2,1.67,112.47],
    ['米白石材','走廊内墙',1,-12.43917,3.6,113.963],
    ['米白石材','白模 · 主体',0,60.5,21.52667,143.90167],
    ['若士楼红梯','若士楼白框',1,160.94572,7.6,242.95],
    ['屋顶石板','陶砖',0,69,18.20667,283.8]
   ].map(([front,back,axis,...point])=>{
    const scene=new T.Scene(),center=new T.Vector3(...point)
    for(const name of [front,back]){
     const vertices=[]
     for(const {m,pos,idx} of batches){
      if(mats[m].name!==name)continue
      for(let i=0;i<idx.length;i+=3){
       if(Math.abs(pos[3*idx[i]+axis]-point[axis])>.0001)continue
       const tri=[0,1,2].map(j=>new T.Vector3().fromArray(pos,idx[i+j]*3))
       if(tri.every(v=>Math.abs(v.getComponent(axis)-point[axis])<.0001)&&new T.Triangle(...tri).containsPoint(center))
        for(const v of tri)vertices.push(...v.toArray())
      }
     }
     if(!vertices.length)throw Error('Missing face '+name+' at '+point)
     const geo=new T.BufferGeometry()
     geo.setAttribute('position',new T.Float32BufferAttribute(vertices,3))
     const mat=new T.MeshBasicMaterial({side:T.DoubleSide,color:name===front?0xff0000:0x00ff00})
     mat.name=name
     applyFinishDepth(mat)
     scene.add(new T.Mesh(geo,mat))
    }
    let failures=0
    for(let i=0;i<32;i++){
     camera.position.copy(center)
     camera.position.setComponent(axis,point[axis]+1+i*.11)
     camera.position.x+=axis===0?0:2-i*.13
     camera.position.y+=axis===1?0:.8
     camera.position.z+=axis===2?0:i*.22-3
     camera.lookAt(center)
     renderer.render(scene,camera)
     gl.readPixels(32,32,1,1,gl.RGBA,gl.UNSIGNED_BYTE,pixel)
     if(pixel[0]!==255)failures++
    }
    return [front,back,failures]
   })
  },require('fs').readFileSync('../docs/campus.bin').toString('base64'))
  console.table(results)
  for(const [front,back,count] of results)assert.equal(count,0,front+' / '+back)
 }finally{await browser.close()}
})()

