import * as T from 'three'
import {arc,PI,TAU,pulse,ease,span,batch,dropShape,leafShape,slashShape,ribbon,enamel} from './fx-parts.js'
import {halo,plume,paint,pigment,brush} from './fx-paint.js'
import {series,hoop,fragments} from './fx-trails.js'
import {leaves} from './fx-garden.js'

// A pressurised fan for Acid Spray, a low, broken volley for Mud Shot.
// The viscous edges separate into droplets before the leading edge lands.
export function spray(c){
 const {g,s,d,ground,cam,side,eye,r,illuminate,palette,name}=c
 const mud=name==='Mud Shot'
 const streams=series(mud?0:5,i=>({
  a:i*2.4,lag:i*.016,jet:plume(g,paint(palette,`
   float beads=noise2(vec2(26.*st.x-31.*phase,n.y*2.));
   col=paint(.14+.26*face+.22*lit+.22*beads);
   col=mix(col,tip,.79*smoothstep(.77,.97,lit+.12*beads));
  `),19,8)
 }))
 const path=(u,a,w)=>{
  const p=s.clone().lerp(d,u).addScaledVector(eye,.17*u)
  const spread=w*(mud?.23*pulse(u):u*(.42-.18*u))
  p.y+=(mud?.32:.14)*pulse(u)+Math.cos(a)*spread
  return p.addScaledVector(side,Math.sin(a)*spread*1.32)
 }
 const droplets=batch(g,mud?new T.DodecahedronGeometry():new T.SphereGeometry(1,9,6),
  series(mud?12:47,i=>({a:2.4*i,size:r()*.61+.56,lag:i?(mud?.18:.26)*r():0})),
  (_,i)=>palette[mud?i%3:i%5===0?3:1+i%2],(o,e,t,i)=>{
   const u=span(t,e.lag,c.impact+e.lag)
   const k=(mud?i?.095:.184:.048)*pulse(u)**.44*e.size
   o.position.copy(path(u,e.a,e.size*1.58))
   o.rotation.set(e.a,4*u,5*u)
   o.scale.set(k,k*(mud?1:1.26),k)
  },mud)
 const splash=fragments(c,{points:[ground],colors:palette,shape:mud?new T.DodecahedronGeometry():dropShape(),
  fall:true,count:mud?16:26,radius:.64,lift:mud?.36:.69,size:mud?.103:.067})
 const foam=batch(g,new T.SphereGeometry(1,10,6),series(13,i=>i),i=>palette[i%3],(o,i,j)=>{
  const v=span(j,i*.016,.78+i*.016),w=(i?.116:.36)*pulse(v)**.57
  o.position.copy(ground).add(arc(i?.19+.31*ease(v):0,.048+(mud?0:v*.5),i*2.4))
  o.scale.set(w,w*(mud||!i?.2:.86),w)
 })
 const fumes=mud?null:pigment(g,brush.Smoke,series(7,i=>i),()=>palette[2],(o,i,j)=>{
  o.position.copy(d).add(arc(.34,.53*j,i*2.4))
  o.quaternion.copy(cam);o.rotateZ(i+j)
  o.scale.setScalar(.55*pulse(j))
 },{tiles:2,edge:palette[0],soft:.72})
 return (t,x,j)=>{
  for(const {a,lag,jet} of streams){
   const head=span(t,lag,c.impact+lag),tail=span(j,.035,.53)
   const strength=ease(head*4)*(1-tail)
   jet(t,strength,k=>path(tail+(head-tail)*k,a+.27*Math.sin(8*k-t*19),a?1.17:0),
    k=>(a?.047:.084)*strength*pulse(k)**.46*(1+.27*Math.sin(21*k-34*t+a)))
  }
  droplets(t);splash(j);foam(j);fumes?.(j,.52*pulse(j))
  illuminate(path(x,0,0),palette[1],(mud?.31:.88)*pulse(t))
 }
}

