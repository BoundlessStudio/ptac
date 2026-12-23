import * as T from 'three'
import {V,arc,pulse,ease,span,TAU,ribbon,enamel} from './fx-parts.js'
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

// Bind cinches the opponent from both sides. Wrap coils out from the caster.
export function bind({g,d,height,eye,palette}){
 const bands=count(3,i=>({i,draw:ribbon(g,palette[0],palette[2],47)}))
 return (t,x,j)=>{
  const radius=Math.min(.81,.38+height*.22)
  for(const {i,draw} of bands){
   const v=span(t,i*.06,.86+i*.06)
   const angle=u=>TAU*u*ease(v*2.5)*(i%2?1:-1)
   const width=radius*(1.51-.62*ease(x)+.14*pulse(j*3))
   draw(u=>d.clone().add(arc(width,(i-1)*.157+.042*Math.sin(angle(u)*3),angle(u))).addScaledVector(eye,.12),
    .079,V(0,1,0),pulse(v)**.49)
  }
 }
}
export function tailWhip({g,s,d,right,up,eye,palette}){
 const marks=count(3,i=>({i,draw:ribbon(g,palette[0],palette[3],29)}))
 return t=>{
  for(const {i,draw} of marks){
   const v=span(t,i*.047,.82+i*.047)
   const p=s.clone().lerp(d,ease(v*1.48)).addScaledVector(eye,.48)
   draw(u=>{
    const a=(u-.5)*1.37+.62*Math.sin(15*v-2*u)
    return p.clone().addScaledVector(right,.63*Math.sin(a))
     .addScaledVector(up,.72*Math.cos(a)-.63+i*.115)
   },.052,up,pulse(v)**.55)
  }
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
