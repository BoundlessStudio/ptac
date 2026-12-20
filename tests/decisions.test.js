import {test} from 'node:test'
import assert from 'node:assert/strict'
import {at} from '../src/boards.js'
import {moves,weatherShift,dangerousWeather} from '../src/rules.js'
import {act,movement,restTicks,switchPlan} from '../src/combat.js'
import {stepReading,stepReport} from '../src/step-guide.js'
import {readMoves,comparisonLine,stopsCharge} from '../src/move-reading.js'
import {guideText} from '../src/battle-moves.js'
import {preview,switchOutlook} from '../src/planning.js'
import {reviewSwitch} from '../src/switch.js'
import {lowEnergy,readyToStop,threeThreats} from './decisions-fixture.mjs'

test('The earliest stoppable charge has priority over a closer target, with user and capture choices respected',()=>{
 const {b,a,v,w}=readyToStop(),before=structuredClone(b)
 const read=readMoves(b)
 assert.equal(read.v.uid,v.uid)
 assert.equal(read.charging.name,'Solar Beam')
 assert.equal(readMoves(b,w.uid).v.uid,w.uid)
 assert.equal(readMoves({...b,objective:'capture',mark:w.uid}).v.uid,w.uid)
 assert.equal(readMoves(b,undefined,false).v.uid,v.uid)
 assert.deepEqual(b,before)
 for(const [i,row] of read.rows.entries()){
  if(i>=2){assert.equal(stopsCharge(read,row),false);continue}
  assert.equal(stopsCharge(read,row),true)
  assert.match(comparisonLine(read,i),/Stops Solar Beam/)
  const copy=structuredClone(b)
  assert.ok(act(copy,row.m,row.aim))
  assert.deepEqual(copy.casts.map(c=>c.uid),[w.uid])
  assert.equal(copy.casts[0].at-copy.time,33)
 }
 a.energy=0
 assert.equal(readMoves(b).v.uid,w.uid)
})

test('Interrupt prompts reject friendly fire, immunity, cover, no EP, late impacts and endangered catches',()=>{
 for(const kind of ['water','ground','wall','EP','delay','shiny','capture']){
  const {b,a,v,w,g}=readyToStop()
  a.moves=['Thunder Shock']
  if(kind==='water'){
   g.i=at(b,5,4).i
   for(const t of [a.i,v.i,g.i,at(b,4,3).i])b.tiles[t].kind='water'
  }else if(kind==='ground')v.types=['Ground']
  else if(kind==='wall')b.tiles[at(b,4,3).i].prop='wall'
  else if(kind==='EP')a.energy=0
  else if(kind==='delay'){a.moves=['Solar Beam'];v.hp=1;b.casts[0].at=55}
  else if(kind==='shiny'){v.wild=true;v.luminous=true;v.hp=1}
  else{b.objective='capture';v.hp=1;b.mark=v.uid;v.wild=true}
  const read=readMoves(b,v.uid),row=read.rows[0]
  assert.ok(!stopsCharge(read,row),kind)
  assert.doesNotMatch(comparisonLine(read,0),/Stops /,kind)
  if(kind!=='capture')assert.equal(readMoves(b).v.uid,w.uid,kind)
 }
})

test('Damage forecasts name every currently reachable foe without counting spent or recharging enemies',()=>{
 const {b,a,t,rivals}=threeThreats()
 const path=movement(b,a).get(t.i),before=structuredClone(b)
 const info=stepReading(b,t,path)
 assert.deepEqual(info.threatUids,rivals.map(q=>q.uid))
 assert.match(stepReport(info,'F4',1),/Blastoise, Raticate, Charizard can hit you/)
 assert.deepEqual(before,b)
 rivals[0].energy=0;rivals[2].status.recharge=1
 assert.deepEqual(stepReading(b,t,path).threats,['Raticate'])
})

test('Low EP help and the switch prompt describe real legal choices, precise delays and reserve recovery',()=>{
 const {b,a,reserve,first,next}=lowEnergy()
 const before=structuredClone(b)
 const p=switchOutlook(b,reserve.uid)
 assert.deepEqual(p.before.map(q=>q.tick),[8,11])
 let body
 reviewSwitch({b,page:'switch',dialog:(_id,_question,html)=>{body=html}},reserve.uid)
 assert.ok(body.includes(first.name+' +8 → '+next.name+' +11'))
 assert.ok(body.includes('First EP at +'+restTicks))
 assert.match(guideText(b,a,moves['Solar Beam']),/switch to recover/)
 assert.deepEqual(before,b)
 for(const reason of ['movement','charge','fainted']){
  a.moved=reason==='movement'
  b.casts=reason==='charge'?[{uid:a.uid,name:'Solar Beam',i:first.i,at:25}]:[]
  reserve.hp=reason==='fainted'?0:reserve.max
  assert.notEqual(switchPlan(b,a,reserve)?.reason,'')
  const why=guideText(b,a,moves['Solar Beam'])
  assert.match(why,/Use End Turn/)
  assert.doesNotMatch(why,/switch to recover/)
 }
})

test('Every weather move previews the actual change and dangerous conditions are called out',()=>{
 for(const m of Object.values(moves).filter(m=>m.effect==='weather')){
  const {b,a}=readyToStop()
  a.moves=[m.name]
  const before=structuredClone(b),p=preview(b,a,m,b.tiles[a.i])
  assert.equal(p.weather,m.arg)
  assert.ok(weatherShift[m.arg])
  assert.deepEqual(b,before)
  assert.ok(act(b,m,a.i))
  assert.equal(b.weather,p.weather)
  assert.equal(dangerousWeather(b.weather),['Thunder','Sandstorm'].includes(m.arg))
 }
})
