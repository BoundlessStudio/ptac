import * as T from 'three'
import {follow} from './fx-path.js'
import {HealPotion2} from './skill-paths.js'
import {arc,V,TAU,span,ease,pulse,sat,batch,mesh,ribbon,heartShape,noteShape,slashShape,dropShape} from './fx-parts.js'
import {paint,expose,halo,pigment,brush} from './fx-paint.js'
import {leaves} from './fx-garden.js'
import {pearl,cutStar} from './fx-projectiles.js'
import {filament} from './fx-electric.js'

function barrier(c){
 const {g,d,ground,height,cam,name,eye,illuminate}=c
 const pixie=name==='Pixie ring',grit=name==='Grit'
 const colors=pixie?[0x863f99,0xd766bb,0xff9cca,0xfff3ce]:grit?[0x65412f,0xb98641,0xf8cc66,0xfff1ba]:
  [0x3668a9,0x66bdde,0xaffff6,0xfffff9]
 const shell=mesh(g,new T.SphereGeometry(1,38,22),paint(colors,`
  // A travelling rim sketches the guard without filling in the face.
  vec2 xy=st*vec2(14.,7.8);
  vec2 s=vec2(1.73205,1.);
  vec2 a=mod(xy,s)-s*.5;
  vec2 b=mod(xy-s*.5,s)-s*.5;
  vec2 q=abs(dot(a,a)<dot(b,b)?a:b);
  float mask=max(dot(q,vec2(.866,.5)),q.y);
  float hex=smoothstep(.447,.49,mask);
  float band=1.-smoothstep(.008,.129,abs(st.y-fract(phase*1.24)));
  float rim=pow(1.-face,1.37);
  col=paint(.19+rim*.43+.29*hex+.61*band);
  alpha*=.059+.93*rim+.2*hex+.27*band;
 `))
 const radius=Math.min(.98,Math.max(.557,height*.698))
 const motes=batch(g,slashShape(4,.19),Array.from({length:11},(_,i)=>i),(_,i)=>colors[2+i%2],(o,i,t)=>{
  const a=i*2.4+t
  o.position.copy(d).addScaledVector(c.up,radius*Math.sin(a)).addScaledVector(c.right,radius*Math.cos(a))
  o.position.addScaledVector(eye,.11)
  o.quaternion.copy(cam);o.rotateZ(t)
  o.scale.setScalar(.077*pulse(t)*pulse((i*.071+t)%1))
 })
 return (t,x,j)=>{
  const k=ease(x*1.27)*(1-span(j,.48,1))
  shell.position.copy(d);shell.position.y=Math.max(d.y,ground.y+radius*.72)
  shell.rotation.y=t*.76;shell.scale.setScalar(radius*(.84+.16*k))
  expose(shell,t,k)
  motes(t)
  illuminate(d,colors[1],pulse(t)*.43)
 }
}

function song(c){
 const {g,d,s,pts,name,r,cam,el}=c
 const charm=name==='Charm',sing=name==='Sing'
 const color=sing||charm?[0xf884b8,0xf9cd58,0xb397ff,0x67e3ce]:[c.tint,0xffcf68,0x99f9df,0xfda6ee]
 const count=pts.length>1?11:8
 const sparks=Array.from({length:count},(_,i)=>({
  i,a:r()*TAU,delay:i*.35/count,w:.76+r()*.44,
  end:(i%3===0&&pts.length>1?pts[i%pts.length].clone().add(V(0,.45,0)):d)
 }))
 const notes=batch(g,charm?heartShape():noteShape(),sparks,(_,i)=>charm?i%2?0xff74af:0xffacc3:color[i%4],(o,e,t)=>{
  const v=span(t,e.delay,.66+e.delay*.95)
  const k=ease(sat(v*1.39))
  o.position.lerpVectors(s,e.end,k).add(arc(.32*k,.21*Math.sin(e.a+v*6)+.68*v,e.a+v*1.7))
  o.position.y+=.22*pulse(k)
  o.quaternion.copy(cam);o.rotateZ(.31*Math.sin(e.a+v*6))
  const size=(charm?.107:.129)*e.w*pulse(v)**.61
  o.scale.setScalar(size)
 })
 const waves=charm?[]:[0,1,2].map(i=>({i,line:ribbon(g,color[i],0xfffeeb,32)}))
 const sheen=halo(g,el==='Fire'?0xffbf47:0xfdafef)
 return (t,x,j)=>{
  notes(t)
  for(const {i,line} of waves){
   const q=span(t,i*.09,.83+i*.08)
   const mid=s.clone().lerp(d,ease(q*1.37))
   mid.y-=.13-.36*q
   line(k=>mid.clone().add(arc(.48*pulse(q)**.54,.072*Math.sin(k*TAU+t*6),TAU*k+5*q+i)),.024,
    k=>arc(1,.28,k*TAU+5*q+i),.61*pulse(q))
  }
  sheen(d,1.66,.28*pulse(j))
 }
}

