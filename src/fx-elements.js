import * as T from 'three'
import {follow} from './fx-path.js'
import {A_Sylph1,FeatherBomb} from './skill-paths.js'
import {V,arc,sat,pulse,span,ease,PI,TAU,ribbon,batch,dropShape,slashShape,noteShape,heartShape} from './fx-parts.js'
import {paint,sheet,expose,brush,pigment,plume,halo} from './fx-paint.js'
import {river} from './fx-water.js'
import {flame,fireSkin} from './fx-fire.js'
import {leaves} from './fx-garden.js'
import {moves} from './rules.js'
import {hoop} from './fx-trails.js'

const array=(n,fn)=>Array.from({length:n},(_,i)=>fn(i))
const sky=[0x4d9bcc,0x8edde3,0xd6fffc,0xfffff4]
const dusk=[0x201537,0x572288,0xc369ce,0xf3ceff]
const sand=[0x81654b,0xb38d5e,0xf2c582,0xffeed6]

export function vortex(c){
 const {g,ground,d,r,cam,name,el,illuminate}=c
 const whirl=name==='Whirlpool',fire=el==='Fire',night=el==='Dark',dust=name==='Sand Tomb'
 const down=whirl||night||dust
 const palette=whirl?river:fire?flame:night?dusk:dust?sand:sky
 const shade=paint(palette,`
  float p=st.y*3.+st.x*2.2-phase*3.5;
  float swash=sin(p*6.283);
  float ripple=dab(${brush.Wind}.,vec2(fract(st.y-phase),st.x));
  float breakup=noise2(vec2(st.y*17.-phase*11.,p*5.));
  float k=.49+.26*swash+.14*lit+.33*(breakup-.5)+.25*ripple;
  col=paint(k);
  float edge=sin(st.x*3.14159);
  alpha*=.75*edge*(.5+.5*smoothstep(.23,.58,k));
 `,T.DoubleSide)
 const veil=sheet(g,shade,18,42,9)
 const helices=array(fire?5:4,i=>({
  angle:i*TAU/(fire?5:4),seed:r(),
  draw:plume(g,fire?fireSkin(flame):paint(palette,`
   float v=face*.39+.27*lit+.21+.25*noise2(vec2(st.x*18.-phase*8.,n.y));
   col=paint(v);
  `),34,7,11)
 }))
 const particles=array(39,i=>({a:i*2.4,delay:r(),k:.57+r()*.69}))
 const size=whirl?.92:night?1.03:1
 let strength=0
 const at=(h,a,radius=1)=>{
  const k=down?h:Math.pow(h,.73)
  const w=(dust?.31+.81*k:down?.23+.66*k:.21+.49*k)*(.55+.45*strength)
  const y=(dust?.39:down?.61:fire?1.06:1.42)*strength*h
  return ground.clone().add(arc(w*radius*size,.013+y,a))
 }
 const pose=(o,e,t)=>{
  const u=(e.delay+t*.92)%1
  const h=down?1-u:u,a=e.a+11*t
  o.position.copy(at(h,a,1.12+u*.37))
  o.position.y+=pulse(u)*.14*e.k
  o.quaternion.copy(cam);o.rotateZ(e.a+t*8)
  const q=(whirl?.054:.064)*strength*e.k*pulse(u)**.49
  o.scale.set(q,fire||whirl?q*1.62:q,q)
 }
 const spindrift=el==='Flying'?leaves(g,particles,pose):
  batch(g,dust?new T.DodecahedronGeometry():whirl?dropShape():slashShape(4,.29),particles,
   (_,i)=>palette[i%3+1],pose,dust)
 const reflection=halo(g,palette[1])
 return t=>{
  strength=pulse(span(t,.045,.994))**.59
  if(expose(veil.m,t,strength*(whirl?.79:.46))){
   for(let i=0,l=0;i<=18;i++)for(let j=0;j<=42;j++){
    const h=i/18,a=j*TAU/42
    const p=at(h,a,.99+.03*Math.cos(a*5+h*7-t*14))
    veil.position.setXYZ(l++,p.x,p.y,p.z)
   }
   veil.finish(true)
  }
  for(const {angle,seed,draw} of helices){
   draw(t,strength*(fire?.9:.77),u=>{
    const h=down?1-u:u
    const a=angle+u*TAU*(fire?.75:1.17)+t*8.7
    const p=at(h,a,.97+.09*Math.sin(u*21+t*8))
    p.y+=.09*Math.sin(a*2+seed*5)*strength
    return p
   },u=>strength*(fire?.097:whirl?.066:.043)*pulse(u)**.71*(.89+.27*Math.sin(17*u-28*t)))
  }
  reflection(d,1.72,.31*strength)
  illuminate(d,palette[1],.78*strength)
  spindrift(t,strength)
 }
}

