import {postgame as newCampaign} from './kanto-fixtures.mjs'
// No edits to HP, inventory, battle outcomes or rewards. Play every ordered
// pair in each fixed draft, then a larger sample with type-aware choices.
import assert from 'node:assert/strict'
import {climb} from './tower-pilot.mjs'
import {rentalsFor,towerDraft} from '../src/tower.js'

const trials=()=>({runs:0,battles:0,turns:0,cleared:Array(12).fill(0)})
const pairs=trials(),guided=trials()
function play(summary,seed,pair){
 const outcome=climb(seed,{pair,keep:seed%2===1})
 summary.runs++
 summary.turns+=outcome.turns
 summary.battles+=outcome.lineups.length
 assert.equal(outcome.lineups[0].length,2)
 assert.equal(outcome.lineups.length,Math.min(12,outcome.cleared+1))
 if(pair){
  const starters=rentalsFor(towerDraft(newCampaign(seed)))
  assert.deepEqual(outcome.lineups[0],pair.map(i=>starters[i].id))
 }
 for(let j=0;j<outcome.cleared;j++)summary.cleared[j]++
}
for(let seed=0;seed<12;seed++){
 for(let a=0;a<6;a++)for(let b=0;b<6;b++)if(a!==b)play(pairs,seed,[a,b])
 console.log('Every ordered pair tested for draft',seed,'·',pairs.runs,'runs')
}
console.log('All picks',pairs)
for(let seed=483;seed<733;seed++){
 play(guided,seed)
 if(guided.runs%50===0)console.log('Type-aware picks ·',guided.runs,'runs')
}
console.log('Type-aware picks',guided)
assert.equal(pairs.runs,360)
assert.equal(guided.runs,250)
// Guard against an unwinnable start, not a particular overall win rate.
for(const group of [pairs,guided]){
 assert.ok(group.cleared[0]>=group.runs*.90,'First floor is too harsh for two rentals')
 assert.ok(group.cleared[3]>0,'Nobody reached the refund floor')
 assert.ok(group.cleared[7]>0,'Nobody reached the recovery floor')
}
assert.ok(guided.cleared[11]>0,'No full clears in the fixed sample')
