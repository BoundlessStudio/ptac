import * as T from 'three'
import {palettes} from './fx-palette.js'
import {follow} from './fx-path.js'
import {Undine11} from './skill-paths.js'
import {V,arc,TAU,PI,sat,span,ease,pulse,batch,dropShape,ribbon} from './fx-parts.js'
import {plume,paint,sheet,expose,halo,pigment,brush} from './fx-paint.js'

// The river on Route 1 runs from a deep blue-green under the bridge through
// turquoise in full sun. Foam picks up the same warm light as the river.
export const river=palettes.Water
const waveSkin=()=>paint(river,`
 float u=st.x*1.4;
 float h=u<1.?u:1.-(u-1.)*2.2;
 vec2 flow=vec2(st.y*2.6,h*1.4-phase*1.78);
 float glitter=noise2(flow*vec2(3.6,7.));
 float foam=dab(${brush.WaterForm1}.,fract(flow+glitter*.021));
 float shoal=dab(${brush.ShockWave5}.,fract(flow*.87));
 float line=.761+.14*glitter+.08*foam-.087*shoal;
 float white=smoothstep(line-.042,line+.014,h);
 float gleam=smoothstep(.78,.93,foam+.12*glitter);
 float caustic=abs(noise2(flow*4.)-.5);
 float tint=.24+.38*h+.17*abs(lit)+.33*(foam-.5)+.14*(glitter-.5);
 col=mix(ink,body,smoothstep(.03,.53,tint));
 col=mix(col,light,smoothstep(.32,.92,tint));
 col+=.094*(1.-smoothstep(.0,.038,caustic));
 col=mix(col,light,.48*gleam);
 col=mix(col,tip,.76*white+.23*gleam);
 col=mix(col,tip,.49*smoothstep(.91,.99,h));
 alpha*=smoothstep(.0,.175,h)*(.85+.15*white)*smoothstep(.0,.08,min(st.y,1.-st.y));
`,T.DoubleSide)

function splash(c,scale){
 const {g,ground,r,eye,cam,ahead}=c
 const drops=batch(g,dropShape(),Undine11,(_,i)=>[0xeaffff,0x66dff1,0x2daccf,0xadfffb][i%4],(o,row,t,i)=>{
  const u=follow(row,t,o.position)
  o.position.multiplyScalar(.59*scale)
  o.position.y+=.24+.42*pulse(u)
  o.position.y=Math.max(.036,o.position.y)
  o.position.add(ground)
  o.rotation.set(0,i*2.4,u*3.1-.58,'YXZ')
  const q=.058*pulse(u)**.55*scale
  o.scale.set(q,q*(1+Math.abs(u-.5)*1.4),q)
 })
 const spray=pigment(g,brush.Splash,Array.from({length:12},(_,i)=>({
  a:i*2.4,lag:r()*.24,h:.44+.67*r(),rot:(r()-.5)*1.47
 })),(_,i)=>i%2?0xf9ffff:0xb8fffa,(o,e,t)=>{
  const u=span(t,e.lag,.8+e.lag*.81)
  o.position.copy(ground).add(arc((.12+.49*u)*scale,scale*(.13+.45*pulse(u))*e.h,e.a))
  o.position.addScaledVector(eye,.04).addScaledVector(ahead,-.145)
  o.quaternion.copy(cam);o.rotateZ(e.rot+u*.44)
  const q=scale*(.53+e.h*.4)*pulse(u)**.51
  o.scale.set(q,q,1)
 },{tiles:2,edge:0x2aaec4,soft:.28})
 const rim=sheet(g,paint(river,`
  float f=dab(${brush.ShockWave4}.,vec2(fract(st.y*5.),st.x));
  float lace=st.x+f*.32+.13*noise2(st*vec2(3.,14.));
  col=mix(body,light,.19+.49*lace);
  col=mix(col,tip,smoothstep(.87,.99,lace));
  alpha*=.76*smoothstep(.0,.32,st.x);
 `,T.DoubleSide),6,56)
 const rings=[0,1].map(()=>ribbon(g,0x39b6cb,0xf3fff9,44))
 return t=>{
  const k=pulse(sat(t*1.31))**.56
  if(expose(rim.m,t,k)){
   for(let i=0,l=0;i<=6;i++)for(let j=0;j<=56;j++){
    const u=i/6,a=j*TAU/56
    const peaks=(.32+.14*Math.sin(6*a+t*4)+.12*Math.sin(9*a)+.082*Math.cos(15*a-t*5))
    const reach=.22+.41*ease(t*1.65)+.24*u*u
    const p=arc(scale*reach,scale*k*u*(.16+peaks*u),a).add(ground)
    rim.position.setXYZ(l++,p.x,p.y,p.z)
   }
   rim.finish(true)
  }
  drops(t,pulse(t)**.46);spray(t,pulse(t)**.54)
  rings.forEach((draw,i)=>{
   const u=span(t,.13*i,1)
   draw(v=>ground.clone().add(arc((.21+ease(u)*(.72-.17*i))*scale,.02,TAU*v+PI*i)),.033*scale,v=>arc(1,0,TAU*v+PI*i),pulse(u)*.74)
  })
 }
}

