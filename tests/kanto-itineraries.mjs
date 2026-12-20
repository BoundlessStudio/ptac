// Independent of the fixed-seed play-style comparison. Every non-final
// Leader appears at every Badge count for each starter, difficulty and
// meadow catch. These are full battles, including the League and blackouts.
import assert from 'node:assert/strict'
import {mkdirSync,writeFileSync} from 'node:fs'
import {playJourney} from './kanto-player.mjs'
import {replayBranch,checkPlan} from './kanto-adapt.mjs'
import {difficulties} from '../src/challenges.js'
import {mixSeed} from '../src/wild-odds.js'
import {storyline,catalogByKey} from '../src/story.js'
import {verify} from './kanto-path.mjs'

const root='.work/kanto/itineraries'
mkdirSync(root,{recursive:true})
const focus=process.argv.find(x=>x.startsWith('--case='))?.slice(7).split(',').map(Number)
const roles=['Research','Rescue','League'],profiles=['casual','prepared','trained','berries','natural']
const cases=[],cover=new Set(),failure=[],summary=[],tally=new Map()
for(const [d,difficulty] of difficulties.entries())for(const [s,id] of [1,4,7,25].entries())for(const [g,pick] of [19,69].entries()){
 const step=1+(d*2+g+s)%6
 for(let first=0;first<7;first++){
  const order=Array.from({length:7},(_,j)=>(first+step*j)%7)
  order.forEach((gym,tier)=>cover.add([id,difficulty,pick,gym,tier].join('/')))
  const index=cases.length,seed=mixSeed(0x5ca17e+index)
  const path=roles[(first+d+2*s)%3],route=roles[(first+g+s)%3]
  cases.push({index,id,difficulty,pick,order,path,route,seed,late:index%2===0,profile:profiles[(first+g+3*s+d)%5]})
 }
}
assert.equal(cover.size,4*3*2*7*7)
assert.equal(new Set(cases.map(o=>o.seed)).size,168)
assert.equal(new Set(cases.map(o=>o.order.join(''))).size,42)
assert.equal(new Set(cases.map(o=>o.path+'/'+o.route)).size,9)
const selected=focus?cases.filter(o=>focus.includes(o.index)):cases
assert.ok(selected.length)
if(focus)assert.equal(selected.length,focus.length,'Each --case must be a unique index from 0 through 167')
const visited=new Set()
// Preserve the original trial. Only a genuine eighteen-run League loss may
// change the plan. Compare every command up through the third loss, when the
// player first follows the opponent-specific training or tracking suggestion.
function playCase(o){
 const attempt={...o,compact:true,fieldTips:true}
 let battles=0,turns=0
 const losses=[],before=[],after=[]
 const collect=list=>({stats,actions})=>{
  if(stats.league!=null&&stats.attempt<3)list.push(structuredClone([stats,actions]))
 }
 const record=collect(before)
 try{
  return playJourney({...attempt,onBattle:row=>{
   battles++;turns+=row.stats.turns
   if(row.stats.league!=null&&!row.stats.won)losses.push(row.stats.league)
   record(row)
  }})
 }catch(error){
  if(error.message!=='Failed to win the Pokémon League')throw error
  assert.equal(losses.length,18)
  const replay=replayBranch({...attempt,onBattle:collect(after)},error)
  checkPlan(replay.record)
  assert.ok(!replay.record.profile,'Keep the original profile and earn a counter')
  assert.equal(before.filter(([row])=>!row.won).length,3)
  assert.deepEqual(after,before,'Replanning must start at the same three League defeats')
  const plan={baseline:{battles,turns,losses},...replay.record,study:replay.journey.log.leagueStudy||[]}
  console.log('League adjustment',o.index,JSON.stringify(plan))
  return {...replay.journey,plan}
 }
}
let battles=0,turns=0
for(const o of selected){
 try{
  const {log,c,plan}=playCase(o)
  verify(c)
  assert.deepEqual(c.badges,[...o.order,7])
  assert.equal(c.done.length,storyline.length)
  assert.equal(c.ending,o.route)
  assert.equal(c.flags[catalogByKey.fossils.n],o.path)
  assert.equal(c.commitment,o.route)
  assert.ok(c.hall)
  const losses=log.battles.filter(b=>!b.won&&!b.escaped).map(b=>b.key)
  for(const b of log.battles){
   const label=b.key||b.mode
   const t=tally.get(label)??{battles:0,losses:0}
   t.battles++
   if(!b.won&&!b.escaped)t.losses++
   tally.set(label,t)
   battles++
   turns+=b.turns
  }
  o.order.forEach((gym,tier)=>visited.add([o.id,o.difficulty,o.pick,gym,tier].join('/')))
  summary.push({...o,plan,day:c.day,battles:log.battles.length,losses,scouted:log.scouted||[],returns:log.safeReturns||[]})
 }catch(e){
  const detail={...o,message:e.message}
  console.error('Incomplete',JSON.stringify(detail),e.stack.split('\n').slice(1,5).join('\n'))
  failure.push(detail)
 }
 if((summary.length+failure.length)%7===0)console.log(summary.length,'champions,',failure.length,'incomplete,',battles,'battles')
}
const report={campaigns:summary.length,replanned:summary.filter(row=>row.plan).length,failures:failure.length,coverage:visited.size,battles,turns}
writeFileSync(root+'/'+(focus?'retry-'+focus.join('-'):'summary')+'.json',JSON.stringify({report,summary,failure,byKey:Object.fromEntries(tally)},null,1))
console.log(report)
assert.equal(failure.length,0,'Retry with --case='+failure.map(o=>o.index).join(','))
assert.equal(summary.length,selected.length)
if(!focus)assert.deepEqual(visited,cover)
