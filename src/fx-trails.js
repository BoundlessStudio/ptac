import {V,TAU,arc,pulse,ease,span,ribbon,batch,slashShape} from './fx-parts.js'

export const series=(count,make)=>Array.from({length:count},(_,i)=>make(i))

// A hoop perpendicular to a shot. Tilt towards the camera just enough to
// keep the opening visible in profile, even when the camera orbits.
export function hoop(c,colors=c.palette,segments=44){
 const {g,eye,side,ahead}=c
 const stroke=ribbon(g,colors[0],colors[2],segments)
 const width=V()
 return (center,radius,alpha,thickness=.05,ruffle=0,phase=0)=>{
  width.copy(side).addScaledVector(ahead,side.dot(eye)>0?-.45:.45).normalize()
  const radial=u=>width.clone().multiplyScalar(Math.cos(TAU*u)).setY(Math.sin(TAU*u))
  stroke(u=>center.clone().addScaledVector(radial(u),radius*(1+ruffle*Math.cos(TAU*12*u+phase))),
   u=>thickness*(1-.25*Math.cos(TAU*u+phase)),radial,alpha)
 }
}

// Short-lived fragments use one instanced mesh, even on a multi-tile hit.
// Heights and delays are relative to each affected tile, never a flat disc.
export function fragments(c,{points=[c.d],shape=slashShape(),colors=c.palette,count=12,
 radius=.58,lift=.46,size=.078,flat=false,lit=false,fall=false}={}){
 const {g,cam,r}=c
 const pieces=points.flatMap((p,i)=>series(count,k=>({
  p,a:k*2.4+i+r()*.36,lag:r()*.16,w:.57+.57*r(),reach:.51+r()*.6
 })))
 const draw=batch(g,shape,pieces,(_,i)=>colors[1+i%3],(o,e,t)=>{
  const u=span(t,e.lag,.82+e.lag)
  const k=size*e.w*pulse(u)**.58
  o.position.copy(e.p).add(arc(radius*e.reach*ease(u),lift*e.w*(fall?pulse(u):u),e.a))
  if(flat){o.quaternion.copy(cam);o.rotateZ(e.a+u*3)}
  else o.rotation.set(e.a+u*5,u*7,e.a-u*4)
  o.scale.set(k,k*(flat?1.34:1),k)
 },lit)
 return t=>draw(t,pulse(t)**.38)
}
