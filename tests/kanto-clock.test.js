import test from 'node:test'
import assert from 'node:assert/strict'
import {checkPlan,replayBranch} from './kanto-adapt.mjs'
import {clockLoss,recordExchange,checkReturn} from './kanto-clock.mjs'
import {sixthBadgeClock} from './clock-route.mjs'

test('Misty sixth, Squirtle on Standard. Keep the 48-round loss, recover and earn the remaining Badges and title',()=>{
 const {record,attempts,champion}=sixthBadgeClock()
 assert.equal(attempts[1].data.c.losses,attempts[0].data.c.losses+1)
 assert.equal(champion.ending,'Research')
 const mutate=fn=>{
  const r=structuredClone(record)
  fn(r)
  assert.throws(()=>checkPlan(r))
 }
 mutate(r=>r.attempts=2)
 mutate(r=>r.clock.rounds=49)
 mutate(r=>r.clock.hits[1].damage=0)
 mutate(r=>r.clock.hits[0].round=1)
 mutate(r=>r.clock.key='gym2')
 mutate(r=>r.clock.fee=-1)
 assert.throws(()=>replayBranch({},Error(record.first),()=>({
  log:{clock:record.clock,battles:attempts.slice(0,3).map(a=>a.stats)}
 })),/defeat the opponent/)
})

test('The campaign check still rejects a loop, unearned recovery, fake damage and a second timeout',()=>{
 const c={day:2,losses:1,coins:879,order:[0],box:[{}],lastCenter:'cerulean',badges:[],done:[0,1]}
 const b={objective:'duel',label:'Gym',round:49,end:'loss',reason:'The battle ended after 48 rounds.',
  units:[{side:0,uid:1,hp:4},{side:1,uid:2,hp:8}]}
 const hits=[null,null]
 const hit={type:'hp',move:'Tackle',by:1,uid:2,amount:9}
 b.events=[{...hit,amount:-6},{...hit,amount:0},{...hit,by:2},{...hit,move:''},{...hit,uid:7}]
 recordExchange(b,hits,48)
 assert.deepEqual(hits,[null,null])
 const data={c,b,q:{key:'gym1',gym:true},attempt:1,hits,expected:'Time limit reached in Run Gym',label:'Run'}
 b.events=[hit]
 recordExchange(b,hits,48)
 assert.throws(()=>clockLoss(data))
 b.events=[{...hit,by:2,uid:1}]
 recordExchange(b,hits,48)
 const actual=clockLoss(data)
 for(const patch of [{prior:actual},{expected:''},{label:'Other'},{q:{gym:false}},{c:{...c,league:{}}}])assert.throws(()=>clockLoss({...data,...patch}))
 for(const patch of [{round:50},{reason:''},{end:'win'},{objective:'survive'},{community:true},{units:[b.units[1]]}])assert.throws(()=>clockLoss({...data,b:{...b,...patch}}))
 const after={...c,day:3,hour:7,coins:792,losses:2,place:'cerulean'}
 assert.equal(checkReturn(after,{blackout:87},actual).attempt,2)
 for(const patch of [{coins:879},{place:'pallet'},{hour:8},{badges:[1]},{done:[0,1,7]},{box:[{condition:.5}]},{box:[{fieldAilments:{sleep:1}}]}])assert.throws(()=>checkReturn({...after,...patch},{blackout:87},actual))
})
