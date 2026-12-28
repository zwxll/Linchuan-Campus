import * as T from 'three'

// Merge wearing surfaces before measuring edge dirt so intersections stay clear.
export const cement=/^(铺装|西侧水泥路|东侧混凝土大道|北广场沥青道|食堂西道|宿舍沥青路|楼间沥青道路|行政东道|庭院风化水泥|庭院深灰步道|北门旧水泥|青少水泥坪|青少林荫道|北门水泥广场|南场水泥|垃圾站地坪)(?:\.\d+)?$/
export const marking=/^(路中黄线|西南弯道黄线|北门黄标线|北门白标线|校道白标线|车位白线|垃圾站黄线)$/
export const curb=/^(校道侧石|青少路缘|楼间路缘石|东侧路缘灰|行政东路缘|北门路缘灰|庭院路缘|北门侧石灰)$/

export function roadMaps({batches,mats}){
 const c=document.createElement('canvas')
 c.width=c.height=2048
 const ctx=c.getContext('2d')
 ctx.setTransform(3,0,0,3,1024,1024)
 ctx.fillStyle='#fff'
 ctx.beginPath()
 for(const {m,pos,idx} of batches){
  if(!cement.test(mats[m].name))continue
  for(let i=0;i<idx.length;i+=3){
   const a=idx[i]*3,b=idx[i+1]*3,d=idx[i+2]*3
   const x=pos[a],z=pos[a+2]
   if((pos[b+2]-z)*(pos[d]-x)<=(pos[b]-x)*(pos[d+2]-z))continue
   ctx.moveTo(x,z)
   ctx.lineTo(pos[b],pos[b+2])
   ctx.lineTo(pos[d],pos[d+2])
   ctx.closePath()
  }
 }
 ctx.rect(144,296,78,15.5)
 ctx.rect(222,230,12.5,64)
 ctx.moveTo(222,294);ctx.arc(222,294,12.5,0,Math.PI/2);ctx.closePath()
 ctx.rect(146,228,76,68)
 ctx.fill()
 const alpha=ctx.getImageData(0,0,c.width,c.height).data
 const mask=new Uint8Array(c.width*c.height)
 for(let i=0;i<mask.length;i++)mask[i]=alpha[4*i+3]
 const edges=new T.DataTexture(mask,c.width,c.height,T.RedFormat)
 // Filtered, repeatable noise keeps fine aggregate stable in flight.
 const data=new Uint8Array(256*256)
 let seed=4711
 for(let i=0;i<data.length;i++){
  seed=(Math.imul(seed,1664525)+1013904223)>>>0
  data[i]=seed>>>24
 }
 const grain=new T.DataTexture(data,256,256,T.RedFormat)
 grain.wrapS=grain.wrapT=T.RepeatWrapping
 for(const map of [grain,edges]){
  map.magFilter=T.LinearFilter
  map.minFilter=T.LinearMipmapLinearFilter
  map.generateMipmaps=true
  map.needsUpdate=true
 }
 return {roadEdges:{value:edges},roadGrain:{value:grain}}
}

export const roadNoise=`
uniform sampler2D roadEdges,roadGrain;
float gritAt(vec2 p){return texture2D(roadGrain,(p+.5)/256.).r;}
`
export const concrete=`
 vec2 p=wp.xz;
 vec2 uv=p*(3./2048.)+.5;
 float margin=clamp(1.3-textureLod(roadEdges,uv,0.).r*.74-textureLod(roadEdges,uv,2.).r*.56,0.,1.);
 vec2 q=p+vec2(gritAt(p*.81),gritAt(p*.63+17.))*.48;
 float dust=gritAt(q*.16)*.45+gritAt(q*.54)*.31+gritAt(p*2.7)*.16+gritAt(p*11.)*.08;
 float sand=gritAt(p*53.);
 float grit=gritAt(p*154.);
 float pits=gritAt(p*23.);
 float fine=1.-smoothstep(.008,.07,length(fwidth(p)));
 float worn=smoothstep(.37,.74,dust+.045*(pits-.5));
 float moisture=.52*gritAt(q*.23+31.)+.26*gritAt(q*1.25)+.14*gritAt(p*5.)+.08*sand;
 float wet=smoothstep(.60,.74,moisture+margin*.28);
 // Physical saw cuts, crumbled shoulders and occasional short hairline cracks.
 vec2 size=vec2(4.6,5.2);
 vec2 slab=(p-vec2(0.,.2)+.009*(sand-.5)+.014*(pits-.5))/size+.5;
 vec2 delta=abs(fract(slab)-.5)*size;
 vec2 aa=max(fwidth(p),vec2(.001));
 vec2 cut=(1.-smoothstep(vec2(.0),.012+aa*.66,delta))*min(vec2(1.),.025/aa);
 float seam=max(cut.x,cut.y);
 float rim=1.-smoothstep(.006,.05+.09*pits,min(delta.x,delta.y));
 float fissure=abs(gritAt(q*.92+7.)+.09*(pits-.5)+.04*(sand-.5)-.5);
 float crack=(1.-smoothstep(.002,.015,fissure))*smoothstep(.63,.8,gritAt(p*.68+26.))*(1.-smoothstep(.006,.04,length(aa)));
 vec2 panel=floor(slab+.5);
 float tint=textureLod(roadGrain,(panel*3.+.5)/256.,0.).r;
 // Localized repairs, with one sawn edge and an eroded perimeter.
 vec2 patchDist=abs(fract(slab)-.5-vec2(.16,-.21))-vec2(.22,.28);
 float patchMask=1.-smoothstep(-.02,.01,max(patchDist.x,patchDist.y)+.09*(dust-.5)+.018*(pits-.5));
 vec3 surface=mix(vec3(.69,.69,.70),vec3(1.29,1.25,1.21),worn);
 surface*=.91+.18*tint+.12*(pits-.5)+fine*(.4*(sand-.5)+.69*(grit-.5));
 surface+=fine*(.62*smoothstep(.81,.99,grit)+.25*smoothstep(.84,.98,sand));
 if(tint>.93)surface=mix(surface,vec3(.73,.72,.71)*(.88+.24*sand),.66*patchMask);
 surface*=1.-.41*seam-.096*rim*(.3+pits)-.44*crack;
 surface*=mix(vec3(1.),vec3(.63,.57,.50),margin*(.7+dust));
 surface*=1.-.26*wet;
 diffuseColor.rgb*=surface;
`
export const wornPaint=`
 if(wp.y<.18){
  vec2 p=wp.xz;
  float cover=.34*gritAt(p*1.25)+.27*gritAt(p*7.)+.22*gritAt(p*43.)+.17*gritAt(p*145.);
  diffuseColor.rgb=mix(vec3(.205,.195,.184),diffuseColor.rgb,.76*smoothstep(.34,.65,cover));
 }
`
export const stoneEdge=`
 vec2 p=wp.xz;
 float joint=abs(fract((p.x+p.y)*.93)-.5);
 float nick=gritAt(p*41.+wp.y*34.);
 float soil=.48*gritAt(p*.85)+.32*gritAt(p*7.)+.20*nick;
 diffuseColor.rgb*=mix(.34,.96,soil)*(.87+.26*nick)*(1.-.5*(1.-smoothstep(.002,.016,joint)));
`
