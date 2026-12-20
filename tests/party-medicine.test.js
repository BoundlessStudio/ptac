import test from 'node:test'
import assert from 'node:assert/strict'
import {active,alive,wait,unit,withReplacementChoice,sendReplacement,medicinePlan,useReserveMedicine,reviveTarget,restTicks,routeAlarm,act,itemMove} from '../src/combat.js'
import {lineup} from './pokeball-fixture.mjs'
import {validSave,restoreSave} from '../src/saves.js'
import {at} from '../src/boards.js'
const front=b=>alive(b).filter(v=>!v.side).map(v=>v.uid)
function substitute(){
 const d=lineup(),{b}=d
 withReplacementChoice(b,()=>wait(b,false))
 assert.ok(sendReplacement(b,4))
 assert.equal(b.cur,2)
 return d
}
test('Revive targets a replaced partner directly and never takes the substitute’s tile',()=>{
 const d=substitute(),{b}=d
 const v=unit(b,1),actor=active(b),cell=b.tiles[v.i],incoming=unit(b,4)
 assert.equal(incoming.i,v.i)
 assert.equal(reviveTarget(b,actor,cell),undefined)
 const original=structuredClone(b)
 const p=medicinePlan(b,v.uid,'Revive')
 assert.equal(p.hp,Math.ceil(v.max/2))
 assert.equal(p.alarm,false)
 assert.deepEqual(b,original)
 b.events=[]
 assert.ok(useReserveMedicine(b,v.uid,'Revive'))
 assert.equal(b.actions,2)
 assert.equal(b.bag.Revive,original.bag.Revive-1)
 assert.equal(actor.at,original.time+p.ticks)
 assert.equal(v.hp,p.hp)
 assert.equal(v.reserve,true)
 assert.equal(v.replaced,undefined)
 assert.equal(v.restAt,original.time+Math.floor((b.time-original.time)/restTicks)*restTicks)
 assert.deepEqual(front(b),[2,4])
 assert.equal(unit(b,4).i,cell.i)
 assert.ok(b.events.some(e=>e.type==='cast'&&e.i===actor.i&&e.to===actor.i&&e.name==='Revive'))
 assert.ok(!b.events.some(e=>['arrive','hp'].includes(e.type)&&e.uid===v.uid))
 assert.ok(validSave(d))
 const save=restoreSave(JSON.parse(JSON.stringify(d)))
 assert.deepEqual(front(save.b),[2,4])
 assert.equal(unit(save.b,1).hp,p.hp)
 assert.equal(unit(save.b,1).reserve,true)
})
test('Reserve medicine previews actual immediate gains, preserves rest progress and ends one turn',()=>{
 for(const key of ['Potion','Full Restore','Ether']){
  const {b}=lineup(),v=unit(b,3),u=active(b)
  b.casts=[];u.hp=u.max
  v.hp=10;v.status={burn:3,snare:1,power:2};v.energy=0
  b.time=u.at=13
  // A partner gets the next turn at tick 25, one tick after rest.
  unit(b,2).at=25
  const prev=structuredClone(b),plan=medicinePlan(b,v.uid,key)
  assert.deepEqual(b,prev)
  assert.ok(useReserveMedicine(b,v.uid,key))
  assert.equal(v.hp,key==='Full Restore'?v.max:key==='Potion'?42:10)
  assert.equal(v.hp,plan.hp)
  assert.equal(plan.energy,key==='Ether'?5:0)
  assert.equal(v.energy,plan.energy+1)
  assert.equal(v.restAt,24)
  assert.deepEqual(plan.cleared,key==='Potion'?[]:['burn','snare'])
  assert.deepEqual(v.status,key==='Potion'?{burn:3,snare:1,power:2}:{power:2})
  assert.equal(b.actions,prev.actions+1)
  assert.equal(u.at,13+plan.ticks)
  assert.equal(b.bag[key],prev.bag[key]-1)
  assert.equal(b.time,25)
  assert.equal(b.cur,2)
  assert.equal(v.reserve,true)
 }
})
test('Ailment-only treatments are valid. Refused or stale medicine choices leave battle unchanged',()=>{
 const fail=(b,id,key)=>{
  const before=structuredClone(b)
  assert.equal(medicinePlan(b,id,key),undefined)
  assert.equal(useReserveMedicine(b,id,key),false)
  assert.deepEqual(b,before)
 }
 const {b}=lineup(),v=unit(b,3)
 v.energy=v.cap;v.status={power:1}
 for(const key of ['Potion','Full Restore','Ether','Revive','Poké Ball','Tackle','Bad','toString'])fail(b,3,key)
 v.status.poison=2
 for(const key of ['Full Restore','Ether'])assert.deepEqual(medicinePlan(b,3,key).cleared,['poison'])
 v.hp=1
 for(const id of [1,2,7,8,0,undefined])fail(b,id,'Potion')
 for(const change of [{practice:true},{lesson:0},{end:'loss'},{cur:7},{fieldLimit:0},{replacement:1},{bag:{Potion:0}}])
  fail({...b,...change},3,'Potion')
 for(const change of [{wild:true},{npc:true},{escort:true},{side:1},{left:true},{hp:0},{reserve:false},{index:null}]){
  const copy=structuredClone(b)
  Object.assign(unit(copy,3),change)
  fail(copy,3,'Full Restore')
 }
 assert.equal(useReserveMedicine(b,3,'Revive'),false)
 withReplacementChoice(b,()=>wait(b,false))
 assert.ok(b.replacement)
 fail(b,1,'Revive')
 fail(b,3,'Potion')
})
test('An empty field slot keeps normal Revive range and placement. Field healing still cues the partner',()=>{
 for(const key of ['Revive','Potion','Full Restore','Ether']){
  const {b}=lineup({size:2}),v=unit(b,2)
  b.casts=[];v.hp=key==='Revive'?0:1;v.energy=0;v.at=1
  assert.equal(medicinePlan(b,v.uid,key),undefined)
  assert.ok(act(b,itemMove(key),v.i))
  assert.ok(!v.reserve)
  assert.deepEqual(front(b),[1,2])
  if(key!=='Ether')assert.ok(b.events.some(e=>e.type===(key==='Revive'?'arrive':'hp')&&e.uid===v.uid))
 }
})
test('Medicine after moving clears undo and exposes the real third-alarm consequence',()=>{
 const {b}=lineup()
 b.objective='sneak';b.casts=[];b.progress=2
 const u=active(b),v=unit(b,3),foe=b.units.find(q=>q.side)
 u.moved=true;u.undo={};v.hp=3
 foe.i=at(b,4,4).i
 for(let d=0;d<4&&!routeAlarm(b,u,[u.i]);d++)foe.dir=d
 assert.ok(medicinePlan(b,3,'Potion').alarm)
 assert.ok(useReserveMedicine(b,3,'Potion'))
 assert.equal(b.progress,3)
 assert.equal(b.end,'loss')
 assert.equal(u.undo,undefined)
 assert.equal(v.hp,35)
})

