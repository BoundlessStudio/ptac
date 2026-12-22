// Pure descriptions of the live rules. The UI never has to reimplement damage,
// shove distances, immunities, landing sites, boss phases or capture logic.
import {battleStat,changesBetween,stageOf,stageToken,stageLimit} from './battle-stats.js'
import {ailment} from './conditions.js'
import {createdPlay,contactConsequences} from './teamwork.js'
import {isBerry,sitrusHeal} from './berries.js'
import {finalTick,waveBlocked,bannerState} from './objectives.js'
import {moves,moveInWeather} from './rules.js'
import {wet,dist,valid} from './boards.js'
import {
 active,queuedMove,missedTurn,unit,alive,where,occupant,atSeal,beaconGuard,protectsBeacon,footprint,actions,affordable,tooLate,targets,validTarget,area,affected,attackFrom,los,range,
 forecast,projectImpact,projectLanding,projectStart,ballChoices,captureOdds,itemMove,startDamage,exposure,terrainCost,movementBudget,movement,connected,lightningArea,routeAlarm,reviveTarget,
 waitGain,projectReplacement,projectSwitch,timeline,speedDelay,gap,flank,projectGuard,projectCharge,stormHit,shiftsCover,movableCover
} from './combat.js'

// Ask the same range and sight checks that rejected the tile. In particular,
// high ground can allow a shot one tile beyond the listed range.
export function aimObstacle(b,u,m,t){
 if(!t||t.kind==='void')return 'Choose a highlighted tile'
 if(!m.r)return 'This move starts on your tile'
 const src=where(b,u)
 if(attackFrom(b,u,m,t,src))return 'Choose another tile'
 if(!los(b,src,t,u,m))return 'Terrain blocks your view'
 const d=dist(src,t)
 return d>range(b,u,m)?'Too far · '+d+' tiles away':'Too steep for a close attack'
}

export function targetPoints(b,u,m){
 const points=new Map()
 for(const v of b.units){
  if(v.reserve)continue
  if(m.target==='empty'||m.effect==='weather')break
  if(m.target==='fallen'){
   if(!v.hp&&reviveTarget(b,u,where(b,v),v.uid)&&validTarget(b,u,m,where(b,v)))points.set(v.uid,v.i)
   continue
  }
  if(!v.hp||m.target!=='pokemon'&&(m.target==='ally'||m.effect==='wish')!==(v.side===u.side))continue
  const point=footprint(b,v).find(p=>validTarget(b,u,m,p))
  if(point)points.set(v.uid,point.i)
 }
 // Water may be the only legal way to reach a foe. Prefer the shortest
 // viable conductor and keep the full splash area visible before confirming.
 if(m.type==='Electric'&&m.p>0){
  const shore=targets(b,u,m).filter(wet).sort((p,q)=>dist(p,where(b,u))-dist(q,where(b,u)))
  for(const t of shore){
   for(const v of affected(b,u,m,t))if(v.side!==u.side&&!points.has(v.uid))points.set(v.uid,t.i)
  }
 }
 return points
}

function terrainChanges(b,after,m,impact){
 const groups=new Map()
 const add=(name,p)=>{
  if(!groups.has(name))groups.set(name,[])
  groups.get(name).push(p.i)
 }
 for(const p of b.tiles){
  const q=after.tiles[p.i]
  if(m.type==='Electric'&&m.p>0&&wet(p)&&impact.includes(p.i))add('conduct',p)
  if(q.h<p.h)add('trench',p)
  if(q.burn&&!p.burn)add('ignite',p)
  if(p.burn&&!q.burn)add('douse',p)
  if(q.cloud&&!p.cloud)add('poison',p)
  if(p.cloud&&!q.cloud)add('wash',p)
  if(q.kind!==p.kind){
   if(q.kind==='ice')add('freeze',p)
   else if(p.kind==='ice')add('thaw',p)
   else if(wet(q))add('flood',p)
   else if(q.kind==='lava')add('lava',p)
  }
  if(!shiftsCover(m)){
   if(p.prop&&!q.prop)add('break',p)
   if(p.prop!==q.prop&&q.prop)add(q.prop,p)
  }
 }
 return Object.fromEntries(groups)
}