export function surf(c){
 const {g,r,s,actor,ground,side,ahead,surface,floor,name,cam,illuminate}=c
 const waterfall=name==='Waterfall',ferry=name==='Ferry'
 const size=ferry?.53:waterfall?.8:1
 const widthFactor=waterfall?.71:1
 const origin=(actor?.root.position||s).clone().setY(surface)
 const wave=sheet(g,waveSkin(),28,48)
 const base=V(),touch=splash(c,size*1.14)
 const crest=Array.from({length:49},()=>V())
 const mist=pigment(g,brush.Splash,Array.from({length:21},(_,i)=>({
  i:Math.round((i+.5)*48/21),tilt:r()-.5,k:.4+r()*.67,lag:r()
 })),(_,i)=>i%2?0xc7ffff:0xf8fffa,(o,e,t)=>{
  const u=(e.lag+t*2.58)%1
  o.position.copy(crest[e.i]).addScaledVector(ahead,u*.23)
  o.position.y+=.16*pulse(u)*e.k
  o.quaternion.copy(cam);o.rotateZ(e.tilt-.2*u)
  const w=.59*(1-Math.pow(e.i/24-1,4))*e.k*size*pulse(u)**.5
  o.scale.set(w,w*.92,1)
 },{tiles:2,edge:0x7deafa,soft:.235})
 const spray=batch(g,dropShape(),Array.from({length:32},()=>({
  i:Math.floor(r()*45+2),lag:r(),h:.19+r()*.26,reach:.09+r()*.4
 })),(_,i)=>i%3?0xecfffe:0x87f2f1,(o,e,t)=>{
  const w=(t*2.1+e.lag)%1
  o.position.copy(crest[e.i]).addScaledVector(ahead,w*e.reach*size)
  o.position.y+=(pulse(w)*e.h-.14*w)*size
  o.quaternion.copy(cam);o.rotateZ(w*PI-1.9)
  const k=.035*pulse(w)**.5*size
  o.scale.set(k,k*1.41,k)
 })
 const wake=[0,1,2].map(()=>ribbon(g,0x50deed,0xf4fffe,41))
 return (t,x,j)=>{
  base.lerpVectors(origin,ground,x).addScaledVector(ahead,.28*j)
  base.y=Math.max(base.y,floor(base,base.y)-.06)
  const life=ease(x*1.41)*(1-span(j,.06,.61))**1.2
  const width=size*widthFactor*(.33+ease(x)*.89+.21*j)
  const h=size*life*(waterfall?1.64:1.12)
  if(expose(wave.m,t,life**.53)){
   // Rise from the trailing wash, roll up and return toward the water
   // at the lip. The far edge is staggered to break the straight front.
   for(let k=0;k<=48;k++){
    const f=k/24-1,edge=Math.max(0,1-f*f)**.69
    const swell=edge*h*(1+.067*Math.sin(f*13+t*16)+.047*Math.cos(f*18-t*8))
    const bed=base.clone().addScaledVector(side,width*f)
    const y=bed.y+Math.min(.35,Math.max(-.23,floor(bed,bed.y)-bed.y))*(1-edge)
    for(let i=0;i<=28;i++){
     const u=Math.min(1,i/20),a=3.71*u-1.58,lip=Math.max(0,(i-20)/8)
     const curl=-1.61+1.91*u-.21*Math.sin(u*TAU+2.2)-.28*u**9-.18*pulse(lip)+.26*lip*lip
     const offset=(curl*(.56+.44*edge)-.54*(1-edge))*size*life*(waterfall?.5:1)
     const foam=edge*u*u*(.068*Math.sin(f*40+t*23)+.049*Math.sin(f*27-t*14))
     const z=y+(swell*(.51+.52*Math.sin(a)-.12*u**9)+foam*life)*(1-lip)**.78
     const xx=bed.x+ahead.x*offset,zz=bed.z+ahead.z*offset
     wave.position.setXYZ(i*49+k,xx,z,zz)
     if(i===17)crest[k].set(xx,z,zz)
    }
   }
   wave.finish(true)
  }
  mist(t,life);spray(t,life)
  wake.forEach((draw,i)=>draw(u=>{
   const f=u*2-1
   const p=base.clone().addScaledVector(side,width*f*(.84+.14*i))
   p.addScaledVector(ahead,-size*(.41+.34*i+f*f*.23+.052*Math.sin(17*u+t*18)))
   p.y=floor(p,p.y)+.013
   return p
  },.044*size,ahead,life*.71))
  illuminate(base,0x68e9fc,.63*life)
  touch(j)
 }
}


