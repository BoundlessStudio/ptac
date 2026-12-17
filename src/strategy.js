import {changes,statGroups,changeStat} from './battle-stats.js'
import {innateBlock} from './conditions.js'
import {moves} from './rules.js'
import {dist,near,wet} from './boards.js'
import {missedTurn,waitGain,where,unit,gap,actions,alive,affordable,exposure,flank,forecast,footprint,passengers,ferryPlan,speedDelay,effectiveness,area,landingRoute,watched,routeAlarm,movement,validTarget} from './combat.js'
import {species} from './roster.js'
import {preview} from './planning.js'
import {finalTick} from './objectives.js'

// Evaluate each potential recipient once per decision. Position, hazards,
// cost, KO and friendly fire are evaluated separately by the action planner.
export function statChoices(b,u,smart){
 const scores=new Map()
 const living=alive(b)
 function one(v,key){
  if(v.status[key]||innateBlock(v,key)||key==='slow'&&v.held==='Lum Berry')return 0
  const {stat,up}=changes[key]
  const allies=v.side===u.side
  if(stat==='speed'){
   const next={...v,status:{...v.status}}
   changeStat(next,key,2)
   const saved=speedDelay(b,v)-speedDelay(b,next)
   return Math.max(-12,Math.min(12,(allies?saved:-saved)*.4))
  }
  const dealing=stat==='attack'||stat==='spAttack'
  const category=stat==='attack'||stat==='defense'?'Physical':'Special'
  let value=0
  for(const other of living){
   if(other.side===v.side)continue
   const from=dealing?v:other,to=dealing?other:v
   const fits=m=>m?.p>0&&m.category===category&&effectiveness(m,to)>0
   if(b.casts.some(c=>c.uid===from.uid&&fits(moves[c.name])&&area(b,from,moves[c.name],b.tiles[c.i]).includes(where(b,to))))value=Math.max(value,smart?27:14)
   if(!actions(from,b).some(fits))continue
   const soon=from!==u&&from.at<=b.time+speedDelay(b,u)&&!missedTurn(from)
   value=Math.max(value,soon?13:8)
  }
  return allies===up?value:-value
 }
 return (v,effect)=>{
  if(!statGroups[effect])return 0
  let table=scores.get(v)
  if(!table)scores.set(v,table=new Map())
  if(!table.has(effect))table.set(effect,statGroups[effect].reduce((n,k)=>n+one(v,k),0))
  return table.get(effect)
 }
}

// Across a rift the closest square by eye can be a dead end. Find a real
// firing position, then route through tiles this Pokémon can stop on.
export function approachForAttack(b,u,paths,other,hazards){
 const hits=actions(u,b).filter(m=>m.p>0&&m.target!=='empty')
 const choices=other.flatMap(v=>hits.filter(m=>effectiveness(m,v)>0).map(m=>({t:where(b,v),m})))
 if(u.moves.length===1&&u.moves[0]==='Transform'&&!hits.length){
  for(const v of alive(b))if(v!==u)choices.push({t:where(b,v),m:moves.Transform})
 }
 if(b.goalHP&&b.goalSide!==u.side){
  for(const m of hits)choices.push({t:b.tiles[b.goal],m})
 }
 return routeToAim(b,u,paths,choices,hazards)
}

// For a capture, the first safe landing with a clear throw is the goal.
// Even a long-range attack can reach farther downhill than a Poké Ball.
export function routeToAim(b,u,paths,choices,hazards){
 if(!choices.length||!paths.size)return
 const reaches=src=>choices.some(({m,t})=>m.r?validTarget(b,u,m,t,src):dist(src,t)===1&&m.shape==='ring')
 if(reaches(where(b,u))||[...paths.keys()].some(i=>reaches(b.tiles[i])))return
 const landings=[...movement(b,u,true)].filter(([i])=>reaches(b.tiles[i])&&!hazards.has(i))
 landings.sort((a,z)=>a[1].length-z[1].length)
 for(const [i] of landings){
  const step=landingRoute(b,u,paths,b.tiles[i])
  if(step&&!hazards.has(step.i)&&!exposure(b,u,b.tiles[step.i]).scorch)return step.i
 }
}