// When new water opens up a combination, show a real follow-up available
// from a teammate's current position. Never assume they have an Electric move.
function followUp(b,u,changed,before){
 const network=new Set()
 for(const i of changed)if(!network.has(i))for(const q of connected(b,b.tiles[i]))network.add(q.i)
 const wetFoes=alive(b).filter(v=>v.side!==u.side&&footprint(b,v).some(t=>network.has(t.i)))
 if(!wetFoes.length)return
 for(const v of alive(b).filter(v=>v.side===u.side&&v.uid!==u.uid&&!missedTurn(v)).sort((a,c)=>a.at-c.at)){
  // A phase transition can flood tiles and summon an Electric ally
  // in one impact. Show the arrival separately from existing partners.
  const partner=unit(before,v.uid)
  if(!partner?.hp||partner.reserve)continue
  for(const m of actions(v).filter(m=>m.type==='Electric'&&m.p>0&&affordable(v,m))){
   const focus=[...network].map(i=>b.tiles[i]).find(t=>validTarget(b,v,m,t))
   if(!focus)continue
   const hit=affected(b,v,m,focus).filter(w=>forecast(b,v,m,w).power>0)
   const enemies=hit.filter(w=>wetFoes.includes(w))
   if(enemies.length)return {uid:v.uid,name:v.name,move:m.name,i:focus.i,foes:enemies.length,risk:hit.some(w=>w.side===u.side)}
  }
 }
}

// Committing an action can end an infiltration even when it costs no
// movement. A flinch, a new wall or a teleport can change who sees the user.
function alarmOnFinish(b,u){
 return routeAlarm(b,u,[u.i])?{alarm:true,alarmLoss:b.progress>=2}:{}
}

