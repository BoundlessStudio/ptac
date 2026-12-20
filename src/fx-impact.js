import * as T from 'three'
import {V,arc,sat,span,ease,pulse,PI,TAU,ribbon,mesh,rgba,batch,slashShape} from './fx-parts.js'
import {halo,sheet,expose,paint,pigment,brush,plume} from './fx-paint.js'
import {flame,flare,fireSkin} from './fx-fire.js'
import {filament} from './fx-electric.js'

const palettes={
 Fire:flame,Ice:[0x3581ca,0x67c8f6,0x95f9ff,0xf0fffd],
 Electric:[0xe28a0f,0xf7bc14,0xffee57,0xffffd1],
 Steel:[0x416d9f,0x709acb,0xd3e8fa,0xffffff],
 Dark:[0x422169,0x9c51a7,0xed8ada,0xffe3af],
 Bug:[0x17744b,0x67b533,0xd8fa4a,0xfeffba],
 Dragon:[0x582589,0xa246e8,0xe9a3ff,0xf5faff],
 Flying:[0x428bbc,0x84c9e6,0xd5fffb,0xfffbe5],
 Poison:[0x59318f,0xa042cc,0xed8fef,0xfff0c8],
 Normal:[0xb56328,0xf1aa4d,0xffe89d,0xfffbe5],
 Fighting:[0xae4123,0xf97325,0xffca53,0xfffee1]
}

export function dust(c,center,radius=.49,wet=false){
 const {g,r,cam}=c
 const bits=Array.from({length:10},(_,i)=>({
  a:i*2.4,delay:r()*.21,q:r(),w:r()*.75+.52
 }))
 return pigment(g,wet?brush.Splash:brush.Smoke,bits,(_,i)=>wet?0xe9ffff:i%2?0xffe7aa:0xefd3a4,(o,e,t)=>{
  const u=span(t,e.delay,.79+e.delay)
  o.position.copy(center).add(arc(radius*(.44+e.q*.81)*ease(u),.04+e.w*u*.26,e.a))
  o.quaternion.copy(cam);o.rotateZ(e.a+.76*u)
  const q=radius*e.w*(.67+.75*u)*pulse(u)**.47
  o.scale.set(q,q,1)
 },{tiles:2,edge:wet?0x62cfe1:0x966f45,soft:.88,order:8})
}

function glancingBlow(c,colors,bite){
 const {g,r,d,eye,up,right,ahead,cam,height,style,name,ground}=c
 const center=V(),cut=style==='cuts',large=name==='Body Slam'||name==='Seismic Toss'
 const stomp=name==='Stomp'
 const scale=cut?.75:large?1.13:stomp?.83:1
 const star=halo(g,colors[1],10)
 const initial=Array.from({length:14},(_,i)=>({
  a:i*2.4,delay:r()*.061,w:.022+r()*.045,length:.22+r()*.45,end:r()*.25
 }))
 // Tapered facets whizz away from the leading edge, with a warm contact
 // core just in front of the model. No screen flash or camera shake.
 const chips=batch(g,new T.OctahedronGeometry(),initial,(_,i)=>colors[1+i%3],(o,e,t)=>{
  const u=span(t,e.delay,.48+e.end)
  const rad=scale*(.049+e.length*ease(u))
  o.position.copy(center).addScaledVector(up,Math.cos(e.a)*rad).addScaledVector(right,Math.sin(e.a)*rad)
  o.position.addScaledVector(eye,e.end*u)
  o.quaternion.copy(cam);o.rotateZ(-e.a)
  const k=pulse(u)**.53
  o.scale.set(k*e.w,k*(.066+e.w*2)*(1-u*.7),e.w*k)
 })
 const light=pigment(g,brush.Halo,[{}],()=>colors[3],(o,_,t)=>{
  o.position.copy(center)
  o.quaternion.copy(cam);o.rotateZ(.16)
  const q=scale*(.26+.81*ease(t))
  o.scale.set(q,q,1)
 },{edge:colors[1],soft:.53,glow:true,order:13})
 const puff=dust(c,ground,large?.7:.45,c.wet)
 return j=>{
  const pop=pulse(j*2.5)
  center.copy(d).addScaledVector(eye,Math.min(.48,.24+.21*height))
  center.addScaledVector(ahead,bite?0:cut?-.08:-.18)
  if(stomp)center.y=ground.y+.23
  star(center,scale*(.58+.76*pop),pop*.44)
  chips(j)
  light(sat(j*2.67),pop*(large||stomp||name==='Thunder Punch'?.24:.35))
  puff(j,pulse(j)*(cut?.33:bite?.24:.74))
  c.illuminate(center,colors[1],pop*(cut?.68:1.15))
 }
}

