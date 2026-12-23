import * as T from 'three'
import {hoop} from './fx-trails.js'
import {follow} from './fx-path.js'
import {Thunder3} from './skill-paths.js'
import {V,arc,span,ease,sat,pulse,TAU,batch,slashShape} from './fx-parts.js'
import {halo,sheet,paint,expose,brush} from './fx-paint.js'

const gold=[0xf38b17,0xffc819,0xffec63,0xffffdf]
const flash=()=>paint(gold,`
 float edge=abs(st.y*2.-1.);
 float line=dab(${brush.Thunder2}.,fract(st*vec2(1.,.25)+vec2(phase*.6,.31)));
 float q=edge*(.93+.12*sin(35.*st.x-phase*27.));
 col=mix(ink,body,1.-smoothstep(.28,.54,q));
 col=mix(col,light,1.-smoothstep(.14,.33,q));
 col=mix(col,tip,1.-smoothstep(.082,.19,q));
 col+=.19*tip*(1.-smoothstep(.015,.11,q));
 alpha*=(.91*(1.-smoothstep(.27,.39,q))+.42*(1.-q))+.29*line;
`,T.DoubleSide)

// The bolt is sampled in the world. Only its thickness is set relative to
// the camera, so a side view and a view straight down the shot both work.
export function filament(c,n,width){
 const {g,r,eye,up}=c,strip=sheet(g,flash(),n,1,11)
 const points=Array.from({length:n+1},()=>V())
 const deviations=points.map((_,i)=>({
  sign:i%2?1:-1,h:r()*.79+.24,v:r()-.5,a:r()*TAU
 }))
 const direction=V(),normal=V(),binormal=V(),across=V()
 const node=i=>points[i]
 function draw(from,to,t,k,life,roughness=.16,arch=0){
  direction.subVectors(to,from).normalize()
  normal.crossVectors(eye,direction)
  if(normal.lengthSq()<.002)normal.copy(up)
  normal.normalize()
  binormal.crossVectors(direction,normal).normalize()
  for(let i=0;i<=n;i++){
   const u=i/n,b=deviations[i]
   const w=roughness*pulse(u)**.52
   const deflection=b.sign*b.h*.69+.46*Math.sin(26*t+b.a)+.32*Math.cos(i*.97+t*9)
   const p=points[i].lerpVectors(from,to,u)
   p.addScaledVector(normal,w*deflection).addScaledVector(binormal,w*b.v)
   p.y+=arch*pulse(u)
  }
  if(!expose(strip.m,t,life)||k<=0){strip.m.visible=false;return}
  const end=Math.ceil(k*n)
  for(let i=0;i<=n;i++){
   const p=points[Math.min(end,i)]
   across.crossVectors(eye,across.subVectors(points[Math.min(n,i+1)],points[Math.max(i-1,0)])).normalize()
   if(across.dot(normal)<0)across.negate()
   across.lerp(normal,.5).normalize()
   const w=width*g.userData.stroke*life**.56*(.93+.1*Math.sin(i*17.1-t*24))*(i>end?0:i===end?.42:1)
   for(let side=0;side<2;side++){
    const h=side?w:-w
    strip.position.setXYZ(i*2+side,p.x+across.x*h,p.y+across.y*h,p.z+across.z*h)
   }
  }
  strip.finish()
 }
 return {draw,node}
}

