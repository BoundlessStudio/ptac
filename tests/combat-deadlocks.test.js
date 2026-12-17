import test from 'node:test'
import assert from 'node:assert/strict'
import {battlefields,board,near,valid} from '../src/boards.js'
import {battleRun} from './battle-runner.mjs'
import {customBattle,setup} from '../src/challenges.js'
import {newCampaign} from '../src/campaign.js'
import {field} from './combat-fixture.mjs'
import {escortPlan,movement,where,forecast,battle,active,itemMove,move,wait,validTarget,act} from '../src/combat.js'
import {plan} from '../src/ai.js'
import {moves} from '../src/rules.js'
import {saveForCoverage} from '../src/strategy.js'

test('No legal landing on a built-in map strands a Jump 1 partner in a basin',()=>{
 assert.equal(battlefields.length,40)
 for(const {id,name} of battlefields){
  const b=board(id)
  const home=b.tiles.find(t=>valid(t)&&t.x===1&&t.z===4)||b.tiles.find(t=>valid(t)&&t.x===1)
  assert.ok(home,name)
  // Reverse traversal. High ledges may be inaccessible from below,
  // but every playable tile needs an exit after a push or landing.
  const route=new Set([home])
  for(const t of route)for(const n of near(b,t)){
   if(valid(n)&&t.h-n.h<=1)route.add(n)
  }
  assert.deepEqual(b.tiles.filter(t=>valid(t)&&!route.has(t)).map(t=>t.i),[],name)
 }
})
test('On the Caldera and Ash Lofts, the traveler can climb out after being forced into the lava',()=>{
 for(const [map,tiles] of [[21,[4,7,15,18]],[24,[26,27,28]]]){
  for(const i of tiles){
   const b=customBattle({...setup('skirmish','Standard',map),objective:'escort',teams:[[25],[94]]})
   const traveler=b.units.find(v=>v.escort)
   const teammate=b.units.find(v=>!v.side&&!v.escort)
   Object.assign(traveler,{i,jump:1})
   for(const v of b.units)if(v.side)v.hp=0
   assert.equal(where(b,traveler).kind,'lava')
   assert.ok(movement(b,traveler,true).has(b.goal))
   const step=escortPlan(b,traveler)
   assert.notEqual(step.i,i)
   assert.notEqual(step.i,teammate.i)
   assert.equal(step.remaining.at(-1),b.goal)
  }
 }
})
test('A protecting teammate clears a snow lane even with an active opponent on the map',()=>{
 const {b,u,v}=field({team:[71],enemy:[93],objective:'escort',weather:'Snow'})
 const traveler=b.units.find(x=>x.escort)
 u.i=53;v.i=55;b.goal=42
 Object.assign(traveler,{i:52,hp:Math.floor(traveler.max*.25),steps:2})
 for(const t of b.tiles)if(![42,52,53,54,55].includes(t.i))t.kind='void'
 assert.equal(escortPlan(b).i,52)
 const a=plan(b)
 assert.equal(a.i,54)
 u.i=a.i
 assert.equal(escortPlan(b).i,53)
})
test('A trainer walks around the snowy gap on the Isle of Bells to get a clear throw',()=>{
 const b=battle({team:[3],enemy:[80],objective:'capture',map:32,level:5,weather:'Snow',fieldLimit:2,wild:true,seed:8})
 const [u,v]=b.units
 Object.assign(b,{cur:u.uid,round:9,time:840,nextRound:945})
 Object.assign(u,{turns:7,at:b.time,i:36,energy:u.cap})
 Object.assign(v,{at:900,i:42})
 assert.equal(b.mark,v.uid)
 const before=structuredClone(b)
 const ball=itemMove('Poké Ball')
 for(const i of [u.i,...movement(b,u).keys()])assert.equal(validTarget(b,u,ball,where(b,v),b.tiles[i]),false)
 assert.deepEqual(b,before)
 for(let n=0;n<4;n++){
  const q=plan(b)
  assert.ok(q.i!==u.i||q.m)
  if(q.i!==u.i)assert.ok(move(b,q.i))
  if(q.m){
   assert.equal(q.m.target,'wild')
   assert.equal(q.target,v.i)
   const stock=b.bag[q.m.name]
   assert.ok(act(b,q.m,q.target))
   assert.equal(b.bag[q.m.name],stock-1)
   return
  }
  assert.ok(wait(b,false))
  if(active(b)===v)assert.ok(wait(b,false))
  assert.equal(active(b),u)
 }
 assert.fail('never reached throwing range')
})

test('Bank EP for strong coverage, but take a guaranteed knockout immediately',()=>{
 const {b,u,v}=field({team:[45],enemy:[44],level:25,fieldLimit:3,objective:'duel'})
 Object.assign(u,{energy:2,turns:8})
 b.round=10
 const choice={i:u.i,m:moves['Razor Leaf'],target:v.i}
 const chip=forecast(b,u,choice.m,v)
 assert.equal(chip.mult,.25)
 assert.equal(saveForCoverage(b,u,v,choice),true)
 assert.equal(plan(b).m,undefined)
 v.hp=chip.power
 assert.equal(saveForCoverage(b,u,v,choice),false)
 assert.ok(plan(b).m?.p>0)
})
test('A lone banner defender can heal early without endlessly curing the same ailment in the endgame',()=>{
 const cures=Object.values(moves).filter(m=>m.p<0&&m.effect==='cleanse')
 assert.equal(cures.length,5)
 for(const m of cures)for(const difficulty of ['Relaxed','Standard','Expert'])for(const ailment of ['poison','burn']){
  const {b,u,v}=field({team:[110],enemy:[133],wild:true,level:15,objective:'control',weather:'Rain',difficulty,fieldLimit:3})
  Object.assign(b,{cur:v.uid,goal:v.i,wave:null})
  Object.assign(v,{at:0,hp:Math.floor(v.max*.23),turns:9,moves:['Quick Attack','Bite','Agility',m.name],status:{[ailment]:2,haste:2}})
  Object.assign(u,{at:36,hp:63,moves:['Venom pin','Acid pool','Toxic rain','Antidote']})
  const key=[m.name,difficulty,ailment].join(' · ')
  assert.equal(plan(b).m?.name,m.name,key)
  b.round=24
  const choice=plan(b)
  assert.ok(choice.m?.p>0,key)
  assert.equal(choice.target,u.i,key)
  // A player choosing the healing move in the same situation can still
  // use it and clear the status. Only the trainer's priorities changed.
  const hp=v.hp
  assert.ok(act(b,m,v.i),key)
  assert.ok(v.hp>hp,key)
  assert.equal(v.status[ailment],undefined,key)
 }
})

test('Repeated buffs, mutual healing, resistance, immunity and sleep cannot stall these starter duels',()=>{
 const {play,report}=battleRun()
 for(const [a,d] of [[14,14],[45,44],[76,94],[79,79],[94,76],[94,112]]){
  const rules={...setup('skirmish'),teams:[[a],[d]]}
  const b=customBattle(rules),c=newCampaign(rules.seed)
  play({version:2,c,b,ctx:{kind:'skirmish',rules},home:false},'auto')
 }
 assert.equal(report.battles,6)
 assert.equal(report.late,0)
})
