import assert from 'node:assert/strict'
import {test} from 'node:test'
import {timeline,speedDelay,active,act,unit,wait,where} from '../src/combat.js'
import {reviewPlan} from '../src/strategy.js'
import {moves} from '../src/rules.js'
import {fieldOrder} from '../src/orders.js'
import {preview,needsWarning} from '../src/planning.js'
import {battlefield,incomingBattle} from './field-fixture.mjs'

test('Flinch expires and Speed stages persist through skipped activations, even for tied turns',()=>{
 const {a,g,v,w,b}=battlefield()
 g.status={flinch:2};g.stages={speed:1};g.at=21
 a.stages={speed:1}
 v.at=21;w.at=21
 const before=structuredClone(b)
 const list=fieldOrder(b)
 assert.deepEqual(list.filter(e=>e.tick===21).map(e=>[e.kind,e.uid]),[['skip',g.uid],['turn',v.uid],['turn',w.uid]])
 assert.deepEqual(list.filter(e=>e.kind==='skip').map(e=>e.tick),[21,21+speedDelay(b,g)])
 assert.deepEqual(before,b)
 assert.ok(speedDelay(b,g)<speedDelay(b,{...g,stages:undefined}))
 const tick=21+2*speedDelay(b,g)
 assert.equal(list.find(e=>e.uid===g.uid&&e.kind==='turn').tick,tick)
 for(const turn of list.filter(e=>e.kind==='turn')){
  assert.deepEqual([active(b).uid,b.time],[turn.uid,turn.tick])
  wait(b)
 }
})
test('Damage wakes a sleeper before a charge. The first appearance and an expired fire do not',()=>{
 for(const ground of ['burn','poison','flames','lava','first','expired','rain','immune']){
  const {b,a,v}=battlefield()
  v.at=20;v.turns=ground==='first'?0:1
  v.status={sleep:2};b.nextRound=ground==='expired'?19:1000
  const tile=where(b,v);tile.kind='grass'
  if(ground==='burn'||ground==='poison')v.status[ground]=2
  else if(ground==='lava')tile.kind='lava'
  else if(ground==='rain'){tile.burn=2;b.nextRound=19;b.weather='Rain'}
  else{
   tile.burn=ground==='expired'?1:3
   if(ground==='immune')v.types=['Fire']
  }
  const hit=['burn','poison','flames','lava'].includes(ground)
  const panel=fieldOrder(b)
  assert.equal(panel.find(e=>e.uid===v.uid).kind,hit?'turn':'skip',ground)
  const m=moves['Sky Attack']
  const p=preview(b,a,m,tile)
  assert.equal(p.turn.before.includes(v.uid),hit,ground)
  for(const e of timeline(b,10)){
   assert.deepEqual([active(b).uid,b.time],[e.uid,e.tick],ground)
   wait(b)
  }
 }
})
test('The action forecast shows EP and actual recovery time for a fast hit, weather move and Leppa charge',()=>{
 for(const skill of ['Quick Attack','Sunny Day','Sky Attack','Rain Dance','Tailwind']){
  const {b,a,g,v}=battlefield()
  const m=moves[skill]
  a.moves=[skill];a.energy=m.c
  a.passive=skill==='Rain Dance'?'Swift swim':'Chlorophyll'
  a.held=skill==='Sky Attack'?'Leppa Berry':''
  if(skill==='Sky Attack')a.speed=285
  g.at=10
  v.i=a.i+1
  const t=m.effect==='weather'||m.target==='ally'?where(b,a):where(b,v)
  const old=structuredClone(b),p=preview(b,a,m,t),order=fieldOrder(b,m,t)
  assert.deepEqual(old,b)
  assert.ok(act(b,m,t.i))
  assert.equal(unit(b,a.uid).at,p.turn.ticks,skill)
  assert.equal(unit(b,a.uid).energy,p.turn.ep,skill)
  assert.equal(order.find(e=>e.uid===a.uid&&e.kind==='turn'&&e.tick>0).tick,a.at,skill)
  if(skill==='Sky Attack'){
   assert.equal(p.turn.ep,3)
   assert.equal(p.turn.ticks,speedDelay(b,a))
   assert.ok(p.turn.ticks<m.delay)
   assert.equal(b.casts[0].at,m.delay)
   assert.equal(b.casts.length,1)
  }
 }
})

test('An earlier charge can stop the launch. Resolve equal ticks in commitment order and respect a blocked push',()=>{
 for(const [tick,wall] of [[16,false],[46,false],[47,false],[16,true]]){
  const {b,a,g,v,w}=incomingBattle()
  a.moves=['Sky Attack'];a.energy=a.cap;g.at=w.at=v.at=90
  b.casts=[{uid:v.uid,name:'Hydro Pump',i:a.i,at:tick}]
  if(wall)b.tiles[a.i-1].prop='tree'
  const before=structuredClone(b)
  const p=preview(b,a,moves['Sky Attack'],where(b,v)),broken=!wall&&tick<=46
  assert.equal(!!p.turn.interruption,broken)
  assert.equal(needsWarning(p),broken)
  assert.equal(p.rows.find(row=>row.uid===v.uid).interrupted,tick>46)
  const action={i:a.i,target:v.i,m:moves['Sky Attack'],score:40}
  assert.equal(reviewPlan(b,a,action,[],true).score===-Infinity,broken)
  assert.deepEqual(b,before)
  if(broken)assert.equal(p.turn.interruption.cause,'displacement')
  assert.deepEqual(before,b)
  assert.ok(act(b,moves['Sky Attack'],v.i))
  assert.equal(b.log.some(line=>line===a.name+' lost its charge.'),broken)
  assert.equal(b.log.some(line=>line.includes('used Sky Attack.')),!broken)
 }
})
test('Charge warnings include sequential hits and consume only one projected Lum Berry',()=>{
 for(const casts of [1,2]){
  const {b,a,g,v,w}=incomingBattle()
  a.held='Lum Berry';a.moves=['Sky Attack'];a.max=a.hp=500
  g.at=w.at=v.at=90
  b.casts=[v,w].slice(0,casts).map((x,i)=>({uid:x.uid,name:'Sleep Powder',i:a.i,at:12+6*i}))
  const p=preview(b,a,moves['Sky Attack'],where(b,v))
  assert.equal(p.turn.interruption?.tick,casts===2?18:undefined)
  assert.equal(a.held,'Lum Berry')
  assert.ok(act(b,moves['Sky Attack'],v.i))
  assert.equal(b.log.some(line=>line===a.name+' lost its charge.'),casts===2)
 }
})
