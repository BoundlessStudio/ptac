import {biteAnchors} from './berry-anchors.js'
import {weatherResponse} from './kanto/wild-sense.js'
import * as T from 'three'
import {disposeGroup} from './sculpt.js'
import {grassBrush} from './grass.js'
import {V,arc,batch,ease,pulse,span,PI,TAU,rgba,mesh,slashShape,leafShape} from './fx-parts.js'
import {glance,restingPose,statusAccents} from './action-motion.js'

const palette={
 sleep:[0x909ffe,0xe4ebff],daze:[0xffcc35,0xfffadd],burn:[0xff5c27,0xffd134],poison:[0xaa5be7,0xf096ff],
 snare:[0xbfed59,0x56c878],up:[0x75dcff,0xd8f9ff],down:[0xff925c,0xffdb9d],guard:[0x75deff,0xf2ffff],
 regen:[0x89ffa1,0xe2ffbb],low:[0xff6854,0xffc099],recharge:[0x8ca2dc,0xffc473],
 energy:[0x68ebff,0xfff4a9],interrupt:[0xff7aad,0xffedd9],item:[0xfbe76c,0x87ffff],
 combo:[0xffa927,0xffffba],strong:[0xff9345,0xffefb2],block:[0x68aaff,0xe2f8ff],shiny:[0xffdc3f,0xffffee],
 ally:[0x32ffc1,0xd6fff8],rival:[0xea8cff,0xffdeff]
}
const row=n=>Array.from({length:n},(_,i)=>i/n)
const polygon=points=>{
 const s=new T.Shape()
 for(const [i,p] of points.entries())if(i)s.lineTo(...p);else s.moveTo(...p)
 s.closePath()
 return new T.ShapeGeometry(s)
}
function shape(kind){
 if(kind==='sleep'){
  const s=new T.Shape()
  s.moveTo(.48,.85)
  s.bezierCurveTo(-1.4,1.15,-1.4,-1.3,.26,-.93)
  s.lineTo(.77,-.58)
  s.bezierCurveTo(-.45,-.59,-.5,.55,.48,.85)
  return new T.ShapeGeometry(s,7)
 }
 if(kind==='up'||kind==='down')return polygon([[-1,-.1],[0,.7],[1,-.1],[1,-.62],[0,.05],[-1,-.62]])
 if(kind==='recharge'||kind==='energy')return polygon([[-.13,1],[-.64,-.14],[0,-.14],[-.12,-1],[.67,.19],[.12,.2],[.44,1]])
 if(kind==='daze')return slashShape(5,.48)
 if(kind==='poison')return new T.SphereGeometry(1,8,5)
 if(kind==='snare')return leafShape()
 if(kind==='guard'||kind==='block')return polygon([[-.78,.61],[0,.98],[.78,.61],[.71,-.3],[0,-1],[-.71,-.3]])
 if(kind==='burn')return new T.OctahedronGeometry(1)
 if(kind==='low'||kind==='regen')return polygon([[-1,.32],[-.32,.32],[-.32,1],[.32,1],[.32,.32],[1,.32],[1,-.32],[.32,-.32],[.32,-1],[-.32,-1],[-.32,-.32],[-1,-.32]])
 return slashShape()
}
function emblem(group,a,kind,index){
 const sign=kind==='guard'||kind==='snare',daze=kind==='daze'
 const tints=palette[kind],height=Math.max(.48,a.height),r=Math.min(.77,(a.radius||.45)*.8+.11)
 const draw=batch(group,shape(kind),row(sign?5:daze||kind==='burn'?4:3),(_,i)=>tints[i%2],(o,k,t)=>{
  const p=(k+t*(sign?.16:.47))%1,ang=TAU*k+.31+index*2.7
  const arcAngle=ang+t*(daze?2.5:.72)
  const y=sign?.12+Math.sin(arcAngle*3)*.035:daze?height*.88+.108:
   kind==='burn'?height*p*.73+.1:height*.49+((kind==='down'?1-p:p)*.56)
  o.position.copy(arc(r*(sign?1.14:1),y,arcAngle))
  o.rotation.set(0,-arcAngle+PI*.5,kind==='down'?PI:0)
  const s=(sign?.084:.074)*(sign||daze?1:pulse(p))
  o.scale.set(s,kind==='burn'?s*1.54:s,s)
 })
 return t=>draw(t,sign?.9:.82)
}

