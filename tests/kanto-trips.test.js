import test from 'node:test'
import assert from 'node:assert/strict'
import {viridian,visit,save,verify,fresh} from './kanto-path.mjs'
import {follow} from './kanto-guide.mjs'
import {replayLesson} from '../src/kanto/oak.js'
import {missedCatch,encounter,need,contract,captureMessage,prepareExpedition,settle,skipLesson} from '../src/campaign.js'
import {restoreSave} from '../src/saves.js'
import {catalogByKey,contextOf} from '../src/story.js'
import {species} from '../src/roster.js'

function trip(c,id){
 const q=missedCatch(c)
 assert.ok(q)
 const ctx={...contextOf(q),routeCatch:id}
 assert.equal(need(c,contract(c,ctx)),'')
 const b=encounter(c,ctx)
 assert.equal(b.desc,contract(c,ctx).talk[0][1])
 assert.ok(b.desc.includes(species[id].name))
 assert.doesNotMatch(b.desc,/Choose a trail/)
 const resumed=save(c,structuredClone(b),ctx)
 resumed.b.desc=q.details
 assert.equal(restoreSave(resumed).b.desc,b.desc)
 assert.ok(captureMessage(c,b,ctx,id).includes('join your party'))
 return {b,ctx}
}
function coached(c,b,ctx){
 verify(c,b,ctx)
 for(let n=0;!b.end;n++){
  assert.ok(n<80)
  follow(b)
  verify(c,b,ctx)
 }
 assert.equal(b.end,'win')
}
test('All starters can finish both skipped catches in Viridian, with no money or balls. Each earned partner arrives once',()=>{
 for(const id of [1,4,7,25])for(const pick of [19,69]){
  const c=viridian(id,481+pick)
  c.bag={};c.coins=0
  const before=structuredClone(prepareExpedition(c))
  const original=structuredClone(c)
  for(const target of [16,pick]){
   const {b,ctx}=trip(c,target)
   coached(c,b,ctx)
   const play=structuredClone(b)
   const reward=settle(c,b,ctx)
   assert.equal(reward.arrivals.length,1)
   assert.equal(c.box.at(-1).id,target)
   assert.equal(c.box.at(-1).met.place,target===16?'r1':'meadow')
   assert.ok(!c.skipped.includes(ctx.main))
   assert.equal(need(c,contract(c,ctx)),'This catch is no longer available.')
   verify(c,b,ctx)
   const earned=structuredClone(c)
   assert.equal(settle(c,b,ctx),reward)
   assert.equal(settle(c,play,ctx).arrivals.length,0)
   assert.deepEqual(c,earned)
   assert.equal(restoreSave(save({...c,skipped:[...c.skipped,ctx.main]},b,ctx)),null)
   assert.equal(c.box[0].xp,original.box[0].xp)
   for(const k of ['place','bag','coins','wins','day','hour','seed','done','expeditions'])assert.deepEqual(c[k],original[k])
  }
  assert.deepEqual(c.box.map(m=>m.id),[id,16,pick])
  assert.equal(missedCatch(c),undefined)
  const now=prepareExpedition(c)
  for(const k of ['level','map','rare','enemy','place','region'])assert.deepEqual(now[k],before[k])
 }
})
test('Taking the trip is optional after either missed stop. Practice never promises a permanent catch',()=>{
 const c=fresh(1,58)
 assert.equal(missedCatch(c),undefined)
 assert.ok(skipLesson(c,'duel'))
 const ctx=contextOf(catalogByKey.catch),b=encounter(c,ctx)
 coached(c,b,ctx)
 settle(c,b,ctx)
 assert.ok(skipLesson(c,'catch2'))
 assert.ok(skipLesson(c,'relay'))
 assert.equal(missedCatch(c).key,'catch2')
 visit(c,'forest')
 assert.equal(missedCatch(c),undefined)
 visit(c,'viridian')
 assert.equal(missedCatch(c).key,'catch2')
 const replay=replayLesson(c,'catch2')
 assert.match(captureMessage(c,replay.b,replay.ctx,19),/Practice catch/)
 const init=structuredClone(c)
 coached(c,replay.b,replay.ctx)
 assert.equal(settle(c,replay.b,replay.ctx).arrivals.length,0)
 assert.deepEqual(c,init)
 const real=trip(c,69)
 for(const change of [{routeCatch:19},{routeCatch:150},{routeCatch:16},{replay:true},{main:0},{main:undefined,kind:'sandbox'}]){
  assert.equal(restoreSave(save(c,real.b,{...real.ctx,...change})),null)
 }
 real.b.end='loss'
 assert.match(settle(c,real.b,real.ctx).text,/again/)
 verify(c,real.b,real.ctx)
 assert.deepEqual(c,init)
 const next=trip(c,69)
 coached(c,next.b,next.ctx)
 assert.equal(settle(c,next.b,next.ctx).arrivals.length,1)
 assert.equal(missedCatch(c),undefined)
 assert.deepEqual(c.box.map(m=>m.id),[1,16,69])
})
test('A field trip cannot turn an incidental catch into a reward, heal a fainted team, or start from another town',()=>{
 const c=viridian(4)
 const {b,ctx}=trip(c,16)
 const q=contract(c,ctx)
 c.box[0].condition=0
 assert.match(need(c,q),/Heal/)
 delete c.box[0].condition
 b.end='win'
 const before=structuredClone(c)
 assert.equal(settle(c,b,ctx).arrivals.length,0)
 assert.deepEqual(c,before)
 visit(c,'forest')
 assert.match(need(c,q),/no longer/)
 assert.equal(restoreSave(save(c,b,ctx)),null)
})