export function preview(b,u,m,t,passenger,catchFor=null,inspectImpact){
 m=moveInWeather(m,b.weather)
 if(!t||!validTarget(b,u,m,t))return
 const cells=area(b,u,m,t).map(p=>p.i),rows=[]
 // Captures expose odds only, never the seeded result.
 if(m.target==='wild'){
  const v=occupant(b,t)
  rows.push({uid:v.uid,chance:forecast(b,u,m,v).chance})
  return {cells,rows,changes:{},landings:[],arrivals:[],delay:0,risks:[],...alarmOnFinish(b,u)}
 }
 const turn={},reports=new Map()
 const after=projectImpact(b,u,m,t,passenger,turn,reports)
 if(!after)return
 if(m.delay){
  // A fast Pokémon may act before its own attack lands. A tied charge
  // resolves first. A sleeping foe might wake from ongoing damage.
  const next=timeline(b,alive(b).length*3)
  turn.before=[...new Set(next.filter(e=>e.uid!==u.uid&&e.tick<m.delay).map(e=>e.uid))]
 }
 if(turn.pivot?.pass){
  const incoming=unit(after,turn.pivot.uid)
  turn.pivot.stages=changesBetween(b,unit(b,incoming.uid),incoming,after)
 }
 inspectImpact?.(after,turn)
 const direct=m.effect==='weather'||m.effect==='wish'?[]:affected(b,u,m,t)
 const changes=terrainChanges(b,after,m,cells)
 const relocation=shiftsCover(m)&&movableCover(t)?{prop:t.prop,from:t.i,to:u.i,duration:t.duration}:null
 const entry=b.wave&&waveBlocked(b)!==waveBlocked(after)?(waveBlocked(after)?'blocked':'open'):null
 const banner=b.objective==='control'&&bannerState(b).text!==bannerState(after).text?bannerState(after).text:null
 const shelter=b.objective==='guard'&&!!beaconGuard(b)!==!!beaconGuard(after)?(beaconGuard(after)?'covered':'open'):null
 const landings=[],risks=[]
 for(const before of b.units){
  if(before.reserve)continue
  const v=unit(after,before.uid),hit=direct.includes(before)
  const delta=v.hp-before.hp,moved=v.i!==before.i,interrupted=b.casts.some(c=>c.uid===v.uid&&(!m.delay||c.at>b.time+m.delay))&&!after.casts.some(c=>c.uid===v.uid)
  const added=Object.keys(v.status).filter(k=>v.status[k]>(before.status[k]||0))
  const removed=Object.keys(before.status).filter(k=>!v.status[k])
  const stats=v.hp&&(before.stages||v.stages)?changesBetween(b,before,v,after):[]
  for(const change of stats){
   const {key,token,prior,stage}=change
   // Recovery uses the impact Speed. This activation can also be the
   // last one slowed by paralysis, while the stat stage persists.
   if(key==='speed'&&before===u&&!m.delay&&v.status.paralysis===1)
    change.recovered=battleStat({...v,status:{...v.status,paralysis:0}},key,after)
   if(prior===stage)continue
   const old=stageToken(key,prior)
   if(old&&old!==token)removed.push(old)
   if(token&&(old!==token||Math.abs(stage)>Math.abs(prior)))added.push(token)
  }
  const phase=before.phase!==v.phase?v.phase:0
  const copied=!!v.transformed&&v.transformed!==before.transformed
  // The charge cost already appears in EP left. Isolate any absorption
  // recovery when a delayed Electric hit catches its own user.
  const energy=v.energy-(before===u&&m.delay?turn.ep??before.energy:before.energy)
  // Use the actual damage receipts. Confusion and recoil can both occur,
  // and a Berry, immunity or early knockout can change either amount.
  const selfDamage=before===u?after.events.filter(e=>e.type==='hp'&&e.uid===u.uid&&e.amount>0&&
   ['Confusion','Recoil','Substitute'].includes(e.source)).map(({source,amount})=>({source,amount})):[]
  if(!selfDamage.length&&!stats.length&&!hit&&!delta&&!moved&&!interrupted&&!added.length&&!removed.length&&!phase&&!copied&&(!energy||v.uid===u.uid))continue
  const report=reports.get(before.uid),notes=report?.notes||[]
  const f=report?.hit||(hit?forecast(b,u,m,before,where(b,u),null,notes):{})
  const immune=hit&&(f.mult===0||m.p>0&&!f.power&&!f.decoy)
  if(m.stageChance&&hit&&!immune&&!f.decoy&&v.hp&&!stats.length&&(!m.afterHit||!after.events.some(e=>e.uid===u.uid&&e.stage!=null)))notes.push('No secondary stat change')
  const clearsBoost=m.effect==='haze'&&stats.some(q=>q.prior>0)
  const cost=selfDamage.reduce((sum,e)=>sum+e.amount,0)
  const directRisk=hit&&m.target==='tile'&&!immune&&(m.p>0||added.length>0||stats.length>0||moved||interrupted)
  const friendly=v.side===u.side&&(delta< -cost||directRisk||clearsBoost)
  const gust=after.events.find(e=>e.type==='hp'&&e.uid===v.uid&&e.source==='Crosswind')
  if(gust)notes.push('Crosswind −'+gust.amount+' HP')
  if(friendly)risks.push(v.uid)
  if(moved)landings.push(v.i)
  if(f.decoy)notes.push('Substitute −'+f.decoy+' HP'+(!v.decoy?' · broke':''))
  if(!before.decoy&&v.decoy)notes.push('Substitute · '+v.decoy+' HP')
  const row={uid:v.uid,...(stats.length?{stats}:{}),...(notes.length?{notes}:{}),delta,hp:v.hp,ko:!v.hp,energy,added,removed,interrupted,phase,copied,
   immune,friendly,...(f.decoy?{decoy:f.decoy}:{}),...(f.blockedBy?{blockedBy:f.blockedBy}:{}),offense:f.offense,defense:f.defense,same:f.same,gearBoost:f.gearBoost,weather:f.weather,friendship:f.friendship,reason:f.reason,stopped:f.stopped,angle:f.angle,high:f.high,mult:f.mult,landing:moved?v.i:null}
  // A phase can also start from a landing hazard. Only call out a cap
  // when the move's own damage was actually reduced at impact.
  if(phase&&after.events.some(e=>e.type==='hp'&&e.uid===v.uid&&e.by===u.uid&&e.move===m.name&&e.amount<f.power))row.phaseCapped=true
  if(gust&&!directRisk)row.hazard='Crosswind'
  if(clearsBoost)row.hazard='Clears boosts'
  if(before===u&&turn.pivot?.pass)row.passing=true
  if(copied)row.form={id:v.transformed,moves:v.moves,types:v.types,passive:v.passive,mode:v.mode,
   attack:v.attack,defense:v.defense,spAttack:v.spAttack,spDefense:v.spDefense,speed:v.speed,steps:v.steps,jump:v.jump}
  if(hit&&m.effect==='copy')row.source=true
  if(selfDamage.length)row.selfDamage=selfDamage
  if(selfDamage.some(e=>e.source==='Recoil'))row.recoil=true
  // A catch estimate is conditional on the field at impact. No time advances
  // and no ball or roll is spent. Include damage due on the target's turn.
  const protectedTarget=v.luminous||v.uid===b.trailUid||b.objective==='capture'&&v.uid===b.mark
  if(!u.side&&hit&&v.wild&&v.hp&&v.side&&(protectedTarget||m.name==='False Swipe'||v.uid===catchFor)){
   // The Master Ball is always guaranteed. Show how weakening this target
   // changes an available alternative without changing the actual throw.
   const thrower=unit(after,u.uid),choices=ballChoices(after,thrower,v)
   const best=choices.find(o=>o.name!=='Master Ball')||choices[0]
   if(best)row.afterCatch={name:best.name,chance:best.chance}
   // A flinch can expire before anyone gets to throw. Compare the same
   // ball and field with only flinch removed, keeping other status bonuses.
   if(best&&v.status.flinch){
    const status={...v.status}
    delete status.flinch
    const chance=captureOdds(after,thrower,{...v,status},itemMove(best.name))
    if(chance!==best.chance)row.withoutFlinch=chance
   }
   if(startDamage(after,v)>=v.hp)row.danger=true
  }
  rows.push(row)
 }
 const arrivals=after.units.slice(b.units.length).map(v=>({uid:v.uid,name:v.name,id:v.id,i:v.i,side:v.side}))
 for(const v of arrivals)landings.push(v.i)
 const goal=b.goalHP-after.goalHP
 const ownBeacon=goal>0&&u.side===b.goalSide
 const objectiveRisk=b.objective==='capture'&&rows.some(row=>row.uid===b.mark&&row.ko)
 const trailRisk=rows.some(row=>row.uid===b.trailUid&&row.ko)
 const shinyRisk=rows.filter(row=>{
  const v=unit(b,row.uid)
  return row.ko&&v?.wild&&v.luminous
 }).map(row=>row.uid)
 const weather=after.weather!==b.weather?after.weather:null
 const follow=createdPlay(after,u,m)||(changes.flood?.length?followUp(after,u,changes.flood,b):null)
 const exposed=[]
 if(!m.delay&&b.casts.length){
  const original=incoming(b)
  for(const order of incoming(after)){
   if(!order.uid||!queuedMove(order)?.p||queuedMove(order).p<0)continue
   const old=original.find(o=>o.uid===order.uid&&o.name===order.name&&o.tick===order.tick)
   for(const hit of orderImpact(after,order).hits){
    const v=unit(after,hit.uid),prev=unit(b,hit.uid)
    if(prev&&old&&footprint(b,prev).some(t=>old.cells.includes(t.i)))continue
    if(hit.damage>0)exposed.push({uid:v.uid,name:v.name,side:v.side,move:order.name,tick:order.tick,damage:hit.damage})
   }
  }
 }
 const alarm=m.delay?alarmOnFinish(b,u):alarmOnFinish(after,unit(after,u.uid))
 const berries=after.events.filter(ev=>ev.type==='berry')
 const reaction=contactConsequences(u,unit(after,u.uid),m)
 const phase=after.events.find(e=>e.type==='cast'&&e.phase)
 const wish=m.effect==='wish'?after.wishes.at(-1):null
 // Read the actual landing after knockouts, shoves and terrain changes.
 // Charged moves leave the user on the launch tile until a later impact.
 const arrived=unit(after,u.uid)
 const landing=!m.delay&&arrived?.hp&&!arrived.reserve&&arrived.i!==u.i?
  {i:arrived.i,threats:reachableEnemies(after,arrived)}:null
 return {cells,rows,changes,landings,...(landing?{landing}:{}),arrivals,risks,turn,...(phase?{phase}:{}),...(reaction?{reaction}:{}),...(wish?{wish}:{}),...(berries.length?{berries}:{}),relocation,entry,banner,shelter,delay:m.delay||0,goal,ownBeacon,objectiveRisk,trailRisk,shinyRisk,weather,follow,exposed,...alarm}
}
export const needsWarning=p=>!!(p&&(p.reaction||p.turn?.interruption||p.turn?.pivot?.hp===0||p.risks.length||p.ownBeacon||p.objectiveRisk||p.trailRisk||p.shinyRisk?.length||p.rows?.some(row=>row.danger||row.selfDamage&&row.ko)||p.alarmLoss))

