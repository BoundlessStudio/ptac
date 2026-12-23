import * as T from 'three'
import {V,arc,TAU,PI,span,ease,pulse,sat,ribbon,batch,slashShape} from './fx-parts.js'
import {pigment,brush,plume,paint} from './fx-paint.js'
import {dust} from './fx-impact.js'

const sandstone=[0x94745e,0xb7906d,0x7a6259,0xca9d77,0xa08a71]
const steel=[0x63819c,0x8297ad,0x97b1c4,0xb8c4cb]
function boulder(){
 const geo=new T.DodecahedronGeometry(.96)
 const p=geo.attributes.position,colors=[]
 for(let i=0;i<p.count;i++){
  const x=p.getX(i),y=p.getY(i),z=p.getZ(i)
  const k=1+.19*Math.cos(x*2.2+z*3.6+y)
  p.setXYZ(i,x*k,Math.max(-.78,y)*.91,z*k*.95)
  const shade=.84+.13*y+.053*Math.cos((x+z)*5)
  colors.push(shade,shade,shade)
 }
 geo.setAttribute('color',new T.Float32BufferAttribute(colors,3))
 geo.computeVertexNormals()
 return geo
}
function solid(){
 return new T.MeshStandardMaterial({roughness:.84,flatShading:true,vertexColors:true})
}
const nearTarget=(pts,ground)=>[...pts].sort((a,b)=>a.distanceToSquared(ground)-b.distanceToSquared(ground))

// The travelling mound follows the same eased trip as the visible
// partner. Disturb the surface of a river with spray instead of stones.
function burrow(c,from){
 const {g,ground,side,cam,r,floor,wetAt}=c
 const count=Math.min(16,Math.max(4,Math.ceil(from.distanceTo(ground)*3.5)))
 const trail=Array.from({length:count},(_,i)=>{
  const k=i/(count-1),p=from.clone().lerp(ground,k*k*(3-2*k))
  p.y=floor(p,p.y)
  return {i,p,lag:.67*k,wet:wetAt(p),w:r()*.4+.76}
 })
 const clods=trail.filter(o=>!o.wet)
 const ridge=batch(g,boulder(),clods,(e,i)=>sandstone[i%sandstone.length],(o,e,t)=>{
  const u=span(t,e.lag,e.lag+.33),w=pulse(u)**.62*e.w
  o.position.copy(e.p).addScaledVector(side,.057*Math.sin(e.i*5))
  o.rotation.set(0,e.i*2.4,u-.6)
  o.scale.set(.225*w,.167*w,.22*w)
 },solid())
 const wisps=[false,true].map(wet=>pigment(g,wet?brush.Splash:brush.Smoke,trail.filter(e=>e.wet===wet),
  ()=>wet?0xeeffff:0xffdeac,(o,e,t)=>{
   const u=span(t,e.lag,e.lag+.33)
   o.position.copy(e.p).addScaledVector(side,(e.i%2?1:-1)*u*.22)
   o.position.y+=u*.31
   o.quaternion.copy(cam);o.rotateZ(e.i+u)
   o.scale.setScalar(.64*e.w*pulse(u)**.59)
  },{edge:wet?0x42bcee:0x97704a,tiles:2,soft:.51}))
 return j=>{ridge(j);for(const draw of wisps)draw(j,.78)}
}

