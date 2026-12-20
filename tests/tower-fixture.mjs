import {saveTag} from '../src/saves.js'
import assert from 'node:assert/strict'
import {newRun,runBattle,prizeFor} from '../src/challenges.js'
import {pickRental,beginTower,offersFor,recruitTower,takeSupply} from '../src/tower.js'

export function draftPair(c,pair=[0,1]){
 const r=newRun(c,'tower')
 for(const i of pair)assert.ok(pickRental(r,i))
 r.phase='preview'
 assert.ok(beginTower(c,r))
 return r
}
export function clearFloor(c,run,arrange){
 const b=runBattle(run)
 arrange?.(b)
 b.end='win';b.reason='Test victory'
 const ctx={kind:'tower',run}
 const result=prizeFor(c,b,ctx)
 assert.ok(result.next,result.text)
 return {next:result.next,state:{...saveTag,home:false,c,b,ctx}}
}
export function reachFloor(c,cleared,{pair=[0,1],offer=0,supply=0}={}){
 let run=draftPair(c,pair)
 while(run.n<cleared){
  const {next}=clearFloor(c,run)
  const slot=offer<0||next.squad.length===6?-1:offersFor(next)[offer].slot
  assert.ok(recruitTower(next,slot))
  if(next.phase==='supply')assert.ok(takeSupply(next,supply))
  run=next
 }
 return run
}
