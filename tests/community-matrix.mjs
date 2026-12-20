// Play imported challenges on the same engine as the campaign. This is a
// coverage test. It does not estimate human win rates or certify puzzles.
import {challengeTemplate} from './community-fixture.mjs'
import assert from 'node:assert/strict'
import {mkdirSync,writeFileSync} from 'node:fs'
import {alive,fieldCap} from '../src/combat.js'
import {goals,weather} from '../src/community/tables.js'
import {fromTemplate,loaners,resetGoal,strategies,supplies} from '../src/community/design.js'
import {openCard,publishable,buildMatch,executeCommand,replay,summary} from '../src/community/match.js'

const quick=process.argv.includes('--quick')
const tally={matches:0,turns:0,won:0,lost:0,timedOut:0,replayed:0,maxRound:0,maxLink:0,byGoal:{},byStyle:{}}
function advance(c,team){
 const link=publishable(c),opened=openCard(link)
 assert.deepEqual(opened.card,c)
 tally.maxLink=Math.max(tally.maxLink,link.length)
 const b=buildMatch(opened.card,team),tape=[]
 assert.equal(b.community.strategy,c.strategy)
 assert.equal(b.objective,c.objective)
 assert.equal(b.weather,c.weather)
 assert.equal(b.night,c.night)
 function count(){
  const entries=alive(b).filter(v=>v.index!=null)
  for(const side of [0,1]){
   assert.equal(fieldCap(b,side),c.active)
   assert.ok(entries.filter(v=>v.side===side).length<=c.active)
  }
  for(const v of entries)assert.ok(Number.isFinite(v.hp)&&Number.isInteger(v.i)&&v.i>=0&&v.i<88)
 }
 count()
 while(!b.end&&tape.length<1200){
  tape.push(...executeCommand(b,[0]))
  count()
 }
 assert.match(b.end||'',/^(win|loss)$/)
 assert.ok(b.round<=c.limit+1)
 const report=summary(b)
 assert.equal(report.outcome,b.end)
 assert.ok(report.turns>=0&&report.damage>=0&&report.kos>=0&&report.effective>=0&&report.combos>=0)
 assert.equal(report.team.length,team.length)
 assert.equal(report.enemy.length,c.team.length)
 assert.ok(report.team.every(v=>v.hp>=0&&v.hp<=v.max))
 if(tally.matches%31===0){
  assert.deepEqual(summary(replay(opened.card,team,tape)),report)
  tally.replayed++
 }
 assert.deepEqual(opened.card,c)
 const result=b.end==='win'?'won':'lost'
 for(const data of [tally,tally.byGoal[c.objective]??={won:0,lost:0},tally.byStyle[c.strategy]??={won:0,lost:0}])data[result]++
 tally.timedOut+=Number(b.reason==='The challenge ran out of rounds.')
 tally.turns+=report.turns
 tally.matches++
 tally.maxRound=Math.max(tally.maxRound,b.round)
}
const fields=quick?2:48
for(let field=0;field<fields;field++){
 for(const [k,objective] of goals.entries())for(const active of [2,3])for(const [j,strategy] of strategies.entries()){
  const c=challengeTemplate()
  const n=field+k*5+active*7+j
  const team=loaners([25,143,9,6,65,123].slice(0,active+n%(7-active)))
  c.format=objective==='boss'?'Boss':objective==='duel'?'Gym':'Scenario'
  c.map=fromTemplate(field)
  c.team=loaners([3,62,94,26,34,39].slice(0,active+(n+2)%(7-active)))
  c.team[0].luminous=!!(n%2)
  c.team[1].held='Leftovers'
  team[0].held='Shell Bell'
  Object.assign(c,{objective,active,strategy,items:supplies[n%4],weather:weather[n%weather.length],
    night:!!(n%2),blind:!!(n%3),limit:objective==='escape'?5:14,levels:n%2?'Original':'Level 50'})
  resetGoal(c)
  try{advance(c,team)}catch(err){console.error({field,objective,active,strategy,n});throw err}
 }
 console.log(field+1,'/',fields,tally.matches,'challenges',tally.turns,'turns')
}
assert.equal(tally.matches,fields*goals.length*2*strategies.length)
assert.equal(tally.won+tally.lost,tally.matches)
assert.ok(tally.won>0&&tally.lost>0)
mkdirSync('.work/league',{recursive:true})
writeFileSync('.work/league/matrix'+(quick?'-quick':'')+'.json',JSON.stringify(tally,null,2))
console.log(tally)
