import * as T from 'three'
import {V,arc,sat,pulse,ease,span,PI,TAU,ribbon,mesh,batch,slashShape} from './fx-parts.js'
import {paint,plume,halo,expose,brush,pigment} from './fx-paint.js'
import {follow} from './fx-path.js'
import {Attack1} from './skill-paths.js'
import {river} from './fx-water.js'

const poison=[0x501971,0x9633b2,0xf171e2,0xffcfef]
const gold=[0xc87718,0xffb413,0xffe977,0xfffece]
const fairy=[0x954498,0xff78ad,0xffcada,0xfff9e3]
const iron=[0x33618d,0x73a6bc,0xc2eff4,0xfffbee]
const array=(n,fn)=>Array.from({length:n},(_,i)=>fn(i))

export function cutStar(colors){
 const geo=new T.BufferGeometry(),pos=[],hue=[]
 // Raised centres with two bevels catch sunlight while the stars spin.
 const point=(i,side,outer)=>{
  const a=i*PI/5
  const w=i%2?.48:1
  const k=outer?w:w*.81
  pos.push(k*Math.cos(a),k*Math.sin(a),side*(outer?.029:.144))
  const shade=new T.Color(colors[outer?0:i%2?1:2])
  hue.push(...shade.toArray())
 }
 for(let i=0;i<10;i++)for(const sign of [1,-1]){
  pos.push(0,0,.46*sign);hue.push(...new T.Color(colors[3]).toArray())
  point(i,sign,false);point(i+1,sign,false)
  point(i,sign,true);point(i+1,sign,true);point(i,sign,false)
  point(i,sign,false);point(i+1,sign,false);point(i+1,sign,true)
 }
 geo.setAttribute('position',new T.Float32BufferAttribute(pos,3))
 geo.setAttribute('color',new T.Float32BufferAttribute(hue,3))
 geo.computeVertexNormals()
 return geo
}
// A crescent opens over the target. After impact a few small stars
// carry the stolen light back to the caster along the board.
function moonbeam(c){
 const {g,d,s,cam,eye,side,illuminate}=c
 const colors=[0xc7a0e9,0xffd49d,0xfff5b9,0xfffeef]
 const shape=new T.Shape()
 shape.moveTo(.65, .86)
 shape.bezierCurveTo(-1.35,1.68,-1.54,-1.57,.68,-.85)
 shape.bezierCurveTo(-.44,-.76,-.34,.61,.65,.86)
 const moon=mesh(g,new T.ExtrudeGeometry(shape,{depth:.13,bevelThickness:.04,bevelSize:.057,bevelSegments:2,curveSegments:14}),
  new T.MeshStandardMaterial({color:0xffdf73,emissive:0xa96a23,roughness:.5,transparent:true,depthWrite:false}))
 const glow=halo(g,colors[1])
 const beam=plume(g,paint(colors,`
  col=paint(face*.67+.19*sin(phase*7.+n.x*3.));
  alpha*=.72*face*smoothstep(.01,.21,st.x);
 `),18,12)
 const sparks=batch(g,slashShape(4,.19),array(14,i=>({i,a:i*2.41})),(_,i)=>colors[1+i%3],(o,e,t)=>{
  const u=span(t,.012*e.i,.82+.011*e.i)
  o.position.copy(d).add(arc(.29+.23*ease(u),.95*(1-u)+.13*Math.cos(e.a),e.a+u))
  o.quaternion.copy(cam);o.rotateZ(.12+u)
  o.scale.setScalar(.108*pulse(u))
 })
 const echoes=batch(g,cutStar(colors),[0,1,2,3],()=>0xffffff,(o,i,j)=>{
  const h=span(j,.061*i,.8+.066*i)
  o.position.lerpVectors(d,s,h).addScaledVector(side,.29*pulse(h)*Math.cos(i*2.41))
  o.position.y+=.32*pulse(h)
  o.quaternion.copy(cam);o.rotateZ(3*h+i)
  o.scale.setScalar(.104*pulse(h)**.57)
 },new T.MeshBasicMaterial({side:T.DoubleSide,vertexColors:true}))
 return (t,x,j)=>{
  const alpha=ease(1.8*x)*(1-span(j,0,.43))
  moon.position.copy(d).addScaledVector(eye,.16)
  moon.position.y+=.94+.18*alpha
  moon.quaternion.copy(cam);moon.rotateZ(.26+.76*ease(x))
  moon.material.opacity=alpha;moon.scale.setScalar(.28*alpha)
  glow(moon.position,1.47,.68*alpha)
  beam(t,alpha*ease(x*1.62),k=>moon.position.clone().lerp(d,k*ease(x)),k=>(.077+.23*k)*alpha)
  sparks(t);echoes(j)
  illuminate(d,colors[2],alpha*(.18+.87*x))
 }
}