export function sneakDetour(b,u,paths,goal,hazards){
 const exposed=new Set(b.tiles.filter(t=>watched(b,u,t)).map(t=>t.i))
 const usable=new Map([...paths].filter(([i])=>!hazards.has(i)))
 const safe=new Map([...usable].filter(([,path])=>!routeAlarm(b,u,path)))
 // Patrolling sentries can alternate which side of the exit is open.
 // If the exit is still far away late in the mission, close to a safe
 // firing position first instead of zigzagging between two long routes.
 const quiet=landingRoute(b,u,safe,goal,exposed)
 if(b.round>12&&(!quiet||quiet.remaining.length>6)){
  const foes=alive(b).filter(v=>v.side!==u.side)
  if(foes.length){
   const i=approachForAttack(b,u,safe,foes,hazards)
   if(i!=null)return {i,spotted:false}
  }
 }
 const route=quiet||(b.progress<2&&landingRoute(b,u,usable,goal))
 if(route?.i!=null)return {i:route.i,spotted:routeAlarm(b,u,route.path)}
}

// Choose an intention once, before looking at movement alternatives. A flock
// can focus the same intruder without sharing any hidden information or RNG.
export function wildIntent(b,u,allies,foes){
 if(!u.wild||!u.side||!foes.length)return {}
 const style=species[u.id].style
 const den=b.tiles[u.den]||where(b,u)
 const companions=allies.filter(v=>v!==u)
 const scoreYoung=v=>(species[v.id].stage===0?1:0)+(1-v.hp/v.max)*2+(v.id===u.id?.1:0)
 const ward=companions.toSorted((a,c)=>scoreYoung(c)-scoreYoung(a))[0]
 const focusScore=v=>{
  if(style==='keeper')return dist(den,where(b,v))
  if(style==='parent'&&ward)return gap(b,ward,v)
  if(style==='pack')return allies.reduce((n,w)=>n+Math.min(7,gap(b,w,v)),0)/allies.length+v.hp/v.max*1.5
  return gap(b,u,v)+v.hp/v.max*3+foes.filter(w=>w!==v&&gap(b,w,v)<=1).length*1.5
 }
 const focus=foes.toSorted((a,c)=>focusScore(a)-focusScore(c))[0]
 return {style,den,ward,focus,companions,retreat:style==='timid'&&u.hp<u.max*.38}
}
export function wildPosition(b,u,src,intent){
 const {style,ward,den,focus,companions,retreat}=intent
 if(!style)return 0
 const d=gap(b,u,focus,src)
 if(style==='pack')return Math.min(2,companions.filter(v=>gap(b,u,v,src)<=1).length)*4-Math.abs(d-2)*1.7
 if(style==='parent'&&ward)return (gap(b,u,ward,src)===1?13:0)-Math.max(0,gap(b,u,ward,src)-1)*4
 if(style==='keeper')return -Math.min(6,dist(den,src))*2.4
 if(style==='ambush'){
  const cover=near(b,src).some(t=>t.prop||t.h>src.h+1)
  return (flank(where(b,focus),focus.dir,src)==='Rear'?10:0)+(cover?4:0)
 }
 if(style==='timid')return retreat?Math.min(d,6)*4:d===2?3:0
 return style==='hunter'?-d:0
}
export function wildAttack(b,u,v,src,intent){
 const {style,focus,ward,den}=intent
 if(!style)return 0
 if(style==='ambush')return flank(where(b,v),v.dir,src)!=='Front'?8:0
 if(style==='parent'&&ward)return gap(b,ward,v)<=2?13:0
 if(style==='keeper')return dist(den,where(b,v))<4?10:0
 if(style==='pack'&&v===focus)return 13
 if(style==='hunter'&&v===focus)return 9
 return 0
}
export function weatherValue(b,m,friends,foes){
 const w=m.arg
 if(b.weather===w)return 0
 const strength=v=>{
  const boost={Rain:'Water',Sun:'Fire',Snow:'Ice',Sandstorm:'Rock',Thunder:'Electric'}[w]
  const offense=actions(v).some(k=>k.p>0&&(k.type===boost||w==='Sandstorm'&&k.type==='Ground'))
  const slight=w==='Rain'&&v.passive==='Swift swim'||w==='Sun'&&v.passive==='Chlorophyll'||w==='Snow'&&v.passive==='Frost coat'
  const threat=w==='Rain'&&v.types.includes('Fire')||w==='Sun'&&v.types.includes('Water')
  const relief=w==='Rain'&&footprint(b,v).some(t=>t.burn)
  return (offense?8:0)+(slight?6:0)+(relief?13:0)-(threat?6:0)
 }
 return Math.min(28,friends.reduce((n,v)=>n+strength(v),0)-foes.reduce((n,v)=>n+strength(v),0))-3
}
export function ferryValue(b,u,src,dest,goal){
 if(!goal||u.side||!['escort','escape','rescue'].includes(b.objective))return
 const allies=passengers(b,u,src)
 const ally=allies.find(v=>v.escort)||allies[0]
 if(!ally||b.objective==='escort'&&!ally.escort)return
 const trip=ferryPlan(b,u,dest,ally.uid,src)
 if(!trip)return
 const risk=exposure(b,ally,trip.landing)
 if(risk.scorch||risk.poison)return
 const progress=dist(where(b,ally),goal)-dist(trip.landing,goal)
 if(progress<2&&trip.landing!==goal)return
 return {passenger:ally.uid,score:progress*(ally.escort?32:100)+(trip.landing===goal?300:0)}
}

