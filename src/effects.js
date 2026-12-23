import * as T from 'three'
import {supply} from './fx-items.js'
import {itemMotions} from './item-motion.js'
import {biteAnchors} from './berry-anchors.js'
import {coord} from './garden.js'
import {disposeGroup} from './sculpt.js'
import {color,rng,moves} from './rules.js'
import {choreography} from './skill-style.js'
import {V,arc,sat,pulse,ease,span,PI,TAU,ribbon,batch,dropShape,leafShape,slashShape} from './fx-parts.js'
import {beam,splash} from './fx-beams.js'
import {halo} from './fx-paint.js'
import {blaze,conflagration} from './fx-fire.js'
import {palettes} from './fx-palette.js'
import {spray,seeds,sphere,pulses,powerGem,mist,tears} from './fx-flight.js'
import {surf,pump} from './fx-water.js'
import {lightning} from './fx-electric.js'
import {tendrils,razor} from './fx-garden.js'
import {vortex,wind,callWeather} from './fx-elements.js'
import {strike} from './fx-impact.js'
import {mind,drain} from './fx-mystic.js'
import {stars,bubbles,venom,thorn,lash,swarm} from './fx-projectiles.js'
import {blessing} from './fx-care.js'
import {triplet,bind,tailWhip,thunderWave} from './fx-motion.js'
import {earth,freeze,frost} from './fx-earth.js'

function mineral({style,name}){
 return ['rock','breach','stone'].includes(style)||name==='Rock Slide'||name==='Smack Down'
}

// A restrained accent on affected cells. On large fields delay it slightly
// with distance so the wave direction is legible at battle zoom.
function contact(c){
 const {el,g,pts,d,r,cam,support,style,tint,light,name}=c
 const wet=el==='Water',fire=el==='Fire',plant=el==='Grass'||el==='Bug'
 if(style==='supply'||mineral(c)||el==='Ice'||['swirl','weather','wind','warp','drain','sleep','glow','hymn','shield','stars','venom','seeds','spray','pulse','sphere','mist','bubbles','tears'].includes(style)||name==='Synthesis')return
 if((['cuts','dash','jaw','rush'].includes(style)&&name!=='Razor Leaf'&&pts.length<2)||style==='arc'||wet&&['jet','crest'].includes(style))return
 const earth=el==='Ground'||el==='Rock'
 const dust=[]
 for(const [i,q] of pts.entries()){
  const delay=i?Math.min(.28,q.distanceTo(d)*.067):0
  for(let k=0;k<(fire?5:support?4:pts.length>18?3:pts.length>6?6:13);k++){
   const a=r()*TAU
   dust.push({p:q,angle:a,v:arc(.16+r()*(fire?.36:.67),.24+r()*(fire?.44:.86),a),delay:delay+r()*.08,size:.034+r()*.057})
  }
 }
 const geo=earth?new T.DodecahedronGeometry():plant?leafShape():wet?dropShape():slashShape(4,.26)
 const drops=batch(g,geo,dust,(e,i)=>i%4===0?0xfffee0:earth?(i%2?0x805b40:0xce9866):i%2?tint:light,(o,e,t)=>{
  const x=span(t,e.delay,1)
  const z=e.v.y*(support?x:fire?x*1.31:x*(1-x)*3.1)
  o.position.copy(e.p).addScaledVector(e.v,ease(x))
  o.position.y=e.p.y+.11+z
  if(plant||earth)o.rotation.set(e.angle+x*8,x*5,e.angle+x*10)
  else {o.quaternion.copy(cam);o.rotateZ(e.angle+x*(wet?PI:fire?.24:4.7))}
  const s=pulse(x)**.57*e.size*(fire?.67:1)
  o.scale.set(s*(plant?1.64:1),s*(wet||fire?1.59:1),s)
 },earth)
 return t=>drops(t,Math.min(1,t*18)*(1-t*t))
}

