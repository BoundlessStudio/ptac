// Start from Oak, following the same Gym-order branch as the full sweep.
// No edited HP, modified opponents, artificial clock or fabricated result.
import assert from 'node:assert/strict'
import {mixSeed} from '../src/wild-odds.js'
import {restoreSave} from '../src/saves.js'
import {playJourney} from './kanto-player.mjs'
import {save,verify} from './kanto-path.mjs'
import {checkPlan,replayBranch} from './kanto-adapt.mjs'

export const clockRoute={id:7,pick:19,profile:'trained',difficulty:'Standard',path:'Rescue',route:'Research',
 late:true,seed:mixSeed(0xbad6e+19),fieldTips:true,compact:true,order:[5,0,3,2,6,1,4]}

export function sixthBadgeClock(){
 const run={...clockRoute,directOpening:true,confirmedLevels:{0:{viridian:4,pewter:4,celadon:4}}},order=run.order
 let checkpoint
 for(let depth=1;depth<=5;depth++){
  const prior=order.slice(0,depth)
  const {c}=playJourney({...run,checkpoint,order:[...prior,...order.filter(g=>!prior.includes(g)).sort()],stopAfter:depth})
  verify(c)
  assert.deepEqual(c.badges,prior)
  checkpoint=JSON.stringify(save(c))
 }
 const attempts=[]
 const replay={...run,order,checkpoint,stopAfter:6}
 let limit
 try{playJourney(replay)}catch(error){limit=error}
 assert.equal(limit?.message,'Time limit reached in 7-Standard-Research Cerulean Gym')
 replay.onBattle=({c,b,ctx,q,stats})=>{
  if(q.key!=='gym1')return
  verify(c,b,ctx)
  const data=structuredClone(save(c,b,ctx))
  assert.ok(restoreSave(structuredClone(data)))
  attempts.push({data,stats})
 }
 const {journey,record}=replayBranch(replay,limit)
 checkPlan(record)
 // Route 5 now yields a low-level Voltorb. Keep the original clock loss,
 // then play out the extra reserve training and the new winning rematch.
 assert.ok(journey.log.battles.some(b=>b.key==='hunt'&&b.caught.includes(100)))
 assert.ok(journey.log.battles.some(b=>b.key==='hunt'&&b.label.includes('Route 22')&&b.party.at(-1)[0]===100))
 assert.deepEqual(attempts.map(({stats})=>[stats.rounds,stats.won]),[[7,false],[48,false],[5,false],[5,true]])
 const loss=attempts[1].data
 assert.equal(loss.b.end,'loss')
 assert.equal(loss.b.reason,'The battle ended after 48 rounds.')
 assert.deepEqual(loss.b.units.filter(u=>u.hp).map(u=>[u.id,u.hp]),[[79,95],[117,31]])
 assert.equal(loss.c.place,'cerulean')
 assert.equal(loss.c.badges.length,5)
 assert.equal(loss.c.day,19)
 assert.ok(loss.c.order.every(i=>!loss.c.box[i].fieldAilments&&(loss.c.box[i].condition??1)===1))
 assert.equal(record.clock.fee,291)
 assert.deepEqual(record.clock.hits.map(h=>[h.round,h.move,h.damage]),[[48,'Mud Shot',38],[48,'Bubble',8]])
 assert.equal(record.attempts,4)
 assert.deepEqual(journey.c.badges,order.slice(0,6))
 const finale=playJourney({...run,order,checkpoint:JSON.stringify(save(journey.c))})
 verify(finale.c)
 assert.ok(finale.c.hall)
 assert.deepEqual(finale.c.badges,[...order,7])
 return {attempts,record,loss,champion:finale.c}
}
