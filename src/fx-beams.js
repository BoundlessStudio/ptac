import * as T from 'three'
import {V,arc,sat,span,ease,pulse,TAU,ribbon,batch,slashShape,dropShape,mesh} from './fx-parts.js'
import {paint,plume,halo,expose,brush,pigment} from './fx-paint.js'
import {leaves} from './fx-garden.js'

const ray=colors=>paint(colors,`
 float moving=dab(${brush.ShockWave4}.,vec2(fract(n.x*.32+n.y*.56+.5),fract(st.x-phase*3.)));
 float glint=.095*sin(41.*st.x-58.*phase)+.16*moving;
 float k=face*.78+glint+.11;
 col=paint(k)+tip*(.21*smoothstep(.81,.98,k));
 alpha*=.82+.18*face;
`)
export function beam(c){
 const {g,s,d,cam,r,name,eye,illuminate}=c
 const sun=name==='Solar Beam',ice=name==='Ice Beam',hyper=name==='Hyper Beam',steel=name==='Flash Cannon'
 const colors=sun?[0x58a528,0xa6e438,0xffe345,0xfffee1]:
  steel?c.palette:ice?[0x3c66d3,0x42b4ff,0x8cffff,0xf4ffff]:[0xc0294f,0xff6333,0xffbf4c,0xfff6d6]
 const shaft=plume(g,ray(colors),36,16)
 const flare=mesh(g,new T.SphereGeometry(1,22,16),ray(colors))
 const haloStart=halo(g,colors[2]),haloEnd=halo(g,colors[1]),shine=halo(g,colors[2],12)
 const along=V(),side=V(),up=V(),across=V()
 const point=(k,a=0,radius=0)=>s.clone().lerp(d,k)
  .addScaledVector(side,radius*Math.cos(a)).addScaledVector(up,radius*Math.sin(a))
 const pieces=Array.from({length:sun?16:24},(_,i)=>({a:TAU*r(),h:r(),w:.048+.069*r(),lag:i/78}))
 const particle=(o,e,t)=>{
  const p=span(t,e.lag*.57,.33+e.lag*.58)
  const a=e.a+p*(sun?1.7:ice?.3:5.3)
  const h=(1-p)*(.41+e.h*.62)
  o.position.copy(point(.02,a,h))
  if(sun)o.position.y+=.71*(1-p)
  if(ice)o.rotation.set(e.a,p*5,e.a+3*p)
  else {o.quaternion.copy(cam);o.rotateZ(a+2*p)}
  const w=e.w*pulse(p)
  o.scale.set(w,w*(ice?1.7:1),w)
 }
 const motes=sun?leaves(g,pieces,particle):batch(g,ice||steel?new T.OctahedronGeometry():slashShape(),pieces,(_,i)=>i%3?colors[2]:0xfffeee,particle)
 const shafts=Array.from({length:ice?5:4},(_,i)=>({
  a:i*2.4,off:r(),draw:ribbon(g,colors[1],colors[3],ice?14:27)
 }))
 const waves=hyper?[0,1,2].map(i=>({lag:i*.23,draw:ribbon(g,colors[1],0xfff5be,29)})):[]
 const rays=sun?Array.from({length:7},(_,i)=>({a:i*TAU/7,k:.42+r()*.53,draw:ribbon(g,colors[1],colors[3],12,true)})):[]
 const mist=ice?pigment(g,brush.Fog001,pieces,()=>0xebfeff,(o,e,t)=>{
  const v=span(t,.182+e.lag,.67+e.lag)
  o.position.copy(point(e.h,e.a,.29*v));o.position.y+=.25*v
  o.quaternion.copy(cam);o.rotateZ(e.a+.73*v)
  o.scale.setScalar(pulse(v)*(.22+e.h*.31))
 },{edge:colors[1],soft:.78}):null
 const facets=steel?Array.from({length:6},(_,i)=>({a:i*TAU/6,draw:ribbon(g,colors[0],colors[3],18)})):[]
 const width=steel?.127:ice?.108:sun?.138:.198
 return (t,x,j)=>{
  along.subVectors(d,s).normalize()
  if(!along.lengthSq())along.set(0,0,1)
  side.set(along.z,0,-along.x).normalize()
  if(!side.lengthSq())side.set(1,0,0)
  up.crossVectors(along,side)
  across.crossVectors(along,eye).normalize()
  if(!across.lengthSq())across.copy(side)
  const front=span(x,steel?.61:ice?.32:.53,1),tail=ease(span(j,.226,.74))
  const size=ease(x*1.77)*(1-span(j,.15,.68)),fly=span(front,0,.21)*(1-span(j,.29,.68))
  const focus=point(front),hit=pulse(j*1.47)
  flare.position.copy(s).addScaledVector(along,sun?0:width*.67)
  flare.scale.setScalar(width*(sun?1.66:1.04)*size)
  expose(flare,t,size)
  haloStart(s,1.67*size,.27*size*(1-tail))
  haloEnd(focus,1.37*size+hit*.54,.57*size)
  shine(focus,.8+hit*.74,.33*hit)
  const k=f=>tail+(front-tail)*f
  shaft(t,fly,f=>point(k(f)),u=>width*size*(.7+.31*u+.092*Math.sin(27*u-41*t)))
  for(const {draw,a,off} of shafts){
   draw(f=>{
    const dist=width*size*(1.11+(ice?.58*Math.sin(f*39+off*19):.38*pulse(f)))
    return point(k(f),a+(sun?.34:ice?.26:1.04)*Math.sin(t*10-f*4),dist)
   },f=>.022*size*pulse(f)*(.92+.45*Math.sin(f*13-t*29+off)),across,fly*.96)
  }
  for(const {draw,lag} of waves){
   const v=span(t,.217+.44*lag,.481+.64*lag)
   const u=sat(v*1.22)
   draw(f=>point(u,TAU*f,.22+v*.23),.039,f=>side.clone().multiplyScalar(Math.cos(f*TAU)).addScaledVector(up,Math.sin(f*TAU)),pulse(v)*.92)
  }
  for(const {draw,a,k} of rays){
   const ang=a+1.8*t,len=k*(.51+.46*size)
   draw(u=>s.clone().addScaledVector(c.right,len*u*Math.cos(ang)).addScaledVector(c.up,len*u*Math.sin(ang)),
    .024,c.up.clone().multiplyScalar(Math.cos(ang)).addScaledVector(c.right,-Math.sin(ang)),size*.86)
  }
  for(const {a,draw} of facets){
   const radial=c.right.clone().multiplyScalar(Math.cos(a)).addScaledVector(c.up,Math.sin(a))
   const center=point(front)
   const w=(.52+.39*hit)*(1-.5*front)
   draw(f=>center.clone().addScaledVector(radial,w*f).addScaledVector(eye,.14),
    f=>.085*(1-f)**2,c.up.clone().multiplyScalar(Math.cos(a)).addScaledVector(c.right,-Math.sin(a)),size)
  }
  motes(t);mist?.(t,.35*fly)
  illuminate(focus,colors[2],size*1.06+hit*.75)
 }
}


