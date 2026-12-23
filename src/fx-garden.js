import * as T from 'three'
import {V,arc,sat,pulse,span,ease,PI,TAU,ribbon,batch} from './fx-parts.js'
import {plume,paint,halo} from './fx-paint.js'

// Folded leaf with a raised midrib and two planes of colour like the
// cut leaves on the trees and grass clumps by Route 1.
export function leaves(group,items,pose,blade=false){
 const xyz=[],colors=[],indices=[],geo=new T.BufferGeometry()
 const profile=blade?[-1,-.73,-.21,0,.21,.8,1]:[-1,-.137,0,.13,1]
 const shades=blade?[0x124533,0x338d37,0x9fe644,0xfffee1,0xd0f557,0x61ba24,0x114d34]
  :[0x43992e,0x99d832,0xfff87c,0xb3e54c,0x66bf32]
 for(let i=0;i<=10;i++){
  const x=i/10,h=pulse(x)**.86
  const width=h*(.37-.09*(x-.56)+.046*(i%2))
  for(const [j,v] of profile.entries()){
   const z=h*(.24-.18*Math.abs(v))+.23*x*x
   xyz.push(2*x-1,v*width+.073*Math.sin(x*TAU),z)
   const color=new T.Color(shades[j]).multiplyScalar(.73+.37*x)
   colors.push(color.r,color.g,color.b)
   if(i&&j){
    const k=i*profile.length+j,prev=k-profile.length
    indices.push(prev-1,k-1,prev,prev,k-1,k)
   }
  }
 }
 geo.setIndex(indices)
 geo.setAttribute('position',new T.Float32BufferAttribute(xyz,3))
 geo.setAttribute('color',new T.Float32BufferAttribute(colors,3));geo.computeVertexNormals()
 const mat=new T.MeshBasicMaterial({side:T.DoubleSide,forceSinglePass:true,vertexColors:true,
  transparent:true,depthWrite:false})
 return batch(group,geo,items,(_,i)=>i%3?0xffffff:0xcde997,pose,mat)
}