// Project each front toward actual cone cells. The central ribbon marks
// direction while the outside lanes show which neighbouring tiles are hit.
function front(c){
 const {g,s,d,r,pts,name,cam,up,palette}=c
 const heat=name==='Heat Wave',ice=name==='Icy Wind'
 const lanes=pts.map((p,i)=>({
  end:p.clone().add(V(0,.28,0)),lag:.026*(i%5),
  flame:heat?plume(g,fireSkin(flame),19,8):null,
  wake:heat?null:ribbon(g,palette[1],palette[3],24)
 }))
 const entries=array(36,i=>({i,end:lanes[i%lanes.length].end,a:i*2.4,k:r(),lag:r()*.22}))
 const pose=(o,e,t)=>{
  const u=span(t,e.lag,.76+e.lag)
  const v=ease(u*1.27)
  o.position.lerpVectors(s,e.end,v).add(arc(.28*v,(heat?.91:.38)*e.k*u,e.a+4*u))
  o.quaternion.copy(cam);o.rotateZ(e.a+t*4)
  const w=pulse(u)**.59*(heat?.061:ice?.24:.21)
  o.scale.set(w,w*(heat?2.31:1),w)
 }
 const flecks=heat?batch(g,slashShape(),entries,(_,i)=>flame[1+i%3],pose):
   pigment(g,ice?brush.SnowCrystals_M:brush.Feather,entries,(_,i)=>palette[i%2+2],pose,
    {tiles:ice?1:4,edge:palette[0],soft:.53})
 return (t,x,j)=>{
  for(const {lag,end,flame:jet,wake} of lanes){
   const head=span(t,lag,c.impact+lag),tail=span(j,lag,.81)
   const k=ease(head*3)*(1-tail)
   const path=u=>{
    const v=tail+(head-tail)*u
    const p=s.clone().lerp(end,v)
    p.y+=.14*pulse(v)+(.067+.14*v)*Math.sin(v*7-10*t+lag*15)+.15*j
    return p
   }
   jet?.(t,k*.84,path,u=>.19*k*pulse(u)**.58*(.42+u))
   wake?.(path,.062,up,k)
  }
  flecks(t)
  c.illuminate(d,palette[1],.67*pulse(t))
 }
}

// Growl stays low. Roar opens outwards, Snarl has a sawtooth edge,
// Metal Sound shivers in pairs and Bug Buzz beats in two lobes.
function voice(c){
 const {name,g,s,d,side,cam,palette}=c
 const growl=name==='Growl',snarl=name==='Snarl',metal=name==='Metal Sound'
 const buzz=name==='Bug Buzz',song=name==='Disarming Voice'
 const count=growl?2:buzz?8:metal?6:3
 const waves=array(count,i=>({i,loop:hoop(c,palette,metal||snarl?72:48)}))
 const fangs=growl?batch(g,new T.ConeGeometry(.061,.19,5),[-1,1],()=>palette[3],(o,sign,t)=>{
  o.position.lerpVectors(s,d,ease(t*1.83)).addScaledVector(c.right,sign*.14).addScaledVector(c.eye,.36)
  o.quaternion.copy(cam);o.rotateZ(PI+sign*.18);o.scale.setScalar(pulse(t))
 }):null
 const notes=song?[heartShape(),noteShape()].map((shape,k)=>batch(g,shape,array(9,i=>i),
  i=>palette[1+i%3],(o,i,t)=>{
   const u=span(t,i*.029,.75+i*.029)
   const end=c.pts[(2*i+k)%c.pts.length]
   o.position.lerpVectors(s,end,ease(u*1.4)).add(arc(.23,.45*u+.42*pulse(u),i+k+3*u))
   o.quaternion.copy(cam);o.rotateZ(.48*Math.cos(i+t*8));o.scale.setScalar(.119*pulse(u))
  })):null
 return (t,x,j)=>{
  for(const {i,loop} of waves){
   const lag=(buzz?i>>1:i)*(metal?.065:growl?.128:.077)
   const u=span(t,lag,.61+lag),v=metal?sat(u*1.48):ease(u*1.23)
   const p=s.clone().lerp(d,v)
   p.y+=growl?-.17*pulse(v):song?.35*pulse(v):metal?.11*Math.sin(v*19+i):0
   if(buzz)p.addScaledVector(side,(i%2?1:-1)*(.24+.09*Math.sin(t*37)))
   const radius=(growl?.32:buzz?.24:metal?.39:snarl?.52:song?.41:.67)*(.33+.93*ease(u))
   loop(p,radius,pulse(u)**.49,metal?.054:snarl?.089:.057,
    snarl?.21:buzz?.13:metal?.08:growl?.042:0,t*(metal?36:16)+i)
  }
  fangs?.(t);notes?.forEach(draw=>draw(t))
 }
}

