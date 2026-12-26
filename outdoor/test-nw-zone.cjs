const {chromium}=require('playwright-core'),fs=require('fs'),path=require('path'),assert=require('node:assert')
;(async()=>{
 const dir='../build/outdoor/'
 const pond=process.argv.includes("--pond")
 const venues=process.argv.includes('--venues')
 const rooms=process.argv.includes('--rooms')
 const grove=process.argv.includes('--grove')
 const tower=process.argv.includes('--tower')
 const courts=process.argv.includes('--courts')
 const admin=process.argv.includes('--admin')
 const west=process.argv.includes('--west')
 const teach4=process.argv.includes('--teach4')
 const shotDir=path.join(dir,venues?'qa-venues':pond?'qa-pond':rooms?'qa-rooms':grove?'qa-grove':tower?'qa-tower':courts?'qa-courts':teach4?'qa-teach4':west?'qa-west':admin?'qa-admin':'qa-nw')
 fs.mkdirSync(shotDir,{recursive:true})
 const src=fs.readFileSync('main.js','utf8').replace('function move(dx,dz){',`
 window.nwRooms=()=>{
  const desks=[]
  scene.traverse(o=>{
   if(o.name!=='student-desks')return
   const m=o.instanceMatrix.array
   for(let i=12;i<m.length;i+=16)desks.push([m[i],m[i+1],m[i+2],m[i-2]*.605])
  })
  return plan.classrooms.map(([id,f,n,x0,x1,ys,yn,y])=>{
   const rows=new Map()
   for(const [x,h,z,w] of desks){
    if(x<x0||x>x1||z<-yn||z>-ys||Math.abs(h-(y||.30))>.01)continue
    if(!rows.has(x))rows.set(x,[])
    rows.get(x).push([z,w])
   }
   return [id,f,n,Array.from(rows,([x,row])=>{
    const counts=[1]
    row.sort((a,b)=>a[0]-b[0])
    for(let i=1;i<row.length;i++){
     const [z,w]=row[i],prev=row[i-1][0],gap=z-prev-w
     if(gap<0||gap>1.35)throw Error('invalid desk gap '+gap)
     if(gap>.5){
      if(classrooms.hitsFurniture(x,y||.30,(z+prev)/2))throw Error('blocked aisle')
      counts.push(1)
     }else counts[counts.length-1]++
    }
    return counts
   })]
  })
 }
 window.nwPlace=(x,z,y=0)=>{
  visit('B_N',true,[x,z],false)
  transition=null;stepGoal=null;focus.set(x,y,z)
  return [focus.x,focus.z,focus.y]
 }
 window.nwStep=(dx,dz)=>{move(dx,dz);return [focus.x,focus.z,focus.y]}
 window.nwShot=(cx,cy,cz,tx,ty,tz,fov=58)=>{
  walking=false;tour=false;transition=null;eyeOffset=null;
  const dx=cx-tx,dy=cy-ty,dz=cz-tz;
  dist=Math.hypot(dx,dy,dz);
  yaw=Math.atan2(dx,dz);
  tilt=Math.asin(Math.max(-0.99,Math.min(0.99,dy/dist)));
  focus.set(tx,ty,tz);
  player.root.visible=false;
  camera.fov=fov;camera.updateProjectionMatrix();
  camera.rotation.set(-tilt,yaw,0,'YXZ');
  camera.position.copy(focus).add(new V(0,0,dist).applyQuaternion(camera.quaternion));
  draw(clock,false,0.016,null);
 }
 window.nwRedraw=()=>draw(clock,walking,0.016,walking?focus:null);
 function move(dx,dz){`)
 const app=require('esbuild').buildSync({stdin:{contents:src,resolveDir:process.cwd()},bundle:true,minify:true,loader:{'.mp3':'binary'},write:false}).outputFiles[0].text
 const offline=fs.readFileSync(dir+'漫游临川一中.html','utf8')
 const html=offline.slice(0,offline.indexOf("';\n",offline.indexOf(",mask='"))+3)+app.replaceAll('</script','<\\/script')+'</script></body></html>'
 const browser=await chromium.launch({channel:'chrome',headless:true,args:['--enable-unsafe-swiftshader','--mute-audio']})
 try{
  const p=await browser.newPage({viewport:{width:1280,height:720}})
  const errors=[]
  p.on('pageerror',e=>{errors.push(e.message);console.log('PAGEERROR:',e.message.slice(0,250))})
  p.on('console',m=>{if(m.type()==='error'){errors.push(m.text());console.log('CONSOLE:',m.text().slice(0,200))}})
  await p.route('**/*',r=>r.request().isNavigationRequest()?r.fulfill({body:html,contentType:'text/html'}):r.abort())
  await p.goto('http://localhost/?spot=B_N')
  await p.waitForSelector('#load',{state:'detached',timeout:45000})
  await p.keyboard.press('h')

  const walkSeg=async(label,start,waypoints)=>{
   let cur=start?await p.evaluate(([x,z,y])=>window.nwPlace(x,z,y),start):null
   for(const [tx,tz] of waypoints){
    const dx=tx-cur[0],dz=tz-cur[1],steps=Math.max(1,Math.ceil(Math.hypot(dx,dz)/.25))
    for(let i=0;i<steps;i++)cur=await p.evaluate(([sx,sz])=>window.nwStep(sx,sz),[dx/steps,dz/steps])
    const err=Math.hypot(cur[0]-tx,cur[1]-tz)
    assert(err<(west?.16:.95),`${label} stopped at (${cur[0].toFixed(2)},${cur[1].toFixed(2)},y=${cur[2].toFixed(2)}) wanted (${tx},${tz})`)
   }
   console.log(`PASS ${label}: reached (${cur[0].toFixed(2)}, ${cur[1].toFixed(2)}, y=${cur[2].toFixed(2)})`)
   return cur
  }

  const snap=async(name,args)=>{
   await p.evaluate(([cx,cy,cz,tx,ty,tz,fov])=>window.nwShot(cx,cy,cz,tx,ty,tz,fov),args)
   await p.waitForTimeout(300)
   await p.evaluate(()=>window.nwRedraw())
   await p.waitForTimeout(120)
   await p.screenshot({path:path.join(shotDir,name)})
   console.log('SHOT:',name)
  }

  if(pond){
   await snap('aerial.png',[-113,50,-62,-65,0,-48,47])
   await snap('gate.png',[-93.6,1.8,-58,-100,1.9,-77,47])
   await snap('shore.png',[-95,2.1,-44,-68,4,-34,70])
   await snap('bridge.png',[-67,5,-54,-63,2,-35,62])
   await walkSeg('Lake drive',[-92.5,-47.5,0],[[-78,-56.5],[-55,-69],[-47,-67],[-37,-59]])
   await walkSeg('North gate',[-97,-68,0],[[-98,-74],[-100,-78]])
   const middle=await walkSeg('North bridge',[-66.3,-53,0],[[-65,-41.5]])
   assert(Math.abs(middle[2]-.55)<.05)
   await walkSeg('Gym bank',middle,[[-63.7,-30]])
  }else if(venues){
   await snap('front.png',[2,14,58,3,6,14,63])
   await snap('west.png',[-35,3,-33,-25,5,1,78])
   await snap('lake.png',[-96,3,-57,-84,7,-22,70])
   await snap('east.png',[-32,3,4,-47,6,4,82])
   await snap('south.png',[-105,3,37,-119,5,25,73])
   await snap('aerial.png',[-55,78,59,-37,0,0,60])
   await snap('east_bevel_seam.png',[-40.5,5.5,22.0,-49.5,6.5,11.0,62])
   await snap('canteen_west_stair.png',[-29.9,2.2,-31.5,-26.8,3.6,-15.5,68])
   await snap('gym_south_office.png',[-112.0,2.5,36.5,-110.0,4.2,23.5,64])
   await walkSeg('CANTEEN west dark-grey canal road S->N',[-34.2,36.0,0.0],[[-34.2,-44.0]])
   await walkSeg('CANTEEN west red-brick walk S->N',[-29.9,30.0,0.0],[[-29.9,-42.0]])
   const ctStair=await walkSeg('CANTEEN west exterior staircase up to 2F',[-26.65,-29.0,0.0],[[-26.65,-14.0]])
   assert(ctStair[2]>=3.95,`Expected CANTEEN 2F gallery y>=3.95, got ${ctStair[2]}`)
   const ctHall=await walkSeg('CANTEEN south ceremonial stairs into hall',[-1.0,22.0,0.0],[[-1.0,12.0]])
   assert(ctHall[2]>=0.45,`Expected CANTEEN hall y>=0.45, got ${ctHall[2]}`)
   const gymE=await walkSeg('GYM east entrance E->W (cleared of trees)',[-43.2,3.5,0.04],[[-52.0,3.5]])
   assert(gymE[2]>=0.08,`Expected GYM interior y>=0.08 from east door, got ${gymE[2]}`)
   await walkSeg('GYM south street W->E past office hedges & culvert',[-122.0,35.8,0.04],[[-38.0,35.8]])
  }else if(rooms){
   const data=await p.evaluate(()=>window.nwRooms())
   assert.equal(data.length,144)
   for(const [id,f,n,rows] of data){
    assert.equal(rows.length,8)
    assert(rows.every(r=>r.join()===rows[0].join()&&['3,3,3'].includes(r.join())),JSON.stringify([id,f,n,rows]))
   }
   for(const id of new Set(data.map(r=>r[0]))){
    for(let f=1;f<=6;f++)assert.equal(data.filter(r=>r[0]===id&&r[1]===f).map(r=>r[2]).sort().join(),'1,2,3,4,5,6')
   }
   await snap('corridor.png',[8.0,8.85,115.65,2.4,8.7,113.3,70])
   await snap('inside.png',[-1.8,9.05,107.9,6.8,8.45,107.9,77])
   await snap('overview.png',[6.5,9.65,112.1,-1.8,7.96,107.8,78])
   await snap('west-stair.png',[-14.15,5.3,158.6,-20.1,3.95,158.6,82])
   await snap('canal.png',[-34,14,164,-34,0,133,66])
   await snap('east_wing_enclosed_fig2.png',[66.0,14.5,178.0,66.0,10.5,158.0,56])
   await snap('west_walkway_restored_fig3.png',[-29.5,14.0,226.0,-31.0,2.0,165.0,62])
   await snap('west_gable_fig4.png',[-46.0,14.0,186.0,-19.5,12.5,156.0,64])
   await walkSeg('West N-S walkway',[-28.2,254.0,0],[[-28.2,96.0]])
   await walkSeg('Canal',[-34,101,0],[...[133,175,215].flatMap(z=>[[-34,z-4],[-32,z-3],[-32,z+3],[-34,z+4]]),[-34,249]])
   await snap('east-stair.png',[49.4,5.32,156.5,49.4,4.75,149,73])
   await snap('east.png',[53.2,5.2,115.2,57.8,5.0,111.5,76])
   await snap('outside.png',[14,38,131,14,8,105,69])
   for(const z of [114,159,202.5,246]){
    await walkSeg('Classroom '+z,[5.95,z+1.2,3.6],[[5.95,z-2],[5.95,z-4.2],[-1.15,z-4.2],[-1.15,z+1.2]])
    await walkSeg('Sixth room '+z,[44.35,z+1.0,3.6],[[44.35,z-2],[44.35,z-4.53],[37.25,z-4.53],[37.25,z+1.0]])
    const top=await walkSeg('West stairs',[-14.5,z-1.5,.5],[[-22.5,z-1.5],[-22.5,z+.7],[-15.0,z+.7]])
    assert(Math.abs(top[2]-3.6)<.05)
    const upper=await walkSeg('East stairs',[48,z-4,.30],[[48,z-10.5],[50.5,z-10.5],[50.5,z-4]])
    assert(Math.abs(upper[2]-3.6)<.05)
   }
   for(const x of [0.85,3.95,39.25,42.35]){
    const z=114-(x+12.5)*1.5/86.5
    await p.evaluate(([x,z])=>window.nwPlace(x,z+1.55,3.6),[x,z])
    const stop=await p.evaluate(()=>window.nwStep(0,-2))
    assert(stop[1]>=z+.53,'window penetration')
   }
  }else if(grove){
   await snap('aerial.png',[-83,61,194,-109,1,279,51])
   await snap('trail.png',[-80,1.66,290,-84,1.3,298,77])
   await snap('bend.png',[-84,1.7,288,-108,1.7,281,68])
   await snap('wood.png',[-101,1.7,302.5,-113,1,301,71])
   await snap('entrance.png',[-78,2.05,288,-84,1.34,298,68])
   await walkSeg('Grove stones',[-80,289.5,0],[[-84.5,297],[-89,299.7],[-99,302.3],[-113,301.8],[-131,304.6],[-144.8,298.5],[-152,287],[-161,275],[-164.4,260],[-167.4,251.5],[-161,246]])
   await walkSeg('Southwest bend',[-173,191,0],[[-173,214],[-171.5,231],[-161,246],[-142,260],[-118,273],[-96,283.5],[-72,292.5],[-43,297]])
  }else if(tower){
   await snap('aerial.png',[74,73,291,74,0,308,20])
   await snap('east.png',[98,20,318,69,14,308,56])
   await snap('crest.png',[79,27,314,69,23,308,38])
   await snap('base.png',[75,10,294,72,2,307,50])
   await walkSeg('Former tower footprint',[67,302.5,0],[[73,302.5]])
   await walkSeg('Police booth portico',[78.6,312,0],[[78.6,302]])
  }else if(courts){
   await snap('tables.png',[-85,32,234,-85,0,272,48])
   await snap('curve.png',[-109,21,256,-119,0,274,52])
   await walkSeg('South bend past plaza',[-142,260,0],[[-118,273],[-96,283.5],[-72,292.5]])
   await walkSeg('Vacant table bays',[-54,268,0],[[-72,268],[-72,271.5],[-110,271.5]])
   await snap('overview.png',[-57,64,304,-87,0,251,70])
   await snap('road.png',[-42.3,1.75,263,-45,1.5,225,74])
   await snap('sideline.png',[-49,1.7,226,-52,1,238,76])
   await snap('plaza.png',[-107,1.7,263,-57,1.45,263,70])
   await snap('hoop.png',[-56,2,249,-60,2.3,256,60])
   await snap('kiosk.png',[-125.2,1.8,236,-130.2,1.6,226,57])
   await walkSeg('East road',[-43,277,0],[[-43,218]])
   await walkSeg('Court link',[-43,263,0],[[-129,263],[-129,229]])
   await walkSeg('West apron',[-132,229,0],[[-132,259],[-126,266]])
   await walkSeg('Tile walk',[-48.6,226,0],[[-48.6,278]])
  }else if(west){
   await snap('south.png',[-26.0,9,185,-11.0,11.8,162,72])
   await snap('entry.png',[-18.5,2,173,-19.5,2,161,65])
   await snap('stairs.png',[-13.4,2,158.8,-17.5,1.96,159.0,88])
   await snap('west_6f_landing.png',[-15.5,19.6,158.6,-22.5,18.8,158.6,76])
   await snap('east_6f_landing.png',[49.4,19.6,157.0,49.4,18.8,149.5,76])
   await snap('west_hall_fig3.png',[-13.0,1.78,161.2,-19.5,1.75,159.8,92])
   await snap('balcony_passage_fig1.png',[-15.0,1.85,160.3,-8.5,1.75,160.3,82])
   await snap('passage.png',[-14.2,2,160,-15.7,1.97,153,76])
   await snap('wash.png',[-15.35,1.92,150.20,-19.2,1.72,150.20,96])
   await snap('corridor_fig6.png',[-15.15,1.85,159.40,-15.25,1.75,149.00,82])
   await snap('stalls.png',[-19.25,1.88,153.20,-25.6,1.45,154.05,76])
   await snap('stalls_full.png',[-25.45,1.85,152.10,-18.8,1.30,154.05,90])
   await snap('stalls_trench.png',[-18.92,1.92,153.20,-19.08,0.72,155.55,76])
   await snap('stalls_open_doors.png',[-19.2,1.95,152.60,-25.2,1.25,155.10,84])
   await snap('stalls_west_elbow.png',[-24.75,2.05,154.65,-25.7,0.78,155.70,84])
   await snap('stall_inside.png',[-21.88,2.25,154.85,-21.88,0.75,155.43,86])
   await snap('women_upper.png',[-19.25,5.28,147.20,-25.6,4.85,146.35,76])
   await snap('w1_stalls.png',[-19.25,1.88,108.20,-25.6,1.45,109.05,76])
   await snap('north.png',[-10.0,2,125,-18.5,8,144,74])
   await snap('west.png',[-51.0,6,154,-25.5,11.2,154,66])
   const stallEnd=await walkSeg('Washroom open stall step-up',[-23.8,152.35,.50],[[-23.8,154.35],[-23.8,154.95]])
   assert(stallEnd[2]>.85,`Expected step-up into open stall y>0.85, got ${stallEnd[2]}`)
   const balEnd=await walkSeg('West hall to south balcony passage',[-14.5,160.3,.50],[[-10.0,160.3]])
   assert(Math.abs(balEnd[2]-.30)<.04,`Expected 1F south balcony y=0.30, got ${balEnd[2]}`)
   for(const z of [114,159,202.5,246]){
    await walkSeg('Through',[-14.5,z+8,0],[[-14.5,z-18]])
    for(const dir of [-1,1]){
     const c=z-8.8,t=c+dir*2.98,aisle=c+dir*2.15
     await walkSeg('Washroom',[-14.5,c,.5],[[-17.1,c],[-17.1,t],[-19.4,t],[-19.4,aisle],[-24.8,aisle],[-19.4,aisle],[-19.4,t],[-17.1,t],[-17.1,c],[-14.5,c]])
    }
    const top=await walkSeg('Stair',[-14.5,z-1.5,.5],[[-22.5,z-1.5],[-22.5,z+.7],[-15.0,z+.7]])
    assert(Math.abs(top[2]-3.6)<.05)
    const turns=Array.from({length:4},()=>[[-15.0,z-1.5],[-22.5,z-1.5],[-22.5,z+.7],[-15.0,z+.7]]).flat()
    const sixth=await walkSeg('Upper stairs',top,[...turns,[-15.0,z-8.8],[-17.1,z-8.8],[-17.1,z-11.78],[-19.4,z-11.78],[-19.4,z-10.95],[-24.8,z-10.95]])
    assert(Math.abs(sixth[2]-18)<.05)
   }
  }else if(teach4){
   await snap('t4_tower_fig5.png',[51.0,2.4,258.4,52.5,9.5,250.3,108])
   await snap('t4_side_fig6.png',[22.0,2.2,255.0,48.0,8.5,249.5,68])
   await snap('t4_foyer_nw_fig6.png',[55.4,1.8,249.5,48.5,1.7,240.0,80])
   await snap('t4_foyer_east_fig7.png',[49.5,1.8,247.5,57.6,1.6,247.2,82])
   await snap('t4_lobby_2f_fig4.png',[56.2,5.2,243.5,51.8,5.0,250.5,98])
   await snap('t4_balcony_look_fig2.png',[44.0,5.2,246.5,53.0,5.2,249.2,84])
   await snap('t4_east_wing_fig9.png',[66.0,4.5,258.0,66.0,10.5,247.0,96])
   await snap('t4_admin_gap_fig4.png',[12.0,2.2,256.0,48.0,4.5,250.0,68])
   await snap('t4_w1_plaque_fig10.png',[82.0,3.2,118.0,71.0,4.5,112.0,60])
   await snap('t2_foyer_1f_fig8.png',[54.2,1.8,158.2,50.2,1.7,153.2,86])
   await snap('t2_corr_2f_fig10.png',[54.8,5.2,156.2,55.2,5.1,140.0,82])
   await snap('t2_office_2f_fig2.png',[50.5,5.2,157.5,57.6,5.0,155.8,84])
   await snap('t2_office_6f.png',[50.5,19.6,157.5,57.6,19.4,155.8,84])
   await snap('t1_north_2f_fig12.png',[54.8,5.2,109.8,55.0,5.1,96.5,84])
   await snap('t2_protrude_fig4.png',[42.5,1.85,166.5,49.5,2.8,160.5,72])
   await snap('t2_protrude_2f_fig2.png',[51.4,5.15,162.5,45.2,4.95,160.2,84])
   await snap('t2_stair_landing_fig1.png',[47.6,3.35,151.8,49.3,2.75,146.5,88])
   await snap('t2_protrude_ext_fig5.png',[41.0,2.2,168.5,51.0,4.5,160.5,78])
   await snap('t2_protrude_int_fig6.png',[54.5,1.8,163.5,48.5,1.7,156.5,86])
   await snap('t2_protrude_aerial_fig7.png',[36.0,28.0,178.0,50.0,12.0,158.0,56])
   await walkSeg('T4 south granite stairs',[55.0,250.5,.30],[[55.0,256.0]])
   await walkSeg('T4 accessible ramp',[49.4,251.8,.30],[[49.4,255.0]])
   await walkSeg('T4 admin lane',[-20.0,256.0,0.0],[[82.0,256.0]])
   await walkSeg('T4 1F foyer',[55.0,249.0,.30],[[48.0,246.0]])
   const t4Top=await walkSeg('T4 stair to 2F',[48.0,241.0,.30],[[48.0,236.0],[50.5,236.0],[50.5,241.5]])
   assert(Math.abs(t4Top[2]-3.6)<.06,'T4 2F landing height')
   await walkSeg('T4 2F slit lobby & balcony',t4Top,[[52.0,249.8],[52.0,246.5],[44.0,246.5]])
   await walkSeg('TEACH_W1 2F north hall',[55.0,108.0,3.6],[[55.0,97.5]])
   const t2Top=await walkSeg('TEACH_W2 stair to 2F',[48.0,154.0,.30],[[48.0,148.2],[50.5,148.2],[50.5,154.5]])
   assert(Math.abs(t2Top[2]-3.6)<.06,'T2 2F landing height')
   await walkSeg('TEACH_W2 2F passage to CONN_W1',t2Top,[[50.5,156.2],[55.0,156.2],[55.0,138.0]])
   await walkSeg('TEACH_W2 1F balcony->protrude->CONN_W2',[44.0,159.5,.30],[[49.5,159.5],[49.5,163.0],[55.0,163.0],[55.0,168.0]])
   await walkSeg('TEACH_W2 2F balcony->protrude->CONN_W2',[44.0,159.5,3.6],[[49.5,159.5],[49.5,163.0],[55.0,163.0],[55.0,168.0]])
   // No-sinking direct-entry tests (without using stairs) across raised 1F decks & circular dais.
   const cwW=await walkSeg('CONN_W2 direct west entry (no stairs)',[50.8,172.0,0.0],[[55.0,172.0]])
   assert(Math.abs(cwW[2]-.30)<.04,`Expected CONN_W2 y=0.30 from west, got ${cwW[2]}`)
   await snap('conn_w2_no_sink.png',[50.0,3.2,175.0,55.0,0.6,172.0,62])
   const cwE=await walkSeg('CONN_W3 direct west entry (no stairs)',[50.8,216.0,0.0],[[55.0,216.0]])
   assert(Math.abs(cwE[2]-.30)<.04,`Expected CONN_W3 y=0.30 from west, got ${cwE[2]}`)
   const pod=await walkSeg('TEACH_W2 1F classroom podium step-up',[25.15,159.4,.30],[[25.15,156.2],[25.55,155.0]])
   assert(Math.abs(pod[2]-.48)<.04,`Expected podium y=0.48, got ${pod[2]}`)
   const flg=await walkSeg('FLAG circular dais stairs -> west ring',[105.0,72.5,0.0],[[105.0,68.5],[101.6,65.0]])
   assert(Math.abs(flg[2]-.48)<.04,`Expected FLAG dais y=0.48, got ${flg[2]}`)
   const flgDown=await walkSeg('FLAG circular dais step down to plaza',[105.0,68.5,.48],[[105.0,73.0]])
   assert(flgDown[2]<.10,`Expected FLAG plaza ground y<0.10, got ${flgDown[2]}`)
   // East-side redesigned promenade, showcases, plaques & 3 distinct courtyards (Figs 1-8)
   await snap('east_promenade_fig1.png',[77.8,2.0,224.0,77.8,3.2,165.0,68])
   await snap('east_aerial_fig2.png',[106.0,46.0,175.0,68.0,8.0,165.0,56])
   await snap('east_yard_fig3.png',[77.5,1.9,178.0,56.0,5.5,174.0,76])
   await snap('east_showcase_fig4.png',[78.8,1.85,162.0,75.5,2.0,145.0,74])
   await snap('east_monument_fig5.png',[77.8,1.75,130.5,72.6,1.15,129.0,68])
   await snap('east_plaque_fig7.png',[78.2,2.1,205.5,73.6,3.6,199.5,68])
   await snap('east_se_ac_fig3.png',[76.5,2.0,207.8,72.6,2.6,200.8,72])
   await snap('east_w1_plaque_fig3.png',[78.0,2.0,117.5,73.6,3.6,111.5,68])
   await walkSeg('East brick promenade S->N',[77.8,250.0,0.0],[[77.8,96.0]])
   const yardIn=await walkSeg('East promenade into Yard 2 -> CONN_W2',[77.8,180.0,0.0],[[55.0,180.0]])
   assert(Math.abs(yardIn[2]-.30)<.04,`Expected CONN_W2 y=0.30 from east yard, got ${yardIn[2]}`)
   // Detailed east-side forecourt, 3-step stairs, monuments, trash bins & Chinese cultural pillars (Figs 1-11)
   await snap('t1_north_portico_fig123.png',[50.2,1.9,86.0,55.6,5.2,96.0,74])
   await snap('east_w4_forecourt_fig12.png',[77.0,2.2,256.5,67.5,5.5,246.5,72])
   await snap('east_showcase_side_fig3.png',[76.8,1.55,95.2,76.2,1.65,118.0,62])
   await snap('east_conn_steps_fig6.png',[71.5,1.85,174.5,57.5,2.8,174.5,74])
   await snap('east_fan_sign_fig5.png',[76.2,1.6,165.6,73.0,1.3,164.8,66])
   await snap('east_monument_fig8.png',[78.0,1.75,174.2,72.2,1.15,172.8,72])
   await snap('east_road_pillars_fig911.png',[84.5,2.0,206.0,86.0,2.2,165.0,66])
   await snap('east_pillar_closeup_fig11.png',[85.5,2.0,188.2,90.35,2.2,188.2,66])
   const t1Exit=await walkSeg('TEACH_W1 1F corridor out hollow north portico -> North Plaza',[54.6,102.0,.30],[[54.6,94.5],[54.6,90.5]])
   assert(t1Exit[2]<.10,`Expected North Plaza y<0.10 outside W1 portico, got ${t1Exit[2]}`)
   const eastSw=await walkSeg('East road raised sidewalk S->N',[88.8,208.0,.14],[[88.8,182.0]])
   assert(eastSw[2]>=.12,`Expected raised east sidewalk y>=0.12, got ${eastSw[2]}`)
   const yardBrick=await walkSeg('East Yard 2 brick path up 3-step stairs -> CONN_W2',[77.8,167.5,0.0],[[55.0,167.5]])
   assert(Math.abs(yardBrick[2]-.30)<.04,`Expected CONN_W2 y=0.30 via north-center brick stairs, got ${yardBrick[2]}`)
   // West courtyards landscaping & weathered pavement QA shots (Figs 1, 4, 5, 6, 7, 9)
   await snap('yard1_aerial_fig6.png',[16.0,42.0,148.0,18.0,2.0,129.0,56])
   await snap('yard2_aerial_fig5.png',[16.0,42.0,192.0,18.0,2.0,173.0,56])
   await snap('yard3_aerial_fig4.png',[16.0,42.0,236.0,18.0,2.0,217.0,56])
   await snap('yard_west_ground_fig9.png',[-24.0,1.85,174.0,30.0,3.0,172.0,72])
   await snap('yard_north_verge_fig7.png',[38.5,1.8,169.5,48.0,2.6,161.0,74])
   await walkSeg('Yard 2 dark L-walkway W->E->CONN_W2',[-18.0,165.8,0.0],[[48.5,165.8],[48.5,172.0],[55.0,172.0]])
   // Widened west gable N-S corridor (Figs 1, 3-7) & south courtyard walkway + round shrub row (Figs 2, 8-9)
   await snap('west_corridor_fig13.png',[-28.2,2.2,248.0,-28.2,3.0,140.0,68])
   await snap('west_corridor_aerial_fig6.png',[-34.0,48.0,198.0,-30.0,2.0,155.0,56])
   await snap('yard2_south_walk_fig89.png',[44.0,5.2,183.5,-10.0,2.5,178.0,68])
   await walkSeg('West gable N-S pedestrian lane S->N',[-28.2,254.0,0.0],[[-28.2,96.0]])
   const yardS=await walkSeg('Yard 2 NEW south concrete walkway W->E->CONN_W2',[-18.0,183.5,0.0],[[48.5,183.5],[48.5,185.5],[55.0,185.5]])
   assert(Math.abs(yardS[2]-.30)<.04,`Expected CONN_W2 y=0.30 from south walkway, got ${yardS[2]}`)
   // West canal corridor (Figs 1-4) & Yard 1/3 hedge redesign (Figs 5-8)
   await snap('west_canal_fig1.png',[-39.5,5.5,215.0,-36.5,2.0,120.0,62])
   await snap('west_canal_aerial_fig2.png',[-37.0,44.0,218.0,-35.0,2.0,175.0,56])
   await snap('yard1_east_fig57.png',[-18.5,20.5,134.0,30.0,1.5,134.0,66])
   await snap('yard3_east_fig68.png',[-18.5,20.5,215.0,30.0,1.5,215.0,66])
   await walkSeg('West canal arched footbridge W->E',[-45.0,175.0,0.0],[[-28.2,175.0]])
  }else if(admin){
   await snap('admin_aerial.png',[-44,82,312,21,4,270,53])
   await snap('admin_south.png',[30,2,308,40,8,286,66])
   await snap('admin_lane.png',[-6,2,256,22,6,257,72])
   await snap('admin_east.png',[89,3,275,69,9,277,64])
   await snap('admin_garden.png',[11,2,295,4,2,281,74])
   await snap('admin_east_gable_fig45.png',[82.0,3.2,279.0,69.0,8.5,278.5,68])
   await snap('admin_east_aerial_fig6.png',[96.0,32.0,279.0,48.0,6.0,279.0,56])
   await snap('admin_east_south_aerial_fig3.png',[74.0,36.0,245.0,68.0,4.0,294.0,58])
   await snap('admin_plaque_closeup.png',[72.4,3.25,282.25,69.0,3.20,282.25,52])
   await walkSeg('Teaching exit',[55,249,.3],[[55,256],[61,256]])
   await walkSeg('Lane',[-20,256,0],[[82,256]])
   await walkSeg('ADMIN east footpath SE forecourt -> TEACH_W4 lane',[71.3,286.5,0.0],[[71.2,275.0],[72.0,256.0]])
   await walkSeg('Garden to entrance',[-9,255.75,0],[[-6,259],[0,263],[4,269],[6,276],[7,286],[10,291],[15,294],[20,296],[44,296],[44,289.5]])
  }else{
  // 1. Main North Gate Concrete Plaza diagonal walk to North Gate carriageway
  await walkSeg('North Concrete Plaza -> U02 gate',[-134.0,-34.0,0.05],[[-114.0,-56.0],[-100.0,-77.0]])
  // 2. TENNIS SE open pedestrian gate
  await walkSeg('TENNIS SE gate S->N',[-153.5,-97.5,0.05],[[-153.5,-106.0],[-158.0,-112.0]])
  // 3. YOUTH south park & entrance apron
  await walkSeg('YOUTH south park W->E',[-198.0,18.0,0.05],[[-182.5,14.0],[-159.0,12.0]])

  await walkSeg('Track to north courts',[-181,35.8,0],[[-173,23],[-166,15],[-159,8],[-153,-1],[-147,-16]])
  await walkSeg('South entrance steps',[-182.5,15,0],[[-182.5,9.6]])
  assert(await p.evaluate(()=>window.nwStep(0,0)[2])>.6,'south landing height')

  // Northwest overview and detail views
  await snap('nw_youth_aerial.png',[-151,39,85,-193,8,2,32])
  await snap('nw_youth_lane.png',[-167,49,60,-168,2,4,56])
  await snap('nw_youth_park.png',[-198,2,26,-192,3,10,78])
  await snap('nw_overview_fig145.png',[-110,106,59,-158,3,-55,62])
  await snap('nw_youth_south_fig67.png',[-171,2,21,-181,5.3,8.5,75])
  await snap('nw_youth_east_fig8.png',[-148.0,3.0,14.0,-166.0,6.5,-4.0,62])
  await snap('nw_north_avenue_fig9.png',[-102.0,3.2,-38.0,-88.0,9.0,-68.0,66])
  await snap('nw_plaza_palms_fig1012.png',[-139,2.6,-39,-146,1.4,-50,65])
  await snap('nw_courts.png',[-141,9,-85,-172,2,-99,67])
  await snap('nw_north_gate_fig13.png',[-120.0,2.8,-58.0,-94.0,3.0,-78.0,62])

  }
  assert.deepEqual(errors,[])
  console.log(venues?'VENUES PASSED':pond?'NORTH LAKE PASSED':rooms?'ROOMS PASSED':grove?'GROVE PASSED':tower?'TOWER PASSED':courts?'COURTS PASSED':teach4?'TEACH4 PASSED':west?'WEST PASSED':admin?'ADMIN PASSED':'ALL NW ZONE TESTS PASSED')
 }finally{await browser.close()}
})()
