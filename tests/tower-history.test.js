// Preserve the original fourth floors separately from the live climbs.
// Play the 20590e2 Tower pilot on seed 623 up to its fourth runBattle
// call with each draft. These are the two ready runs at that call.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import test from 'node:test'
import {runBattle} from '../src/challenges.js'
import {active} from '../src/combat.js'
import {auto,plan} from '../src/ai.js'

const {release,controls}=JSON.parse(readFileSync(new URL('./contract/2.1/tower-623.json',import.meta.url)))
assert.equal(release,'20590e2')
assert.deepEqual(controls.map(c=>[c.seed,...c.draft]),[[623,1,2],[623,2,5]])
for(const [i,{run}] of controls.entries()){
 test('2.1 Tower 623 · original floor four · '+(i?'Golem and Dodrio face a copied Water Gun':'Venusaur and Golem face Thunderbolt'),()=>{
  assert.equal(run.n,3)
  const b=runBattle(structuredClone(run)),moves=[]
  let turns=0
  while(!b.end){
   assert.ok(++turns<=23)
   const actor=active(b),pick=plan(b),opponent=b.units.find(v=>v.id===61),hp=opponent.hp
   auto(b,pick)
   if(actor.id===151){
    moves.push([turns,pick.m?.name])
    if(!i&&turns<=13){
     assert.ok(b.log.includes('Mew used Thunderbolt.'))
     assert.ok(b.log.includes('Poliwhirl lost '+(hp-opponent.hp)+' HP · Super effective!'))
     assert.equal(opponent.hp,({2:120,8:64,13:0})[turns])
    }
    if(i){
     assert.equal(actor.transformed,61)
     assert.deepEqual(actor.types,['Water'])
     assert.ok(actor.boss&&actor.moves.includes('Water Gun'))
     if(turns===8){
      assert.ok(b.log.includes('Mew used Water Gun.'))
      assert.ok(b.log.includes('Marowak lost 94 HP · Super effective!'))
     }
    }
   }
   b.events=[]
  }
  assert.deepEqual(moves,i?[[3,'Transform'],[8,'Water Gun'],[12,'Surf'],[16,'Surf'],[19,'Water Gun'],[22,'Water Gun']]:
   [[2,'Thunderbolt'],[8,'Thunderbolt'],[13,'Thunderbolt'],[16,'Life Dew']])
  assert.deepEqual([b.end,b.round,turns],i?['loss',4,23]:['win',4,20])
  assert.deepEqual(b.units.map(u=>u.hp),i?[0,0,0,0,119,0,0,58]:[79,0,28,32,26,0,0,0])
 })
}
