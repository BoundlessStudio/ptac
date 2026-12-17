import {at} from './boards.js'
import {yAt} from './garden.js'
import {bankPoses} from './field-poses.js'
import {floatsAtRest} from './framing.js'
import {modelId} from './forms.js'

const tau=2*Math.PI
const facing=dir=>[Math.PI/2,0,-Math.PI/2,Math.PI][dir]
const natural=dir=>dir===2?.76:dir===0?-.12:0
// Face the assigned direction. On uneven ground allow a three-quarter
// stance like the original field poses. The facing marker stays exact.
const angles=[0,-Math.PI/8,Math.PI/8,-.76,.76]
// Treat a bank as the particular tile it occupies. A tail can hang
// around its corner without shrinking the whole model to clear an
// imaginary wall that extends across the board.
const banks=[]
for(let x=-2;x<=2;x++)for(let z=-2;z<=2;z++){
 if(!x&&!z)continue
 const axes=[]
 for(let n=0;n<16;n++){
  const angle=n*tau/16,i=Math.sin(angle),j=Math.cos(angle)
  const edge=x*i+z*j-(Math.abs(i)+Math.abs(j))/2
  if(edge>.1)axes.push({angle,x:i,z:j,edge})
 }
 banks.push({x,z,axes,distance:Math.hypot(Math.max(0,Math.abs(x)-.5),Math.max(0,Math.abs(z)-.5))})
}
export function ledges(b,u,base,reach=Infinity){
 const t=b.tiles[u.i],walls=[]
 const hover=floatsAtRest(u)?.067:0
 for(const {x,z,axes,distance} of banks){
  if(distance>reach+.16)continue
  const tile=at(b,t.x+x,t.z+z)
  if(!tile||tile.kind==='void')continue
  const rise=yAt(tile)-base
  const cut=rise+.024-hover
  if(rise>.06&&cut>0)walls.push({axes,cut,margin:-.014,distance})
  if(tile.prop){
   const tree=tile.prop==='tree'
   const height=rise+(tree?1.1:tile.prop==='rock'?.68:.87)-hover
   if(height>.06)walls.push({axes,cut:height,margin:tree?.105:.044,distance})
  }
 }
 return walls
}