// The family sets the choreography and still permits a different physical
// action for members with the same cast timing (e.g. Wrap and Tri Attack).
const specific={
 'Tri Attack':triplet,'Thunder Wave':thunderWave,Bind:bind,'Tail Whip':tailWhip,
 'Razor Leaf':razor,'Sky Attack':wind
}
const renderers={
 supply,
 spray,mist,tears,sphere,pulse:pulses,gem:powerGem,burst:conflagration,cinder:blaze,torch:blaze,
 stars,seeds,bubbles,venom,beam,frost,rock:earth,breach:earth,stone:earth,falling:earth,
 hop:splash,crest:surf,swirl:vortex,arc:lightning,twine:tendrils,weather:callWeather,wind,
 dash:strike,cuts:strike,jaw:strike,rush:strike,drain,mind,warp:mind,wisp:mind,shade:mind,
 glow:blessing,hymn:blessing,shield:blessing,sleep:blessing,jet:pump,lash,bloom:swarm,thorn
}
function signature(context){
 const draw=specific[context.name]||renderers[context.style]
 return draw(context)
}

export async function elementFX(field,ev,len,tw){
 const {b,scene,fxToken,camera}=field
 const {name,element:el}=ev,design=choreography(ev)
 const a=field.models.get(ev.uid)
 const g=new T.Group()
 // The first animation sample runs on the next frame. Do not render the
 // unposed geometry at the world origin while waiting for that sample.
 g.name='Skill · '+name;g.visible=false;scene.add(g)
 let restore
 try{
  // A narrow trail should survive the small screen and the Low pixel ratio.
  // Only the line weight changes. Paths and targets keep their world scale.
  const sampling=(field.pix||80)*Math.min(1,field.gfx.getPixelRatio())
  g.userData.stroke=Math.max(1,Math.min(1.47,Math.sqrt(53/sampling)))
  const cells=ev.cells?.length?ev.cells:[ev.to]
  const pts=cells.filter(i=>b.tiles[i]).map(i=>coord(b,b.tiles[i],.093))
  const s=a?a.root.position.clone().add(V(0,Math.max(.24,a.height*.64),0)):coord(b,b.tiles[ev.i],.49)
  const ground=coord(b,b.tiles[ev.to],.04),d=ground.clone().add(V(0,.4,0))
  // Read the displayed pose. Events can already have pushed, recalled or
  // fainted a target in the battle state before its reaction plays.
  const target=Array.from(field.models.values()).find(model=>{
   const p=model.root.position,reach=.48
   return Math.max(Math.abs(p.x-d.x),Math.abs(p.z-d.z))<reach
  })
  const height=target?.height||.78
  if(target)d.y=target.root.position.y+Math.max(.24,height*.51)
  // Follow the animated head on breath attacks. A few species have
  // multiple faces or no mouth joint. Those use the fitted body origin.
  const bulb=name==='Solar Beam'&&a?.model<=3
  if(bulb)s.y=a.root.position.y+a.height*.99
  const source=a&&!bulb&&!design.support&&(name==='Lick'||['beam','jet','torch','cinder','spray','burst','seeds','sphere','pulse','bubbles','venom','wisp','arc','thorn','frost'].includes(design.style))
  const socket=source&&[109,110,116].includes(a.model)&&(
   a.model===110&&name==='Sludge Bomb'&&a.repeat?['spine_b_02',0,0,.22]:biteAnchors[a.model])
  const mouth=source&&(socket?a.body.getObjectByName(socket[0]):
   ['EffMouth01','center_nose','nose','jaw','lower_jaw','head','Head'].map(n=>a.body.getObjectByName(n)).find(Boolean))
  const jaw=mouth&&a.body.getObjectByName('jaw')
  const readSource=()=>{
   if(!mouth)return
   if(socket){mouth.localToWorld(s.set(socket[1],socket[2],socket[3]));return}
   mouth.getWorldPosition(s)
   if(mouth!==jaw&&jaw&&['center_nose','nose'].includes(mouth.name)){
    // Keep the stream at the lip even when the lower jaw swings open.
    s.lerp(jaw.getWorldPosition(V()),.24)
    s.y-=Math.min(.058,a.height*.066)
   }
  }
  readSource()
  const sockets=a?.model===9&&name==='Hydro Pump'?['left_feeler_b_02','right_feeler_b_02'].map(n=>a.body.getObjectByName(n)):[]
  const nozzles=sockets.every(Boolean)?sockets.map(joint=>joint.getWorldPosition(V())):[]
  const ahead=d.clone().sub(s).setY(0).normalize()
  if(!ahead.lengthSq())ahead.set(0,0,1)
  const cam=camera.quaternion.clone()
  const side=V(ahead.z,0,-ahead.x),up=V(0,1,0),right=V(),eye=V()
  const faceCamera=()=>{
   cam.copy(camera.quaternion)
   up.set(0,1,0).applyQuaternion(cam)
   right.set(1,0,0).applyQuaternion(cam)
   eye.set(0,0,1).applyQuaternion(cam)
  }
  faceCamera()
  const lamp=field.skillLight
  if(lamp){lamp.userData.cast=g.id;lamp.intensity=0}
  const illuminate=(p,color,power,range=2.5)=>{
   if(lamp?.userData.cast!==g.id)return
   lamp.position.copy(p);lamp.color.set(color);lamp.distance=range
   lamp.intensity=field.settings?.reduced?0:Math.max(0,power)
  }
  const tint=itemMotions[name]?.tint??color(el),light=new T.Color(tint).lerp(new T.Color(0xfffefa),.51)
  const r=rng(ev.i*5003+ev.to*976+name.length)
  const tileAt=p=>{
   const x=Math.round(p.x+(b.w-1)*.5),z=Math.round(p.z+(b.h-1)*.5)
   return x>=0&&x<b.w&&z>=0&&z<b.h&&b.tiles[z*b.w+x]
  }
  const floor=(p,fallback)=>{
   const tile=tileAt(p)
   return tile?coord(b,tile,.044).y:fallback
  }
  const wetAt=p=>['water','marsh'].includes(tileAt(p)?.kind)
  const wet=wetAt(ground)
  // Give contact moves a short weight shift in model space. Never move
  // the board root, marker or hit box. Movement owns the pose once begun.
  const lean=a&&!field.settings?.reduced&&!a.u.boss&&a!==target&&
   ['rush','cuts','jaw'].includes(design.style)&&a.root.position.distanceTo(ground)<1.28
  const stance=a?.stance
  const previous=a?.show.userData.shift
  const rest=lean&&(previous?.stance===stance&&previous?.rest||a.show.position.clone())
  const offset=lean&&ahead.clone().applyQuaternion(a.root.quaternion.clone().invert())
  if(lean){
   a.show.userData.shift={id:g.id,stance,rest}
   restore=()=>{
    if(a.show.userData.shift?.id!==g.id)return
    if(!a.walking&&a.stance===stance)a.show.position.copy(rest)
    delete a.show.userData.shift
   }
  }
  const data={...design,palette:palettes[el]||palettes.Normal,floor,wet,wetAt,s,d,g,r,ground,height,target,actor:a,right,eye,illuminate,surface:a?a.root.position.y+.05:s.y-.44,pts,cam,side,up,ahead,tint,light,name,el,nozzles}
  if(ev.inBall)data.ball=b.units.find(v=>v.uid===ev.recipient)?.met?.ball||'Poké Ball'
  const animate=signature(data),hop=design.style==='hop',impact=hop?null:contact(data),shards=el==='Ice'&&!['weather','sleep','mist'].includes(design.style)?freeze(data):null
  const start=halo(g,tint),finish=halo(g,tint)
  const sparkle=V()
  const hit=design.impact
  await tw(len,t=>{
   if(field.fxToken!==fxToken){g.visible=false;return}
   g.visible=true
   const x=sat(t/hit),j=span(t,hit,1)
   faceCamera()
   if(lean&&a.show.userData.shift?.id===g.id&&a.stance===stance&&!a.walking){
    const reach=design.style==='rush'?.16:.094
    const k=x*x*(1-ease(j*1.93))
    a.show.position.copy(rest).addScaledVector(offset,reach*k)
    a.show.position.y+=.032*pulse(t*1.95)
   }
   if(x<1||['jet','beam','torch','spray'].includes(design.style)||name==='Lick'){
    readSource()
    for(const [i,tip] of nozzles.entries())sockets[i].getWorldPosition(tip)
   }
   const charge=pulse(x),shine=pulse(sat(j*2.36))
   if(!hop&&name!=='Transform'){
    const flash=design.support?.24:design.heavy?.82:.49
    start(s,.77+charge*.61,.18*charge)
    finish(d,1+shine*(design.heavy?.94:.51),.17*shine)
    sparkle.lerpVectors(s,d,x).addScaledVector(eye,.22)
    sparkle.y+=.16
    illuminate(sparkle,tint,flash*(.48*charge+shine))
   }
   animate(t,x,j);impact?.(j);shards?.(j)
  })
 }finally{
  restore?.()
  if(field.skillLight?.userData.cast===g.id){
   field.skillLight.userData.cast=null;field.skillLight.intensity=0
  }
  disposeGroup(g)
 }
}

