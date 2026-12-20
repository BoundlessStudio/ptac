import test from 'node:test'
import assert from 'node:assert/strict'
import {save,verify} from './kanto-path.mjs'
import {battlefield} from './field-fixture.mjs'
import {partnerSetup} from './partner-fixture.mjs'
import {act,forecast,beaconHit,projectImpact,unit} from '../src/combat.js'
import {at} from '../src/boards.js'
import {fieldSave} from './kanto-fixtures.mjs'
import {moves,struggle} from '../src/rules.js'
import {followThrough} from '../src/teamwork.js'
import {validSave,restoreSave,encodeSave} from '../src/saves.js'
import {assistedHit,noteFaint,noteProtection} from '../src/battle-report.js'
import {preview} from '../src/planning.js'

test('Guard reports actual HP saved and damage dealt, with no credit for overkill or simply examining a forecast',()=>{
 for(const hp of [130,14,5]){
  const {b,u,y,m,i}=partnerSetup()
  y.hp=hp
  const normal=Math.min(hp,forecast(b,u,m,y).power)
  y.status.guard=1
  const reduced=Math.min(hp,forecast(b,u,m,y).power)
  const before=structuredClone(b)
  preview(b,u,m,b.tiles[i]);projectImpact(b,u,m,b.tiles[i])
  assert.deepEqual(before,b)
  assert.ok(act(b,m,i))
  assert.equal(b.report[0].damage,reduced)
  assert.equal(b.report[1].prevented,normal-reduced)
  assert.equal(y.hp,hp-reduced)
  assert.equal(b.report[1].faints,Number(!y.hp))
  assert.equal(b.report[0].kos,Number(!y.hp))
  if(!y.hp)assert.deepEqual(b.report[0].last,{user:u.uid,target:y.uid,move:'Surf',round:1,hp,ko:true})
 }
})

test('Repeated forecasts do not pad assisted hits. Every live weather, power and conductive hit identifies the setup and both allies',()=>{
 for(const name of ['Surf','Rain Dance','Helping Hand']){
  const {b,u,v,m,i,c,ctx}=partnerSetup(name)
  assert.ok(act(b,m,i))
  verify(c,b,ctx)
  const f=followThrough(b,v)
  const before=structuredClone(b)
  for(let j=0;j<4;j++)preview(b,v,moves[f.move],b.tiles[f.i])
  assert.deepEqual(b,before)
  assert.ok(act(b,moves[f.move],f.i))
  const a=b.report[0],combo=a.combo
  assert.ok(a.damage>=a.best.hp)
  assert.equal(a.assists,f.targets.length)
  assert.equal(combo.setup,name)
  assert.equal(combo.user,v.uid)
  assert.equal(combo.ally,u.uid)
  assert.equal(combo.move,f.move)
  assert.equal(a.damage,b.units.filter(t=>t.side).reduce((n,t)=>n+t.max-t.hp,0))
  verify(c,b,ctx)
  for(const patch of [{user:0},{user:combo.target},{target:-1},{round:0},{round:b.round+1},{hp:0},{hp:a.damage+1},{ko:null},{ally:v.uid},{setup:'bad'},{setup:'constructor'},{move:'no'}, {move:'Tail Whip'}]){
   const wrong=structuredClone(b)
   Object.assign(wrong.report[0].combo,patch)
   assert.ok(!validSave(save(c,wrong,ctx)),JSON.stringify(patch))
  }
  for(const report of [null,{},[],[a],[null,a],[{...a,prevented:-1},a],[{...a,assists:.3},a],[{...a,upset:1},a],[{...a,combo:{...combo,ally:undefined}},a]]){
   assert.ok(!validSave(save(c,{...b,report},ctx)))
  }
 }
})

test('An opening must still match the live move, opponent and battlefield conditions to receive assist credit',()=>{
 const {b,u,v,x,y,m,i}=partnerSetup('Rain Dance')
 act(b,m,i)
 const hit=()=>assistedHit(b,v,moves['Water Gun'],x)
 assert.ok(hit())
 b.weather='Sun';assert.ok(!hit())
 v.assist={move:'Tail Whip',uid:u.uid,cells:[],targets:[x.uid]}
 x.stages={defense:-1};y.stages={defense:-1}
 assert.ok(!hit())
 const physical=t=>assistedHit(b,v,moves.Tackle,t)
 assert.deepEqual(physical(x),{ally:u.uid,setup:'Tail Whip'})
 assert.ok(!physical(y));assert.ok(!physical(v))
 delete x.stages;assert.ok(!physical(x))
 v.assist={move:'Helping Hand',uid:u.uid,cells:[]}
 assert.ok(!physical(x))
 v.assist={move:'Surf',uid:u.uid,cells:[y.i]}
 b.tiles[x.i].kind='water'
 const electric=()=>assistedHit(b,v,moves.Thunderbolt,x,()=>[b.tiles[x.i]])
 assert.ok(!electric())
 v.assist.cells.push(x.i);assert.ok(electric())
})