function powder(c){
 const {g,s,d,pts,r,cam,name,illuminate}=c
 const hypnosis=name==='Hypnosis',pollen=name==='Sweet pollen',cold=name==='Winter hush',spore=name==='Spore'
 const color=hypnosis?[0x48339e,0xc272ed,0xefa7ff]:pollen?[0xc88631,0xffc342,0xffffaa]:
  cold?[0x5474b7,0x77d1ff,0xf1ffff]:spore?[0xa44b25,0xff9950,0xffe88d]:[0x3567a2,0x50ded9,0xd0ff9d]
 const seeds=Array.from({length:hypnosis?15:spore?38:54},(_,i)=>({
  end:pts[i%pts.length],k:r(),a:r()*TAU,delay:r()*.28,h:.23+r()*.64
 }))
 const pose=(o,e,t)=>{
  const v=span(t,e.delay,.71+e.delay)
  const k=ease(v*1.62)
  o.position.lerpVectors(s,e.end,k)
  o.position.add(arc(.42*e.k*k,.43*pulse(k)+e.h*k-.14*v,e.a+2.6*v))
  o.quaternion.copy(cam);o.rotateZ(e.a+v)
  o.scale.setScalar(pulse(v)**.47*((spore?.047:.028)+.036*e.k))
 }
 const motes=batch(g,cold?slashShape(6,.52):new T.SphereGeometry(1,8,6),seeds,(e,i)=>color[1+i%2],pose)
 const fog=pigment(g,brush.Fog001,seeds.slice(0,17),(_,i)=>color[1+i%2],(o,e,t)=>{
  pose(o,e,t);o.scale.multiplyScalar(16)
 },{edge:color[0],soft:.8,order:8})
 const swirl=hypnosis?ribbon(g,0x5349b2,0xffbafa,74):null
 return (t,x,j)=>{
  motes(t)
  if(swirl){
   const center=s.clone().lerp(d,x).addScaledVector(c.eye,.38)
   const a=u=>u*TAU*2.65+t*8
   const dir=u=>c.right.clone().multiplyScalar(Math.cos(a(u))).addScaledVector(c.up,Math.sin(a(u)))
   swirl(u=>center.clone().addScaledVector(dir(u),u*.56*pulse(t)**.5),.042,dir,pulse(t))
  }else fog(t,.32*pulse(t))
  illuminate(d,color[1],.39*pulse(j))
 }
}

