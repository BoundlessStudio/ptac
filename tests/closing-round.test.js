import test from 'node:test'
import assert from 'node:assert/strict'
import {battlefield} from './field-fixture.mjs'
import {at} from '../src/boards.js'
import {moves} from '../src/rules.js'
import {beaconGuard,act,move,wait,tooLate,validTarget} from '../src/combat.js'
import {incoming,preview,orderImpact,switchOutlook} from '../src/planning.js'
import {fieldOrder,pendingAim} from '../src/orders.js'
import {finalTick,battleRounds} from '../src/objectives.js'
import {guardExercise,fieldParty} from './kanto-fixtures.mjs'
import {plan,auto} from '../src/ai.js'

test('A defender covers the hit that knocks it out, but the next attack does full damage',()=>{
 const {b,a,g,v}=battlefield({team:[25,7],enemy:[27],objective:'guard',options:{fieldLimit:2}})
 b.goal=at(b,3,4).i
 a.i=at(b,4,4).i;g.i=at(b,1,2).i;v.i=at(b,5,4).i
 a.hp=1;v.moves=['Fault line','Sludge Bomb']
 b.cur=v.uid;v.at=0;a.at=52;g.at=55
 const start=b.goalHP,m=moves['Fault line']
 const expected=Math.ceil((m.p+Math.round(v.attack*.5))/2)
 assert.equal(beaconGuard(b),a)
 const p=preview(b,v,m,b.tiles[b.goal])
 assert.equal(p.goal,expected)
 assert.equal(p.rows.find(r=>r.uid===a.uid)?.hp,0)
 assert.ok(act(b,m,b.goal))
 assert.equal(b.goalHP,start-expected)
 assert.equal(a.hp,0)
 assert.ok(!beaconGuard(b))
 assert.match(b.log.join(' '),/Pikachu halved the hit/)
 const extra=moves['Sludge Bomb']
 b.cur=v.uid;v.at=b.time;v.energy=v.cap
 const full=extra.p+Math.round(v[extra.category==='Special'?'spAttack':'attack']*.5)
 assert.equal(preview(b,v,extra,b.tiles[b.goal]).goal,full)
 assert.ok(act(b,extra,b.goal))
 assert.equal(b.goalHP,start-expected-full)
})
test('Protection is checked when a charge lands, so walking away opens the beacon',()=>{
 const {b,a,g,v}=battlefield({team:[25,7],enemy:[27],objective:'guard',options:{fieldLimit:2}})
 b.goal=at(b,3,4).i
 a.i=at(b,2,4).i;g.i=at(b,1,2).i;v.i=at(b,5,4).i
 b.casts=[{uid:v.uid,i:b.goal,name:'Fault line',at:17}]
 const start=b.goalHP,full=moves['Fault line'].p+Math.round(v.attack*.5)
 assert.equal(orderImpact(b,incoming(b)[0]).goal,Math.ceil(full/2))
 assert.ok(move(b,at(b,2,3).i))
 assert.equal(orderImpact(b,incoming(b)[0]).goal,full)
 assert.ok(wait(b))
 assert.equal(b.goalHP,start-full)
})

test('The fifth boundary resolves before tied attacks, including with a switch scheduled',()=>{
 for(const objective of ['guard','block','survive','escape']){
  const {b,a,g,v,w}=battlefield({team:[25,7,1],enemy:[27],objective,options:{fieldLimit:2}})
  b.time=480;b.round=5;b.nextRound=525;b.wave=null
  a.moves=['Sky Attack','Quick Attack','Solar Beam','Thunder Shock']
  a.at=b.time;g.at=525;w.at=526
  w.i=at(b,5,2).i;a.i=at(b,2,2).i;g.i=at(b,1,5).i
  a.energy=a.cap
  const m=moves['Sky Attack'],solar=moves['Solar Beam']
  assert.equal(finalTick(b),525)
  assert.ok(m.delay>=45&&tooLate(b,m))
  assert.equal(tooLate({...b,time:525-m.delay},m),true)
  assert.equal(tooLate({...b,time:524-m.delay},m),false)
  assert.equal(tooLate({...b,time:524,weather:'Sun'},solar),false)
  assert.ok(!validTarget(b,a,m,b.tiles[w.i]))
  assert.equal(pendingAim(b,m),undefined)
  assert.notEqual(plan(b).m?.name,'Sky Attack')
  const before=JSON.stringify(b)
  assert.equal(act(b,m,w.i),false)
  assert.equal(JSON.stringify(b),before)
  const list=fieldOrder(b,m,b.tiles[w.i])
  assert.ok(list.at(-1).finalRound)
  assert.equal(list.filter(t=>t.kind==='turn').length,1)
  const c=switchOutlook(b,v.uid)
  assert.ok(c.first>=c.remaining)
  assert.equal(c.before.length,0)
  b.casts.push({uid:w.uid,i:a.i,name:'Sky Attack',at:525})
  assert.equal(incoming(b).length,0)
  const initial=a.hp
  assert.ok(wait(b))
  assert.equal(b.end,objective==='escape'?'loss':'win')
  assert.equal(b.time,525)
  assert.equal(a.hp,initial)
  if(b.end==='win')assert.equal(battleRounds(b),5)
 }
})
test('Banner credit counts the three rounds held, while ordinary battles include the current round',()=>{
 const {b,a}=battlefield({objective:'control'})
 b.goal=a.i
 b.progress=2;b.round=3;b.nextRound=9
 wait(b)
 assert.equal(b.end,'win')
 assert.equal(battleRounds(b),3)
 assert.equal(battleRounds({...b,objective:'defeat'}),4)
 assert.equal(battleRounds({...b,objective:'defeat',round:1}),1)
})

test('Auto spends the idle opening turn on a legal switch and preserves protection',()=>{
 const c=fieldParty(483),b=guardExercise(c)
 const first=b.units[0],partner=b.units[2]
 assert.equal(beaconGuard(b),first)
 const command=plan(b)
 assert.equal(command.switch,partner.uid)
 const state=structuredClone(b)
 const preview=switchOutlook(b,partner.uid)
 assert.equal(preview.shelter,'covered')
 assert.deepEqual(b,state)
 auto(b,command)
 assert.equal(first.reserve,true)
 assert.equal(beaconGuard(b),partner)
 assert.equal(partner.at,state.time+preview.delay)
 assert.equal(b.actions,1)
 assert.equal(partner.turns,0)
 assert.deepEqual(b.bag,state.bag)
 const blocked=guardExercise(c)
 blocked.units[2].status.sleep=2;blocked.units[3].status.sleep=2
 assert.ok(!plan(blocked).switch)
})
test('Switching out Onix preserves protection only when the actual position guards the beacon',()=>{
 const {b,a,g,v,w}=battlefield({team:[95,1,7],enemy:[27],objective:'guard',options:{fieldLimit:2}})
 a.i=at(b,2,3).i;g.i=at(b,1,1).i;w.i=at(b,7,5).i
 b.goal=at(b,4,4).i
 assert.equal(beaconGuard(b),undefined)
 assert.equal(switchOutlook(b,v.uid).shelter,null)
 b.goal=at(b,1,3).i
 assert.equal(switchOutlook(b,v.uid).shelter,'covered')
})