// A pending cast stays attached to the caster. Its striped target remains
// fixed on the terrain. Removing the order (including interruption) clears it.
export function chargeAura(a,order){
 const g=new T.Group(),h=Math.max(.42,a.height),tint=color(moves[order.name].type)
 a.root.add(g)
 const sparks=batch(g,slashShape(4,.36),Array.from({length:9},(_,i)=>({k:i/9})),
  (_,i)=>i%3?tint:0xfffbcc,(o,e,t)=>{
   const p=(e.k+t*.57)%1
   o.position.copy(arc(Math.min(.87,.24+(a.radius??.46)*.67)*(.92-.4*p),.09+h*.97*p,t*2.7+e.k*TAU))
   o.rotation.set(-.5,t*1.37+e.k,0)
   o.scale.setScalar(.065*pulse(p))
  })
 const orbit=ribbon(g,tint,0xfff5d8,41)
 return {name:order.name,paint(t){
  const r=.49
  sparks(t)
  orbit(k=>arc(r,.064+.04*pulse(k),k*5.54+t*3.1),.031,k=>arc(1,0,k*5.54+t*3.1),.88)
 },dispose:()=>disposeGroup(g)}
}

export function crossingWake(field,a,from,to,dash=false){
 const g=new T.Group(),dir=to.clone().sub(from).setY(0).normalize(),side=V(dir.z,0,-dir.x)
 field.scene.add(g)
 const waves=Array.from({length:4},(_,i)=>ribbon(g,dash?0xffb23d:0x5de3ff,0xfffff0,18))
 return {paint(p,prev=from,next=to,amount=1){
  dir.copy(next).sub(prev).setY(0).normalize()
  side.set(dir.z,0,-dir.x)
  waves.forEach((draw,i)=>{
   const sg=i%2?1:-1
   const k=i>>1
   draw(x=>{
    const q=a.root.position.clone().addScaledVector(dir,-x*(.67+.36*k))
    q.addScaledVector(side,sg*(.21+.11*k+.26*x))
    q.y+=dash?.22+k*.18:.041+.03*k+.04*Math.sin(p*15+6*x)
    return q
   },dash?.039:.053,dash?V(0,1,0):side,pulse(p)*.96*amount)
  })
 },dispose:()=>disposeGroup(g)}
}

