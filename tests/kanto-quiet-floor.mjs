// Paired replays of the four-member beta party with current legal loadouts after losing the
// mandatory Tower duel. Use its weather, gear and party, with one factor
// changed at a time. This is a diagnostic, not a human difficulty target.
import assert from 'node:assert/strict'
import {readFileSync,writeFileSync,mkdirSync} from 'node:fs'
import {catalogByKey,contextOf} from '../src/story.js'
import {encounter,need,contract} from '../src/campaign.js'
import {applyItemPlan} from '../src/bag.js'
import {plan} from '../src/ai.js'
import {restoreSave} from '../src/saves.js'
import {difficulties} from '../src/challenges.js'
import {strictAction} from './battle-runner.mjs'
import {invariant} from './battle-invariants.mjs'
import {visit} from './kanto-path.mjs'
import {prepare} from './kanto-pregame.mjs'
const raw=JSON.parse(readFileSync('tests/kanto-quiet-floor-current.json'))
const ctx=contextOf(catalogByKey.farewell)
const count=Number(process.argv[2]||32)
assert.ok(Number.isInteger(count)&&count>0&&count<=4096)
const results={count,battles:0,turns:0,lessons:0,swaps:0,tests:[]}
const {c:base}=restoreSave(structuredClone(raw))
assert.deepEqual(base.order.map(i=>base.box[i].id),[25,51,20,18])
visit(base,'tower')
assert.equal(need(base,contract(base,ctx)),'')
// A fifth partner matching the species in the trainer’s successful rematch, at the
// level reached before the duel. Use the same stats in every paired case.
const recruit={id:67,level:35,nature:'Calm',iv:[2,0,0,1,0,3],xp:0,bond:50,
 moves:['Submission','Seismic Toss','Bulk Up','Karate Chop'],skills:[],held:'',luminous:false,
 met:{day:27,place:'r9',map:11,level:34,ball:'Poké Ball'}}
for(const difficulty of difficulties){
 const before=results.battles
 for(const extra of [false,true])for(const gear of [false,true])for(const draft of [false,true]){
  const outcomes=[]
  const m={difficulty,extra,gear,draft,outcomes,wins:0}
  for(let trial=0;trial<count;trial++){
   const c=structuredClone(base)
   c.seed=(c.seed+Math.imul(0x9e3779b9,trial))>>>0
   if(extra){
    c.order.push(c.box.length)
    c.box.push(structuredClone(recruit))
    for(const key of ['seen','caught'])if(!c[key].includes(67))c[key].push(67)
   }
   if(gear){
    // Pikachu is the one original partner that can still evolve.
    // Use identical items on both sides of the Machoke comparison.
    assert.ok(applyItemPlan(c,0,'Eviolite','give'))
    assert.ok(applyItemPlan(c,3,'Muscle Band','give'))
   }
   if(draft)prepare(c,ctx,difficulty,results)
   const b=encounter(c,ctx,difficulty)
   assert.deepEqual(b.units.filter(u=>u.side).map(u=>u.id),[18,65,112,130,135])
   for(let i=0;i<500&&!b.end;i++){
    strictAction(b,plan(b))
    results.turns++
    b.events=[]
   }
   invariant(b)
   assert.ok(['win','loss'].includes(b.end))
   results.battles++
   m.wins+=Number(b.end==='win')
   outcomes.push(b.end==='win'?b.round:-b.round)
  }
  results.tests.push(m)
  console.log(difficulty,extra?'five':'four',gear?'gear':'bare',draft?'matchups':'direct',m.wins,'/',count)
 }
 assert.equal(results.battles-before,count*8)
}
assert.deepEqual(raw,JSON.parse(readFileSync('tests/kanto-quiet-floor-current.json')))
mkdirSync('.work/kanto',{recursive:true})
writeFileSync('.work/kanto/quiet-floor-'+count+'.json',JSON.stringify(results))
console.log('Paired Tower replays',results.battles,'battles,',results.turns,'turns')
