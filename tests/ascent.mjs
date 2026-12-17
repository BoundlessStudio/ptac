import assert from 'node:assert/strict'
import {newCampaign} from '../src/campaign.js'
import {auto} from '../src/ai.js'
import {validSave} from '../src/saves.js'
import {newRun,runBattle,prizeFor,leadPartner} from '../src/challenges.js'
import {climb,demoPicks} from './tower-pilot.mjs'
import {active} from '../src/combat.js'
// Retain the former Golem/Dodrio route. Mew can now escape its Dark
// weakness and turn Poliwhirl's Water Gun against this fragile lineup.
{
 let counter=false
 const run=climb(623,{check:true,onTurn(b,floor){
  if(floor!==4)return
  const mew=b.units.find(u=>u.side&&u.id===151)
  if(mew?.transformed!==61)return
  assert.deepEqual(mew.types,['Water'])
  assert.ok(mew.boss&&mew.moves.includes('Water Gun'))
  counter||=b.log.includes('Mew used Water Gun.')
 }})
 assert.deepEqual(run.lineups[0],[76,85])
 assert.ok(counter,'Guardian Mew should use Poliwhirl’s Water Gun on floor four')
}
// No forced victories or edited stats. Play every round and reload each transition.
for(const [i,seed] of [535,623,627,637,713].entries()){
 const route=climb(seed,{check:true,keep:i%2===0,pair:demoPicks(seed)})
 assert.equal(route.cleared,12)
 console.log('Cleared all twelve Tower floors with seed',seed,'in',route.turns,'turns')
}
{
 const kind='tournament'
 const c=newCampaign(483),before=structuredClone(c)
 let run=newRun(c,kind,true),turns=0
 while(run){
  const b=runBattle(run)
  const state={version:2,c,b,ctx:{kind,run},home:false}
  let n=0
  while(!b.end&&n++<500){
   assert.ok(active(b).hp>0)
   auto(b)
   b.events=[]
   assert.ok(validSave(state),'Save rejected during '+b.label)
  }
  turns+=n
  const prize=prizeFor(c,b,{run})
  assert.ok(validSave(state),'Save rejected after '+b.label)
  console.log(b.label,b.end,n+' turns',b.reason)
  assert.equal(b.end,'win')
  if(prize.next&&prize.next.n===3){
   const final=prize.next
   // Run the same final with every rental lead. The trainer can counter
   // a Surf setup, so check multiple viable lineups, including the old
   // Pikachu lead, and ensure that a defeat never spends real resources.
   const winners=[],defeats=[]
   for(const [index,m] of final.squad.entries()){
    const guest=structuredClone(c),trial=structuredClone(final)
    if(index)assert.ok(leadPartner(trial,index))
    const duel=runBattle(trial)
    const save={version:2,c:guest,b:duel,ctx:{kind,run:trial},home:false}
    let attempt=0
    while(!duel.end&&attempt++<500){
     auto(duel);duel.events=[]
     assert.ok(validSave(save))
    }
    const prize=prizeFor(guest,duel,{run:trial})
    assert.ok(!prize.next)
    assert.ok(validSave(save))
    if(duel.end==='win'){
     winners.push(m.id)
     assert.equal(guest.coins,c.coins+200)
     assert.equal(guest.arenas,c.arenas+1)
     assert.deepEqual(guest.box,c.box)
     assert.deepEqual(guest.bag,c.bag)
    }else{
     assert.equal(duel.end,'loss')
     defeats.push(m.id)
     assert.deepEqual(guest,c)
    }
   }
   console.log('Rental leads won',winners,'lost',defeats)
   assert.equal(winners.length+defeats.length,6)
   assert.ok(winners.length>=2&&defeats.length>=1)
   // Lead with Chansey to support Blastoise and Pikachu in the main run.
   assert.ok(leadPartner(final,final.squad.findIndex(m=>m.id===113)))
  }
  const restored=JSON.parse(JSON.stringify(state))
  assert.ok(validSave(restored))
  run=restored.b.reward.next
 }
 assert.deepEqual(c.box,before.box)
 assert.deepEqual(c.bag,before.bag)
 assert.equal(c.coins,before.coins+200)
 assert.equal(c.arenas,1)
 console.log('Cleared',kind,'in',turns,'turns using rental partners.')
}