// A brief field entrance for a shiny partner. Wild partners get a quiet
// glint between turns, useful when two palettes are very similar.
export function shinyEntrance(a){
 const g=new T.Group(),face=new T.Quaternion()
 g.name='Shiny entrance';a.root.add(g)
 let clock=0
 const motes=Array.from({length:10},(_,i)=>({id:i,angle:i*TAU/10,lag:(i*3%10)*.043}))
 const paint=batch(g,slashShape(4,.215),motes,e=>e.id%3?0xfff3a4:0xfffeff,(o,e,p)=>{
  const opening=p<1.24
  const t=opening?span(p,e.lag,.71+e.lag):span(p,1.24+e.lag,1.73+e.lag)
  const h=Math.min(1.4,Math.max(.47,a.height))
  const k=e.angle+t*.42
  const rad=Math.min(.76,.14+(a.radius??.45)*.59)*(opening?.51+.83*ease(t):1.03)
  o.position.copy(arc(rad,h*(.23+.36*t+.32*(e.id%3)/2)+.13*pulse(t),k))
  o.quaternion.copy(face);o.rotateZ(.29+t*.74)
  const size=opening?.115:e.id%4===0?.073:0
  o.scale.setScalar(size*pulse(t)**.8)
 })
 return {tick(dt,camera,paused,reduced){
  if(reduced||paused||!a.u.hp){g.visible=false;return}
  clock+=dt
  const p=clock<1.24?clock:1.24+(clock-1.24)%5.2
  g.visible=clock<1.24||a.u.wild&&clock>6.43&&p<2.15
  if(!g.visible)return
  face.copy(a.root.quaternion).invert().multiply(camera.quaternion)
  paint(p)
 },dispose(){disposeGroup(g)}}
}