function claw(c,colors){
 const {g,eye,d,right,up,height,name}=c
 const cross=name==='X-Scissor',iron=name==='Iron Tail',sweep=iron||name==='Low Kick'||name==='Low Sweep'
 const count=cross?2:sweep||name==='Karate Chop'||name==='False Swipe'?1:3
 const width=count===3?.095:.143
 const paths=Array.from({length:count},(_,i)=>sheet(g,paint(colors,`
  float a=1.-abs(st.y*2.-1.);
  col=paint(.07+.85*a);
  col=mix(col,tip,.6*smoothstep(.53,.88,a));
  alpha*=smoothstep(.0,.15,a);
 `,T.DoubleSide),21,8,12))
 return t=>{
  for(let i=0;i<count;i++){
   const time=span(t,cross?i*.081:i*.019,.71+i*.048)
   const q=pulse(time)**.61,stroke=paths[i]
   if(!expose(stroke.m,t,q))continue
   const a=cross&&i===1?-.84:sweep?.17:.86
   const spanX=right.clone().multiplyScalar(Math.cos(a)).addScaledVector(up,-Math.sin(a))
   const spanY=up.clone().multiplyScalar(Math.cos(a)).addScaledVector(right,Math.sin(a))
   const z=cross?0:(i-(count-1)*.5)*.131
   const start=sat(time*1.84-.84),end=ease(time*1.62)
   const scale=Math.min(1.44,Math.max(.94,height*1.25))
   for(let k=0,l=0;k<=21;k++){
    const u=k/21,v=start+(end-start)*u
    const p=d.clone().addScaledVector(spanX,(v-.5)*scale)
    p.addScaledVector(spanY,z+.164*pulse(v)-.085)
    p.addScaledVector(eye,.19+(.17+.16*height)*pulse(v))
    for(let j=0;j<=8;j++){
     const shift=(j/4-1)*width*pulse(u)**.72*q
     stroke.position.setXYZ(l++,p.x+spanY.x*shift,p.y+spanY.y*shift,p.z+spanY.z*shift)
    }
   }
   stroke.finish()
  }
 }
}

function biteDown(c,colors){
 const {d,g,eye,right,up,cam,height}=c
 const size=Math.min(1.23,Math.max(.81,height*1.14))
 const teeth=batch(g,new T.ConeGeometry(1,1,6),Array.from({length:14},(_,i)=>({
  k:i%7,sign:i<7?1:-1
 })),o=>o.k===0||o.k===6?0xffffec:0xfff1c9,(o,e,t)=>{
  const angle=PI*e.k/6,k=pulse(t)**.45
  const jaw=.071+.102*Math.sin(angle)+.32*(1-ease(t*2.18))+.22*smoothRetreat(t)
  const large=!e.k||e.k===6
  o.position.copy(d).addScaledVector(right,Math.cos(angle)*size*.44)
   .addScaledVector(up,e.sign*size*jaw).addScaledVector(eye,size*(.21+Math.sin(angle)*.29))
  o.quaternion.copy(cam);o.rotateZ((e.sign>0?PI:0)+Math.cos(angle)*.3*e.sign)
  const w=k*size*(large?.086:.056)
  o.scale.set(w,w*(large?3.06:2.11),w)
 },true)
 const outlines=[-1,1].map(sign=>({sign,draw:plume(g,paint(colors,`
  col=paint(.16+face*.56+.16*lit);alpha*=.88;
 `),16,8,9)}))
 function smoothRetreat(t){return span(t,.6,1)**2}
 return t=>{
  const u=span(t,.045,.76),k=pulse(u)**.56
  const jaw=.136+.32*(1-ease(u*2.18))+.22*smoothRetreat(u)
  for(const {sign,draw} of outlines)draw(t,k,v=>{
   const a=v*PI
   return d.clone().addScaledVector(right,Math.cos(a)*.46*size).addScaledVector(up,(jaw+.108*Math.sin(a))*sign*size)
    .addScaledVector(eye,size*(.21+Math.sin(a)*.29))
  },v=>size*.047*pulse(v)**.4)
  teeth(u)
 }
}

