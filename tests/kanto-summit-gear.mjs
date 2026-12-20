// A paired comparison modeled on Ember's Standard journey. Replay the gate,
// prepare at the last Center and set moves through Type matchups. The resulting
// checkpoint reproduces a four-round loss on the current learnsets.
// Use the same five Pokémon and the same 5 items across every seed.
import assert from 'node:assert/strict'
import {entry} from './kanto-summit-entry.mjs'
import {writeFileSync,mkdirSync} from 'node:fs'
import {catalogByKey,contextOf} from '../src/story.js'
import {encounter,need,contract} from '../src/campaign.js'
import {restoreSave} from '../src/saves.js'
import {setOrder,swapLeads} from '../src/matchups.js'
import {applyItemPlan} from '../src/bag.js'
import {difficulties} from '../src/challenges.js'
import {strictAction} from './battle-runner.mjs'
import {invariant} from './battle-invariants.mjs'
import {plan} from '../src/ai.js'
import {verify} from './kanto-path.mjs'
const raw=entry()
const {c:base}=restoreSave(structuredClone(raw))
const ctx=contextOf(catalogByKey.summit)
assert.equal(need(base,contract(base,ctx)),'')
assert.deepEqual(base.order.map(i=>[base.box[i].id,base.box[i].level]),[[114,46],[6,41],[55,41],[18,46],[20,41]])
assert.equal(base.badges.length,8)
assert.ok(base.order.every(i=>!base.box[i].held))
const gear=[[55,'Wise Glasses'],[6,'Expert Belt'],[114,'Shell Bell'],[18,'Leftovers'],[20,'Muscle Band']]
const count=Number(process.argv[2]||32)
assert.ok(Number.isSafeInteger(count)&&count>=1&&count<=1024)
const report={count,gear,tests:[],turns:0,battles:0}
for(const difficulty of difficulties)for(const first of [114,55])for(const held of [0,1,5]){
 const row={difficulty,first,held,outcomes:[],wins:0}
 const c=structuredClone(base)
 if(first===55)assert.ok(setOrder(c,swapLeads(c.order,0,2)))
 for(const [id,name] of gear.slice(0,held)){
  const slot=c.box.findIndex(m=>m.id===id)
  assert.equal(c.bag[name],1)
  assert.ok(applyItemPlan(c,slot,name,'give'))
  assert.equal(c.box[slot].held,name)
 }
 assert.equal(c.coins,base.coins)
 verify(c)
 for(let i=0;i<count;i++){
  const snapshot=structuredClone(c)
  snapshot.seed=(snapshot.seed+Math.imul(0x9e3779b9,i))>>>0
  const b=encounter(snapshot,ctx,difficulty)
  assert.deepEqual(b.units.filter(u=>u.side).map(u=>u.id),[18,112,65,130,59,9])
  assert.equal(b.units.find(u=>!u.side).id,first)
  for(let j=0;!b.end&&j<500;j++){
   strictAction(b,plan(b))
   b.events=[]
   report.turns++
  }
  invariant(b)
  assert.ok(['win','loss'].includes(b.end))
  if(i===0&&first===114&&!held&&difficulty==='Standard'){
   assert.equal(b.end,'loss')
   assert.equal(b.round,4)
  }
  row.wins+=Number(b.end==='win')
  row.outcomes.push((b.end==='win'?1:-1)*b.round)
  report.battles++
 }
 console.log(difficulty,first===114?'Tangela':'Golduck',held,'held,',row.wins,'of',count,'wins')
 report.tests.push(row)
}
assert.equal(report.battles,count*18)
assert.deepEqual(raw,entry())
mkdirSync('.work/kanto',{recursive:true})
writeFileSync('.work/kanto/summit-'+count+'.json',JSON.stringify(report))
console.log('Victory Road',report.battles,'battles',report.turns,'turns')
