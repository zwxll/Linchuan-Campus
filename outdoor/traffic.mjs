// Distance along each looping lane increases in the driving direction.
export function traffic(cars){
 const colors=[0xfdf9ed,0x40617e,0xa8482d,0x2d3742,0x6f7f8a,0xc79434,0xd8dce0,0x3b6e5c]
 const vehicles=Array.from({length:14},(_,i)=>{
  const east=i>=6,j=east?i-6:i,d=j%2?1:-1
  const lane=east?(d>0?(j%4<2?268.2:264.4):(j%4<2?280.8:284.6)):344+6*d
  const length=east?630:355,limit=east?10.5+(j%3)*1.4:9
  const start=east?(d>0?-305:325):95-177*d
  return {east,d,lane,start,length,limit,speed:limit,p:j*(east?82:78)%length,
   yaw:east?-d*Math.PI/2:d>0?0:Math.PI,color:colors[east?j:j%3]}
 })
 function hitsCar(x,y,z,riding=false){
  const radius=riding?.97:.36
  return y<1.5&&y>-1.7&&vehicles.some(v=>
   Math.abs((v.east?x:z)-v.lane)<1.08+radius&&
   Math.abs((v.east?z:x)-v.start-v.d*v.p)<2.28+radius)
 }
 let last=0
 function update(t,player,riding){
  const dt=Math.min(.08,Math.max(0,t-last))
  last=t
  for(const [i,v] of vehicles.entries()){
   const {east,d,lane,start,length}=v
   let room=Infinity
   for(const other of vehicles){
    if(other===v||lane!==other.lane)continue
    room=Math.min(room,(other.p-v.p+length)%length-6)
   }
   if(player&&player.y<1.5&&player.y>-1.7&&Math.abs((east?player.x:player.z)-lane)<(riding?2.45:2)){
    const target=((east?player.z:player.x)-start)*d
    const gap=target-v.p
    // Also guard the re-entry point when the route wraps around.
    if(gap>=0||target>=-4&&target<4)room=Math.min(room,(gap<0?gap+length:gap)-(riding?4.8:4.1))
   }
   // Brake at 5 m/s², then cap travel for sudden crossings at low frame rates.
   room=Math.max(0,room)
   v.speed=Math.min(v.limit,v.speed+3*dt,Math.sqrt(10*room))
   v.p=(v.p+Math.min(room,v.speed*dt))%length
   const pos=start+d*v.p
   cars.place(i,east?lane:pos,0,east?pos:lane,v.yaw,v.color)
  }
 }
 return {hitsCar,update}
}
