const fs=require('fs'),{chromium}=require('playwright-core')
;(async()=>{
 const dir='../build/outdoor/'
 const src=fs.readFileSync('main.js','utf8').replace('function move(dx,dz){',`
 window.checkStride=()=>{
  const results=[]
  for(const role of [0,1,2])for(const sprint of [false,true]){
   const room=plan.classrooms.find(r=>r[0]==='TEACH_W1'&&r[1]===4&&r[2]===6)
   const x=(room[3]+room[4])/2,z=-room[9]-(x-room[8])*1.5/103.8
   let closest=Infinity,at=0
   for(let offset=0;offset<6;offset++){
    focus.set(x,room[7],z+1.85+offset*.11)
    const angle=offset<4?0:offset===4?.38:-.38
    player.root.rotation.y=angle
    for(let i=0;i<90;i++){
     const before=focus.z,oldX=focus.x,speed=(sprint?4.32:1.65)/60
     move(-speed*Math.sin(angle),-speed*Math.cos(angle))
     const d=Math.hypot(oldX-focus.x,before-focus.z)
     player.root.position.copy(focus)
     player.pose(1/60,i/60,role,d,false,null,0,sprint&&d>0)
     if(focus.z-z>1.25)continue
     player.root.updateMatrixWorld(true)
     player.root.children[role].traverseVisible(mesh=>{
      if(!mesh.isMesh)return
      const p=mesh.geometry.attributes.position,m=mesh.matrixWorld.elements
      for(let k=0;k<p.count;k++){
       const worldX=m[0]*p.getX(k)+m[4]*p.getY(k)+m[8]*p.getZ(k)+m[12]
       const gap=m[2]*p.getX(k)+m[6]*p.getY(k)+m[10]*p.getZ(k)+m[14]-z-.154+(worldX-x)*1.5/103.8
       if(gap<closest){closest=gap;at=focus.z-z}
      }
     })
     if(before===focus.z)break
    }
   }
   results.push([role,sprint,+closest.toFixed(3),+at.toFixed(3)])
  }
  return results
 }
 window.checkDoors=()=>{
  const failures=[]
  let passages=0
  for(const [id,floor,num,x0,x1,,north,level,front,negZ] of plan.classrooms){
   const y=level||.3,back=x0+x1-front
   for(const door of [front,back]){
    const z=-negZ-(door-front)*1.5/103.8
    for(const offset of [-.5,0,.5]){
     focus.set(door+offset,y,z+1.15)
     for(let i=0;i<50;i++)move(0,-.055)
     if(focus.z>z-.85)failures.push([id,floor,num,door,offset,'in',focus.z-z])
     else passages++
     focus.set(door,y,z-1)
     move(0,2.1)
     if(focus.z<z+.85)failures.push([id,floor,num,door,'out'])
    }
   }
   const x=(x0+x1)/2,z=-negZ-(x-front)*1.5/103.8
   const mid=(z-north)/2
   for(const [wx,wz,dx,dz] of [[x0,mid,1,0],[x1,mid,1,0],[x,-north,0,1],[x,z,0,1]]){
    for(const sign of [-1,1]){
     const u=dx*sign,v=dz*sign
     if(!classrooms.hitsFurniture(wx+u*.24,y,wz+v*.24))
      failures.push([id,floor,num,'wall thickness',wx,wz,sign])
     focus.set(wx-u,y,wz-v)
     move(2*u,2*v)
     if((focus.x-wx)*u+(focus.z-wz)*v>=0)failures.push([id,floor,num,'crossed wall'])
     const limit=classrooms.cameraLimit(new V(wx-u,y+1.4,wz-v),new V(u,0,v),4)
     if(limit>=1)failures.push([id,floor,num,'camera crossed wall'])
    }
   }
   if(!classrooms.hitsFurniture(front,y+1,-negZ))failures.push([id,floor,num,'lintel'])
   focus.set(x,y,z+1.2);move(0,-2)
   if(focus.z<z+1.04)failures.push([id,floor,num,'wall'])
   const limited=clearDistance(new V(x,y+1.34,z-.75),new V(0,0,1),4.85)
   if(limited>.75)failures.push([id,floor,num,'camera'])
   if(floor>1&&clearDistance(new V(x,y+1.34,z+.65),new V(0,0,1),4.85)>2.1)
    failures.push([id,floor,num,'balcony camera'])
  }
  // Enter from the landing, then walk back over the same threshold.
  for(const [y,z] of [[14.4,156.558],[7.2,111.558]]){
   focus.set(63,y,z)
   for(const dir of [1,-1]){
    for(let i=0;i<160;i++)move(.05*dir,0)
    if(Math.abs(focus.x-(dir===1?71:63))>.1||Math.abs(focus.y-y)>.06)
     failures.push(['east doorway',y,dir,focus.x,focus.y])
   }
  }
  if(!hitsWall(67,14.4,154.1)||!hitsWall(67.35,7.2,110.1))failures.push(['studio furniture'])
  return {passages,count:failures.length,failures:failures.slice(0,12)}
 }
 window.closeDoor=()=>classrooms.room302.toggle('frontDoor')
 window.blocked=()=>{
  const r=plan.classrooms.find(r=>r[0]==='TEACH_W2'&&r[1]===3&&r[2]===2)
  focus.set(r[8],r[7],-r[9]+1.15);move(0,-2)
  return focus.z>-r[9]
 }
 function move(dx,dz){`)
 const app=require('esbuild').buildSync({stdin:{contents:src,resolveDir:process.cwd()},bundle:true,minify:true,loader:{'.mp3':'binary'},write:false}).outputFiles[0].text
 const offline=fs.readFileSync(dir+'漫游临川一中.html','utf8')
 const html=offline.slice(0,offline.indexOf("';\n",offline.indexOf(",mask='"))+3)+app.replaceAll('</script','<\\/script')+'</script></body></html>'
 const browser=await chromium.launch({channel:'chrome',headless:true,args:['--enable-unsafe-swiftshader','--mute-audio']})
 try{
 const p=await browser.newPage({viewport:{width:950,height:700}})
 p.on('pageerror',e=>console.log(e.message.slice(0,180)))
 await p.route('**/*',r=>r.request().isNavigationRequest()?r.fulfill({body:html,contentType:'text/html'}):r.abort())
 await p.goto('http://localhost/')
 await p.waitForFunction(()=>window.checkDoors&& !document.getElementById('load'),null,{timeout:35000})
 const stride=await p.evaluate(()=>checkStride());console.log(stride)
 if(stride.some(([, ,gap])=>!Number.isFinite(gap)||gap<0))throw Error('Animated mesh crossed the corridor finish')
 if(process.argv.includes('--stride'))return
 const res=await p.evaluate(()=>checkDoors())
 console.log(res)
 if(res.count)throw Error('Classroom access regression')
 await p.evaluate(()=>closeDoor())
 await p.waitForFunction(()=>blocked(),null,{timeout:5000})
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
