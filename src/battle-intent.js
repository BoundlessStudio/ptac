import {dist} from './boards.js'
import {moves} from './rules.js'
import {stageOf} from './battle-stats.js'
import {movementBudget,actions,affordable,forecast,speedDelay,effectiveness,exposure,missedTurn,pivotOptions,switchPlan,where} from './combat.js'
import {inHabitat} from './kanto/wild-tactics.js'

// Score just the part of a utility move which doesn't show up as HP now.
// These are ranks for comparing legal previews. The engine still decides
// damage, time, immunity and whether a reserve actually takes the field.
const damaging=k=>moves[k]?.p>0
const ticking=v=>v.status.burn||v.status.poison||v.status.toxic||v.status.bind||v.status.seed
export function statusValue(m,v,turns){
 const e=m.effect
 if(v.status[e]||v.held==='Lum Berry')return 0
 if(e==='sleep'||e==='flinch')return v.status.alert||missedTurn(v)||ticking(v)?0:11
 if(e==='toxic'||e==='poison')return v.status.toxic||v.status.poison||v.passive==='Magic Guard'?0:e==='toxic'?14:9
 if(e==='seed')return v.passive==='Magic Guard'?0:13
 if(e==='confusion')return v.passive==='Magic Guard'||!v.moves.some(damaging)?0:9
 if(e==='burn')return v.passive==='Magic Guard'?0:11
 if(e==='paralysis')return v.speed>=20?12:8
 if(e==='bind'||e==='snare')return 6
 if(e==='push'||e==='pull')return turns<6?3:0
 return 0
}
export function allyValue(b,u,v,m,src,foes,danger){
 if(v.status[m.effect])return 0
 if(m.effect==='help'){
  if(missedTurn(v))return 0
  const hits=v.moves.map(k=>moves[k]).filter(a=>a?.p>0&&a.c<=v.energy&&a.name!=='False Swipe')
  return Math.min(22,Math.max(0,...foes.flatMap(w=>hits.map(a=>a.p*effectiveness(a,w)*.45))))
 }
 const tile=v===u?src:where(b,v)
 const reach=foes.filter(w=>!missedTurn(w)&&dist(where(b,w),tile)<=movementBudget(w)+4)
 if(m.effect==='protect'){
  if(!reach.length&&!danger)return 0
  if(danger)return 35
  if(ticking(v))return 0
  return v.hp<v.max*.4?11:0
 }
 if(m.effect==='substitute')return reach.length&&v.hp>v.max*.6&&!ticking(v)&&u.turns<=2?8:0
 // Healthy wild Pokémon gain nothing by rooting out of range while closing in.
 if(m.effect==='ingrain'&&inHabitat(b,v)&&v.hp===v.max&&!ticking(v))return 0
 if(m.effect==='aquaRing'||m.effect==='ingrain')return (m.effect==='ingrain'&&!reach.length)?0:v.hp<v.max*.8?10:4
 if(m.effect==='reflect'||m.effect==='screen'){
  const kind=m.effect==='reflect'?'Physical':'Special'
  const pressure=reach.some(w=>w.moves.some(k=>damaging(k)&&moves[k].category===kind&&effectiveness(moves[k],v)))
  return pressure?(v.hp<v.max*.55?12:8):0
 }
 return 0
}

// Attack stages matter to a partner who can use them. A Defense drop
// is a much better reason to recall when the foe can hit physically.
const threatens=(v,kind)=>v.moves.some(k=>moves[k]?.p>0&&moves[k].category===kind&&k!=='Seismic Toss')
export function stageValue(v,foes,user=v){
 if(!v.stages)return 0
 let value=stageOf(v,'speed')*.8
 for(const [kind,dealt,taken] of [['Physical','attack','defense'],['Special','spAttack','spDefense']]){
  if(threatens(user,kind))value+=stageOf(v,dealt)
  if(foes.some(w=>threatens(w,kind)))value+=stageOf(v,taken)
 }
 return value
}
// A fair reset can cost more than it gains. Score the whole field once
// per decision, even when testing many possible move destinations.
export function resetValue(u,partners,foes){
 const strength=(side,enemy)=>side.reduce((s,v)=>s+stageValue(v,enemy),0)
 return (strength(foes,partners)-strength(partners,foes))*14
}

// Prefer a healthy reserve with a working answer to at least one foe.
// A switch is a paid commitment. Avoid cycling through tired partners,
// passing only stat drops and feeding a partner into a dangerous landing.
export function relayIntent(b,u,m,foes){
 const options=pivotOptions(b,u,m)
 if(!options.length)return []
 return options.map(v=>{
  const plan=switchPlan(b,u,v,true)
  const attacks=v.moves.map(k=>moves[k]).filter(a=>a?.p>0&&a.c<=v.energy)
  const coverage=Math.max(0,...foes.flatMap(w=>attacks.map(a=>effectiveness(a,w))))
  const readiness=v.hp/v.max+Math.min(.6,v.energy/v.cap)
  const stages=stageValue(u,foes,v)
  const pass=m.effect==='baton'
  let score=(readiness-1)*9+Math.min(1,coverage-1)*6+(u.hp<u.max*.35||u.energy<=m.c?9:0)-plan.ticks*.045
  if(pass){
   score+=stages>0?Math.min(38,9*stages):-12
   // Save a valuable setup if there is an immediate KO threat and
   // a healthy recipient able to use it. A winning hit still comes first.
   if(stages>0&&coverage&&u.hp<u.max*.25&&v.hp>v.max*.6&&(plan.pursuit||0)<u.hp&&
      foes.some(w=>!missedTurn(w)&&w.at<b.time+speedDelay(b,u)&&actions(w,b).some(a=>
       a.p>0&&!a.delay&&affordable(w,a)&&dist(where(b,w),where(b,u))<=movementBudget(w)+a.r&&forecast(b,w,a,u).power>=u.hp)))score+=55
  }else score-=Math.max(-16,Math.min(25,stageValue(u,foes)*6))
  if(v.turns&&b.time-v.restAt<100||missedTurn(v))score-=12
  if(plan.pursuit>=u.hp)score-=60
  return {v,score,delay:plan.ticks}
 })
}
export function relayChoice(b,options,src,hazard){
 let best
 for(const {v,score,delay} of options){
  const e=exposure(b,v,src,b.time+delay)
  const value=score-(e.scorch>=v.hp?240:e.scorch||0)-(e.poison?5:0)-(hazard?15:0)
  if(!best||value>best.score)best={passenger:v.uid,score:value}
 }
 return best
}
