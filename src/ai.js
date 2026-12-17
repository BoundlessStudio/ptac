// The AI uses exactly the legal spaces, forecasts and environmental rules the player sees.
import {followThrough} from './teamwork.js'
import {sharedWeakness} from './matchups.js'
import {escorting,missionUnit,bannerState,waveTiles} from './objectives.js'
import {missedTurn,queuedMove,landingRoute,launchStats,beaconHit,tooLate,ballChoices,projectSwitch,beaconGuard,protectsBeacon,switchPlan,switchPokemon,reserves,routeAlarm,shiftsCover,movableCover,escortPlan,rescueApproach,movement,active,alive,affected,unit,where,forecast,effectiveness,skyborn,actions,affordable,validTarget,act,move,wait,itemMove,facing,occupant,area,watched,flank,captureOdds,footprint,exposure,gap} from './combat.js'
import {near,dist,wet} from './boards.js'
import {moves} from './rules.js'
import {incoming} from './planning.js'
import {statGroups} from './battle-stats.js'
import {saveForCoverage,approachForAttack,routeToAim,sneakDetour,statChoices,wildIntent,wildPosition,wildAttack,weatherValue,ferryValue,reviewPlan} from './strategy.js'

function objective(b,u){
 const goal=b.tiles[b.goal]
 if(!goal)return
 if(u.escort||['control','block','guard','siege'].includes(b.objective))return goal
 if(missionUnit(u)&&!escorting(b)&&['rescue','escape','sneak'].includes(b.objective))return goal
}
function candidates(b,u,m,other,allies,src){
 if(m.r===0)return [src]
 if(m.effect==='copy')return [...other,...allies].filter(v=>v!==u).map(v=>where(b,v))
 if(m.target==='ally')return allies.flatMap(v=>v===u?[src]:footprint(b,v))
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
  if(m.effect==='summon'&&!u.wisp&&!allies.some(v=>v.wisp))return near(b,src)
  return []
 }
 let spots=other.flatMap(v=>footprint(b,v))
 if(shiftsCover(m))spots.push(...b.tiles.filter(movableCover))
 if(b.goalHP&&b.goalSide!==u.side)spots.push(b.tiles[b.goal])
 if(m.type==='Electric'&&other.some(v=>footprint(b,v).some(wet)))spots.push(...b.tiles.filter(wet))
 if(m.shape==='cross'||m.shape==='burst')spots=[...new Set([...spots,...spots.flatMap(t=>near(b,t))])]
 return spots
}
// A guardian stepping into fire can cross a phase threshold. Re-evaluate
// its action from the new tile using the changed weather and terrain,
// without advancing the real battle or taking a second movement.
export function plan(b){
 const choice=chooseTurn(b),u=active(b)
 if(!u.boss||u.phase>=3||choice.i===u.i||u.moved||!exposure(b,u,b.tiles[choice.i]).scorch)return choice
 const field=structuredClone({...b,events:[],log:[]})
 if(!move(field,choice.i)||field.end||field.replacement||active(field)?.uid!==u.uid)return {i:choice.i}
 return active(field).phase===u.phase?choice:chooseTurn(field)
}

// Wild Skirmishes have their own supply of practice balls. When neither
// last Pokémon can hurt the other, a legal catch can break the stalemate.
// Check all four moves even if one is currently too expensive to use.
function stalemateCatch(b,u,v){
 if(b.mode!=='Skirmish'||!v.wild||b.round<=4||!['defeat','duel'].includes(b.objective)||
    b.casts.length||b.units.some(m=>m.reserve&&m.hp))return
 const canHit=(a,d)=>actions(a,b).some(m=>m.p>0&&effectiveness(m,d))
 if(!canHit(u,v)&&!canHit(v,u)&&ballChoices(b,u,v).length)return v
}