const vineSkin=(web,charge)=>paint(charge?[0xbd6612,0xf7bd13,0xfff485,0xffffff]:web?[0x58abcd,0xb9f6ff,0xe2faff,0xffffff]:[0x0d593a,0x279343,0x98d936,0xe6f66c],`
 float v=.16+.21*face+.34*lit+.06*sin(st.x*29.+n.y*2.-phase*4.);
 col=mix(ink,body,smoothstep(-.15,.45,v));
 col=mix(col,light,smoothstep(.44,.75,v));
 col=mix(col,tip,.78*smoothstep(.88,.97,lit));
`)
export function tendrils(c){
 const {g,d,side,s,pts,actor,ground,name,el,eye,r,cam}=c
 const charge=name==='Electroweb',power=name==='Power Whip'
 const web=el==='Bug'||charge,wall=name==='Vine Wall',whip=power||name==='Vine Whip'||name==='String Shot'
 const root=actor?.root.position.clone()||s.clone()
 if(actor)root.y+=Math.max(.32,actor.height*(web?.61:.55))
 const paths=[]
 const highlight=halo(g,charge?0xffd72e:web?0xb4efff:0xb6fb43)
 const length=whip?s.distanceTo(d):1
 let clock=0,life=0,growth=0
 if(whip){
  for(const sign of web?[-1,0,1]:power?[-1,-.46,.46,1]:[-1,1]){
   const offset=root.clone().addScaledVector(side,sign*(web?.042:.156))
   paths.push({
    stroke:plume(g,vineSkin(web),37,9),sign,
    at(u){
     const w=pulse(u)
     const a=u*TAU+clock*4.2
     const p=offset.clone().lerp(d,u)
     const sweep=web?.13:power?.66:.41
     p.addScaledVector(side,sign*(w*sweep*Math.sin(a)+u*.131))
     p.y+=w*(web?.14:power?.71+.29*Math.sin(a*1.45):.32+.14*sign+.22*Math.cos(a*.87)*sign)
     p.addScaledVector(eye,u*u*.21)
     if(!web)p.y+=u*.14*sign*(1-span(clock,.19,.45))
     return p
    }
   })
  }
 }else if(web){
  const center=ground.clone().add(V(0,.46,0))
  for(const tile of pts){
   if(tile.distanceToSquared(ground)<.31)continue
   // Low strands share the centre and follow the height of each snared square.
   for(const sign of [-1,1]){
    const dir=tile.clone().sub(ground)
    const across=V(-dir.z,0,dir.x).normalize()
    const edge=tile.clone().addScaledVector(across,.32*sign)
    paths.push({stroke:plume(g,vineSkin(true,charge),17,5),at:u=>{
     const p=center.clone().lerp(edge,u)
     p.y+=.12*pulse(u)+.05*Math.sin(31*u+17*clock)
     return p
    }})
   }
  }
  for(let i=0;i<8;i++){
   const a=i*PI/4
   paths.push({stroke:plume(g,vineSkin(true,charge),15,5),at:u=>center.clone().add(arc(.71*u,-u*.39+.061*pulse(u),a))})
  }
  for(let i=1;i<=3;i++){
   const k=i/3
   paths.push({stroke:plume(g,vineSkin(true,charge),48,5),at:u=>center.clone().add(arc((.65+.05*Math.cos(u*TAU*8))*k,-.39*k,TAU*u))})
  }
 }else{
  for(const tile of pts)for(let i=0;i<(wall?4:2);i++){
   const outer=!wall&&tile.distanceToSquared(ground)>.31
   if(outer&&i)continue
   const origin=tile.clone().addScaledVector(side,wall?(i-1.5)*.227:0)
   origin.y-=.055
   const a=i*PI+.33*r()
   paths.push({outer,stroke:plume(g,vineSkin(false),23,8),at:u=>{
    const w=wall?.094:outer?.296:.389+.066*pulse(u)
    return origin.clone().add(arc(w,wall?u*(.78+.24*Math.sin(i*2.3)):u*(outer?.237:.59),a+TAU*u*1.09+.24*Math.sin(clock*4)))
   }})
  }
 }
 const count=whip?5:wall?6:4
 const foliage=web?null:leaves(g,paths.flatMap((path,i)=>Array.from({length:count},(_,j)=>({
  path,k:(j+.86)/(count+.33),a:(i+j)%2?1:-1,q:.76+r()*.44
 }))), (o,e,t)=>{
  const w=(whip?.138:wall?.178:e.path.outer?.084:.123)*e.q*ease((growth-e.k)*14)*life
  o.position.copy(e.path.at(e.k)).addScaledVector(side,e.a*w*.55)
  o.position.y+=w*.37
  o.quaternion.copy(cam)
  o.rotateZ(e.a*(.76+e.k*1.63)+.39*Math.cos(10*e.k+t*8))
  o.rotateY(.67*Math.sin(e.k*21+t*4));o.rotateX(.4)
  o.scale.set(w,w*1.14,w)
 })
 return (t,x,j)=>{
  clock=t
  growth=whip?x*(1-span(j,.19,.78)):ease(span(t,.025,.64))
  life=whip?ease(growth*4):1-span(j,.55,1)
  for(const path of paths){
   const width=web?(whip?.022:.032)*g.userData.stroke:power?.09:whip?Math.min(.077,.046+length*.009):wall?.071:path.outer?.031:.044
   path.stroke(t,life,u=>path.at(u*growth),u=>width*(1-.51*u)*life**.64*(1-u**12)**.52)
  }
  foliage?.(t,life)
  highlight(d,.93,.32*pulse(sat(j*2.14)))
 }
}

export function razor(c){
 const {g,s,d,cam,r,eye,up,side}=c
 const blades=Array.from({length:7},(_,i)=>({
  a:i*2.4,k:.68+r()*.47,delay:i*.027,
  trail:ribbon(g,0x2f823a,0xffff9e,13)
 }))
 function path(e,u){
  const p=s.clone().lerp(d,u)
  p.addScaledVector(eye,.21*u)
  p.addScaledVector(side,.6*pulse(u)*Math.cos(e.a+u*1.21))
  p.y+=pulse(u)*(.34+Math.sin(e.a)*.55)
  return p
 }
 const bladesDraw=leaves(g,blades,(o,e,t)=>{
  const x=span(t,e.delay,.33+e.delay)
  o.position.copy(path(e,x))
  o.quaternion.copy(cam)
  o.rotateZ(e.a+x*8);o.rotateX(.67*Math.sin(e.a+x*9))
  const size=.235*e.k*pulse(x)**.41
  o.scale.set(size*1.27,size,size)
 },true)
 return t=>{
  for(const e of blades){
   const u=span(t,e.delay,.33+e.delay)
   e.trail(k=>path(e,sat(u-(1-k)*.315)),.063*e.k,up,pulse(u)*.86)
  }
  bladesDraw(t)
 }
}
