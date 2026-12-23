import * as T from 'three'
import {V,arc,sat,span,ease,pulse,PI,TAU,mesh,ribbon,batch,slashShape,heartShape} from './fx-parts.js'
import {paint,plume,halo,pigment,brush,expose} from './fx-paint.js'

const dusk=[0x150e33,0x532288,0xa15af6,0xf397ff]
const aura=[0x5a36a4,0xbd4ba9,0xff93d9,0xffeddc]
const sprite=(g,palette)=>mesh(g,new T.SphereGeometry(1,24,16),paint(palette,`
 vec2 xy=n.xy;
 float swirl=atan(xy.y,xy.x)+face*6.-phase*12.;
 vec2 p=vec2(sin(swirl),cos(swirl))*(1.-face);
 float gas=noise2(p*4.-phase*6.)*.67+noise2(p*9.+phase*5.)*.33;
 float edge=1.-face;
 float spark=dab(${brush.Wind}.,.5+n.xy*.5);
 float k=.08+.48*gas+.59*edge-.129*face+.23*spark;
 col=paint(k);
 col+=tip*.34*smoothstep(.49,.81,spark);
`))

function warp(c){
 const {g,s,d,ground,cam,r,el,name,height}=c
 const shadow=el==='Ghost'||el==='Dark'
 const palette=shadow?dusk:name==='Substitute'?c.palette:name==='Transpose'?[0x6829b3,0x9459ec,0xca9aff,0xd9fcff]:aura
 const fade=name==='Substitute',copy=name==='Transform'
 // Read the other Pokémon first, then build the new silhouette over the
 // caster. Both stay planted on their own tile throughout the change.
 const positions=copy?[d,s]:fade?[d]:[s,d]
 const swap=name==='Transpose'
 const paths=positions.map((p,index)=>{
  const source=!index&&!fade,atUser=p===s
  const floor=atUser?c.surface:ground.y
  const h=Math.min(1.48,Math.max(.89,atUser&&!copy?c.actor?.height||1:height))
  const bands=[0,1].map(()=>ribbon(g,palette[1],palette[3],38))
  const motes=batch(g,new T.OctahedronGeometry(),Array.from({length:19},(_,i)=>({
   k:r(),w:.38+.18*r(),a:i*2.4
  })),(_,i)=>palette[i%3+1],(o,e,t)=>{
   const u=(t+e.k*.46)%1
   const angle=e.a+t*4
   o.position.copy(p).add(arc(e.w,0,angle))
   o.position.y=floor+.07+h*(source?u:1-u)
   o.quaternion.copy(cam);o.rotateZ(.23)
   const w=.032*pulse(t)*pulse(u)**.49
   o.scale.set(w,w*(1+e.k*6.7),w)
  })
  const glow=halo(g,palette[2])
  return t=>{
   const u=copy?span(t,index*.35,.49+index*.51):swap?t:span(t,index*.23,.73+index*.27),q=pulse(u)**.67
   bands.forEach((line,i)=>{
    const v=span(u,i*.15,1)
    const a=x=>x*TAU+v*3+i
    const y=(source?v:1-v)*h
    line(x=>{
     const point=p.clone().add(arc((.34+.24*q)*q,0,a(x)))
     point.y=floor+.07+y+.18*(x-.5)
     return point
    },.071,x=>arc(1,.18,a(x)),q)
   })
   glow(p,1.46,.53*q);motes(u)
  }
 })
 if(copy){
  const stream=batch(g,slashShape(4,.35),Array.from({length:17},(_,i)=>({
   start:.08+i*.013,angle:i*2.4,radius:.06+r()*.19,size:.032+r()*.055
  })),(_,i)=>[0xffe8ff,0xe2acff,0xff8ccf][i%3],(o,e,t)=>{
   const u=span(t,e.start,e.start+.37),k=pulse(u)
   o.position.lerpVectors(d,s,u).add(arc(e.radius*k,.44*k,e.angle+u*4))
   o.quaternion.copy(cam);o.rotateZ(e.angle+u*3)
   o.scale.setScalar(e.size*k)
  })
  const flash=halo(g,0xffd5ff)
  return t=>{
   paths.forEach(draw=>draw(t))
   stream(t)
   const k=pulse(span(t,.36,.74))
   flash(s,1.66*k,.93*k)
   c.illuminate(s,0xe092ff,1.15*k)
  }
 }
 const exchange=swap?[1,-1].map(sign=>({sign,draw:ribbon(g,palette[0],palette[3],28)})):[]
 return t=>{
  paths.forEach(draw=>draw(t))
  for(const {sign,draw} of exchange)draw(u=>{
   const v=span(t,.27*u,.58+.27*u)
   return s.clone().lerp(d,sign>0?v:1-v).addScaledVector(c.side,sign*.38*pulse(v))
  },.103,c.up,pulse(t))
 }
}