// Short physical accents stay close to the two combatants. A heavy hit
// sheds material from the floor, a thrust points down its push direction,
// and Thunder Punch conducts along the arm before fanning out.
function physicalDetail(c,colors){
 const {g,name,ground,d,s,ahead,eye,up,right,actor,wet}=c
 if(name==='Thunder Punch'){
  const arcs=Array.from({length:5},(_,i)=>({a:i*TAU/5,bolt:filament(c,6,.104)}))
  const fists=['left_hand','right_hand','left_wrist','right_wrist'].map(n=>actor?.body.getObjectByName(n)).filter(Boolean)
  const glow=halo(g,0xffc348),p=V()
  return (t,x,j)=>{
   p.copy(s).addScaledVector(ahead,.23)
   if(fists.length){
    const hands=fists.map(joint=>joint.getWorldPosition(V()))
    p.copy(hands.sort((a,b)=>a.distanceToSquared(d)-b.distanceToSquared(d))[0])
   }
   p.lerp(d,ease(x*x)).addScaledVector(eye,.29)
   glow(p,.84,.61*pulse(t*1.48))
   for(const {a,bolt} of arcs){
    const dir=right.clone().multiplyScalar(Math.cos(a+t)).addScaledVector(up,Math.sin(a+t))
    const tip=p.clone().addScaledVector(dir,.18+.43*ease(j*2.6))
    bolt.draw(p,tip,t,1,pulse(t*1.18)**.68,.103)
   }
  }
 }
 if(name==='Stomp'||name==='Seismic Toss'||name==='Body Slam'){
  const stomp=name==='Stomp'
  const stamp=stomp?pigment(g,brush.Shock_wave001,[{}],()=>wet?0xd8ffff:0xffeda3,(o,_,j)=>{
   o.position.copy(ground);o.position.y+=.067
   o.rotation.set(-PI/2,0,.34)
   o.scale.setScalar(.51+.82*ease(j*1.74))
  },{edge:wet?0x55bdeb:0xab6c38,soft:.74,order:9}):null
  const waves=stomp?[]:[0,1].map(()=>ribbon(g,wet?0x46acd3:0xbc8049,wet?0xeaffff:0xffdda1,33))
  const chips=batch(g,new T.DodecahedronGeometry(1),Array.from({length:11},(_,i)=>i),
   (_,i)=>wet?0xc7ffff:i%2?0xd2a772:0x947563,(o,i,j)=>{
    const u=span(j,.027*(i%4),.87+.011*i)
    o.position.copy(ground).add(arc(.19+.53*ease(u),.046+(.19+.049*(i%4))*pulse(u),i*2.4))
    o.rotation.set(i+u*2,4*u,i-u)
    o.scale.setScalar((stomp?.053:.073)*pulse(u)**.55)
   },!wet)
  return (t,x,j)=>{
   for(const [i,draw] of waves.entries()){
    const u=span(j,i*.21,.79+i*.21)
    draw(k=>ground.clone().add(arc(.26+.62*ease(u),.051,TAU*k)),.065,k=>arc(1,0,TAU*k),.84*pulse(u))
   }
   stamp?.(j,.72*pulse(j*1.27));chips(j)
  }
 }
 if(name==='Horn Attack'||name==='Peck'){
  const horn=name==='Horn Attack'
  const tip=plume(g,paint(colors,`
   col=paint(.39+.28*face+.19*lit+.26*st.x);
  `),13,7,11)
  return (t,x,j)=>{
   const q=ease(x*x)*(1-span(j,.074,.62))
   const p=d.clone().addScaledVector(ahead,(x*x-1)*.52).addScaledVector(eye,.23)
   tip(t,q,u=>{
    const point=p.clone().addScaledVector(ahead,(u-.68)*(horn?.76:.55))
    point.y+=horn?.24*u*u-.11:.15-.21*u
    return point
   },u=>(horn?.117:.088)*q*pulse(u)**.43*(1-u)**.74)
  }
 }
}

export function strike(c){
 const {g,s,d,side,style,el,name,up,r}=c
 const colors=palettes[el]||palettes.Normal,bite=style==='jaw',dash=style==='dash'
 const contact=glancingBlow(c,colors,bite)
 const detail=physicalDetail(c,colors)
 const cuts=style==='cuts'?claw(c,colors):null
 const jaw=bite?biteDown(c,colors):null
 const fire=el==='Fire'?flare(c,colors,.63):null
 const momentum=dash?dashTrail(c,colors):null
 const leading=!dash&&!bite&&s.distanceTo(d)>1.51
 const strokes=leading?Array.from({length:6},(_,i)=>({
  offset:i/5-.5,delay:r()*.087,curve:r()-.5,
  draw:ribbon(g,colors[1],colors[3],16)
 })):[]
 const charge=leading?halo(g,colors[2]):null
 const speed=leading?pigment(g,brush.Burst_1,[{}],()=>colors[3],(o,_,t)=>{
  const q=sat(t*1.28)
  o.position.lerpVectors(s,d,q)
  o.quaternion.copy(c.cam)
  o.rotateZ(-Math.atan2(c.ahead.dot(c.right),c.ahead.dot(c.up))+PI)
  o.scale.set(.41,.76,1)
 },{edge:colors[1],soft:.7}):null
 return (t,x,j)=>{
  if(leading){
   const strength=ease(5*x)*(1-span(j,0,.23))
   for(const e of strokes){
    const a=span(t,e.delay,c.impact+e.delay)
    e.draw(v=>{
     const k=a*(.22+.78*v)
     const p=s.clone().lerp(d,k)
     p.addScaledVector(side,e.offset*.67*pulse(k))
     p.y+=(e.curve*.46+(name==='Fly'?.63:.09))*pulse(k)
     return p
    },.042,up,.78*strength)
   }
   charge(s.clone().lerp(d,x),.84,.47*strength)
   speed(x,strength*.75)
  }
  momentum?.(t,x,j);cuts?.(t);jaw?.(t);contact(j);fire?.(j);detail?.(t,x,j)
 }
}