test('Knocking out a foe with a type advantage earns a one-time comeback. An immunity, False Swipe and a Focus Sash do not give a false knockout',()=>{
 for(const mode of ['upset','sash','swipe','immune']){
  const {b,a,v}=battlefield({team:[4,25],enemy:[7,8]})
  v.i=at(b,3,2).i
  a.moves=[mode==='swipe'?'False Swipe':'Tackle']
  v.hp=1
  if(mode==='sash'){v.hp=v.max=6;v.held='Focus Sash'}
  if(mode==='immune')v.types=['Ghost']
  assert.ok(act(b,moves[a.moves[0]],v.i))
  assert.equal(!!b.report?.[0].upset,mode==='upset')
  assert.equal(b.report?.[0].kos||0,mode==='upset'?1:0)
  assert.equal(b.report?.[1].prevented||0,mode==='sash'?1:0)
  assert.equal(b.report?.[1].faints||0,mode==='upset'?1:0)
  if(mode==='immune'||mode==='swipe')assert.equal(b.report,undefined)
 }
})

test('A shield that faints in the impact still protects the beacon. Zero mitigation never grants protection credit',()=>{
 const {b,a,g,v}=battlefield({team:[25,7],enemy:[27],objective:'guard',options:{fieldLimit:2}})
 b.goal=at(b,3,4).i
 a.i=at(b,4,4).i;g.i=at(b,1,2).i;v.i=at(b,5,4).i
 a.hp=1;v.moves=['Fault line','Sludge Bomb']
 b.cur=v.uid;v.at=0;a.at=52;g.at=55
 const m=moves['Fault line'],delta=beaconHit(b,v,m,null).power-beaconHit(b,v,m).power
 noteProtection(b,0,0,true)
 assert.equal(b.report,undefined)
 assert.ok(act(b,m,b.goal))
 assert.ok(b.report[0].protected)
 assert.equal(b.report[0].prevented,delta)
 assert.equal(b.report[0].faints,1)
 assert.equal(unit(b,b.report[1].last.target),a)
})

import {oakResponse} from '../src/kanto/counters.js'
import {fieldParty} from './kanto-fixtures.mjs'
import {rematchTip} from '../src/matchup-ui.js'
import {adviceFor} from '../src/kanto/advice.js'

test('Oak responds to the deciding attack with a live party member, or Guard. He never recommends an unavailable switch after a failed hunt',()=>{
 const {b,u,x}=partnerSetup()
 const c=fieldParty(48,[25,50,7,1])
 const hit={user:x.uid,target:u.uid,hp:31,move:'Thunderbolt'}
 b.report=[{},{last:hit}];b.end='loss'
 assert.match(oakResponse(c,b),/Thunderbolt for 31 HP. Diglett is immune/)
 const d=c.box[c.order[1]]
 d.condition=0
 assert.doesNotMatch(oakResponse(c,b),/Diglett/)
 hit.move='Flamethrower'
 assert.match(oakResponse(c,b),/Squirtle resists it.+super effective/)
 c.order=c.order.slice(0,1)
 hit.move='Earthquake'
 assert.match(oakResponse(c,b),/Guard/)
 c.box[c.order[0]].condition=0;assert.equal(oakResponse(c,b),undefined)
 const expedition={mode:'Expedition',fieldLimit:2,captured:[]}
 assert.doesNotMatch(rematchTip(c,expedition),/Switch|reserve/)
 assert.match(rematchTip(fieldParty(8),expedition),/reserve/)
 assert.match(adviceFor({...fieldParty(),commitment:'Research',trail:19},'Tracking').text,/Silph receiver/)
})

test('A Ditto mirror match records Struggle and resumes after recoil without adding a fifth or learnable move',()=>{
 const {b,a}=battlefield({team:[132],enemy:[132]})
 const foe=b.units[1]
 foe.i=a.i+1
 assert.ok(act(b,struggle,foe.i))
 assert.equal(b.report[0].best.move,'Struggle')
 assert.ok(a.hp<a.max)
 const state=fieldSave(b)
 const restored=restoreSave(JSON.parse(encodeSave(state)))
 assert.ok(restored)
 assert.deepEqual(restored.b.report,b.report)
 assert.deepEqual(restored.b.units[0].moves,['Transform'])
 const copy=restored.b
 copy.units[0].hp=1;copy.cur=foe.uid
 assert.ok(act(copy,struggle,copy.units[0].i))
 assert.equal(copy.end,'loss')
 assert.match(oakResponse(restored.c,copy),/Ditto used Struggle/)
 for(const name of ['Struggle!','Harden','toString']){
  state.b.report[0].best.move=name
  assert.equal(validSave(state),false)
 }
})