// A pair of narrowing eyes travels toward the target before snapping shut.
function glare(c){
 const {g,s,d,right,up,eye,cam,palette}=c
 const eyes=[-1,1].map(sign=>({
  sign,upper:ribbon(g,palette[0],palette[3],22),
  lower:ribbon(g,palette[0],palette[2],22),
  pupil:mesh(g,new T.SphereGeometry(1,12,8),paint([0x241322,0xb03731,0xffcf43,0xfffeac],
   `col=paint(.1+.19*face+.64*lit);`))
 }))
 return (t,x,j)=>{
  const k=ease(x*3.2)*(1-span(j,.32,.73))
  for(const {sign,upper,lower,pupil} of eyes){
   const p=s.clone().lerp(d,x).addScaledVector(right,sign*.29).addScaledVector(eye,.61).addScaledVector(up,.18)
   const edge=(v,dir)=>p.clone().addScaledVector(right,(v-.5)*.52)
    .addScaledVector(up,.17*(v-.5)*sign+dir*.11*k*pulse(v))
   upper(v=>edge(v,1),.066,up,k);lower(v=>edge(v,-1),.033,up,k)
   pupil.position.copy(p);pupil.quaternion.copy(cam);pupil.scale.set(.051*k,.098*k,.046*k)
   expose(pupil,t,k)
  }
 }
}

// Confuse Ray circles its target. Will-O-Wisp leaves a cold flame trail.
function spirits(c){
 const {g,name,s,d,side,eye,cam,illuminate}=c
 const cold=name==='Will-O-Wisp',mark=name==='Confuse Ray'
 const colors=cold?[0x242879,0x5051d4,0x49deff,0xd2ffff]:
  mark?[0x271035,0x672292,0xee66de,0xffd5f6]:[0x311a6d,0x7637de,0xa895ff,0xaffffb]
 const lights=Array.from({length:mark?3:2},(_,i)=>({
  a:i*2.4,i,p:V(),glow:halo(g,colors[2]),trail:ribbon(g,colors[0],colors[2],19),
  tongue:plume(g,paint(colors,`
   float k=face*.65+.21*(1.-st.x)+.123*lit;
   k+=.17*sin(st.x*7.-phase*14.+n.y*3.);
   col=paint(k);
   alpha*=.95-st.x*.31;
  `),23,12,11)
 }))
 const sparks=batch(g,slashShape(4,.29),Array.from({length:14},(_,i)=>({
  anchor:lights[i%lights.length].p,a:i*2.4,offset:i/14
 })),(_,i)=>colors[i%2+2],(o,e,t)=>{
  const u=(e.offset+t*1.63)%1
  o.position.copy(e.anchor).add(arc(.11+.13*u,u*.52,e.a+t))
  o.quaternion.copy(cam);o.rotateZ(e.a)
  o.scale.setScalar(.043*pulse(u)*pulse(t)**.5)
 })
 return (t,x,j)=>{
  for(const {a,i,p,glow,trail,tongue} of lights){
   const u=span(t,.046*i,c.impact+.042*i)
   const v=span(t,c.impact+.042*i,.92+i*.04)
   const alpha=ease(u*3.1)*(1-span(v,.35,1))
   const path=h=>{
    const k=2.73*h+a
    const q=s.clone().lerp(d,h).addScaledVector(side,.43*pulse(h)*Math.cos(k))
    q.y+=pulse(h)*(.19+Math.sin(k)*.29)
    q.addScaledVector(eye,.29*h)
    return q.add(arc((mark?.48:.28)*ease(v),(.47*v-.12)*h,k+v*3.7))
   }
   p.copy(path(u))
   const size=(mark?.126:i?.101:.167)*alpha
   const tail=path(sat(u-.064*(1-v))).sub(p)
   tongue(t,alpha**.52,k=>{
    const q=p.clone().addScaledVector(tail,k*.66)
    q.y+=size*(-.82+3.9*k)
    q.addScaledVector(side,size*(k**1.32)*Math.sin(k*7.-t*11.+a))
    return q
   },k=>size*pulse(k)**.53*(1.73-1.64*k))
   glow(p,1.21,.54*alpha)
   trail(k=>path(sat(u-.32*k*(1-v))),.061*alpha,c.up,.66*alpha*(1-ease(v*1.7)))
  }
  sparks(t);illuminate(lights[0].p,colors[2],.67*pulse(t))
 }
}