export function stars(c){
 if(c.name==='Moonbeam')return moonbeam(c)
 const {g,pts,s,d,r,name,el,cam,side,up,illuminate}=c
 const falling=name==='Starfall'||name==='Astral storm',single=name==='Iron star'
 const colors=single?iron:el==='Normal'?gold:fairy
 const tracks=array(single?1:falling?Math.min(14,pts.length+2):7,i=>({
  q:i%3&&pts[i%pts.length]?pts[i%pts.length].clone().add(V(0,.36,0)):d,
  i,k:r(),delay:i?Math.min(i*.039,.24):0,
  tail:ribbon(g,colors[1],colors[3],16)
 }))
 const path=(e,u)=>{
  if(falling)return e.q.clone().add(V(.51,2.16+e.k,.3).multiplyScalar(1-u*u))
  const p=s.clone().lerp(e.q,u)
  const a=e.i*2.4
  p.addScaledVector(side,.49*pulse(u)*Math.cos(a+u))
  p.y+=pulse(u)*(.26+.41*Math.sin(a+u))
  return p
 }
 const focus=V()
 const draw=batch(g,cutStar(colors),tracks,()=>0xffffff,(o,e,t)=>{
  const u=span(t,e.delay,.41+e.delay*.88)
  const k=ease(5*u)*(1-span(u,.77,1))
  o.position.copy(path(e,u))
  if(!e.i)focus.copy(o.position)
  o.quaternion.copy(cam);o.rotateZ(e.i+u*6);o.rotateY(.61*Math.sin(e.i+t*12))
  o.scale.setScalar(k*(single?.263:.119+.072*e.k))
  e.tail(f=>path(e,sat(u-(1-f)*.32)),.031,up,k*.77)
 },new T.MeshBasicMaterial({side:T.DoubleSide,vertexColors:true}))
 const sparkle=batch(g,slashShape(5,.5),Attack1,(_,i)=>colors[1+i%3],(o,row,t,i)=>{
  const u=follow(row,t,o.position)
  o.position.multiplyScalar(.32).add(d)
  o.quaternion.copy(cam);o.rotateZ(i+u*3.3)
  o.scale.setScalar(.094*pulse(u)**.62)
 })
 return (t,x,j)=>{
  draw(t);sparkle(j)
  illuminate(focus,colors[2],.65*pulse(x)+.66*pulse(j))
 }
}

export function pearl(g,colors){
 return mesh(g,new T.SphereGeometry(1,22,14),paint(colors,`
  float edge=1.-face;
  float sheen=dab(${brush.Foam001}.,n.xy*.49+.5);
  float sparkle=smoothstep(.92,.966,lit);
  col=mix(ink,light,.51+.36*n.y);
  col=mix(col,vec3(.88,.52,.97),.43*max(-n.y,0.));
  col=mix(col,tip,clamp(sheen+edge*.67+sparkle,0.,1.));
  alpha*=.21+.71*edge+.51*sheen+.72*sparkle;
 `))
}

export function bubbles(c){
 const {g,s,d,r,name,side,el,cam}=c
 const beam=name==='Bubble Beam',colors=el==='Fairy'?fairy:river
 const spheres=array(beam?14:8,i=>({
  mesh:pearl(g,colors),lag:i*(beam?.017:.029),a:i*2.4,
  size:(beam?.094:.11)+r()*(beam?.077:.1)
 }))
 const pop=batch(g,slashShape(4,.22),array(16,i=>({a:i*2.4,h:r(),lag:r()*.32})),(_,i)=>colors[i%3+1],(o,e,t)=>{
  const u=span(t,e.lag,.7+e.lag*.88)
  o.position.copy(d).add(arc(.14+ease(u)*.49,.12+.68*e.h*u,e.a))
  o.quaternion.copy(cam);o.rotateZ(e.a+u*2)
  o.scale.setScalar(.075*pulse(u))
 })
 const flash=halo(g,colors[2])
 return (t,x,j)=>{
  for(const {mesh:m,lag,a,size} of spheres){
   const v=span(t,lag,.41+lag)
   const q=ease(v*4)*(1-span(v,.87,1))
   m.position.lerpVectors(s,d,v).addScaledVector(side,(beam?.24:.41)*Math.cos(a+v*2)*pulse(v))
   m.position.y+=pulse(v)*((beam?.17:.42)+.27*Math.sin(a+v*3))
   m.scale.setScalar(q*size)
   expose(m,t,q)
  }
  pop(j);flash(d,1.14,.4*pulse(j))
 }
}