test('One or two of Oak’s partners can be on loan during the relay and never enter the PC',()=>{
 for(const skip of [2,4,6]){
  const c=fresh(7,1324)
  assert.ok(skipLesson(c,'duel'))
  for(const key of ['catch','catch2']){
   const ctx=contextOf(catalogByKey[key])
   if(skip&(1<<ctx.main)){assert.ok(skipLesson(c,key));continue}
   c.grassPick=69
   const b=encounter(c,ctx)
   coached(c,b,ctx)
   settle(c,b,ctx)
  }
  const ctx={main:3},b=encounter(c,ctx)
  const box=c.box.map(m=>m.id)
  const loans=b.units.filter(v=>!v.side&&v.nickname?.startsWith('Oak’s '))
  assert.deepEqual(loans.map(u=>u.id),skip===6?[16,19]:skip===4?[19]:[16])
  const borrowed=loans[0]
  const id=borrowed.id
  borrowed.id=1
  assert.equal(restoreSave(save(c,b,ctx)),null)
  borrowed.id=id
  const size=b.playerCount
  b.playerCount--
  assert.equal(restoreSave(save(c,b,ctx)),null)
  b.playerCount=size
  coached(c,b,ctx)
  assert.ok(b.coach.swapped)
  const r=settle(c,b,ctx)
  assert.equal(r.arrivals.length,0)
  assert.deepEqual(c.box.map(m=>m.id),box)
  assert.deepEqual(c.caught,box)
  assert.ok(r.growth.every(g=>g.index<box.length))
  assert.equal(c.place,'viridian')
  assert.equal(missedCatch(c).n,skip===4?2:1)
  verify(c,b,ctx)
 }
})
test('Imported wild hunts and Oak’s scripted return trips cannot borrow each other’s reward rules',()=>{
 const c=viridian(4,933),expedition=prepareExpedition(c),b=encounter(c,{expedition})
 verify(c,b,{expedition})
 for(const extras of [{routeCatch:16},{key:'catch'},{tutorial:'catch'},{league:2}]){
  const ctx={expedition:{...expedition,...extras}}
  assert.equal(contract(c,ctx),undefined)
  assert.equal(restoreSave(save(c,b,ctx)),null)
 }
 const trip={main:1,routeCatch:16}
 for(const extra of [{kind:'tower'},{side:0},{league:0},{expedition}])assert.equal(contract(c,{...trip,...extra}),undefined)
})