export function wind(c){
 const {g,s,d,eye,side,up,name,cam,el,ground}=c
 const fall=name==='Sky Attack'
 if(fall)s.copy(d).add(V(.32,2.41,-.18))
 if(['Icy Wind','Heat Wave','Whirlwind'].includes(name))return front(c)
 if(el!=='Flying')return voice(c)
 const self=s.distanceTo(d)<.53,lift=name==='Air lift',tail=name==='Tailwind'
 const color=sky
 const pinions=fall?array(8,i=>({i,draw:ribbon(g,color[0],color[3],16)})):[]
 const stream=array(4,i=>({
  a:i*PI*.5,draw:ribbon(g,color[i%2+1],color[3],35)
 }))
 const orbit=array(3,i=>({lag:i*.102,draw:ribbon(g,color[1],color[3],48)}))
 const feather=fall||lift
 const items=feather?FeatherBomb:A_Sylph1
 const drift=windParticles()
 function windParticles(){
  const off=V()
  const pose=(o,row,t,i)=>{
   const u=follow(row,t,off)
   const k=ease(t*1.15)
   o.position.lerpVectors(s,d,k)
   if(!feather)off.z-=1.54
   off.multiplyScalar(feather?.082:.29)
   o.position.add(off);o.position.y+=t*.29
   o.quaternion.copy(cam);o.rotateZ(i*2.4+u*5)
   const w=.149*pulse(u)**.52
   o.scale.set(w,w*.82,w)
  }
  if(feather)return pigment(g,brush.Feather,items,()=>0xfffbea,(o,e,t,i)=>{
   pose(o,e,t,i);o.scale.multiplyScalar(2.48)
  },{tiles:4,edge:0x98dbea,soft:.5})
  return leaves(g,items,pose)
 }
 const ringPlane=V()
 return (t,x,j)=>{
  const start=ease(span(j,.01,.62))
  const alpha=pulse(sat(t*1.24))**.62
  if(!self)for(const {a,draw} of stream){
   draw(u=>{
    const k=start+(x-start)*u,b=a+6.3*k-12*t
    const q=s.clone().lerp(d,k)
    q.addScaledVector(side,Math.cos(b)*.42*pulse(k)**.62)
    q.y+=.36*Math.sin(b)*pulse(k)**.62+.16*pulse(k)
    return q
   },u=>.037*pulse(u)**.68,up,.71*alpha)
  }
  for(const {lag,draw} of orbit){
   const u=span(t,lag,.64+lag)
   const center=self?ground.clone().add(V(0,.086,0)):s.clone().lerp(d,ease(u*1.29))
   if(lift)center.y+=u*.85
   const width=(self||tail?.91:lift?.33:.45)*ease(u*2.36)
   const radial=k=>{
    const a=k*TAU+u*4
    const q=side.clone().multiplyScalar(Math.cos(a))
    return q.addScaledVector(self?c.ahead:up,Math.sin(a)).normalize()
   }
   const opacity=pulse(u)**.49*.63
   draw(k=>center.clone().addScaledVector(radial(k),width).addScaledVector(eye,.02),
    k=>.038*pulse(k)**.39,k=>ringPlane.copy(radial(k)),opacity)
  }
  for(const {i,draw} of pinions){
   const k=pulse(span(t,0,.67))
   const tip=s.clone().lerp(d,x)
   draw(u=>tip.clone().addScaledVector(c.right,(i%2?1:-1)*(.88-.13*(i>>1))*u)
    .addScaledVector(up,.67*u*u+.15*(i>>1)*u).addScaledVector(eye,.24),.075,up,k)
  }
  drift(t)
 }
}