// Repeatedly spending the last point on a doubly resisted move can
// strand a much stronger reply one EP away. In a duel, save up for that
// attack when one safe rest pays for it. Never pass up a knockout.
export function saveForCoverage(b,u,v,choice){
 const cheap=choice.m
 if(!cheap||cheap.p<=0||cheap.item||cheap.delay||u.energy===u.cap||u.hp<u.max*.25)return false
 const t=where(b,v),src=b.tiles[choice.i]
 const hit=forecast(b,u,cheap,v,src)
 if(hit.power>=v.hp||hit.mult>=1)return false
 const available=Math.min(u.cap,u.energy+waitGain(b,u))
 return actions(u,b).some(m=>{
  if(m.p<=0||m.delay||m.c<=u.energy||m.c>available||!validTarget(b,u,m,t,src))return false
  const stronger=forecast(b,u,m,v,src)
  return stronger.mult>hit.mult&&stronger.power>hit.power*2
 })
}

// A finisher has no recovery risk when the battle ends. Otherwise count
// plausible counterattacks at the actual landing tile before we can move
// again. Don't read future rolls, or assume opponents will stand still.
function recoveryRisk(b,u,p,orders){
 const self=p.rows.find(r=>r.uid===u.uid)
 if(self?.ko||!p.turn.skip)return 0
 const tile=b.tiles[self?.landing??u.i],target={...u,i:tile.i}
 const until=Math.min(b.time+p.turn.ticks,finalTick(b))
 if(b.time+p.turn.skip>=until)return 0
 let damage=0,foes=0,downs=0
 for(const v of alive(b)){
  if(v.side===u.side)continue
  const hit=p.rows.find(r=>r.uid===v.uid)
  if(hit?.ko){downs++;continue}
  foes++
  const interval=speedDelay(b,v)
  const first=v.at+(missedTurn(v)?interval:0)
  if(first>=until)continue
  // Allow a step into range. Charged answers have to land in time too.
  const distance=dist(where(b,v),tile)
  let strongest=0
  for(const reply of actions(v,b)){
   if(reply.p<=0||!affordable(v,reply)||first+reply.delay>=until)continue
   const reach=reply.r+(reply.shape==='burst'?2:reply.shape==='cross'||reply.shape==='ring'?1:0)
   if(distance>reach+v.steps)continue
   const power=forecast(b,v,reply,target).power
   strongest=Math.max(strongest,power*(distance>reach?.65:1))
  }
  damage+=strongest*(first+interval<until?1.45:1)
 }
 if(!foes&&!b.units.some(v=>v.side!==u.side&&v.reserve&&v.hp))return 0
 const hazard=orders.some(o=>o.tick<p.turn.ticks&&o.cells.includes(tile.i)&&!p.rows.some(r=>r.uid===o.uid&&r.interrupted))
 const pressure=Math.min(1,damage/Math.max(1,self?.hp??u.hp))
 return (downs?7:18)+pressure*(downs?32:58)+(hazard?28:0)
}

