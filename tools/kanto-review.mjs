// Portable review for beta leads. Only aggregate simulation results and
// purpose-built QA journeys belong here. Never embed a save or a team code.
import assert from 'node:assert/strict'
import {readFileSync,writeFileSync,existsSync,mkdirSync} from 'node:fs'
import {resolve,join} from 'node:path'
import {execFileSync} from 'node:child_process'
import {gyms} from '../src/kanto/leaders.js'
import {catalogByKey} from '../src/story.js'
import {landmarks} from '../src/kanto/atlas.js'
import {journeyBuild} from '../tests/kanto-build-id.mjs'
import {reviewTrips} from '../tests/kanto-review-trips.mjs'
import {starters} from '../src/trainer.js'
import {species} from '../src/roster.js'
import {difficulties} from '../src/challenges.js'

const preview=process.argv.includes('--preview'),record=process.argv.includes('--record')
assert.ok(!preview||!record)
const read=f=>readFileSync(f,'utf8')
const json=f=>JSON.parse(read(f))
const kanto='.work/kanto'
const proof=journeyBuild()
const source=resolve(process.env.PTAC_CAPTURES||'.')
const captures=join(source,'preview','kanto')
const dataFile=join(captures,'verification','campaign-review.json')
function summary(){
 const setups=json(join(kanto,'first-gym-32.json'))
 const {count,rows,controls}=setups
 assert.equal(count,32)
 assert.deepEqual(controls,['direct','matchups','explore'])
 assert.equal(rows.length,16128)
 const first=[]
 for(const [difficulty,mode] of difficulties.entries())for(const id of starters)for(const pick of [19,69]){
  const group=rows.filter(r=>r.difficulty===mode&&r.first===id&&r.pick===pick)
  const gyms=[]
  for(let i=0;i<7;i++){
   gyms.push(controls.map(control=>{
    const cases=group.filter(r=>r.gym===i&&r.control===control)
    assert.equal(cases.length,count)
    assert.equal(new Set(cases.map(r=>r.seed)).size,count)
    const tally=[0,0,0]
    for(const c of cases)tally[c.wins]++
    assert.equal(tally.length,3)
    return tally
   }))
  }
  first.push({difficulty,id,pick,gyms})
 }
 const {states,legalChoices,checkedLocks,gyms:combinations}=json(join(kanto,'beta','paths.json'))
 const {journeys:recoveryTrips,losses,leagueLosses,reloads,brokenPuzzles}=json(join(kanto,'beta','recovery.json'))
 assert.equal(combinations,3**7)
 assert.equal(states*33,legalChoices+checkedLocks)
 assert.equal(recoveryTrips,756)
 assert.equal(losses,33*recoveryTrips)
 assert.equal(leagueLosses,5*recoveryTrips)
 assert.equal(brokenPuzzles,recoveryTrips)
 const gates={states,legalChoices,checkedLocks,combinations,recoveryTrips,losses,leagueLosses,reloads,brokenPuzzles}
 const league=['Lorelei','Bruno','Agatha','Lance','Champion']
 const describe=key=>{
  if(key.startsWith('hunt-'))return 'Wild · '+landmarks[key.slice(5)].name
  if(/^league[0-4]$/.test(key))return 'League · '+league[+key.slice(-1)]
  if(/^gym[0-7]$/.test(key))return gyms[+key.at(-1)].name+' · '+catalogByKey[key].title
  const q=catalogByKey[key]
  assert.ok(q&&landmarks[q.place],key)
  return landmarks[q.place].name+' · '+q.title
 }
 const journeys=[]
 for(const trip of reviewTrips){
  const {run,channel,rocketAt}=trip
  const path=join('.work','adventure',run)
  const {cfg,history:full}=json(join(path,'journey.json'))
  assert.deepEqual([cfg.trainer,cfg.partner,cfg.pick,cfg.group],[trip.trainer,trip.first,trip.pick,trip.group])
  // A journey can go on to title defenses and the diploma. Use only
  // the saved first title and its matching battle history in this table.
  const title=full.findIndex(h=>h.key==='league4'&&h.won)
  assert.ok(title>=0,run+' has no League win')
  const history=full.slice(0,title+1)
  const {c}=json(join(path,'stage-champion.json'))
  const {badges,ending}=c,caught=c.caught.length,day=c.hall.day
  // Oak records the team before the League's two hours elapse. A late
  // match can finish on the next calendar day in the battle history.
  const {c:start}=json(join(path,'stage-finale-start.json'))
  assert.equal(start.league.n,4)
  assert.equal(c.hall.name,cfg.trainer)
  assert.equal(day,start.day)
  assert.equal(c.day,day+Math.floor((start.hour+2)/24))
  assert.equal(c.hour,(start.hour+2)%24)
  assert.equal(history.at(-1).day,c.day)
  assert.ok(!c.leagueRematches)
  assert.equal(c.flags[catalogByKey.fossils.n],trip.path)
  assert.equal(c.commitment,cfg.group)
  assert.equal(ending,cfg.group)
  assert.equal(badges.join(''),trip.order+'7')
  const cleared=key=>history.findIndex(h=>h.key===key&&h.won)
  assert.ok(cleared('farewell')>=0&&cleared('farewell')<cleared('fossils')&&cleared('fossils')<cleared('lift'))
  for(const key of ['fossils','lift','takeover']){
   assert.ok(cleared(key)>0)
   assert.equal(history.slice(0,cleared(key)).filter(h=>h.won&&/^gym[0-7]$/.test(h.key)).length,rocketAt)
  }
  assert.equal(history.at(-1).key,'league4')
  assert.equal(history.at(-1).won,true)
  assert.equal(badges.length,8)
  assert.equal(new Set(badges).size,8)
  assert.equal(badges.at(-1),7)
  const lost=history.filter(r=>!r.won&&!r.run)
  const retreats=history.filter(r=>r.run).length
  assert.equal(history.filter(r=>r.won).length+lost.length+retreats,history.length)
  const attempts=history.filter(h=>h.key==='league0').length
  assert.equal(attempts,1+lost.filter(h=>h.key.startsWith('league')).length)
  assert.deepEqual(history.filter(h=>/^gym[0-7]$/.test(h.key)&&h.won).map(h=>+h.key.at(-1)),badges)
  // Export only the text shown by the report. Personal save data never enters it.
  const pathLog=history.map(h=>{
   assert.ok(Number.isInteger(h.day)&&Number.isInteger(h.round))
   return [h.day,describe(h.key),h.round,h.run?'Escaped':h.won?'Won':'Defeated']
  })
  journeys.push({channel,rocketAt,attempts,pathLog,order:badges.map(i=>gyms[i].name),trainer:cfg.trainer,partner:species[cfg.partner].name,pick:species[cfg.pick].name,mode:cfg.difficulty,
   group:ending,first:gyms[badges[0]].name,day,finalHour:start.hour,caught,battles:history.length,lost:lost.length,retreats})
 }
 assert.equal(new Set(journeys.map(j=>j.group)).size,3)
 assert.equal(new Set(journeys.map(j=>j.partner)).size,4)
 const wild=json(join(kanto,'wild18.json'))
 for(const key of ['incomplete','skippedRoute','danger','loops','sameTile','earlyWake'])assert.equal(wild[key].length,0,key)
 assert.equal(wild.finished,11448)
 const fire=json(join(kanto,'cinnabar-32.json'))
 const surge=json(join(kanto,'surge-options-256.json'))
 const paired=json(join(kanto,'quiet-floor-256.json'))
 assert.equal(paired.battles,6144)
 const tower={trials:paired.count,battles:paired.battles,turns:paired.turns,rows:[]}
 for(const difficulty of difficulties){
  const rows=[]
  for(const gear of [false,true])for(const draft of [false,true]){
   const get=extra=>{
    const trials=paired.tests.filter(t=>t.difficulty===difficulty&&t.gear===gear&&t.draft===draft&&t.extra===extra)
    assert.equal(trials.length,1)
    const {wins,outcomes}=trials[0]
    assert.equal(outcomes.length,paired.count)
    assert.equal(outcomes.filter(v=>v>0).length,wins)
    return outcomes
   }
   const a=get(false),b=get(true)
   rows.push([a.filter(x=>x>0).length,b.filter(x=>x>0).length,
    b.filter((x,i)=>x>0&&a[i]<0).length,b.filter((x,i)=>x<0&&a[i]>0).length])
  }
  tower.rows.push(rows)
 }
 const {report,summary:plays}=json(join(kanto,'itineraries','summary.json'))
 const adapt=plays.filter(p=>p.plan).map(({id,difficulty,pick,plan})=>({
  starter:species[id].name,mode:difficulty,meadow:species[pick].name,
  original:plan.baseline.losses.length,retry:plan.attempts,
  changes:plan.study.map(row=>[species[row.id].name,row.move,row.from==='PC'?'PC':landmarks[row.from].name])
 }))
 assert.equal(adapt.length,report.replanned)
 const hunt=json(join(kanto,'hunt-pairs.json'))
 assert.equal(hunt.trials,160)
 assert.equal(hunt.report.length,6)
 for(const mode of ['Tracked & Shiny','All Wild']){
  const sample=hunt.report.filter(r=>r.autoCatch===mode)
  assert.deepEqual(sample.map(row=>row.policy),['Original','Always Bellsprout','Review'])
  for(const r of sample)assert.ok(r.first<=r.secured&&r.secured<=hunt.trials&&r.expeditions>=hunt.trials)
 }
 assert.equal(report.campaigns,168)
 assert.equal(report.failures,0)
 const followUp=(gym,left)=>{
  const retries=json(join(kanto,'gym-retries-'+gym+'.json'))
  assert.equal(retries.length,left)
  for(const r of retries){
   assert.deepEqual(r.badges,[gym])
   assert.ok(r.hunts.length>0&&r.hunts.length<=8)
   assert.deepEqual(r.matches.at(-1),['gym'+gym,'win'])
  }
  const outings=retries.map(r=>r.hunts.length)
  return {teams:left,byOuting:Array.from({length:Math.max(0,...outings)},(_,i)=>outings.filter(n=>n===i+1).length),
   caught:retries.map(r=>r.caught).filter(Boolean).sort((a,b)=>a-b),rematches:retries.reduce((sum,r)=>sum+r.matches.length,0)}
 }
 const retry={blaine:followUp(6,fire.rows.filter(r=>!r.afterPractice).length),surge:followUp(2,surge.unresolved)}
 // No player records in this section. Compare the two choices starting
 // from the same depleted save, including a separate branch back to Oak.
 const depletion=json(join(kanto,'first-recovery-120.json'))
 const solo={total:depletion.rows.length,oak:0,after24:0,results:[]}
 assert.equal(solo.total,2880)
 for(const mode of ['Unregistered','Tracked & Shiny']){
  const group=depletion.rows.filter(r=>r.mode===mode)
  assert.equal(group.length,1440)
  for(const row of group){
   assert.equal(row.hunts,row.matches.length)
   assert.ok(row.rescued&&row.matches.at(-1)==='escaped')
   if(row.hunts>1){
    assert.ok(row.oak>0)
    solo.oak++
   }
   if(row.hunts>24){
    assert.equal(row.target,83)
    assert.ok(row.oakAfter24>0)
    solo.after24++
   }
  }
  const counts=group.map(row=>row.hunts).sort((a,b)=>a-b)
  solo.results.push({mode,total:group.length,first:counts.filter(n=>n===1).length,
   p90:counts[Math.ceil(.9*group.length)-1],longest:counts.at(-1)})
 }
 assert.equal(solo.oak,depletion.totals.tripsToOak)
 assert.equal(solo.after24,depletion.totals.lateChecks)
 // Keep the two Victory Road comparisons separate. All pairings within
 // a comparison use the same seed and the player made a detour between them.
 const items=json(join(kanto,'summit-256.json'))
 const sixth=json(join(kanto,'summit-sixth-256.json'))
 assert.equal(items.count,256)
 assert.equal(sixth.count,256)
 assert.equal(items.battles,4608)
 assert.equal(sixth.battles,2304)
 assert.equal(sixth.journeys.length,2)
 assert.equal(sixth.journeys.at(-1).level.at(-1),42)
 const wins=(list,match)=>{
  assert.equal(list.filter(match).length,1)
  const r=list.find(match)
  assert.equal(r.outcomes.length,256)
  assert.equal(r.wins,r.outcomes.filter(n=>n>0).length)
  return r.wins
 }
 const summit={level:sixth.journeys.at(-1).level.at(-1),trials:items.count,battles:items.battles+sixth.battles,turns:items.turns+sixth.turns,rows:[]}
 for(const difficulty of difficulties){
  const leads=[0,1,5].map(held=>[114,55].map(first=>
   wins(items.tests,t=>t.held===held&&t.first===first&&t.difficulty===difficulty)))
  const additions=[0,100,101].map(extra=>wins(sixth.tests,t=>t.extra===extra&&t.difficulty===difficulty))
  summit.rows.push({leads,additions})
 }
 // Derive the walkthrough's catches and lead from Ember's first Badge.
 // No saved nicknames, stats, trainer IDs or rosters enter the report.
 const {c:volcano}=json(join('.work','adventure',reviewTrips[1].run,'stage-badge.json'))
 assert.deepEqual(volcano.badges,[6])
 assert.deepEqual(volcano.box.slice(0,3).map(m=>m.id),[4,16,19])
 const cerulean=volcano.box.filter(m=>m.met?.place==='cerulean')
 const firstBadge={firstCatch:species[cerulean[0].id].name,lead:species[volcano.box[volcano.order[0]].id].name}
 const combined={edition:"Combat update",firstBadge,hunt,adapt,summit,solo,retry,version:json('package.json').version,build:proof.id,preview,first,journeys,report,gates,tower,
  starters:starters.map(id=>[id,species[id].name]),leaders:gyms.slice(0,7).map(g=>g.name),difficulties,
  wild:{runs:wild.finished,turns:wild.turns,reloads:wild.reloads,habitats:wild.habitats,styles:Object.keys(wild.styles).length},
  fire:{trials:fire.rows.length,first:fire.rows.filter(r=>r.firstTry).length,clear:fire.rows.filter(r=>r.afterPractice).length,
   searched:fire.rows.filter(r=>r.hunts).length,caught:fire.rows.filter(r=>r.tracked).length},
  surge:{trials:surge.count,first:surge.autoWins.original,mud:surge.autoWins.mud,missed:surge.unresolved,
   wins:surge.winsAfter,found:surge.count-surge.unresolved,quick:surge.caught[0]}}
 if(preview)return combined
 execFileSync(process.execPath,['tests/kanto-results.mjs'],{stdio:'inherit'})
 const totals={attempts:0,turns:0,titles:0,replans:0}
 const checks=[['gym2','Lt. Surge'],['gym6','Blaine'],['farewell','Pokémon Tower rival'],['summit','Victory Road rival'],['league4','Champion']]
 // Count a League entry once, at the encounter that ended it. Defeats in
 // these five fights end an attempt immediately and restore the entry state.
 const indigo=difficulties.flatMap((_,mode)=>starters.map(id=>({
  mode,id,ends:[0,0,0,0,0,0],entries:0,battles:0
 })))
 const pressure=checks.map(([key,name])=>({key,name,points:difficulties.map(()=>[0,0])}))
 for(const [i,d] of difficulties.entries())for(const first of starters)for(let j=0;j<7;j++){
  const r=json(join(kanto,'champions-'+proof.id,d.toLowerCase(),first+'-'+j+'.json'))
  totals.attempts+=r.totals.battles
  totals.turns+=r.totals.turns
  totals.titles+=r.totals.champions
  totals.replans+=Object.keys(r.replans||{}).length
  const entry=indigo.find(x=>x.id===first&&x.mode===i)
  const count=r.totals.leagueAttempts
  entry.entries+=count
  let remaining=count
  for(let stage=0;stage<5;stage++){
   const key='league'+stage
   assert.equal(r.games[key],remaining)
   const lost=r.losses[key]||0
   entry.ends[stage]+=lost
   entry.battles+=remaining
   remaining-=lost
  }
  assert.equal(remaining,r.totals.champions)
  entry.ends[5]+=remaining
  for(const p of pressure){
   p.points[i][0]+=r.losses[p.key]||0
   p.points[i][1]+=r.games[p.key]
  }
 }
 assert.equal(totals.titles,60480)
 for(const row of indigo){
  assert.equal(row.ends[5],5040)
  assert.equal(row.entries,row.ends.reduce((n,c)=>n+c,0))
  assert.equal(row.battles,row.ends.reduce((n,c,i)=>n+c*Math.min(5,i+1),0))
 }
 const archive=join('.work','adventure',reviewTrips[0].run)
 const end=json(join(archive,'journey.json'))
 assert.equal(end.cfg.partner,25)
 assert.equal(end.caught,151)
 assert.equal(end.ending,reviewTrips[0].group)
 const post=JSON.parse(json(join(archive,'checkpoint.json')).state.origins[0].localStorage.find(r=>r.name==='ptac-kanto-3-1').value).c
 assert.equal(post.hall.name,reviewTrips[0].trainer)
 assert.equal(post.caught.length,151)
 assert.equal(post.side.length,78)
 assert.equal(post.visited.length,59)
 assert.ok(post.leagueRematches)
 return {...combined,totals,pressure,indigo,collection:{trainer:end.cfg.trainer,ownedAtSomePoint:end.caught,visits:post.visited.length,requests:post.side.length}}
}
const data=record||preview?summary():json(dataFile)
if(record){mkdirSync(join(captures,'verification'),{recursive:true});writeFileSync(dataFile,JSON.stringify(data)+'\n')}
assert.equal(data.edition,'Combat update')
assert.equal(data.version,'2.1.0')
assert.equal(data.preview,preview)
const file=preview?join(kanto,'campaign-review.html'):'CAMPAIGN_REVIEW.html'
if(preview)mkdirSync(kanto,{recursive:true})
const template=read('tools/kanto-review.html')
const output=template.replaceAll(/@@([a-z-]+)@@/g,(_,name)=>{
 if(name==='data')return JSON.stringify(data).replaceAll('<','\\u003c')
 const shot=join(captures,'verification','combat',name+'.png')
 return 'data:image/png;base64,'+readFileSync(existsSync(shot)?shot:join(captures,name+'.png')).toString('base64')
})
assert.ok(!output.includes('@@'))
writeFileSync(file,output)
console.log('Saved',file,Buffer.byteLength(output),'bytes',data.build)
