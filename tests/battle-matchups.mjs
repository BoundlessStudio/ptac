import {saveTag} from '../src/saves.js'
import {fieldParty as newCampaign} from './kanto-fixtures.mjs'
// Every ordered one-on-one pairing, including matches against the same
// species. Hold level, weather, equipment and map fixed. The default
// skirmish slot on each side supplies its usual starter moves and stats.
import assert from 'node:assert/strict'
import {battleRun} from './battle-runner.mjs'
import {selection} from './battle-coverage.mjs'
import {setup,customBattle} from '../src/challenges.js'
import {ids,species} from '../src/roster.js'
import {moves} from '../src/rules.js'
import {effectiveness} from '../src/combat.js'

const N=ids.length**2
assert.equal(N,22801)
// Former stalls from healing loops, total type immunities and repeated sleep.
const trials=process.argv.includes('--regressions')?[1976,6687,11418,11856,14118,14154,19824,19912]:selection(N)
const tested=new Set(),failed=[]
const {play,report,used,history}=battleRun({full:true,trace:process.argv.includes('--trace')})
// Ditto opens with Transform or, in a mirror match, neutral Struggle.
const counter=(v,foe)=>v.id===132||v.moves.some(k=>moves[k].p>0&&effectiveness(moves[k],foe))
let immune=0,mirrors=0
for(const i of trials){
 const [a,d]=[ids[Math.floor(i/ids.length)],ids[i%ids.length]]
 try{
  const rules=setup('skirmish','Standard',0)
  rules.teams=[[a],[d]]
  const c=newCampaign(rules.seed),b=customBattle(rules)
  assert.equal(b.objective,'duel')
  assert.equal(b.level,25)
  assert.equal(b.weather,'Clear')
  assert.equal(b.units.length,2)
  const [u,v]=b.units
  assert.deepEqual([u.id,u.side,v.id,v.side],[a,0,d,1])
  for(const partner of [u,v]){
   assert.deepEqual(partner.moves,species[partner.id].learn.slice(0,4))
   assert.equal(partner.held,'')
  }
  const player=counter(u,v),rival=counter(v,u)
  assert.ok(player||rival,'Both opening kits are completely immune to each other')
  if(!player||!rival)immune++
  if(a===d)mirrors++
  play({...saveTag,c,b,ctx:{kind:'skirmish',rules},home:false},'auto')
  const code=u.id+'-'+v.id
  assert.ok(!tested.has(code))
  tested.add(code)
 }catch(e){
  console.error('node tests/battle-matchups.mjs --case='+i,species[a].name,'vs',species[d].name,e.message,JSON.stringify(history))
  if(!process.argv.includes('--diagnose'))throw e
  failed.push(i)
 }
 if((i+1)%1000===0)console.log('Attempted',i+1,'of',N,'matchups ·',report.turns,'turns ·',failed.length,'failures')
}
console.log('Duel results',{...report,immune,mirrors,moves:used.size})
assert.deepEqual(failed,[],'failed duels')
assert.equal(report.battles,trials.length)
assert.equal(report.wins+report.losses,report.battles)
assert.equal(report.late,0)
if(trials.length===N){
 assert.equal(mirrors,ids.length)
 assert.ok(report.wins&&report.losses&&immune&&report.charges)
 for(const a of ids)for(const d of ids)assert.ok(tested.has(a+'-'+d))
}
