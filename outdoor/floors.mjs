// Index only floor finishes and low steps. Roofs, furniture and walls must
// never create a path through a blocked cell in the navigation mask.
const finishes=new Set('道路 铺装 场地 草坪 庭院草坪 庭院路缘 溪岸毛石 米白石材 教室地砖 若士楼地砖 运动地胶 篮球地胶 羽球蓝 跑道 球场红底 球场绿内 网球蓝底 网球青内 广场石 食堂浅灰砖 广场暖红砖 广场蓝石条 广场白石 桥面青砖 信息台阶灰 食堂红台阶'.split(' '))
for(const name of '跑道塑胶红 足球深绿草 足球浅绿草 北门水泥广场 南场红胶 北广场沥青道 南门沥青道路 庭院风化水泥 南场水泥 南场绿胶 庭院深灰步道 青少林荫道 北门旧水泥 西侧水泥路 南场花砖 东侧混凝土大道 广场深灰嵌边 溪岸砖坪 东侧红砖步道 路缘绿地 行政前庭砖 本初楼前庭砖 庭院北绿带 西楼灰砖 食堂西道 操场周边绿坪 楼间沥青道路 东侧绿带草坪 行政青砖 球场白线 本初楼暖褐台阶 行政东路缘 行政东草坪 跳远沙坑 青少路缘 北湖红砖岸 北门侧石灰'.split(' '))finishes.add(name)
const cell=x=>Math.floor(x/4)
const key=(i,j)=>i+1024*j
function index(items,bounds){
 const cells=new Map()
 for(const item of items){
  const [x0,x1,z0,z1]=bounds(item)
  for(let i=cell(x0);i<=cell(x1);i++)for(let j=cell(z0);j<=cell(z1);j++){
   const k=key(i,j)
   if(!cells.has(k))cells.set(k,[])
   cells.get(k).push(item)
  }
 }
 const empty=[]
 return (x,z)=>cells.get(key(cell(x),cell(z)))||empty
}

// Join the exported road edge to the lawn and tower base before shading and walking.
export function extendAdminRoad({mats,batches}){
 const outline=[[1.4525,302.75],[6,306.5],[66,306.5],[66.7,305.7],[70.25,305.7],[70.25,304.001]]
 batches.push({
  m:mats.findIndex(m=>m.name==='铺装'),id:'',
  pos:new Float32Array(outline.flatMap(([x,z])=>[x,.035,z])),
  norm:new Int8Array(outline.flatMap(()=>[0,127,0])),
  idx:new Uint16Array([0,1,2,0,2,3,0,3,5,3,4,5])
 })
}

export function modelGround({mats,batches}){
 const faces=[]
 for(const {m,id,pos:p,idx:t} of batches){
  const name=mats[m].name.replace(/\.\d+$/,'')
  const steps=name==='浅灰 · 暂估体块'&&(!id||/^(ADMIN|TEACH|GATE|HALL)/.test(id))
  const edging=name==='陶砖'&&(!id||id.startsWith('CONN_'))
  if(!finishes.has(name)&&!steps&&!edging)continue
  for(let i=0;i<t.length;i+=3){
   const a=t[i]*3,b=t[i+1]*3,c=t[i+2]*3,y=p[a+1]
   if(y<=0||p[b+1]!==y||p[c+1]!==y)continue
   if(y>.72&&name!=='若士楼地砖'&&name!=='教室地砖')continue
   if(!id&&(steps||edging)&&y>.4)continue
   const x=p[a],z=p[a+2],u=p[b],v=p[b+2],q=p[c],r=p[c+2]
   if((v-z)*(q-x)>(u-x)*(r-z))faces.push({x,z,u,v,q,r,y:Math.round(y*1000)/1000})
  }
 }
 const nearby=index(faces,({x,z,u,v,q,r})=>[Math.min(x,u,q),Math.max(x,u,q),Math.min(z,v,r),Math.max(z,v,r)])
 return (x,z,h)=>{
  // The flag dais has an extra stone tread around the central plinth.
  if(h===.48&&(x-105)**2+(z-65)**2<=2.92**2)h=.62
  const limit=h<.72 ? .72 : h+.15
  for(const f of nearby(x,z)){
   if(f.y<=h||f.y>limit)continue
   const {x:a,z:b,u,v,q,r}=f
   if((v-b)*(x-a)>=(u-a)*(z-b)&&(r-v)*(x-u)>=(q-u)*(z-v)&&(b-r)*(x-q)>=(a-q)*(z-r))h=f.y
  }
  return h
 }
}

