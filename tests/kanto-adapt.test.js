import test from 'node:test'
import assert from 'node:assert/strict'
import {checkPlan,replayBranch} from './kanto-adapt.mjs'

test('A backup plan must earn its wins from the same checkpoint. Unexpected errors cannot select another team',()=>{
 const plan={seed:83,id:7,profile:'trained',order:[5,0,3,4,2,6,1],checkpoint:'same prior turn',difficulty:'Expert'}
 const played=[]
 const {record}=replayBranch(plan,Error('Stalled at gym1'),o=>{
  assert.deepEqual({...o,profile:'trained',indigo:undefined,leagueStudy:undefined,coverageAdvice:undefined},
   {...plan,indigo:undefined,leagueStudy:undefined,coverageAdvice:undefined})
  played.push(o.profile)
  if(played.length===1)throw Error('Stalled at gym1')
  return {log:{battles:[{key:'gym1',won:false},{key:'gym1',won:true}]}}
 })
 assert.deepEqual(played,['berries','casual'])
 assert.equal(record.attempts,2)
 assert.deepEqual(record.failed,['Stalled at gym1','Stalled at gym1'])
 checkPlan(record)
 for(const error of [Error('Invalid save'),Error('Stalled at unknown'),Error('A field is unreachable')]){
  assert.throws(()=>replayBranch(plan,error,()=>assert.fail('No recovery expected')),e=>e===error)
  assert.throws(()=>replayBranch(plan,Error('Stalled at gym1'),()=>{throw error}),e=>e===error)
 }
 assert.throws(()=>replayBranch(plan,Error('Stalled at gym1'),()=>{throw Error('Stalled at gym1')}),/No winning plan/)
 assert.throws(()=>replayBranch(plan,Error('Stalled at gym1'),()=>({log:{battles:[{key:'gym1',won:false}]}})),/defeat the opponent/)
 assert.throws(()=>replayBranch(plan,Error('Time limit reached in test'),()=>({log:{}})),/No legal recovery/)
})

test('After other strategies fail the trainer can decline move suggestions without changing the earned save or skipping a fight',()=>{
 const attempt={seed:47,id:4,profile:'trained',order:[2,3,5,4,6,0,1],checkpoint:'earned sixth Badge',difficulty:'Expert'}
 const fail=Error('Stalled at gym1')
 const again=reminders=>replayBranch(attempt,fail,o=>{
  for(const key of ['seed','id','order','checkpoint','difficulty'])assert.deepEqual(o[key],attempt[key])
  if(o.tipLimit!==0)throw fail
  return {log:{battles:[{key:'gym1',won:true}],reminders}}
 })
 const {record}=again([])
 assert.equal(record.tipLimit,0)
 assert.equal(record.failed.length,4)
 checkPlan(record)
 assert.throws(()=>checkPlan({...record,tipLimit:2}))
 assert.throws(()=>again([['7',6,'Tackle','Solar Beam']]),/suggested attack/)
})

test('League retries distinguish training during a search from actually deploying a new partner',()=>{
 const error=Error('Failed to win the Pokémon League')
 const sample=extra=>replayBranch({},error,opts=>{
  assert.ok(opts.leagueStudy)
  return {log:{battles:Array.from({length:4},()=>({league:0,won:true})),...extra}}
 }).record
 assert.throws(()=>sample({}),/must actually train/)
 const searches=[{id:12,place:'forest',hunts:6,caught:true}]
 const trained=sample({leagueSearches:searches})
 assert.deepEqual(trained.partners,[])
 assert.deepEqual(trained.searches,searches)
 checkPlan(trained)
 const recruited=sample({leagueStudy:[{id:101}]})
 checkPlan(recruited)
 assert.deepEqual(recruited.partners,[101])
 assert.deepEqual(recruited.searches,[])
 assert.throws(()=>checkPlan({...trained,searches:[]}))
 assert.throws(()=>checkPlan({...trained,searches:[{...searches[0],hunts:7}]}))
 assert.throws(()=>checkPlan({...recruited,partners:[152]}))
})
