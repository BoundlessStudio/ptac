import {breakFree} from './action-motion.js'
import * as T from 'three'
import {coord} from './garden.js'
import {disposeGroup} from './sculpt.js'
import {clamp} from './rules.js'
import {capsule,capsuleRadius} from './capsule.js'

const part=(t,from,to)=>clamp((t-from)/(to-from),0,1)
const smooth=t=>t*t*(3-2*t)
const PI=Math.PI
// A tilted spin keeps both halves of the shell readable throughout the throw.
const spinAxis=new T.Vector3(-.4,.11,-.91).normalize()

// The field can move its camera between a tween tick and the actual draw.
// Reproject at the same instant so a foreground ball never lags an orbit.
async function animateBall(field,group,len,tw,frame){
 const {camera,fxToken}=field
 let progress
 const reframe=()=>{
  if(group.visible&&field.fxToken===fxToken)frame(progress,true)
 }
 group.visible=false
 camera.addEventListener('change',reframe)
 try{
  // A newly loaded partner can be drawn before the first animation tick.
  frame(0,false)
  await tw(len,t=>{
   group.visible=field.fxToken===fxToken
   progress=t
   if(group.visible)frame(t,false)
  })
 }finally{
  camera.removeEventListener('change',reframe)
  disposeGroup(group)
 }
}

// The trainer stands behind an orthographic camera. Compose the throw in
// its current view so even an overhead shot has an arc and a sense of depth.
function trainerThrow(camera,orb,goal,progress,phase,trail){
 const returning=phase==='return',t=Math.min(1,progress)
 const landingScale=phase==='catch'?.79:1
 orb.quaternion.copy(camera.quaternion)
 orb.position.copy(goal)
 orb.scale.setScalar(landingScale)
 if(t===1&&!trail)return
 const w=(camera.right-camera.left)/camera.zoom,h=(camera.top-camera.bottom)/camera.zoom
 // Enter beside the camera controls on tall phones, below the frame elsewhere.
 const portrait=h>w,short=Math.min(w,h)
 const span=phase==='catch'?.20:returning?.115:.16
 const diameter=Math.max(short*span*(portrait?1.22:1),2.8*capsuleRadius*landingScale)
 const x0=portrait?w/2+diameter*.6:Math.min(w*.242,h*.44)
 const y0=portrait?-Math.min(h*.255,w*.54):-h/2-diameter*.65
 const z0=-camera.near-diameter*.7
 const {x,y,z}=orb.position.applyMatrix4(camera.matrixWorldInverse)
 const bend=portrait?(x-x0)*.8:.15*short
 const apex=Math.max(y,.065*short,Math.min(h*.32,y+.22*short))
 const lift=returning?.32*short:(Math.sqrt(apex-y0)+Math.sqrt(apex-y))**2
 const sample=(point,p)=>{
  if(p>=1)return point.copy(goal)
  const u=p+.3*p*(1-p),arc=u*(1-u)
  point.set(x0+(x-x0)*u+bend*arc,y0+(y-y0)*u+lift*arc,z0+(z-z0)*p)
  return point.applyMatrix4(camera.matrixWorld)
 }
 sample(orb.position,t)
 orb.rotateZ(-.28*(1-t));orb.rotateOnAxis(spinAxis,2*PI*smooth(t))
 const nearScale=diameter/(2*capsuleRadius)
 orb.scale.setScalar(landingScale+(nearScale-landingScale)*(1-t)**2/(1+1.3*t))
 trail?.forEach((dot,i)=>{
  const p=progress-(i+1)*.016
  dot.visible=p>0&&p<1
  if(dot.visible)sample(dot.position,p)
 })
}

