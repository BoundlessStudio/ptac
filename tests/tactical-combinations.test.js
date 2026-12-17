import test from 'node:test'
import assert from 'node:assert/strict'
import {field} from './combat-fixture.mjs'
import {partnerSetup} from './partner-fixture.mjs'
import {rescueSetup} from './rescue-fixture.mjs'
import {at} from '../src/boards.js'
import {rematchTip} from '../src/matchup-ui.js'
import {price} from '../src/campaign.js'
import {invariant} from './battle-invariants.mjs'
import {plan} from '../src/ai.js'
import {ferryValue,reviewPlan,sneakDetour} from '../src/strategy.js'
import {moves} from '../src/rules.js'
import {act,active,where,validTarget,move,undo,actions,wait,itemMove,ferryPlan,routeAlarm,movement,goalHelp,captureOdds} from '../src/combat.js'
import {preview,targetPoints} from '../src/planning.js'
import {progressText,waveNote,waveBlocked,bannerState} from '../src/objectives.js'

test('Mewtwo can cross a phase threshold on its walk. Recheck range before spending EP',()=>{
 for(const burning of [false,true]){
  const {b,u,v}=field({team:[149],enemy:[150],level:27,objective:'boss',edict:'quake',fieldLimit:3})
  b.cur=v.uid
  Object.assign(u,{at:70,i:44})
  Object.assign(v,{steps:1,at:0,hp:Math.floor(v.max*.66)+1,moves:['Ice Beam','Pulse','Bulk Up','Mind Burst'],turns:1,status:{spAttackUp:2}})
  if(burning)b.tiles[48].burn=2
  const snapshot=structuredClone(b)
  const a=plan(b)
  assert.deepEqual(b,snapshot)
  assert.equal(a.i,48)
  assert.ok(move(b,a.i))
  assert.equal(active(b),v)
  assert.equal(b.weather,burning?'Sandstorm':'Clear')
  assert.equal(v.phase,burning?2:1)
  assert.equal(validTarget(b,v,moves['Ice Beam'],where(b,u)),!burning)
  assert.ok(actions(v,b).some(m=>m.name===a.m.name))
  assert.ok(validTarget(b,v,a.m,b.tiles[a.target]))
  assert.ok(preview(b,v,a.m,b.tiles[a.target]).rows.some(r=>r.uid===u.uid&&r.delta<0))
  assert.ok(act(b,a.m,a.target))
  invariant(b)
 }
})

test('Ferry can complete an escape with a passenger. Leave a dangerous landing out of the plan',()=>{
 const {b,u,g,v}=field({team:[131,25],enemy:[133],objective:'escape'})
 u.moves=['Ferry','Harden','Agility','Ice Beam']
 v.i=17;b.goal=53
 const offer=()=>ferryValue(b,u,where(b,u),b.tiles[52],b.tiles[b.goal])
 const trip=ferryPlan(b,u,b.tiles[52],g.uid)
 assert.equal(trip.landing.i,b.goal)
 assert.equal(offer()?.passenger,g.uid)
 const ally=g.i
 g.i=11;assert.equal(offer(),undefined)
 g.i=ally
 for(const i of [41,51,53,63])b.tiles[i].burn=3
 assert.equal(offer(),undefined)
 for(const i of [41,51,53,63])delete b.tiles[i].burn
 const p=preview(b,u,moves.Ferry,b.tiles[52],g.uid)
 assert.equal(p.rows.find(r=>r.uid===g.uid).landing,53)
 assert.ok(act(b,moves.Ferry,52,g.uid))
 assert.equal(b.end,'win')
 assert.equal(g.i,b.goal)
 invariant(b)
})

test('The trainer values freezing an allied crossing when Electric damage is affordable',()=>{
 const {b,u,g,v}=field({team:[131,25],enemy:[133],objective:'duel'})
 u.moves=['Ferry','Harden','Agility','Ice Beam']
 v.i=17;g.i=49;where(b,g).kind='water'
 v.moves=['Thunderbolt','Growl','Agility','Harden']
 const option={i:u.i,m:moves['Ice Beam'],target:50,score:10}
 const score=()=>reviewPlan(b,u,option,[],true).score
 v.energy=0
 const initial=score()
 v.energy=moves.Thunderbolt.c
 assert.ok(score()>initial)
 assert.ok(act(b,option.m,option.target))
 assert.equal(where(b,g).kind,'ice')
 invariant(b)
})