// Administrative entrance: x limits, z limits, top heights at the two x edges.
// Test the upper treads first where the stone courses overlap.
export const adminPorch=[
 [37.88,49.72,288.5,292.2,.7,.7],
 [37.88,50.1,288.5,292.6,.545,.545],
 [37.88,50.48,288.5,293,.39,.39],
 [37.88,50.86,288.5,293.4,.235,.235],
 [31.5,33.1,288.8,292.2,.39,.39],
 [33.1,36.5,290.5,292.2,.39,.08],
 [33.1,37.88,288.8,290.5,.39,.7]
]

// Last flag selects a slope along z instead of x.
export const westPorch=[
 [54.6,65.5,250.65,252.2,.311,.5,true],
 [57,65.5,252.2,252.6,.5,.5],
 [57,65.5,252.6,253,.395,.395],
 [57,65.5,253,253.4,.29,.29],
 [57,65.5,253.4,253.8,.185,.185],
 [54.6,57,252.2,256.8,.5,.08,true]
]
export const internationalPorch=[
 [154,162,206.5,209.2,.6,.6],
 [154,162,209.2,209.6,.465,.465],
 [154,162,209.6,210,.33,.33],
 [154,162,210,210.4,.195,.195],
 [146,147.6,207.3,210.5,.33,.33],
 [147.6,151.4,208.9,210.5,.33,.09],
 [151.4,153,208.9,211.1,.09,.09],
 [147.6,154,207.3,208.9,.33,.6]
]

// Keep the bridge rigid while widening the inlet towards the water tower.
// Offsets taper to zero at the road, gym apron and canal.
export const lakeShift=4.1
export function bankOffset(x,z){
 if(x<=-89||x>=-45||z<=-62||z>=-29)return 0
 const mix=t=>Math.min(1,Math.max(0,t))
 const west=mix((-68-x)/5),east=mix((x+62)/6)
 const north=mix((-35-z)/9)
 const south=lakeShift-1+.25*west-1.7*east
 const far=lakeShift+1+2*west-2.65*mix((x+65)/6)
 return (south+(far-south)*north)*mix((x+89)/12)*mix((-45-x)/4)*mix((z+62)/6)*mix((-29-z)/2)
}

// The north stair moves two metres farther than the south stair.
export const bridgeAngle=Math.atan2(2,19.4)
const sin=Math.sin(bridgeAngle),cos=Math.cos(bridgeAngle)
export function bridgeHeight(z){
 const d=Math.abs(z)
 if(d<=2.6)return .88
 if(d<=3.02)return .72
 const end=z<0?9.66:9.86
 return d<=end?.56:d<=end+.44?.49:d<=end+.86?.33:.17
}

// The half-metre walk mask rounds the seats and their clearance into solid
// cells. Resolve just these fixtures at their rendered size. Zero denotes
// the clear apron, null a solid obstacle, undefined the normal walk mask.
export const parkBenches=[]
for(const z of [110,150,190,230])parkBenches.push([93.2,z,Math.PI/2],[113.8,z,-Math.PI/2])
for(const z of [-22,-55,-88])parkBenches.push([171.5,z,Math.PI/2])

