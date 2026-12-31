import {Box3,Vector3,Ray} from 'three'

// The finish is .154 m outside the facade origin. A running paw or shoe
// reaches .80 m ahead of the root, even on the first frame of a stop.
export const corridorClearance=1.04

// The corridor facade is slanted. In its local frame z is the signed
// distance along the campus Z axis from the wall at this x.
export function classroomWalls({x0,x1,zN,baseY,wallZ,doorBackX,doorFrontX},slope){
 const bottom=baseY-.3,top=baseY<1?3.6:baseY+3.6
 const box=(a,b,c,d,y=bottom)=>new Box3(new Vector3(a,y,c),new Vector3(b,top,d))
 const end=wallZ(x0)+.25
 const shell=[
  box(x0-.12,x0+.12,zN-.26,end),
  box(x1-.12,x1+.12,zN-.26,wallZ(x1)+.15),
  box(x0,x1,zN-.28,zN+.04)
 ]
 const half=.60
 const facade=[
  box(x0,doorBackX-half,-.27,.25),
  box(doorBackX+half,doorFrontX-half,-.27,.25),
  box(doorFrontX+half,x1,-.27,.25),
  box(x0,x1,-.27,.25,baseY+2.25)
 ]
 const bounds=box(x0-.12,x1+.12,zN-.28,end+.02)
 return {shell,facade,bounds,wallZ,slope}
}

// Reuse the same solid volumes for movement and the third-person camera.
const body=new Box3(),ray=new Ray(),hit=new Vector3()
export function touchesWall(walls,x,y,z){
 const r=.29
 body.min.set(x-r,y+.08,z-r)
 body.max.set(x+r,y+1.66,z+r)
 if(body.max.x<walls.bounds.min.x||body.min.x>walls.bounds.max.x||
    body.min.y>walls.bounds.max.y||body.max.y<walls.bounds.min.y||
    body.max.z<walls.bounds.min.z||z>walls.bounds.max.z+corridorClearance)return false
 for(const box of walls.shell)if(box.intersectsBox(body))return true
 const depth=z-walls.wallZ(x),extent=r*(1+walls.slope)
 // Extend only the corridor approach. Keep the interior aisle, camera
 // and real door openings at their original dimensions.
 body.min.z=depth-(corridorClearance-.25)
 body.max.z=depth+extent
 for(const box of walls.facade)if(box.intersectsBox(body))return true
 return false
}

function clip(boxes,length){
 for(const box of boxes){
  if(box.containsPoint(ray.origin))return 0
  if(ray.intersectBox(box,hit)){
   const t=hit.sub(ray.origin).dot(ray.direction)/ray.direction.lengthSq()
   length=Math.min(length,Math.max(0,t-.25))
  }
 }
 return length
}

export function wallCameraLimit(walls,origin,dir,length){
 if(walls.bounds.distanceToPoint(origin)>length+.25)return length
 ray.set(origin,dir)
 length=clip(walls.shell,length)
 ray.origin.z-=walls.wallZ(origin.x)
 ray.direction.z+=walls.slope*dir.x
 return clip(walls.facade,length)
}
