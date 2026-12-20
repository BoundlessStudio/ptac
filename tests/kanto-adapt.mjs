// A failed plan and an impossible route are different findings. Start every
// alternative from the last earned branch. Never retry assertions, bad saves,
// missing encounters, or a battle stuck without active damage on both sides.
import assert from 'node:assert/strict'
import {playJourney} from './kanto-player.mjs'
import {catalogByKey} from '../src/story.js'

const cup='Failed to win the Pokémon League'
const rival='Stalled at summit'
// The Move Reminder offers options. Accepting every suggestion can
// surrender a team's ranged attacks. Compare with keeping the known kit
// and with taking only the first suggestion, on the same earned save.
const plans=[{profile:'berries'},{profile:'casual'},{profile:'natural'},
 {profile:'trained',tipLimit:0},{profile:'trained',tipLimit:1},
 {profile:'berries',tipLimit:0},{profile:'prepared',tipLimit:1}]
const encounterOf=reason=>reason===cup?'league':reason.startsWith('Stalled at ')?reason.slice(11):''
const eligible=reason=>reason===cup||Object.hasOwn(catalogByKey,encounterOf(reason))
const countWins=(journey,key)=>{
 const games=journey.log.battles.filter(b=>key==='league'?b.league===0:b.key===key)
 assert.ok(games.length&&games.at(-1).won,'A replay must defeat the opponent that stopped it')
 return games.length
}

export function replayBranch(attempt,error,play=playJourney){
 const first=error.message
 if(first.startsWith('Time limit reached in ')){
  const journey=play({...attempt,coverageAdvice:true,retryClock:first})
  if(journey.log.clock){
   const clock=journey.log.clock,key=clock.key
   const games=journey.log.battles.filter(v=>v.key===key)
   const loss=games[clock.attempt-1]
   assert.ok(loss&&!loss.won&&loss.rounds===48&&loss.reason==='The battle ended after 48 rounds.')
   const record={first,clock,key,attempts:countWins(journey,key)}
   checkPlan(record)
   return {journey,record}
  }
  assert.ok(journey.log.recoveries?.length,'No legal recovery for '+first)
  return {journey,record:{first,recoveries:journey.log.recoveries}}
 }
 if(!eligible(first))throw error
 const failed=[first]
 const retry=options=>{
  try{return play({...attempt,...options})}catch(e){
   if(!eligible(e.message))throw e
   failed.push(e.message)
  }
 }
 const key=encounterOf(first)
 if(first===rival||first===cup){
  const journey=retry({indigo:first===rival,leagueStudy:true})
  if(journey){
   const attempts=countWins(journey,key)
   const record={first,attempts}
   if(first===rival)assert.ok(attempts>=3)
   else{
    const {leagueStudy=[],leagueSearches=[]}=journey.log
    assert.ok(leagueStudy.length||leagueSearches.length,'A League retry must actually train or change the team')
    record.partners=leagueStudy.map(a=>a.id)
    record.searches=leagueSearches
   }
   return {journey,record}
  }
 }
 // Only change choices a player can make, including Berry use, formation
 // and how many moves to relearn. Keep every original rule and opponent.
 for(const plan of plans){
  const journey=retry({...plan,indigo:true,leagueStudy:true,coverageAdvice:true})
  if(!journey)continue
  if(plan.tipLimit===0)assert.ok(!journey.log.reminders?.length,'The original kit received a suggested attack')
  return {journey,record:{first,failed,...plan,key,attempts:countWins(journey,key)}}
 }
 throw new Error('No winning plan from this checkpoint. '+failed.join(' / '),{cause:error})
}

export function checkPlan(r){
 if(r.clock){
  const {clock,key,attempts}=r
  assert.match(r.first,/^Time limit reached in /)
  assert.equal(key,clock.key)
  assert.match(key,/^gym[0-7]$/)
  assert.equal(clock.rounds,48)
  assert.ok(Number.isInteger(clock.attempt)&&clock.attempt>=1)
  assert.ok(Number.isInteger(attempts)&&attempts>clock.attempt&&attempts<=16)
  assert.ok(Number.isInteger(clock.fee)&&clock.fee>=0&&Number.isInteger(clock.day)&&clock.day>=2&&clock.center)
  for(const side of [0,1]){
   const hit=clock.hits[side]
   assert.ok(hit.move&&hit.damage>0&&hit.round>=37&&hit.round<=48)
  }
  return
 }
 if(r.profile){
  assert.ok(plans.some(o=>o.profile===r.profile&&o.tipLimit===r.tipLimit))
  assert.ok(r.failed.length&&r.failed[0]===r.first&&r.failed.every(eligible))
  assert.equal(r.key,encounterOf(r.first))
  assert.ok(r.attempts>=1&&r.attempts<=(r.key==='league'?18:16))
 }else if(r.first===rival)assert.ok(r.attempts>=3&&r.attempts<=16)
 else{
  assert.equal(r.first,cup)
  assert.ok(r.attempts>=4&&r.attempts<=18)
  assert.ok(r.partners.length||r.searches.length)
  for(const id of r.partners)assert.ok(Number.isInteger(id)&&id>=1&&id<=151)
  for(const search of r.searches){
   assert.ok(Number.isInteger(search.id)&&search.id>=1&&search.id<=151)
   assert.ok(Number.isInteger(search.hunts)&&search.hunts>=1&&search.hunts<=6)
   assert.ok(search.place&&typeof search.caught==='boolean')
  }
 }
}