export function seeds(c){
 const {g,s,d,side,cam,ground,pts,eye,name}=c
 const bomb=name==='Seed Bomb'
 const pod=enamel(g,new T.SphereGeometry(1,16,10),0x452718,0xcf8a37,0xffdf8a)
 const husk=leaves(g,[0,1,2,3],(o,i,x)=>{
  const a=TAU*i/4+5*x
  o.position.copy(pod.position).add(arc(pod.scale.x*.79,pod.scale.y*.45,a))
  o.quaternion.copy(cam);o.rotateZ(a+.48)
  o.scale.setScalar(pod.scale.x*.88)
 })
 const bits=bomb?fragments(c,{points:pts,shape:new T.DodecahedronGeometry(),colors:[0x522911,0x814725,0xd99b47,0xffdf85],
  count:6,size:.079,lift:.69,radius:.41,fall:true}):null
 const shoot=leaves(g,series(bomb?18:4,i=>i),(o,i,j)=>{
  const u=span(j,i%4*.063,.8+i%4*.063)
  o.position.copy(ground).add(arc((bomb?.24+ease(u)*.79:.16)*pulse(u)**.28,
   bomb?.63*pulse(u):.12+.6*ease(u*1.6),i*2.4+u))
  o.quaternion.copy(cam);o.rotateZ(bomb?i+4*u:i%2?.6:PI-.6)
  o.scale.setScalar((bomb?.15:.235)*pulse(u)**.52)
 })
 const roots=bomb?[]:series(3,i=>({a:i*2.1,draw:ribbon(g,0x136835,0xb9ed37,36)}))
 return (t,x,j)=>{
  const k=ease(x*4)*(1-span(j,0,.21)),w=(bomb?.225:.175)*k
  pod.position.copy(s).lerp(d,x).addScaledVector(side,.14*pulse(x))
  pod.position.y+=(bomb?.97:.54)*pulse(x)
  pod.position.addScaledVector(eye,.24*x)
  pod.scale.set(w,w*1.28,w);pod.quaternion.copy(cam);pod.rotateZ(-7*x)
  husk(x,k);bits?.(j);shoot(j)
  for(const {a,draw} of roots){
   const point=u=>ground.clone().add(arc(.43*u,.76*u,a+TAU*u))
   draw(u=>point(u*ease(j*1.4)),.066,eye.clone().lerp(c.up,.69),pulse(j)**.49)
  }
 }
}

// Energy Ball accumulates orbiting leaves. Aura Sphere holds a tight blue
// core between two counter-rotating bands until release.
export function sphere(c){
 const {g,s,d,eye,cam,up,right,side,name,illuminate}=c
 const grass=name==='Energy Ball'
 const colors=grass?c.palette:[0x1632a6,0x197be7,0x49eaff,0xebfeff]
 const orb=enamel(g,new T.SphereGeometry(1,24,16),colors[0],colors[1],colors[2])
 const glow=halo(g,colors[2])
 const rings=series(grass?3:2,i=>({i,draw:ribbon(g,colors[1],colors[3],36)}))
 const bits=series(grass?11:18,i=>i)
 const pose=(o,i,t)=>{
  const a=i*2.4+t*(grass?9:15)
  const w=orb.scale.x
  o.position.copy(orb.position).add(arc(w*(1.37+.35*Math.sin(i)),.84*w*Math.sin(2*a+i),a))
  o.quaternion.copy(cam);o.rotateZ(a+.5)
  o.scale.setScalar(w*(grass?.31:.16))
 }
 const particles=grass?leaves(g,bits,pose):batch(g,slashShape(4,.21),bits,i=>colors[2+i%2],pose)
 const burst=fragments(c,{shape:grass?leafShape():slashShape(5,.24),colors,count:19,size:.099,flat:true})
 const shock=grass?null:hoop(c,colors)
 return (t,x,j)=>{
  const k=ease(x*3.86)*(1-span(j,.035,.36)),v=grass?x**1.31:x*x
  const w=(grass?.261:.29)*k*(1+.44*pulse(j*3.3))
  orb.scale.setScalar(w)
  orb.position.copy(s).lerp(d,v).addScaledVector(eye,.16)
  orb.position.y+=pulse(v)*(grass?.29:.073)
  particles(t,k)
  for(const {draw,i} of rings){
   const a=u=>(i%2?-1:1)*t*8+TAU*u+i*2
   const n=u=>right.clone().multiplyScalar(Math.cos(a(u))).addScaledVector(up,Math.sin(a(u))*(i?-.76:.55))
    .addScaledVector(side,.41*Math.sin(a(u)+i)).addScaledVector(eye,.58*Math.sin(a(u)+i))
   draw(u=>orb.position.clone().addScaledVector(n(u),w*1.21),.047,n,k)
  }
  glow(orb.position,1.71,.53*k)
  burst(j);shock?.(d,.23+.65*ease(j),pulse(j),.084)
  illuminate(orb.position,colors[1],k*1.13)
 }
}

