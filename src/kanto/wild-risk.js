import {ailment} from '../conditions.js'
import {changes} from '../battle-stats.js'
import {afterRecovery,exposure,projectLanding,speedDelay,unit,where} from '../combat.js'

// A disabled partner loses an activation even when the hit costs zero HP.
// Only the actual outcome counts. Alert, Inner Focus and type protection
// suppress the effect. Burning an ally's only Lum Berry is also avoidable.
export function friendlyCondition(b,u,p,m){
 for(const hit of p.rows){
  if(unit(b,hit.uid).side!==u.side)continue
  // Rest deliberately induces sleep. Contact reactions and Synchronize
  // are priced as combat risks, not as a careless friendly-fire aim.
  if(hit.uid===u.uid&&(m?.effect==='rest'||m&&!(p.cells||[]).includes(u.i)))continue
  if(hit.added.some(k=>ailment(k)||changes[k]?.up===false))return true
  if(hit.removed.some(k=>changes[k]?.up))return true
 }
 return p.berries?.some(e=>e.prevented&&unit(b,e.uid)?.side===u.side&&(e.uid!==u.uid||m?.effect!=='rest'))||false
}

function pressure(b,v,ticks,ticked,skip){
 if(!v.hp)return -260
 const status=v.status
 const tile=where(b,v)
 if(!(status.burn||status.poison||status.toxic||status.seed||status.bind||v.passive==='Dry Skin'&&b.weather==='Sun'||tile.burn||tile.cloud||tile.kind==='lava'))return 0
 const next=afterRecovery(b,v,ticks,ticked,skip)
 if(!next.hp)return -190
 // A cloud on the destination can refresh a counter or consume a Berry.
 // A cured burn is worth taking a short step out of the direct line.
 const lost=v.hp-next.hp
 return -Math.max(0,lost)*1.6-(next.status.poison?4:0)-(next.status.burn?4:0)
}

// Keep the unmodified field for every other candidate. Only a change
// of square triggers the immediate terrain check.
export function wildLanding(b,u,src,risk=exposure(b,u,src)){
 let actor=u
 if(src.i!==u.i){
  const enters=u.status.pursuit||risk.scorch||risk.heal||risk.poison||risk.wet&&u.status.burn
  actor=enters?projectLanding(b,u,src).arriving:{...u,i:src.i}
 }
 const penalty=pressure(b,actor,speedDelay(b,actor),false)
 const cure=u.status.burn>1&&!actor.status.burn?8:0
 const cost=actor.berryUsed&&!u.berryUsed?5:0
 return {actor,penalty,score:penalty+cure-cost}
}

// The caster can move a second time as part of an attack. A clean hit
// can still drop it onto fire, or a drain can rescue it from poison.
export function wildAfter(b,u,entry,m,turn){
 const actor=unit(b,u.uid)
 if(!actor.hp)return -260
 const remaining=b.units.some(v=>v.side!==u.side&&v.hp)
 if(!remaining&&!m.delay)return -entry.penalty
 const now=pressure(b,actor,turn.ticks??speedDelay(b,actor),!!m.delay,turn.skip)
 return now-entry.penalty
}
