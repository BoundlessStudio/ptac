import {relayIntent,relayChoice,statusValue,allyValue,stageValue,resetValue} from './battle-intent.js'
import {signatureValue} from './kanto/wild-sense.js'
import {wildLanding} from './kanto/wild-risk.js'
import {ailment,innateBlock} from './conditions.js'
import {inHabitat,rememberWild,wildAims,wildPurpose,wildUtility} from './kanto/wild-tactics.js'
import {preference} from './community/tactics.js'
import {trainerPreference} from './kanto/opponents.js'
// The AI uses exactly the legal spaces, forecasts and environmental rules the player sees.
import {followThrough} from './teamwork.js'
import {sharedWeakness} from './matchups.js'
import {escorting,missionUnit,bannerState,waveTiles,roundLimit} from './objectives.js'
import {healingAmount,movementBudget,speedDelay,stormHit,feeding,missedTurn,queuedMove,landingRoute,launchStats,beaconHit,tooLate,ballChoices,projectSwitch,beaconGuard,protectsBeacon,switchPlan,switchPokemon,reserves,routeAlarm,shiftsCover,movableCover,escortPlan,rescueApproach,movement,active,alive,affected,unit,where,forecast,effectiveness,skyborn,actions,affordable,validTarget,act,move,wait,itemMove,facing,occupant,area,watched,flank,captureOdds,footprint,exposure,gap} from './combat.js'
import {near,dist,wet} from './boards.js'
import {fixedDamage,moves} from './rules.js'
import {incoming} from './planning.js'
import {statGroups} from './battle-stats.js'
import {saveForCoverage,approachForAttack,routeToAim,sneakDetour,statChoices,wildIntent,wildPosition,wildAttack,weatherValue,ferryValue,reviewPlan,coverNextPartner} from './strategy.js'

function objective(b,u){
 const goal=b.tiles[b.goal]
 if(!goal)return
 if(u.escort||['control','block','guard','siege'].includes(b.objective))return goal
 if(missionUnit(u)&&!escorting(b)&&['rescue','escape','sneak'].includes(b.objective))return goal
}
function candidates(b,u,m,other,allies,src){
 if(m.r===0)return [src]
 if(m.effect==='copy')return [...other,...allies].filter(v=>v!==u).map(v=>where(b,v))
 if(m.target==='ally'||m.effect==='wish')return allies.flatMap(v=>v===u?[src]:footprint(b,v))
 if(m.target==='empty'){
  const goal=objective(b,u)
  if(['wall','vines'].includes(m.effect)&&!u.side&&b.wave)return [...new Set([...waveTiles(b),...(goal?near(b,goal):[])])]
  if(m.effect==='warp'&&m.p>0){
   const options=other.flatMap(v=>footprint(b,v).flatMap(t=>near(b,t)))
   if(goal)options.push(goal,...near(b,goal))
   return [...new Set(options)]
  }
  if((m.effect==='warp'||m.effect==='ferry')&&goal&&!b.goalHP&&!(b.objective==='block'&&!u.side))return [goal,...near(b,goal)]
  if(['wall','vines'].includes(m.effect)&&goal&&b.goalSide===u.side)return near(b,goal)
  return []
 }
 let spots=other.flatMap(v=>footprint(b,v))
 if(shiftsCover(m))spots.push(...b.tiles.filter(movableCover))
 if(b.goalHP&&b.goalSide!==u.side)spots.push(b.tiles[b.goal])
 if(m.type==='Electric'&&other.some(v=>footprint(b,v).some(wet)))spots.push(...b.tiles.filter(wet))
 if(m.shape==='cross'||m.shape==='burst')spots=[...new Set([...spots,...spots.flatMap(t=>near(b,t))])]
 return spots
}
// Only the first Route 1 catch uses berries. A missed throw also alerts
// Pidgey. No extra random draw is taken from the battle or capture stream.
function catchLesson(b,u){
 const src=where(b,u)
 const nearFoe=alive(b).filter(v=>!v.side).sort((a,d)=>gap(b,u,a)-gap(b,u,d))[0]
 if(!nearFoe)return {i:u.i,dir:u.dir}
 const target=where(b,nearFoe),d=dist(src,target)
 const peck=feeding(b,u),bird=b.tutorial==='catch'
 // Approach in short steps. After a hit, back off one square but stay
 // within throwing distance. Neither partner can kite a learner forever.
 const startled=!peck&&(bird||u.hp<u.max||b.bag['Poké Ball']<12)
 const back=startled&&d<3
 const steps=bird||back?1:2
 const destinations=u.moved?[]:[...movement(b,u)].filter(([i,path])=>{
  if(path.length>steps||i===u.i)return false
  return path.every(j=>{
   const risk=exposure(b,u,b.tiles[j])
   return !risk.scorch&&!risk.poison
  })
 }).map(([i])=>b.tiles[i])
 // Let the player see the wind-up and take at least one turn. Use a
 // real basic move, avoiding a knockout or a string of hits on a novice.
 const counter=!bird&&u.uid===b.mark&&u.turns%3===2&&u.hp>u.max*.22
 const move=counter&&actions(u,b).find(m=>m.name===(u.id===19?'Tackle':'Vine Whip')&&affordable(u,m))
 if(move){
  for(const t of [src,...destinations]){
   if(!validTarget(b,u,move,target,t))continue
   const risk=forecast(b,u,move,nearFoe,t).power
   if(!risk||nearFoe.hp-risk<nearFoe.max*.28||risk>nearFoe.max*.46)continue
   return {i:t.i,dir:facing(t,target),m:move,target:target.i}
  }
 }
 const wanted=peck?Math.max(2,d-1):back?d+1:bird?2:1
 const cost=t=>Math.abs(dist(t,target)-wanted)
 const choice=destinations.sort((a,v)=>cost(a)-cost(v)||dist(a,src)-dist(v,src))[0]
 const t=choice&&cost(choice)<=cost(src)?choice:src
 return {i:t.i,dir:facing(t,target)}
}
// Fire and Pursuit can push a moving boss past a phase threshold. Recheck
// its action from the new tile using the changed weather and terrain,
// without advancing the real battle or taking a second movement.
const sparring=(b,u)=>b.tutorial==='duel'&&u.side&&u.turns===1
export function plan(b){
 const u=active(b)
 if(u.wild&&(b.tutorial==='catch'||b.tutorial==='catch2'))return catchLesson(b,u)
 const choice=chooseTurn(b)
 // The rival approaches and gives the player a chance to line up a hit.
 if(sparring(b,u))return {i:choice.i,dir:choice.dir}
 if(!u.boss||u.phase>=3||choice.i===u.i||u.moved||
    (!u.status.pursuit&&!exposure(b,u,b.tiles[choice.i]).scorch))return choice
 const field=structuredClone({...b,events:[],log:[]})
 if(!move(field,choice.i)||field.end||field.replacement||active(field)?.uid!==u.uid)return {i:choice.i}
 return active(field).phase===u.phase?choice:chooseTurn(field)
}