// Animate the already resolved capture, without any additional game RNG.
export async function captureFX(field,ev,len,tw,sound){
 const {b,scene,models,fxToken,camera}=field
 const actor=models.get(ev.target)
 if(!actor)return
 const reduced=field.settings.reduced
 // Conditions are the ones at the instant the ball was thrown. The
 // initiative queue may already have run and advanced a counter.
 if(!reduced&&!ev.asleep&&!ev.flinched&&!ev.paralyzed)actor.play('notice',len*.00026)
 const floor=actor.root.position.clone()
 floor.y=coord(b,b.tiles[ev.to]).y+.23
 const start=actor.root.position.clone()
 const target=start.clone()
 target.y+=Math.max(.21,actor.height*.62)
 const group=new T.Group(),{orb,gem}=capsule(ev.name)
 group.add(orb);scene.add(group)
 const shock=new T.Mesh(new T.RingGeometry(.66,.72,56),new T.MeshBasicMaterial({color:ev.success?0xffe496:0x83eaff,side:T.DoubleSide,transparent:true,depthWrite:false}))
 group.add(shock);shock.rotation.x=-PI*.5;shock.position.copy(floor);shock.position.y-=.17
 const flash=new T.Sprite(new T.SpriteMaterial({color:0xffebb8,map:field.texture,transparent:true,depthWrite:false,blending:T.AdditiveBlending}))
 flash.userData.shared=true;group.add(flash)
 const trail=Array.from({length:17},(_,k)=>{
  const m=new T.Mesh(new T.OctahedronGeometry(.042),new T.MeshBasicMaterial({color:k%3?0xffd046:0xfff9d7,transparent:true,depthWrite:false}))
  group.add(m);return m
 })
 let opened=false,beats=0,resolved=false
 actor.walking=true;actor.ballAnchor=start
 field.inCapture=ev.target
 try{
  await animateBall(field,group,len,tw,(t,reframing)=>{
   const swing=reduced?1:t/.26,fade=smooth(part(t,.26,.404)),fall=part(t,.403,.565)
   const rebound=part(t,.565,.831),finish=part(t,.831,.997)
   const scale=ev.success?1-fade:1-fade+Math.sin(finish*1.72)/Math.sin(1.72)
   actor.root.scale.setScalar(Math.max(.0001,scale))
   actor.root.visible=scale>.005
   actor.root.position.lerpVectors(target,start,scale)
   actor.hp.style.opacity=scale
   actor.ring.visible=scale>.5;actor.shadow.visible=scale>.14
   trainerThrow(camera,orb,target,swing,'catch',reduced||t>=.42?null:trail)
   orb.position.lerp(floor,fall*fall)
   orb.position.y+=.092*Math.abs(Math.sin(rebound*PI*3))*(1-rebound)
   orb.rotateZ(.45*Math.sin(6*PI*rebound))
   orb.scale.setScalar(orb.scale.x+.3*fade-finish*(ev.success?.92:1.09))
   if(!reframing){
    if(t>.26&&!opened){opened=true;sound('absorb')}
    if(t>=.568&&beats<3&&rebound>=beats/3){beats++;sound('clasp')}
    if(finish>0&&!resolved){resolved=true;sound(ev.success?'catch':'release')}
   }
   gem.material.emissiveIntensity=.43+Math.abs(Math.sin(6*PI*rebound))*1.48+Math.sin(finish*PI)*2.2
   flash.position.copy(orb.position)
   flash.material.opacity=.06+.94*Math.max(Math.sin(fade*PI),Math.sin(finish*PI))
   flash.scale.setScalar(.75+1.32*flash.material.opacity)
   shock.visible=finish>0
   shock.scale.setScalar(.14+Math.sqrt(finish)*1.28)
   shock.material.opacity=1-finish
   trail.forEach((m,k)=>{
    if(t<.42){
     if(reduced)m.visible=false
     m.scale.setScalar(1.08-k*.06)
     m.material.opacity=1-fade
    }else{
     m.visible=true
     const angle=k*2.399,r=(.29+.47*(k%4)/3)*Math.sqrt(finish)
     m.position.copy(floor)
     m.position.x+=Math.sin(angle)*r;m.position.z+=Math.cos(angle)*r
     m.position.y+=finish*(1.85+(k%5)*.4)-1.9*finish*finish
     m.scale.setScalar(Math.sin(finish*PI)*1.28);m.scale.y*=1.6
     m.rotation.y=angle+t*13
     m.material.opacity=1-finish*finish
    }
   })
  })
 }finally{
  actor.walking=false;actor.ballAnchor=null
  if(field.fxToken===fxToken){
   field.inCapture=null
   if(!ev.success){
    actor.hp.style.opacity=1;actor.ring.visible=actor.shadow.visible=actor.root.visible=true
    actor.root.scale.setScalar(1);actor.root.position.copy(start)
    const response=breakFree(ev)
    if(response.still)actor.settle(response.pose)
    else if(!reduced)actor.play(response.pose,.49*len/2020)
   }
  }
 }
}

