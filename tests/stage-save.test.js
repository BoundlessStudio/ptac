import test from 'node:test'
import assert from 'node:assert/strict'
import {field} from './combat-fixture.mjs'
import {fieldSave} from './kanto-fixtures.mjs'
import{moves}from'../src/rules.js'
import{withReplacementChoice,act,move,undo,movement,wait,active,where,unit,itemMove,sendReplacement,switchPokemon,projectSwitch,switchPlan}from'../src/combat.js'
import{validSave,restoreSave,encodeSave}from'../src/saves.js'
import{preview}from'../src/planning.js'
const mixed={attack:3,defense:-2,spAttack:1,spDefense:4,speed:-2}

import {fresh,save} from './kanto-path.mjs'
import {openField} from '../src/campaign.js'
import {customBattle,riverSetup} from '../src/challenges.js'
const wire=data=>JSON.parse(JSON.stringify(data))
function roundTrip(d){
 const snapshot=wire(d),encoded=encodeSave(d)
 assert.ok(encoded)
 const read=restoreSave(JSON.parse(encoded))
 assert.ok(read)
 assert.deepEqual(wire(d),snapshot)
 assert.deepEqual(restoreSave(JSON.parse(encodeSave(read))),read)
 return read
}
test('Existing live counters and Undo convert once per recipient with no conversion of duration to strength',()=>{
 const c=fresh(),b=openField(c),u=active(b)
 u.status={attackUp:3,defenseDown:2,slow:2,spDefenseUp:1,spAttackDown:2,burn:3}
 assert.ok(move(b,[...movement(b,u).keys()].find(i=>i!==u.i)))
 const expected={attack:1,defense:-1,speed:-1,spDefense:1,spAttack:-1},lesson=riverSetup()
 const current=save(c,b,{main:0})
 const practice={...current,resume:wire({ctx:current.ctx,b}),ctx:{kind:'sandbox',rules:lesson},b:customBattle(lesson)}
 active(practice.b).status={haste:3,defenseUp:2,paralysis:1}
 for(const d of [current,practice]){
  const loaded=roundTrip(d)
  const field=(loaded.resume||loaded).b
  const partner=active(field)
  assert.deepEqual(partner.stages,expected)
  assert.deepEqual(partner.status,{burn:3})
  assert.deepEqual(partner.undo[3],{burn:3})
  assert.ok(undo(field))
  assert.deepEqual(partner.stages,expected)
  assert.deepEqual(partner.status,{burn:3})
  assert.deepEqual(loaded.c,wire(c))
  if(loaded.resume){
   assert.deepEqual(active(loaded.b).stages,{speed:1,defense:1})
   assert.deepEqual(active(loaded.b).status,{paralysis:1})
  }
 }
})

test('Reject malformed, ambiguous or permanent stages before touching the last good save',()=>{
 const {b,u,v}=field({fieldLimit:2})
 u.stages={...mixed};v.stages={speed:-6,attack:6}
 const d=fieldSave(b),stored=encodeSave(d)
 assert.ok(stored)
 for(const stages of [null,[],{},7,{attack:0},{attack:-7},{speed:7},{speed:1.25},{attack:'1'},{haste:2},{hp:5},{defense:Infinity}]){
  const sample=structuredClone(d);active(sample.b).stages=stages
  assert.equal(validSave(sample),false)
  assert.equal(restoreSave(sample),null)
  assert.equal(encodeSave(sample),undefined)
 }
 for(const change of [
  d=>active(d.b).status.attackUp=2,
  d=>d.b.units.find(x=>x.reserve).stages={defense:1},
  d=>d.b.units.find(x=>x.side).hp=0,
  d=>d.c.box[0].stages={spDefense:2},
  d=>{active(d.b).status={attackUp:2,attackDown:2};delete active(d.b).stages},
  d=>d.b.end='loss'
 ]){
  const sample=JSON.parse(stored)
  change(sample)
  const before=structuredClone(sample)
  assert.equal(restoreSave(sample),null)
  assert.deepEqual(sample,before)
  assert.equal(encodeSave(sample),undefined)
 }
 assert.equal(encodeSave(roundTrip(d)),stored)
})

test('Recall preview, cancellation and switching the source leave a different partner’s reductions in place',()=>{
 const {b,u,v,g,observer}=field({fieldLimit:2})
 u.stages={...mixed};u.moves=['Tail Whip','String Shot'];g.stages={defense:1}
 assert.ok(act(b,moves['Tail Whip'],v.i))
 for(let i=0;i<40&&active(b)!==u;i++)assert.ok(wait(b,false))
 assert.equal(active(b),u)
 assert.deepEqual(v.stages,{defense:-1})
 const file=roundTrip(fieldSave(b))
 const copy=file.b,current=active(copy),sub=unit(copy,observer.uid),cost=switchPlan(copy,current,sub)
 const before=structuredClone(copy),outlook=projectSwitch(copy,sub.uid)
 assert.deepEqual(copy,before)
 for(const x of [current,sub])assert.equal(unit(outlook,x.uid).stages,undefined)
 assert.deepEqual(unit(outlook,v.uid).stages,{defense:-1})
 assert.ok(switchPokemon(copy,sub.uid))
 assert.equal(current.stages,undefined)
 assert.equal(sub.stages,undefined)
 assert.equal(sub.at,before.time+cost.ticks)
 assert.equal(current.energy,Math.min(u.cap,u.energy+Math.floor((copy.time-before.time)/24)))
 assert.deepEqual(unit(copy,g.uid).stages,{defense:1})
 assert.deepEqual(unit(copy,v.uid).stages,{defense:-1})
 const later=roundTrip(file)
 assert.deepEqual(later.c,file.c)
 assert.deepEqual(unit(later.b,v.uid).stages,{defense:-1})
 assert.equal(later.c.box.some(m=>m.stages),false)
})