// Wild Skirmishes have their own practice balls. A legal catch can end
// a stalemate without spending any supplies from the journey.
function stalemateCatch(b,u,v,paths,allies){
 if(b.mode!=='Skirmish'||!v.wild||b.round<=4||!['defeat','duel'].includes(b.objective)||
    b.casts.length||b.units.some(m=>m.reserve&&m.hp))return
 const canHit=(a,d)=>actions(a,b).some(m=>m.p>0&&effectiveness(m,d))
 if(!ballChoices(b,u,v).some(o=>o.name!=='Master Ball'))return
 if(allies.length===1&&!canHit(u,v)&&!canHit(v,u))return v
 // A last opponent with stacked defenses can take just one HP per hit.
 // In the final twelve rounds, allow a catch if even two hits per partner
 // per round are too slow. Check every angle and move, even at low EP.
 const left=roundLimit(b)-b.round+1
 if(left<=12&&v.hp>2*left*allies.length){
  let best=0
  for(const a of allies){
   const attacks=actions(a,b).filter(m=>m.p>0)
   const steps=a===u?paths:movement(b,a)
   for(const i of [a.i,...steps.keys()])for(const m of attacks){
    best=Math.max(best,forecast(b,a,m,v,b.tiles[i]).power)
    if(best>1)return
   }
  }
  if(best===1)return v
 }
}