// Three independent orbits can mask a small partner. Gather concurrent
// effects into a single draw, in two camera-facing arcs beside the body.
// All symbols stay present, including when the animation clock is still.
function stackedEmblems(group,a,keys){
 const geo=new T.BufferGeometry(),points=[],colors=[]
 const rows=Math.ceil(keys.length/2),step=Math.min(.186,.83/rows)
 const radius=Math.max(.275,Math.min(.59,(a.radius||.4)*.85))
 const size=step*.39
 keys.forEach((kind,i)=>{
  const layer=Math.floor(i/2),side=i%2?1:-1
  const y=(.5*(Math.ceil((keys.length-i%2)/2)-1)-layer)*step
  const x=side*(radius+.035-y*y*.52)
  const icon=shape(kind),pos=icon.attributes.position
  const bottom=new T.Color(palette[kind][0]),top=new T.Color(palette[kind][1])
  const dir=kind==='down'?-1:1
  for(let j=0;j<(icon.index?.count||pos.count);j++){
   const k=icon.index?icon.index.getX(j):j
   points.push(x+dir*pos.getX(k)*size,y+dir*pos.getY(k)*size,radius+pos.getZ(k)*size)
   const c=bottom.clone().lerp(top,Math.max(0,pos.getY(k))*.85)
   colors.push(c.r,c.g,c.b)
  }
  icon.dispose()
 })
 geo.setAttribute('position',new T.Float32BufferAttribute(points,3))
 geo.setAttribute('color',new T.Float32BufferAttribute(colors,3))
 const mat=rgba(0xffffff,.94)
 mat.vertexColors=true
 const marks=mesh(group,geo,mat)
 marks.name='Condition stack'
 marks.userData.kinds=keys
 return (t,camera)=>{
  if(camera)group.quaternion.copy(a.root.quaternion).invert().multiply(camera.quaternion)
  group.position.y=Math.max(.32,step*rows*.5,a.height*.44)+.014*Math.sin(t*1.8)
 }
}
export function statusFX(a,charge){
 a.rest(restingPose(a.u,charge))
 const keys=statusAccents(a.u,charge).filter(k=>k!=='charge')
 const key=keys.join(' ')
 if(a.accents?.key===key)return
 a.accents?.dispose()
 a.accents=null
 if(!key)return
 const g=new T.Group()
 g.name='Conditions'
 a.root.add(g)
 const stack=keys.length>2&&stackedEmblems(g,a,keys)
 const paint=stack?[]:keys.map((k,i)=>emblem(g,a,k,i))
 a.accents={key,paint(t,camera){
  g.visible=!a.walking&&!a.root.userData.fainted
  if(!g.visible)return
  if(stack)stack(t,camera)
  else for(let i=0;i<paint.length;i++)paint[i](t+i*.42)
 },dispose:()=>disposeGroup(g)}
}
export function livingIdle(a,time,field){
 if(a.walking||!a.settled||field.playing||a.motion!=='idle'||a.root.userData.fainted||
    field.settings.reduced||field.covered||field.editor||field.b.end||field.shot||a.u.hp<=.22*a.u.max||a.aura||a.u.stages||Object.keys(a.u.status).length)return
 // Respond once when the matching weather starts, including an arrival
 // under that sky. A sleeping or charging bird keeps its required pose.
 const sky=field.b.weather
 if(a.skySeen!==sky){
  if(!weatherResponse({id:a.model},sky))a.skySeen=sky
  else if(a.actions.snarl){
   a.skySeen=sky
   a.lookAt=time+10
   a.play('snarl',1.26)
   return
  }
 }
 if(!a.lookAt)a.lookAt=time+4.7+(a.u.uid*1.89)%6
 if(time<a.lookAt)return
 a.lookAt=time+9.2+(a.u.uid*3.1)%5
 const n=a.idleCount=(a.idleCount||0)+1
 const take=glance({...a.u,id:a.model},field.b.weather,n)
 if(a.actions[take])a.play(take,Math.min(2.1,Math.max(.78,a.actions[take].getClip().duration)))
}

