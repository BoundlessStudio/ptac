// Start at the same boulder puzzle, with legal current loadouts. The player's
// goal, route, last Center and time all affect the next expedition.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {restoreSave} from '../src/saves.js'
import {legalMovePool} from '../src/kanto/care.js'
import {catalogByKey,contextOf} from '../src/story.js'
import {puzzleMove} from '../src/kanto/travel.js'
import {visit,save,verify} from './kanto-path.mjs'
import {prepare} from './kanto-pregame.mjs'
import {encounter,contract,need,settle,healAtCentre} from '../src/campaign.js'
import {auto} from '../src/ai.js'
import {setOrder,swapLeads} from '../src/matchups.js'
import {invariant} from './battle-invariants.mjs'

export function entry(){
 // Keep Ember's recorded checkpoint intact. Retire only these unequipped
 // Reminder entries from its earlier learnsets in the test copy.
 const recorded=JSON.parse(readFileSync('tests/kanto-ember-current.json','utf8'))
 const removed=[]
 for(const m of recorded.c.box)if(m.legacy){
  const pool=legalMovePool(m)
  const stale=m.legacy.filter(k=>!pool.has(k))
  if(!stale.length)continue
  assert.ok(stale.every(k=>!m.moves.includes(k)),'An equipped move needs review')
  removed.push([m.id,...stale])
  m.legacy=m.legacy.filter(k=>pool.has(k))
 }
 assert.deepEqual(removed,[
  [6,'Crunch','Roar','Dragon Tail','Dragon Rush'],
  [55,'Nasty Plot','Confuse Ray','Bubble Beam','Ice Beam']
 ])
 const restored=restoreSave(recorded)
 assert.ok(restored,'The adapted boulder checkpoint must pass current save validation')
 const {c}=restored
 assert.equal(c.puzzle.id,'victory')
 assert.equal(c.puzzle.rock,6)
 assert.equal(c.lastCenter,'viridian')
 assert.equal(puzzleMove(c,'right'),'moved')
 assert.equal(puzzleMove(c,'right'),'open')
 const tips={swaps:0,lessons:0}
 const gate=contextOf(catalogByKey.gate)
 visit(c,'victory',true)
 assert.equal(need(c,contract(c,gate)),'')
 const party=c.order.slice()
 prepare(c,gate,'Standard',tips)
 const climb=(team=c)=>{
  const b=encounter(team,gate,'Standard')
  for(let turn=0;turn<500&&!b.end;turn++){
   b.events=[]
   auto(b)
  }
  invariant(b)
  settle(team,b,gate)
  verify(team)
  return b
 }
 // Today the recommendation keeps Raticate, replacing Charizard with
 // Tangela. Follow it on a separate copy of the same earned approach.
 assert.deepEqual(c.order,swapLeads(party,1,4))
 const advised=climb(structuredClone(c))
 assert.deepEqual([advised.end,advised.round],['win',2])
 // Manually put Tangela in Raticate's place for the historic loss and
 // recovery. Keep the same moves, cash, clock and trip back to Viridian.
 assert.ok(setOrder(c,swapLeads(party,0,4)))
 const initial=c.order.slice()
 const first=climb()
 assert.deepEqual([first.end,first.round],['loss',4])
 assert.deepEqual(first.units.filter(v=>v.side&&v.hp).map(v=>[v.id,v.hp]),[[75,1],[95,1]])
 assert.deepEqual([c.place,c.coins,c.day,c.hour],['viridian',4234,27,7])
 assert.deepEqual(c.order,initial)
 visit(c,'victory',true)
 assert.equal(need(c,contract(c,gate)),'')
 assert.ok(setOrder(c,swapLeads(c.order,1,2)))
 assert.deepEqual(c.order.slice(0,2).map(i=>c.box[i].id),[114,55])
 const second=climb()
 assert.deepEqual([second.end,second.round],['win',3])
 // Start the comparison in the original order with the same five levels.
 assert.ok(setOrder(c,initial))
 visit(c,c.lastCenter,true)
 healAtCentre(c)
 visit(c,'victory',true)
 prepare(c,contextOf(catalogByKey.summit),'Standard',tips)
 // This is the revised recovery route, shared by both experiments.
 assert.deepEqual(c.log.slice(0,3),[
  'Day 27 · Arrived at Victory Road.',
  'Day 27 · Arrived at Viridian City.',
  'Day 27 · The climb to Indigo cleared.'
 ])
 assert.equal(c.coins,4428)
 assert.equal(c.hour,19)
 assert.equal(c.day,27)
 assert.equal(c.seed,336168971)
 verify(c)
 return save(c)
}