export function incoming(b){
 const pending=[]
 for(const c of b.casts){
  const u=unit(b,c.uid),t=b.tiles[c.i],m=queuedMove(c)
  if(c.at>=finalTick(b)||!u?.hp||!m||t?.kind==='void')continue
  pending.push({uid:c.uid,i:c.i,name:c.name,tick:c.at-b.time,cells:area(b,u,m,t).map(p=>p.i)})
 }
 const bolts=lightningArea(b,true)
 if(bolts.length)pending.push({name:'Lightning',i:b.lightning,tick:b.nextRound-b.time,cells:bolts.map(t=>t.i)})
 if(b.objective==='escape'&&b.round<5){
  const cells=b.tiles.filter(t=>t.x===b.round-1&&t.kind!=='void').map(p=>p.i)
  if(cells.length)pending.push({name:'Collapse',i:cells[0],tick:b.nextRound-b.time,cells})
 }
 return pending.sort((a,c)=>a.tick-c.tick)
}

// Evaluate the same committed order for the timeline and route readouts.
// This is its isolated effect on the current arrangement, not a second
// simulation of everyone else's next turn.
export function orderImpact(b,order){
 const hits=[]
 const charge=b.casts.find(c=>c.uid===order.uid&&c.at===order.tick+b.time&&c.name===order.name&&c.i===order.i)
 const after=charge&&projectCharge(b,charge)?.after
 for(const v of alive(b)){
  const inArea=footprint(b,v).some(t=>order.cells.includes(t.i))
  if(after){
   const w=unit(after,v.uid)
   const damage=v.hp-w.hp
   const added=Object.keys(w.status).filter(s=>w.status[s]>(v.status[s]||0))
   const stats=w.hp&&(v.stages||w.stages)?changesBetween(b,v,w,after):[]
   for(const q of stats)if(q.token&&q.prior!==q.stage)added.push(q.token)
   const moved=w.i!==v.i?w.i:null
   const berry=after.events.find(e=>e.type==='berry'&&e.uid===v.uid)?.name
   if(!inArea&&!damage&&!added.length&&moved==null&&!berry)continue
   hits.push({uid:v.uid,damage,ko:w.hp===0,added,moved,energy:w.energy-v.energy,...(stats.length?{stats}:{}),...(berry?{berry}:{})})
  }else if(inArea&&!order.uid){
   const loss=order.name==='Collapse'?v.hp:stormHit(v)
   const floor=order.name==='Lightning'&&v.boss&&v.phase<3?Math.floor(v.max*(v.phase===1?.66:.33)):0
   const damage=loss==='charge'?(v.passive==='Volt Absorb'&&v.hp<v.max?-Math.min(v.max-v.hp,Math.max(1,Math.floor(v.max/4))):0):Math.min(v.hp-floor,loss)
   const heal=damage>0?sitrusHeal(v,v.hp-damage):0
   hits.push({uid:v.uid,damage:damage-heal,ko:damage-heal>=v.hp,added:loss==='charge'&&v.passive==='Lightning Rod'&&stageOf(v,'spAttack')>=0&&stageOf(v,'spAttack')<stageLimit?['spAttackUp']:[],moved:null,energy:0,...(heal?{berry:v.held}:{})})
  }
 }
 return {hits,goal:after?b.goalHP-after.goalHP:0}
}

