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
  const limit=h<.72 ? .72 : h+.15
  for(const f of nearby(x,z)){
   if(f.y<=h||f.y>limit)continue
   const {x:a,z:b,u,v,q,r}=f
   if((v-b)*(x-a)>=(u-a)*(z-b)&&(r-v)*(x-u)>=(q-u)*(z-v)&&(b-r)*(x-q)>=(a-q)*(z-r))h=f.y
  }
  return h
 }
}

export function walkFloors(grid,decks,ground,roofAt){
 const nearby=index(decks||[],d=>[d.x0,d.x1,d.z0,d.z1])
 function base(x,z){
  if((x>=144&&x<=234.5&&z>=296&&z<=311.5)||
     (x>=221.5&&x<=234.5&&z>=230&&z<296)||(x>=181&&x<=189&&z>=285&&z<296)||
     (x>=145&&x<=198&&z>=213.5&&z<222.5)||
     (x>184&&x<200.5&&z>266&&z<276.5))return 0
  const u=Math.round((x+280)*2),v=Math.round((z+300)*2)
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
