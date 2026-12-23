import {availablePose} from './action-motion.js'
import {floatsAtRest} from './framing.js'
import {clamp} from './rules.js'

const smooth=x=>x*x*(3-2*x)
const turn=x=>Math.atan2(Math.sin(x),Math.cos(x))

// Choose by the displayed rig. Air and water variants on dual-stance
// models are additional cycles. A bird's native run can already be flight.
export function travelLeg(a,leg,gait,style){
 const {model,actions,u}=a
 const slow=leg.pose==='walk',fast=leg.pose==='run'
 const water=style!=='hop'&&(leg.swim||(!gait.fly&&!!actions.paddle&&(leg.toWater||leg.fromWater)&&!gait.push))
 const hover=floatsAtRest(u,model)
 const float=style!=='hop'&&!u.status?.grounded&&!!actions.glide&&(leg.jump||fast&&u.mode==='phase')
 const fly=!gait.push&&!water&&(gait.fly&&(!slow||gait.legs.length>1||hover||!!leg.slope||leg.toWater||leg.fromWater)||float)
 const rise=leg.jump&&!fly&&!water
 const climb=rise&&u.mode==='climb'&&leg.slope>0&&style!=='hop'
 let name=leg.pose
 if(water)name=slow?'paddle':'swim'
 else if(fly)name=slow||actions.glide&&!actions.flight?'glide':'flight'
 else if(climb&&!actions.spring)name='walk'
 return {name:availablePose(actions,name),water,fly,rise,climb,slow,hover}
}

// The root follows the path. Turns, braking and foot placement live on the
// visible model and never move the marker or change the committed facing.
export function travelPerformance(a,gait,path,goal,style,len,pace){
 const steps=gait.legs.length,origin=a.root.rotation.y,rest=a.show.rotation.clone()
 const legs=gait.legs.map((leg,i)=>{
  const heading=Math.atan2(path[i+1].x-path[i].x,path[i+1].z-path[i].z)
  return {...leg,...travelLeg(a,leg,gait,style),heading}
 })
 const ms=len/steps,forced=gait.push
 let last='',previous,stop=''
 function cue(leg,t,p){
  const transition=steps>1&&!forced&&!leg.rise&&!a.u.status?.grounded&&a.actions.launch&&a.actions.brake
  const shore=leg.water&&(!leg.fromWater&&t<.3||!leg.toWater&&t>.7)
  const cycleName=shore?availablePose(a.actions,leg.slow?'walk':'run'):leg.name
  const name=transition&&p<.16?'launch':transition&&p>.8?'brake':cycleName
  if(name===last&&(!leg.rise||previous===leg))return
  last=name
  previous=leg
  const once=leg.rise||forced||name==='brake'||name==='launch'
  const cycle=leg.slow?ms*.001:clamp((a.stride||1.8)*ms,170*pace,480*pace)*.001
  const duration=forced?len:leg.rise?ms:len*(name==='launch'?.16:.2)
  const fade=Math.min(.075*pace,ms*.00026)
  a.play(name,once?duration/1000:cycle,!once,fade)
  stop=leg.rise||leg.fly&&!leg.hover&&!transition?'land':''
 }
 let lean=0
 return {legs,face(i,t){
  const leg=legs[i]
  const prev=legs[i-1]?.heading??origin,next=legs[i+1]?.heading??goal.yaw
  const entry=turn(leg.heading-prev),exit=turn(next-leg.heading)
  const left=(1-smooth(Math.min(1,t/.42)))*(i?.5:1)
  const right=smooth(Math.max(0,(t-.58)/.42))*(i===steps-1?1:.5)
  if(!forced)a.root.rotation.y=leg.heading-entry*left+exit*right
  lean=clamp(entry*left+exit*right,-1.2,1.2)
 },paint(i,t,p){
  const leg=legs[i],arc=Math.sin(t*Math.PI),wave=Math.sin(p*Math.PI)
  cue(leg,t,p)
  if(style==='hop')return
  const brake=4*p**5*(1-p)
  const pitch=forced?-.21*wave:leg.climb?-.24*arc:leg.rise?.19*(2*t-1)*arc:
   leg.water?.09*Math.sin(2*Math.PI*t):leg.fly?.1*wave-.24*brake:.04*wave-.15*brake
  a.show.rotation.x=rest.x+pitch
  a.show.rotation.z=rest.z+(forced?.19*wave:-(leg.fly?.29:leg.water?.19:.11)*lean*wave)
  if(leg.fly){
   const drift=leg.hover||a.u.passive==='Levitate'
   const altitude=drift?.105:leg.name==='flight'||leg.name==='glide'?.15:.34
   a.root.position.y+=altitude*wave+.035*Math.sin(p*Math.PI*4)*wave
  }else if(leg.water){
   // Swimmers have a separate waterline. Ease the underside through
   // the surface while the marker and the wake stay above the water.
   const depth=leg.fromWater?(leg.toWater?1:1-t):t
   if(!leg.hover)a.show.position.y-=Math.min(.2,a.height*.16)*smooth(depth)*Math.min(1,3*wave)
   a.root.position.y+=.025*Math.sin(t*Math.PI*2)*wave
  }else if(leg.rise){
   const dy=path[i+1].y-path[i].y
   if(leg.climb){
    // Catch the lip, pull the body up, then set the feet over the edge.
    const pull=smooth(clamp((t-.08)/.68,0,1))
    a.root.position.y+=dy*(pull-t)+.095*arc
    a.show.position.z+=.071*arc
   }else{
    a.root.position.y+=(.16+.58*Math.abs(dy))*arc
   }
  }else if(forced){
   a.show.position.z-=.07*wave
  }else if(a.model===23||a.model===148){
   a.show.position.x+=.08*Math.sin(Math.PI*2*t)*wave
   a.show.rotation.y=rest.y+.14*Math.cos(Math.PI*2*t)*wave
  }else if(a.model===11||a.model===14){
   a.show.rotation.z+=.1*Math.sin(t*2*Math.PI)*wave
   a.root.position.y+=.048*arc
  }else if(a.model===50||a.model===51){
   a.show.position.y-=a.height*.36*wave
  }
 },finish(){
  a.show.rotation.copy(rest)
  return last==='brake'?'brake':stop
 }}
}
