import {contextOf,catalogByKey} from '../src/story.js'
import {gymPlan} from '../src/move-reminder.js'
import {test} from 'node:test'
import assert from 'node:assert/strict'
import {fieldParty} from './kanto-fixtures.mjs'
import {save,verify,clear} from './kanto-path.mjs'
import {party,encounter,settle,healAtCentre,prepareExpedition,revealExpedition,expedition} from '../src/campaign.js'
import {active,unit,switchPlan,reserves,medicinePlan,useReserveMedicine} from '../src/combat.js'
import {restoreSave} from '../src/saves.js'
import {auto} from '../src/ai.js'
import {gymAdvice,rematchTip} from '../src/matchup-ui.js'
import {invariant} from './battle-invariants.mjs'
import {health,derive} from '../src/roster.js'
const clean=o=>JSON.parse(JSON.stringify(o))
function arrange(depleted){
 const c=fieldParty(779,[25,6,1,16,19,54],9),lead=party(c)[0],reserve=party(c).at(-1)
 lead.condition=.6;lead.fieldAilments={poison:2}
 Object.assign(reserve,depleted)
 const draft=prepareExpedition(c)
 revealExpedition(c,draft)
 const ctx={expedition:expedition(c)},b=encounter(c,ctx)
 for(let i=0;active(b).side&&i<10;i++)auto(b)
 const target=b.units.find(u=>!u.side&&u.index===5)
 assert.equal(target.reserve,true)
 assert.ok(!target.deployed)
 verify(c,b,ctx);invariant(b)
 return {b,c,ctx,target,reserve}
}
for(const [name,before] of [['Revive',{condition:0}],['Potion',{condition:.33}],['Full Restore',{condition:.42,fieldAilments:{burn:3}}]]){
 test('Off-field '+name+' survives a reload and carries into the next encounter without deploying',()=>{
  const {c,b,ctx,target}=arrange(before)
  const count=c.bag[name]
  if(!target.hp)assert.ok(!reserves(b,active(b)).includes(target))
  const expected=medicinePlan(b,target.uid,name)
  assert.ok(expected)
  assert.equal(useReserveMedicine(b,target.uid,name),true)
  assert.equal(b.bag[name],count-1)
  assert.equal(target.hp,expected.hp)
  assert.ok(!target.deployed)
  const restored=restoreSave(clean(save(c,b,ctx)))
  assert.ok(restored)
  assert.equal(unit(restored.b,target.uid).hp,expected.hp)
  const team=party(restored.c)
  restored.b.end='win'
  settle(restored.c,restored.b,restored.ctx)
  assert.equal(restored.c.bag[name],count-1)
  assert.equal(team[5].condition,expected.hp/target.max)
  assert.ok(!team[5].fieldAilments)
  const outing=prepareExpedition(restored.c)
  const next=encounter(restored.c,{expedition:outing})
  assert.equal(next.units.find(u=>!u.side&&u.index===5).hp,health(team[5]))
  verify(restored.c)
 })
}
test('Leaving a fainted partner in reserve does not create a field position or free recovery',()=>{
 const {c,b,ctx,target}=arrange({condition:0})
 assert.ok(!target.deployed&&!target.hp&&target.reserve)
 assert.equal(switchPlan(b,active(b),target),undefined)
 b.end='win';settle(c,b,ctx)
 assert.equal(party(c)[5].condition,0)
 const before=c.bag.Revive
 assert.ok(healAtCentre(c)>0)
 assert.equal(c.bag.Revive,before)
 assert.equal(health(party(c)[5]),derive(party(c)[5]).max)
})
test('Blaine and Surge offer advice for current moves, learnable moves and missing counters',()=>{
 const c=fieldParty(55,[19,16,25],5)
 assert.match(gymAdvice(c,2),/Diglett/)
 assert.match(gymAdvice(c,6),/Cerulean/)
 const ready=fieldParty(55,[55,3],42)
 assert.match(gymAdvice(ready,6),/Move Reminder/)
 assert.match(gymAdvice(ready,2),/Bulldoze/)
 party(ready)[0].moves[2]='Rain Dance'
 assert.match(gymAdvice(ready,6),/has Rain Dance/)
 party(ready)[0].condition=0
 assert.match(gymAdvice(ready,6),/Cerulean/)
})

test('The Gym reminder can act on the weather or area-control advice without replacing a move in the background',()=>{
 const c=fieldParty(65,[55,3,7,50],42)
 for(const [gymId,name] of [[2,'Bulldoze'],[6,'Rain Dance']]){
  const d={gymId,order:c.order.slice(),draft:new Map()}
  const before=structuredClone(c)
  const plan=gymPlan(c,d)
  assert.equal(plan.move.name,name)
  assert.match(plan.purpose,gymId===2?/Lower the Speed of Pokémon beside you.*allies out of the ring/:/Rain/)
  assert.equal(plan.m,c.box[plan.index])
  assert.deepEqual(c,before)
  d.draft.set(plan.index,{...plan.m,moves:[name,...plan.m.moves.slice(1)]})
  assert.equal(gymPlan(c,d),undefined)
  assert.deepEqual(c,before)
 }
 assert.equal(gymPlan(c,{gymId:0}),undefined)
})

test('Surge · distinguish free ranged coverage from a safer Ground lead and keep both routes actionable',()=>{
 const c=fieldParty(501,[7,16,69],7)
 const first=c.order[0],m=c.box[first]
 const d={gymId:2,order:c.order.slice(),draft:new Map()}
 const before=structuredClone(c)
 assert.match(gymAdvice(c,2),/free Move Reminder.*Squirtle Mud Shot.*three tiles/)
 const plan=gymPlan(c,d)
 assert.equal(plan.move.name,'Mud Shot')
 assert.equal(plan.index,first)
 assert.match(plan.purpose,/three tiles/)
 d.draft.set(first,{...m,moves:['Mud Shot',...m.moves.slice(1)]})
 assert.equal(gymPlan(c,d),undefined)
 assert.deepEqual(c,before)
 m.condition=0
 assert.match(gymAdvice(c,2),/Diglett/)
 assert.equal(gymPlan(c,{...d,draft:new Map()}),undefined)
 delete m.condition
 m.moves[1]='Mud Shot'
 assert.match(gymAdvice(c,2),/Squirtle has Mud Shot/)
 clear(c,'coach2')
 const b=encounter(c,contextOf(catalogByKey.gym2))
 assert.equal(b.id,42)
 const tip=rematchTip(c,b)
 assert.match(tip,/Diglett is immune to Electric moves/)
 assert.match(tip,/win or Run/)
 assert.match(tip,/findCounter/)
 assert.match(tip,/regroup/)
})