export async function burst(field,a,kind,ms,tw,reverse=false){
 if(!a||field.settings.reduced||!palette[kind])return
 const g=new T.Group(),token=field.fxToken
 const colors=palette[kind],arrival=kind==='ally'||kind==='rival'
 const glimmer=arrival||kind==='item'||kind==='shiny'||kind==='combo'
 const h=a.height
 g.name='Signal '+kind
 field.scene.add(g)
 const floor=a.root.position.clone()
 const draw=batch(g,shape(kind),row(glimmer?11:6),(_,i)=>colors[Number(i%3>0)],(o,k,p)=>{
  const t=reverse?1-p:p
  o.position.copy(arrival?floor:a.root.position).add(arc((.17+ease(t)*.46)*(arrival?1-t*.5:1),
   h*(arrival?.21:.42)+t*(.45+.52*Math.sin(k*13)**2),k*TAU+t*.86))
  o.quaternion.copy(field.camera.quaternion)
  if(glimmer)o.rotateZ(t*2+3*k)
  o.scale.setScalar(pulse(Math.min(1,p*1.1-k*.09))*(kind==='shiny'?.14:.088))
 })
 try{
  await tw(ms,p=>{
   g.visible=token===field.fxToken
   if(!g.visible)return
   draw(p,.91)
   if(arrival)a.root.scale.setScalar(Math.max(.002,reverse?1-p*p:ease(p)))
  })
 }finally{disposeGroup(g)}
}
const colors={'Sitrus Berry':0xffb32e,'Lum Berry':0x7cd637,'Leppa Berry':0xf44b39}
export async function eatBerry(field,a,ev,ms,tw){
 if(!a||field.settings.reduced||a.root.userData.fainted)return
 const token=field.fxToken,g=new T.Group()
 const cocoon=a.model===11||a.model===14
 const blocked=ev.asleep||ev.flinched||ev.paralyzed
 const pose=ev.name!=='Sitrus Berry'&&a.actions.nibble?'nibble':'eat'
 const chew=!cocoon&&!blocked&&a.actions[pose]
 let swallowed=false
 if(chew){
  a.play(pose,ms*.001)
  a.gesture('bite',ms*.00077)
 }
 const start=a.root.rotation.z
 // Each attachment is relative to a moving joint on the displayed rig.
 // Transform uses this rig too, independently of the original species.
 const [joint,x,y,z]=biteAnchors[a.model]||['EffMouth01',0,0,0]
 const mouth=a.body.getObjectByName(joint)
 const radius=Math.max(.064,Math.min(.105,.043+a.height*.047))
 const scale=radius/.098
 const fruit=mesh(g,new T.DodecahedronGeometry(.098,1),new T.MeshStandardMaterial({color:colors[ev.name]||colors['Leppa Berry'],roughness:.46}))
 const leaf=mesh(g,leafShape(),rgba(0x9deb45))
 const sparks=batch(g,new T.OctahedronGeometry(.028),row(8),(_,i)=>i%2?0xffed99:0xf38d41,(o,k,p)=>{
  o.position.copy(fruit.position).add(arc(p*.24,pulse(p)*.14-p*p*.09,TAU*k).multiplyScalar(scale))
  o.scale.setScalar((1-p)*scale)
 })
 g.name='Berry'
 field.scene.add(g)
 try{
  await tw(ms,p=>{
   g.visible=field.fxToken===token&&a.root.visible
   if(!g.visible)return
   if(chew&&!swallowed&&p>=.77&&a.motion===pose&&!a.walking&&!a.root.userData.fainted){
    swallowed=true
    const finish=ev.name==='Leppa Berry'?'energy':ev.name==='Lum Berry'?'cleanse':'swallow'
    a.gesture(finish,ms*.00023)
   }
   const bite=span(p,.48,.93),open=span(p,0,.18)
   const target=mouth?mouth.localToWorld(V(x,y,z)):(a.head?.getWorldPosition(V())||a.root.position.clone().add(V(0,a.height*.53,0)))
   const approach=1-ease(span(p,.09,.62))
   const size=ease(open)*(1-bite)*scale
   // Enter from just below the face, then settle into the bite as the
   // berry breaks apart. A short travel keeps small partners readable.
   fruit.position.copy(target).add(arc(radius*(.26+2.35*approach),-radius*.96*approach,PI/2-a.root.rotation.y))
   fruit.position.y=Math.max(fruit.position.y,a.root.position.y+radius*1.06)
   fruit.scale.setScalar(size)
   leaf.position.copy(fruit.position).add(V(.042,.085,0).multiplyScalar(size))
   leaf.rotation.z=.56;leaf.rotation.y=p
   leaf.scale.setScalar(.077*size)
   sparks(bite,pulse(bite))
   if(cocoon&&!blocked)a.root.rotation.z=start+.088*pulse(p)*Math.sin(TAU*p)
  })
 }finally{
  if(cocoon)a.root.rotation.z=start
  disposeGroup(g)
 }
}

