import test from 'node:test'
import assert from 'node:assert/strict'
import {practiceField,practiceChoice,exercise,drillKeys,drillValid} from '../src/kanto/drills.js'
import {verify,viridian,save} from './kanto-path.mjs'
import {restoreSave} from '../src/saves.js'
import {recoveryClock,speedDelay,active} from '../src/combat.js'
import {moves} from '../src/rules.js'

test('All five practice exercises save at every step with four starters, independent of campaign order and rewards',()=>{
 for(const starter of [1,4,7,25]){
  const c=viridian(starter),before=structuredClone(c)
  let count=0
  const check=({b,ctx})=>{
   verify(c,b,ctx)
   const step=exercise(b,ctx.lab)
   assert.ok(step.message.length>16&&step.title)
   const d=restoreSave(JSON.parse(JSON.stringify(save(c,b,ctx))))
   const fresh=exercise(d.b,d.ctx.lab)
   assert.deepEqual(fresh,step)
   const snapshot=structuredClone(b)
   assert.equal(practiceChoice(b,ctx.lab,'Hyper Beam!'),false)
   assert.deepEqual(b,snapshot)
   if(step.done){count++;return}
   for(const a of step.choices){
    const copy=structuredClone(d)
    assert.ok(practiceChoice(copy.b,copy.ctx.lab,a.action))
    check(copy)
   }
  }
  for(const key of drillKeys)check(practiceField(key))
  assert.equal(count,9)
  assert.deepEqual(c,before)
 }
 assert.equal(practiceField('toString'),undefined)
})

test('Jynx is stronger on the special side. Physical and special HP comparisons are for the same power, type and level',()=>{
 const damage=[]
 for(const attack of ['Ice Punch','Ice Beam']){
  const {b,ctx:{lab}}=practiceField('power')
  const [,defender]=b.units
  const hint=exercise(b,lab).choices.find(x=>x.action===attack)
  assert.ok(hint.detail.includes(moves[attack].category))
  assert.ok(practiceChoice(b,lab,attack))
  const hp=defender.max-defender.hp
  assert.ok(hint.detail.includes('−'+hp+' HP'))
  damage.push(hp)
 }
 assert.equal(moves['Ice Beam'].type,moves['Ice Punch'].type)
 assert.equal(moves['Ice Beam'].p,moves['Ice Punch'].p)
 assert.ok(damage[1]>damage[0])
})

test('An immunity visibly costs a turn. Quick Attack returns sooner with unchanged movement points',()=>{
 for(const name of ['Thunderbolt','Quick Attack']){
  const {b,ctx:{lab}}=practiceField('immune')
  const [a,d]=b.units,hint=exercise(b,lab)
  const initial=a.steps
  assert.match(hint.choices[0].detail,/Immune/)
  assert.ok(practiceChoice(b,lab,name))
  assert.equal(active(b),d);assert.equal(a.steps,initial)
  assert.equal(d.hp===d.max,name==='Thunderbolt')
  assert.equal(a.at,speedDelay(b,a,name==='Quick Attack'))
  if(name==='Quick Attack'){assert.equal(a.hp,a.max);assert.match(exercise(b,lab).message,/Normal attacks/)}
 }
})

test('A single live Solar Beam can be broken, dodged or guarded. Sun removes the interruption window',()=>{
 for(const choice of ['Air Slash','dodge','guard']){
  const {b,ctx:{lab}}=practiceField('charge')
  const [a,d]=b.units
  assert.equal(b.casts[0].uid,d.uid)
  assert.ok(exercise(b,lab).message.includes((b.casts[0].at-b.time)+' ticks'))
  assert.ok(practiceChoice(b,lab,choice))
  assert.deepEqual(b.casts,[])
  assert.equal(a.hp===a.max,choice!=='guard')
  assert.equal(d.hp===d.max,choice!=='Air Slash')
  assert.equal(a.i===37,choice!=='dodge')
  assert.equal(b.log.some(s=>s.includes('lost its charge')),choice==='Air Slash')
  if(choice==='guard')assert.ok(b.report[0].prevented>0)
 }
 const {b,ctx:{lab}}=practiceField('sun')
 assert.ok(practiceChoice(b,lab,'Solar Beam'))
 assert.ok(b.units[0].hp<b.units[0].max&&b.time<moves['Solar Beam'].delay)
 assert.deepEqual(b.casts,[])
})

test('The Hyper Beam exercise really spends the turn. An invalid branch, team, forecast or campaign context fails to load',()=>{
 const c=viridian(),{b,ctx}=practiceField('recharge')
 const [a,d]=b.units
 const result=recoveryClock(b,a)
 assert.ok(practiceChoice(b,ctx.lab,'Hyper Beam'))
 assert.ok(a.status.recharge&&d.hp<d.max)
 assert.equal(a.at,result.skip)
 verify(c,b,ctx)
 for(const change of [s=>s.b.units[0].hp--,s=>s.b.units[0].moves=['Tackle'],s=>s.ctx.lab.key='power',s=>s.ctx.lab.actions.push('guard'),
  s=>s.ctx.lab.actions=[],s=>s.ctx.lab=null,s=>s.ctx.lab.key='toString',s=>s.ctx.kind='tower',s=>s.ctx.lab.actions='bad',
  s=>s.b.manual=false,s=>s.b.time++,s=>s.b.practice=false,s=>s.ctx.lab.actions.push('Water Gun','Water Gun')]){
  const wrong=structuredClone(save(c,b,ctx))
  change(wrong)
  assert.ok(!restoreSave(wrong),change.toString())
 }
 assert.ok(practiceChoice(b,ctx.lab,'Water Gun'))
 assert.ok(!a.status.recharge&&a.hp<a.max);assert.equal(active(b),d)
 assert.ok(b.time>result.skip&&b.time<result.ticks)
 assert.equal(a.at,result.ticks);assert.ok(drillValid(b,ctx))
})