test('A guarded exit in deep snow can require a detour. Advance without using the last alarm',()=>{
 const {b,u,v}=field({team:[80],enemy:[121],objective:'sneak',weather:'Snow'})
 b.goal=42;b.progress=2;b.round=15;u.turns=10
 Object.assign(u,{i:33,steps:3})
 Object.assign(v,{i:41,dir:2})
 const paths=movement(b,u),goal=b.tiles[b.goal]
 const step=sneakDetour(b,u,paths,goal,new Set())
 assert.ok(paths.has(step.i))
 assert.ok(!routeAlarm(b,u,paths.get(step.i)))
 assert.equal(progressText(b),'2/3')
 assert.ok(move(b,step.i))
 assert.ok(undo(b))
 assert.ok(move(b,step.i))
 assert.ok(wait(b))
 assert.equal(b.progress,2)
 assert.equal(b.end,undefined)
})

test('Revive can target an empty landing but never an occupying Pokémon or a unit in a ball',()=>{
 const {b,u,g,v}=field({enemy:[19],fieldLimit:3})
 const revive=itemMove('Revive')
 g.hp=0
 assert.deepEqual([...targetPoints(b,u,revive)],[[g.uid,g.i]])
 const tile=g.i
 v.i=tile
 assert.equal(targetPoints(b,u,revive).size,0)
 assert.equal(act(b,revive,tile),false)
 v.i=49;g.reserve=true;g.restAt=0
 assert.equal(targetPoints(b,u,revive).size,0)
 g.reserve=false
 const p=preview(b,u,revive,b.tiles[tile])
 assert.ok(act(b,revive,tile))
 assert.equal(p.rows.find(r=>r.uid===g.uid).hp,g.hp)
 assert.equal(g.hp,Math.ceil(g.max/2))
 invariant(b)
})

test('The last ball can win or lose a capture mission. A stat drop is not a catch ailment',()=>{
 for(const seed of [7,2000]){
  const {b,u,v}=field({team:[25,4],enemy:[149],seed,wild:true,objective:'capture'})
  b.bag={'Poké Ball':1}
  const m=itemMove('Poké Ball')
  const odds=captureOdds(b,u,v,m)
  v.status.defenseDown=2
  assert.equal(captureOdds(b,u,v,m),odds)
  const state=JSON.stringify(b)
  const p=preview(b,u,m,where(b,v))
  assert.equal(JSON.stringify(b),state)
  assert.equal(p.rows[0].chance,odds)
  assert.ok(act(b,m,v.i))
  assert.equal(b.bag[m.name],0)
  assert.equal(b.end,seed===7?'loss':'win')
  assert.equal(b.captured.includes(v.uid),b.end==='win')
  if(b.end==='loss')assert.match(b.reason,/no Poké Balls left/)
  invariant(b)
 }
 const {b,u,v}=field({team:[25],enemy:[133],wild:true,objective:'capture'})
 v.hp=1;u.moves=['Tackle','Growl','Swift','Thunderbolt']
 assert.ok(preview(b,u,moves.Tackle,where(b,v)).objectiveRisk)
 assert.ok(act(b,moves.Tackle,v.i))
 assert.equal(b.end,'loss')
 assert.match(b.reason,/marked Pokémon fainted/)
})

test('Rematch advice uses real prices and open item slots. It never spends the player’s money',()=>{
 const {c,b}=partnerSetup('Helping Hand')
 b.gym=true
 c.order=[0,1,3,4,5]
 const holder=c.box[1]
 for(const reputation of [0,3]){
  c.bond.Crown=reputation
  c.bag['Sitrus Berry']=0
  holder.held=''
  c.coins=price(c,'Sitrus Berry')-1
  assert.doesNotMatch(rematchTip(c,b),/Sitrus Berry/)
  c.coins++
  const original=structuredClone(c)
  assert.match(rematchTip(c,b),/Give Pikachu a Sitrus Berry from the Poké Mart/)
  assert.deepEqual(c,original)
  c.coins=0;c.bag['Sitrus Berry']=1
  assert.match(rematchTip(c,b),/Give Pikachu a Sitrus Berry from your Bag/)
  holder.held='Magnet'
  assert.doesNotMatch(rematchTip(c,b),/Sitrus Berry/)
 }
 b.objective='capture'
 assert.match(rematchTip(c,b),/Sleep, stun or a Speed drop/)
})

