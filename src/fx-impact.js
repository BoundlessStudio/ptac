import * as T from 'three'
import {V,arc,sat,span,ease,pulse,PI,TAU,ribbon,mesh,rgba,batch,slashShape,dropShape,heartShape,leafShape} from './fx-parts.js'
import {halo,sheet,expose,paint,pigment,brush,plume} from './fx-paint.js'
import {flame,flare,fireSkin} from './fx-fire.js'
import {filament} from './fx-electric.js'

import {series,fragments,hoop} from './fx-trails.js'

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
 const initial=Array.from({length:cut?5:bite?7:9},(_,i)=>({
  a:i*2.4,delay:r()*.061,w:.016+r()*.032,length:.24+r()*.42,end:r()*.25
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
  star(center,scale*(.58+.76*pop),pop*.23)
  chips(j)
  light(sat(j*2.67),pop*(large||stomp?.15:.09))
  puff(j,pulse(j)*(cut?.33:bite?.24:.74))
  c.illuminate(center,colors[1],pop*(cut?.28:.49))
 }
}

// Direction and sweep are measured in the camera plane. The contact point
// stays on the target, with low strikes confined to its lower half.
// count, angle, reach, bow, width, stagger, vertical offset
const strokes={
 Scratch:       [3, 1.17,.77,.07,.061,.018,0],
 Slash:         [1, .72,1.53,.23,.157,0,0],
 'False Swipe': [1,-.36,1.10,.12,.061,0,.07],
 Feint:         [2, .31,.92,.13,.071,.19,0],
 'Night Slash': [1,-.69,1.51,.45,.188,0,0],
 'Metal Claw':  [3,-.93,1.16,.09,.083,.031,0],
 'Dragon Claw': [3, .83,1.38,.34,.133,.065,0],
 'X-Scissor':   [2, .84,1.27,.02,.137,.075,0],
 'Skitter Smack':[4,.48,.87,.21,.077,.079,0],
 'Karate Chop': [1,1.39,1.22,.036,.171,0,.07],
 'Low Kick':    [1,-.29,1.06,-.18,.119,0,-.19],
 'Low Sweep':   [1, .04,1.48,-.27,.144,0,-.13],
 'Iron Tail':   [1,1.02,1.36,.25,.191,0,.04],
 'Poison Tail': [1,-.22,1.33,.33,.109,0,0],
 'Dragon Tail': [2, .16,1.52,-.31,.128,.066,0],
 'Breaking Swipe':[1,.08,1.68,.32,.213,0,0],
 'Steel Wing':  [2,-.57,1.31,.091,.131,.039,.04],
 'Wing Attack': [2, .54,1.24,.32,.113,.115,0],
 'Air Slash':   [1,1.28,1.32,.41,.151,0,0]
}
function claw(c,colors){
 const {g,eye,d,s,right,up,height,name}=c
 const [count,angle,reach,bow,width,stagger,lift]=strokes[name]||strokes.Slash
 const depth=Math.max(.32,Math.min(.83,(c.target?.radius||.43)*.91))
 const cross=name==='X-Scissor'||name==='Wing Attack'
 const alternate=cross||name==='Feint'||name==='Skitter Smack'
 const travels=['Air Slash','Wing Attack','Breaking Swipe','Steel Wing'].includes(name)
 const paths=Array.from({length:count},(_,i)=>sheet(g,paint(colors,`
  float a=1.-abs(st.y*2.-1.);
  col=paint(.07+.85*a);
  col=mix(col,tip,.6*smoothstep(.53,.88,a));
  alpha*=smoothstep(.0,.15,a);
 `,T.DoubleSide),21,8,12))
 return (t,x)=>{
  for(let i=0;i<count;i++){
   const lag=i*stagger
   const time=span(t,lag,.68+lag)
   const center=travels?s.clone().lerp(d,sat((x-lag)/(1-lag))):d
   const q=pulse(time)**.61,stroke=paths[i]
   if(!expose(stroke.m,t,q))continue
   const a=alternate&&i%2?-angle:angle
   const spanX=right.clone().multiplyScalar(Math.cos(a)).addScaledVector(up,-Math.sin(a))
   const spanY=up.clone().multiplyScalar(Math.cos(a)).addScaledVector(right,Math.sin(a))
   const z=cross?0:(i-(count-1)*.5)*(name==='Dragon Claw'?.19:.14)
   const start=sat(time*1.84-.84),end=ease(time*1.62)
   const scale=reach*Math.min(1.28,Math.max(.92,height*1.18))
   for(let k=0,l=0;k<=21;k++){
    const u=k/21,v=start+(end-start)*u
    const p=center.clone().addScaledVector(spanX,(v-.5)*scale)
    p.addScaledVector(up,lift*height).addScaledVector(spanY,z+bow*(pulse(v)-.51))
    p.addScaledVector(eye,.16+depth*(.37+.63*pulse(v)))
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
 const {d,g,eye,right,up,cam,height,name}=c
 const crunch=name==='Crunch',bug=name==='Bug Bite',psy=name==='Psychic Fangs',poison=name==='Poison Fang'
 const size=Math.min(1.23,Math.max(.81,height*1.14))*(crunch?1.2:bug?.81:1)
 const axis=bug?up:right,normal=bug?right:up
 const extra=psy||poison||crunch?fragments(c,{
  shape:poison?dropShape():psy?new T.OctahedronGeometry():new T.DodecahedronGeometry(),
  lift:poison?.66:.41,size:crunch?.084:.071,fall:!psy,count:psy?18:10
 }):null
 const teeth=batch(g,new T.ConeGeometry(1,1,6),Array.from({length:14},(_,i)=>({
  k:i%7,sign:i<7?1:-1
 })),o=>o.k===0||o.k===6?colors[2]:colors[3],(o,e,t)=>{
  const angle=PI*e.k/6,k=pulse(t)**.45
  const jaw=.071+.102*Math.sin(angle)+.32*(1-ease(t*2.18))+.22*smoothRetreat(t)
  const large=!e.k||e.k===6
  o.position.copy(d).addScaledVector(axis,Math.cos(angle)*size*.44)
   .addScaledVector(normal,e.sign*size*jaw).addScaledVector(eye,size*(.21+Math.sin(angle)*.29))
  o.quaternion.copy(cam);o.rotateZ((bug?-PI/2:0)+(e.sign>0?PI:0)+Math.cos(angle)*.3*e.sign)
  const w=k*size*(large?.086:.056)
  o.scale.set(w,w*(large?(psy||poison?4.34:3.06):2.11),w)
 },true)
 const outlines=[-1,1].map(sign=>({sign,draw:plume(g,paint(colors,`
  col=paint(.16+face*.56+.16*lit);alpha*=.88;
 `),16,8,9)}))
 function smoothRetreat(t){return span(t,.6,1)**2}
 return t=>{
  const v=span(t,.045,.81),u=crunch&&v<.52?v/.52:crunch?(v-.52)/.48:v,k=pulse(u)**.56
  const jaw=.136+.32*(1-ease(u*2.18))+.22*smoothRetreat(u)
  for(const {sign,draw} of outlines)draw(t,k,v=>{
   const a=v*PI
   return d.clone().addScaledVector(axis,Math.cos(a)*.46*size).addScaledVector(normal,(jaw+.108*Math.sin(a))*sign*size)
    .addScaledVector(eye,size*(.21+Math.sin(a)*.29))
  },v=>size*.047*pulse(v)**.4)
  teeth(u);extra?.(span(t,c.impact,1))
 }
}

// Short physical accents stay close to the two combatants. A heavy hit
// sheds material from the floor, a thrust points down its push direction,
// and Thunder Punch conducts along the arm before fanning out.
function physicalDetail(c,colors){
 const {g,name,ground,d,s,ahead,eye,up,right,actor,wet}=c
 if(name==='Play Rough'||name==='Poison Tail'||name==='Trailblaze'){
  const love=name==='Play Rough',trail=name==='Trailblaze'
  const pieces=fragments(c,{shape:love?heartShape():trail?leafShape():dropShape(),count:love?11:18,
   flat:love||trail,size:love?.136:.085,lift:love?.82:.49,fall:!love})
  return (t,x,j)=>pieces(j)
 }
 if(['Pounce','Pursuit','Lunge','Tackle','Flail'].includes(name)){
  const jump=name==='Pounce',wild=name==='Flail',ambush=name==='Pursuit'
  const trails=series(wild?6:jump?2:ambush?4:3,i=>({i,line:ribbon(g,colors[0],colors[2],18)}))
  return (t,x,j)=>{
   for(const {i,line} of trails){
    const a=i*TAU/trails.length
    const v=wild?span(t,.063*i,.58+.063*i):x
    const size=wild?pulse(v):ease(x*4)*(1-span(j,.07,.51))
    line(u=>{
     const k=v*(1-(1-u)*size)
     const p=s.clone().lerp(d,k).addScaledVector(eye,.21)
     if(wild)return p.add(arc(.51*pulse(k),.44*Math.cos(a+9*k),a+7*k))
     const w=jump?.18:ambush?.41:.24
     p.y+=pulse(k)*(jump?.77:ambush?-.15:w*Math.sin(a))
     return p.addScaledVector(c.side,w*Math.cos(a)*pulse(k)**.48)
    },name==='Tackle'?.099:.067,up,size)
   }
  }
 }
 if(['Circle Throw','Submission','Seismic Toss'].includes(name)){
  const toss=name==='Seismic Toss',hold=name==='Submission'
  const bands=series(hold?3:2,i=>({i,draw:ribbon(g,colors[0],colors[2],36)}))
  return (t,x,j)=>{
   const k=pulse(t)**.57
   for(const {i,draw} of bands){
    const turn=u=>TAU*(t+(i+u*.79)/2)
    draw(u=>{
     const a=turn(u)
     const p=d.clone().addScaledVector(eye,.21)
     if(toss)return p.addScaledVector(right,.44*Math.cos(a)).addScaledVector(up,.81*Math.sin(a)+.33)
     if(hold)return p.add(arc(.52-.23*pulse(t),.19*(i-1)+.12*u,a*2))
     return p.add(arc(.67,.42*(u+t-.88),a))
    },.077,toss?right:up,k)
   }
  }
 }
 if(name==='Rock Smash'||name==='Brick Break'){
  const brick=name==='Brick Break'
  const shards=batch(g,brick?new T.BoxGeometry(1,.58,.52):new T.DodecahedronGeometry(),
   series(brick?12:13,i=>i),i=>brick?i%2?0xc75931:0xda8153:i%2?0xac8863:0x745240,(o,i,t)=>{
    const j=span(t,c.impact,.94),k=ease(t*6)*(1-j)
    o.position.copy(d).addScaledVector(eye,.35)
    if(brick)o.position.addScaledVector(right,(i%4-1.5)*.237).addScaledVector(up,(Math.floor(i/4)-1)*.143)
    else o.position.add(arc(.23,.11*Math.cos(i),i*2.4))
    o.position.add(arc(.88*ease(j),.61*pulse(j)-.33*j,i*2.4))
    o.quaternion.copy(c.cam);o.rotateZ(j*i);o.rotateY(j*6)
    o.scale.setScalar(k*(brick?.226:.152))
   },true)
  return t=>shards(t)
 }
 if(name==='Fire Punch'||name==='Ice Punch'){
  const fire=name==='Fire Punch'
  const trails=series(3,i=>({i,draw:ribbon(g,colors[0],colors[2],15)}))
  const fist=mesh(g,new T.DodecahedronGeometry(1,1),paint(colors,`
   col=paint(.18+face*.29+lit*.41);
  `))
  return (t,x,j)=>{
   const k=ease(x*3.3)*(1-span(j,0,.42))
   fist.position.lerpVectors(s,d,x*x).addScaledVector(eye,.28)
   fist.position.y+=(fire?.13:-.11)*pulse(x)
   fist.scale.setScalar(.203*k);expose(fist,t,k)
   for(const {i,draw} of trails)draw(u=>{
    const p=s.clone().lerp(fist.position,u)
    p.y+=(i-1)*.128*pulse(u)+(fire?.13:-.11)*pulse(u)
    return p
   },.063,up,k)
  }
 }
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
 if(name==='Stomp'||name==='Body Slam'){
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
 const colors=c.palette,bite=style==='jaw',dash=style==='dash'
 const contact=glancingBlow(c,colors,bite)
 const detail=physicalDetail(c,colors)
 const cuts=style==='cuts'?claw(c,colors):null
 const jaw=bite?biteDown(c,colors):null
 const fire=el==='Fire'?flare(c,colors,.63):null
 const momentum=dash?dashTrail(c,colors):null
 const leading=!dash&&!bite&&!cuts&&s.distanceTo(d)>1.51&&!['Pounce','Lunge','Pursuit'].includes(name)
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
  momentum?.(t,x,j);cuts?.(t,x);jaw?.(t);contact(j);fire?.(j);detail?.(t,x,j)
 }
}


// Signature trails travel along the approach. Movement and its landing
// animation still belong to the board's normal walk event.
function dashTrail(c,colors){
 const {el,name,s,d,g,up,r,side,ahead,actor,cam,eye}=c
 const high=name==='Fly'||name==='Jump Kick'||name==='Dragon Rush'
 const fast=name==='Quick Attack'||name==='U-turn'
 const fire=el==='Fire',wheelFire=name==='Flame Wheel',ambush=name==='Shadow Sneak',drill=name==='Drill Peck'
 const pivot=name==='U-turn',grass=name==='Trailblaze',skull=name==='Skull Bash'
 const launch=name==='Jump Kick',fly=name==='Fly'
 const start=(actor?.root.position||s).clone().setY(c.surface+.02)
 const path=u=>{
  const p=s.clone().lerp(d,u)
  p.y+=pulse(u)*(fly?1.18:launch?.69:high?.49:fire?.13:skull?.27:.065)
  if(ambush)p.y=c.floor(p,c.surface)+.076+.26*u**5
  if(pivot)p.addScaledVector(side,.39*pulse(u))
  return p
 }
 const speed=Array.from({length:fast?7:4},(_,i)=>({
  lag:r()*.057,a:i*2.4,k:.55+r()*.53,
  draw:ribbon(g,name==='Quick Attack'?0xaedcf2:colors[1],colors[3],16)
 }))
 const rolling=wheelFire?[0,1,2].map(()=>plume(g,fireSkin(flame),14,9)):null
 const wheel=drill||el==='Dragon'?ribbon(g,colors[1],colors[3],32):null
 const back=pivot?ribbon(g,colors[0],colors[2],29):null
 const shock=skull||launch||name==='Giga Impact'?hoop(c):null
 const blaze=fire&&!wheelFire?plume(g,fireSkin(colors),17,9):null
 const wake=grass?batch(g,leafShape(),series(14,i=>i),i=>colors[1+i%2],(o,i,t)=>{
  const u=span(t,.018*i,.64+.018*i)
  o.position.copy(path(i/14)).add(arc(.29*u,.42*u,i*2.4))
  o.quaternion.copy(cam);o.rotateZ(6*u+i);o.scale.setScalar(.14*pulse(u))
 }):null
 const star=name==='Giga Impact'?mesh(g,slashShape(5,.52),rgba(0xffec77)):null
 const smears=ambush||fly
 const puffs=smears?pigment(g,fly?brush.Feather:brush.Smoke,Array.from({length:fly?9:17},(_,i)=>({
  k:i/(fly?9:17),w:.66+.49*r(),rot:r()*TAU
 })),(_,i)=>fly?0xfff9df:colors[i%3],(o,e,t)=>{
  const v=span(t,.28*e.k,.51+.25*e.k)
  o.position.copy(path(e.k)).addScaledVector(side,Math.sin(e.rot)*.37*v)
  o.position.y+=fly?-.37*v:.23*v
  o.quaternion.copy(cam);o.rotateZ(e.rot+v*2)
  o.scale.setScalar((fly?.32:.61)*pulse(v)**.61*e.w)
 },{tiles:fly?4:2,edge:fly?0x94deee:0x3b1364,soft:fly?.39:.75}):null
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
   },v=>.031*pulse(v)**.61,up,strength*(ambush?.39:.84))
  }
  const ball=path(x)
  wake?.(t)
  back?.(u=>d.clone().lerp(s,u*ease(j*1.54)).addScaledVector(side,-.39*pulse(u)).addScaledVector(eye,.16),
   .097,up,pulse(j))
  shock?.(ball,skull?.28+.36*j:launch?.17+.38*x:.29+.54*j,strength,.078)
  blaze?.(t,strength,u=>path(sat(x-.49*u)),u=>.23*strength*pulse(u)**.5)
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
