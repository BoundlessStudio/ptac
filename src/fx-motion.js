import * as T from 'three'
import {V,pulse,ease,span,TAU,ribbon,enamel,batch} from './fx-parts.js'
import {halo,plume} from './fx-paint.js'
import {flame,fireSkin} from './fx-fire.js'

const count=(n,fn)=>Array.from({length:n},(_,i)=>fn(i))
// Dodrio has a separate jaw for each stream. Other users fan out from a
// shared origin. The three arrival times follow the initiative forecast.
export function triplet(c){
 const {g,s,d,pts,side,up,name,actor}=c
 const tri=name==='Tri Attack'
 const channels=count(3,i=>{
  const edge=(tri?[0xdf391a,0xf5ab18,0x2476e8]:[0x5141d7,0xb538fb,0x228cec])[i]
  const core=(tri?[0xffad4e,0xfff787,0x76faff]:[0x68faff,0xff8be2,0xbdfbff])[i]
  const orb=enamel(g,i===2?new T.OctahedronGeometry(1,1):new T.SphereGeometry(1,15,11),edge,core)
  const end=i&&pts[i]?pts[i].clone().add(V(0,.34,0)):d
  const jaw=actor?.body.getObjectByName('upper_jaw_'+['a','b','c'][i])
  const fire=tri&&!i?plume(g,fireSkin(flame),16,8):null
  return {jaw,fire,end,orb,glow:halo(g,core),draw:ribbon(g,edge,core,16)}
 })
 return p=>channels.forEach(({jaw,fire,orb,end,draw,glow},i)=>{
  const f=span(p,i*.031,.41+i*.083)
  const origin=jaw?jaw.getWorldPosition(V()):s
  const point=t=>{
   const spread=pulse(t)**.89
   const v=origin.clone().lerp(d,t)
   v.addScaledVector(side,[0,-.46,.46][i]*spread)
   v.y+=spread*[.49,.15,.06][i]
   return v.lerp(end,ease(Math.max(0,(t-.63)/.37)))
  }
  const q=Math.min(1,f*8)*Math.min(1,(1-f)*8)
  orb.position.copy(point(f))
  orb.scale.setScalar(q*(i===1?.087:.117));orb.rotation.y=p*9
  glow(orb.position,.84,.47*q)
  if(fire)fire(p,q,u=>point(Math.max(0,f-.26*u)),u=>.089*q*(1-u)**.7)
  draw(u=>{
   const v=point(Math.max(0,f-.29*u))
   if(tri&&i===1)v.y+=.063*pulse(u)*Math.sin(u*26+p*29)
   return v
  },u=>.051*q*(1-u)**.82,up,.94*q)
 })
}

// Links extend from the user and draw back in the direction of the pull.
export function anchor({g,s,d,ahead,side}){
 const n=Math.max(5,Math.ceil(d.distanceTo(s)*6))
 const path=(t,w)=>{
  const point=s.clone().lerp(d,t)
  point.y+=pulse(t)*(.34*w-.17)
  return point
 }
 const links=batch(g,new T.TorusGeometry(.067,.022,6,12),count(n,i=>({f:(i+1)/n,i})),
  (_,i)=>i%4?0xb3dffa:0xffdd62,(o,e,t)=>{
   const extent=t<.41?ease(t/.41):1-ease((t-.41)/.59)
   const u=extent*e.f
   o.position.copy(path(u,extent))
   o.quaternion.setFromUnitVectors(V(1,0,0),ahead)
   o.rotateX(e.i%2?1.16:.09)
   o.scale.set(1.68*extent,.92*extent,extent)
  },true)
 const hook=enamel(g,new T.OctahedronGeometry(),0x314575,0xa8daff)
 const flukes=[0,1].map(()=>ribbon(g,0x486693,0xe2f6ff,18))
 return (p,x,j)=>{
  const extent=p<.41?ease(x):1-ease(j),q=path(extent,extent)
  links(p)
  hook.position.copy(q)
  hook.quaternion.setFromUnitVectors(V(0,0,1),ahead);hook.scale.set(.11*extent,.113*extent,.22*extent)
  flukes.forEach((draw,i)=>draw(t=>q.clone().addScaledVector(side,(i?1:-1)*.24*ease(t)).addScaledVector(ahead,-.27*t*t),
   t=>.062*(.57+pulse(t))*extent,V(0,1,0),extent))
 }
}
export function thunderWave({g,s,d,up,right,side}){
 const across=V()
 const arcs=count(3,i=>ribbon(g,i%2?0xff9d13:0xffd52b,0xffffd7,64))
 const corona=halo(g,0xffce20)
 return p=>{
  across.copy(right)
  if(across.dot(side)<0)across.negate()
  across.lerp(side,.36).normalize()
  const q=span(p,.19,.89)
  corona(d,1.8,.42*pulse(q))
  arcs.forEach((draw,i)=>{
   const t=span(p,i*.077,.61+i*.118)
   const center=s.clone().lerp(d,ease(t*1.26))
   const w=pulse(t)**.5
   draw(k=>{
    const a=k*TAU+i*1.76+t*4.6
    const r=(.41+.13*t+.074*Math.sin(14*a+i+26*t))*w
    const v=center.clone().addScaledVector(across,Math.cos(a)*r)
    v.addScaledVector(up,Math.sin(a)*r)
    return v
   },.037, k=>up.clone().multiplyScalar(Math.sin(k*TAU+i*1.76+t*4.6)).addScaledVector(across,Math.cos(k*TAU+i*1.76+t*4.6)),w*.98)
  })
 }
}

