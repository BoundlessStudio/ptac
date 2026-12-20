import test from 'node:test'
import assert from 'node:assert/strict'
import {examples,moment} from './wild-moments.mjs'
import {fieldSave} from './kanto-fixtures.mjs'
import {restoreSave} from '../src/saves.js'
import {difficulties} from '../src/challenges.js'
import {plan,auto} from '../src/ai.js'
import {strictAction} from './battle-runner.mjs'
import {getLearn} from '../src/roster.js'
import {active} from '../src/combat.js'
import {wildGesture} from '../src/kanto/wild-sense.js'
const plain=x=>JSON.parse(JSON.stringify(x))
for(const [id,reason,pose,text] of examples)test(id+' · '+text+' accompanies a paid turn on every difficulty, including after reloading',()=>{
 for(const difficulty of difficulties){
  const {b,before,uid,expected,decision}=moment(id,reason,difficulty)
  const name=difficulty+' '+id
  const u=active(before)
  assert.equal(u.id,id)
  if(decision.m)assert.ok(getLearn(u).includes(decision.m.name),name+' illegal '+decision.m.name)
  assert.deepEqual(expected,{pose,text},name)
  assert.equal(b.events.filter(e=>e.type==='response').length,1)
  assert.deepEqual(b.events[0],{type:'response',uid,i:u.i,to:decision.i,pose,text})
  const first=structuredClone(before)
  for(let i=0;i<3;i++)assert.deepEqual(wildGesture(first,active(first),decision),expected)
  assert.deepEqual(first,before,'reading a cue must not change RNG or any combat state')
  assert.ok(b.time>before.time||b.cur!==before.cur||b.end)
  if(decision.m)assert.ok(b.events.some(e=>e.type==='cast'&&e.name===decision.m.name))
  else assert.ok(b.events.some(e=>e.type==='instinct'))
  const stage=restoreSave(plain(fieldSave(before)))
  assert.ok(stage)
  const replay=plan(stage.b)
  assert.deepEqual(plain(replay),plain(decision))
  strictAction(stage.b,replay)
  assert.deepEqual(plain(stage.b),plain(b),'Restored turn differed')
  const copy=restoreSave(plain(fieldSave(b)))
  assert.ok(copy)
  assert.deepEqual(plain(copy.b),plain(b))
  assert.ok(!copy.b.units.find(v=>v.uid===uid).notice)
  // Advancing both copies must not repeat the reaction after a reload.
  if(!b.end){
   b.events=[];copy.b.events=[]
   auto(b);auto(copy.b)
   assert.deepEqual(plain(b),plain(copy.b))
  }
 }
})
