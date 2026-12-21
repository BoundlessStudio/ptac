import {actions,affordable,area,exposure,footprint,forecast,movement,projectLanding,projectReplacement,projectStart,replacements,timeline,unit,validTarget,where} from './combat.js'
import {incoming,orderImpact,peacefulTarget} from './planning.js'
import {finalTick} from './objectives.js'

// Look only at legal attacks from publicly reachable tiles. An area move
// can hit the landing tile even if the attacker aims beside it.
function canKnockOut(field,v,turn,until){
 const foe=unit(field,turn.uid)
 if(foe.reserve||peacefulTarget(field,foe))return false
 const {hp,energy,status}=projectStart(field,foe)
 if(!hp)return false
 Object.assign(foe,{hp,energy,status})
 const cells=footprint(field,v)
 const starts=[where(field,foe),...[...movement(field,foe).keys()].map(i=>field.tiles[i])]
 for(const m of actions(foe,field)){
  if(m.p<=0||!affordable(foe,m)||turn.tick+(m.delay||0)>until)continue
  const aim=m.shape==='single'&&m.type!=='Electric'&&m.effect!=='chain'?cells:field.tiles
  for(const src of starts){
   if(forecast(field,foe,m,v,src).power<v.hp)continue
   // A legal walk can knock out the attacker before it gets to fire.
   if(src.i!==foe.i&&(foe.status.pursuit||exposure(field,foe,src,field.time+turn.tick).scorch>=hp)&&
      !projectLanding(field,foe,src).arriving.hp)continue
   if((m.r?aim:[src]).some(t=>validTarget(field,foe,m,t,src)&&area(field,foe,m,t,src).some(tile=>cells.includes(tile))))return true
  }
 }
 return false
}

// A forced entry is free, but the incoming partner still has a send-out
// delay. Stop at the next allied turn, which could change or win the fight.
function unsafeEntry(b,{uid}){
 const field=projectReplacement(b,uid),v=unit(field,uid),faints=[]
 const turns=timeline(field,32,uid,{faints,includeReserves:true})
 const next=turns.findIndex(o=>!unit(field,o.uid).side)
 if(next<0)return true
 const until=turns[next].tick
 if(faints.some(o=>o.uid===uid&&o.tick<=until)||until>=finalTick(field)-field.time)return true
 for(const order of incoming(field)){
  if(order.tick<=until&&orderImpact(field,order).hits.some(h=>h.uid===uid&&h.ko))return true
 }
 return turns.slice(0,next).some(o=>canKnockOut(field,v,o,until))
}

// Keep party order unless another partner can avoid a knockout before
// the team has a chance to respond. Never roll or ask the enemy AI.
export function autoReplacement(b){
 const options=replacements(b)
 if(options.length<2)return options[0]
 return options.find(o=>!unsafeEntry(b,o))||options[0]
}
