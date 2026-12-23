import {clockLoss,recordExchange,checkReturn} from './kanto-clock.mjs'
import {coverageRescue} from '../src/kanto/recovery.js'
import {fixedRange,wildOpen} from '../src/kanto/populations.js'
// Exercise complete, independent trainer files without scripting combat damage,
// adding money or teleporting between towns. Follow Oak’s highlighted cues,
// then use the ordinary planner, type chart, Centers and real expeditions.
import fs from 'node:fs'
import {canArrange,lineup as openingSlots,squad,placement,applyLineup} from '../src/formation-rules.js'
import {trade} from '../src/mart.js'
import {applyItemPlan} from '../src/bag.js'
import {isBerry} from '../src/berries.js'
import {counterOption} from '../src/kanto/counters.js'
import assert from 'node:assert/strict'
import {join} from 'node:path'
import * as C from '../src/campaign.js'
import * as E from '../src/combat.js'
import {dist} from '../src/boards.js'
import {storyline,requests} from '../src/story.js'
import {firstPartner} from '../src/trainer.js'
import {canEvolve,evolve,species,skillPoints,getLearn} from '../src/roster.js'
import {difficulties} from '../src/challenges.js'
import {battleHint,swapLeads,setOrder,compareTypes} from '../src/matchups.js'
import {teamTips,initialSlot,recallMove} from '../src/move-reminder.js'
import {plan} from '../src/ai.js'
import {strictAction} from './battle-runner.mjs'
import {invariant} from './battle-invariants.mjs'
import {validSave,restoreSave} from '../src/saves.js'
import {catalogByKey,contextOf,complete} from '../src/story.js'
import {pendingChoice,unmet,capFor} from '../src/kanto/progress.js'
import {homeTown,whereabouts,landmarks} from '../src/kanto/atlas.js'
import {travelPlan} from '../src/kanto/travel.js'
import {pinTrail} from '../src/trails.js'
import {guideFor} from '../src/traversal.js'
import {moves} from '../src/rules.js'
import {leagueMoves} from './kanto-tactics.mjs'
import {enterLeague,leagueContext,leagueHeal,leagueLead} from '../src/kanto/league.js'
import {catchTarget,catchTurn,recordCatchTurn,throwLimit} from '../src/auto-catch.js'
import {opening} from './kanto-guide.mjs'
import {save,verify,visit} from './kanto-path.mjs'