const current=()=>paint(river,`
 float curl=n.y*.54+n.x*.32+st.x*.39;
 vec2 flow=vec2(st.x*1.72-phase*3.5,curl*1.15);
 float white=dab(${brush.WaterForm1}.,fract(flow));
 float stripe=noise2(flow*vec2(1.6,19.));
 float shade=.3+.32*lit+.21*face+.3*(stripe-.5);
 col=mix(ink,body,smoothstep(.17,.58,shade));
 col=mix(col,light,smoothstep(.48,.82,shade));
 float sparkle=white*.32+stripe*.54+.14*lit;
 col=mix(col,tip,.94*smoothstep(.57,.75,sparkle)+.63*smoothstep(.91,.99,lit));
 col=mix(col,light,.44*(1.-face));
 alpha*=.89+.11*white;
`)

export function pump(c){
 const {g,d,s,r,name,nozzles,side,cam,illuminate}=c
 const heavy=name==='Hydro Pump',chill=name==='Chilling Water',width=heavy?.159:chill?.11:.08
 const frost=chill?pigment(g,brush.SnowCrystals_M,Array.from({length:22},(_,i)=>i),
  i=>i%2?0xcfffff:0xffffff,(o,i,t)=>{
   const u=span(t,i*.013,.71+i*.013)
   o.position.lerpVectors(s,d,ease(u*1.21)).add(arc(.27,.73*pulse(u)-.17*u,i*2.41+u))
   o.quaternion.copy(cam);o.rotateZ(i+t)
   o.scale.setScalar(.21*pulse(u))
  },{edge:0x238ee9,soft:.66}):null
 const streams=(nozzles.length?nozzles:[s]).map((start,i)=>({
  start,jet:plume(g,current(),31,12),sg:i?-1:1,
  shimmer:ribbon(g,0x88f5ff,0xf2ffff,26)
 }))
 const flash=halo(g,0x51dfef),touch=splash(c,heavy?1.08:.81)
 const front=V(),origin=V()
 const spray=batch(g,dropShape(),Array.from({length:heavy?34:19},()=>({
  speed:r()*.46+.92,q:r(),a:r()*TAU,size:.5+r()*.62
 })),(_,i)=>i%3?0xa5fafa:0x51bfe6,(o,e,t)=>{
  const u=(e.q+t*e.speed*2)%1
  o.position.lerpVectors(origin,front,u)
  const dist=width*(1.1+.92*u)*e.size
  o.position.addScaledVector(side,Math.cos(e.a)*dist)
  o.position.y+=Math.sin(e.a)*dist+.21*pulse(u)
  o.quaternion.copy(cam);o.rotateZ(1.1+e.a*.15)
  const w=.042*pulse(u)*e.size
  o.scale.set(w,w*1.34,w)
 })
 return (t,x,j)=>{
  const start=span(j,heavy?.16:.04,heavy?.55:.36)
  const alpha=ease(x*2.7)*(1-span(j,.34,.57))
  for(const {start:p,jet,sg,shimmer} of streams){
   const path=u=>{
    const v=start+(x-start)*u
    const q=p.clone().lerp(d,v)
    q.y+=(heavy?.066:chill?.67:.21)*pulse(v)
    return q.addScaledVector(side,sg*pulse(v)*(.03*Math.sin(13*v-19*t)+(nozzles.length?.113:0)))
   }
   const thick=u=>width*(.53+.6*u+.072*Math.cos(u*26-t*48))*alpha*(1-sat((u-.944)/.056)**2)**.5
   jet(t,alpha,path,thick,(u,a)=>1+.088*Math.sin(a*3+u*16-t*38))
   shimmer(u=>{
    const q=path(u)
    q.y+=thick(u)*.82
    return q.addScaledVector(side,sg*thick(u)*.46)
   },u=>width*.19*pulse(u)*(.71+.65*Math.sin(31*u-37*t)),c.up,.66*alpha)
   front.copy(path(1));origin.copy(path(0))
  }
  spray(t,alpha);frost?.(t)
  flash(front,1.11,.34*alpha)
  illuminate(front,0x39ddff,.88*alpha+.51*pulse(j))
  touch(j)
 }
}