// A launch and a landing under the moving partner. Empty tiles in between
// are crossed in the air and never receive a hit or a water effect.
export function splash({g,s,d,r,pts,surface}){
 const end=pts[0]||d,start=s.clone()
 start.y=surface
 const rings=[start,end].map(()=>ribbon(g,0x27baf4,0xd7ffff,26))
 const drops=batch(g,dropShape(),Array.from({length:38},(_,i)=>({
  land:i%2,a:r()*TAU,k:r(),h:.18+r()*.44,lag:r()*.048
 })),(_,i)=>i%3?0x45dffc:0xfffefe,(o,e,t)=>{
  const p=span(t,(e.land?.72:.035)+e.lag,(e.land?.99:.4)+e.lag*.2)
  o.position.copy(e.land?end:start).add(arc(.16+(.37+.22*e.k)*p,4*p*(1-p)*e.h,e.a))
  o.rotation.set(Math.sin(e.a)*(p-.5),e.a,-Math.cos(e.a)*(p-.5))
  const w=(.035+e.k*.035)*pulse(p)
  o.scale.set(w,w*1.65,w)
 })
 return t=>{
  drops(t)
  rings.forEach((draw,i)=>{
   const p=i?span(t,.72,1):span(t,.04,.39)
   draw(k=>(i?end:start).clone().add(arc(.16+.43*ease(p),.012,k*TAU)),()=>.055*(1-p),k=>arc(1,0,k*TAU),pulse(p))
  })
 }
}