test('Teleport wins an escape from outside walking range but cannot displace a defender on the exit',()=>{
 for(const guarded of [false,true]){
  const {b,u,v}=field({team:[63],enemy:[19],objective:'escape'})
  b.goal=52;v.i=guarded?b.goal:10
  u.steps=1
  u.moves=['Teleport','Calm Mind','Pulse','Dazzling Gleam']
  assert.ok(!movement(b,u).has(b.goal))
  const q=plan(b)
  assert.equal(q.m?.name,'Teleport')
  if(q.i!==u.i)assert.ok(move(b,q.i))
  assert.equal(validTarget(b,u,q.m,b.tiles[b.goal]),!guarded)
  assert.ok(act(b,q.m,q.target))
  assert.equal(b.end==='win',!guarded)
  if(guarded){
   assert.equal(v.i,b.goal)
   const t=b.tiles[b.goal],p=where(b,u)
   assert.equal(Math.abs(t.x-p.x)+Math.abs(t.z-p.z),1)
  }else assert.equal(u.i,b.goal)
  invariant(b)
 }
})

test('A trapped rescue stays at the seal until a return tile is available',()=>{
 const {b}=rescueSetup()
 for(const t of b.tiles)if(t.x<=4)t.kind='lava'
 const seal=b.rescue.seal
 const count=b.units.length
 assert.ok(move(b,at(b,7,4).i))
 assert.ok(wait(b,false))
 assert.equal(b.rescue.uid,undefined)
 assert.equal(b.goal,seal)
 assert.equal(b.units.length,count)
 assert.equal(progressText(b),'1 / 2')
 assert.ok(!b.end)
 const path=at(b,1,4)
 path.kind='grass'
 assert.ok(wait(b,false))
 assert.ok(b.rescue.uid)
 assert.equal(b.units.length,count+1)
 assert.equal(b.goal,path.i)
 invariant(b)
})

test('A partner can move to block a reinforcement and warp onto an unclaimed banner',()=>{
 for(const objective of ['survive','control']){
  const {b,u,v}=field({team:[63],enemy:[19],objective})
  if(objective==='control')b.goal=50
  v.i=10
  u.moves=['Teleport','Calm Mind','Pulse','Dazzling Gleam']
  u.steps=1
  b.wave={id:25,i:47,round:2,level:15}
  assert.ok(!waveBlocked(b))
  const before=structuredClone(b),q=plan(b)
  assert.deepEqual(before,b)
  if(q.i!==u.i)assert.ok(move(b,q.i))
  if(objective==='survive'){
   assert.equal(q.i,47)
   assert.ok(waveBlocked(b))
   assert.ok(undo(b))
   assert.ok(!waveBlocked(b))
  }else{
   assert.equal(q.m?.name,'Teleport')
   assert.ok(!bannerState(b).held)
   assert.ok(act(b,q.m,q.target))
   assert.ok(bannerState(b).held)
  }
  invariant(b)
 }
})

test('Unknown targeting modes fail without spending an action or EP',()=>{
 const {b,u,v}=field()
 assert.equal(progressText({...b,objective:'duel'}),'')
 const m={...moves[u.moves[0]],target:'unrecognized'}
 const before=structuredClone(b)
 assert.equal(validTarget(b,u,m,where(b,v)),false)
 assert.equal(preview(b,u,m,where(b,v)),undefined)
 assert.equal(act(b,m,v.i),false)
 assert.deepEqual(before,b)
})

test('Reinforcement and mission hints follow live conditions',()=>{
 const {b,v}=field({fieldLimit:3,enemy:[19],objective:'defeat'})
 assert.ok(goalHelp(b))
 assert.equal(progressText(b),'1 left')
 assert.equal(waveNote(b),'')
 b.wave={id:25,i:32,round:b.round+1}
 assert.match(waveNote(b),/Pikachu arriving/)
 b.tiles[32].prop='wall'
 assert.match(waveNote(b),/blocked/)
 b.tiles[32].duration=1
 assert.match(waveNote(b),/arriving/)
 b.fieldLimit=1
 assert.match(waveNote(b),/line full/)
 v.hp=0
 assert.equal(progressText(b),'0 left')
})