// A travel accent belongs to one step. The animation settles before the
// ring becomes interactive, with no persistent decals to cover tile ranges.
export function stepFX(field,kinds,path,actor){
 if(field.settings.reduced||!kinds.some(Boolean))return
 const brush=actor&&field.garden?.grass&&grassBrush(field.garden.grass,path,actor)
 const group=new T.Group(),traits={
  grass:[0x95d85c,0x509f31],snow:[0xfffeff,0xb1e5ff],sand:[0xf9db94,0xe99d5d],earth:[0x643928,0xba8052],
  wake:[0x89f8ff,0xffffff],splash:[0x41caff,0xedffff],emerge:[0xa2fcff,0xffffff]
 }
 group.name='Footfall'
 group.userData.surfaces=[...new Set(kinds.filter(Boolean))]
 field.scene.add(group)
 const painters=[]
 for(const kind of new Set(kinds.filter(Boolean))){
  const grass=kind==='grass',water=['wake','emerge','splash'].includes(kind)
  const marks=kinds.flatMap((k,i)=>k===kind?row(8).map(n=>({n,i})):[])
  const geo=grass?leafShape():water?new T.OctahedronGeometry(1,1):new T.DodecahedronGeometry(1)
  painters.push(batch(group,geo,marks,(_,i)=>traits[kind][i%2],(o,{n,i},t)=>{
   const phase=span(t,i+.14,i+1.15)
   const size=pulse(phase)*(grass?.104:water?.05:.061)
   o.position.lerpVectors(path[i],path[i+1],.49+Math.sin(n*12)*.19)
   o.position.add(arc(.08+phase*.36+n*.06,.02+pulse(phase)*(kind==='splash'?.33:grass?.14:.12),TAU*n))
   o.rotation.set(n*3,phase*3,grass?1.3-phase:phase*2)
   o.scale.set(size,water?size*1.58:size,size)
  }))
 }
 return {paint(t){
  brush?.paint(t)
  for(const paint of painters)paint(t*kinds.length)
 },dispose(){brush?.dispose();disposeGroup(group)}}
}
