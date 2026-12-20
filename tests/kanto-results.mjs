import {journeyEvidence} from './journey-evidence.mjs'
// Verify complete championship sweeps, counting fights shared by several
// paths only once. This file reads results. It does not play or award wins.
import assert from 'node:assert/strict'
import {execFileSync} from 'node:child_process'
import {readFileSync} from 'node:fs'
import {difficulties} from '../src/challenges.js'
import {storyline} from '../src/story.js'
import {elite} from '../src/kanto/leaders.js'

const rows=[],baseline=new Map(),results={}
const sum=(target,source)=>{
 for(const [key,n] of Object.entries(source)){
  assert.ok(Number.isSafeInteger(n)&&n>=0,key)
  target[key]=(target[key]||0)+n
 }
}
function verifyResults(r){
 const {scenario,totals,losses,games}=r
 const won=k=>games[k]-(losses[k]||0)
 for(const q of storyline)assert.ok(won(q.key)>0,q.key)
 // Each prefix of 1–7 choices has its own trainer and Gym win.
 for(const prefix of ['gym','coach']){
  const ids=Array.from({length:7},(_,i)=>prefix+i)
  assert.equal(ids.reduce((n,k)=>n+won(k),0),totals.forks)
  assert.equal(won(prefix+'7'),totals.champions)
 }
 for(const k of ['gate','summit'])assert.equal(won(k),totals.champions,k)
 for(const [i,g] of elite.entries()){
  assert.equal(games['league'+i],i?won('league'+(i-1)):totals.leagueAttempts,g.name)
 }
 assert.equal(won('league4'),totals.champions)
 assert.equal(totals.champions,720)
 assert.equal(totals.forks,1957)
 assert.equal(totals.failures,0)
 assert.equal(scenario.profile,'trained')
}
const only=process.argv.find(v=>v.startsWith('--difficulty='))?.split('=')[1]
if(only)assert.ok(difficulties.includes(only),only)
for(const difficulty of only?[only]:difficulties){
 // Check hashes, seed, scenario and exact membership of all 20,160 paths.
 execFileSync(process.execPath,['tests/kanto-champions.mjs','--report','--difficulty='+difficulty])
 const folder=journeyEvidence(difficulty)
 const total={},byCause={},byStarter={},games={},losses={}
 for(const starter of [1,4,7,25])for(let first=0;first<7;first++){
  const key=starter+'-'+first
  const result=JSON.parse(readFileSync(folder+'/'+key+'.json','utf8'))
  verifyResults(result)
  for(const [order,r] of Object.entries(result.replans||{})){
   if(r.clock){
    console.log(difficulty,starter,order,r.first,'· 48-round loss counted. Returned to',r.clock.center,'and won on attempt',r.attempts)
    continue
   }
   if(r.recoveries){
    console.log(difficulty,starter,order,r.first,'· Replanned with Oak',r.recoveries)
    continue
   }
   const reason=r.profile?r.first+' · '+r.profile+(r.tipLimit==null?'':' · Reminder limit '+r.tipLimit):r.partners?
    'League · '+(r.partners.length?'partner changes '+r.partners.join(', '):'training on '+r.searches.reduce((n,v)=>n+v.hunts,0)+' expeditions'):
    'first plan stalled at Victory Road after 16 attempts'
   console.log(difficulty,starter,order,reason+' · retry won on attempt',r.attempts)
  }
  const {difficulty:mode,...settings}=result.scenario
  assert.equal(mode,difficulty)
  if(baseline.has(key))assert.deepEqual(settings,baseline.get(key))
  else baseline.set(key,settings)
  sum(total,result.totals)
  sum(byCause,{[settings.route]:result.totals.champions})
  sum(byStarter,{[starter]:result.totals.champions})
  sum(games,result.games)
  sum(losses,result.losses)
 }
 assert.equal(total.champions,20160)
 assert.equal(total.forks,54796)
 assert.deepEqual(byStarter,{1:5040,4:5040,7:5040,25:5040})
 assert.deepEqual(byCause,{Research:7200,Rescue:6480,League:6480})
 rows.push({difficulty,...total})
 results[difficulty]={byCause,byStarter,games,losses}
}
const combined={}
for(const {difficulty,...row} of rows)sum(combined,row)
console.table([...rows,{difficulty:'Total',...combined}])
const core=['gym0','gym1','gym2','gym3','gym4','gym5','gym6','gym7','summit','league0','league1','league2','league3','league4']
console.log('Defeats / attempts · including retries')
console.table(core.map(k=>({fight:k,...Object.fromEntries(Object.entries(results).map(([d,r])=>[d,(r.losses[k]||0)+' / '+r.games[k]]))})))
console.log('Confirmed',combined.champions,'unique starter, order and difficulty combinations. Endings per difficulty',results[rows[0].difficulty].byCause)
