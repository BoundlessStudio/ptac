import assert from 'node:assert/strict'
import test from 'node:test'
import {lineup} from './pokeball-fixture.mjs'
import {validSave,restoreSave} from '../src/saves.js'
import {alive,active,move,act,undo,switchPokemon,unit,wait,withReplacementChoice,replacements,sendReplacement,projectReplacement} from '../src/combat.js'
import {at} from '../src/boards.js'
import {moves} from '../src/rules.js'
import {switchOutlook} from '../src/planning.js'
const hold=b=>withReplacementChoice(b,()=>wait(b,false))
const send=(b,uid)=>withReplacementChoice(b,()=>sendReplacement(b,uid))
const front=b=>alive(b).filter(v=>!v.side&&!v.npc).map(v=>v.uid)
const state=b=>JSON.parse(JSON.stringify({...b,events:[]}))

test('Knockout pauses before the next charge. A substitute pays only send-out time and resumes once',()=>{
 const d=lineup({follow:true}),{b}=d
 assert.ok(validSave(d))
 const target=b.units[0].i
 hold(b)
 assert.equal(b.replacement,1)
 assert.equal(b.time,14)
 assert.equal(b.actions,1)
 assert.deepEqual(front(b),[2])
 assert.equal(b.casts[0].at,22)
 assert.ok(validSave(d))
 const before=structuredClone(b)
 const p=replacements(b)
 assert.deepEqual(p.map(o=>o.uid),[3,4,5,6])
 assert.ok(p.every(o=>o.i===target))
 const id=4,o=p.find(t=>t.uid===id),out=switchOutlook(b,id)
 assert.equal(out.impacts[0].name,'Solar Beam')
 assert.equal(out.impacts[0].tick,8)
 const f=projectReplacement(b,id)
 assert.deepEqual(front(f),[2,4])
 assert.equal(unit(f,id).i,target)
 assert.equal(unit(f,id).at,14+o.ticks)
 for(const invalid of [1,2,7,-1,undefined,'4'])assert.equal(sendReplacement(b,invalid),false)
 for(const result of [act(b,moves.Thunderbolt,36),move(b,28),wait(b),switchPokemon(b,id)])assert.ok(!result)
 assert.ok(!undo(b))
 assert.deepEqual(b,before)
 const copy=restoreSave(JSON.parse(JSON.stringify(d)))
 assert.ok(copy)
 assert.ok(send(b,id))
 assert.ok(send(copy.b,id))
 assert.deepEqual(state(copy.b),state(b))
 assert.equal(b.replacement,undefined)
 assert.deepEqual(front(b),[2,4])
 assert.equal(unit(b,id).hp,unit(before,id).hp-out.impacts[0].damage)
 assert.deepEqual(b.bag,before.bag)
 assert.equal(b.actions,1)
 assert.equal(b.casts.length,0)
 assert.ok(!sendReplacement(b,3))
 assert.ok(validSave(d))
})
test('Selecting the next in party order gives the same outcome as automatic entry',()=>{
 for(const limit of [2,3])for(const two of [false,true]){
  const {b}=lineup({two,limit}),auto=structuredClone(b)
  wait(auto,false);hold(b)
  assert.ok(b.replacement)
  let count=0
  while(b.replacement){assert.ok(++count<=2);send(b,replacements(b)[0].uid)}
  assert.deepEqual(state(b),state(auto))
  assert.deepEqual(b.events,auto.events)
 }
})
test('Two fainted leads can be replaced independently at the same tick, even with an empty board',()=>{
 const d=lineup({two:true}),{b}=d
 hold(b)
 assert.equal(front(b).length,0)
 assert.equal(b.end,undefined)
 assert.ok(validSave(d))
 assert.ok(send(b,6))
 assert.equal(b.replacement,2)
 assert.deepEqual(front(b),[6])
 assert.equal(b.time,14)
 assert.ok(validSave(d))
 const saved=structuredClone(b)
 assert.equal(send(b,6),false)
 assert.deepEqual(b,saved)
 assert.ok(send(b,3))
 assert.deepEqual(front(b),[3,6])
 assert.equal(b.replacement,undefined)
 assert.equal(b.actions,1)
 assert.ok(validSave(d))
})
test('One available reserve enters without asking. The last knockout still ends the battle',()=>{
 const {b}=lineup({two:true,size:3})
 hold(b)
 assert.deepEqual(front(b),[3])
 assert.equal(b.replacement,undefined)
 const {b:alone}=lineup({size:2,two:true})
 hold(alone)
 assert.equal(alone.end,'loss')
 assert.ok(!alone.replacement)
})
test('A fatal walk and a turn-start knockout both resume at the correct turn',()=>{
 for(const route of ['walk','poison']){
  const d=lineup(),{b}=d
  b.casts=[]
  if(route==='walk'){
   const t=at(b,4,4);t.burn=2
   assert.ok(withReplacementChoice(b,()=>move(b,t.i)))
   assert.equal(b.time,0)
   assert.ok(!active(b).undo)
   assert.equal(b.replacement,1)
   assert.ok(replacements(b).every(o=>o.i!==t.i))
  }else{
   b.units[1].hp=1;b.units[1].status.poison=1
   hold(b)
   assert.equal(b.time,37)
   assert.equal(b.replacement,2)
  }
  assert.ok(validSave(d))
  assert.ok(send(b,5))
  assert.ok(active(b).hp>0)
  assert.ok(!b.replacement)
  assert.ok(validSave(d))
 }
})
test('A fabricated replacement, illegal side or missing alternatives cannot be loaded',()=>{
 const d=lineup()
 for(const replacement of [1,2,4,99,{},false,null,'1'])assert.ok(!validSave({...d,b:{...d.b,replacement}}))
 hold(d.b)
 assert.ok(validSave(d))
 const states=[{replacement:2},{replacement:7},{end:'loss'},{fieldLimit:0}]
 for(const extra of states)assert.ok(!validSave({...d,b:{...d.b,...extra}}))
 d.b.units[0].replaced=true
 assert.ok(!validSave(d))
})

test('Both sides faint on one hit and need the same dry tile. Choosing the first reserve matches Auto after a reload',()=>{
 const d=lineup({rivalBench:true}),{b}=d
 const [lead]=b.units,[,opponent,rival]=b.units.filter(v=>v.side)
 opponent.i=at(b,3,3).i
 opponent.hp=1
 b.tiles[lead.i].burn=2
 const auto=structuredClone(b)
 assert.ok(wait(auto,false))
 assert.ok(hold(b))
 assert.equal(lead.hp,0)
 assert.equal(opponent.hp,0)
 assert.equal(b.replacement,lead.uid)
 const restored=restoreSave(JSON.parse(JSON.stringify(d)))
 assert.ok(restored)
 const first=replacements(restored.b)[0]
 assert.ok(first)
 const outlook=switchOutlook(restored.b,first.uid)
 assert.ok(send(restored.b,first.uid))
 assert.equal(unit(restored.b,first.uid).i,outlook.i)
 assert.equal(unit(restored.b,first.uid).i,unit(auto,first.uid).i)
 assert.notEqual(unit(restored.b,first.uid).i,unit(restored.b,rival.uid).i)
 assert.deepEqual(state(restored.b),state(auto))
 assert.ok(validSave(restored))
})