// See exactly what the replacement, with its own typing, ability, held item
// and footprint, would face on this tile. Do not spend a turn or a capture roll.
export function switchOutlook(b,uid){
 const field=b.replacement?projectReplacement(b,uid):projectSwitch(b,uid)
 if(!field)return
 const v=unit(field,uid),delay=v.at-b.time
 // Stop at the partner rather than the HUD cutoff. Slow or delayed
 // replacements can appear beyond the first screen of turn portraits.
 const turns=timeline(field,256,uid,{includeReserves:true}),index=turns.findIndex(o=>o.uid===uid)
 const first=index<0?delay:turns[index].tick,remaining=finalTick(b)-b.time
 const before=turns.slice(0,index<0?turns.length:index).filter(o=>(index>=0||o.tick<=first)&&o.tick<remaining&&unit(field,o.uid).side!==v.side)
 const impacts=[]
 for(const order of incoming(field)){
  if(order.tick>first)continue
  const hit=orderImpact(field,order).hits.find(h=>h.uid===uid)
  if(!hit)continue
  const caster=order.uid&&unit(field,order.uid),m=queuedMove(order)
  const f=caster&&m&&affected(field,caster,m,field.tiles[order.i]).includes(v)?forecast(field,caster,m,v):{}
  impacts.push({...hit,tick:order.tick,name:order.name,mult:f.mult,reason:f.reason})
 }
 const effects=exposure(field,v,where(field,v),v.at),start=projectStart(field,v)
 const u=active(b),avoidsAlarm=!b.replacement&&routeAlarm(b,u,[u.i]),exposed=routeAlarm(field,v,[v.i])
 const shelter=b.objective==='guard'&&b.fieldLimit?
  (protectsBeacon(field,v)?'covered':beaconGuard(b)&&!beaconGuard(field)?'open':null):null
 return {i:v.i,delay,first,remaining,before,impacts,effects,start,avoidsAlarm,exposed,shelter,outgoing:unit(field,b.cur)}
}

