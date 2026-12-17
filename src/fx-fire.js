import {V,arc,TAU,sat,span,ease,pulse,batch,slashShape} from './fx-parts.js'
import {plume,paint,halo,pigment,brush} from './fx-paint.js'

export const flame=[0xd03819,0xfd6715,0xffbd27,0xfff4a5]
const dragon=[0x5621b9,0xb73cff,0xff89f6,0xd8fcff]

// Patches of yellow heat travel through a darker, lobed silhouette. Sample
// the normal rather than the tube seam so a twist cannot split the flame.
export const fireSkin=colors=>paint(colors,`
 float a=st.x*5.3-phase*12.;
 float b=dot(n,vec3(1.7,2.7,.7));
 float curl=noise2(vec2(a,b)*.8);
 float heat=noise2(vec2(a*1.42,b*2.6+curl*2.));
 float brushwork=dab(${brush.Fire}.,fract(vec2(st.x*1.2-phase*2.,b*.17+.5)));
 float k=face*.64+.04+(.5-curl)*.34+(heat-.38)*.35+brushwork*.31;
 col=mix(paint(k),mix(body,tip,k*k),.31);
 col+=.1*tip*smoothstep(.89,1.03,k);
 alpha*=.87+.13*face;
`)

// Curl away from the point of contact. A wide impact opens low first,
// followed by narrower flames that lift and break up at different times.
export function flare({g,d,r,eye,ahead},palette,scale=1){
 const tongues=Array.from({length:9},(_,i)=>({
  a:i*2.4,lag:i*.019,reach:i?.24+r()*.36:.1,h:i?.43+r()*.61:1.31,
  f:plume(g,fireSkin(palette),12,8,11)
 }))
 return j=>{
  for(const {a,lag,reach,h,f} of tongues){
   const t=span(j,lag,.88+lag*.63)
   const k=pulse(t)**.66
   const origin=d.clone().addScaledVector(eye,.16).addScaledVector(ahead,-.12)
   origin.y-=.14
   f(t,.99*k**.48,u=>{
    const y=(.16+.79*ease(t))*u*h+.61*t*t
    const p=arc((u*.7+ease(t)*.52)*reach,y,a+u*u*.34)
    p.x+=.107*Math.sin(u*5-t*9+a)*u
    return p.multiplyScalar(scale).add(origin)
   },u=>scale*k*.207*(1-u)**.67*(.91+.25*Math.sin(u*11-t*13+a)))
  }
 }
}

export function blaze(c){
 const {g,s,d,side,ahead,eye,r,name,el,illuminate}=c
 const sun=name==='Falling sun',ember=name==='Ember',stream=!sun&&!ember
 const colors=el==='Dragon'?dragon:flame
 const wide=name==='Flame Burst'||sun
 const body=plume(g,fireSkin(colors),42,18)
 const flames=Array.from({length:stream?8:5},(_,i)=>({
  q:(i+r()*.4)/(stream?8:5),angle:i*2.4,twirl:.35+r()*.54,size:.65+r()*.5,
  f:plume(g,fireSkin(colors),14,8,11)
 }))
 const hot=halo(g,colors[1]),reflected=halo(g,colors[2],11)
 const impact=flare(c,colors,sun?1.42:wide?1.14:ember?.68:.94)
 const pos=V(),start=V(),end=V()
 const up=sun?ahead:V(0,1,0)
 const smoke=pigment(g,brush.Smoke,Array.from({length:9},(_,i)=>({a:i*2.4,u:r(),lag:r()*.22})),
  (e,i)=>colors[i%2+1],(o,e,t)=>{
   const v=span(t,e.lag,1)
   o.position.copy(d).add(arc((.13+v*.46)*e.u,.06+v*.96*e.u,e.a))
   o.quaternion.copy(c.cam);o.rotateZ(e.a+t)
   o.scale.setScalar((.33+v*.64)*pulse(v))
  },{edge:el==='Dragon'?0x64389b:0xa04b31,tiles:2,soft:.81,order:9})
 const sparks=batch(g,slashShape(4,.37),Array.from({length:stream?48:28},()=>({
  a:r()*TAU,t:r(),w:.45+r()*.81,skew:r()-.5
 })),(_,i)=>colors[i%3+1],(o,e,t)=>{
  const u=(e.t+1.46*t)%1
  const dist=u*(stream?.8:.48)*e.w
  o.position.lerpVectors(start,end,u)
   .addScaledVector(side,Math.sin(e.a)*dist)
   .addScaledVector(up,(Math.cos(e.a)*.6+.44)*dist)
  o.position.y+=u*u*.17
  const size=.035*e.w*pulse(u)**.5
  o.quaternion.copy(c.cam);o.rotateZ(e.skew*1.7-t)
  o.scale.set(size,size*1.78,size)
 })
 return (t,x,j)=>{
  const head=stream?x:sun?x*x:x*(1.15-.15*x)
  const tail=stream?span(j,.19,.66):Math.max(0,head-(sun?.42:.35)*(1-ease(j*1.66)))
  const k=ease(t*8)*(1-span(j,stream?.31:.06,stream?.65:.39))
  const curve=u=>{
   const p=sun?d.clone().add(V(0,(1-u)*3.25,0)):s.clone().lerp(d,u)
   p.y+=pulse(u)*(stream?.13:ember?.45:0)
   const w=pulse(u)*.047
   return p.addScaledVector(side,w*Math.sin(10*u-19*t))
  }
  start.copy(curve(tail));end.copy(curve(head))
  const point=u=>curve(tail+(head-tail)*u)
  const size=stream?(wide?.39:.34):sun?.62:.218
  const width=u=>{
   const spread=stream?.17+.87*(tail+(head-tail)*u)**.78:Math.pow(u,.87)*1.45
   const w=spread*Math.pow(1-sat((u-(stream?.87:.73))/(stream?.13:.27))**2,.52)
   return size*k*w*(.92+.092*Math.sin(u*17-t*36))
  }
  body(t,k,point,width,(u,a)=>1+.09*Math.sin(3*a+10*u-26*t)+.055*Math.cos(5*a-21*u+47*t))
  for(const {q,angle,twirl,size:b,f} of flames){
   const h=stream?(q+t*1.68)%1:q
   const from=stream?.015+h*.67:.75
   const to=stream?Math.min(1,from+b*.31):.02+q*.28
   const l=stream?pulse(h)**.52:1
   f(t,k*l**.5,u=>{
    const v=from+(to-from)*u
    const a=angle+Math.sin(t*7+u*4+angle)*twirl*.73
    const radius=(width(v)*.79+size*u*b*(stream?.65:.87)*l)*k
    const p=point(v).addScaledVector(side,radius*Math.sin(a)).addScaledVector(up,radius*Math.cos(a))
    p.y+=u*u*.17*k
    return p
   },u=>k*l*b*size*(stream?.34:.39)*(.68+Math.sin(u*4.2)*.34)*(1-u)**.6)
  }
  sparks(t,k)
  pos.copy(end).addScaledVector(eye,.08)
  const flash=pulse(j*1.4)
  hot(pos,size*5.3+flash,.64*k+.39*flash)
  reflected(point(.63),size*5,.21*k)
  illuminate(pos,colors[1],(sun?2.1:stream?1.41:.83)*k+flash*.92,2.8)
  smoke(j,pulse(j)*.51)
  impact(j)
 }
}