// A psychic wave compresses along the direction of travel. The tilt keeps
// its ellipse visible from a side view without pinning it to the screen.
function thought(c){
 const {g,s,d,side,eye,ahead,name,illuminate}=c
 const ray=name==='Psybeam'
 const pull=name==='Psychic',bend=name==='Confusion'
 const hue=ray?[0x7659f2,0xff69af,0xffcd74,0x66fffd,0xd094ff]:
  [0x8333a9,0xef5fb7,0xffc7e1]
 const rings=Array.from({length:ray?5:bend?3:4},(_,i)=>({
  i,draw:ribbon(g,hue[i%hue.length],i%2?0xffffe1:0xffdeff,42)
 }))
 const path=k=>{
  const p=s.clone().lerp(d,k)
  p.y+=pulse(k)*(bend?.44:pull?.24:.057)
  return p
 }
 const trail=plume(g,paint(ray?[0x5c3ef2,0xff6ada,0x91e9ff,0xfffdc3]:aura,`
  float k=.68*face+.23*lit+.13*sin(n.y*6.+phase*15.-st.x*16.);
  col=paint(k);
 `),24,10)
 const glow=halo(g,hue[1]),front=V()
 return (t,x,j)=>{
  const on=ease(x*3)*(1-span(j,.1,.64))
  const leading=path(x)
  glow(leading,1.29,.62*on)
  trail?.(t,on*.89,k=>path(x*(1-k*(1-ease(j*1.71)))),k=>
   (ray?.103:.061)*pulse(k)**.52*on)
  const width=side.clone().addScaledVector(ahead,side.dot(eye)>0?-.46:.46).normalize()
  for(const {i,draw} of rings){
   const v=span(t,.057*i,c.impact+.052*i)
   const q=span(t,c.impact+.052*i,.81+i*.045)
   const alpha=ease(v*3.1)*(1-span(q,.37,1))
   const h=v
   const pos=path(h)
   if(pull)pos.y+=.57*pulse(q)
   if(!i)front.copy(pos)
   const size=(ray?.184:bend?.36:.292)*ease(v*1.68)
   const r=size+.36*ease(q)
   const angle=(bend?3.3*h:.17)+i*.25+q*1.72
   const norm=k=>{
    const a=k*TAU+angle
    const z=Math.sin(a),y=Math.cos(a)
    const dir=width.clone().multiplyScalar(y).setY(z)
    if(bend||pull)dir.addScaledVector(ahead,.43*Math.sin(a*2.+t*6.))
    if(bend){
     const spin=q*2.4+.51*i
     dir.lerp(arc(1,z*.59,a+spin),ease(q*3))
    }
    return dir
   }
   draw(k=>pos.clone().addScaledVector(norm(k),r),k=>
    (ray?.043:.06)*(.67+.31*Math.cos(k*TAU))*alpha,norm,alpha*.97)
  }
  illuminate(front,hue[1],.69*on+.36*pulse(j))
 }
}