function glob(g){
 const geometry=new T.IcosahedronGeometry(1,2)
 const p=geometry.attributes.position
 for(let i=0;i<p.count;i++){
  const v=V().fromBufferAttribute(p,i)
  v.multiplyScalar(1+.14*Math.sin(v.y*6)*Math.cos(v.x*7+v.z))
  p.setXYZ(i,v.x,v.y,v.z)
 }
 geometry.computeVertexNormals()
 return mesh(g,geometry,paint(poison,`
  float goo=noise2(vec2(n.x*3.+phase*2.,n.y*3.-phase*4.));
  float sheen=smoothstep(.81,.95,lit+.16*goo);
  col=paint(.32+.29*lit+.16*goo-.34*(1.-face));
  col=mix(col,tip,.86*sheen);
 `))
}
export function venom(c){
 const {g,pts,s,d,r,side,cam,name,illuminate}=c
 const rain=name==='Toxic rain',bomb=name==='Sludge Bomb',mist=name==='Caustic mist'
 const beads=array(rain?Math.min(15,pts.length+2):bomb?8:5,i=>({
  q:i&&rain?pts[i%pts.length].clone().add(V(0,.23,0)):d,i,m:glob(g),a:i*2.4,
  w:!i&&bomb?.278:.068+.067*r(),lag:i?r()*.169:0
 }))
 const gas=pigment(g,brush.Smoke,pts.flatMap(p=>array(6,i=>({p,a:i*2.4,k:r(),lag:r()*.21}))),
  (_,i)=>i%2?0xb765d9:0xd487d2,(o,e,t)=>{
   const u=span(t,e.lag,.79+e.lag)
   o.position.copy(e.p).add(arc(.16+.23*u,.09+u*e.k*.58,e.a+.71*u))
   o.quaternion.copy(cam);o.rotateZ(e.a+u)
   o.scale.setScalar((.48+u*.47)*pulse(u)**.51)
  },{tiles:2,edge:0x622981,soft:.69})
 const drops=batch(g,new T.SphereGeometry(1,10,8),pts.flatMap(p=>array(4,i=>({p,i,a:i*2.4,h:r()}))),
  (_,i)=>i%2?0xb753d8:0xff86d9,(o,e,t)=>{
   const u=span(t,e.i*.065,.83+.04*e.i)
   o.position.copy(e.p).add(arc(.15+.32*ease(u),(.32+e.h*.48)*pulse(u),e.a))
   o.scale.setScalar(.062*pulse(u)**.43)
  },true)
 return (t,x,j)=>{
  for(const {m,i,w,a,lag,q} of beads){
   const v=span(t,lag,c.impact+lag*.71)
   const k=ease(v*4)*(1-span(v,.86,1))
   if(rain)m.position.copy(q).add(V(.37,2.1,.18).multiplyScalar(1-v*v))
   else{
    m.position.lerpVectors(s,q,v)
    m.position.addScaledVector(side,pulse(v)*(i?Math.sin(a+v*4)*.34:0))
    m.position.y+=pulse(v)*((bomb?.64:.29)+(i?.22*Math.sin(a+2*v):0))
   }
   m.rotation.set(i+v*3.5,v*4,0)
   m.scale.set(k*w,k*w*(rain?1.83:1+.1*Math.sin(16*t)),k*w)
   expose(m,t,k)
  }
  gas(mist?span(t,.21,1):j,.77)
  drops(j);illuminate(beads[0].m.position,0xdd59ef,.58*pulse(x)+.51*pulse(j))
 }
}


function bone(c){
 const {s,d,g,side,eye,cam}=c
 const baton=new T.Group()
 g.add(baton)
 const mat=new T.MeshStandardMaterial({color:0xffedbd,roughness:.64})
 mesh(baton,new T.CylinderGeometry(.046,.046,.43,9),mat)
 for(const end of [-1,1])for(const sign of [-1,1]){
  const tip=mesh(baton,new T.SphereGeometry(.074,11,9),mat)
  tip.position.set(.044*sign,end*.224,0)
 }
 const wake=ribbon(g,0xb57337,0xfff0b7,23)
 const path=(u,returning)=>{
  const k=returning?1-u:u
  const p=s.clone().lerp(d,k)
  p.y+=pulse(k)*(returning?.16:.41)
  return p.addScaledVector(side,(returning?-.41:.36)*pulse(k)).addScaledVector(eye,.21*k)
 }
 return (t,x,j)=>{
  const returning=j>0,u=returning?j:x
  baton.position.copy(path(u,returning))
  baton.quaternion.copy(cam);baton.rotateZ(t*18)
  baton.scale.setScalar(ease(t*9)*(1-span(j,.74,1)))
  wake(v=>path(sat(u-v*.33),returning),.037,c.up,pulse(u)**.68)
 }
}
export function thorn(c){
 if(c.name==='Bonemerang')return bone(c)
 const {g,d,s,r,side,up,el,name,pts}=c
 const toxic=el==='Poison',stone=el==='Rock'
 const palette=toxic?poison:stone?[0x503c31,0x997b65,0xe9c581,0xfdf7cd]:iron
 const strikes=array(name==='Shrapnel'?Math.max(5,pts.length):name==='Poison Sting'?3:1,i=>({
  i,k:r()*.4+.73,
  dest:i&&name==='Shrapnel'?pts[i%pts.length].clone().add(V(0,.31,0)):d,
  line:plume(g,paint(palette,`
   col=paint(.24+.42*lit+.16*face+.23*st.x);col+=tip*.12;
  `),11,6),
  tail:ribbon(g,palette[1],palette[3],16)
 }))
 return (t,x,j)=>{
  for(const {i,k,dest,line,tail} of strikes){
   const lag=i*.047
   const u=span(t,lag,.32+lag*.88)
   const point=v=>{
    const q=s.clone().lerp(dest,v)
    q.y+=pulse(v)*(stone?.23:.06+.134*Math.sin(i*2.4))
    return q.addScaledVector(side,pulse(v)*.18*Math.sin(i*1.88))
   }
   const life=pulse(u)**.5
   line(t,life**.37,v=>point(sat(u-.146*(1-v)*k)),v=>k*(stone?.138:.088)*pulse(v)**.45*(1-v*.68))
   tail(v=>point(sat(u-(1-v)*.41)),.044*k,up,life*.81)
  }
 }
}

