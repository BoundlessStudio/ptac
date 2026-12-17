import * as T from 'three'
import {capsuleStyles} from './balls.js'

const PI=Math.PI
export const capsuleRadius=.202
export function capsule(name){
 const orb=new T.Group(),ultra=name==='Ultra Ball',great=name==='Great Ball'
 const body=(geometry,color,metalness=.24)=>{
  const o=new T.Mesh(geometry,new T.MeshStandardMaterial({color,metalness,roughness:.29}))
  orb.add(o);return o
 }
 const radius=capsuleRadius
 const {shell:lacquer,trim:band,base,seam}=capsuleStyles[name]||capsuleStyles['Poké Ball']
 body(new T.SphereGeometry(radius,30,20,0,PI*2,0,PI*.466),lacquer)
 body(new T.SphereGeometry(radius,30,20,0,PI*2,PI*.534,PI*.466),base)
 body(new T.CylinderGeometry(radius*.996,radius*.996,.046,32),seam||0x151c2b)
 for(const d of [-1,1]){
  const ring=body(new T.TorusGeometry(.198,.007,6,36),band,.61)
  ring.rotation.x=PI*.5;ring.position.y=.031*d
  if(great||ultra){
   const arc=body(new T.TorusGeometry(.201,.016,6,28,PI*.57),band)
   arc.rotation.y=PI*.5+d*.79;arc.rotation.z=.21
  }
 }
 // Only the silhouette and a few bold stripes read at tile size.
 const stripe=(theta,offset,thickness=.009)=>{
  const ring=body(new T.TorusGeometry(radius+.001,thickness,6,28,PI-offset*2),band)
  ring.rotation.order='YXZ';ring.rotation.y=theta;ring.rotation.z=offset
 }
 if(name==='Net Ball'){
  for(let i=0;i<5;i++)stripe(i*PI/5,.12,.007)
  const edge=body(new T.TorusGeometry(radius*.8,.01,6,28),band)
  edge.position.y=radius*.6;edge.rotation.x=PI/2
 }else if(name==='Quick Ball'){
  stripe(PI*.25,.13,.018);stripe(-PI*.25,.13,.018)
 }else if(name==='Dusk Ball'){
  for(let n=0;n<3;n++){
   const node=body(new T.SphereGeometry(.07,16,10),band)
   node.position.set(.155*Math.sin(n*PI*2/3),.095,.155*Math.cos(n*PI*2/3))
  }
 }else if(name==='Timer Ball'){
  stripe(PI*.5,.17,.018)
  const hand=body(new T.SphereGeometry(.052,16,10),0x22374a)
  hand.position.y=radius;hand.scale.y=.55
 }
 const clasp=body(new T.CylinderGeometry(.068,.067,.052,30),seam||0x0b1220)
 clasp.rotation.x=PI*.5;clasp.position.z=.199
 const gem=body(new T.SphereGeometry(.044,18,14),name==='Dusk Ball'?0xff8554:0xfff6d1,.17)
 gem.position.z=.214;gem.scale.z=.66
 gem.material.emissive.setHex(0xffbf4d)
 return {orb,gem}
}