export function mind(c){
 if(c.style==='warp')return warp(c)
 if(c.style==='mind')return thought(c)
 if(c.name==='Glare')return glare(c)
 if(c.style==='wisp'&&c.name!=='Shadow Ball')return spirits(c)
 const {g,s,d,side,eye,r,cam,name,style,illuminate}=c
 const palette=style==='shade'?[0x22172b,0x512d52,0xba3873,0xffb083]:dusk
 const orb=sprite(g,palette),orbSize=name==='Shadow Ball'?.306:.225
 const shine=halo(g,palette[2]),light=halo(g,palette[1])
 const ball=V()
 const streams=Array.from({length:4},(_,i)=>({
  a:i*2.4,w:r()*.6+.51,line:plume(g,paint(palette,`
   float k=.16+.47*face+.22*lit+.24*sin(n.y*4.+st.x*9.-phase*16.);
   col=paint(k);
  `),22,8,9)
 }))
 const mist=pigment(g,brush.Smoke,Array.from({length:22},(_,i)=>({a:i*2.4,k:r(),v:.42+r()*.6})),
  (_,i)=>i%3?palette[0]:palette[1],(o,e,t)=>{
   const u=(e.k+t*1.72)%1
   const k=sat(t/c.impact-.36*u)
   o.position.copy(path(k)).add(arc(u*.16*e.v,.18*u,e.a+u))
   o.quaternion.copy(cam);o.rotateZ(e.a+t*2)
   const w=(1-u*.59)*e.v*pulse(u)**.32*.83
   o.scale.set(w,w,1)
  },{edge:palette[2],tiles:2,order:8,soft:.42})
 const whorls=Array.from({length:2},(_,i)=>({
  angle:i*PI/2,draw:ribbon(g,palette[0],palette[i%2?2:3],41)
 }))
 const path=u=>{
  const p=s.clone().lerp(d,u)
  p.y+=pulse(u)*.245
  return p
 }
 return (t,x,j)=>{
  const size=ease(x*2.62)*(1-span(j,0,.32))
  ball.copy(path(x))
  orb.scale.setScalar(size*orbSize)
  orb.position.copy(ball)
  expose(orb,t,size)
  shine(ball,1.37,.63*size)
  mist(t,size*.85)
  for(const {line,a,w} of streams){
   const alpha=ease(x*2.82)*(1-span(j,0,.43))
   const spanX=.203
   line(t,alpha,k=>{
    const p=path(sat(x-k*spanX*alpha))
    const radius=orbSize*w*(.66+.24*pulse(k))
    const angle=a+1.96*k-8*t
    p.addScaledVector(side,Math.cos(angle)*radius)
    p.y+=Math.sin(angle)*radius+.19*k*k*alpha
    return p
   },u=>alpha*.079*(1-u)**.8*w*pulse(u)**.67)
  }
  for(const {angle,draw} of whorls){
   const u=span(j,.022*angle,.81+.031*angle)
   const q=pulse(u)**.6
   const center=d.clone().addScaledVector(eye,.11)
   const phi=k=>angle+TAU*k*.72+t*3.1
   const radial=k=>{
    const a=phi(k)
    return arc(Math.cos(k*PI*.4),.61*Math.sin(a),a)
   }
   draw(k=>{
    const p=center.clone().addScaledVector(radial(k),(.33+ease(u)*.39)*(.79+.21*k))
    p.addScaledVector(eye,Math.sin(phi(k)+angle)*.39)
    return p
   },v=> .044*q*pulse(v)**.51,radial,q*.89)
  }
  light(d,1.52,.55*pulse(j))
  illuminate(ball,palette[2],.81*size+.47*pulse(j))
 }
}

// Energy visibly returns from the drained partner, even if the caster
// stands on a higher ledge. The endpoint never changes the affected tiles.
export function drain(c){
 const {g,s,d,el,r,side,cam,eye,illuminate}=c
 const palette=c.palette,large=c.name==='Mega Drain',kiss=el==='Fairy',bite=el==='Bug'
 const light=halo(g,palette[2]),out=halo(g,palette[1])
 const paths=Array.from({length:large?11:kiss?5:bite?6:4},(_,i)=>({
  a:i*2.4,q:(large?.58:.38)+r()*.33,lag:i*(large?.024:.041),
  trail:ribbon(g,palette[1],palette[3],14),orb:sprite(g,palette)
 }))
 const tokens=batch(g,kiss?heartShape():bite?new T.ConeGeometry(1,2,5):slashShape(4,.21),paths,()=>kiss?0xff74b7:0xffffbf,(o,e,t)=>{
  o.position.copy(e.orb.position).addScaledVector(eye,.095)
  o.quaternion.copy(cam);o.rotateZ(t*2)
  o.scale.setScalar(e.orb.scale.x*(kiss?1.7:bite?1.06:.64))
 })
 return (t,x,j)=>{
  for(const {a,q,lag,orb,trail} of paths){
   const u=span(t,.154+lag,.73+lag)
   const k=pulse(u)**.65
   const path=v=>{
    const p=d.clone().lerp(s,v)
    p.y+=pulse(v)*q*(bite?.15:kiss?1.26:.59+.48*Math.sin(a+v*3.1))
    return p.addScaledVector(side,pulse(v)*q*Math.cos(a+v*(large?6.2:3.3)))
   }
   orb.scale.setScalar(k*(large?.159:.131)*q)
   orb.position.copy(path(u));expose(orb,t,k)
   trail(v=>path(sat(u-v*.18)),.036,c.up,k*.94)
  }
  tokens(t)
  light(s,1.54,.59*pulse(j));out(d,1.36,.44*pulse(x))
  illuminate(s,palette[1],.65*pulse(j))
 }
}