export function powerGem(c){
 const {g,s,d,cam,eye,up,side}=c
 const gem=enamel(g,new T.OctahedronGeometry(),0x6c1433,0xf63567,0xffd4a3)
 const gleam=halo(g,0xff6a8e)
 const rays=series(5,i=>({i,beam:ribbon(g,0xc7195c,0xfff5cd,14)}))
 const chips=fragments(c,{shape:new T.OctahedronGeometry(),colors:[0x79284b,0xd82854,0xff9a66,0xffedaf],count:14})
 return (t,x,j)=>{
  const k=ease(x*4)*(1-span(j,.12,.5))
  gem.position.copy(s).addScaledVector(eye,.27).addScaledVector(c.ahead,.22)
  gem.scale.set(.21*k,.32*k,.21*k);gem.quaternion.copy(cam);gem.rotateY(t*9)
  gleam(gem.position,1.31,.52*k)
  for(const {i,beam} of rays){
   const h=span(x,.31,1)
   beam(u=>{
    const v=h*(u+(1-u)*ease(j*2.3))
    const p=gem.position.clone().lerp(d,v)
    return p.addScaledVector(side,Math.sin(i*2.4)*.22*pulse(v)).addScaledVector(up,Math.cos(i*2.4)*.28*pulse(v))
   },.066,up,k*h)
  }
  chips(j)
 }
}

export function pulses(c){
 const {s,d,ground,palette,name}=c
 const dark=name==='Dark Pulse'
 const waves=series(dark?5:3,i=>({i,draw:hoop(c,palette,60)}))
 const splash=fragments(c,{points:[dark?d:ground],shape:dark?slashShape(6,.41):dropShape(),
  flat:dark,size:.091,fall:!dark,lift:dark?.51:.75})
 return (t,x,j)=>{
  for(const {i,draw} of waves){
   const lag=i*(dark?.048:.085),q=span(t,lag,c.impact+lag)
   const center=s.clone().lerp(d,q)
   center.y+=pulse(q)*(dark?.07:.31)
   const u=span(t,c.impact+lag,.79+lag)
   draw(center,.11+.28*ease(q)+.34*u,ease(q*4)*(1-u),dark?.084:.071,dark?.19:.045,t*14+i)
  }
  splash(j)
 }
}

export function mist(c){
 const {g,s,d,pts,cam,name,r,palette}=c
 const haze=name==='Haze'
 const fog=pigment(g,brush.Fog001,pts.flatMap(p=>series(haze?8:22,i=>({
  p,a:i*2.4,lag:r()*.19,h:r()*.73
 }))),(_,i)=>palette[1+i%3],(o,e,t)=>{
  const u=span(t,e.lag,.81+e.lag)
  const v=haze?1:ease(u*1.52)
  o.position.lerpVectors(s,e.p,v).add(arc((haze?.42:.24)*v,.12+e.h*u,e.a+u))
  o.quaternion.copy(cam);o.rotateZ(e.a+t)
  o.scale.setScalar((haze?1.24:.87)*pulse(u)**.53)
 },{edge:palette[0],order:9,soft:.73})
 const clean=fragments(c,{points:haze?pts:[d],count:haze?5:11,colors:[0,0xcaf6ff,0xfefeff,0xe4cbff],flat:true,lift:.93})
 return (t,x,j)=>{fog(t,.74*pulse(t)**.58);clean(j)}
}

export function tears(c){
 const {g,s,cam,eye,right,up}=c
 const drops=batch(g,dropShape(),series(10,i=>i),i=>i%2?0x7ee9ff:0x9e89ed,(o,i,t)=>{
  const u=span(t,(i>>1)*.105,.56+(i>>1)*.105),sign=i%2?1:-1
  o.position.copy(s).addScaledVector(eye,.41).addScaledVector(right,sign*(.17+u*.84))
   .addScaledVector(up,.12+.26*pulse(u)-.82*u*u)
  o.quaternion.copy(cam);o.rotateZ(sign*.45)
  o.scale.setScalar(.12*pulse(u)**.6)
 },true)
 const shade=fragments(c,{shape:dropShape(),count:7,lift:.22,size:.09,fall:true})
 return (t,x,j)=>{drops(t);shade(j)}
}
