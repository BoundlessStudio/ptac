// Build the offline playtest report only after checking the underlying
// earned routes. Never publish partial snapshots as completed playthroughs.
import {execFileSync} from 'node:child_process'
import assert from 'node:assert/strict'
import {existsSync,readFileSync,writeFileSync} from 'node:fs'
import {journeyEvidence} from '../tests/journey-evidence.mjs'
import {storyline} from '../src/story.js'
import {landmarks} from '../src/kanto/atlas.js'
import {gyms,elite} from '../src/kanto/leaders.js'
import {difficulties} from '../src/challenges.js'
import {species} from '../src/roster.js'

const work=process.argv.includes('--in-progress')
const file=work?'.work/kanto/balance-preview.html':'KANTO_BALANCE.html'
const read=path=>readFileSync(path,'utf8')
if(!work)execFileSync(process.execPath,['tests/kanto-results.mjs'],{stdio:'inherit'})
const leaders=gyms.slice(0,7).map(g=>g.name)
const players=[1,4,7,25].map(id=>[id,species[id].name])
const encounters=storyline.map(q=>{
 const gym=/^gym/.test(q.key),coach=/^coach/.test(q.key)
 const label=gym?gyms[+q.key.slice(3)].name:q.title
 const category=gym?'Gym Leaders':coach?'Gym Trainers':q.tutorial?'Opening':q.rival?'Rival':q.rocket?'Team Rocket':'Journey'
 return [q.key,label,gym?q.title:landmarks[q.place].name,category]
})
for(const [i,fight] of elite.entries())encounters.push(['league'+i,i===4?'Champion rival':fight.name,'Indigo Plateau','Pokémon League'])
encounters.push(['hunt','Wild expeditions','All habitats','Exploration'])
const ids=encounters.map(e=>e[0])
function recoveryNotes(r){
 if(r.recoveries)return 'Oak suggested a Revive. The trainer brought back '+r.recoveries.length+' partner'+(r.recoveries.length===1?'':'s')+' and broke the stalemate'
 const finish=' on attempt '+r.attempts
 if(r.clock)return 'Round 48 ended in a loss at '+encounters.find(e=>e[0]===r.key)[1]+'. The team returned to the Pokémon Center and won'+finish
 if(r.profile){
  const plan={berries:'equipping berries',casual:'rearranging the formation and reviewing supplies',natural:'relying on the team’s learned moves'}[r.profile]
  const encounter=r.key==='league'?'Pokémon League':encounters.find(e=>e[0]===r.key)[1]
  return 'After '+plan+', the trainer cleared '+encounter+finish
 }
 if(!r.partners)return 'After 16 losses at Victory Road, the trainer tried the Indigo move plan and won'+finish
 const names=ids=>[...new Set(ids)].map(id=>species[id].name).join(', ')
 const hunts=r.searches.reduce((n,trip)=>n+trip.hunts,0)
 const scouting=hunts?'Tracked '+names(r.searches.map(trip=>trip.id))+' over '+hunts+' expedition'+(hunts===1?'':'s')+'. ':''
 const plan=r.partners.length?'Brought in '+names(r.partners):'Kept the same team'
 return 'The first plan failed in 18 League runs. '+scouting+plan+' and won'+finish
}
assert.equal(new Set(ids).size,50)
const runs=[]
for(const [starter] of players)for(const [first,leader] of leaders.entries())for(const difficulty of difficulties){
 const path=journeyEvidence(difficulty)+'/'+starter+'-'+first+'.json'
 if(work&&!existsSync(path))continue
 const result=JSON.parse(read(path))
 const {scenario,totals,games,losses}=result
 if(work&&(totals.champions!==720||totals.failures))continue
 assert.equal(totals.failures,0)
 assert.equal(totals.champions,720)
 assert.equal(totals.forks,1957)
 assert.equal(scenario.id,starter)
 assert.equal(scenario.difficulty,difficulty)
 assert.ok(result.titles.every(order=>order.startsWith(String(first))))
 for(const k of [...Object.keys(games),...Object.keys(losses)])assert.ok(ids.includes(k),k)
 const pairs=ids.map(key=>{
  const n=games[key]??0,lost=losses[key]??0
  assert.ok([n,lost].every(Number.isSafeInteger)&&lost>=0&&n>=lost)
  if(key.startsWith('gym')||key.startsWith('coach')){
   const i=+key.at(-1)
   // One first Badge, 720 eighth Badges and every unique prefix where
   // another Leader is last (1 + 5 + 20 + 60 + 120 + 120).
   assert.equal(n-lost,i===7?720:i===first?1:326,key)
  }
  return [n,lost]
 })
 assert.equal(pairs.reduce((n,p)=>n+p[0],0),totals.battles)
 assert.equal(pairs.reduce((n,p)=>n+p[1],0),totals.losses)
 assert.ok((games.hunt??0)-(losses.hunt??0)>=totals.returns)
 const {turns,returns,leagueAttempts}=totals
 const retry=Object.entries(result.replans||{}).map(([order,r])=>[order,recoveryNotes(r)])
 runs.push({starter,leader,difficulty,pairs,turns,returns,leagueAttempts,retry})
}
assert.ok(work?runs.length>0:runs.length===84)
const data={runs,players,leaders,difficulties,encounters,work}
const html=read('tools/kanto-balance.html').replace('/* DATA */',()=>JSON.stringify(data).replaceAll('<','\\u003c'))
 .replace('/* CONTROLS */',()=>read('tools/kanto-balance.js'))
writeFileSync(file,html)
console.log(file,runs.length,'complete sets of 720 titles,',ids.length,'encounters')