export function lowFixtures(trees){
 const items=[]
 function add(x,z,w,d,y,pad=.08,type='seat'){
  items.push({x,z,w,d,y,pad,type})
 }
 for(let z=228;z<=278;z+=5)if(z!==253&&z!==263)add(-50,z,.22,.9,.52)
 for(const [x,z] of [[3,277],[8,281]])add(x,z,.26,.925,.56,.34)
 // These seats were stretched and relocated in the exported campus.
 for(const [l,r] of [[17.61,19.81],[41.26,43.79],[62.99,65.33],[-18.4,-16.55]])
  add((l+r)/2,l<0?258.4:258.75,(r-l)/2,.23,.52,l<0?0:.55)
 for(const z of [11.6,-4.6])add(-44.73,z,.41,1.25,.54,.47,'curve')
 for(const [x,z] of trees){
  if(x===-47.2&&z>=230&&z<=276)add(x,z,.69,.69,.22,.26,'bracedPit')
  if(Math.abs(x-81.07)<.01&&z>=97&&z<=250)add(x,z,.41,.78,.175,.34,'pit')
 }
 for(const [x,z,ry] of parkBenches)add(x,z,.24,.85,.5,0,ry>0?'west':'east')
 const nearby=index(items,({x,z,w,d,pad})=>[x-w-pad,x+w+pad,z-d-pad,z+d+pad])
 return (x,z)=>{
  for(const item of nearby(x,z)){
   const {w,d,y,pad,type}=item,dx=x-item.x,dz=z-item.z
   const a=Math.abs(dx),b=Math.abs(dz)
   if(a>w+pad||b>d+pad)continue
   if(type==='curve'){
    const t=Math.max(-1,Math.min(1,dz))
    return Math.hypot(dx+.16*Math.sin(3*t),dz-t)<=.25?y:0
   }
   if(a>w||b>d)return 0
   if(type==='pit'||type==='bracedPit'){
    if(Math.hypot(dx,dz)<.36||type==='bracedPit'&&a>.35&&b<.13)return null
    if(type==='bracedPit'&&Math.max(a,b)<.59)return .12
   }
   if(type==='west'&&dx<-.17||type==='east'&&dx>.17)return null
   return y
  }
 }
}

