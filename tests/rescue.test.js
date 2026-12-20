import assert from 'node:assert/strict'
import test from 'node:test'
import {active,move,wait,act,undo,rally,atSeal,where,escortPlan,travelerGuard,forecast,goalTitle,goalHelp,movement,alive} from '../src/combat.js'
import {victoryDetail,escorting,travelPartner,shieldTiles,canRally} from '../src/objectives.js'
import {storyline,requests} from '../src/story.js'
import {at} from '../src/boards.js'
import {validSave,restoreSave} from '../src/saves.js'
import {settle} from '../src/campaign.js'
import {routeInfo} from '../src/planning.js'
import {moves} from '../src/rules.js'
import {rescueSetup} from './rescue-fixture.mjs'
const roundtrip=d=>restoreSave(JSON.parse(JSON.stringify(d)))
function free(d){
 const {b}=d
 assert.ok(move(b,at(b,7,4).i))
 assert.ok(wait(b,false))
 assert.ok(!b.end)
 assert.ok(b.rescue.uid)
 assert.equal(b.cur,2)
 return travelPartner(b)
}
test('All Kanto rescues and escorts feature individual Pokémon in the briefing',()=>{
 const all=[...storyline,...requests]
 for(const kind of ['rescue','escort']){
  const quests=all.filter(q=>q.objective===kind)
  assert.equal(quests.length,kind==='rescue'?10:6)
  for(const q of quests){
   assert.ok(q.traveler)
   assert.match(goalTitle(q),kind==='escort'?/Guide /:/Free /)
   if(kind==='rescue')assert.match(goalHelp(q),/marked Poké Ball.*blue flag/)
   else assert.match(goalTitle(q),/to the flag/)
  }
 }
})
test('The seal keeps Undo until the turn is committed. The released Pokémon travels with the party',()=>{
 const d=rescueSetup(),{b}=d
 const t=at(b,7,4),p=active(b),seal=b.goal
 assert.ok(validSave(d))
 assert.equal(goalTitle(b),'Free Clefairy')
 assert.ok(routeInfo(b,p,t,movement(b,p).get(t.i)).seal)
 assert.ok(move(b,t.i))
 assert.ok(atSeal(b,p))
 assert.equal(b.goal,seal)
 assert.ok(!b.end&&!travelPartner(b))
 const partial=roundtrip(d)
 assert.equal(partial.b.rescue.uid,undefined)
 assert.equal(undo(partial.b),true)
 assert.equal(undo(b),true)
 assert.equal(atSeal(b,p),false)
 const v=free(d)
 assert.equal(v.id,35)
 assert.ok(v.npc&&v.escort&&!v.wild)
 assert.equal(v.status.guard,1)
 assert.equal(v.i,seal)
 assert.equal(undo(b),false)
 assert.equal(goalTitle(b),'Protect Clefairy until it reaches the blue flag')
 assert.ok(escorting(b)&&b.tiles[b.goal].x<=3)
 assert.equal(travelerGuard(b),p)
 assert.ok(b.events.some(e=>e.type==='arrive'&&e.uid===v.uid))
 assert.ok(b.events.some(e=>e.text==='Clefairy is free!'))
 assert.ok(shieldTiles(b).every(t=>!alive(b).some(q=>q.i===t.i)))
 assert.equal(b.units.filter(q=>q.escort).length,1)
 assert.ok(escortPlan(b).path.length)
 assert.ok(validSave(d))
 const loaded=roundtrip(d)
 assert.deepEqual(loaded.b.rescue,b.rescue)
 assert.equal(goalTitle(loaded.b),'Protect Clefairy until it reaches the blue flag')
 assert.match(b.log.at(-1),/Free Clefairy\.$/)
 assert.deepEqual(loaded.b.log,b.log,'Opening instructions must not change retroactively')
 assert.deepEqual(roundtrip(loaded).b.log,b.log)
 assert.equal(travelPartner(loaded.b).i,v.i)
 assert.equal(loaded.b.goal,b.goal)
 assert.ok(!canRally(b))
})
test('A real adjacent partner reduces move damage, including an attack that knocks it out',()=>{
 const d=rescueSetup(),{b}=d,v=free(d)
 const [lead]=b.units,opponent=b.units.find(q=>q.side)
 delete v.status.guard
 opponent.i=at(b,9,4).i
 const note=[]
 const withHelp=forecast(b,opponent,moves.Surf,v,where(b,opponent),null,note).power
 assert.ok(note.includes('Protected by a partner −35%'))
 lead.i=at(b,1,3).i
 const alone=forecast(b,opponent,moves.Surf,v).power
 assert.ok(alone>withHelp)
 lead.i=at(b,7,4).i
 lead.hp=1
 b.cur=opponent.uid;opponent.moves[0]='Surf'
 const hp=v.hp
 assert.ok(act(b,moves.Surf,v.i))
 assert.equal(lead.hp,0)
 assert.equal(hp-v.hp,withHelp)
})
test('A quiet return can be escorted in one command, counts as seen and pays only once',()=>{
 const d=rescueSetup({clear:true}),{b,c,ctx}=d
 const original=c.box.length
 free(d)
 assert.ok(canRally(b))
 assert.ok(rally(b))
 assert.equal(b.end,'win')
 assert.equal(travelPartner(b).i,b.goal)
 assert.match(victoryDetail(b),/Clefairy brought home/)
 const prize=settle(c,b,ctx)
 const coins=c.coins
 assert.equal(settle(c,b,ctx),prize)
 assert.equal(c.coins,coins)
 assert.ok(c.seen.includes(35))
 assert.ok(!c.caught.includes(35)&&c.box.length===original)
 assert.equal(c.done.length,5)
 assert.ok(validSave(d))
})
test('No accidental win after the guest faints. Reject corrupt return state, including a missing seal',()=>{
 const d=rescueSetup(),{b}=d,v=free(d)
 assert.equal(validSave({...d,ctx:{main:0}}),false)
 for(const change of [{uid:1},{uid:undefined},{seal:b.goal},{id:1},{id:201}]){
  const data=structuredClone(d)
  Object.assign(data.b.rescue,change)
  assert.ok(!validSave(data))
 }
 v.hp=0
 wait(b)
 assert.equal(b.end,'loss')
 assert.match(b.reason,/Clefairy fainted/)
 const damaged=rescueSetup()
 delete damaged.b.rescue
 assert.equal(roundtrip(damaged),null)
})
test('Pidgey can reach its trainer even with a gap wider than a single flight',()=>{
 const {b}=rescueSetup()
 b.rescue.id=16
 b.goal=b.rescue.seal=43
 for(const i of [37,38,39])b.tiles[i].kind='void'
 b.units.forEach(v=>{if(v.side){v.hp=0;delete v.reserve;delete v.restAt}})
 const leader=b.units[0]
 leader.i=42;leader.at=b.time;b.cur=leader.uid
 assert.equal(atSeal(b,leader),true)
 wait(b)
 const v=travelPartner(b)
 assert.ok(v)
 v.i=40;v.steps=3;b.goal=34
 // The shortest line includes three consecutive voids. Pidgey needs
 // four steps to land on the far bank, but only has three.
 assert.deepEqual([37,38,39].map(i=>b.tiles[i].kind),['void','void','void'])
 for(let i=0;v.i!==b.goal&&i<8;i++){
  const route=escortPlan(b)
  assert.ok(route.path.length)
  assert.deepEqual(movement(b,v).get(route.i),route.path)
  assert.notEqual(b.tiles[route.i].kind,'void')
  v.i=route.i
 }
 assert.equal(v.i,b.goal)
})

