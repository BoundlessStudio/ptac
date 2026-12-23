import * as T from 'three'
import {arc,V,TAU,PI,span,pulse,ease,ribbon,enamel,batch,dropShape} from './fx-parts.js'
import {halo,paint,plume,pigment,brush} from './fx-paint.js'
import {series,fragments} from './fx-trails.js'
import {leaves} from './fx-garden.js'

// Keep overhead cues clear of the face, including on short or airborne users.
function above({d,ground,height,eye},offset=0){
 const point=d.clone().addScaledVector(eye,.31)
 point.y=Math.max(point.y+.44,ground.y+height)+offset
 return point
}

export function dance(c){
 const {g,ground,cam,height,d,eye}=c
 const swords=c.name==='Swords Dance'
 const colors=swords?[0x375581,0x8fc5e2,0xe9fbff,0xffffff]:c.palette
 const paths=series(swords?4:2,i=>({
  a:i*(swords?PI/2:PI),trail:ribbon(g,colors[0],colors[2],38),
  crest:swords?null:enamel(g,new T.OctahedronGeometry(1,1),colors[0],colors[1],colors[2])
 }))
 const radius=Math.min(.93,.42+height*.22)
 const tip=(a,v)=>ground.clone().add(arc(radius*(1-.52*v**4),.19+v*(height*.71+.41),a+v*TAU))
 const point=(i,v)=>tip(paths[i].a,v)
 const blade=(geometry,color,size,y)=>batch(g,geometry,paths,()=>color,(o,e,t,i)=>{
  const v=span(t,.04,.89)
  o.position.copy(point(i,v));o.quaternion.copy(cam)
  const sign=Math.cos(e.a+v*TAU)
  o.rotateZ(sign*(.4-.64*v))
  o.translateY(y*pulse(t)**.46)
  o.scale.copy(size).multiplyScalar(pulse(t)**.46)
 },true)
 const parts=swords?[
  blade(new T.OctahedronGeometry(),0xd8f6ff,V(.066,.36,.053),.17),
  blade(new T.BoxGeometry(),0xffc442,V(.34,.073,.086),-.14),
  blade(new T.CylinderGeometry(.047,.04,.19,8),0x704837,V(1,1,1),-.24),
  blade(new T.OctahedronGeometry(),0xffcc47,V(.065,.069,.065),-.36)
 ]:[]
 const sparkle=fragments(c,{points:[above(c)],size:.061,flat:true,colors,count:9})
 return (t,x,j)=>{
  parts.forEach(draw=>draw(t))
  const k=pulse(t)**.54,v=span(t,.04,.89)
  for(const {a,trail,crest} of paths){
   const path=u=>tip(a,v*(.31+.69*u))
   trail(path,u=>k*(swords?.042:.097)*pulse(u)**.59,V(0,1,0),k)
   if(crest){
    crest.position.copy(path(1)).addScaledVector(eye,.05)
    crest.scale.set(.117*k,.104*k,.189*k)
    crest.lookAt(tip(a,v+.06))
   }
  }
  sparkle(j)
  c.illuminate(d,colors[1],.52*k)
 }
}