// Soft-Boiled starts at the giver. Wish falls from the sky. The small
// burst belongs to the recipient even when the two share a tile.
function gift(c){
 const {g,name,s,d,eye,cam,right}=c
 const egg=name==='Soft-Boiled'
 const path=x=>{
  const q=s.clone().lerp(d,x)
  if(egg){
   q.y+=.62*pulse(x)+.37*x
   q.addScaledVector(eye,.19+.15*x)
  }else{
   q.copy(d).addScaledVector(right,.72*(1-x))
   q.y+=.41+1.33*(1-x*x)
   q.addScaledVector(eye,.26)
  }
  return q
 }
 let token
 if(egg){
  const shell=new T.SphereGeometry(1,22,16),p=shell.attributes.position
  for(let i=0;i<p.count;i++){
   const y=p.getY(i),w=.82-.14*y
   p.setXYZ(i,p.getX(i)*w,y,p.getZ(i)*w)
  }
  shell.computeVertexNormals()
  token=mesh(g,shell,paint([0xcb755d,0xffb78b,0xffe6b6,0xfffdeb],`
   col=paint(.55+.34*lit+.18*face);
   col=mix(col,vec3(1.),smoothstep(.95,1.,lit)*.73);
  `))
 }else token=mesh(g,cutStar([0xcb8436,0xffc237,0xffef8e,0xfffbcc]),
  new T.MeshBasicMaterial({side:T.DoubleSide,vertexColors:true,transparent:true,depthWrite:false}))
 const tail=egg?null:ribbon(g,0xec84c6,0xffefad,16)
 const gleam=halo(g,0xffdc92)
 return (t,x,j)=>{
  const alpha=ease(x*3)*(1-span(j,0,.38))
  if(egg)expose(token,t,alpha)
  else token.material.opacity=alpha
  token.position.copy(path(x))
  token.scale.setScalar((egg?.186:.244)*alpha)
  token.quaternion.copy(cam);token.rotateZ(egg?.23*Math.sin(t*11):.64+x*2.7)
  tail?.(k=>path(sat(x-k*.41)),.094*alpha,right,alpha*.72)
  gleam(token.position,1.14,.36*alpha+.58*pulse(j*2.34))
 }
}

function supportDetail(c){
 const {g,name,ground,d,s,cam,eye,right}=c
 if(name==='Soft-Boiled'||name==='Wish')return gift(c)
 if(name==='Ripple cure'){
  const rings=[0,1].map(()=>ribbon(g,0x27accc,0xeafffe,43))
  const drops=batch(g,dropShape(),Array.from({length:14},(_,i)=>i),(_,i)=>i%2?0xbbffef:0x76e4fd,(o,i,t)=>{
   const u=span(t,.07*(i%4),.79+i%4*.07)
   o.position.copy(ground).add(arc(.26+.39*u,.12+.51*pulse(u),i*2.4+u))
   o.quaternion.copy(cam);o.rotateZ(.45*Math.cos(i))
   o.scale.setScalar(.061*pulse(u)**.5)
  })
  return t=>{
   rings.forEach((draw,i)=>{
    const u=span(t,.18+i*.18,.8+i*.2)
    draw(k=>ground.clone().add(arc(.13+.68*ease(u),.079,TAU*k)),.049,k=>arc(1,0,TAU*k),pulse(u))
   })
   drops(t)
  }
 }
 if(name==='Static Boost'){
  const sparks=Array.from({length:5},(_,i)=>({i,line:filament(c,6,.099)}))
  return t=>{
   for(const {i,line} of sparks){
    const p=u=>ground.clone().add(arc(.51,.18+.72*u,i*TAU/5+2.5*t+u*.95))
    const u=span(t,.11+.036*i,.8+.048*i)
    line.draw(p(0),p(1),t,ease(u*2.4),pulse(u)**.6,.136)
   }
  }
 }
 if(name==='Rest'){
  const bubbles=[0,1,2].map(()=>pearl(g,[0x634ab9,0xaa94fa,0x99dcff,0xffffff]))
  return t=>{
   bubbles.forEach((o,i)=>{
    const u=span(t,.16*i,.63+.18*i)
    o.position.copy(d).addScaledVector(eye,.34).addScaledVector(right,.24+u*.24+.053*Math.sin(6*u+i))
    o.position.y+=.13+.76*u
    o.scale.setScalar((.159-i*.028)*pulse(u)**.58)
    expose(o,t,.81*pulse(u)**.56)
   })
  }
 }
 if(name==='Helping Hand'||name==='Antidote'){
  const pairs=[-1,1].map(sign=>({sign,trail:ribbon(g,name==='Antidote'?0x48cb73:0xff9b52,0xfff7bc,24)}))
  return (t,x,j)=>{
   for(const {sign,trail} of pairs){
    const q=ease(x*3.2)*(1-span(j,.04,.55))
    trail(k=>{
     const u=x*(1-k*.63*q)
     return s.clone().lerp(d,u).addScaledVector(c.up,.09+sign*.24*pulse(u)).addScaledVector(eye,.22)
    },.064*q,c.up,q)
   }
  }
 }
}