// Show the earliest charge that will reach this Pokémon before guard expires.
// With no incoming move, describe the angle relative to the nearest opponent.
export function guardPlan(b,u){
 const guard=speedDelay(b,u),wait=speedDelay(b,u,true)
 const charge=b.casts.slice().sort((a,c)=>a.at-c.at).find(c=>{
  const source=unit(b,c.uid),aim=b.tiles[c.i],move=queuedMove(c)
  return c.at<finalTick(b)&&c.at<=b.time+guard&&source?.hp&&aim&&aim.kind!=='void'&&move?.p>0&&affected(b,source,move,aim).includes(u)
 })
 const v=charge?unit(b,charge.uid):alive(b).filter(v=>v.side!==u.side).sort((a,c)=>gap(b,u,a)-gap(b,u,c)||a.at-c.at)[0]
 const directions=[0,1,2,3].map(d=>{
  if(charge)return projectGuard(b,u,d,charge)
  if(!v)return {angle:''}
  const dest=where(b,u),src=where(b,v)
  return {angle:u.passive==='Shell Armor'?'Front':flank(dest,d,src)}
 })
 return {guard,wait,gain:waitGain(b,u),source:v,move:charge?.name,tick:charge?charge.at-b.time:null,directions}
}

export function routeInfo(b,u,t,path,orders=incoming(b)){
 if(!path)return
 const body=footprint(b,u,t)
 const cost=path.reduce((n,i)=>n+Math.max(...footprint(b,u,b.tiles[i]).map(p=>terrainCost(b,u,p))),0)
 const effects=exposure(b,u,t)
 const landing=isBerry(u.held)&&(effects.scorch||effects.poison)?projectLanding(b,u,t):null
 if(landing?.berry?.prevented==='poison')effects.poison=false
 const danger=[]
 if(orders.length){
  const atDest={...b,units:b.units.map(v=>v===u?(landing?.arriving||{...v,i:t.i}):v)}
  if(b.casts.some(c=>queuedMove(c)?.effect==='chain'))orders=incoming(atDest)
  for(const order of orders){
   if(!body.some(p=>order.cells.includes(p.i)))continue
   const hit=orderImpact(atDest,order).hits.find(h=>h.uid===u.uid)
   if(hit&&(hit.damage>0||hit.moved!=null||hit.added.some(ailment)))
    danger.push({...order,damage:hit.damage})
  }
 }
 const phaseGate=u.boss&&u.phase<3?Math.floor(u.max*(u.phase===1?.66:.33)):0
 const fatal=effects.scorch>=u.hp&&!phaseGate
 const hp=Math.max(phaseGate,u.hp-effects.scorch)
 const result=landing?landing.arriving.hp:hp?Math.min(u.max,hp+effects.heal):0
 const alarm=routeAlarm(b,u,path)
 let shelter=null
 if(b.objective==='guard'&&!beaconGuard(b,u)){
  const now=protectsBeacon(b,u),next=!fatal&&protectsBeacon(b,u,t)
  if(now!==next)shelter=next?'covered':'open'
 }
 return {...effects,...(landing?.berry?{berry:landing.berry.name}:{}),cost,budget:movementBudget(u),shelter,seal:!fatal&&atSeal(b,u,t),alarm,alarmLoss:alarm&&b.progress>=2,danger,fatal,hp:result,change:result-u.hp}
}