// Reflect presents interlocking tiles, Light Screen a thin double pane.
// Each protected square receives a small reflection at its own height.
export function screens(c){
 const {g,pts,cam,d,eye,right,up,height,name}=c
 const reflect=name==='Reflect'
 const colors=reflect?[0x773369,0xcd5ba4,0xffb6d2,0xfff5fb]:[0x623bad,0xad6bff,0xffb5fd,0xfffaff]
 const panels=batch(g,reflect?new T.CircleGeometry(1,6):new T.PlaneGeometry(1,1),
  series(reflect?7:2,i=>i),i=>colors[1+i%2],(o,i,t)=>{
   const v=ease(t*3)*(1-span(t,.73,1)),a=i*PI/3
   o.position.copy(d).addScaledVector(eye,.49+i*.021)
   if(reflect&&i)o.position.addScaledVector(right,.467*v*Math.sin(a)).addScaledVector(up,.467*v*Math.cos(a))
   if(!reflect)o.position.addScaledVector(right,(i-.5)*.25*v)
   o.quaternion.copy(cam);o.rotateY(-.43);o.rotateX(.21)
   const k=v*(reflect?.27:1.07)
   o.scale.set(k,k*(reflect?1:Math.max(1.17,height)),1)
  })
 const fringe=series(reflect?6:4,i=>({i,draw:ribbon(g,colors[0],colors[3],14)}))
 const glints=fragments(c,{points:pts,colors,size:.078,count:4,radius:.34,lift:.63,flat:true})
 return (t,x,j)=>{
  const k=ease(t*3)*(1-span(t,.73,1))
  panels(t,k*(reflect?.57:.34))
  for(const {i,draw} of fringe){
   const a=i*(reflect?PI/3:PI/2)+(reflect?0:PI/4)
   const point=a=>d.clone().addScaledVector(eye,.58).addScaledVector(right,.77*k*Math.cos(a))
    .addScaledVector(up,.81*k*Math.sin(a))
   draw(u=>point(a).lerp(point(a+(reflect?PI/3:PI/2)),u),.05,
    right.clone().multiplyScalar(Math.cos(a+.62)).addScaledVector(up,Math.sin(a+.62)),k)
  }
  glints(j)
 }
}

export function insight(c){
 const {g,cam,name,up,right,palette}=c
 const plot=name==='Nasty Plot',detect=name==='Detect'
 const mark=above(c,plot?.23:.16),shine=halo(g,palette[2])
 const cloud=plot?pigment(g,brush.Smoke,series(7,i=>i),i=>palette[i%2],(o,i,t)=>{
  o.position.copy(mark).add(arc(.25,.17*Math.sin(i),i*2.4+t))
  o.quaternion.copy(cam);o.rotateZ(i+t);o.scale.setScalar(.61*pulse(t)**.51)
 },{tiles:2,edge:palette[2],order:9,soft:.69}):null
 const arcs=series(detect?2:plot?3:1,i=>({i,draw:ribbon(g,palette[0],palette[3],34)}))
 const dot=enamel(g,new T.SphereGeometry(1,14,10),palette[0],palette[1],palette[3])
 return (t,x,j)=>{
  const k=pulse(t)**.52
  const center=mark.clone().addScaledVector(up,.15*k)
  cloud?.(t,k*.63)
  for(const {i,draw} of arcs){
   const point=u=>{
    const p=center.clone()
    if(plot)return p.addScaledVector(right,(i-1)*(.13+.26*u)).addScaledVector(up,.09+.36*u)
    if(detect)return p.addScaledVector(right,(u-.5)*1.12*k).addScaledVector(up,(i?1:-1)*.24*pulse(u)*k)
    const a=PI*(.93-1.56*Math.min(1,u*1.31))
    return p.addScaledVector(right,.18*Math.cos(a)*(1-span(u,.66,1))).addScaledVector(up,.1+.18*Math.sin(a)-.126*span(u,.76,1))
   }
   draw(point,.073,u=>detect?up:plot?right:right.clone().multiplyScalar(Math.cos(PI*(.93-1.56*Math.min(1,u*1.31)))).addScaledVector(up,Math.sin(PI*(.93-1.56*Math.min(1,u*1.31)))),k)
  }
  dot.position.copy(center).addScaledVector(up,detect?0:plot?-.09:-.32)
  dot.quaternion.copy(cam);dot.scale.set(.089*k,(detect?.2:.083)*k,.087*k)
  shine(center,1.3,.51*k)
 }
}