const supportColors={
 'Ripple cure':[0x188caf,0x5de7f5,0xdcfffc],
 'Static Boost':[0xca7f25,0xffd438,0xfffdb7],
 Temper:[0x4d6f98,0x77b4ef,0xd2f5ff],
 Rest:[0x6059ae,0x9e98fd,0xe5ecff],
 Antidote:[0x36a278,0x8cda82,0xecffad]
}
export function blessing(c){
 const {style,g,s,d,pts,r,cam,name,ground,illuminate}=c
 if(style==='shield')return barrier(c)
 if(style==='hymn'||name==='Sing'||name==='Charm')return song(c)
 if(style==='sleep')return powder(c)
 const bloom=name==='Synthesis',helper=['Helping Hand','Second wind','Temper'].includes(name)
 const wish=name==='Wish'||name==='Soft-Boiled'||name==='Revive'||name==='Potion'
 const detail=supportDetail(c)
 const tones=supportColors[name]||(bloom?[0x6ec83b,0xc7fb57,0xffe363]:helper?[0xff8243,0xffc83e,0xfff2b1]:
  wish?[0xe16ca0,0xff9dca,0xffedc4]:[0x16b586,0x62efb3,0xcbfff5])
 const glow=halo(g,tones[0]),sheen=halo(g,tones[2],11)
 const values=pts.flatMap((p,i)=>Array.from({length:pts.length<2?17:6},(_,k)=>({
  p,a:k*2.4+i,w:.26+r()*.26,height:.55+r()*.72,lag:r()*.32
 })))
 const pose=(o,e,t)=>{
  const v=span(t,.076+e.lag,.72+e.lag*.87)
  const rad=e.w*(.61+.61*pulse(v))
  o.position.copy(e.p).add(arc(rad,.08+v*e.height,e.a+v*1.89))
  o.quaternion.copy(cam);o.rotateZ(wish?.26*Math.sin(e.a+v*4):.43*Math.sin(e.a+v*6))
  const k=(.056+e.w*.094)*pulse(v)**.58
  o.scale.set(k,k*(wish?1:1.39),k)
 }
 const restore=['Recover','Potion','Revive','Full Restore','Ether','Soft-Boiled','Rest'].includes(name)
 const lights=restore?batch(g,wish?heartShape():slashShape(4,.24),HealPotion2,(_,i)=>i%3?tones[2]:0xfffcd4,(o,row,t,i)=>{
  const u=follow(row,t,o.position)
  o.position.multiply(V(.69,.36,.69)).add(ground)
  o.quaternion.copy(cam);o.rotateZ(.28*Math.sin(t*7+i))
  const k=.105*pulse(u)**.56
  o.scale.set(k,k*(wish?1:1.3),k)
 }):batch(g,wish?heartShape():slashShape(4,.25),values,(_,i)=>i%3?tones[1+i%2]:0xfff9da,pose)
 const herbs=bloom?leaves(g,values.filter((_,i)=>i%2===0),(o,e,t)=>{
  pose(o,e,t);o.rotateZ(e.a+t*5);o.scale.multiplyScalar(1.69)
 }):null
 const petals=Array.from({length:detail?1:helper?3:2},(_,i)=>({
  a:i*2.4,line:ribbon(g,tones[0],tones[2],28)
 }))
 const beams=bloom?[0,1,2,3].map(i=>({i,line:ribbon(g,0xe6ed5e,0xfff9c7,10,true)})):[]
 return (t,x,j)=>{
  const u=ease(x)
  const q=s.clone().lerp(d,u);q.y+=.46*pulse(u)
  glow(q,1.64,.36*pulse(t))
  sheen(d,1.33,.33*pulse(j))
  illuminate(q,tones[1],.6*pulse(t))
  for(const {a,line} of petals){
   const h=span(t,.12,.91)
   line(v=>{
    const y=h*.74+.27*v
    return ground.clone().add(arc(.48+.076*pulse(v),y,a+TAU*(.61*v+h*.84)))
   },.033,V(0,1,0),.78*pulse(h))
  }
  for(const {line,i} of beams)line(v=>ground.clone().addScaledVector(c.right,(i-1.5)*.27+.39*v)
   .addScaledVector(c.up,v*1.72),.062,c.right,.31*pulse(t))
  herbs?.(t);lights(t);detail?.(t,x,j)
 }
}