function chooseTurn(b){
 const u=active(b),allies=alive(b).filter(v=>u.side===v.side),other=alive(b).filter(v=>u.side!==v.side)
 const start=where(b,u),goal=objective(b,u)
 const gate=!u.side&&b.objective==='block'&&!u.npc&&goal
 const route=u.escort?escortPlan(b,u):rescueApproach(b,u)
 if(route)return {i:route.i,dir:facing(b.tiles[route.i],b.tiles[b.goal])}
 const bulky=v=>v.defense+v.spDefense>=v.attack+v.spAttack+3||v.passive==='Multiscale'&&v.hp===v.max
 const flag=b.objective==='control'?bannerState(b):null
 const entry=waveTiles(b)
 const guard=b.objective==='guard'&&b.fieldLimit
 // A last survivor can alternate healing and resting indefinitely.
 // An outnumbered final opponent can also draw two healers into a loop.
 // Press the attack or guard late in fights that require a breakthrough.
 const drawnOut=b.round>12&&(allies.length===1||other.length===1||b.round>23)&&other.length>0&&
  (['defeat','duel','boss','control','sneak','escape','rescue'].includes(b.objective)||
   b.objective==='siege'&&(u.side!==b.goalSide||b.round>20))
 const lastChallenger=flag&&!u.side&&!u.npc&&!flag.held&&allies.filter(missionUnit).length===1
 const anchor=guard&&beaconGuard(b,u)
 // A warp is useful if it *takes* ground. Stepping off a banner and
 // warping right back is not a new capture, even if it ends on the center.
 const warpValue=(src,t)=>{
  if(!goal||b.goalHP||b.objective==='block'&&!u.side)return 0
  if(flag){
   const atGoal=flag.zone.includes(t)
   if(!atGoal&&flag.zone.includes(src))return -120
   if(atGoal&&!flag.zone.includes(start)&&!flag.zone.includes(src))return 120
   return 0
  }
  return t===goal?1600:(Math.min(dist(start,goal),dist(src,goal))-dist(t,goal))*101
 }
 const post=b.barrier&&u.side===b.goalSide&&!beaconGuard(b,u)
 const escort=escorting(b)&&allies.find(v=>v.escort)
 const passage=escort?escortPlan(b,escort):null
 const corridor=passage?.remaining||[]
 const smart=!u.side||b.difficulty==='Expert',easy=u.side&&b.difficulty==='Relaxed'
 const continuation=easy?null:followThrough(b,u)
 const instinct=wildIntent(b,u,allies,other)
 const roaming=inHabitat(b,u)
 // A timid last opponent in a practice battle has no habitat memory of
 // fleeing on the previous turn. Stop withdrawing once the duel drags on.
 if(drawnOut&&instinct.retreat&&!roaming&&b.mode==='Skirmish'&&allies.length===1&&other.length===1)instinct.retreat=false
 const weatherMoves=smart||b.gym&&!easy||roaming
 const statValue=statChoices(b,u,smart)
 const ownSetup=stageValue(u,other)
 const setups=new Map(other.filter(v=>v.stages).map(v=>[v,stageValue(v,allies)]))
 const paths=u.moved?new Map():movement(b,u)
 const range=Array.from(paths.keys(),i=>b.tiles[i])
 const sneaking=b.objective==='sneak'&&missionUnit(u)
 // Preserve the last alarm. As the deadline approaches, spend spare
 // alarms to cross a watched choke point instead of doubling back.
 const costsAlarm=sneaking?(b.progress>=2?8800:Math.max(12,(b.progress?480:340)-Math.max(0,b.round-6)*50)):0
 const sentry=b.objective==='sneak'&&u.side&&b.progress<2&&u.index<2?b.tiles[b.goal]:null
 const kit=actions(u,b)
 // If direct attacks cannot connect, the only progress may come from
 // confusion or residual damage. Keep those options in a long duel.
 const indirect=drawnOut&&!kit.some(m=>m.p>0&&other.some(v=>effectiveness(m,v)>0))
 // No reason to keep topping ourselves up if every remaining attack
 // feeds an immunity. Preserve time for status effects or a switch.
 const longDuel=drawnOut&&['duel','defeat'].includes(b.objective)
 const stalledTeam=longDuel&&indirect&&!allies.some(a=>a!==u&&
  actions(a,b).some(k=>k.p>0&&other.some(w=>effectiveness(k,w))))
 const lockedPush=u.locked&&moves[u.locked]?.effect==='push'
 const unanswered=(longDuel||lockedPush&&b.round>4&&['duel','defeat'].includes(b.objective))&&allies.length===1?
  other.filter(v=>!actions(v,b).some(k=>k.p>0&&effectiveness(k,u))):[]
 const choices=kit.filter(m=>affordable(u,m)&&!tooLate(b,m)&&!(m.effect==='weather'&&(!weatherMoves||b.weather===m.arg)))
 // A slow field holder can take four enemy turns per activation. Focus
 // on attackers that can inflict that drop before they control the flag.
 const slowThreats=flag&&!u.side?other.filter(v=>actions(v,b).some(k=>k.p>0&&k.effect==='slow'&&effectiveness(k,u))):[]
 // If only one defender can damage a challenger, make its shot count.
 // Otherwise its teammates may be left guarding against an immunity.
 const soleCounterTargets=flag?.held&&flag.opposed&&u.side&&allies.length>1?
  other.filter(v=>!allies.some(a=>a!==u&&actions(a,b).some(k=>k.p>0&&effectiveness(k,v)))):[]
 const spreadOut=slowThreats.some(v=>actions(v,b).some(m=>m.effect==='slow'&&m.shape!=='single'))
 // Draw defenders off a choke point while waiting for the only attack
 // allowed by a Choice Scarf. Leave room to shoot from a new angle.
 const drawOut=lockedPush&&unanswered.length&&unanswered.length===other.length&&!choices.some(k=>k.p>0)
 // Two copies with only resisted hits can restore most of each other's
 // damage for free. Keep up pressure instead of healing every scratch.
 const mirror=b.round>4&&allies.length===1&&other.length===1&&['defeat','duel'].includes(b.objective)&&
  (u.transformed===other[0].id||other[0].transformed===u.id)&&
  !kit.some(m=>m.p>0&&effectiveness(m,other[0])>=1)
 const drainDuel=mirror&&kit.some(m=>m.effect==='drain')
 const sustainDuel=drainDuel||mirror&&(u.status.aquaRing||u.status.ingrain||u.held==='Leftovers')
 // Compare each form once. An ally with a type advantage can be worth
 // more than mirroring the strongest foe. Mew can still take a direct hit.
 const forms=new Map()
 if(choices.some(m=>m.effect==='copy')){
  for(const v of [...other,...allies]){
   if(v===u)continue
   // Prefer a strong counter to a particular opponent. Discount a form
   // when all its attacks are blocked by another active foe. In particular,
   // copying a Volt Absorb user can leave a team unable to finish the fight.
   const attacks=actions(v,b).filter(m=>m.p>0&&m.c<=u.cap)
   const hits=other.map(foe=>Math.max(0,...attacks.map(m=>{
    const stat=m.category==='Physical'?v.attack:v.spAttack
    if(fixedDamage(m))return u.level*effectiveness(m,foe)
    return (m.p+stat*.5)*effectiveness(m,foe)*(v.types.includes(m.type)?1.18:1)/(m.delay||m.recharge?1.6:1)
   })))
   // A boss cannot switch out of a copy. Avoid taking a form whose
   // entire set is double resisted by an opponent healing every turn.
   const trapped=u.boss&&v.side!==u.side&&v.held==='Leftovers'&&
    attacks.every(m=>effectiveness(m,v)<=.25)&&kit.some(m=>m.p>0&&effectiveness(m,v)>.25)
   const power=trapped?0:hits.includes(0)?hits.reduce((a,b)=>a+b,0)/hits.length:Math.max(0,...hits)
   forms.set(v,Math.min(105,power)*.54+(v.speed+v.defense+v.spDefense)*.045)
  }
 }
 const marked=b.objective==='capture'?unit(b,b.mark):
  !u.side&&!u.npc&&other.length===1&&stalemateCatch(b,u,other[0],paths,allies)
 const catchGoal=!u.side&&marked?.hp
 const protecting=allies.find(v=>v.escort)
 const orders=incoming(b)
 // When both teams stay on the banner, splitting chip damage across
 // defenders gives their healer time to undo it. Focus the healer first.
 const contest=(flag?.held&&flag.opposed||drawnOut)&&!easy
 const restore=contest?other.filter(v=>actions(v,b).some(m=>m.p<0&&m.r>0))
  .sort((a,c)=>a.hp/a.max-c.hp/c.max||a.uid-c.uid)[0]:null
 const chargeHazards=new Set(orders.filter(c=>c.name!=='Lightning'||stormHit(u)===12).flatMap(c=>c.cells))
 const areaThreat=smart&&other.some(v=>!missedTurn(v)&&actions(v).some(k=>k.p>0&&['burst','cross','cone'].includes(k.shape)&&affordable(v,k)))
 const vulnerable=allies.filter(v=>v!==u&&v.hp<v.max*.45)
 const recoveringAgain=u.healChain===2&&choices.some(m=>m.p>0&&other.some(v=>effectiveness(m,v)))
 const reset=choices.some(m=>m.effect==='haze')?resetValue(u,allies,other):0
 const weatherScores=new Map(choices.filter(m=>m.effect==='weather').map(m=>[m,weatherValue(b,m,allies,other)]))
 const launch=new Map(choices.filter(m=>m.delay).map(m=>[m,launchStats(u,m)]))
 const relays=new Map()
 for(const m of choices)if(m.effect==='pivot'||m.effect==='baton')relays.set(m,relayIntent(b,u,m,other))
 const shortlist=new Map(),arrivals=new Map()
 // Check travel and cover once per move. These skills have a useful
 // destination even on a field without a scripted goal.
 const utility=new Map(),aimTiles=new Map()
 if(roaming)for(const m of choices){
  if(!m.p&&m.target==='empty')
   utility.set(m,wildUtility(b,u,m,instinct,other,chargeHazards))
  else if(m.r&&m.target==='tile')aimTiles.set(m,wildAims(b,m,other))
 }
 if(catchGoal&&!u.npc) {
  const orb=ballChoices(b,u,marked).find(o=>o.name!=='Master Ball')?.name
  if(orb)choices.push(itemMove(orb))
 }
 let best={score:-Infinity,i:u.i},closest=other.toSorted((a,c)=>dist(start,where(b,a))-dist(start,where(b,c)))[0]
 for(const src of [start,...range]){
  const d=closest?dist(src,where(b,closest)):0
  const flee=instinct.retreat
  const risk=exposure(b,u,src)
  let base=(flee?3:-2.15)*d+wildPosition(b,u,src,instinct)
  if(src!==start&&risk.scorch>=u.hp)continue
  if(roaming){
   const landing=wildLanding(b,u,src,risk)
   arrivals.set(src.i,landing)
   base+=landing.score
   // A shot from a one-way drop can strand a walker for the rest of
   // the fight. Ignore temporary occupants and still allow a winning hit.
   if(src!==start&&!skyborn(u)&&u.mode!=='phase'&&u.mode!=='burrow'&&
      near(b,src).every(t=>t.prop||t.h-src.h>u.jump))base-=90
   if(instinct.past?.from===src.i&&instinct.past.quiet&&src!==start)base-=5
   if(easy&&(risk.scorch||risk.poison||chargeHazards.has(src.i)))base-=32
  }
  if(sustainDuel)base+=2*d+src.h
  if(drawOut)base+=Math.min(3,d)*4
  // Higher ground improves both damage and drain healing. In snow the
  // climb may take another turn, so favor an open approach to a ledge.
  if(drainDuel&&near(b,src).some(t=>t.h>src.h&&t.h-src.h<=u.jump&&!t.prop&&!occupant(b,t,u)))base+=2
  const spotted=sneaking&&routeAlarm(b,u,paths.get(src.i)||[src.i])
  if(spotted)base-=costsAlarm
  // A guest can fight beside the team but cannot take the seal.
  if(!u.side&&!goal&&!escorting(b)&&['sneak','escape','rescue'].includes(b.objective)&&footprint(b,u,src).includes(b.tiles[b.goal]))base-=600
  // If several defenders remain, let the sentries close on a lone
  // intruder instead of pushing it back and returning to their posts.
  if(sentry&&!(drawnOut&&other.length===1&&allies.length>1)){
   const d=dist(sentry,src)
   base-=d===0?225:d>1?19*(d-1):0
   if(src.x<sentry.x)base+=11
  }
  if(catchGoal)base-=dist(src,where(b,marked))*3
  if(escort){
   if(footprint(b,u,src).includes(b.tiles[b.goal]))base-=900
   // An ally may stand on the traveler's only reachable landing in snow.
   // Clear that lane even while opponents are still fighting.
   if(corridor.includes(src.i))base-=other.length&&passage.i!==escort.i?10:200
   // A one-tile lane may offer only other corridor tiles. Prefer moving
   // ahead in line over standing on the stranded traveler's first step.
   if(passage.i===escort.i&&corridor[0]===src.i)base-=120
   // Keep one defender beside a vulnerable traveler while the others engage.
   const nearEscort=gap(b,u,escort,src)===1
   if(nearEscort&&!allies.some(v=>v!==u&&v!==escort&&!v.npc&&gap(b,v,escort)===1))base+=escort.hp<escort.max*.7?46:23
  }
  if(entry.length&&footprint(b,u,src).some(t=>entry.includes(t))){
   base+=u.side?-25:other.length?12:52
  }
  // Leave room to move when a defender can slow several allies at once.
  if(spreadOut&&allies.some(v=>v!==u&&gap(b,u,v,src)<=2))base-=100
  // A lone challenger can otherwise retreat and heal indefinitely after
  // a shove. Take ground while recovering, especially late in the match.
  if(lastChallenger)base-=Math.min(...flag.zone.map(t=>dist(t,src)))*Math.min(28,b.round)
  if(flag&&footprint(b,u,src).some(t=>flag.zone.includes(t))){
   if(!u.side&&!flag.held||u.side&&!flag.opposed)base+=80
   if(flag.held&&flag.opposed||b.progress>=2)base+=20
  }
  if(goal){
   if(guard&&!u.side&&!anchor&&protectsBeacon(b,u,src))base+=b.goalHP<=b.goalMax*.55?124:85
   if(post&&!easy&&protectsBeacon(b,u,src))base+=smart?112:72
   base-=dist(src,goal)*(sneaking?58:u.escort||['escape','rescue'].includes(b.objective)?95:b.objective==='block'&&u.side?40:6)
   if(footprint(b,u,src).includes(goal))base+=sneaking?2400:b.objective==='block'?2000:70
  }
  if(smart||!easy){
   base+=src.h*1.2
   if(footprint(b,u,src).some(p=>chargeHazards.has(p.i))){
    const incomingDamage=orders.reduce((sum,c)=>{
     if(!footprint(b,u,src).some(p=>c.cells.includes(p.i)))return sum
     if(!c.uid)return sum+(c.name==='Collapse'?u.max:12)
     if(queuedMove(c).p<=0)return sum
     const victim={...u,i:src.i}
     return sum+forecast(b,unit(b,c.uid),queuedMove(c),victim).power
    },0)
    if(incomingDamage>0)base-=smart?Math.max(32,Math.min(incomingDamage,u.hp))+(incomingDamage>=u.hp?120:0):25
   }
   if(areaThreat&&!bulky(u)&&u.passive!=='Friend Guard')base-=allies.filter(v=>v!==u&&gap(b,u,v,src)===1&&!bulky(v)).length*4.5
   if(protecting&&u!==protecting&&dist(where(b,protecting),src)<=1)base+=bulky(u)?27:4
   if(smart){
    const dangerous=other.filter(v=>!missedTurn(v)&&dist(where(b,v),src)<=2)
    base-=dangerous.length*(bulky(u)?0:u.escort?58:u.hp<u.max*.4?6.5:1.4)
    if(!u.escort&&u.speed>=120&&dangerous.some(v=>flank(where(b,v),v.dir,src)==='Rear'))base+=6
   }
   if(risk.scorch)base-=35
   if(risk.poison)base-=16
   if(u.hp<u.max&&risk.heal)base+=Math.min(risk.heal,u.max-u.hp)
   if(bulky(u)||u.passive==='Friend Guard'){
    for(const v of allies)if(v!==u&&gap(b,u,v,src)===1)base+=vulnerable.includes(v)?(smart?11:7):3.6
   }
   if(smart&&u.hp<u.max*.33)base+=Math.min(4,d)*2.6
  }
  if(base>best.score)best={score:base,i:src.i,dir:closest?facing(src,where(b,closest)):u.dir,spotted}
  for(const m of choices){
   // Guardians can strike with a Leap move. Resolution keeps them anchored.
   if(gate&&footprint(b,u,src).includes(gate)&&['dash','swap','warp','ferry'].includes(m.effect))continue
   const use=utility.get(m)
   if(utility.has(m)&&(!use||src!==start))continue
   const aims=use?[b.tiles[use.target]]:aimTiles.get(m)
   for(const t of aims??candidates(b,u,m,other,allies,src)){
    if(!validTarget(b,u,m,t,src))continue
    let score=0,passenger,contact=false,finisher=false,helmet=false
    const relay=relays.has(m)&&relayChoice(b,relays.get(m),src,chargeHazards.has(src.i))
    if(relay){
     score=relay.score;passenger=relay.passenger
    }
    if(m.effect==='baton'){
     if(drawnOut||!relay||relay.score<=0)continue
    }else if(m.effect==='wish'){
     const recipient=t.i===src.i?u:occupant(b,t,u)
     if(!recipient||recipient.side!==u.side||drawnOut||recipient.hp>=recipient.max*.75)continue
     score=Math.min(recipient.max-recipient.hp,healingAmount(u,recipient,Math.ceil(u.max/2)))*(recipient===u||recipient.at>=b.time+50?.65:.36)
    }else if(use){score=use.score;passenger=use.passenger}
    else if(m.item){
     if(!catchGoal||!footprint(b,marked).includes(t))continue
     const chance=captureOdds(b,u,marked,m)
     score=chance>=45||marked.hp/marked.max<.84||chargeHazards.has(marked.i)?600+chance:98+chance*.62
    }else if(m.effect==='haze'){
     if(reset<=0)continue
     // Even a fully boosted last opponent can be knocked out now.
     score=Math.min(80,reset)-m.c*.6
    }else if(m.effect==='weather'){
     score=weatherScores.get(m)
     if(roaming&&(score<=0||instinct.stale||b.round>12))continue
    }
    else if(m.effect==='copy'){
     const v=occupant(b,t,u)
     score=u.moves.length===1?44+forms.get(v):forms.get(v)*.45
    }else if(m.effect==='ferry'){
     const ride=ferryValue(b,u,src,t,goal)
     if(!ride)continue
     score=ride.score;passenger=ride.passenger
    }else if(m.effect==='warp'&&!m.p)score=warpValue(src,t)
    else if(shiftsCover(m)&&movableCover(t)){
     const step=goal?dist(src,goal)-dist(t,goal):0
     // Exchange cover to take the flag, close an entry or reach an exit.
     if(flag&&flag.zone.includes(t)&&!flag.zone.includes(src))score=74
     else if(!u.side&&entry.includes(src)&&!entry.includes(t))score=18
     else if(!u.side&&['rescue','escape','sneak'].includes(b.objective)&&step>0&&!watched(b,u,t))score=step*100
     else if(goal&&u.side&&b.objective==='block'&&step>0)score=step*42
     else continue
    }
    else if(['wall','vines'].includes(m.effect))score=entry.includes(t)&&!u.side?34:other.some(v=>dist(where(b,v),t)===1)?28:8
    else{
     if(b.goalHP>0&&m.p>0&&area(b,u,m,t,src).some(c=>c.i===b.goal)){
      if(u.side===b.goalSide)continue
      // A defender can Rest through every attack. Finish the objective.
      if(drawnOut&&b.objective==='siege')score+=200
      // On Relaxed, challenge the defending Pokémon before trying to
      // break a protected beacon with repeated long-range attacks.
      if(b.barrier){
       const hit=beaconHit(b,launch.get(m)||u,m)
       score+=42+hit.power+(hit.breaks?18:0)-m.c*2
      }else score+=guard&&easy&&anchor?m.p*.25:m.p+44
     }
     const targets=affected(b,u,m,t,src)
     if(roaming&&m.target==='tile'&&!targets.some(v=>v.side!==u.side))continue
     if(m.effect==='warp'&&m.p>0){
      if(targets.some(v=>v.side===u.side))continue
      score+=warpValue(src,t)
     }
     for(const v of targets){
      const allied=v.side===u.side
      const {power,mult,decoy}=forecast(b,launch.get(m)||u,m,v,src)
      if(decoy){
       score+=(allied?-2:1)*(decoy+(decoy===v.decoy?8:0))
       continue
      }
      if(m.p<0){
       // A healthy last survivor must keep contesting the objective.
       // Healing every scratch can otherwise lock two resistant units in a loop.
       const conserve=sustainDuel||drawnOut&&(v===u||b.round>28)
       const urgency=conserve?(b.round>23||stalledTeam?0:.08):lastChallenger&&b.round>14?.12:v===u&&u.hp>u.max*.52?.33:1
       const sleeps=m.effect==='rest'&&v.held!=='Lum Berry'
       const setup=v===u?ownSetup:stageValue(v,other)
       const returns=setup<=-2?.6:setup>=2?1.14:1
       score+=-power*(smart?1.32:.91)*urgency*(sleeps?.45:1)*returns
       if(power<0&&v.hp<v.max*.3&&urgency===1)score+=smart?15:6
       // A foe can reapply poison on every hit. If the heal is no longer
       // worth a turn, the cure must not keep Rest ahead of an attack.
       if((m.effect==='cleanse'||m.effect==='rest')&&(v.status.poison||v.status.burn||v.status.sleep||v.status.flinch))score+=conserve?9*urgency:9
       continue
      }
      if(m.target==='ally'){
       if(statGroups[m.effect]){
        const value=statValue(v,m)
        if(value>0)score+=value+signatureValue(u,m,v,instinct)
       }
       else if(m.effect==='shift'){
        if(v.hp<v.max*.35&&other.some(w=>gap(b,v,w)<=2)&&other.every(w=>dist(src,where(b,w))>=3))score+=23
       }else if(!drawnOut)score+=allyValue(b,u,v,m,src,other,chargeHazards.has(src.i))
       continue
      }
      if(!mult||m.p>0&&!power&&!allied)continue
      // Stacking paralysis and Speed drops before the first missed turn
      // can leave the pack guarding for several turns until its only foe wakes.
      if(roaming&&!allied&&!m.p&&other.length===1&&v.status.sleep>1&&
         (m.effect==='paralysis'&&v.stages?.speed<0||m.effect==='slow'&&v.status.paralysis))continue
      if(!m.p&&ailment(m.effect)&&!allied&&!statGroups[m.effect]){
       const status=statusValue(m,v,u.turns)
       if(!status)continue
       if(b.objective==='capture'&&v===marked&&['burn','poison','toxic','seed','bind'].includes(m.effect))continue
       // A last pair can spend every recovered EP putting each other
       // back to sleep. Keep enough for a hit instead. Leave charge
       // interrupts, catches and group setups available.
       if(drawnOut&&!indirect&&allies.length===1&&other.length===1&&!catchGoal&&
          (m.effect==='sleep'||m.effect==='flinch')&&['duel','boss','defeat','control'].includes(b.objective)&&
          !b.casts.length&&!choices.some(k=>k.p>0&&k.c<=u.energy-m.c&&effectiveness(k,v)>0))continue
       if(m.effect!=='sleep'&&m.effect!=='flinch'){
        const damage=indirect&&['confusion','seed','burn','poison','toxic','bind'].includes(m.effect)
        score+=status*(drawnOut&&!damage?.15:1)
       }
      }
      if(roaming){
       // Never discard a clean aim in favor of an equally strong one
       // through a partner, even on Relaxed or around a conducting pool.
       if(allied&&(power>0||m.target==='tile'&&m.effect&&(v!==u||ailment(m.effect)))){
        // Sleep Powder can catch the user. Check the projected position
        // in reviewPlan too, including temporary protection and Berries.
        if(power||m.p||!ailment(m.effect)){score=-10000;break}
        score-=2
        continue
       }
       if(!allied&&!m.p&&(v.status[m.effect]||innateBlock(v,m.effect)||
        (m.effect==='sleep'||m.effect==='flinch')&&(v.status.sleep||v.status.flinch||v.status.alert)))continue
       if(!allied&&!m.p&&ailment(m.effect)){
        if(v.held==='Lum Berry')continue
        // Preserve sleep for the next activation. Putting an isolated, very
        // slow target to sleep early can leave the entire pack waiting on it.
        if(m.effect==='sleep'&&!allied&&other.length===1&&
           v.at-b.time>2*speedDelay(b,u)&&!b.casts.some(c=>c.uid===v.uid))continue
        if(easy&&['sleep','flinch'].includes(m.effect))score+=10
       }
       const decisive=!allied&&power>=v.hp&&!m.delay
       // Preserve a companion’s sleep setup until the victim misses a
       // turn, unless a knockout or an imminent wake makes that moot.
       if(!allied&&v.status.sleep&&power>0&&!decisive&&!v.status.burn&&!v.status.poison&&!exposure(b,v).scorch){
        score=-10000;break
       }
       if(decisive){
        finisher=true
        score+=other.length===1?180:42
       }
      }
      // Taking the last opponent out also removes its stages. Do not
      // prefer Haze or another setup over an immediate winning hit.
      if(!allied&&!roaming&&!catchGoal&&!m.delay&&power>=v.hp&&other.length===1&&
         (reset>0||ownSetup||setups.size)&&['defeat','duel','boss'].includes(b.objective))score+=120
      if(m.p===0&&statGroups[m.effect]){
       const value=statValue(v,m)
       score+=value+(value>0?signatureValue(u,m,v,instinct):0)
       continue
      }
      if(power>0&&v.hp>power&&statGroups[m.effect])score+=statValue(v,m)*.45
      if(!allied&&power>0&&setups.has(v)){
       const pressure=setups.get(v)
       if(m.effect==='smog'&&power<v.hp)score+=Math.max(-32,Math.min(60,pressure*13))
       else if(pressure>0)score+=Math.min(16,pressure*(['flinch','sleep','interrupt'].includes(m.effect)?5:2))
      }
      const amount=easy&&!roaming&&!fixedDamage(m)?Math.max(0,m.p*.65):Math.min(power,v.hp)
      if(allied){
       score-=amount*(smart?2:1)+(v.escort||b.objective==='capture'&&v===marked?250:0)
       continue
      }
      if(catchGoal&&v.uid===marked.uid){
       if(m.delay||m.recharge||power>=v.hp||['poison','burn','push','throw','ignite','pull','cloud'].includes(m.effect)||v.hp<v.max*.7){
        score=-10000;break
       }
       if(m.effect==='flinch'||m.effect==='sleep')score+=90
       if(power>0)score+=47
      }
      score+=amount+wildAttack(b,u,v,src,instinct)+signatureValue(u,m,v,instinct)
      if(['Flame Body','Poison Point','Static','Cursed Body'].includes(v.passive)&&m.category==='Physical'&&power>0&&gap(b,u,v,src)<=1)contact=true
      if(!helmet&&v.held==='Rocky Helmet'&&u.passive!=='Magic Guard'&&m.category==='Physical'&&power>0&&(gap(b,u,v,src)<=1||m.effect==='dash'&&!u.status.fluffyTail&&!u.boss)){
       helmet=contact=true
       const cost=Math.ceil(u.max/10)
       score-=cost+(cost>=u.hp?70:0)
      }
      if(v===restore&&amount>0)score+=Math.min(amount,8+b.round)
      // Concentrate damage on a contested banner before its holder can
      // heal again. Repeated chip hits can otherwise cancel out entirely.
      if(flag?.held&&flag.opposed&&v.held==='Leftovers'&&amount>0&&flag.zone.includes(where(b,v))){
       score+=Math.min(power,Math.floor(v.max/16))
      }
      if(guard&&easy&&v===anchor)score+=9
      if(soleCounterTargets.includes(v)&&power>0)score+=Math.min(v.hp,power)
      if(slowThreats.length&&amount>0){
       score+=1.5*amount/Math.max(1,m.c)
       if(slowThreats.includes(v))score+=45
      }
      // Passive healing still triggers on a skipped turn. In a long
      // exchange, value damage per EP over another flinch and a rest.
      const healing=drawnOut&&(v.held==='Leftovers'||v.status.aquaRing||v.status.ingrain||
       v.passive==='Dry Skin'&&b.weather==='Rain'&&v.held!=='Utility Umbrella')
      if((healing||unanswered.includes(v))&&amount>0&&m.c>0)score+=Math.min(amount,v.max/8)/m.c
      // A defended beacon can pin the last attacker in snow. Stop paying
      // a premium for pushes that only undo its walk for one HP per round.
      if(drawnOut&&b.objective==='siege'&&other.length===1&&m.effect==='push'&&power===1&&v.hp>roundLimit(b)-b.round)score-=16
      if(!easy){
       if(v.hp<=power)score+=smart?24:12
       if(v.escort||v.boss)score+=20
       if(protecting&&dist(where(b,v),where(b,protecting))<=3)score+=25
       if(v.hp<v.max*.4)score+=6
       if(!healing&&(m.effect==='flinch'||m.effect==='sleep'))score+=10
       if(b.casts.some(c=>c.uid===v.uid&&(!m.delay||c.at>b.time+m.delay))&&(['pull','push','interrupt','sleep','flinch','throw','swap'].includes(m.effect)))score+=12
       if(m.effect==='push'&&where(b,v).h>1)score+=4
       // At minimum damage a push can undo the opponent's entire walk
       // indefinitely. Prefer another hit if shoves cannot finish in time.
       if(longDuel&&allies.length===1&&other.length===1&&m.effect==='push'&&
          power===1&&v.hp>roundLimit(b)-b.round&&
          choices.some(k=>k.p>0&&k.effect!=='push'&&!k.delay&&validTarget(b,u,k,t,src)&&
           forecast(b,u,k,v,src).power>0))score-=16
       if(smart&&vulnerable.some(w=>gap(b,v,w)<=2))score+=5
       if(smart&&m.delay&&v.at<b.time+m.delay&&!missedTurn(v))score-=Math.min(10,amount*.25)
      }
     }
     if(m.afterHit&&score>0)score+=statValue(u,m)*.5
     if(catchGoal&&(m.delay||m.recharge)&&m.p>0)continue
     if(m.delay){
      const vulnerable=other.some(v=>v.at<b.time+m.delay&&!missedTurn(v)&&gap(b,u,v,src)<=movementBudget(v)+3&&
       actions(v,b).some(k=>!k.delay&&affordable(v,k)&&(['flinch','sleep','push','pull','throw','swap','interrupt'].includes(k.effect))))
      score*=smart?vulnerable?.58:.81:.65
     }
     if(instinct.retreat&&m.effect==='dash'&&!finisher)score*=.15
     score-=m.c*.6
    }
    // In a long duel, do not spend every last EP alternating stat
    // changes. Leave enough energy for a hit while the opening lasts.
    if(!m.p&&statGroups[m.effect]&&allies.length===1){
     if(drawnOut&&u.hp<u.max*.35&&ownSetup>0)continue
     if(drawnOut)score*=.25
     else if(u.energy<=m.c&&u.turns>1)score*=.35
    }
    // Two consecutive healing moves are enough to reconsider attacking.
    // A lone medic with no viable shot can still keep a partner alive.
    if(recoveringAgain&&m.p<0)score*=.08
    if(continuation&&src===start&&m.name===continuation.move&&t.i===continuation.i){
     score+=Math.min(28,8+continuation.foes*7)
    }
    if(roaming&&instinct.stale&&!m.p&&m.effect!=='copy')score*=.15
    if(score<1)continue
    if(u.side&&b.community)score+=preference(b,u,m,src,t,continuation?.move===m.name&&continuation.i===t.i)
    if(u.side&&!easy&&b.trainerStyle)score+=trainerPreference(b.trainerStyle,m,src,t,occupant(b,t,u),effectiveness)
    if(m.effect==='dash'&&b.objective==='sneak'&&!u.side)continue
    // A move from the current tile may still break sight before the
    // turn ends. Review its actual impact before counting that alarm.
    const value=base+score+(spotted&&src===start?costsAlarm:0)+((src.i*17+t.i*7+b.seed)%11)*(easy&&!roaming?1.3:.02)
    const option={score:value,i:src.i,m,target:t.i,passenger,spotted}
    if(easy&&!roaming&&!m.recharge&&!relay){if(value>best.score)best=option;continue}
    // Preserve alternate aims for splash moves. Two different landing
    // squares can look identical before resolving water or knockback.
    const byTile=shortlist.get(m)||new Map()
    // Keep the ranged shot for full review when staying beside a banner
    // holder looks stronger but could trigger an adverse contact effect.
    const travel=roaming&&(aims||['dash','warp','swap'].includes(m.effect))
    const key=travel?src.i*b.tiles.length+t.i:contact?~t.i:t.i
    if((byTile.get(key)?.score??-Infinity)<value)byTile.set(key,option)
    shortlist.set(m,byTile)
   }
  }
 }
 // Compare clean finishes only for player Auto in ordinary campaign duels.
 const finishes=!u.side&&!u.npc&&b.journeyKey!=null&&b.objective==='duel'&&!b.tutorial&&!b.wild&&
  !orders.length&&allies.length>1&&other.length>1?new Map():null
 for(const [m,options] of shortlist){
  const limit=roaming&&m.target==='tile'?4:m.effect==='splash'?4:m.effect==='push'||m.effect==='pull'||m.effect==='throw'?3:2
  let reviewed=0
  for(const item of [...options.values()].sort((a,c)=>c.score-a.score)){
   const choice=reviewPlan(b,u,item,orders,smart,costsAlarm,arrivals.get(item.i),finishes)
   if(choice.score>best.score)best=choice
   // A rejected aim must not crowd the legal alternatives out of the
   // shortlist. Keep all escape landings when the first one was lethal.
   if(roaming&&(choice.score===-Infinity||choice.score<item.score-100))continue
   if(++reviewed>=limit)break
  }
 }
 if(finishes?.size>1&&finishes.has(best))best=coverNextPartner(b,best,finishes)
 if(b.round>4&&b.fieldLimit&&!u.wild&&!u.npc&&!u.boss&&!u.moved&&
    allies.length===1&&other.length===1&&['defeat','duel'].includes(b.objective)&&
    !chargeHazards.has(best.i)&&!exposure(b,u,b.tiles[best.i]).scorch&&saveForCoverage(b,u,other[0],best)){
  return {i:best.i,dir:facing(b.tiles[best.i],where(b,other[0]))}
 }
 // A direct approach to a banner or a rescue can end at a chasm,
 // snowdrift or barricade. Route around it even with defenders present.
 const stalled=!best.m&&(best.i===u.i&&u.turns>1||b.round>8)
 if(catchGoal&&stalled&&!u.moved&&!u.npc){
  const ball=choices.find(m=>m.target==='wild')
  if(ball){
   const t=where(b,marked)
   const i=routeToAim(b,u,paths,[{m:ball,t}],chargeHazards)
   if(i!=null)return {i,dir:facing(b.tiles[i],t)}
  }
 }
 if(goal&&missionUnit(u)&&(!other.length||stalled)&&!u.moved){
  const zone=flag&&!flag.held?flag.zone:b.objective==='rescue'&&!escorting(b)?[...near(b,goal),goal]:null
  if(zone&&!zone.includes(b.tiles[best.i])){
   const routes=zone.map(t=>landingRoute(b,u,paths,t))
    .filter(r=>r?.i!=null&&!chargeHazards.has(r.i))
    .sort((a,c)=>a.remaining.length-c.remaining.length)
   if(routes.length)return {i:routes[0].i,dir:facing(b.tiles[routes[0].i],goal)}
  }
 }
 // Snow and water can put the next safe landing more than a turn away.
 // A clear exit may still need a detour even when no sentry remains.
 if(sneaking&&goal&&!u.moved&&u.turns>2&&!best.spotted&&best.i!==goal.i&&
    (!other.length||!best.m?.p&&(best.i===u.i||b.round>8))){
  const step=sneakDetour(b,u,paths,goal,chargeHazards)
  if(step)return {...step,dir:facing(b.tiles[step.i],goal)}
 }
 // Avoid a third alarm if a fresh partner could reach an unseen tile.
 // Do not loop between the same two partners when a sentry holds the exit.
 if(sneaking&&b.progress>=2&&best.spotted&&!u.moved){
  for(const v of reserves(b,u).sort((a,c)=>c.speed-a.speed)){
   if(v.turns>0&&b.time-v.restAt<160)continue
   const field=projectSwitch(b,v.uid)
   if(!field)continue
   const partner=unit(field,v.uid)
   if([...movement(field,partner)].some(([i,path])=>!routeAlarm(field,partner,path)&&exposure(field,partner,field.tiles[i]).scorch<partner.hp))
    return {i:u.i,switch:v.uid}
  }
 }
 // An idle sentry can trade its first turn for a better type matchup.
 // Consult the same four moves and shared weakness shown in the briefing.
 // No swapping out an incoming charge, deserting the beacon or cycling.
 if(guard&&!u.side&&b.round===1&&u.turns===1&&!best.m&&!u.moved&&!orders.length&&protectsBeacon(b,u)){
  const front=allies.filter(missionUnit)
  const available=reserves(b,u).filter(v=>!v.turns&&v.hp>=v.max*.5&&!missedTurn(v))
  const box=[...front,...available]
  const hint=sharedWeakness({box,order:box.map((_,i)=>i)},other,front.length,b.weather)
  const next=hint?.reply?.m
  if(next&&affordable(next,hint.reply.move)){
   const field=projectSwitch(b,next.uid)
   if(field&&protectsBeacon(field,unit(field,next.uid)))return {i:u.i,switch:next.uid}
  }
 }
 // A healing loop cannot cure stat drops. Keep winning hits, charge
 // interruptions and objective commitments ahead of an optional recall.
 if(ownSetup<=-2&&!u.moved&&b.fieldLimit&&!u.npc&&!u.boss&&!u.wild&&
    ['defeat','duel','boss'].includes(b.objective)&&!chargeHazards.has(u.i)&&
    (!best.m||best.m.p<=0&& !['haze','baton','copy'].includes(best.m.effect))){
  const bench=reserves(b,u).filter(v=>{
   const swap=switchPlan(b,u,v),risk=exposure(b,v,start)
   return swap&&!swap.reason&&!swap.pursuit&&!missedTurn(v)&&v.hp>=v.max*.55&&
    !risk.scorch&&!risk.poison&&(!v.turns||b.time-v.restAt>=150)&&
    actions(v,b).some(m=>m.p>0&&affordable(v,m)&&other.some(w=>effectiveness(m,w)>=1))
  })
  const fresh=bench.sort((a,c)=>c.hp/c.max-a.hp/a.max)[0]
  if(fresh)return {i:u.i,switch:fresh.uid}
 }
 // Spend a turn to rotate out an exhausted partner or escape an immunity.
 if(!best.m&&!u.moved&&!u.npc&&!u.wild&&!u.boss&&b.fieldLimit&&other.length&&
    !(gate&&best.i!==u.i&&footprint(b,u,b.tiles[best.i]).includes(gate))&&
    (!['escape','sneak','rescue'].includes(b.objective)||escorting(b))){
  const output=v=>Math.max(0,...actions(v,b).filter(m=>m.p>0&&affordable(v,m))
   .flatMap(m=>other.map(t=>forecast(b,v,m,t,start).power)))
  // Rest for a usable boosted attack. A type immunity or a Choice lock
  // cannot be solved by waiting for EP, even with six stages of Attack.
  const canUseBoost=ownSetup>0&&actions(u,b).some(m=>m.p>0&&m.c<=u.cap&&(!u.locked||u.locked===m.name)&&other.some(t=>effectiveness(m,t)>0))
  if(u.hp<u.max*.22||!canUseBoost&&output(u)===0){
   const bench=reserves(b,u).filter(v=>v.energy>=2&&v.hp>=v.max*.3&&!switchPlan(b,u,v)?.reason&&output(v)>0)
   const value=v=>v.hp/v.max+v.energy/v.cap+v.speed/200+Math.min(1.5,output(v)/60)
   const fresh=bench.sort((a,c)=>value(c)-value(a))[0]
   if(fresh)return {i:u.i,switch:fresh.uid}
  }
 }
 // Break a deadlock without abandoning a defense, a protected young
 // partner, or a useful action. Waiting on the way still recovers EP.
 // The beacon is a target with or without defenders. A cliff or a
 // broken bridge can force a long detour even at full energy.
 const exposedGoal=b.goalHP&&b.goalSide!==u.side&&goal
 const covering=instinct.ward&&gap(b,u,instinct.ward)===1&&!instinct.stale&&!instinct.provoked
 const withdrawing=instinct.retreat&&best.i!==u.i&&gap(b,u,instinct.focus,b.tiles[best.i])>gap(b,u,instinct.focus)
 const detour=roaming?(!best.m||instinct.stale&&best.m.p===0&&best.m.effect!=='copy')&&!withdrawing&&!covering:
  !best.m&&u.turns>1&&!instinct.retreat&&!instinct.ward
 // Keep one partner on the banner. Spare defenders can go around snow
 // and cliffs to reach the last challenger, even after a push moved it
 // out of the zone. Otherwise both sides can repeat the same two steps.
 const flankBanner=drawnOut&&flag?.opposed&&(flag.held||u.side&&other.length===1)&&allies.some(v=>v!==u&&(v.side||missionUnit(v))&&
  footprint(b,v).some(t=>flag.zone.includes(t)))
 if(detour&&!u.moved&&
    (exposedGoal||flankBanner||other.length&&['defeat','duel','boss'].includes(b.objective))){
  const i=approachForAttack(b,u,paths,other,chargeHazards)
  if(i!=null&&(!roaming||arrivals.get(i)?.penalty>-180||arrivals.get(best.i)?.penalty<=-180))
   return {score:best.score,i,dir:facing(b.tiles[i],exposedGoal||where(b,closest))}
 }
 return wildPurpose(b,u,best,instinct)
}
// Guard costs the opportunity to restore energy. A Pokémon on 3 EP
// can wait for its longer-range fourth move instead of guarding forever.
export function shouldGuard(b,u){
 if(feeding(b,u)||sparring(b,u))return false
 return u.energy>=Math.min(3,u.cap)&&(u.energy>=u.cap||
  !actions(u,b).some(m=>m.p>0&&m.c>u.energy&&m.c<=u.cap&&!tooLate(b,m)))
}
export function auto(b,choice=plan(b)){
 const u=active(b)
 if(b.end)return
 if(choice.switch&&switchPokemon(b,choice.switch))return
 if(inHabitat(b,u))rememberWild(b,u,choice)
 if(u.i!==choice.i)move(b,choice.i)
 if(b.end||active(b)!==u)return
 if(choice.m&&act(b,choice.m,choice.target,choice.passenger))return
 wait(b,shouldGuard(b,u),choice.dir,choice)
}