export function lightning(c){
 const {s,d,g,ground,r,actor,pts,up,right,eye,ahead,name,cam,illuminate}=c
 const sky=['Thunder','Lightning'].includes(name),small=name==='Thunder Shock'
 const wave=name==='Shock Wave',pivot=name==='Volt Switch'
 const loops=wave?[0,1,2].map(()=>hoop(c)):[]
 const back=pivot?filament(c,12,.128):null
 const n=sky?17:Math.max(8,Math.ceil(s.distanceTo(d)*5.1))
 const root=filament(c,n,sky?.314:small?.13:wave?.093:.206)
 const start=V(),end=V(),top=d.clone().add(V(.21,3.17,-.1))
 const head=actor?.model===25&&actor.body.getObjectByName('head')
 const cheeks=head?[-1,1].map(sign=>({sign,stroke:filament(c,4,.082),shine:halo(g,0xffb81d)})):[]
 const forks=Array.from({length:sky?8:small?3:6},(_,i)=>({
  link:filament(c,4,.078),index:Math.floor(n*(.16+i*(sky?.091:small?.24:.134))),
  h:(i%2?1:-1)*(.21+.3*r()),w:.12+.31*r(),phase:r()*.1
 }))
 // Build a tree from the struck tile through the actual connected cells.
 // Its last branch arrives before the secondary damage numbers appear.
 const rest=pts.filter(p=>Math.hypot(d.x-p.x,d.z-p.z)>.08)
 const network=[{p:d,depth:0}]
 while(rest.length){
  let nearest=Infinity,k=0,parent
  for(const a of network)for(const [i,p] of rest.entries()){
   const distance=p.distanceToSquared(a.p)
   if(distance<nearest){nearest=distance;k=i;parent=a}
  }
  const p=rest.splice(k,1)[0].clone();p.y+=.125
  network.push({p,parent,depth:parent.depth+1,strand:filament(c,7,.103)})
 }
 const furthest=Math.max(1,...network.map(o=>o.depth))
 const sparks=network.flatMap(q=>(q.parent?Thunder3.slice(0,4):Thunder3).map(row=>({q,row})))
 const embers=batch(g,slashShape(4,.25),sparks,(_,i)=>i%2?0xffec62:0xfffdef,(o,{q,row},t,i)=>{
  const lag=.28+.235*q.depth/furthest
  const v=follow(row,span(t,lag,lag+.46),o.position)
  o.position.multiplyScalar(q.parent?.39:.76).add(q.p)
  o.quaternion.copy(cam);o.rotateZ(i*2.4+v)
  const w=pulse(v)**.54*(q.parent?.044:.073)
  o.scale.set(w,w*1.66,w)
 })
 const corona=halo(g,0xffcc32),heat=halo(g,0xffc31e,10)
 const discharge=Array.from({length:4},(_,i)=>({line:filament(c,6,.081),a:i*1.57}))
 return (t,x,j)=>{
  const extent=span(x,.12,1),k=ease(x*2)*(1-span(j,small?.07:.23,small?.34:.67))
  const pulseWidth=k*(.86+.12*Math.cos(t*32))
  start.copy(s).addScaledVector(ahead,.07)
  if(sky)start.copy(top)
  else if(head){
   const center=head.getWorldPosition(V()).lerp(s,.52)
   const axis=V().subVectors(s,center)
   const offset=V(axis.z,0,-axis.x).normalize().multiplyScalar(.19)
   start.addScaledVector(ahead,.063)
   for(const {sign,stroke,shine} of cheeks){
    const p=center.clone().addScaledVector(offset,sign)
    p.y-=.014
    stroke.draw(p,start,t,ease(5*x),k,.052)
    shine(p,.32,.46*k)
   }
  }
  end.copy(d).addScaledVector(eye,.082)
  root.draw(start,end,t,extent,pulseWidth,sky?.232:small?.089:.172,sky?0:small?.31:.116)
  for(const {link,index,h,w,phase} of forks){
   const branch=root.node(index)
   const pt=branch.clone().addScaledVector(sky?right:up,h*(.89+.31*Math.sin(t*23+phase*37)))
   pt.addScaledVector(sky?up:ahead,sky?-w:w)
   const f=sat((extent-index/n)*5)
   link.draw(branch,pt,t+phase,f,k*f*.91,.091)
  }
  for(const {strand,parent,p,depth} of network.slice(1)){
   const a=.28+.236*(depth-1)/furthest,b=.28+.236*depth/furthest
   const z=span(t,a,b)
   strand.draw(parent.p,p,t,z,ease(z)*(1-span(t,b+.08,b+.32)),.126,.11)
  }
  for(const [i,loop] of loops.entries()){
   const u=span(t,.078*i,.49+.078*i)
   loop(s.clone().lerp(d,ease(u)),.16+.39*u,pulse(u),.067,.19,t*25)
  }
  if(back){
   const u=span(j,.13,.89)
   back.draw(d,s,t,ease(u),pulse(u),.11,.54)
  }
  const hit=pulse(sat(j*1.67))
  for(const {line,a} of discharge){
   const p=ground.clone().add(arc(.48+hit*.15,.09,a+t*2))
   line.draw(end,p,t,sat(j*7),hit,.148,.18)
  }
  const tip=root.node(Math.min(n,Math.ceil(n*extent)))
  heat(tip,.8+.43*extent,pulseWidth*.38)
  corona(end,1.54,hit*.68)
  illuminate(tip,0xffd431,.75*pulseWidth+hit*.59)
  embers(t)
 }
}