// Wrap and Lick both stay connected to their user. The tongue reaches from
// the mouth, while a binding coil winds around the actual target footprint.
export function lash(c){
 const {g,s,d,ground,actor,ahead,eye,height,name}=c
 const tongue=name==='Lick',snake=[23,24].includes(actor?.model)
 const shades=tongue?[0xb13669,0xec5980,0xff9fad,0xffddd0]:
  snake?[0x513481,0x9467b0,0xdf9fd3,0xf4ce8a]:[0x71572d,0xc59b52,0xf5cd6f,0xffefa2]
 const coil=plume(g,paint(shades,`
  float k=.24+.41*lit+.22*face;
  col=paint(k);
  col=mix(col,tip,.54*smoothstep(.90,.97,lit));
 `),tongue?22:58,11)
 const end=V()
 return (t,x,j)=>{
  const u=x*(1-span(j,tongue?.12:.27,.79))
  const k=ease(u*3)
  end.copy(d).addScaledVector(ahead,-.13).addScaledVector(eye,.19)
  if(tongue){
   end.y+=.16*pulse(j*2.36)
   coil(t,k,v=>{
    const a=v*u
    const p=s.clone().lerp(end,a)
    p.y-=.16*pulse(a)
    return p
   },v=>.114*k*(.74+.32*v)*(1-v**12)**.48,(_,a)=>.55+.41*Math.cos(a)**2)
  }else{
   const w=Math.max(.36,Math.min(.56,.51*height))+.06*(1-k)
   coil(t,k,v=>{
    const a=v*u
    const turn=Math.max(0,(a-.34)/.66)
    const angle=Math.atan2(-ahead.z,-ahead.x)+turn*TAU*2.11
    const p=ground.clone().add(arc(w,.14+turn*height*.59,angle))
    if(a<.34)p.lerp(s,1-a/.34)
    return p
   },v=>k*.075*(1-.31*v)*(1-v**14)**.6)
  }
 }
}

export function swarm(c){
 const {s,d,g,side,r,cam}=c
 const bugs=array(9,i=>({i,a:i*2.4,k:r()*.44+.58,lag:i*.027}))
 const pose=(o,e,t)=>{
  const u=span(t,e.lag,.78+e.lag)
  o.position.lerpVectors(s,d,ease(u*1.55))
  o.position.add(arc(.49*pulse(u)*e.k,.28*Math.cos(10*u+e.a),e.a+u*6.1))
  o.scale.setScalar(.064*e.k*pulse(u)**.52)
  o.quaternion.copy(cam);o.rotateZ(.4*Math.sin(e.a+t*8))
 }
 const bodies=batch(g,new T.IcosahedronGeometry(1,1),bugs,(_,i)=>i%3?0xf9b749:0x4a4162,pose,true)
 const wings=batch(g,new T.SphereGeometry(1,7,6),bugs.flatMap(e=>[{...e,f:1},{...e,f:-1}]),()=>0xfffee8,(o,e,t)=>{
  pose(o,e,t)
  const v=o.scale.x
  o.position.addScaledVector(side,e.f*v)
  o.position.y+=v*.67
  o.rotateZ(e.f*1.08);o.rotateX(1.39*Math.sin(e.i+t*46))
  o.scale.set(v*.64,v*1.49,v*.23)
 })
 return t=>{bodies(t);wings(t,.76)}
}