const members=b=>b.units.filter(v=>!v.side&&!v.npc)
const copy=o=>JSON.parse(JSON.stringify(o))
const count=(table,key)=>table[key]=(table[key]||0)+1
// Don't replace the gate defender's move or a sprint to the seal with
// a healing action. Save medicine for battles decided by HP.
const endurance=q=>['defeat','duel','survive','boss','siege'].includes(q.objective)
const race=q=>['sneak','escape','rescue'].includes(q.objective)
const mobility=(u,v)=>v.steps-u.steps||v.speed-u.speed||u.index-v.index
// After losing twice, use items during rematches. On later attempts
// a weak offensive match can spend its turn restoring a stronger partner.
function rematchAid(b,u,action,attempt){
 const aid=E.itemMove('Full Restore')
 if(u.hp*3<u.max&&b.bag[aid.name]&&E.validTarget(b,u,aid,E.where(b,u)))return {i:u.i,m:aid,target:u.i}
 if(attempt<4||action.m?.item)return
 const rivals=E.alive(b).filter(v=>v.side)
 const coverage=v=>rivals.reduce((sum,foe)=>sum+(compareTypes(v,foe).out?.mult||0),0)
 const own=coverage(u)
 if(action.m?.p&&own>=rivals.length*1.5)return
 const best=members(b).filter(v=>v!==u).sort((a,z)=>coverage(z)-coverage(a))
 const friend=best.find(v=>coverage(v)>own&&v.hp>0&&v.hp*2<v.max&&!v.reserve&&E.validTarget(b,u,aid,E.where(b,v)))
 if(friend&&b.bag[aid.name])return {i:u.i,m:aid,target:friend.i}
 if(!b.bag.Revive)return
 const revive=E.itemMove('Revive')
 for(const v of best){
  if(v.hp||coverage(v)<own)continue
  if(E.medicinePlan(b,v.uid,revive.name))return {i:u.i,m:revive,inBall:v.uid}
  const t=E.where(b,v)
  if(E.validTarget(b,u,revive,t)&&E.reviveTarget(b,u,t)===v)return {i:u.i,m:revive,target:t.i}
 }
}
// The original clock and counter regressions started with up to six outings of
// direct throws. Play those openings manually so a new Auto strategy doesn't
// replace the teams whose later losses and recoveries these tests reproduce.
function directThrow(app){
 const v=catchTarget(app)
 if(!v||(app.autoThrows.get(v.uid)||0)>=throwLimit)return
 const {b}=app,u=E.active(b),t=E.where(b,v)
 const key=v.types.includes('Water')&&b.bag['Net Ball']?'Net Ball':b.bag['Poké Ball']?'Poké Ball':'Great Ball'
 if(!b.bag[key])return
 const m=E.itemMove(key)
 const i=[u.i,...E.movement(b,u).keys()].find(i=>E.validTarget(b,u,m,t,b.tiles[i]))
 if(i==null){
  // The Standard League route needs several walks before it can throw.
  const walk=catchTurn(app)
  assert.ok(walk?.i!=null&&!walk.m,'Expected a walk into throwing range')
  return walk
 }
 return {i,m,target:t.i,catchUid:v.uid}
}
// The same inputs as the UI, with no stat, inventory, money, travel or result overrides.
export function playJourney(options={}){
 const {id=1,difficulty='Standard',route='Research',path=route,seed=483,profile='trained',compact=false,
  pick=id===1?19:69,archive=false,out,verbose=false,extra=false,post=false,checkPaths=!compact}=options
 assert.ok(['trained','natural','prepared','berries','casual'].includes(profile))
 assert.ok([1,4,7,25].includes(id)&&difficulties.includes(difficulty))
 const label=[id,difficulty,route].join('-'),prepared=['prepared','berries','trained'].includes(profile)
 // Replay a different Gym choice from a real map backup. The sibling
 // route never sees this branch's money, catches, weather or damage.
 const resumed=options.checkpoint?restoreSave(JSON.parse(options.checkpoint)):null
 if(options.checkpoint){
  assert.ok(resumed?.home&&!resumed.c.league)
  assert.equal(resumed.c.trainer.first,id)
 }
 const {c,stats:intro}=resumed?{c:resumed.c,stats:{battles:[]}}:opening(id,seed,pick,difficulty,!compact)
 if(!resumed)c.cityStep=5
 const log={id,difficulty,route,path,pick,profile,seed,intro,moves:{},enemyMoves:{},team:{},foes:{},switches:0,enemySwitches:0,rest:0,seen:0,battles:[...intro.battles]}
 const report=(suffix,obj)=>out&&fs.writeFileSync(join(out,label+suffix+'.json'),JSON.stringify(obj,null,1))
 function snapshot(suffix,state){
  const data=copy(state)
  if(!validSave(data))throw Error('Invalid snapshot '+suffix)
  fs.writeFileSync(join(out,label+'-'+suffix+'.json'),JSON.stringify(data))
 }
 let lostMatch
 function fight(ctx,attempt=0,chooseCatch=catchTurn){
  const q=C.contract(c,ctx),b=C.encounter(c,ctx,difficulty)
  assert.equal(C.need(c,q),'',q.title+' '+C.need(c,q))
  // The formation screen allows a legal placement on the home side.
  // After several losses, use the visible objective. Defend from near
  // the gate, start runners in front, or try high ground on either wing.
  if(profile==='casual'&&attempt>=3&&(endurance(q)||race(q)||q.objective==='block')){
   assert.ok(canArrange({b,c,ctx,ready:true}),'Formation must be available in the real briefing')
   const initial=openingSlots(b),assigned=new Set()
   const wing=attempt%2===1?0:b.h-1
   const leads=squad(b)
   if(race(q)||q.objective==='block')leads.sort(mobility)
   for(const [index,u] of leads.entries()){
    // Send the fastest two runners down opposite lanes. The third
    // partner can hold back so a single sentry cannot spot everyone.
    const inside=attempt%4<2
    const flank=index?b.h-1-wing:wing
    const middle=Math.floor((b.h-1)/2)
    const lane=inside?middle+(flank?1:-1):flank
    const value=t=>{
     if(q.objective==='block')return -dist(t,b.tiles[b.goal])*10+t.h
     if(q.objective==='sneak')return (index===2&&inside?-10:10)*t.x-Math.abs(t.z-(index===2?middle:lane))-(E.watched(b,u,t)?20:0)
     if(race(q))return t.x*10-Math.abs(t.z-wing)
     return t.h*(attempt%3===1?8:1)+t.x*2-Math.abs(t.z-wing)*2
    }
    const tiles=b.tiles.toSorted((t,v)=>value(v)-value(t)||t.i-v.i)
    for(const t of tiles){
     if(assigned.has(t.i))continue
     if(t.i===u.i)break
     const step=placement(b,u,t,initial)
     if(!step)continue
     applyLineup(b,step)
     ;(log.arranged??=[]).push([q.n,attempt,u.id,t.i])
     break
    }
    assigned.add(u.i)
   }
  }
  const start=save(c,b,ctx)
  const init=copy(start)
  assert.ok(validSave(init),'Invalid field at '+b.label+' · '+JSON.stringify(ctx))
  if(archive&&ctx.main!=null){
   snapshot('start-'+ctx.main,init)
   snapshot('map-'+ctx.main,save(c))
  }
  const verify=()=>{
   invariant(b)
   assert.ok(validSave(copy(start)),label+' '+b.label+' invalid save')
   assert.ok(members(b).filter(v=>v.hp&&!v.reserve).length<=b.fieldLimit,'Too many active partners')
  }
  const stats={key:q.key||'hunt',chapter:ctx.main,side:ctx.side,league:ctx.league,attempt,mode:b.mode,map:q.map,objective:q.objective,label:b.label,level:q.level,weather:b.weather,turns:0,rounds:0,lead:members(b).slice(0,b.fieldLimit).map(v=>v.id),party:C.party(c).map(m=>[m.id,m.level]),switches:0}
  const exchange=options.retryClock&&q.gym?[null,null]:null
  const actions=[],app={c,b,ctx,settings:{autoCatch:options.autoCatch||'Unregistered'},autoThrows:new Map(),autoSetups:new Map()}
  while(!b.end&&stats.turns<500){
   const u=E.active(b)
   // In the varying-seed campaigns, follow the post-blackout advice.
   // On a short team a safe exit with a catch can be worth more than EXP.
   if(options.fieldTips&&ctx.expedition&&c.losses&&c.order.length<=3&&b.captured.length&&
      !b.units.some(v=>v.side&&v.hp&&v.luminous)&&C.canRun(b,ctx)){
    const kept=b.captured.map(uid=>E.unit(b,uid).id)
    const prior=c.box.length
    assert.ok(C.leaveWild(c,b,ctx))
    assert.deepEqual(c.box.slice(prior).map(m=>m.id),kept)
    stats.escaped=true
    ;(log.safeReturns??=[]).push({place:q.place,kept})
    break
   }
   const aim=ctx.expedition&&options.catch!==false&&c.order.length<6?chooseCatch(app):undefined
   let action=aim&&!aim.pause?aim:plan(b)
   if(attempt>=2&&endurance(q)&&!u.side&&!u.npc&&!ctx.expedition&&!c.league){
    action=rematchAid(b,u,action,attempt)??action
   }
   if(!u.side&&!u.npc&&q.gymId===6&&b.weather==='Sun'&&attempt>=2){
    const rain=E.actions(u,b).find(m=>m.name==='Rain Dance')
    if(rain&&E.affordable(u,rain)&&E.validTarget(b,u,rain,E.where(b,u)))action={i:u.i,m:rain,target:u.i}
   }
   if(options.coverageAdvice&&!u.side&&b.round>=10&&!action.switch){
    const tip=coverageRescue(b,u)
    if(tip){
     action=tip.action
     ;(log.recoveries??=[]).push({key:q.key,turn:stats.turns,tip:tip.text})
    }
   }
   // Replay one manual decision, with the same movement, move and target
   // checks as any other action. The rest of the journey stays on Auto.
   const input=options.manualAttack
   if(input&&q.key===input.key&&attempt===input.attempt&&stats.turns===input.turn){
    assert.ok(!u.side&&!u.npc&&u.id===input.actor)
    const m=E.actions(u,b).find(move=>move.name===input.move)
    assert.ok(m,'The selected partner must know '+input.move)
    action={i:input.i,m,target:input.target}
   }
   const round=b.round
   const verb=action.switch?'Switch':action.m?.name||'Wait or Guard'
   count(u.side?log.enemyMoves:log.moves,verb)
   count(u.side?log.foes:log.team,u.id)
   if(action.switch){if(u.side)log.enemySwitches++;else{log.switches++;stats.switches++}}
   actions.push([b.time,u.uid,u.i,action.i,verb,action.inBall?{inBall:action.inBall}:action.target??action.switch])
   if(action.inBall)assert.ok(E.useReserveMedicine(b,action.inBall,verb))
   else strictAction(b,action)
   if(aim===action)recordCatchTurn(app,action)
   if(exchange)recordExchange(b,exchange,round)
   b.events=[]
   stats.turns++
   if(!compact||stats.turns%8===0)verify()
  }
  if(!b.end){
   report('-stuck',{init,actions,end:copy(b)})
   throw Error('No result after 500 turns in '+label+' '+q.title)
  }
  // Preserve the strict first pass. Only a replay can record a verified loss.
  const timedOut=b.round>48&&clockLoss({c,b,q,attempt,hits:exchange,expected:options.retryClock,label,prior:log.clock})
  stats.rounds=timedOut?timedOut.rounds:b.round;stats.ticks=b.time;stats.won=b.end==='win';stats.reason=b.reason
  stats.ko=members(b).filter(v=>!v.hp).length
  stats.deployed=members(b).filter(v=>v.deployed).length
  stats.caught=b.captured.map(key=>E.unit(b,key).id)
  if(ctx.expedition){
   stats.throws=[...app.autoThrows.values()]
   stats.setups=[...app.autoSetups.values()]
  }
  stats.lastTeam=members(b).map(v=>[v.id,v.hp,v.energy])
  if(!stats.won){
   stats.history=b.log.slice(0,9)
   if(out&&!stats.escaped)report('-loss-'+stats.key,{init,actions})
  }
  stats.weatherUse=actions.filter(e=>e[4]==='Sunny Day'&&E.unit(b,e[1])?.side).length
  stats.finalWeather=b.weather
  log.battles.push(stats)
  const lineup=c.league?.squad||C.party(c),held=lineup.map(m=>m.held)
  const settlement=C.settle(c,b,ctx)
  if(timedOut)log.clock=checkReturn(c,settlement,timedOut)
  if(ctx.league!=null&&b.end==='loss')lostMatch=b
  for(const u of members(b)){
   if(!isBerry(held[u.index]))continue
   if(u.berryUsed){
    assert.equal(u.berryUsed,held[u.index]);assert.equal(u.held,'')
    count(stats.won?(log.spent??={}):(log.returned??={}),u.berryUsed)
   }
   const expected=(ctx.league==null||stats.won)&&u.berryUsed?'':held[u.index]
   assert.equal(lineup[u.index].held,expected,q.title+' held item')
  }
  if(archive&&stats.won&&ctx.main!=null)snapshot('win-'+ctx.main,start)
  if(archive&&ctx.league!=null){
   const label=(ctx.rematch?'defense-':'league-')+ctx.league
   snapshot((stats.won?'start-':'loss-start-')+label,init)
   snapshot((stats.won?'win-':'loss-')+label,start)
   snapshot((stats.won?'after-':'restart-')+label,save(c))
  }
  verify()
  assert.ok(restoreSave(copy(start)))
  assert.ok(c.box.every(m=>m.moves.length>=Math.min(4,m.id===130||m.id===14||m.id===15?3:species[m.id].learn.length)&&m.moves.length<=4&&new Set(m.moves).size===m.moves.length))
  if(verbose)console.log(q.key||c.place,stats.won?'W':'L',stats.reason||'',stats.level,stats.party.map(row=>row.join('/')).join(' '),stats.turns,stats.caught.join('+'))
  options.onBattle?.({c,ctx,b,q,stats,actions})
  return stats.won
 }
 function buy(k){
  return !!trade(c,k,true,1)
 }
 function counterLeads(q,j,ctx){
  // The player can see the entire opposing party in the briefing. Try
  // the best two type counters with a different third partner. Merely
  // rotating the list repeats the same six leads after a few attempts.
  const b=C.encounter(c,ctx,difficulty)
  const foes=b.units.filter(v=>v.side&&!v.npc)
  const rating=i=>foes.reduce((n,foe)=>{
   const pair=compareTypes(c.box[i],foe)
   return n+(pair.out?.mult||0)-(pair.back?.mult||0)*.6
  },0)
  const ranked=c.order.toSorted((i,j)=>rating(j)-rating(i)||i-j)
  if(b.fieldLimit===3&&ranked.length>3){
   const extra=ranked.splice(2+j%Math.min(3,ranked.length-2),1)[0]
   ranked.splice(j%3,0,extra)
  }
  if(j%2)ranked.unshift(ranked.splice(b.fieldLimit-1,1)[0])
  assert.ok(setOrder(c,ranked))
  ;(log.counters??=[]).push([q.n,j,...c.order.slice(0,b.fieldLimit).map(i=>c.box[i].id)])
 }
 function prepare(q,attempt=0,ctx){
  if(!q)return
  if(profile==='casual'&&attempt<5&&c.badges.length<8){
   if(q.objective==='sneak'&&attempt>=3){
    const field=C.encounter(c,ctx,difficulty)
    const order=members(field).sort(mobility).map(u=>c.order[u.index])
    assert.ok(setOrder(c,order))
   }
   if(endurance(q)&&attempt>=2){
    while((c.bag['Full Restore']||0)<3&&buy('Full Restore')){}
    if(attempt>=4)while((c.bag.Revive||0)<3&&buy('Revive')){}
    for(const [j,m] of C.party(c).entries()){
     const key='Sitrus Berry'
     if(!m.held&&(c.bag[key]||buy(key))){
      assert.ok(applyItemPlan(c,c.order[j],key,'give'))
      count(log.supplied??={},key)
     }
    }
    counterLeads(q,attempt-2,ctx)
   }
   return
  }
  for(const [j,m] of C.party(c).entries()){
   const path=species[m.id].evolutions[0]
   if(path){
    const [,method,v]=path
    if(method==='Item'&&(profile==='trained'||attempt>=3||c.badges.length===8)&&!c.bag[v])buy(v)
    if(canEvolve(m,path,c)){assert.ok(evolve(m,path,c));C.register(c,m.id)}
   }
   if(profile==='berries'&&!m.held&&c.coins>=60){
    const k=['Sitrus Berry','Leppa Berry','Lum Berry'][(j+c.done.length)%3]
    if(c.bag[k]||buy(k)){
     assert.ok(applyItemPlan(c,c.order[j],k,'give'));count(log.supplied??={},k)
    }
   }
   if(profile!=='trained'&&attempt<4)continue
   while(skillPoints(m))m.skills.push([1,2,5,7][m.skills.length])
   const held=j===0?'Heavy-Duty Boots':j===2?'Leftovers':'Muscle Band'
   if(!m.held&&(c.bag[held]>0||buy(held)))assert.ok(applyItemPlan(c,c.order[j],held,'give'))
  }
  if(attempt>0)counterLeads(q,attempt-1,ctx)
  if((q.gym||q.key==='summit'||attempt>=2)&&!ctx.expedition){
   const actual=C.encounter(c,ctx,difficulty)
   const foes=actual.units.filter(u=>u.side&&!u.npc)
   if(prepared||attempt>=2){
    const tips=teamTips(c,foes,actual.weather).slice(0,options.tipLimit??6)
    for(const {index,m,move} of tips){
     const slot=initialSlot(m,move,foes)
     const next=recallMove(m,slot,move.name)
     ;(log.reminders??=[]).push([q.n,m.id,m.moves[slot],move.name])
     assert.ok(next)
     c.box[index]=next
    }
   }
   // Follow the Gym-specific hint on a rematch. A starter-only player
   // still uses the four original moves on the first attempt.
   if(attempt>=2&&[2,6].includes(q.gymId)){
    const name=q.gymId===6?'Rain Dance':'Bulldoze'
    for(const index of c.order){
     const partner=c.box[index]
     if(!getLearn(partner).includes(name)||partner.moves.includes(name))continue
     const slot=partner.moves.findIndex(k=>!moves[k].p&&k!=='Rain Dance')
     const next=recallMove(partner,slot<0?initialSlot(partner,moves[name],foes):slot,name)
     if(next)c.box[index]=next
    }
   }
   const {best}=battleHint(c,foes,actual.fieldLimit)
   if(best&&best.slot>=actual.fieldLimit){
    assert.ok(setOrder(c,swapLeads(c.order,0,best.slot)))
    log.suggestions=(log.suggestions||0)+1
   }
  }
 }

 function walk(where){
  visit(c,where,checkPaths)
 }
 function refresh(rest=false){
  if(!whereabouts(c).center)walk(homeTown(c).id)
  if(rest){assert.ok(C.heal(c));log.rest++}
  else C.healAtCentre(c)
 }
 const trainAt=['viridian','cerulean','pewter','saffron','vermilion','celadon','fuchsia']
 function wild(place,chooseCatch){
  // Restock at the destination if it has a Center. Otherwise heal first
  // so the subsequent search actually happens in the chosen habitat.
  if(landmarks[place].center)walk(place)
  refresh(!c.bag['Poké Ball'])
  if(c.order.length<6)while((c.bag['Great Ball']||0)<5&&buy('Great Ball')){}
  walk(place)
  // A few historical replays depend on groups confirmed before habitats
  // had fixed levels. Recreate just those bookings from their recorded levels.
  const level=options.confirmedLevels?.[c.badges.length]?.[place]
  if(level)C.revealExpedition(c,C.expedition(c,{level}))
  const q=C.prepareExpedition(c)
  assert.equal(q?.place,place,'Booked expedition must match the requested habitat')
  C.revealExpedition(c,q)
  const ctx={expedition:C.expedition(c)}
  assert.equal(ctx.expedition.place,place,'The search moved away from its habitat')
  return fight(ctx,0,chooseCatch)
 }
 function scoutAt(goal,where,level,routeTest=false){
  const from=routeTest?c.box.length:0
  const target=()=>c.box.reduce((best,m,i)=>i>=from&&m.id===goal&&(best<0||m.level>c.box[best].level)?i:best,-1)
  const ready=()=>c.box[target()]?.level>=level-6
  if(ready()||!where)return []
  const before=c.order.slice()
  const weakest=before.length===6?before.toSorted((a,b)=>c.box[a].level-c.box[b].level)[0]:null
  const leads=before.filter(i=>i!==weakest)
  const low=fixedRange(landmarks[where])?.[1]<level-6
  const start=log.battles.length
  if(!low||target()<0){
   if(c.trail!==goal)assert.ok(pinTrail(c,goal))
   for(let step=0;step<6;step++){
    c.order=leads.slice()
    wild(where)
    if(ready()||low&&target()>=0)break
   }
   if(c.trail===goal)pinTrail(c,goal)
  }
  // Repeated searches cannot yield a high-level catch in a low-level
  // habitat. Let the new partner earn EXP in reserve with the main team.
  const hunts=log.battles.slice(start),index=target()
  if(low&&index>=0){
   c.order=[...(before.includes(index)?before:leads).filter(i=>i!==index),index]
   const limit=Math.min(level-6,capFor(c))
   for(let i=0;i<32&&c.box[index].level<limit;i++)wild('r22')
  }
  c.order=before
  return hunts
 }
 function huntCounter(q){
  // Explore a real habitat for a useful counter and bring that catch from
  // the PC. Earn two clues if necessary, then track the target again.
  // If the whole front line threatens Water or Flying partners, the
  // same Ground counter used for Surge also helps in Rocket's last raid.
  const surge=q.gymId===2||q.rematch===2||q.enemy[0]===145||
   (q.post&&q.enemy.slice(0,3).every(id=>species[id].types.includes('Electric')))
  const heat=q.gymId===6||q.rematch===6||q.enemy[0]===146
  // Follow the game's actual briefing instead of choosing species
  // based on the test case, encounter seed or outcome of a previous run.
  const tip=options.fieldTips&&!surge&&!heat&&counterOption(c,C.encounter(c,contextOf(q),difficulty))
  if(!surge&&!heat&&!tip)return
  const where=surge?'diglett':heat?'pewter':tip.place
  const goal=surge?(wildOpen(c,51)?51:50):heat?(wildOpen(c,76)?76:74):tip.id??tip.m.id
  if(tip)(log.scouted??=[]).push({key:q.key,goal,source:where||'PC'})
  scoutAt(goal,where,q.level)
  const foes=C.opponentsFor(c,contextOf(q),q)
  const score=m=>foes.reduce((v,foe)=>{
   const {out,back}=compareTypes(m,foe)
   return v+(out?.mult||0)-(back?.mult||0)
  },m.level*.18+(species[m.id].types.includes('Ground')?3:0))
  c.order=c.box.map((m,i)=>({m,i})).filter(({m,i})=>c.order.includes(i)||m.level>=q.level-6)
   .sort((a,b)=>score(b.m)-score(a.m)).slice(0,6).map(v=>v.i)
 }
 function win(key){
  if(complete(c,key))return
  const data=catalogByKey[key],ctx=contextOf(data)
  assert.equal(unmet(c,data),'',key+' · '+unmet(c,data))
  for(let j=0;j<16;j++){
   refresh(j>1&&j%3===0)
   const q=C.contract(c,ctx)
   if(j===3||j===8){huntCounter(q);refresh()}
   prepare(q,j,ctx)
   if(options.indigo&&key==='summit'&&j>=2)readyLeague(j)
   walk(q.place)
   if(fight(ctx,j)){
    const choice=pendingChoice(c)
    if(choice){
     if(choice.pick)assert.ok(C.claimPartner(c,key,choice.pick[Number(!!options.second)]))
     else assert.ok(C.decide(c,choice.n,key==='takeover'?route:path))
    }
    verify(c)
    return
   }
   assert.equal(c.place,c.lastCenter)
   if(j>=1&&j%2===1)wild(trainAt[(j+c.badges.length)%trainAt.length])
   assert.ok(setOrder(c,[...c.order.slice(1),c.order[0]]))
  }
  throw Error('Stalled at '+key)
 }
 function readyLeague(attempt){
  // Buy supplies at Indigo Plateau before the first title. A defense
  // always uses its own fixed kit, regardless of the trainer's stock.
  if(!c.ending&&(prepared||attempt))for(const [item,count] of [['Revive',8],['Full Restore',8]]){
   while((c.bag[item]||0)<count&&buy(item)){}
  }
  // Read coverage, range and power from the move list. In particular,
  // bring an Ice or Rock move for Lance, and a way to target Ghosts.
  for(const index of c.order){
   const m=c.box[index]
   if(m.id===132)continue
   if(!prepared&&attempt<2)continue
   const order=leagueMoves(m)
   for(const a of order)if(!c.box[index].moves.includes(a)){
    const slot=c.box[index].moves.findIndex(k=>!order.includes(k))
    c.box[index]=recallMove(c.box[index],slot,a)
    assert.ok(c.box[index])
   }
  }
 }
 function studyLastMatch(b){
  const advice=counterOption(c,b)
  if(!advice)return
  const id=advice.id??advice.m.id
  const level=Math.max(...b.units.filter(u=>u.side).map(u=>u.level))
  if(advice.place){
   const hunts=scoutAt(id,advice.place,level)
   if(hunts.length){
    assert.ok(hunts.every(h=>h.key==='hunt'))
    ;(log.leagueSearches??=[]).push({id,place:advice.place,hunts:hunts.length,caught:hunts.some(h=>h.won&&h.caught.includes(id))})
   }
  }
  const index=advice.index??c.box.findIndex((m,i)=>!c.order.includes(i)&&m.id===id&&m.level>=level-6)
  if(index<0||c.order.includes(index))return
  // Store only the partner least equipped for this matchup. Pick among
  // equally capable candidates by keeping the original starter.
  const score=i=>b.units.filter(u=>u.side).reduce((n,foe)=>{
   const {out,back}=compareTypes(c.box[i],foe)
   return n+(out?.mult||0)-(back?.mult||0)
  },0)
  const out=c.order.toSorted((i,j)=>score(i)-score(j)||j-i)[0]
  if(c.order.length<6)c.order.push(index)
  else c.order[c.order.indexOf(out)]=index
  ;(log.leagueStudy??=[]).push({id,from:advice.place||'PC',move:advice.move,opponent:b.label})
  verify(c)
 }
 function challenge(){
  for(let attempt=0;attempt<18;attempt++){
   walk('indigo');refresh(attempt>0)
   prepare(C.contract(c,contextOf(catalogByKey.summit)),attempt,contextOf(catalogByKey.summit))
   readyLeague(attempt)
   const original=JSON.stringify([c.box,c.order,c.bag,c.coins])
   assert.ok(enterLeague(c))
   while(c.league){
    const {squad,pack}=c.league
    const weak=squad.map((m,i)=>i).sort((i,j)=>(squad[i].condition??1)-(squad[j].condition??1))
    for(const i of weak){
     const m=squad[i]
     if(m.condition===0&&pack.Revive)assert.ok(leagueHeal(c,i,'Revive'))
     if(m.condition===0)continue
     if((m.condition<.44||m.fieldAilments)&&pack['Full Restore'])assert.ok(leagueHeal(c,i,'Full Restore'))
     else if(m.condition<.84&&pack.Potion)assert.ok(leagueHeal(c,i,'Potion'))
    }
    const foes=C.opponentsFor(c,leagueContext(c))
    const cover=m=>foes.reduce((n,v)=>{
     const pair=compareTypes(m,v)
     return n+(pair.out?.mult||0)-.6*(pair.back?.mult||0)
    },0)+(m.condition??1)*1.5
    const order=squad.filter(m=>m.condition!==0).sort((a,b)=>cover(b)-cover(a))
    if(order.length>=4&&attempt%2)order.splice(2,0,order.pop())
    for(const m of order.slice(0,3).reverse()){
     const i=squad.indexOf(m)
     if(i)assert.ok(leagueLead(c,i))
    }
    verify(c)
    if(!fight(leagueContext(c),attempt))break
    if(!c.league)return
   }
   assert.equal(JSON.stringify([c.box,c.order,c.bag,c.coins]),original)
   if(options.leagueStudy&&[2,7,12].includes(attempt))studyLastMatch(lostMatch)
   if(attempt%2===0)for(let i=0;i<5&&C.party(c).some(m=>m.level<capFor(c));i++)wild(trainAt[(attempt+2+i)%7])
   assert.ok(setOrder(c,[...c.order.slice(1),c.order[0]]))
  }
  throw Error('Failed to win the Pokémon League')
 }
 try{
  // Fill out the team after Route 1. Counter hunts always use today's Auto.
  const openingPlaces=options.openingPlaces??trainAt.slice(0,6)
  if(!resumed)for(const place of openingPlaces){
   if(c.order.length===6)break
   wild(place,options.directOpening?directThrow:catchTurn)
  }
  const order=options.order??[0,1,2,3,4,5,6]
  assert.deepEqual(order.toSorted(),[0,1,2,3,4,5,6])
  const branches=options.late?['bridge','harbor','raid','scope','fossils']:['fossils','bridge','harbor','raid','scope']
  // Eight optional route stops, before the first Badge and after each free Gym.
  const stops=options.stops??[[],
   ['west','beacon','tunnel'],
   ['riverside',branches[0],branches[1]],
   ['ship',branches[2],'network'],
   [branches[3],branches[4],'post'],
   ['fuji','flute','farewell','boulder','warden'],
   ['lift','employees','signal','notebook'],
   ['takeover']
  ]
  assert.equal(stops.length,8)
  if(!resumed)for(const key of stops[0])win(key)
  const cleared=c.badges.length
  assert.deepEqual(c.badges,order.slice(0,cleared),'Wrong prefix for this Gym branch')
  for(const [i,gym] of order.entries()){
   if(i<cleared)continue
   if(extra&&i===0)win('forestClinic')
   for(const key of ['coach'+gym,'gym'+gym,...stops[i+1]])win(key)
   if(i===4&&options.testTrips)for(const [goal,where] of options.testTrips)scoutAt(goal,where,1,true)
   if(options.stopAfter===i+1)return {log,c}
  }
  for(const key of ['coach7','gym7','gate','summit'])win(key)
  assert.equal(c.done.length,storyline.length)
  assert.equal(c.badges.length,8)
  if(extra&&guideFor(c,'swim'))for(const key of ['legend144a','legend145a','legend146a'])win(key)
  challenge()
  assert.equal(c.ending,route)
  assert.ok(firstPartner(c))
  assert.equal(c.hall.team.length,c.order.length)
  verify(c)
  if(archive)snapshot('champion',save(c))
  if(post){
   for(let step=0;step<requests.length;step++){
    const q=requests.find(q=>!unmet(c,q)&&(q.place===c.place||!travelPlan(c,q.place).blocked))
    if(!q)break
    win(q.key)
   }
   assert.deepEqual(requests.filter(q=>!complete(c,q)).map(q=>[q.key,unmet(c,q)||travelPlan(c,q.place).blocked]),[])
   if(archive)snapshot('postgame',save(c))
   // Revisit the League with new teammates, including the partners just
   // recruited at the Power Plant and Cerulean Cave. Avoid a redundant
   // party tailored entirely to the final legendary encounter.
   const recruitIds=[150,145,144,146]
   c.order=[...new Set([0,...recruitIds.map(id=>c.box.findIndex(m=>m.id===id)),...c.order])]
    .filter(i=>i>=0).slice(0,6)
   challenge()
   assert.equal(c.leagueRematches,1)
   if(archive)snapshot('defended',save(c))
   verify(c)
  }
  return {log,c}
 }catch(error){
  log.block={where:c.place,title:error.message,last:log.battles.at(-1)?.key||'intro'}
  report('-blocked',save(c))
  throw error
 }finally{
  Object.assign(log,{done:c.done.length,side:c.side.length,won:c.wins,lost:c.losses,money:c.coins,caught:c.caught.length,
   first:firstPartner(c).id,seen:c.seen.length,badges:c.badges,ending:c.ending})
  report('',log)
 }
}
