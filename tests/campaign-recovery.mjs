// Exhaust recovery at the campaign's mandatory gates separately from the
// simulator. Each fixture constructs the legal battle through the game and
// forces its outcome so even a perfect team tests every defeat branch.
import assert from 'node:assert/strict'
import {writeFileSync,mkdirSync} from 'node:fs'
import {viridian,clearBattle,save,verify,solutions} from './kanto-path.mjs'
import {restoreSave} from '../src/saves.js'
import {mapPriority} from '../src/kanto/world-ui.js'
import {unmet,leagueNext,investigation,pendingChoice} from '../src/kanto/progress.js'
import {travelPlan,startPuzzle,puzzleMove} from '../src/kanto/travel.js'
import {enterLeague,leagueContext,leaveLeague} from '../src/kanto/league.js'
import {travel,decide,contract,need} from '../src/campaign.js'
import {complete,catalogByKey,contextOf} from '../src/story.js'
import {health,derive} from '../src/roster.js'

const sample=process.argv.includes('--sample')
const report={journeys:0,losses:0,leagueLosses:0,reloads:0,choices:0,trips:0,brokenPuzzles:0,byKey:{},endings:{}}
const restore=c=>{
 const data=restoreSave(JSON.parse(JSON.stringify(save(c))))
 assert.ok(data,'Save refused at '+c.place+' after '+c.done.length+' main encounters')
 report.reloads++
 return data.c
}
const groups=['Research','Rescue','League']
const plans=['case-first','gym-first','between']
const intros=['fossils','harbor','bridge']
function schedule(first,spacing,timing,offset){
 const lessons=Array.from({length:7},(_,i)=>(first+spacing*i)%7).flatMap(i=>['coach'+i,'gym'+i])
 const reports=[...intros.slice(offset),...intros.slice(0,offset)]
 const clues=[reports[0],reports[1],'raid','scope','fuji']
 const approaches=['west','riverside','ship']
 const tower=['farewell',reports[2],'lift','employees','signal','takeover']
 const list=timing===0?[...clues,...approaches,...tower,...lessons]:
  timing===1?[...lessons,...approaches,...clues,...tower]:
   [lessons[0],lessons[2],...approaches,lessons[3],...clues,lessons[1],...lessons.slice(4,10),...tower,...lessons.slice(10)]
 if(timing===2)list.splice(3,0,'boulder')
 list.push('coach7','gym7')
 if(timing!==2)list.push('boulder')
 return [...list,'gate','summit']
}
function run({starter,group,path,timing,first,index}){
 const agenda=schedule(first,1+index%6,timing,index%3)
 assert.equal(agenda.length,33)
 assert.equal(new Set(agenda).size,33)
 let c=viridian(starter,88300+index)
 function reach(id){
  for(let attempt=0;c.place!==id;attempt++){
   assert.ok(attempt<20,'Travel loop going to '+id)
   const plan=travelPlan(c,id)
   assert.ok(plan.to&&!plan.blocked,'Blocked going to '+id+' from '+c.place)
   if(plan.puzzle){
    assert.equal(plan.to,'victory')
    assert.ok(startPuzzle(c,plan.to))
    assert.equal(puzzleMove(c,'left'),false)
    c=restore(c)
    report.brokenPuzzles++
    for(const input of solutions.victory){
     assert.ok(puzzleMove(c,input))
     c=restore(c)
    }
    assert.ok(c.opened.includes('victory'))
   }
   assert.ok(travel(c,id))
   report.trips++
  }
 }
 for(const [n,key] of agenda.entries()){
  const q=catalogByKey[key],ctx=contextOf(q)
  assert.equal(unmet(c,q),'',key)
  if(key==='lift')assert.equal(investigation(c).found,3)
  if(key==='raid')assert.equal(investigation(c).found,2)
  if(key==='coach7')assert.equal(c.badges.length,7)
  reach(q.place)
  // Explicit empty supplies, no spare partners and no money on alternate
  // losses. This state is accepted by the loader before the battle starts.
  c.coins=[0,1,9,10,99,101,10000][(index+n)%7]
  c.bag={}
  c=restore(c)
  const {day,lastCenter,coins}=c
  const prior={badges:c.badges.slice(),done:c.done.slice(),commitment:c.commitment}
  const loss=clearBattle(c,ctx,{loss:true,check:first===0})
  assert.equal(loss.r.blackout,Math.floor(coins/10))
  assert.equal(c.coins,coins-Math.floor(coins/10))
  assert.equal(c.place,lastCenter)
  assert.equal(c.day,day+1);assert.equal(c.hour,7)
  assert.deepEqual(c.done,prior.done);assert.deepEqual(c.badges,prior.badges)
  assert.equal(c.commitment,prior.commitment)
  assert.equal(c.box.length,1)
  assert.equal(health(c.box[0]),derive(c.box[0]).max)
  assert.ok(!pendingChoice(c))
  c=restore(c)
  report.losses++;report.byKey[key]=(report.byKey[key]||0)+1
  assert.equal(unmet(c,q),'',key+' inaccessible after defeat')
  reach(q.place)
  assert.equal(need(c,contract(c,ctx)),'')
  clearBattle(c,ctx,{check:first===0})
  assert.ok(complete(c,q))
  const next=pendingChoice(c)
  if(next){
   assert.ok(['takeover','fossils'].includes(next.key))
   c=restore(c)
   assert.equal(pendingChoice(c).key,key)
   assert.ok(!travel(c,'pallet'))
   const chosen=next.key==='takeover'?group:path
   assert.ok(decide(c,next.n,chosen))
   assert.ok(!decide(c,next.n,chosen))
   assert.equal(c.flags[next.n],chosen)
   assert.ok(!pendingChoice(c))
   report.choices++
  }
  c=restore(c)
  if(key==='gym7'){
   const destination=timing===2?'victory':'fuchsia',goal=mapPriority(c)
   assert.equal(goal.action,'pin:'+destination)
   assert.equal(goal.path,true)
   assert.equal(goal.tag,catalogByKey[timing===2?'gate':'boulder'].title)
   const plan=travelPlan(c,destination)
   assert.ok(plan.to&&!plan.blocked)
  }
  if(key==='gate')assert.equal(mapPriority(c).action,'mission:summit')
  if(key==='summit')assert.equal(mapPriority(c).action,'locate:indigo')
 }
 assert.equal(c.badges.length,8)
 assert.equal(c.badges[7],7)
 assert.equal(c.techniques.includes('strength'),true)
 assert.equal(c.techniques.includes('swim'),false)
 assert.equal(c.side.length,0)
 assert.equal(c.visited.includes('forest'),false)
 assert.equal(c.done.length,37)
 assert.ok(leagueNext(c))
 reach('indigo')
 c.coins=0;c.bag={}
 c=restore(c)
 const assets=()=>structuredClone([c.box,c.order,c.bag,c.coins,c.badges,c.bond,c.done])
 const initial=assets()
 for(let failAt=0;failAt<=5;failAt++){
  assert.ok(enterLeague(c))
  assert.equal(c.league.n,0)
  c=restore(c)
  for(let stage=0;stage<=Math.min(4,failAt);stage++){
   assert.equal(c.league.n,stage)
   const ctx=leagueContext(c)
   if(stage===failAt)for(const k of Object.keys(c.league.pack))c.league.pack[k]=0
   const result=clearBattle(c,ctx,{loss:stage===failAt,check:first===0})
   c=restore(c)
   if(stage===failAt){
    assert.equal(result.b.end,'loss')
    assert.deepEqual(assets(),initial)
    assert.ok(!c.ending&&!c.league)
    assert.ok(leagueNext(c))
    report.leagueLosses++
   }
  }
 }
 assert.equal(c.ending,group)
 assert.equal(c.coins,1200)
 assert.ok(c.hall)
 assert.ok(enterLeague(c));assert.ok(leaveLeague(c))
 assert.equal(c.coins,1200)
 verify(c)
 report.endings[group]=(report.endings[group]||0)+1
 report.journeys++
}
for(const starter of [1,4,7,25])for(const [timing,plan] of plans.entries()){
 const choices=sample?[groups[timing]]:groups
 for(const group of choices)for(const path of choices)for(let first=0;first<(sample?1:7);first++){
  try{run({starter,group,path,timing,first,index:report.journeys})}
  catch(e){console.error({starter,group,path,plan,first,partial:report.journeys});throw e}
 }
 console.log(starter,plan,report.journeys,'complete journeys and',report.reloads,'reloads')
}
assert.equal(report.journeys,sample?12:756)
assert.equal(report.losses,33*report.journeys)
assert.equal(report.leagueLosses,5*report.journeys)
assert.equal(report.choices,2*report.journeys)
assert.equal(report.brokenPuzzles,report.journeys)
if(!sample){
 mkdirSync('.work/kanto/beta',{recursive:true})
 writeFileSync('.work/kanto/beta/recovery.json',JSON.stringify(report,null,2))
}
console.log(JSON.stringify(report))