export function callWeather(c){
 const {g,ground,r,cam,name,illuminate,up,right}=c
 const arg=moves[name]?.arg
 const rain=arg==='Rain'||arg==='Thunder',snow=arg==='Snow',sun=arg==='Sun'
 const dusty=arg==='Sandstorm'
 const shade=sun?[0xe47721,0xffab28,0xffe273,0xfffedc]:dusty?sand:rain?river:sky
 const clouds=pigment(g,brush.Fog001,array(11,i=>({
  x:(i-5)*.28,y:.18*r(),z:.78*(r()-.5),q:r()*.5+.71
 })),(_,i)=>dusty?sand[1+i%2]:arg==='Thunder'?0x7195b6:0xd5f0f5,(o,e,t)=>{
  const base=ground.clone()
  if(dusty)base.addScaledVector(right,(t-.5)*1.86)
  o.position.copy(base).add(V(e.x,dusty?.23+e.y:1.33+e.y,e.z))
  o.quaternion.copy(cam);o.rotateZ(.18*Math.sin(e.x+t*3))
  const k=e.q*pulse(t)**.57
  o.scale.set(k*1.33,k*.84,1)
 },{edge:dusty?sand[0]:0x678bab,soft:.76,order:8})
 const drops=array(dusty?47:58,i=>({q:.38+r()*.74,a:i*2.4,rad:r()**.5,lag:r()*.27}))
 const pose=(o,e,t)=>{
  const u=span(t,e.lag,.73+e.lag)
  const h=dusty?.43*e.q*pulse(u):sun?u:1-u
  o.position.copy(ground).add(arc(e.rad*(rain?1.55:1.75),h*1.71,e.a+(rain?.04:.91*u)))
  if(dusty)o.position.addScaledVector(right,(u-.5)*2.29)
  o.quaternion.copy(cam);o.rotateZ(rain?-.23:e.a+t*4)
  const w=(rain?.024:dusty?.043:snow?.162:.065)*pulse(u)**.63*e.q
  o.scale.set(w,rain?w*3.41:w,w)
 }
 const paint=snow?pigment(g,brush.SnowCrystals_M,drops,()=>0xf2ffff,pose,{edge:0x7fd8f8,soft:.6}):
  batch(g,rain?dropShape():dusty?new T.DodecahedronGeometry():slashShape(4,.24),drops,(_,i)=>shade[1+i%3],pose)
 const shafts=sun?array(5,i=>({i,draw:ribbon(g,0xffbe29,0xffffbc,13,true)})):[]
 const thunder=arg==='Thunder'?array(3,i=>({lag:.084*i,draw:ribbon(g,0xffb530,0xfffdcb,14)})):[]
 const glow=halo(g,sun?0xffca31:shade[1])
 return t=>{
  const alpha=pulse(t)**.71
  for(const {i,draw} of shafts){
   draw(v=>ground.clone().addScaledVector(right,(i-2)*.47+.56*v+.19*t)
    .addScaledVector(up,2.41*v),.094,right,.226*alpha)
  }
  for(const {draw,lag} of thunder){
   const v=span(t,.19+lag,.55+lag)
   draw(u=>ground.clone().addScaledVector(up,1.69*(1-u)).addScaledVector(right,(lag-.083)*12+.147*Math.sin(u*38+v*6)),
    .044,right,pulse(v))
  }
  if(!sun)clouds(t,alpha*.8)
  paint(t,alpha)
  glow(ground,3.1,(sun?.33:.11)*alpha)
  illuminate(ground.clone().add(V(0,1.23,0)),shade[2],alpha*(sun?.91:.64),3.6)
 }
}
