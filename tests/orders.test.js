import assert from 'node:assert/strict'
import test from 'node:test'
import {moves} from '../src/rules.js'
import {at} from '../src/boards.js'
import {act,wait,projectCharge,unit,movement} from '../src/combat.js'
import {preview,incoming,orderImpact,routeInfo} from '../src/planning.js'
import {counter,fieldOrder} from '../src/orders.js'
import {incomingBattle} from './field-fixture.mjs'

test('the timeline lists all charges, the next round and siblings in actual initiative order',()=>{
 const {b,a,g,v,w}=incomingBattle()
 b.nextRound=45;w.at=45
 const copy=structuredClone(b)
 const q=fieldOrder(b)
 assert.deepEqual(q.slice(0,6).map(e=>e.kind),['turn','turn','impact','round','impact','turn'])
 assert.deepEqual(q.slice(0,6).map(e=>e.tick),[0,12,16,45,45,45])
 assert.equal(q[0].uid,a.uid)
 assert.equal(q[2].order.uid,v.uid)
 assert.ok(q[2].hits.some(h=>h.uid===a.uid&&h.damage>0))
 assert.equal(q[4].hits.find(h=>h.uid===g.uid).damage,0)
 assert.deepEqual(copy,b)
})
test('a suggested counter interrupts immediately and leaves the other charge intact',()=>{
 const {b,a,v,w}=incomingBattle()
 a.moves[0]='Feint'
 const answer=counter(b,v.uid)
 assert.ok(answer)
 assert.equal(answer.m.name,'Feint')
 assert.equal(answer.i,v.i)
 assert.equal(counter(b,w.uid),undefined)
 assert.ok(act(b,answer.m,answer.i))
 assert.deepEqual(b.casts.map(c=>c.uid),[w.uid])
 assert.equal(b.time,12)
})
test('never suggest a delayed, immune, unavailable or friendly-fire interrupt',()=>{
 const {b,a,v,g}=incomingBattle()
 a.moves=['Thunder'];a.passive='Technician';delete a.inherited
 assert.equal(counter(b,v.uid),undefined)
 a.moves=['Thunder Wave'];a.energy=0
 assert.equal(counter(b,v.uid),undefined)
 a.energy=a.cap;v.types=['Ground']
 assert.equal(counter(b,v.uid),undefined)
 a.moves=['Thunder Shock'];a.passive='Static';v.types=['Water']
 b.tiles[v.i].kind=b.tiles[g.i].kind='water';g.i=at(b,5,4).i;b.tiles[g.i].kind='water'
 g.types=['Water']
 assert.ok(preview(b,a,moves['Thunder Shock'],b.tiles[v.i]).risks.includes(g.uid))
 assert.equal(counter(b,v.uid),undefined)
})
test('guarding and a pending charge at zero EP agree with an actual queued impact',()=>{
 const {b,a,g,v}=incomingBattle()
 g.at=42;v.energy=0
 b.casts[0].momentum=true
 const expected=structuredClone(b)
 expected.units[0].status.guard=1
 const future=projectCharge(expected,expected.casts[0])
 assert.ok(wait(b))
 assert.equal(b.time,42)
 assert.equal(a.hp,unit(future.after,a.uid).hp)
 assert.equal(a.i,unit(future.after,a.uid).i)
})
test('lightning and charged moves only warn units that suffer actual effects',()=>{
 for(const [type,passive,hp,ep] of [['Ground','',0,0],['Normal','Volt Absorb',0,0],['Fire','',12,0]]){
  const {b,a}=incomingBattle()
  b.casts=[];b.weather='Thunder'
  Object.assign(a,{types:[type],passive,energy:1})
  const t=at(b,4,3)
  b.lightning=t.i
  const path=movement(b,a).get(t.i)
  assert.ok(path)
  const route=routeInfo(b,a,t,path)
  assert.equal(route.danger.length,Number(hp>0))
  a.i=t.i
  const p=orderImpact(b,incoming(b)[0]).hits.find(h=>h.uid===a.uid)
  assert.equal(p.damage,hp);assert.equal(p.energy,ep)
  const old=a.hp
  b.nextRound=5;wait(b,true)
  assert.equal(old-a.hp,hp);assert.equal(a.energy,1+ep)
 }
 const {b,a,v}=incomingBattle(),t=at(b,4,3)
 a.types=['Ground'];a.passive=''
 b.casts=[{uid:v.uid,name:'Thunder',at:24,i:t.i}]
 assert.equal(routeInfo(b,a,t,movement(b,a).get(t.i)).danger.length,0)
})

