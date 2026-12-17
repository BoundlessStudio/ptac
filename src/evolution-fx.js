import * as T from 'three'
import {color,clamp} from './rules.js'
import {species} from './roster.js'

// The two skinned bodies keep their own idle and victory poses. A pearl of
// light conceals the cut. No shared material, bone or texture is modified.
export function evolutionScene(scene,before,after,id){
 const group=new T.Group()
 scene.add(before.root,group)
 after.root.visible=false
 const tint=new T.Color(color(species[id].types[0])).lerp(new T.Color(0xc8faff),.44)
 const glow=new T.Color(0xe4fdff),sun=new T.Color(0xffdc75)
 const meshes=[]
 const make=(shape,c,blend=T.AdditiveBlending)=>{
  const mat=new T.MeshBasicMaterial({color:c,transparent:true,opacity:0,depthWrite:false,blending:blend})
  const mesh=new T.Mesh(shape,mat)
  group.add(mesh);meshes.push(mesh)
  return mesh
 }
 const pearl=make(new T.SphereGeometry(1,44,24),0xf4ffff,T.NormalBlending)
 pearl.renderOrder=5
 const circle=new T.TorusGeometry(1,.022,6,72)
 const rings=Array.from({length:3},(_,i)=>make(circle,[tint,glow,sun][i]))
 const jewel=new T.OctahedronGeometry(.048,0)
 const sparks=Array.from({length:44},(_,i)=>make(jewel,[glow,tint,sun,glow][i%4]))
 const mats=new Map()
 for(const body of [before,after])body.root.traverse(o=>{
  if(o.isMesh&&o.material.emissive)mats.set(o.material,o.material.emissive.clone())
 })
 let time=0,changed=false,done=false
 const ramp=(t,d)=>T.MathUtils.smoothstep(time,t,t+d)
 function finish(){
  if(done)return
  done=true
  after.root.visible=true
  for(const [mat,c] of mats)mat.emissive.copy(c)
  before.dispose()
  group.removeFromParent()
  for(const m of meshes)m.material.dispose()
  circle.dispose();jewel.dispose();pearl.geometry.dispose()
 }
 function tick(dt){
  time+=dt
  if(time>=2.45){finish();return after}
  if(time>=1.05&&!changed){
   changed=true
   before.root.visible=false;after.root.visible=true
   after.play('victory',1.44)
  }
  const actor=changed?after:before
  const light=ramp(.15,.76)*(1-ramp(1.11,.53))
  const flare=ramp(.54,.47)*(1-ramp(1.09,.41))
  const r=.79
  for(const [mat,c] of mats)mat.emissive.copy(c).lerp(glow,light).multiplyScalar(1+2*light)
  pearl.material.opacity=flare
  pearl.scale.setScalar(r*(.5+.69*flare))
  for(const [i,o] of rings.entries()){
   const q=clamp((time-i*.17)/1.7,0,1)
   o.material.opacity=.75*Math.sin(Math.PI*q)
   o.rotation.set(1.35+Math.sin(i*2.1+time*4)*.37,i*.98,time)
   o.position.y=(q-.5)*r*1.6
   o.scale.setScalar(r*(.78+Math.sin(q*Math.PI)*.45))
  }
  for(let i=0;i<sparks.length;i++){
   const p=sparks[i]
   const rising=i<24,q=rising?clamp((time-(i%8)*.045)/1.26,0,1):clamp((time-1-(i%5)*.034)/1.26,0,1)
   const theta=i*2.4+(rising?4:.84)*q
   const radius=r*(rising?1.14-.82*q:.1+q*(1.2+(i%7)/6))
   const opacity=Math.sin(q*Math.PI)
   p.position.set(radius*Math.cos(theta),r*(rising?2.2*q-1:Math.sin(i*8.96)*q*2.4-q*q*.6),radius*Math.sin(theta))
   p.scale.set(.62,2.1,.66).multiplyScalar(opacity*(1+(i%5)*.18))
   p.rotation.set(.13*theta,q*3.5,rising?-.13*theta:theta)
   p.material.opacity=opacity
  }
  return actor
 }
 function frame(lens,pitch,aspect){
  // Use the same projected centre as the rig. Tails and wings can extend
  // far beyond the body and affect the camera as the victory pose starts.
  group.position.set(lens.x,lens.y*Math.cos(pitch),-lens.y*Math.sin(pitch))
  group.scale.setScalar(lens.half*Math.min(1,aspect))
 }
 return {finish,tick,frame,get done(){return done},get changed(){return changed}}
}

