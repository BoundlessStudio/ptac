import {saveTag} from '../src/saves.js'
import {fieldParty as newCampaign} from './kanto-fixtures.mjs'
// Skirmish accepts one to six partners per side. Test every pair of
// roster lengths on every map and mission, including a single Pokémon
// facing a full team, empty benches and reserve-only party members.
import assert from 'node:assert/strict'
import {battleRun} from './battle-runner.mjs'
import {selection,random,shuffled} from './battle-coverage.mjs'
import {setup,customBattle,difficulties,skirmishLevels} from '../src/challenges.js'
import {battlefields} from '../src/boards.js'
import {objectives,fieldCap} from '../src/combat.js'
import {ids} from '../src/roster.js'
import {skies} from '../src/rules.js'
import {bosses} from '../src/story.js'

const setups=[]
for(let left=1;left<=6;left++)for(let right=1;right<=6;right++){
 for(const objective of Object.keys(objectives))for(const {id} of battlefields)setups.push({left,right,objective,map:id})
}
assert.equal(setups.length,22464)
// Venomoth kept Wartortle asleep. Nidoran could not find a route past the guards.
// On Route 20, Goldeen must flank while Shellder contests the banner.
const trials=process.argv.includes('--regressions')?[498,4658,12475,14090]:selection(setups.length)
const tested=new Set(),failed=[]
const {play,report,history}=battleRun({full:true,trace:process.argv.includes('--trace')})
const rosters=[new Set(),new Set()]
for(const i of trials){
 const {left,right,objective,map}=setups[i]
 const seed=(Math.imul(i+1,0x9e3779b1)^0xc75a2e49)>>>0,roll=random(seed)
 const pick=pool=>pool[roll(pool.length)]
 const rules=setup('skirmish',pick(difficulties),map)
 Object.assign(rules,{seed,objective,night:!!roll(2),weather:pick(skies),level:pick(skirmishLevels),wild:!!roll(2)})
 rules.teams=[left,right].map(n=>shuffled(ids.length,roll).slice(0,n).map(k=>ids[k]))
 if(objective==='boss'){
  const id=pick(Object.values(bosses))[0],team=rules.teams[1]
  team.splice(Math.max(0,team.indexOf(id)),1)
  team.unshift(id)
 }
 try{
  const b=customBattle(rules),c=newCampaign(seed)
  const groups=rules.teams.map((expected,side)=>{
   const partners=b.units.filter(u=>u.side===side&&!u.npc)
   assert.deepEqual(partners.map(u=>u.id),expected)
   assert.equal(partners.filter(u=>!u.reserve).length,Math.min(fieldCap(b,side),expected.length))
   for(const u of partners)rosters[side].add(u.id)
   return partners.length
  })
  const code=[...groups,b.objective,b.id].join('/')
  assert.ok(!tested.has(code))
  play({...saveTag,c,b,ctx:{kind:'skirmish',rules},home:false},pick(['auto','first','last','quickest']))
  tested.add(code)
 }catch(e){
  console.error('node tests/battle-lineups.mjs --case='+i,JSON.stringify(setups[i]),rules.weather,rules.difficulty,rules.level,rules.wild,e.message,JSON.stringify(history))
  if(!process.argv.includes('--diagnose'))throw e
  failed.push(i)
 }
 if((i+1)%1000===0)console.log('Attempted',i+1,'of',setups.length,'lineups ·',report.turns,'turns ·',failed.length,'failures')
}
console.log('Lineup results',report)
assert.deepEqual(failed,[],'failed lineups')
assert.equal(report.battles,trials.length)
assert.equal(report.wins+report.losses,report.battles)
assert.equal(report.late,0)
if(trials.length===setups.length){
 for(const group of rosters)assert.deepEqual(group,new Set(ids))
 for(const {left,right,objective,map} of setups)assert.ok(tested.has([left,right,objective,map].join('/')))
 for(const k of ['wins','losses','throws','prompts','switches','charges','reloaded'])assert.ok(report[k]>0,k)
}