export function fortify(c){
 const {g,d,ground,height,name,palette,cam}=c
 const bulk=name==='Bulk Up',mind=name==='Calm Mind',withdraw=name==='Withdraw'
 const radius=Math.min(.92,.36+.27*height)
 const count=bulk?7:mind?3:8
 const bands=series(count,i=>({i,a:i*TAU/count,line:ribbon(g,palette[0],palette[2],32)}))
 const plates=bulk||mind?null:batch(g,withdraw?new T.CircleGeometry(1,6):new T.OctahedronGeometry(),bands,
  (_,i)=>palette[i%2+1],(o,e,t)=>{
   const a=e.a+t*(withdraw?-.51:.18),k=pulse(t)**.51
   o.position.copy(d).add(arc(radius*(withdraw?1.28-.44*ease(t):1),.14*Math.sin(a),a))
   o.quaternion.copy(cam);o.rotateZ(a*.13)
   o.scale.set(.171*k,(withdraw?.22:.38)*k,.131*k)
  })
 return t=>{
  const k=pulse(t)**.59
  plates?.(t,k*.69)
  for(const {a,i,line} of bands){
   const u=span(t,.024*i,.77+.024*i)
   if(mind){
    const w=radius*(1.14-.72*ease(u))
    line(v=>d.clone().add(arc(w,(i-1)*.22+.16*u,TAU*v)),.059,v=>arc(1,0,TAU*v),k)
   }else if(bulk){
    line(v=>ground.clone().add(arc(radius+.12*pulse(v),.05+v*(height+.26)*k,a+.17*Math.sin(v*5+t*9))),
     .048,c.right,.77*pulse(u))
   }else{
    line(v=>d.clone().add(arc(radius*(withdraw?1.28-.44*ease(t):1),.42*(v-.5),a)),
     .047,c.right,pulse(u))
   }
  }
  c.illuminate(d,palette[1],.45*k)
 }
}

export function restoreDetail(c){
 const {g,d,ground,cam,pts,name,palette,eye}=c
 if(name==='Life Dew'){
  const beads=batch(g,dropShape(),pts,()=>0x6ce8ff,(o,p,t)=>{
   const u=span(t,.03,.7)
   o.position.copy(p).addScaledVector(eye,.18);o.position.y+=.13+1.27*(1-u*u)
   o.scale.setScalar(.164*pulse(u)**.48)
  })
  const dew=fragments(c,{points:pts,shape:dropShape(),fall:true,size:.056,count:7,lift:.31,radius:.42})
  return (t,x,j)=>{beads(t);dew(j)}
 }
 if(name==='Growth'||name==='Ingrain'){
  const root=name==='Ingrain'
  const shoots=series(root?6:3,i=>({i,a:i*2.4,draw:plume(g,paint(root?[0x563416,0x946433,0xb3df52,0xfff28c]:
   [0x185932,0x63b24a,0x9ee32c,0xf6ffba],`col=paint(.38+.32*lit+.21*face);`),15,7)}))
  const path=(a,v)=>ground.clone().add(arc(root?.11+.64*v:.48+.16*v,root?.54*(1-v):(c.height+.19)*v,a+.34*Math.sin(6*v)))
  const leavesDraw=leaves(g,shoots,(o,{i,a},t)=>{
   o.position.copy(path(a,ease(t*2)))
   o.quaternion.copy(cam);o.rotateZ(i*2.4+t*.54)
   o.scale.setScalar((root?.167:.247)*pulse(t)**.57)
  })
  return t=>{
   const k=pulse(t)**.56
   for(const {a,draw} of shoots)draw(t,k,v=>path(a,v*ease(t*2)),u=>.059*(1-.5*u)*k)
   leavesDraw(t)
  }
 }
 if(name==='Baton Pass'){
  const baton=enamel(g,new T.CylinderGeometry(.053,.053,.64,10),0x315484,0x62c6ff)
  const tips=batch(g,new T.SphereGeometry(.078,10,8),[-1,1],()=>0xffdf74,(o,i,t)=>{
   o.position.copy(baton.position);o.quaternion.copy(baton.quaternion)
   o.translateY(.31*i*baton.scale.x);o.scale.copy(baton.scale)
  })
  return t=>{
   baton.position.copy(d).addScaledVector(eye,.31).addScaledVector(c.right,.66*(t-.5))
   baton.position.y+=.22+.53*pulse(t)
   baton.quaternion.copy(cam);baton.rotateZ(-TAU*t)
   baton.scale.setScalar(pulse(t)**.54);tips(t)
  }
 }
 if(name==='Agility'){
  const speed=series(6,i=>({i,draw:ribbon(g,palette[1],palette[3],12)}))
  return t=>{
   for(const {i,draw} of speed){
    const u=span(t,i*.066,.66+i*.066)
    draw(k=>d.clone().addScaledVector(eye,.37).addScaledVector(c.right,(u*1.8-.9)+(k-.5)*.68)
     .addScaledVector(c.up,(i-2.5)*.143+.12*k),.052,c.up,pulse(u))
   }
  }
 }
}
