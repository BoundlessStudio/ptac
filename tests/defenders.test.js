import assert from 'node:assert/strict'
import test from 'node:test'
import {battle,act,active,beaconGuard,protectsBeacon,where,movement,wait,move,undo,footprint,alive,routeAlarm,switchPokemon} from '../src/combat.js'
import {at,dist,valid} from '../src/boards.js'
import {preview,routeInfo,switchOutlook} from '../src/planning.js'
import {moves} from '../src/rules.js'
import {battlefield} from './field-fixture.mjs'
import {plan,auto} from '../src/ai.js'

test('All 40 boards start campaign beacon battles with legal protection, including Onix',()=>{
 for(const lead of [25,95])for(let map=0;map<40;map++){
  const b=battle({map,objective:'guard',team:[lead,4,7,1],level:22,fieldLimit:2})
  const guard=beaconGuard(b),goal=b.tiles[b.goal]
  assert.ok(guard,b.name)
  assert.ok(footprint(b,guard).some(p=>dist(p,goal)===1))
  assert.ok(where(b,guard).x<=3)
  const occupied=new Set([goal.i])
  for(const u of alive(b))for(const p of footprint(b,u)){
   assert.ok(valid(p)&&!occupied.has(p.i),b.name+' '+u.name+' '+p.i)
   occupied.add(p.i)
  }
 }
})
function beaconBattle(){
 const {b,a,g,v}=battlefield({team:[25,7],enemy:[20],objective:'guard',options:{fieldLimit:2}})
 b.goal=at(b,3,4).i
 a.i=at(b,2,4).i;g.i=at(b,1,2).i;v.i=at(b,4,4).i
 v.moves[0]='Tackle'
 return {b,a,g,v}
}
test('A forecast, a step away, Undo and the next real attack agree on beacon protection',()=>{
 for(const leave of [false,true]){
  const {b,a,g,v}=beaconBattle()
  const tile=at(b,2,3)
  assert.equal(beaconGuard(b),a)
  assert.equal(routeInfo(b,a,tile,movement(b,a).get(tile.i)).shelter,'open')
  assert.ok(move(b,tile.i))
  assert.equal(beaconGuard(b),undefined)
  if(!leave){assert.ok(undo(b));assert.equal(beaconGuard(b),a)}
  b.cur=v.uid;v.at=0;a.at=20;g.at=24
  const expected=moves.Tackle.p+Math.round(v.attack*.5)
  const incoming=preview(b,v,moves.Tackle,b.tiles[b.goal])
  assert.equal(incoming.goal,leave?expected:Math.ceil(expected/2))
  const start=b.goalHP
  assert.ok(act(b,moves.Tackle,b.goal))
  assert.equal(b.goalHP,start-incoming.goal)
 }
})
test('A second partner retains cover. Fainted Pokémon, guests and stored partners never count',()=>{
 const {b,a,g}=beaconBattle()
 g.i=at(b,3,3).i
 const tile=at(b,2,3)
 assert.equal(routeInfo(b,a,tile,movement(b,a).get(tile.i)).shelter,null)
 assert.ok(move(b,tile.i))
 assert.equal(beaconGuard(b),g)
 for(const override of [{reserve:true},{side:1},{npc:true},{hp:0},{wisp:true},{escort:true}])assert.equal(protectsBeacon(b,{...g,...override}),false)
 assert.ok(undo(b))
 a.i=tile.i;g.i=at(b,1,2).i
 const near=at(b,2,4)
 assert.equal(routeInfo(b,a,near,movement(b,a).get(near.i)).shelter,'covered')
})
function infiltration(){
 const {b,a,g,v,w}=battlefield({team:[25,1,7],enemy:[20],objective:'sneak',options:{fieldLimit:2}})
 b.progress=2;b.goal=at(b,9,5).i
 a.i=at(b,3,3).i;w.i=at(b,5,3).i
 w.dir=2;g.at=17;w.at=80
 return {b,a,g,v,w}
}
test('A real switch evades the last alarm. The incoming partner is warned and still needs to break sight',()=>{
 const {b,a,g,v,w}=infiltration()
 assert.ok(routeAlarm(b,a,[a.i]))
 const before=structuredClone(b),p=switchOutlook(b,v.uid)
 assert.ok(p.avoidsAlarm&&p.exposed)
 assert.deepEqual(b,before)
 assert.ok(switchPokemon(b,v.uid))
 assert.equal(b.end,undefined);assert.equal(active(b),g)
 assert.equal(b.progress,2)
 assert.equal(v.i,a.i)
 assert.ok(!routeAlarm(b,a,[a.i])&&routeAlarm(b,v,[v.i]))
 assert.equal(v.at,p.delay)
 assert.ok(wait(b));assert.equal(active(b),v)
 assert.ok(wait(b));assert.equal(b.end,'loss');assert.equal(b.progress,3)
})
test('Guest and fainted Pokémon cannot lose a stealth mission. A hidden switch can stay unseen',()=>{
 const {b,a,v}=infiltration()
 for(const override of [{npc:true},{wisp:true},{hp:0},{reserve:true},{escort:true}])assert.equal(routeAlarm(b,{...a,...override},[a.i]),false)
 v.status.veil=1
 const p=switchOutlook(b,v.uid)
 assert.equal(p.exposed,false);assert.equal(p.avoidsAlarm,true)
 a.npc=true
 assert.ok(wait(b));assert.equal(b.progress,2);assert.equal(b.end,undefined)
})
test('When pinned in sight, the planner can use an immediate stun instead of ringing the final alarm',()=>{
 const {b,a,w}=infiltration()
 a.steps=0;a.moves=['Thunder Wave']
 const choice=plan(b)
 assert.equal(choice.m?.name,'Thunder Wave')
 auto(b,choice)
 assert.equal(b.progress,2);assert.ok(w.status.stun)
})
test('A cornered Pokémon can spend a turn switching if a partner has an unseen route out',()=>{
 const {b,a,v}=infiltration()
 a.steps=0;a.energy=0;a.i=at(b,2,3).i
 const choice=plan(b)
 assert.equal(choice.switch,v.uid)
 auto(b,choice)
 assert.equal(b.progress,2);assert.ok(a.reserve)
})

