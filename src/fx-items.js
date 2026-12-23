import * as T from 'three'
import {V,TAU,PI,pulse,span,arc,batch,dropShape,slashShape,mesh,rgba,heartShape,noteShape} from './fx-parts.js'
import {itemMotions} from './item-motion.js'
import {capsule} from './capsule.js'

const row=n=>Array.from({length:n},(_,i)=>i/n)
const ring=(g,color)=>mesh(g,new T.RingGeometry(.89,1,40),rgba(color))

// One identifiable prop or gesture at field scale. The normal cast clock,
// occlusion, camera, lighting and disposal own the entire sequence.
export function supply(c){
 const {name,g,cam,s,d,ground,pts,side,height}=c
 const {kind,tint,vitamin}=itemMotions[name]
 if(c.ball){
  // The reserve has no field body. Show its own ball by the acting
  // partner and keep the field occupant clear of recovery effects.
  const {orb,gem}=capsule(c.ball),glow=ring(g,tint)
  g.add(orb)
  gem.material.emissive.setHex(tint)
  return t=>{
   const k=pulse(t),flash=pulse(span(t,.21,.8))
   d.copy(s).addScaledVector(c.right,.42).addScaledVector(c.up,.17+.19*k).addScaledVector(c.eye,.47)
   orb.position.copy(d);orb.quaternion.copy(cam);orb.rotateZ(.21*Math.sin(TAU*t))
   orb.scale.setScalar(.79*k**.36)
   gem.material.emissiveIntensity=flash*2
   glow.position.copy(d);glow.quaternion.copy(cam)
   glow.scale.setScalar(.18+.14*flash);glow.material.opacity=.9*flash
  }
 }
 if(kind==='smoke'){
  const puffs=pts.flatMap(point=>row(8).map(a=>({point,a})))
  const cloud=batch(g,new T.IcosahedronGeometry(1,1),puffs,(_,i)=>[0x594e74,0xaca0cf,0x7b7495][i%3],
   (o,{point,a},t)=>{
    o.position.copy(point).add(arc(.13+.24*t,.065+.24*t+.05*Math.cos(a*TAU*3),TAU*a+t*.8))
    o.scale.set(.19,.13,.17).multiplyScalar(pulse(t)**.5*(1+.24*Math.sin(a*17)))
   })
  return t=>cloud(t,.73*pulse(t))
 }
 if(kind==='song'){
  const waves=row(3).map(()=>ring(g,tint))
  const notes=batch(g,noteShape(),row(7),(_,i)=>i%2?tint:0xfff8d0,(o,a,t)=>{
   o.position.copy(d).add(arc(.26+.51*t,.14+.47*t+.14*Math.sin(2*TAU*a),TAU*(a+t*.35)))
   o.quaternion.copy(cam);o.rotateZ(.29*Math.sin(a*TAU+t*4));o.scale.setScalar(.104*pulse(t)**.6)
  })
  return t=>{
   notes(t)
   waves.forEach((r,i)=>{
    const k=span(t,i*.12,.74+i*.12)
    r.position.copy(s);r.quaternion.copy(cam)
    r.scale.setScalar(.06+k*.87);r.material.opacity=.8*pulse(k)
   })
  }
 }
 if(kind==='lure'){
  const tail=batch(g,new T.SphereGeometry(1,10,8),row(9),(_,i)=>i>5?0xfff2cf:0xe78a49,(o,a,t)=>{
   o.position.copy(d).addScaledVector(side,.46*Math.sin(t*TAU*1.55-a*2))
   o.position.y+=.12+.36*a+.18*pulse(t)
   o.scale.setScalar((.05+.073*pulse(a))*pulse(t)**.4)
  })
  return t=>tail(t)
 }
 if(kind==='eject'||kind==='boots'){
  const jump=kind==='eject',pad=ring(g,tint)
  const streaks=batch(g,new T.OctahedronGeometry(1),row(10),(_,i)=>i%2?tint:0xfffcda,(o,a,t)=>{
   const k=span(t,a*.17,.8+a*.18)
   o.position.copy(jump?s:ground).add(arc(.31+.16*k,(jump?-.28:.06)+k*.58,a*TAU))
   o.scale.set(.029,.16,.029).multiplyScalar(pulse(k));o.rotation.z=jump?0:.34
  })
  return t=>{
   pad.position.copy(ground);pad.rotation.x=-PI/2
   pad.material.opacity=pulse(t);pad.scale.setScalar(.52-.25*t)
   streaks(t)
  }
 }
 if(vitamin){
  const pill=new T.Group()
  g.add(pill)
  for(const sign of [-1,1]){
   const half=mesh(pill,new T.CapsuleGeometry(.064,.052,4,12),rgba(sign>0?tint:0xfff9e8))
   half.position.y=.056*sign
  }
  const boost=batch(g,kind==='brace'||kind==='veil'?new T.CylinderGeometry(.068,.055,.029,6):slashShape(4,.32),
   row(10),(_,i)=>i%2?tint:0xfff9c4,(o,a,t)=>{
    const k=span(t,.38,1),r=kind==='focus'?.45*(1-k):.36+.12*pulse(k)
    o.position.copy(ground).add(arc(r,.1+k*(height*.85+.25),a*TAU+k*2.5))
    o.quaternion.copy(cam);o.rotateX(kind==='brace'||kind==='veil'?PI/2:0)
    const size=pulse(k)
    if(kind==='brace'||kind==='veil')o.scale.setScalar(size)
    else o.scale.set(.068,kind==='speed'?.25:.112,.07).multiplyScalar(size)
   })
  return t=>{
   const k=span(t,0,.49)
   pill.position.lerpVectors(s,d,k).addScaledVector(side,.21*pulse(k))
   pill.position.y+=.43*pulse(k)
   pill.quaternion.copy(cam);pill.rotateZ(-.7+k*PI)
   pill.scale.setScalar(pulse(k)**.44)
   boost(t)
  }
 }
 const spray=kind==='spray'||kind==='restore'
 const revive=kind==='revive',ether=kind==='energy'
 const center=d.clone()
 center.y=ground.y+Math.max(.29,height*.54)
 const jet=spray&&batch(g,dropShape(),row(17),(_,i)=>i%3?tint:0xf0ffff,(o,a,t)=>{
  const k=span(t,a*.25,.43+a*.25)
  o.position.copy(center).addScaledVector(side,(-.52+.66*k)+.22*k*Math.sin(a*17))
  o.position.y+=.39*(1-k)+.28*k*Math.cos(a*17)
  o.quaternion.copy(cam);o.rotateZ(.96);o.scale.set(.033,.065,.033).multiplyScalar(pulse(k))
 })
 const band=ring(g,tint)
 const guard=kind==='cleanse'&&mesh(g,new T.RingGeometry(.81,1,6),rgba(0xf3fff5))
 const shimmer=kind==='restore'&&batch(g,slashShape(4,.2),row(11),()=>0xfffbe0,(o,a,t)=>{
  const k=span(t,.32+a*.21,.85+a*.15)
  o.position.copy(ground).add(arc(.38,.14+height*k,TAU*a))
  o.quaternion.copy(cam);o.scale.setScalar(.115*pulse(k))
 })
 const bits=batch(g,spray?heartShape():slashShape(4,ether?.26:.41),row(revive?14:9),
  (_,i)=>i%3?tint:0xfffceb,(o,a,t)=>{
   const k=span(t,.2+a*.22,.78+a*.22)
   const r=ether?.59*(1-k):revive?.4-.3*k:.23+.17*k
   o.position.copy(ground).add(arc(r,.08+(.38+height*.77)*(ether?1-k*.5:k),a*TAU+2*k))
   o.quaternion.copy(cam)
   o.scale.set(.073,revive?.17:.083,.073).multiplyScalar(pulse(k))
  })
 return t=>{
  if(jet)jet(t)
  if(shimmer)shimmer(t)
  if(guard){
   const k=span(t,.43,1)
   guard.position.copy(center).addScaledVector(c.eye,.45)
   guard.quaternion.copy(cam);guard.scale.setScalar(.14+.14*k)
   guard.material.opacity=pulse(k)
  }
  band.position.copy(ground);band.position.y+=.03+(revive?t:ether?1-t:pulse(t))*.52*height
  band.rotation.x=-PI/2;band.material.opacity=.77*pulse(t);band.scale.setScalar(ether?.56-.39*t:.16+.3*t)
  bits(t)
 }
}