// Re-evaluate the best concrete targeting options with the real impact
// solver. Keep this step bounded so a six-on-six decision stays responsive.
export function reviewPlan(b,u,choice,orders,smart,costsAlarm=0){
 const {m,i,target,passenger}=choice
 if(!m||m.item||m.effect==='copy')return costsAlarm&&choice.spotted&&i===u.i?{...choice,score:choice.score-costsAlarm}:choice
 const acting={...u,i,moved:!!u.moved||i!==u.i,status:{...u.status}}
 const field={...b,units:b.units.map(q=>q===u?acting:q)}
 const t=b.tiles[target]
 const p=preview(field,acting,m,t,passenger)
 // Do not spend EP on a charge already forecast to be cancelled. Any
 // safe move, switch or wait is preferable to losing a turn and the EP.
 if(!p||p.turn?.interruption)return {...choice,score:-Infinity}
 let bonus=0
 if(m.recharge)bonus-=recoveryRisk(field,acting,p,orders)*(smart?1:.75)
 if(costsAlarm&&!(choice.spotted&&i!==u.i)){
  choice={...choice,spotted:!!p.alarm}
  if(p.alarm)bonus-=costsAlarm
 }
 if(p.shelter==='open'&&!u.side)bonus-=78
 if(p.ownBeacon)bonus-=p.goal>=b.goalHP?900:2.5*p.goal
 if(p.objectiveRisk&&!u.side)bonus-=2000
 for(const hit of p.exposed||[])bonus+=hit.side===u.side?-hit.damage*1.6:hit.damage*.65
 const next=p.follow&&unit(b,p.follow.uid)
 if(next){
  const timely=next.at-b.time<55
  const follow=p.follow
  const gain=follow.bonus?Math.min(48,follow.damage*.4+(follow.bonus==='sun'?18:6)):0
  // Each intervening opponent can move, push the partner out of range,
  // change the weather or take a knockout. Don't trade a strong direct
  // hit for an exposed setup that depends on multiple rivals standing still.
  const replies=alive(field).filter(v=>v.side!==u.side&&!missedTurn(v)&&
   !p.rows.some(r=>r.uid===v.uid&&r.ko)&&(v.at<next.at||v.at===next.at&&v.uid<next.uid)).length
  const potential=Math.max(gain,Math.min(42,follow.foes*(timely?19:12)))
  bonus+=follow.risk?-15:potential*(smart?1:.75)/(1+replies*1.5)
 }
 for(const hit of p.rows){
  const v=unit(field,hit.uid),allied=v.side===u.side
  // Both last Dittos can be below the recoil threshold. Rejecting the only
  // attack for both trainers would stall the battle until nightfall.
  if(hit.ko&&allied&&!(m.effect==='struggle'&&v===acting&&!b.units.some(w=>w.side===u.side&&w.reserve&&w.hp)))bonus-=v.escort||v===acting?800:100
  if(!allied&&hit.interrupted)bonus+=smart?32:12
  if(hit.landing!=null){
   // Account for falls and landing hazards, without counting the primary
   // attack twice. A position can also be a direct objective win or loss.
   const normal=m.p>0&&v!==acting?forecast(field,acting,m,v).power:0
   // Triggering a single-use Sitrus Berry is not negative fall damage.
   // The net HP preview includes its heal even on a flat shove.
   const healed=p.berries?.find(e=>e.uid===v.uid&&e.heal)?.heal||0
   const extra=healed-hit.delta-Math.min(v.hp,normal)
   bonus+=(allied?-1.7:1.2)*extra
   const hazard=orders.some(c=>c.cells.includes(hit.landing))
   if(hazard)bonus+=allied?-32:12
   if(hit.landing===b.goal&&b.objective==='block'&&v.side)bonus+=u.side?400:-900
   if(hit.landing===b.goal&&v.escort)bonus+=u.side?-900:400
  }
  if(!allied&&hit.immune)bonus-=5
  if(!allied&&m.p===0&&!hit.added.length&&!hit.stats?.length&&!hit.interrupted&&hit.landing==null)bonus-=18
  if(!allied&&m.p>0&&!hit.ko&&p.changes.ignite?.includes(hit.landing??v.i))bonus+=4
 }
 if(m.type==='Ice'&&p.changes.freeze&&smart){
  const endangered=p.changes.freeze.filter(i=>field.units.some(v=>v.hp&&!v.reserve&&v.i===i&&v.side===u.side))
  const electricity=field.units.some(v=>v.hp&&!v.reserve&&u.side!==v.side&&actions(v).some(k=>k.type==='Electric'&&k.p>0&&affordable(v,k)))
  if(electricity)bonus+=endangered.length*9
 }
 return {...choice,score:choice.score+bonus}
}
