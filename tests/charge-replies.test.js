import {test} from 'node:test'
import assert from 'node:assert/strict'
import {moves} from '../src/rules.js'
import {active,act,move} from '../src/combat.js'
import {possibleBreaks,orderPanel,counterPlan,counter} from '../src/orders.js'
import {preview,needsWarning} from '../src/planning.js'
import {repliesSetup} from './charge-fixture.mjs'
import {transform,revert} from '../src/transform.js'

const check=({b,u,m,i})=>{
 const saved=structuredClone(b)
 const replies=possibleBreaks(b,u.uid,m,i)
 assert.deepEqual(b,saved,'Reviewing an option cannot advance the queue or roll a new result')
 return replies
}
test('Counterplay warns about real push, pull, sleep, stun, interruption and knockout opportunities',()=>{
 for(const [name,reason] of [['Magnetic Tug','move'],['Flame Burst','move'],['Thunder Wave','stun'],['Sing','sleep'],['Feint','interrupt'],['Ember','KO']]){
  const f=repliesSetup(9,name),{b,u,v,m,i}=f
  if(name==='Ember')u.hp=5
  const [reply]=check(f)
  assert.equal(reply?.cause,reason,name)
  assert.equal(reply.uid,v.uid)
  assert.equal(reply.tick,7)
  assert.ok(!needsWarning(preview(b,u,m,b.tiles[i])),'An available counter is not a guaranteed interruption')
  assert.ok(act(b,m,i))
  assert.equal(active(b),v)
  assert.ok(b.casts.length)
  if(reply.step)assert.ok(move(b,reply.from))
  assert.ok(act(b,moves[reply.move],reply.aim))
  assert.equal(b.casts.length,0)
  assert.ok(b.log.some(s=>s.includes('lost its charge')),name)
 }
})
test('Ditto gains a real charge interruption only while it has the matching form',()=>{
 const f=repliesSetup(132),{b,u,v,other,m,i}=f
 v.moves=['Transform']
 other.moves=['Flame Burst','Harden','Sunny Day','Tailwind']
 assert.deepEqual(check(f),[])
 assert.ok(transform(v,other))
 const [reply]=check(f)
 assert.equal(reply?.uid,v.uid)
 assert.equal(reply.move,'Flame Burst')
 assert.equal(reply.cause,'move')
 revert(v)
 assert.deepEqual(check(f),[])
 assert.ok(transform(v,other))
 assert.ok(act(b,m,i))
 assert.equal(active(b),v)
 if(reply.step)assert.ok(move(b,reply.from))
 assert.ok(act(b,moves[reply.move],reply.aim))
 assert.ok(!b.casts.some(c=>c.uid===u.uid))
})
test('An enemy must have a real turn with energy and a clear legal target before impact',()=>{
 for(const update of [
  ({v,m})=>v.at=m.delay,
  ({v,m})=>v.at=m.delay+1,
  ({v})=>v.status.stun=1,
  ({v})=>v.status.sleep=1,
  ({v})=>v.energy=0,
  ({v})=>{v.status.poison=1;v.hp=1},
  ({v})=>v.hp=0,
  ({v})=>{v.i=54;v.steps=1},
  ({b})=>{b.tiles[49].prop='wall';b.units[2].steps=0},
  ({b})=>b.weather='Sun',
  ({b})=>b.lesson=0,
  ({u})=>u.energy=0,
  ({v})=>v.moves[0]='Sky Attack'
 ]){
  const f=repliesSetup()
  update(f)
  assert.deepEqual(check(f),[],String(update))
 }
})
test('A reachable movement option is flagged separately and can be used in battle',()=>{
 const f=repliesSetup(126,'Flame Burst'),{b,u,v,m,i}=f
 v.i=54
 const [reply]=check(f)
 assert.ok(reply?.step)
 assert.match(orderPanel(b,m,b.tiles[i]),/Could interrupt Bulbasaur · Flame Burst after moving/)
 assert.ok(act(b,m,i))
 assert.equal(active(b),v)
 assert.ok(move(b,reply.from))
 assert.ok(act(b,moves[reply.move],reply.aim))
 assert.ok(b.log.some(s=>s.includes('lost its charge')))
})
test('The turn panel checks the selected walk before predicting an interruption, with or without a cached reply',()=>{
 const f=repliesSetup(126,'Flame Burst'),{b,u,v,m,i}=f
 const field=structuredClone(b)
 assert.ok(move(field,37))
 const step={position:{field},aim:i}
 const before=structuredClone({b,field})
 const expected=possibleBreaks(field,u.uid,m,i)
 const fresh=orderPanel(b,m,b.tiles[i],step)
 const cached=orderPanel(b,m,b.tiles[i],{...step,replies:expected})
 assert.equal(fresh,cached)
 assert.equal(expected.length,1)
 assert.equal(expected[0].aim,37)
 assert.ok(fresh.includes('Could interrupt'))
 assert.ok(fresh.includes('Solar Beam · Preview'))
 assert.deepEqual({b,field},before)
 assert.ok(!orderPanel(b).includes('Could interrupt'))
 assert.equal(counter(b,v.uid),undefined,'no charge until confirmed')
 assert.ok(act(field,m,i))
 assert.equal(active(field).uid,expected[0].uid)
 assert.ok(act(field,moves[expected[0].move],expected[0].aim))
 assert.equal(field.casts.length,0)
})