function chooseTurn(b){
 const u=active(b),allies=alive(b).filter(v=>u.side===v.side),other=alive(b).filter(v=>u.side!==v.side)
 const start=where(b,u),goal=objective(b,u)
 const gate=!u.side&&b.objective==='block'&&!u.npc&&goal
 const route=u.escort?escortPlan(b,u):rescueApproach(b,u)
 if(route)return {i:route.i,dir:facing(b.tiles[route.i],b.tiles[b.goal])}
 const bulky=v=>v.defense+v.spDefense>=v.attack+v.spAttack+3||v.passive==='Shell'
 const flag=b.objective==='control'?bannerState(b):null
 const entry=waveTiles(b)
 const guard=b.objective==='guard'&&b.fieldLimit
 // A last survivor can alternate healing and resting indefinitely.
 // Two healers can also spend the whole match healing each other.
 // Press the attack or guard late in fights that require a breakthrough.
 const drawnOut=b.round>12&&(allies.length===1||b.round>23)&&other.length>0&&
  (['defeat','duel','boss','control','sneak','escape','rescue'].includes(b.objective)||
   b.objective==='siege'&&u.side!==b.goalSide)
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
 const weatherMoves=smart||b.gym&&!easy
 const instinct=wildIntent(b,u,allies,other)
 const statValue=statChoices(b,u,smart)
 const paths=u.moved?new Map():movement(b,u)
 const range=Array.from(paths.keys(),i=>b.tiles[i])
 const sneaking=b.objective==='sneak'&&missionUnit(u)
 // Preserve the last alarm. As the deadline approaches, spend spare
 // alarms to cross a watched choke point instead of doubling back.
 const costsAlarm=sneaking?(b.progress>=2?8800:Math.max(12,(b.progress?480:340)-Math.max(0,b.round-6)*50)):0
 const sentry=b.objective==='sneak'&&u.side&&b.progress<2&&u.index<2?b.tiles[b.goal]:null
 const kit=actions(u,b)
 const choices=kit.filter(m=>affordable(u,m)&&!tooLate(b,m)&&!(m.effect==='weather'&&(!weatherMoves||b.weather===m.arg)))
 // Two copies with only resisted hits can restore most of each other's
 // damage for free. Keep up pressure instead of healing every scratch.
 const mirror=b.round>4&&allies.length===1&&other.length===1&&['defeat','duel'].includes(b.objective)&&
  (u.transformed===other[0].id||other[0].transformed===u.id)&&
  !kit.some(m=>m.p>0&&effectiveness(m,other[0])>=1)
 const drainDuel=mirror&&kit.some(m=>m.effect==='drain')
 const sustainDuel=drainDuel||mirror&&u.passive==='Regrowth'
 // Compare each form once. An ally with a type advantage can be worth
 // more than mirroring the strongest foe. Mew can still take a direct hit.
 const forms=new Map()
 if(choices.some(m=>m.effect==='copy')){
  for(const v of [...other,...allies]){
   if(v===u)continue
   const power=Math.max(0,...actions(v,b).filter(m=>m.p>0&&m.c<=u.cap).map(m=>{
    const match=Math.max(0,...other.map(foe=>effectiveness(m,foe)))
    const stat=m.category==='Physical'?v.attack:v.spAttack
    return (m.p+stat*.5)*match*(v.types.includes(m.type)?1.18:1)/(m.delay||m.recharge?1.6:1)
   }))
   forms.set(v,Math.min(105,power)*.54+(v.speed+v.defense+v.spDefense)*.045)
  }
 }
 const marked=b.objective==='capture'?unit(b,b.mark):
  !u.side&&!u.npc&&allies.length===1&&other.length===1&&stalemateCatch(b,u,other[0])
 const catchGoal=!u.side&&marked?.hp
 const protecting=allies.find(v=>v.escort)
 const orders=incoming(b)
 // When both teams stay on the banner, splitting chip damage across
 // defenders gives their healer time to undo it. Focus the healer first.
 const contest=(flag?.held&&flag.opposed||drawnOut)&&!easy
 const restore=contest?other.filter(v=>actions(v,b).some(m=>m.p<0&&m.r>0))
  .sort((a,c)=>a.hp/a.max-c.hp/c.max||a.uid-c.uid)[0]:null
 const chargeHazards=new Set(orders.filter(c=>c.name!=='Lightning'||!u.types.includes('Ground')&&u.passive!=='Conduit').flatMap(c=>c.cells))
 const areaThreat=smart&&other.some(v=>!missedTurn(v)&&actions(v).some(k=>k.p>0&&['burst','cross','cone'].includes(k.shape)&&affordable(v,k)))
 const vulnerable=allies.filter(v=>v!==u&&v.hp<v.max*.45)
 const weatherScores=new Map(choices.filter(m=>m.effect==='weather').map(m=>[m,weatherValue(b,m,allies,other)]))
 const launch=new Map(choices.filter(m=>m.delay).map(m=>[m,launchStats(u,m)]))
 const shortlist=new Map()
 if(catchGoal&&!u.npc) {
  const orb=ballChoices(b,u,marked)[0]?.name
  if(orb)choices.push(itemMove(orb))
 }
 let best={score:-Infinity,i:u.i},closest=other.toSorted((a,c)=>dist(start,where(b,a))-dist(start,where(b,c)))[0]
 for(const src of [start,...range]){
  const d=closest?dist(src,where(b,closest)):0
  const flee=instinct.retreat
  const risk=exposure(b,u,src)
  if(src!==start&&risk.scorch>=u.hp)continue
  let base=(flee?3:-2.15)*d+wildPosition(b,u,src,instinct)
  if(sustainDuel)base+=2*d+src.h
  // Higher ground improves both damage and drain healing. In snow the
  // climb may take another turn, so favor an open approach to a ledge.
  if(drainDuel&&near(b,src).some(t=>t.h>src.h&&t.h-src.h<=u.jump&&!t.prop&&!occupant(b,t,u)))base+=2
  const spotted=sneaking&&routeAlarm(b,u,paths.get(src.i)||[src.i])
  if(spotted)base-=costsAlarm
  // A guest can fight beside the team but cannot take the seal.
  if(!u.side&&!goal&&!escorting(b)&&['sneak','escape','rescue'].includes(b.objective)&&footprint(b,u,src).includes(b.tiles[b.goal]))base-=600
  if(sentry){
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
   // Keep one defender beside a vulnerable traveler while the others engage.
   const nearEscort=gap(b,u,escort,src)===1
   if(nearEscort&&!allies.some(v=>v!==u&&v!==escort&&!v.npc&&gap(b,v,escort)===1))base+=escort.hp<escort.max*.7?46:23
  }
  if(entry.length&&footprint(b,u,src).some(t=>entry.includes(t))){
   base+=u.side?-25:other.length?12:52
  }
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
   if(areaThreat&&!bulky(u)&&u.passive!=='Mender')base-=allies.filter(v=>v!==u&&gap(b,u,v,src)===1&&!bulky(v)).length*4.5
   if(protecting&&u!==protecting&&dist(where(b,protecting),src)<=1)base+=bulky(u)?27:4
   if(smart){
    const dangerous=other.filter(v=>!missedTurn(v)&&dist(where(b,v),src)<=2)
    base-=dangerous.length*(bulky(u)?0:u.escort?58:u.hp<u.max*.4?6.5:1.4)
    if(!u.escort&&u.speed>=120&&dangerous.some(v=>flank(where(b,v),v.dir,src)==='Rear'))base+=6
   }
   if(risk.scorch)base-=35
   if(risk.poison)base-=16
   if(u.hp<u.max&&risk.heal)base+=Math.min(risk.heal,u.max-u.hp)
   if(bulky(u)||u.passive==='Mender'){
    for(const v of allies)if(v!==u&&gap(b,u,v,src)===1)base+=vulnerable.includes(v)?(smart?11:7):3.6
   }
   if(smart&&u.hp<u.max*.33)base+=Math.min(4,d)*2.6
  }
  if(base>best.score)best={score:base,i:src.i,dir:closest?facing(src,where(b,closest)):u.dir,spotted}
  for(const m of choices){
   // Guardians can strike with a Leap move. Resolution keeps them anchored.
   if(gate&&footprint(b,u,src).includes(gate)&&['dash','swap','warp','ferry'].includes(m.effect))continue
   for(const t of candidates(b,u,m,other,allies,src)){
    if(!validTarget(b,u,m,t,src))continue
    let score=0,passenger
    if(m.item){
     if(!catchGoal||!footprint(b,marked).includes(t))continue
     const chance=captureOdds(b,u,marked,m)
     score=chance>=45||marked.hp/marked.max<.84||chargeHazards.has(marked.i)?600+chance:98+chance*.62
    }else if(m.effect==='weather')score=weatherScores.get(m)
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
    else if(m.effect==='summon')score=15
    else if(['wall','vines'].includes(m.effect))score=entry.includes(t)&&!u.side?34:other.some(v=>dist(where(b,v),t)===1)?28:8
    else{
     if(b.goalHP>0&&m.p>0&&area(b,u,m,t,src).some(c=>c.i===b.goal)){
      if(u.side===b.goalSide)continue
      // On Relaxed, challenge the defending Pokémon before trying to
      // break a protected beacon with repeated long-range attacks.
      if(b.barrier){
       const hit=beaconHit(b,launch.get(m)||u,m)
       score+=42+hit.power+(hit.breaks?18:0)-m.c*2
      }else score+=guard&&easy&&anchor?m.p*.25:m.p+44
     }
     const targets=affected(b,u,m,t,src)
     if(m.effect==='warp'&&m.p>0){
      if(targets.some(v=>v.side===u.side))continue
      score+=warpValue(src,t)
     }
     for(const v of targets){
      const allied=v.side===u.side
      const {power,mult}=forecast(b,launch.get(m)||u,m,v,src)
      if(m.p<0){
       // A healthy last survivor must keep contesting the objective.
       // Healing every scratch can otherwise lock two resistant units in a loop.
       const conserve=sustainDuel||drawnOut&&(v===u||b.round>28)
       const urgency=conserve?(b.round>23?0:.08):lastChallenger&&b.round>14?.12:v===u&&u.hp>u.max*.52?.33:1
       score+=-power*(smart?1.32:.91)*urgency
       if(power<0&&v.hp<v.max*.3&&urgency===1)score+=smart?15:6
       // A foe can reapply poison on every hit. If the heal is no longer
       // worth a turn, the cure must not keep Rest ahead of an attack.
       if(m.effect==='cleanse'&&(v.status.poison||v.status.burn||v.status.sleep||v.status.stun))score+=conserve?9*urgency:9
       continue
      }
      if(m.target==='ally'){
       if(statGroups[m.effect])score+=statValue(v,m.effect)
       else if(m.effect==='shift'){
        if(v.hp<v.max*.35&&other.some(w=>gap(b,v,w)<=2)&&other.every(w=>dist(src,where(b,w))>=3))score+=23
       }else if(!v.status[m.effect])score+=m.effect==='shell'&&v.hp<v.max*.45?22:4.5
       continue
      }
      if(!mult||m.p>0&&!power&&!allied)continue
      if(m.p===0&&statGroups[m.effect]){
       score+=statValue(v,m.effect)
       continue
      }
      if(!easy&&power>0&&v.hp>power&&statGroups[m.effect])score+=statValue(v,m.effect)*.45
      const amount=easy?Math.max(0,m.p*.65):Math.min(power,v.hp)
      if(allied){
       score-=amount*(smart?2:1)+(v.escort||b.objective==='capture'&&v===marked?250:0)
       continue
      }
      if(catchGoal&&v.uid===marked.uid){
       if(m.delay||m.recharge||power>=v.hp||['poison','burn','push','throw','ignite','pull','cloud'].includes(m.effect)||v.hp<v.max*.7){
        score=-10000;break
       }
       if(m.effect==='stun'||m.effect==='sleep')score+=90
       if(power>0)score+=47
      }
      score+=amount+wildAttack(b,u,v,src,instinct)
      if(v===restore&&amount>0)score+=Math.min(amount,8+b.round)
      if(guard&&easy&&v===anchor)score+=9
      if(!easy){
       if(v.hp<=power)score+=smart?24:12
       if(v.escort||v.boss)score+=20
       if(protecting&&dist(where(b,v),where(b,protecting))<=3)score+=25
       if(v.hp<v.max*.4)score+=6
       if(m.effect==='stun'||m.effect==='sleep')score+=10
       if(b.casts.some(c=>c.uid===v.uid&&(!m.delay||c.at>b.time+m.delay))&&(['pull','push','interrupt','sleep','stun','throw','swap'].includes(m.effect)||u.passive==='Static'&&m.type==='Electric'))score+=12
       if(m.effect==='push'&&where(b,v).h>1)score+=4
       if(smart&&vulnerable.some(w=>gap(b,v,w)<=2))score+=5
       if(smart&&m.delay&&v.at<b.time+m.delay&&!missedTurn(v))score-=Math.min(10,amount*.25)
      }
     }
     if(m.afterHit&&score>0)score+=statValue(u,m.afterHit)*.5
     if(catchGoal&&(m.delay||m.recharge)&&m.p>0)continue
     if(m.delay){
      const vulnerable=other.some(v=>v.at<b.time+m.delay&&!missedTurn(v)&&gap(b,u,v,src)<=v.steps+3&&
       actions(v,b).some(k=>!k.delay&&affordable(v,k)&&(['stun','sleep','push','pull','throw','swap','interrupt'].includes(k.effect))))
      score*=smart?vulnerable?.58:.81:.65
     }
     if(instinct.retreat&&m.effect==='dash')score*=.15
     score-=m.c*.6
    }
    // In a long duel, do not spend every last EP alternating stat
    // changes. Leave enough energy for a hit while the opening lasts.
    if(!m.p&&statGroups[m.effect]&&allies.length===1){
     if(drawnOut)score*=.25
     else if(u.energy<=m.c&&u.turns>1)score*=.35
    }
    if(continuation&&src===start&&m.name===continuation.move&&t.i===continuation.i){
     score+=Math.min(28,8+continuation.foes*7)
    }
    if(score<1)continue
    if(m.effect==='dash'&&b.objective==='sneak'&&!u.side)continue
    // A move from the current tile may still break sight before the
    // turn ends. Review its actual impact before counting that alarm.
    const value=base+score+(spotted&&src===start?costsAlarm:0)+((src.i*17+t.i*7+b.seed)%11)*(easy?1.3:.02)
    const option={score:value,i:src.i,m,target:t.i,passenger,spotted}
    if(easy&&!m.recharge){if(value>best.score)best=option;continue}
    // Preserve alternate aims for splash moves. Two different landing
    // squares can look identical before resolving water or knockback.
    const byTile=shortlist.get(m)||new Map()
    if((byTile.get(t.i)?.score??-Infinity)<value)byTile.set(t.i,option)
    shortlist.set(m,byTile)
   }
  }
 }
 for(const [m,options] of shortlist){
  const limit=m.effect==='splash'?4:m.effect==='push'||m.effect==='pull'||m.effect==='throw'?3:2
  for(const item of [...options.values()].sort((a,c)=>c.score-a.score).slice(0,limit)){
   const choice=reviewPlan(b,u,item,orders,smart,costsAlarm)
   if(choice.score>best.score)best=choice
  }
 }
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
 // Spend a turn to rotate out an exhausted partner or escape an immunity.
 if(!best.m&&!u.moved&&!u.npc&&!u.wild&&!u.boss&&b.fieldLimit&&other.length&&
    !(gate&&best.i!==u.i&&footprint(b,u,b.tiles[best.i]).includes(gate))&&
    (!['escape','sneak','rescue'].includes(b.objective)||escorting(b))){
  const output=v=>Math.max(0,...actions(v).filter(m=>m.p>0&&affordable(v,m))
   .flatMap(m=>other.map(t=>forecast(b,v,m,t,start).power)))
  if(u.hp<u.max*.22||output(u)===0){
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
 if(!best.m&&!u.moved&&u.turns>1&&!instinct.retreat&&!instinct.ward&&
    (exposedGoal||other.length&&['defeat','duel','boss'].includes(b.objective))){
  const i=approachForAttack(b,u,paths,other,chargeHazards)
  if(i!=null)return {...best,i,dir:facing(b.tiles[i],exposedGoal||where(b,closest))}
 }
 return best
}
// Guard costs the opportunity to restore energy. A Pokémon on 3 EP
// can wait for its longer-range fourth move instead of guarding forever.
export function shouldGuard(b,u){
 return u.energy>=Math.min(3,u.cap)&&(u.energy>=u.cap||
  !actions(u,b).some(m=>m.p>0&&m.c>u.energy&&m.c<=u.cap&&!tooLate(b,m)))
}
export function auto(b,choice=plan(b)){
 const u=active(b)
 if(b.end)return
 if(choice.switch&&switchPokemon(b,choice.switch))return
 if(u.i!==choice.i)move(b,choice.i)
 if(b.end||active(b)!==u)return
 if(choice.m&&act(b,choice.m,choice.target,choice.passenger))return
 wait(b,shouldGuard(b,u),choice.dir)
}

