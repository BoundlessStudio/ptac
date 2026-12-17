// Exercise complete, independent trainer files without scripting combat damage,
// adding money or teleporting between towns. The ordinary player AI controls
// both sides. When stuck it changes leads, visits the Centre or trains in the wild.
import fs from 'node:fs'
import {canArrange,lineup as openingSlots,squad,placement,applyLineup} from '../src/formation.js'
import {trade} from '../src/mart.js'
import {applyItemPlan} from '../src/bag.js'
import {isBerry} from '../src/berries.js'
import assert from 'node:assert/strict'
import {join} from 'node:path'
import * as C from '../src/campaign.js'
import * as E from '../src/combat.js'
import {dist} from '../src/boards.js'
import {choices,storyline,requests} from '../src/story.js'
import {choosePartner,firstPartner} from '../src/trainer.js'
import {canEvolve,evolve,species,skillPoints,getLearn} from '../src/roster.js'
import {openingTeam} from '../src/catalog.js'
import {difficulties} from '../src/challenges.js'
import {battleHint,swapLeads,setOrder,compareTypes} from '../src/matchups.js'
import {teamTips,initialSlot,recallMove} from '../src/move-reminder.js'
import {plan} from '../src/ai.js'
import {strictAction} from './battle-runner.mjs'
import {invariant} from './battle-invariants.mjs'
import {validSave,restoreSave} from '../src/saves.js'
const arg=(key,def)=>process.argv.find(a=>a.startsWith('--'+key+'='))?.split('=')[1]??def
// Casual keeps all original moves and forms. It can shop for repeated
// fights and adjust deployment from the same briefing as a real player.
// Natural accepts evolution using what the journey awards, checks visible
// matchups for Gyms and keeps the game's default deployment tiles.
// Once every partner has led, try the two best equipped counters together.
// Prepared also accepts the Move Reminder's suggestions at each Gym.
// Berries follows Prepared and buys one-use held items with battle earnings.
// Trained actively buys stones, uses gear and chooses a new loadout.
const profile=arg('profile','trained')
// Reproduce a failed battle path without changing new games' random seeds.
const seed=arg('seed','')===''?undefined:Number(arg('seed'))
if(seed!==undefined)assert.ok(Number.isSafeInteger(seed)&&seed>0&&seed<=0xffffffff,'Invalid seed')
assert.ok(['trained','casual','natural','prepared','berries'].includes(profile))
const out=join('.work/trainer/reports',arg('run','matrix')+'-'+profile)
fs.mkdirSync(out,{recursive:true})
const prepared=profile==='prepared'||profile==='berries'
const natural=profile==='natural'||prepared
const compact=process.argv.includes('--short')
const variants=arg('difficulty',difficulties.join(',')).split(',')
const groups=arg('route','Commons,Crown,Keepers').split(',')
const firsts=arg('first',openingTeam.join(',')).split(',').map(Number)
const members=b=>b.units.filter(v=>!v.side&&!v.npc&&!v.wisp)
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
function run(id,difficulty,route){
 const label=[id,difficulty,route].join('-')
 const c=C.newCampaign(seed)
 assert.equal(choosePartner(c,{name:arg('name','Test'),first:id,number:10000+id}),true)
 const log={id,difficulty,route,profile,seed:c.seed,moves:{},enemyMoves:{},team:{},foes:{},switches:0,enemySwitches:0,rest:0,seen:0,battles:[]}
 const report=(suffix,obj)=>fs.writeFileSync(join(out,label+suffix+'.json'),JSON.stringify(obj,null,1))
 const archive=process.argv.includes('--snapshots')
 function snapshot(suffix,state){
  const data=copy(state)
  if(!validSave(data))throw Error('Invalid snapshot '+suffix)
  fs.writeFileSync(join(out,label+'-'+suffix+'.json'),JSON.stringify(data))
 }
 function fight(ctx,attempt=0){
  const q=C.contract(c,ctx),b=C.encounter(c,ctx,difficulty)
  assert.equal(c.region,q.region);assert.equal(C.need(c,q),'')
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
  const start={version:2,c,b,ctx,home:false}
  const init=copy(start)
  assert.ok(validSave(init))
  if(archive&&ctx.main!=null){
   snapshot('start-'+ctx.main,init)
   snapshot('map-'+ctx.main,{version:2,c,home:true})
  }
  const verify=()=>{
   invariant(b)
   assert.ok(validSave(copy(start)),label+' '+b.label+' invalid save')
   assert.ok(members(b).filter(v=>v.hp&&!v.reserve).length<=b.fieldLimit,'Too many active partners')
  }
  const stats={chapter:ctx.main,mode:b.mode,map:q.map,objective:q.objective,label:b.label,level:q.level,weather:b.weather,turns:0,rounds:0,lead:members(b).slice(0,b.fieldLimit).map(v=>v.id),party:C.party(c).map(m=>[m.id,m.level]),switches:0}
  const actions=[]
  while(!b.end&&stats.turns<500){
   const u=E.active(b)
   let action=plan(b)
   if(!u.side&&!u.npc){
    const catchFirst=ctx.main===0&&C.party(c).length<6&&b.bag['Ultra Ball']&&b.units.find(v=>v.id===133&&v.wild&&v.hp&&!v.reserve)
    if(catchFirst){
     const m=E.itemMove('Ultra Ball'),i=[u.i,...E.movement(b,u).keys()].find(i=>E.validTarget(b,u,m,E.where(b,catchFirst),b.tiles[i]))
     if(i!=null)action={i,m,target:catchFirst.i}
    }
   }
   if(profile==='casual'&&attempt>=2&&endurance(q)&&!u.side&&!u.npc){
    action=rematchAid(b,u,action,attempt)??action
   }
   const verb=action.switch?'Switch':action.m?.name||'Wait or Guard'
   count(u.side?log.enemyMoves:log.moves,verb)
   count(u.side?log.foes:log.team,u.id)
   if(action.switch){if(u.side)log.enemySwitches++;else{log.switches++;stats.switches++}}
   actions.push([b.time,u.uid,u.i,action.i,verb,action.inBall?{inBall:action.inBall}:action.target??action.switch])
   if(action.inBall)assert.ok(E.useReserveMedicine(b,action.inBall,verb))
   else strictAction(b,action)
   b.events=[]
   stats.turns++
   if(!compact||stats.turns%8===0)verify()
  }
  if(!b.end){
   report('-stuck',{init,actions,end:copy(b)})
   throw Error('No result after 500 turns in '+label+' '+q.title)
  }
  assert.ok(b.round<=48,'Time limit reached in '+label+' '+b.label)
  stats.rounds=b.round;stats.ticks=b.time;stats.won=b.end==='win';stats.reason=b.reason
  stats.ko=members(b).filter(v=>!v.hp).length
  stats.deployed=members(b).filter(v=>v.deployed).length
  stats.caught=b.captured.map(key=>E.unit(b,key).id)
  stats.lastTeam=members(b).map(v=>[v.id,v.hp,v.energy])
  if(!stats.won){
   stats.history=b.log.slice(0,9)
   if(ctx.main!=null)report('-loss-'+ctx.main,{init,actions})
  }
  stats.weatherUse=actions.filter(e=>e[4]==='Sunny Day'&&E.unit(b,e[1])?.side).length
  stats.finalWeather=b.weather
  log.battles.push(stats)
  const lineup=C.party(c),held=lineup.map(m=>m.held)
  C.settle(c,b,ctx)
  for(const u of members(b)){
   if(!isBerry(held[u.index]))continue
   if(u.berryUsed){
    assert.equal(u.berryUsed,held[u.index]);assert.equal(u.held,'')
    count(stats.won?(log.spent??={}):(log.returned??={}),u.berryUsed)
   }
   const expected=stats.won&&u.berryUsed?'':held[u.index]
   assert.equal(lineup[u.index].held,expected,q.title+' held item')
  }
  if(archive&&stats.won&&ctx.main!=null)snapshot('win-'+ctx.main,start)
  verify()
  assert.ok(restoreSave(copy(start)))
  assert.ok(c.box.every(m=>m.moves.length===(m.id===132?1:4)&&new Set(m.moves).size===m.moves.length))
  return stats.won
 }
 function buy(k){
  return !!trade(c,k,true,1)
 }
 function counterLeads(q,j){
  // The player can see the entire opposing party in the briefing. Try
  // the best two type counters with a different third partner. Merely
  // rotating the list repeats the same six leads after a few attempts.
  const b=C.encounter(c,{main:q.n},difficulty)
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
 function train(q,attempt){
  if(!q)return
  if(attempt>0&&attempt%2===0){C.heal(c);log.rest++}
  else C.healAtCentre(c)
  if(q.objective==='capture')while((c.bag['Ultra Ball']||0)<4&&buy('Ultra Ball')){}
  if(profile==='casual'){
   if(q.objective==='sneak'&&attempt>=3){
    const field=C.encounter(c,{main:q.n},difficulty)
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
    counterLeads(q,attempt-2)
   }
   return
  }
  for(const [j,m] of C.party(c).entries()){
   const path=species[m.id].evolutions[0]
   if(path){
    const [,method,v]=path
    if(method==='Item'&&profile==='trained'&&!c.bag[v])buy(v)
    if(canEvolve(m,path,c)){assert.ok(evolve(m,path,c));C.register(c,m.id)}
   }
   if(profile==='berries'&&!m.held&&c.coins>=60){
    const k=['Sitrus Berry','Leppa Berry','Lum Berry'][(j+c.done.length)%3]
    if(c.bag[k]||buy(k)){
     assert.ok(applyItemPlan(c,c.order[j],k,'give'));count(log.supplied??={},k)
    }
   }
   if(natural)continue
   while(skillPoints(m))m.skills.push([1,2,5,7][m.skills.length])
   const held=j===0?'Sailcloth':j===2?'Amber bell':'Fang bead'
   if(!m.held&&(c.bag[held]>0||buy(held))){c.bag[held]--;m.held=held}
   const picks={26:['Thunderbolt','Thunder Wave','Storm Bolt','Quick Attack'],6:['Flamethrower','Fly','Fire Spin','Ember'],9:['Surf','Hydro Pump','Water Gun','Bubble'],3:['Razor Leaf','Vine Wall','Synthesis','Vine Whip'],134:['Surf','Hydro Pump','Ripple cure','Ferry']}
   if(picks[m.id])m.moves=[...new Set([...picks[m.id].filter(k=>getLearn(m).includes(k)),...m.moves])].slice(0,4)
  }
  // The default rotation has now tried every lead. Use only the matchup
  // information a trainer can see, without new moves or purchased supplies.
  if(profile==='natural'&&attempt>=c.order.length)counterLeads(q,attempt-c.order.length)
  if(natural&&q.gym&&attempt===0){
   const actual=C.encounter(c,{main:q.n},difficulty)
   const foes=actual.units.filter(u=>u.side&&!u.npc)
   if(prepared){
    const tips=teamTips(c,foes,actual.weather).slice(0,Number(arg('tipLimit',6)))
    for(const {index,m,move} of tips){
     const slot=initialSlot(m,move,foes)
     const next=recallMove(m,slot,move.name)
     ;(log.reminders??=[]).push([q.n,m.id,m.moves[slot],move.name])
     assert.ok(next)
     c.box[index]=next
    }
   }
   const {best}=battleHint(c,foes,actual.fieldLimit)
   if(best&&best.slot>=actual.fieldLimit){
    assert.ok(setOrder(c,swapLeads(c.order,0,best.slot)))
    log.suggestions=(log.suggestions||0)+1
   }
  }
 }
 try{
  for(let n=0;n<storyline.length;n++){
   const q=C.chapterFor(c)
   assert.equal(q.n,n)
   if(q.region!==c.region&&C.travel(c,q.region)){
    const wild=C.expedition(c,{rare:true});train(wild,0);fight({expedition:wild})
   }
   if(n===1&&profile==='trained'){
    train(requests[0],0);fight({side:0})
   }
   let win=false
   for(let j=0;j<10;j++){
    if(n||j)train(q,j)
    if(fight({main:n},j)){win=true;break}
    if(j>=1){
     const wild=C.expedition(c);train(wild,0);fight({expedition:wild})
    }
    c.order.push(c.order.shift())
   }
   if(!win){log.block={n,title:q.title};break}
   if(choices[n])assert.ok(C.decide(c,n,route))
  }
  if(!log.block){
   assert.equal(c.ending,route);assert.equal(c.badges.length,8)
   assert.equal(c.hall.team.length,c.order.length)
   assert.equal(c.done.length,storyline.length)
   assert.ok(firstPartner(c))
   if(profile==='casual'){
    assert.deepEqual(c.box.slice(0,4).map(m=>m.id),openingTeam)
    for(const m of c.box.slice(0,4))assert.deepEqual(m.moves,species[m.id].learn.slice(0,4))
   }
   if(archive)snapshot('champion',{version:2,c,home:true})
  }
  assert.ok(validSave({version:2,c,home:true}))
  log.done=c.done.length;log.won=c.wins;log.lost=c.losses;log.money=c.coins;log.caught=c.caught.length
  log.first=firstPartner(c).id;log.seen=c.seen.length
  return log
 }finally{report('',log)}
}
const rows=[]
for(const d of variants)for(const id of firsts)for(const path of groups){
 const result=run(id,d,path)
 const {moves,enemyMoves,battles}=result
 const stats={difficulty:d,id,path,seed:result.seed,chapters:result.done,losses:result.lost,turns:battles.reduce((s,b)=>s+b.turns,0),switches:result.switches,foeSwitches:result.enemySwitches,
  fainted:battles.reduce((s,b)=>s+b.ko,0),bosses:battles.filter(b=>b.objective==='boss').length,moves:Object.keys(moves).length,foeMoves:Object.keys(enemyMoves).length}
 rows.push(stats)
 console.log(Object.values(stats).join(' '),result.block?.title||'')
 fs.writeFileSync(join(out,'summary.json'),JSON.stringify(rows,null,1))
}
const blocks=rows.filter(r=>r.chapters<storyline.length)
console.log('Completed',rows.length-blocks.length,'of',rows.length,'campaign paths. No invalid saves or stalls.')
if(blocks.length){
 console.log('Investigate',blocks.map(r=>[r.id,r.difficulty,r.path,r.chapters+1]))
 process.exitCode=1
}