export function earth(c){
 const {g,r,s,d,ground,pts,ahead,side,name,style,el,cam,actor}=c
 const slide=name==='Rock Slide',meteor=name==='Smack Down'
 const thrown=style==='stone'&&!meteor,wall=style==='rock',fault=style==='breach'
 const quartz=name==='Ancient Power',tomb=name==='Rock Tomb'
 const furrow=name==='Fault line',shake=name==='Earthquake',doze=name==='Bulldoze'
 // A fissure starts at the user. Quakes propagate out from the impact.
 const delay=p=>Math.min(.36,furrow?p.distanceTo(s)*.073:p.distanceTo(ground)*.102)
 const colors=el==='Steel'?steel:sandstone
 const cells=nearTarget(pts,ground)
 const terrain=dust(c,ground,wall?.54:.83,c.wet)
 const wet=cells.filter(c.wetAt),dry=cells.filter(p=>!c.wetAt(p))
 const ripples=wet.map(p=>({p,draw:ribbon(g,0x37bdd6,0xc9ffff,31),lag:Math.min(.3,p.distanceTo(ground)*.102)}))
 const splashes=wet.length?pigment(g,brush.Splash,wet.flatMap(p=>[0,1,2,3].map(i=>({p,i,a:r()*TAU,lag:r()*.18}))),
  (_,i)=>i%2?0xcaffff:0xf8ffff,(o,e,t)=>{
   const u=span(t,e.lag,1)
   o.position.copy(e.p).add(arc(u*.3,.11+.21*pulse(u),e.a))
   o.quaternion.copy(cam);o.rotateZ(e.a*.28-.8)
   o.scale.setScalar((.62+.041*e.i)*pulse(u))
  },{tiles:2,soft:.23,edge:0x57d9fa}):null
 const pieces=dry.flatMap((p,i)=>Array.from({length:wall?5:cells.length>6?3:4},(_,k)=>{
  const angle=k*2.4+.32*r()+i
  const reach=.21+r()*.19
  const pos=p.clone().add(arc(reach,-.072,angle))
  const lag=delay(p)+r()*.057
  return {pos,angle,lag,size:(.4+r()*.65)*(i?.75:1)}
 }))
 const heave=batch(g,boulder(),pieces,(_,i)=>colors[i%colors.length],(o,e,t)=>{
  const x=span(t,e.lag,1)
  const rise=ease(x*3)*(1-span(x,.26,.91)**1.5)
  const w=e.size*rise
  o.position.copy(e.pos);o.position.y+=w*(wall?.34:shake?.23:.115)
  if(doze)o.position.add(arc(.19*rise,0,e.angle))
  o.rotation.set(.37*Math.sin(e.angle)*rise,e.angle,-.26*rise)
  o.scale.set(w*(wall?.29:.187),w*(quartz?.19:wall?.68:fault?.285:.18),w*.155)
 },solid())
 const spires=quartz?batch(g,crystal([0x50468a,0xa076de,0xf7b2d7,0xfff4ce]),[0,1,2,3,4],()=>0xffffff,(o,i,t)=>{
  const u=span(t,.035*i,1),a=i*2.4
  const size=ease(u*3.9)*(1-span(u,.47,.98)**1.52)*(i?.55+.23*Math.cos(i*2.8):1.04)
  o.position.copy(ground).add(arc(i?.23:.04,.025,a))
  o.rotation.set(.06,-a,-(i?.46:.12),'YXZ')
  o.scale.set(size*.166,size,size*.166)
 },new T.MeshStandardMaterial({vertexColors:true,flatShading:true,roughness:.23,emissive:0x281237})):null
 const gravel=batch(g,boulder(),pieces,(_,i)=>colors[(i+2)%colors.length],(o,e,t)=>{
  const u=span(t,e.lag,.8+e.lag*.55),k=e.size
  o.position.copy(e.pos).add(arc(u*.29*k,.069+4*(1-u)*u*k*(fault?.69:.46),e.angle))
  o.rotation.set(e.angle+u*5,u*8,-u*3)
  o.scale.setScalar(.074*pulse(u)**.46*k)
 },solid())
 const dustCloud=pigment(g,brush.Smoke,pieces,(_,i)=>i%2?0xeac6a2:0xf6dbb2,(o,e,t)=>{
  const u=span(t,e.lag,1)
  o.position.copy(e.pos).add(arc(u*.41,u*e.size*.44+.06,e.angle))
  o.quaternion.copy(cam);o.rotateZ(e.angle+u)
  o.scale.setScalar((.53+.76*u)*e.size*pulse(u)**.67)
 },{tiles:2,soft:.85,edge:0x846046,order:8})
 const cracks=fault?dry.flatMap((p,i)=>[0,1].map(k=>{
  const angle=furrow?Math.atan2(ahead.z,ahead.x)+PI*k:i*1.61+k*2.94
  const points=Array.from({length:9},(_,j)=>{
   const v=j/8
   return p.clone().add(arc(v*(.38+.19*r()),-.038,angle+.46*Math.sin(j*4.2)))
  })
  return {points,lag:delay(p),cross:arc(1,0,angle+PI/2),
   draw:ribbon(g,0x8d623c,0x40262a,8)}
 })):[]
 const salvo=slide?cells:thrown||meteor?Array.from({length:name==='Rock Tomb'?7:1},()=>ground):[]
 const missiles=salvo.map((p,i)=>({
  p,i,a:r()*TAU,size:(i?.22*r()+.137:meteor?.46:slide?.327:.228)*(name==='Rock Tomb'?.53:1),
  lag:i?.08*r()+.071:0,travel:r(),where:V(),scaled:0
 }))
 const rocks=batch(g,boulder(),missiles,(_,i)=>meteor?0xab5842:colors[i%colors.length],(o,e,t)=>{
  const v=span(t,e.lag,c.impact+e.lag*.72)
  const q=ease(v*3)*(1-span(t,c.impact+e.lag*.72,c.impact+e.lag*.72+.089))
  if(thrown){
   o.position.lerpVectors(s,d,v).addScaledVector(side,e.i?pulse(v)*.43*Math.cos(e.a):0)
   o.position.y+=(.45+.42*e.travel)*pulse(v)
  }else{
   o.position.copy(e.p).addScaledVector(ahead,(v-1)*(meteor?1.39:.42))
   o.position.y+=(1-v*v)*(2.3+.63*e.travel)+.21
  }
  o.rotation.set(v*3.6,e.a+v*2.12,v*4)
  o.scale.setScalar(q*e.size)
  e.where.copy(o.position);e.scaled=q*e.size
 },solid())
 const shadows=batch(g,new T.CircleGeometry(1,14),missiles,()=>0x442f26,(o,e)=>{
  o.position.copy(e.p);o.position.y-=.017
  o.rotation.set(-PI*.5,0,0);o.scale.setScalar(e.scaled*1.1)
 })
 const origin=(actor?.root.position||s).clone()
 const tunnel=name==='Dig'?burrow(c,origin):null
 const path=fault?dust(c,origin,.61,c.wetAt(origin)):null
 const streaks=meteor?[-1,0,1].map(i=>({i,draw:ribbon(g,0x56362c,0xffdf8a,13)})):[]
 const ridge=tomb?batch(g,boulder(),Array.from({length:7},(_,i)=>i),i=>colors[i%colors.length],(o,i,j)=>{
  const k=ease(j*5)*(1-span(j,.56,.99))
  o.position.copy(ground).add(arc(.48,k*.21,TAU*i/7))
  o.rotation.set(-.32,PI+TAU*i/7,.16)
  o.scale.set(.24*k,.43*k,.21*k)
 },solid()):null
 const shock=shake||doze?[0,1].map(()=>ribbon(g,0x543122,0xf9c77c,48)):[]
 return (t,x,j)=>{
  const reach=fault?span(t,.28,1):j
  path?.(x,pulse(x)*.82);tunnel?.(j)
  rocks(t);shadows(t,.38*pulse(x))
  ridge?.(j)
  for(const {i,draw} of streaks){
   const m=missiles[0]
   draw(u=>{
    const p=m.where.clone().addScaledVector(ahead,-.66*u).addScaledVector(side,m.scaled*i*.69)
    p.y+=1.43*u
    return p
   },.071,side,pulse(x))
  }
  for(const [i,line] of shock.entries()){
   const v=span(t,.18+i*.13,.77+i*.13)
   line(u=>{
    const p=ground.clone().add(arc((shake?2.16:1.11)*ease(v),.04,TAU*u))
    p.y=c.floor(p,p.y)+.037
    return p
   },.076,u=>arc(1,0,TAU*u),.89*pulse(v))
  }
  cracks.forEach(({draw,points,cross,lag})=>{
   const u=span(reach,lag,1)
   draw(k=>points[Math.round(k*8)],v=>.047*pulse(u)**.59*(1-v*.9),cross,pulse(u)**.41)
  })
  for(const {p,draw,lag} of ripples){
   const v=span(reach,lag,1)
   draw(k=>p.clone().add(arc(.17+.39*ease(v),.015,k*TAU)),.039,k=>arc(1,0,TAU*k),pulse(v)*.87)
  }
  splashes?.(reach,pulse(reach))
  heave(reach);gravel(reach);spires?.(reach)
  dustCloud(reach,.61*pulse(reach))
  terrain(j,.68*pulse(j))
  if(!meteor)c.illuminate(d,quartz?0xfea5ff:0xffb54b,(quartz?.82:.26)*pulse(j*1.67))
 }
}