test('A real knockout clears both signs before the replacement prompt and survives a reload at that prompt',()=>{
 const {b,u,v,g}=field({team:[25,7,4,10],fieldLimit:2})
 b.cur=v.uid;u.at=20;v.at=0;u.hp=1;u.stages={...mixed}
 v.moves=['Swift'];v.stages={speed:1};g.stages={attack:1}
 assert.ok(withReplacementChoice(b,()=>act(b,moves.Swift,u.i)))
 assert.equal(b.replacement,u.uid)
 assert.equal(u.hp,0);assert.equal(u.stages,undefined)
 for(const slot of [2,3]){
  const d=roundTrip(fieldSave(b))
  const recruit=d.b.units[slot]
  assert.ok(sendReplacement(d.b,recruit.uid))
  assert.equal(recruit.stages,undefined)
  assert.equal(d.b.replacement,undefined)
  assert.deepEqual(unit(d.b,v.uid).stages,{speed:1})
  assert.deepEqual(unit(d.b,g.uid).stages,{attack:1})
  assert.ok(validSave(d))
 }
})

test('Transform retains only the user’s stages, survives reload, and recall restores the native form with no stages',()=>{
 for(const id of [132,151]){
  const {b,u,v,observer}=field({team:[id,25,4],fieldLimit:2})
  u.moves=['Transform'];u.stages={...mixed};v.stages={speed:1}
  const attack=u.attack
  assert.ok(act(b,moves.Transform,v.i));assert.equal(u.transformed,v.id)
  assert.deepEqual(u.stages,mixed)
  const file=roundTrip(fieldSave(b))
  const actor=unit(file.b,u.uid)
  assert.equal(actor.attack,v.attack)
  for(let i=0;i<90&&active(file.b)!==actor;i++)assert.ok(wait(file.b,false))
  assert.ok(switchPokemon(file.b,observer.uid))
  assert.equal(actor.transformed,undefined)
  assert.equal(actor.attack,attack)
  assert.equal(actor.stages,undefined)
  assert.deepEqual(unit(file.b,v.uid).stages,{speed:1})
  assert.ok(validSave(file))
 }
})

test('A reload between an enemy full heal and the next strike preserves the forecast, HP and seed',()=>{
 const {b,u,v,g}=field({team:[19,25,4],fieldLimit:2})
 u.moves=['Tackle'];v.hp=10;v.status.paralysis=2;u.stages={attack:2}
 v.stages={defense:-1,speed:-1};v.at=0;u.at=1;g.at=3;b.cur=v.uid
 assert.ok(act(b,itemMove('Full Restore'),v.i))
 assert.equal(v.hp,v.max)
 assert.deepEqual(v.status,{})
 const later=roundTrip(fieldSave(b)).b
 for(const x of [b,later]){
  const before=structuredClone(x)
  const target=unit(x,v.uid)
  assert.equal(active(x).uid,u.uid)
  const p=preview(x,active(x),moves.Tackle,where(x,target))
  assert.deepEqual(x,before)
  assert.ok(act(x,moves.Tackle,target.i))
  assert.equal(target.hp,p.rows.find(row=>row.uid===target.uid).hp)
  assert.equal(x.seed,before.seed)
 }
 assert.deepEqual(wire(b),wire(later))
})

test('Healing history persists on the field and never blocks another player action',()=>{
 const f=field({team:[65,25,26],fieldLimit:2})
 const {u,g,b}=f
 u.moves=['Recover'];u.hp=12;u.healChain=2;u.stages={spAttack:-1}
 const file=roundTrip(fieldSave(b))
 const player=active(file.b)
 assert.equal(player.healChain,2)
 assert.ok(act(file.b,moves.Recover,player.i))
 assert.ok(player.hp>12)
 assert.equal(player.healChain,2)
 assert.deepEqual(player.stages,{spAttack:-1})
 assert.ok(validSave(file))
 assert.ok(!file.c.box.some(a=>a.healChain))
 for(const invalid of [-1,0,2.5,3,'2']){
  g.healChain=invalid
  assert.equal(validSave(fieldSave(b)),false)
 }
})

test('An accelerated caster already awaiting a command in an older suspension must resolve the pending attack before recall',()=>{
 const {u,v,g,b,observer}=field({team:[1,7,4],fieldLimit:2})
 u.moves=['Solar Beam']
 u.status.haste=2;g.at=3
 b.casts.push({uid:u.uid,name:'Solar Beam',at:4,i:v.i,first:false,full:true,momentum:false})
 const file=roundTrip(fieldSave(b))
 assert.equal(active(file.b).stages.speed,1)
 const original=wire(file.b)
 assert.match(switchPlan(file.b,active(file.b),unit(file.b,observer.uid)).reason,/charged move/)
 assert.equal(switchPokemon(file.b,observer.uid),false)
 assert.deepEqual(wire(file.b),original)
 wait(file.b)
 assert.equal(active(file.b).uid,g.uid)
 wait(file.b)
 assert.equal(file.b.casts.length,0)
 assert.ok(unit(file.b,v.uid).hp<v.hp)
 assert.equal(active(file.b).uid,u.uid)
 assert.equal(active(file.b).stages.speed,1)
 assert.ok(switchPokemon(file.b,observer.uid))
 assert.equal(unit(file.b,u.uid).stages,undefined)
 assert.ok(validSave(file))
})