// A trainer switch uses the same capsule geometry as a wild capture. The
// silhouette converges on its own ball and the next partner emerges in blue.
export async function switchFX(field,a,release,len,tw,onOpen){
 const {scene,fxToken,camera}=field
 const start=a.root.position.clone(),point=start.clone()
 point.y+=Math.max(.37,a.height*.83)
 const trainer=!field.settings.reduced&&a.u.side===0&&!a.u.npc&&!a.u.escort&&!a.u.wild
 const group=new T.Group(),{orb,gem}=capsule(a.u.met?.ball||'Poké Ball')
 const tint=release?0x76eeff:0xff6c68
 const flash=new T.Sprite(new T.SpriteMaterial({map:field.texture,color:tint,transparent:true,depthWrite:false,blending:T.AdditiveBlending}))
 flash.userData.shared=true
 const halo=new T.Mesh(new T.RingGeometry(.48,.51,48),new T.MeshBasicMaterial({color:tint,transparent:true,depthWrite:false,side:T.DoubleSide}))
 halo.rotation.x=-PI/2;halo.position.copy(start);halo.position.y+=.08
 group.add(orb,halo,flash);scene.add(group)
 const sparks=Array.from({length:13},(_,i)=>{
  const dot=new T.Mesh(new T.OctahedronGeometry(.049),new T.MeshBasicMaterial({color:i%3?tint:0xfff1c9,transparent:true,depthWrite:false}))
  group.add(dot);return dot
 })
 a.walking=true;a.ballAnchor=start
 try{
  await animateBall(field,group,trainer?len*1.26:len,tw,p=>{
   const progress=release?p:1-p
   const open=trainer?part(progress,.46,1):progress
   if(release&&onOpen&&open>=.32){
    onOpen()
    onOpen=null
   }
   const k=smooth(part(open,trainer?0:.17,.94)),pulse=Math.sin(PI*open)
   const size=Math.max(.001,k+(release?.07*Math.sin(PI*part(open,.68,1)):0))
   a.root.position.lerpVectors(point,start,k);a.root.scale.setScalar(size)
   a.ring.visible=a.shadow.visible=k>.65;a.hp.style.opacity=String(k)
   if(trainer)trainerThrow(camera,orb,point,progress/.46,release?'send':'return')
   else{
    orb.position.copy(point);orb.quaternion.copy(camera.quaternion)
    orb.scale.setScalar(Math.min(1,open*9))
   }
   orb.position.y+=pulse*.12
   orb.scale.multiplyScalar(Math.sin(PI*Math.min(.5,2.1*(1-open))))
   orb.rotateZ(.46*pulse)
   gem.material.emissiveIntensity=1+6*pulse
   flash.position.lerpVectors(point,start,k*.48);flash.scale.setScalar(.45+1.7*pulse);flash.material.opacity=pulse*.94
   halo.scale.setScalar(.3+1.28*k);halo.material.opacity=pulse
   sparks.forEach((o,i)=>{
    const angle=i*2.399+1.8*k,r=(.4+.09*(i%5))*k
    o.position.copy(point);o.position.x+=Math.sin(angle)*r;o.position.z+=Math.cos(angle)*r
    o.position.y+=k*(.25*(i%5)-.72)
    o.scale.set(pulse,pulse*1.8,pulse);o.material.opacity=pulse
   })
  })
 }finally{
  a.ballAnchor=null
  if(field.fxToken===fxToken){
   a.walking=false
   if(release){
    a.root.position.copy(start);a.root.scale.setScalar(1)
    a.ring.visible=a.shadow.visible=true;a.hp.style.opacity='1'
   }
  }
 }
}