// A hexagonal prism with a pitched crown. Separate side faces keep a sharp
// outline at the battle camera's usual distance.
function crystal(palette=[0x2288c6,0x43adf0,0x98edff,0xf8fff9]){
 const geo=new T.BufferGeometry(),p=[],colors=[],uv=[]
 function point(i,level){
  const a=i*TAU/6,r=[.71,1,.8,0][level]
  const pt=arc(r,[0,.19,.74+.08*Math.cos(a),1][level],a)
  const tint=new T.Color(palette[level])
   .multiplyScalar(.92+.22*Math.cos(a))
  p.push(...pt.toArray());colors.push(...tint.toArray());uv.push(i%2,level/3)
 }
 for(let i=0;i<6;i++)for(let h=0;h<3;h++){
  point(i,h);point(i,h+1);point(i+1,h)
  if(h!==2){point(i+1,h);point(i,h+1);point(i+1,h+1)}
 }
 geo.setAttribute('position',new T.Float32BufferAttribute(p,3))
 geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
 geo.setAttribute('color',new T.Float32BufferAttribute(colors,3))
 geo.computeVertexNormals()
 return geo
}
const iceFinish=()=>new T.MeshStandardMaterial({vertexColors:true,roughness:.29,emissive:0x12334c,flatShading:true})