// In Oak's first catch, even a startled Pidgey only walks and waits.
// The meadow lesson and wild expeditions do allow the target to hit back.
export const peacefulTarget=(b,u)=>b.tutorial==='catch'&&u.wild

// Only Formation looks ahead to a walk. Compare describes an immediate
// response from the current square. Both count each foe once, including
// area attacks and water, and respect the selected partner's immunities.
export function reachableEnemies(f,a,includeMovement=false){
 const cells=new Set(footprint(f,a))
 const result=[]
 for(const foe of alive(f)){
  if(foe.side===a.side||missedTurn(foe)||peacefulTarget(f,foe))continue
  const starts=[where(f,foe)]
  if(includeMovement&&!foe.moved)for(const i of movement(f,foe).keys())starts.push(f.tiles[i])
  for(const m of actions(foe,f)){
   if(m.p<=0||!affordable(foe,m)||tooLate(f,m)||!forecast(f,foe,m,a).power)continue
   const direct=m.shape==='single'&&m.type!=='Electric'&&m.effect!=='chain'
   const aim=direct?[...cells]:f.tiles
   if(!starts.some(src=>(m.r?aim:[src]).some(t=>validTarget(f,foe,m,t,src)&&area(f,foe,m,t,src).some(p=>cells.has(p)))))continue
   result.push(foe.uid);break
  }
 }
 return result
}

// Distinguish immediate reach from move-then-attack. This is a view of the
// current terrain and energy, including indirect attacks and water networks.
export function threatMap(b,u,includeMovement=true){
 const result=new Map(),start=where(b,u)
 if(!u.hp||missedTurn(u)||peacefulTarget(b,u))return result
 const choices=actions(u,b).filter(m=>affordable(u,m)&&(m.p>0||['sleep','flinch'].includes(m.effect)))
 const spaces=[start]
 if(includeMovement&&!u.moved)for(const i of movement(b,u).keys())spaces.push(b.tiles[i])
 for(const src of spaces)for(const m of choices){
  const focus=m.r?b.tiles:[src]
  for(const t of focus){
   // A targeted dash needs an opponent. An empty cell may hold the unit
   // whose safety we're evaluating, but a tree or allied unit cannot.
   if(!validTarget(b,u,m,t,src,m.target!=='enemy'))continue
   if(m.target==='enemy'&&(!valid(t)||occupant(b,t,u)?.side===u.side))continue
   for(const q of area(b,u,m,t,src)){
    if(!valid(q))continue
    const entry=result.get(q.i)
    const moving=src!==start
    if(entry&&(!entry.moving&&moving||entry.moving===moving&&entry.move.p>=m.p))continue
    result.set(q.i,{uid:u.uid,src:src.i,i:t.i,move:m,moving})
   }
  }
 }
 return result
}