test('A blocked shove is no threat, unless it can actually knock out the charging partner',()=>{
 const f=repliesSetup(126,'Flame Burst')
 f.v.steps=0;f.b.tiles[47].prop='wall'
 assert.deepEqual(check(f),[])
 f.u.hp=2
 assert.equal(check(f)[0]?.cause,'KO')
})
test('A sleeping opponent can wake on damage. An ally gets the revised count during a charge',()=>{
 const f=repliesSetup(),{b,u,ally,v,m,i}=f
 v.status.sleep=2;v.status.poison=2;ally.at=3
 const reply=check(f)[0]
 assert.equal(reply?.tick,7)
 assert.ok(act(b,m,i));assert.equal(active(b),ally)
 const saved=structuredClone(b)
 assert.equal(possibleBreaks(b,u.uid)[0]?.tick,4)
 assert.match(orderPanel(b),/Could interrupt Bulbasaur/)
 assert.deepEqual(b,saved)
})
test('Real immunities and berry use remove false interruption warnings',()=>{
 for(const [id,item] of [[27,''],[7,'Lum Berry']]){
  const f=repliesSetup(9,'Thunder Wave',id)
  f.u.held=item
  assert.deepEqual(check(f),[])
 }
})

test('The player can walk to stop a charge and can decline without spending a turn',()=>{
 const {b,u,v}=repliesSetup(9,'Magnetic Tug',25)
 v.i=54;u.moves=['Thunder Wave','Harden','Sunny Day','Tailwind'];v.at=75
 b.casts.push({uid:v.uid,name:'Hydro Pump',at:30,i:u.i,first:true,full:true})
 const original=structuredClone(b)
 assert.equal(counter(b,v.uid),undefined)
 const answer=counterPlan(b,v.uid)
 assert.ok(answer.step)
 assert.equal(answer.m.name,'Thunder Wave')
 assert.equal(answer.from,51)
 assert.deepEqual(b,original)
 u.moved=true
 assert.equal(counterPlan(b,v.uid),undefined)
 u.moved=false
 b.tiles[51].kind='lava'
 u.steps=3
 assert.equal(counterPlan(b,v.uid),undefined,'Do not walk into lava to interrupt a charge')
 b.tiles[51].kind='grass'
 u.status.snare=1
 assert.equal(counterPlan(b,v.uid),undefined)
 delete u.status.snare
 assert.ok(move(b,answer.from))
 assert.ok(act(b,answer.m,answer.i))
 assert.equal(b.casts.length,0)
 assert.ok(b.log.some(s=>s.includes('Blastoise lost its charge')))
})