export function freeze(c){
 const {g,ground,pts,cam,r,style,name,d,illuminate}=c
 const ramp=name==='Ice Beam',big=name==='Blizzard'
 const frost=nearTarget(pts,ground).flatMap((p,i)=>Array.from({length:ramp?6:pts.length>5?2:4},(_,k)=>{
  const a=k*2.44+i*1.43
  const offset=arc(.24+r()*.15,-.072,a)
  const size=(i?.44+r()*.32:.55+r()*.53)*(ramp?1.41:1)
  return {p:p.clone().add(offset),size,a,lag:Math.min(.31,p.distanceTo(ground)*.079)+.115*r()}
 }))
 const shards=batch(g,crystal(),frost,(_,i)=>i%2?0xffffff:0xb4faff,(o,e,t)=>{
  const v=span(t,e.lag,1)
  const h=e.size*ease(v*3.9)*(1-span(v,.48,.98)**1.52)
  o.position.copy(e.p)
  o.rotation.set(.08,-e.a,-(ramp?.16:.34+Math.sin(e.a)*.19),'YXZ')
  o.scale.set(h*.123,h*(ramp?.86:.71),h*.123)
 },iceFinish())
 const glints=batch(g,slashShape(4,.21),frost,()=>0xf4ffff,(o,e,t)=>{
  const u=span(t,e.lag,.86+e.lag*.54)
  o.position.copy(e.p).add(arc(.111+u*.27,(ramp?.68:.33)*e.size+u*.58,e.a))
  o.quaternion.copy(cam);o.rotateZ(u*1.9+e.a)
  o.scale.setScalar(.078*pulse(u))
 })
 const crystals=pigment(g,brush.SnowCrystals_M,frost,()=>0xf1ffff,(o,e,t)=>{
  const u=span(t,e.lag,.88+e.lag*.43)
  o.position.copy(e.p).add(arc(.51*ease(u),.21+e.size*u,e.a+1.4*u))
  o.quaternion.copy(cam);o.rotateZ(e.a+t*2.96)
  o.scale.setScalar((big?.23:.15)*pulse(u)**.6)
 },{edge:0x43c8ff,soft:.51})
 const mist=pigment(g,brush.Fog001,frost,()=>0xccffff,(o,e,t)=>{
  const u=span(t,e.lag,1)
  o.position.copy(e.p);o.position.y+=.16+u*.19
  o.quaternion.copy(cam);o.rotateZ(e.a-u)
  const w=(.42+u)*pulse(u)**.48
  o.scale.set(w,w*.62,1)
 },{edge:0x6caef9,order:8,soft:.91})
 return j=>{
  shards(j);glints(j);crystals(j);mist(j,.51*pulse(j))
  if(style==='frost')illuminate(d,0x54dafa,.87*pulse(j))
 }
}

export function frost(c){
 const {g,d,s,side,up,r,name,cam,pts}=c
 const storm=name==='Blizzard'
 const shower=pigment(g,brush.SnowCrystals_M,Array.from({length:storm?37:12},(_,i)=>({
  k:r(),a:r()*TAU,p:pts[i%pts.length],lag:r()*.415
 })),(_,i)=>i%2?0xfcffff:0xbeffff,(o,e,t)=>{
  const u=span(t,e.lag,.63+e.lag*.86)
  o.position.lerpVectors(s,e.p,ease(u))
  o.position.y+=.16+.48*e.k
  o.position.add(arc(.27+.53*pulse(u),.46*Math.sin(e.a+3*u),e.a+4*u))
  o.quaternion.copy(cam);o.rotateZ(e.a+t*4)
  o.scale.setScalar((.095+e.k*.13)*pulse(u))
 },{edge:0x349ddd,soft:.69})
 const count=storm?6:3
 const streaks=Array.from({length:count},(_,i)=>({
  path:plume(g,paint([0x0c74bd,0x68d6ff,0xb6feff,0xffffff],`
   float fleck=dab(${brush.icicle2}.,fract(vec2(st.x*2.-phase,st.y*4.)));
   col=paint(.16+fleck*.37+.38*lit+.24*face);
  `),12,6),
  point:i?pts[i%pts.length].clone().add(V(0,.43,0)):d,lag:i*.041
 }))
 return (t,x,j)=>{
  shower(t,.94)
  for(const {path,point,lag} of streaks){
   const u=span(t,lag,.41+lag*.55),a=pulse(u)**.43
   path(t,a,f=>{
    const v=sat(u-(1-f)*.26)
    const p=s.clone().lerp(point,v)
    p.addScaledVector(up,pulse(v)*(.35+lag))
    return p.addScaledVector(side,pulse(v)*Math.sin(9*v+lag*32)*.21)
   },f=>.083*a*pulse(f)**.53)
  }
 }
}