export function walkFloors(grid,decks,ground,roofAt){
 const nearby=index(decks||[],d=>[d.x0,d.x1,d.z0,d.z1])
 function base(x,z){
  if((x>=144&&x<=234.5&&z>=296&&z<=311.5)||
     (x>=221.5&&x<=234.5&&z>=230&&z<296)||(x>=181&&x<=189&&z>=285&&z<296)||
     (x>=145&&x<=198&&z>=213.5&&z<222.5)||
     (x>184&&x<200.5&&z>266&&z<276.5))return 0
  if(x>=54.6&&x<=65.5&&z>=250.65&&z<=256.8||x>=145.75&&x<=162&&z>=206.5&&z<=211.1){
   if(x>=153&&x<154&&z>=208.9&&z<=210.4||z>=206.5&&z<207.3&&[154.3,158,161.7].some(u=>Math.abs(x-u)<.32))return null
   for(const [a,b,c,d,h,k,alongZ] of x<66?westPorch:internationalPorch){
    if(x>=a&&x<=b&&z>=c&&z<=d)return h+(k-h)*(alongZ?(z-c)/(d-c):(x-a)/(b-a))
   }
   if(x<58.5&&z>=252.25||x>=145.75&&z>=207.3)return 0
  }
  if(Math.abs(x+65)<3.5&&Math.abs(z+41.5+lakeShift)<11.6){
   const u=Math.abs((x+65)*cos-(z+41.5+lakeShift)*sin),v=(x+65)*sin+(z+41.5+lakeShift)*cos
   const width=Math.max(1.22,Math.min(2.82,1.22+(2.6-Math.abs(v))*1.6/1.15))
   if(Math.abs(v)<=(v<0?10.94:11.14)&&u<width-.28)return bridgeHeight(v)
   if(Math.abs(v)>(v<0?10.94:11.14)&&u<1.25)return 0
   if(Math.abs(v)<(v<0?9.66:9.86)&&u<width+.3)return null
  }
  // Sample the original shoreline mask at the corresponding pre-shift location.
  if(x>-89&&x<-45&&z>-62&&z<-29){
   let lo=z,hi=z+8
   for(let i=0;i<10;i++){
    const mid=(lo+hi)/2
    if(mid-bankOffset(x,mid)<z)lo=mid
    else hi=mid
   }
   z=(lo+hi)/2
  }
  const u=Math.round((x+280)*2),v=Math.round((z+300)*2)
  // The old fixed grille occupied two cells. The moving leaf now handles collision.
  if(x>=77.25&&x<78.25&&z>=307.75&&z<308.25)return 0
  if(x>=31.5&&x<=51&&z>=288.75&&z<=293.75){
   // Allow passage beside the left portal column at x=39.
   if(z<291.25&&((x>=38.65&&x<40.25)||(x>=46.75&&x<48.75)))return null
   for(const [a,b,c,d,h,k] of adminPorch){
    if(x>=a&&x<=b&&z>=c&&z<=d)return h+(k-h)*(x-a)/(b-a)
   }
   return 0
  }
  const q=u<0||v<0||u>=1120||v>=1360?255:grid[v*1120+u]
  return q===255?null:q/20
 }
 function surfaceAt(x,z,curY,tread=false){
  if(x>=200.4&&x<=204.7&&z>=221.5&&z<230)return ground(x,z,0)
  if(x>198.3&&x<200.4&&z>=221.5&&z<229.8){
   const run=z-221.5
   return .09+.17*(run>=8?18:9*Math.floor(run/4)+Math.min(9,1+Math.floor(run%4/.3)))
  }
  // The walk mask stores only one elevation. Retain the upper foyer over the open garage.
  if(curY<.72&&((x>=145&&x<=199&&z>=222&&z<=268)||
    (x>=144&&x<=200.5&&z>=268&&z<=285)||(x>=195.5&&x<=222&&z>=230&&z<=296)))return ground(x,z,0)
  if(curY>=3.28&&curY<4&&((x>184&&x<200.5&&z>266&&z<276.5)||(x>=143.5&&x<155&&z>277&&z<=285.5)))return null
  const g=base(x,z)
  // Supersede the exported short ramp and its stair decks only at ground level.
  if(curY<.72&&x>=54.6&&x<=65.5&&z>=250.65&&z<=256.8)return ground(x,z,g)
  let best=null
  for(const d of nearby(x,z)){
   if(x<d.x0||x>d.x1||z<d.z0||z>d.z1)continue
   if(d.r!==undefined){
    const rr=Math.hypot(x-(d.x0+d.x1)/2,z-(d.z0+d.z1)/2)
    if(rr>d.r||(d.rMin!==undefined&&rr<d.rMin))continue
   }
   const t=d.pyramid?Math.min(1,Math.max(0,Math.min((d.z1-z)/(d.z1-d.z0),(x-d.x0)/d.wing,(d.x1-x)/d.wing))):(d.eastWest||d.climbX)?(x-d.x0)/(d.x1-d.x0):(z-d.z0)/(d.z1-d.z0)
   if(d.y1===undefined){
    // The ground mask continues under corridors and raised platforms.
    if(Math.abs(d.y0-curY)<=.72&&(best===null||d.y0>best))best=d.y0
    continue
   }
   const h=d.y0+(d.y1-d.y0)*t
   if(Math.abs(h-curY)>.72)continue
   if(!tread)return h
   if(!d.steps&&Math.abs(d.y1-d.y0)<.1)return ground(x,z,h)
   const steps=d.steps||10,low=Math.min(d.y0,d.y1),rise=Math.abs(d.y1-d.y0)/steps
   return ground(x,z,low+.04+rise*Math.max(1,Math.min(steps,Math.ceil((h-low)/rise))))
  }
  if(best===null&&g!==null&&Math.abs(g-curY)<=.72)best=g
  if(best===null&&curY>=3.28&&(!tread||curY>18.01)){
   const roof=roofAt(x,z)
   if(roof!==null&&curY-roof<=1&&roof-curY<=.72)return roof
  }
  return best===null?null:ground(x,z,best)
 }
 function surface(x,z){
  const g=base(x,z)
  return g===null?null:surfaceAt(x,z,ground(x,z,g))
 }
 return {surface,surfaceAt,base}
}