// Signature trails travel along the approach. Movement and its landing
// animation still belong to the board's normal walk event.
function dashTrail(c,colors){
 const {el,name,s,d,g,up,r,side,ahead,actor,cam}=c
 const high=name==='Fly'||name==='Jump Kick'||name==='Dragon Rush'
 const fast=name==='Quick Attack'||name==='U-turn'
 const fire=el==='Fire',sand=el==='Ground',ambush=el==='Dark',drill=name==='Drill Peck'
 const start=(actor?.root.position||s).clone().setY(c.surface+.02)
 const path=u=>{
  const p=s.clone().lerp(d,u)
  p.y+=pulse(u)*(high?.76:fire?.13:.065)
  return p
 }
 const speed=Array.from({length:fast?7:4},(_,i)=>({
  lag:r()*.057,a:i*2.4,k:.55+r()*.53,
  draw:ribbon(g,fast?0x80cae7:colors[1],colors[3],16)
 }))
 const rolling=fire?[0,1,2].map(()=>plume(g,fireSkin(flame),14,9)):null
 const wheel=drill||fast||el==='Dragon'?ribbon(g,fast?0x94def4:colors[1],colors[3],32):null
 const star=name==='Giga Impact'?mesh(g,slashShape(5,.52),rgba(0xffec77)):null
 const smears=sand||ambush||high
 const puffs=smears?pigment(g,high?brush.Feather:brush.Smoke,Array.from({length:high?9:17},(_,i)=>({
  k:i/(high?9:17),w:.66+.49*r(),rot:r()*TAU
 })),(_,i)=>high?0xfff9df:ambush?0x794698:i%2?0xe2b576:0xfad38c,(o,e,t)=>{
  const v=span(t,.28*e.k,.51+.25*e.k)
  o.position.copy(path(e.k)).addScaledVector(side,Math.sin(e.rot)*.37*v)
  o.position.y+=high?-.37*v:sand?-.29+.29*v:.23*v
  o.quaternion.copy(cam);o.rotateZ(e.rot+v*2)
  o.scale.setScalar((high?.32:.61)*pulse(v)**.61*e.w)
 },{tiles:high?4:2,edge:high?0x94deee:ambush?0x3b1364:0xbb8658,soft:high?.39:.75}):null
 const glow=halo(g,fast?0xb9edff:colors[2])
 const takeoff=dust(c,start,.34,c.wetAt(start))
 return (t,x,j)=>{
  const strength=ease(x*5)*(1-span(j,.02,.28))
  for(const e of speed){
   const a=span(t,e.lag,c.impact+e.lag)
   e.draw(v=>{
    const u=a*(.24+.76*v)
    const p=path(u),w=.27*e.k*pulse(u)**.63
    p.addScaledVector(side,w*Math.cos(e.a))
    p.y+=w*Math.sin(e.a)
    return p
   },v=>.031*pulse(v)**.61,up,strength*(sand?.4:.84))
  }
  const ball=path(x)
  rolling?.forEach((draw,i)=>draw(t,strength,k=>{
   const a=TAU*(.33*i+k*.44)-t*19
   const p=ball.clone().addScaledVector(ahead,.244*Math.cos(a))
   p.y+=.26*Math.sin(a)
   return p.addScaledVector(side,i*.053-.06)
  },u=>.118*strength*pulse(u)**.73))
  if(wheel){
   const radial=u=>side.clone().multiplyScalar(Math.cos(TAU*u*1.6)).add(V(0,Math.sin(TAU*u*1.6),0))
   wheel(u=>path(sat(x-u*(drill?.42:.13))).addScaledVector(radial(u),(.064+.32*u)*strength),
    .036,radial,.91*strength)
  }
  if(star){
   star.position.copy(ball);star.quaternion.copy(cam);star.rotateZ(t*15)
   star.scale.setScalar(.21*strength)
  }
  glow(ball,.92,.39*strength)
  takeoff(t,pulse(sat(t*1.69))*.64)
  puffs?.(t,.8*strength+.24*pulse(j))
 }
}


