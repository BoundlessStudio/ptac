import {moves} from './rules.js'
import {wet} from './boards.js'
import {supports,setupStats} from './assists.js'
import {missedTurn,alive,unit,where,footprint,actions,connected,affordable,area,affected,validTarget,projectImpact,startDamage,routeAlarm} from './combat.js'

// Resolve only the proposed hit, with no turn advancement. Raw power
// misses fall and terrain damage, Sitrus healing and guardian thresholds.
// Keep this independent of preview(), which itself looks for combinations.
export function safeImpact(b,u,m,t,caught){
 if(m.delay||!caught.length||caught.some(w=>w.side===u.side))return
 if(b.goalHP&&b.goalSide===u.side&&area(b,u,m,t).includes(b.tiles[b.goal]))return
 const after=projectImpact(b,u,m,t)
 if(!after)return
 const actor=unit(after,u.uid)
 if(actor.hp<u.hp||b.progress>=2&&routeAlarm(after,actor,[actor.i]))return
 for(const w of caught){
  if(u.side||!(w.wild&&w.luminous||w.uid===b.trailUid||b.objective==='capture'&&b.mark===w.uid))continue
  const target=unit(after,w.uid)
  if(!target.hp||target.wild&&startDamage(after,target)>=target.hp)return
 }
 return after
}

// Offer an existing, instant move from the partner's present tile. A rival
// can still step off the water, switch, disable the partner or change the sky.
export function followThrough(b,v){
 const s=v?.assist
 if(!s||b.end||v.reserve||!v.hp||missedTurn(v)||v.wild||v.npc)return
 const first=moves[s.move]
 const source=unit(b,s.uid)
 if(!first||!source||source.side!==v.side||source===v)return
 if(first.effect==='weather'&&first.arg!==b.weather||first.effect==='power'&&!v.status.power)return
 const enemies=alive(b).filter(w=>w.side!==v.side)
 const network=new Set()
 if(s.cells.length){
  for(const i of s.cells){
   const t=b.tiles[i]
   if(wet(t)&&!network.has(t))for(const q of connected(b,t))network.add(q)
  }
  if(!network.size)return
 }
 const drop=setupStats[first.effect]&&first.effect
 const subjects=drop?enemies.filter(w=>s.targets?.includes(w.uid)&&w.status[drop]):network.size?enemies.filter(w=>footprint(b,w).some(t=>network.has(t))):enemies
 if(!subjects.length)return
 // For a Defense setup, compare the same attack before and after the
 // drop. If another effect cancels the extra damage there is no opening.
 const prior=drop&&{...b,units:b.units.map(w=>{
  if(!subjects.includes(w))return w
  const status={...w.status}
  delete status[drop]
  return {...w,status}
 })}
 let best
 for(const m of actions(v,b)){
  if(!supports(first,m)||m.recharge||m.delay||!affordable(v,m)||m.target==='ally'||m.target==='empty')continue
  const points=!m.r?[where(b,v)]:network.size?[...network]:subjects.flatMap(w=>footprint(b,w))
  for(const t of points){
   if(!validTarget(b,v,m,t))continue
   const caught=affected(b,v,m,t)
   if(!caught.some(w=>subjects.includes(w)))continue
   const after=safeImpact(b,v,m,t,caught)
   if(!after)continue
   const hits=caught.map(w=>({w,p:w.hp-unit(after,w.uid).hp})).filter(h=>h.p>0)
   if(!hits.some(h=>subjects.includes(h.w)))continue
   const targets=hits.map(h=>h.w.uid)
   if(drop){
    const baseline=projectImpact(prior,v,m,t)
    if(!baseline||!hits.some(({w,p})=>subjects.includes(w)&&p>w.hp-unit(baseline,w.uid).hp))continue
   }
   const bonus=drop|| (m.name==='Solar Beam'&&first.arg==='Sun'?'sun':network.size?'water':first.effect==='power'?'power':'weather')
   const damage=hits.reduce((sum,{p})=>sum+p,0)
   const score=damage+hits.length*5-m.c*3+(bonus==='sun'?8:0)
   if(!best||score>best.score)best={uid:v.uid,name:v.name,by:source.uid,first:first.name,move:m.name,i:t.i,
    foes:targets.length,targets,damage,score,bonus,risk:false}
  }
 }
 return best
}
export function teamPlays(b){
 if(b.end||b.lesson!=null||b.replacement||!b.units.some(v=>v.assist))return []
 return alive(b).filter(v=>v.assist).sort((a,c)=>a.at-c.at||a.uid-c.uid).map(v=>followThrough(b,v)).filter(Boolean)
}
export function createdPlay(b,u,m){
 if(!b.fieldLimit||m.delay||!(m.type==='Water'&&m.p>0||setupStats[m.effect]||['power','weather'].includes(m.effect)))return
 const eligible=b.units.filter(v=>v.assist?.uid===u.uid&&v.assist.move===m.name&&v.assist.at===b.time)
 for(const v of eligible.sort((a,c)=>a.at-c.at||a.uid-c.uid)){
  const offer=followThrough(b,v)
  if(offer)return offer
 }
}