function projection(yaw,wall){
 // Interpolate supporting planes, never the vertices of the Pokémon.
 const index=((wall.angle-yaw)/tau*16+32)%16,lo=Math.floor(index)
 const d=tau/16
 return {x:wall.x,z:wall.z,edge:wall.edge,i:lo,j:(lo+1)%16,
  a:Math.sin(d*(lo+1-index))/Math.sin(d),b:Math.sin(d*(index-lo))/Math.sin(d)}
}
// Find the smallest shift into the open part of this square. The closest
// feasible point is either the centre, a projection onto one edge or an
// intersection of two edges. Never detach the unit from its own marker.
function closest(planes,limit){
 if(planes.every(p=>p.d>=0))return {x:0,z:0,offset:0}
 let best
 function consider(x,z){
  const offset=Math.hypot(x,z)
  if(offset>limit||best&&offset>=best.offset)return
  if(planes.every(p=>x*p.x+z*p.z<=p.d+1e-6))best={x,z,offset}
 }
 for(const [i,p] of planes.entries()){
  if(p.d>=0)continue
  consider(p.x*p.d,p.z*p.d)
  for(let j=0;j<planes.length;j++){
   const q=planes[j]
   if(i===j)continue
   const det=p.x*q.z-p.z*q.x
   if(Math.abs(det)>.0001)consider((p.d*q.z-p.z*q.d)/det,(p.x*q.d-p.d*q.x)/det)
  }
 }
 return best
}
export function fieldStance(fit,scale,u,walls){
 const usual=solveStance(fit,scale,u,walls)
 const alternate=bankPoses[modelId(u)]
 if(alternate&&usual.k<.94){
  const tucked=solveStance(alternate.fit,scale,u,walls)
  if(tucked.k>usual.k+.03)return {...tucked,tucked:true}
 }
 return usual
}
function solveStance(fit,scale,u,walls){
 const dir=facing(u.dir),usual=natural(u.dir)
 const rest={yaw:dir+usual,x:0,z:0,offset:0,k:1,lift:0}
 if(!walls.length||!fit?.rim)return rest
 const s=scale/fit.factor,height=(fit.field[3]-fit.field[1])*s
 const capacity=.137,reach=fit.field[6]*s+capacity+.015
 const nearby=walls.filter(w=>w.distance<=reach)
 if(!nearby.length)return rest
 const lifts=floatsAtRest(u)?[0,.18,.37,.55,.76]:[0]
 let best,score=Infinity
 for(const angle of new Set([usual,...angles])){
  const yaw=dir+angle,turn=Math.abs(angle-usual)*.062
  const planes=nearby.map(w=>({cut:w.cut,margin:w.margin,axes:w.axes.map(axis=>projection(yaw,axis))}))
  // A hovering Pokémon can rise over the lip of a bank. Keep feet,
  // shadows, rings and the tactical origin on the assigned square.
  for(const lift of lifts){
   const active=planes.filter(p=>p.cut>lift)
   for(let step=0;step<=36;step++){
    const k=1-step/50,penalty=turn+lift*.31+(1-k)*1.65
    if(penalty>=score)break
    let possible=true
    for(const p of active){
     const start=16*Math.min(11,Math.floor(12*(p.cut-lift)/(height*k)))
     p.d=-Infinity
     for(const axis of p.axes){
      const extent=(axis.a*fit.rim[start+axis.i]+axis.b*fit.rim[start+axis.j])*s*k
      const gap=axis.edge+p.margin-extent
      if(gap>p.d){p.x=axis.x;p.z=axis.z;p.d=gap}
     }
     if(p.d < -capacity){possible=false;break}
    }
    if(!possible)continue
    const shift=closest(active,capacity)
    if(!shift)continue
    const cost=penalty+shift.offset*.51
    if(cost<score){score=cost;best={yaw,k,lift,...shift}}
    if(!score)return best
    break
   }
  }
 }
 return best||rest
}

// The animation rig is a child of the tactical anchor. Keep selection,
// the facing arrow, the contact point and all movement paths on that anchor.
export function placeStance(a,stance,end=stance,t=0){
 const {show}=a
 const fit=stance.tucked?bankPoses[a.model??modelId(a.u)].fit:a.fit
 a.standingFit=fit
 if(stance===end)a.tuck?.(!!stance.tucked)
 const [cx,floor,cz,top]=fit.field
 const yaw=a.root.rotation.y,c=Math.cos(yaw),s=Math.sin(yaw)
 const k=stance.k+(end.k-stance.k)*t
 const x=stance.x+(end.x-stance.x)*t,z=stance.z+(end.z-stance.z)*t
 const scale=a.scale*k/fit.factor
 a.height=(top-floor)*scale
 a.radius=fit.field[5]*scale
 show.scale.setScalar(a.scale*k)
 show.position.set(-cx*scale+c*x-s*z,.006-floor*scale,-cz*scale+s*x+c*z)
}
export function poseAt(b,a,i,y){
 const u={...a.u,i}
 // Rules resolve before playback. Use the rig still on screen until a
 // transformation, recall or knockout actually reaches its animation.
 if(a.model&&a.model!==modelId(u)){u.id=a.model;delete u.transformed}
 return fieldStance(a.fit,a.scale,u,ledges(b,u,y,a.reach))
}
export function stand(b,a,point){
 const stance=poseAt(b,a,a.u.i,point.y)
 a.stance=stance
 if(floatsAtRest(a.u))a.root.position.y=point.y+.067+stance.lift
 a.root.rotation.y=stance.yaw
 placeStance(a,stance)
}

