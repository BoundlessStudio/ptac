// Run the first legal use, including evolution, on a live field. The independent
// reference model supplies effects and clocks. Attack power has a second,
// exact rational calculation in pair-arithmetic, including the pre-cap value.
import assert from 'node:assert/strict'
import test from 'node:test'
import {dex,skies,rules} from './contract/reference.mjs'
import {learn} from './contract/learn.mjs'
import {scenario,outcome} from './contract/oracle.mjs'
import {damage,displayedStat,routes,stats} from './pair-arithmetic.mjs'
import {field} from './combat-fixture.mjs'
import {actions,act,forecast,validTarget} from '../src/combat.js'
import {createMon,derive} from '../src/roster.js'
import {preview,targetPoints} from '../src/planning.js'
import {aimHUD} from '../src/tactical-ui.js'

function assertFields(actual,expected,keys,label){
 for(const k of keys)assert.deepEqual(actual[k],expected[k],label+' '+k)
}
const statsKeys=['id','level','max','attack','defense','spAttack','spDefense','speed','passive','types']
function configure(live,plan){
 assertFields(live,plan,statsKeys,'initial '+plan.id)
 live.hp=plan.hp
 live.i=plan.i
 live.status={...plan.status}
 if(Object.keys(plan.stages).length)live.stages={...plan.stages}
 if(plan.held)live.held=plan.held
}
function checkChange(plan,after,want,p,expectedRow){
 const row=p.rows.find(r=>r.uid===after.uid)
 const hp=want.hp
 if(expectedRow||hp!==plan.hp||plan.i!==want.i)assert.ok(row,'missing preview row '+after.uid)
 assert.equal(after.hp,hp,'actual HP '+after.uid)
 assert.equal(row?.hp??plan.hp,hp,'preview HP '+after.uid)
 assert.equal(row?.delta??0,hp-plan.hp,'preview delta '+after.uid)
 assert.equal(!!row?.ko,!hp,'preview KO '+after.uid)
 if(row)assert.equal(row.landing,plan.i===want.i?null:want.i,'preview landing '+after.uid)
 assert.equal(after.i,want.i,'landing '+after.uid)
 assert.deepEqual(after.stages||{},want.stages,'stat stages '+after.uid)
 assertFields(after,want,['status','decoy','protectWait','transformed','speed','passive','mode','flash','berryUsed'],'effects '+after.uid)
 assert.equal(after.disabled?.name,want.disabled,'disabled move '+after.uid)
 if(want.disabled)assert.equal(after.disabled.duration,1,'disabled duration '+after.uid)
 if(want.held!=null)assert.equal(after.held,want.held)
}
// Include targets which can resist, absorb or reflect each kind of support.
// The first trial still needs an observable, successful effect on the field.
const counters={
 'Thunder Wave':[25,50,104,106,135,151],Glare:[25,106,151],Toxic:[1,81,151],
 'Will-O-Wisp':[4,37,151],'Leech Seed':[1],'Confuse Ray':[108],
 Sing:[56,96],Spore:[56,96],Hypnosis:[56,96],'Sleep Powder':[56,96],
 Growl:[40,72,99],Charm:[40,72,99],'Tail Whip':[40,72],
 'Metal Sound':[40,72],'Fake Tears':[40,72],'String Shot':[40,72],
 Transform:[132,149]
}
// Known first-turn seeds for the roll immediately below and at each cutoff.
// Roll inputs are actor 1, turn 1, and recipient 5 (1 for a self boost).
// Chansey survives every one of these attacks, so a KO cannot mask a roll.
const thresholds={
 Blizzard:[10,39,132],Stomp:[30,77,47],'Bubble Beam':[10,37,25],
 'Ice Punch':[10,90,21],'Ice Beam':[10,132,228],Acid:[10,40,210],
 'Low Kick':[30,305,112],'Steel Wing':[10,31,128],'Play Rough':[10,96,25],
 'Flash Cannon':[10,70,105],'Bug Buzz':[10,29,56],'Energy Ball':[10,30,75],
 'Rock Smash':[50,154,87],'Ancient Power':[10,233,54],Crunch:[20,160,133]
}
const changes={
 slow:{speed:-1},spDefenseDown:{spDefense:-1},attackDown:{attack:-1},defenseDown:{defense:-1},
 defenseUp:{defense:1},allStats:{attack:1,defense:1,spAttack:1,spDefense:1,speed:1}
}
assert.equal(routes.filter(({row})=>thresholds[row.move]).length,265)
function checkCliff(b,u,t,selected,actor){
 const start=b.tiles[u.i],h=start.h,end=t.h
 const flies=actor.mode==='fly'||actor.passive==='Levitate'
 for(const gap of [-3,-2,2,3]){
  start.h=Math.max(0,gap)
  t.h=Math.max(0,-gap)
  const reachable=flies||Math.abs(gap)===2
  assert.equal(validTarget(b,u,selected,t),reachable,'melee reach '+gap)
  if(!reachable){
   const state=JSON.stringify(b)
   assert.equal(preview(b,u,selected,t),undefined,'unreachable preview')
   assert.equal(act(b,selected,t.i),false,'unreachable attack')
   assert.equal(JSON.stringify(b),state,'unreachable attack changed battle')
  }
 }
 start.h=h;t.h=end
}
// The two remote opponents cannot be hit. Place their scheduled turns on
// opposite sides of the independently predicted recovery. This makes the
// visible count unambiguous without consulting the game's turn simulator.
function schedule(v,w,y,observer,plan,want){
 if(plan.delay||plan.m.recharge||want.pivot||want.u.status.sleep||!want.u.hp||
    want.first<=observer.at+2||plan.v.casting)return
 const count=plan.seed%3
 v.at=want.first+3
 w.at=want.first+(count>=1?-2:1)
 y.at=want.first+(count===2?-1:2)
 return count
}
const labels={attack:'Attack',defense:'Defense',spAttack:'Sp. Atk',spDefense:'Sp. Def',speed:'Speed'}
const sign=n=>n>0?'+'+n:n<0?'−'+(-n):'0'
const words=html=>html.replace(/<[^>]*>/g,' ').replace(/\s+/g,' ').trim()
function readout(b,u,m,t,p){
 const points=targetPoints(b,u,m)
 const optionsInRange=[...points.keys()].map(uid=>b.units.find(x=>x.uid===uid))
 return aimHUD({b,skill:m,target:t.i,points,optionsInRange},t,p)
}
function checkReadout(html,p,plan,want,count){
 // The tooltip can give the right answer when the actual label is wrong.
 const cost=words(html.match(/<div class="turn-cost">([\s\S]*?)<\/div>/)?.[1]||'')
 if(plan.delay)assert.ok(cost.includes('Ready in '+want.ticks+' ticks'),'visible charge recovery')
 else if(plan.m.recharge)assert.ok(cost.includes('Miss the next turn'),'visible recharge')
 else if(count!=null){
  const phrase=['Go again before the next foe','They get 1 turn before you','They get 2 turns before you'][count]
  assert.ok(cost.includes(phrase),'visible turn order')
 }
 for(const [key,uid] of [['u',1],['g',2],['v',5]]){
  const start=plan[key],end=want[key]
  if(!end.hp||key==='u'&&want.pivot)continue
  for(const [stat,label] of Object.entries(labels)){
   const prior=start.stages[stat]||0,next=end.stages[stat]||0
   if(prior===next)continue
   const before=displayedStat(start,stat,plan.sky),after=displayedStat(end,stat,want.sky)
   const change=p.rows.find(r=>r.uid===uid)?.stats?.find(q=>q.key===stat)
   assert.deepEqual([change?.prior,change?.stage,change?.before,change?.value],[prior,next,before,after],'preview stat '+stat)
   const at=html.indexOf('data-hit="'+uid+'"')
   const line=words(html.slice(at,html.indexOf('</strong>',at)))
   const expected=label+' '+before+' → '+after+' ('+sign(prior)+' → '+sign(next)+')'
   assert.ok(at>=0&&line.includes(expected),'visible stat '+stat+' · '+expected+' · '+line)
  }
 }
}
function checkOne(row,seed,{target=60,edge=false,trigger,foeHP,expectedPower}={}){
 const {level,id,move}=row
 const mon=learn(row)
 // Poliwag is susceptible to every damage type. This ensures even a Ghost
 // move, an Electric status or a Ground attack has an observable effect.
 // A weather move must change the field, even in a filtered replay.
 const eligible=skies.filter(sky=>sky!==rules[move].arg)
 const sky=eligible[seed%eligible.length]
 const allyCopy=edge&&move==='Transform'&&target!==132
 const plan=scenario(row,target,sky,seed,allyCopy)
 const {m,i,delay}=plan
 const blocked=move==='Transform'&&target===132
 assert.equal(!!plan.block,blocked,row.case+' unexpected block')
 for(const spec of [plan.u,plan.g,plan.v,plan.sub]){
  Object.assign(spec,stats(spec.id,level))
  spec.hp=spec.max
 }
 if(m.p<0||m.effect==='drain'||m.effect==='berry'||m.name==='Flail')plan.u.hp=Math.floor(plan.u.max/2)
 if(m.p<0)plan.g.hp=1
 if(m.name==='False Swipe')plan.v.hp=2
 if(foeHP!=null)plan.v.hp=foeHP
 if(edge){
  if(m.p<0){plan.u.hp=plan.u.max-1;plan.g.hp=plan.g.max-1}
  if(target===135)plan.v.hp=1
  if(m.target==='ally'&&m.stages){
   plan.u.stages={attack:5,defense:5,spAttack:5,spDefense:5,speed:5}
   plan.g.stages={...plan.u.stages}
  }
 }
 const desired=blocked?{}:outcome(plan)
 if(trigger!=null){
  assert.ok(desired.v.hp>0,'secondary effect requires a surviving target')
  const recipient=m.afterHit?desired.u:desired.v
  assert.deepEqual(recipient.stages,trigger?changes[m.afterHit||m.effect]:{},'reference cutoff')
 }
 const make=id=>createMon(id,level,0)
 const caster={...make(id),moves:mon.moves,legacy:mon.legacy}
 const {b,u,g,v,w,y,observer}=field({
  team:[caster,make(plan.g.id),make(4),make(plan.sub.id)],fieldLimit:3,
  enemy:[make(plan.v.id),make(35),make(19)],weather:sky,level,seed
 })
 b.seed=seed
 // The common fixture normalizes speed. Restore the real untrained value
 // before checking both it and the corresponding independent turn clock.
 u.speed=derive(caster).speed
 configure(u,plan.u);configure(v,plan.v);configure(g,plan.g)
 w.i=10;y.i=87
 observer.at=delay||(desired.wish?50:1)
 if(plan.v.casting)b.casts=[{uid:v.uid,name:'Solar Beam',at:75,i:48,first:true,full:true}]
 const t=b.tiles[i],selected=actions(u,b)[0]
 assert.equal(selected.name,move)
 assert.equal(selected.c,m.c,'move cost')
 assert.equal(selected.delay,delay,'cast delay')
 if(blocked){
  const state=JSON.stringify(b)
  assert.equal(validTarget(b,u,selected,t),false,'non-copyable target')
  assert.ok(!preview(b,u,selected,t),'non-copyable preview')
  assert.equal(act(b,selected,i),false,'non-copyable commit')
  assert.equal(JSON.stringify(b),state,'rejected Transform changed battle')
  return
 }
 assert.ok(validTarget(b,u,selected,t),'first-use target')
 const count=schedule(v,w,y,observer,plan,desired)
 u.energy=m.c-1
 const short=JSON.stringify(b)
 assert.equal(act(b,selected,i),false,'insufficient EP')
 assert.equal(JSON.stringify(b),short,'rejected action changed battle')
 u.energy=m.c
 if(m.p>0&&m.r===1&&target===60)checkCliff(b,u,t,selected,plan.u)
 const before=JSON.stringify(b)
 if(m.p>0){
  const exact=damage(m,plan.u,plan.v,sky,{adjacent:plan.v.i===49})
  if(expectedPower!=null)assert.equal(exact.power,expectedPower,'hand-calculated damage')
  const hit=forecast(b,u,selected,v)
  assertFields(hit,exact,Object.keys(exact),'independent damage')
  assert.equal(desired.raw.power,exact.power,'independent references disagree')
  assert.equal(desired.v.hp,Math.max(0,plan.v.hp-exact.power),'damage cap')
 }else if(desired.raw){
  const recipient=plan.role==='foe'?v:plan.allyTarget?g:u
  assertFields(forecast(b,u,selected,recipient),desired.raw,['power','mult'],'support forecast')
 }
 const p=preview(b,u,selected,t)
 assert.ok(p?.turn,'missing first-use preview')
 const html=readout(b,u,selected,t,p)
 assert.equal(JSON.stringify(b),before,'preview changed battle')
 assert.equal(p.turn.ep,0,'preview EP')
 assert.equal(p.turn.ticks,desired.ticks,'preview recovery')
 assert.equal(p.turn.skip,m.recharge?desired.first:undefined,'recharge')
 assert.equal(p.delay,delay,'preview delay')
 if(desired.wish)assert.deepEqual([p.wish?.hp,p.wish?.at],[desired.wish,50],'Wish amount and due time')
 assert.ok(act(b,selected,i),'legal commit')
 assert.equal(b.actions,1)
 assert.equal(b.cur,observer.uid,'another unit acted before inspection')
 assert.equal(b.time,delay||(desired.wish?50:1),'time to impact')
 assert.equal(u.energy,0,'EP after an exact-cost action')
 assert.equal(u.at,desired.first,'first scheduled turn')
 assert.equal(b.weather,desired.sky,'weather after action')
 assert.ok(b.events.some(e=>e.type==='cast'&&e.uid===u.uid&&e.name===move),'cast missing')
 assert.equal(b.casts.length,Number(!!desired.v.casting),'cast interrupted')
 checkChange(plan.u,u,desired.u,p,m.target==='ally'&&!plan.allyTarget)
 checkChange(plan.v,v,desired.v,p,plan.role==='foe')
 // Wish is forecast separately, then heals the occupant on tick 50.
 if(desired.wish)assert.equal(g.hp,desired.g.hp,'delayed heal')
 else checkChange(plan.g,g,desired.g,p,plan.role==='ally')
 const reserve=b.units[3]
 assert.equal(!!u.reserve,!!desired.pivot,'recall')
 assert.equal(!!reserve.reserve,!desired.pivot,'replacement')
 if(desired.pivot){
  assert.equal(p.turn.pivot?.uid,reserve.uid)
  assert.equal(reserve.i,48)
  assert.equal(reserve.at,desired.ticks)
  assert.deepEqual(reserve.stages||{},desired.sub.stages)
 }
 if(m.effect==='copy'){
  assertFields(u,desired.u,['attack','defense','spAttack','spDefense','types'],'copied form')
  assert.deepEqual(u.moves,allyCopy?g.moves:v.moves)
 }
 for(const [k,value] of Object.entries(desired.changes))assert.equal(t[k],value,'terrain '+k)
 if(m.p>0){
  assert.equal(b.report[0].damage,desired.loss,'actual HP lost')
  assert.equal(b.report[0].kos,Number(!desired.v.hp),'KO credit')
 }
 checkReadout(html,p,plan,desired,count)
}
for(const {row,first} of routes){
 const label=row.case+' · '+dex[row.id].name+' · '+row.move+' · Lv. '+first.level
 test(label,()=>{
  // Stable across manifest reordering and identical for filtered replays.
  let seed=417
  for(const c of row.case)seed=(Math.imul(seed,31)+c.charCodeAt(0))>>>0
  checkOne(first,seed)
  if(first!==row)checkOne(row,(seed+1)>>>0)
  for(const target of counters[row.move]||[])checkOne(first,seed,{target,edge:true})
  const m=rules[row.move]
  if(m.p<0||m.stages&&m.target==='ally')checkOne(first,(seed+2)>>>0,{edge:true})
  if(m.stageChance||thresholds[row.move]){
   const [chance,on,off]=thresholds[row.move]
   assert.equal(m.stageChance,chance)
   checkOne(first,on,{target:113,trigger:true})
   checkOne(first,off,{target:113,trigger:false})
  }
  // At Lv. 10 in Rain, Mewtwo attacking Ivysaur deals exactly
  // (14 × 1.21 + 41 × .46 − 22 × .50) × 1.25 × .5 = 15.5.
  // Rounding down here would spare a knockout and apply a stat drop.
  if(row.case==='150-chilling-water'){
   for(const foeHP of [16,17])checkOne(first,skies.indexOf('Rain'),{target:2,foeHP,expectedPower:16})
  }
 })
}
