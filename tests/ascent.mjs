// Winning the first invitational also crosses the League rank at 25.
function rankedBag(c){
 const bag={...c.bag}
 assert.ok(c.bond.League<25&&c.bond.League+3>=25)
 for(const k of ['Expert Belt','Shell Bell'])bag[k]=(bag[k]||0)+1
 return bag
}
import {saveTag} from '../src/saves.js'
import {postgame as newCampaign} from './kanto-fixtures.mjs'
import assert from 'node:assert/strict'
import {auto} from '../src/ai.js'
import {validSave} from '../src/saves.js'
import {newRun,runBattle,prizeFor,leadPartner} from '../src/challenges.js'
import {climb,demoPicks,demoStyle} from './tower-pilot.mjs'
import {active} from '../src/combat.js'
// Golem now survives its own Earthquake. Keep the original team as a
// control and test Mew's two different answers to the same recruit.
{
 let quake=false,shock=false
 const run=climb(623,{check:true,pair:[1,2],onTurn(b,floor){
  if(floor===1&&b.log.includes('Golem used Earthquake.'))quake=true
  if(floor===4&&b.log.includes('Mew used Thunderbolt.')&&b.log.some(s=>s.startsWith('Poliwhirl lost')&&s.includes('Super effective')))shock=true
 }})
 assert.deepEqual(run.lineups[0],[3,76])
 assert.ok(quake&&shock)
 assert.equal(run.cleared,11)
}
{
 const run=climb(713,{check:true})
 assert.deepEqual(run.lineups[0],[126,149])
 assert.equal(run.cleared,3)
}
// With Dodrio alongside Golem, Mew turns Poliwhirl’s Water Gun against the team.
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
// Magneton and Cloyster reaches Mewtwo but falls short on the current
// field. Keep testing the loss, including campaign isolation and restore.
// A different pair on the identical seed must win all twelve floors below.
{
 let result
 const climb535=climb(535,{check:true,pair:[3,4],onTurn(b,f){
  if(f===12&&b.end)result=b.end
 }})
 assert.deepEqual(climb535.lineups[0],[82,91])
 assert.equal(climb535.cleared,11)
 assert.equal(result,'loss')
}
// No forced victories or edited stats. Play every round and reload each transition.
for(const [i,seed] of [535,623,627,637,713].entries()){
 const route=climb(seed,{check:true,keep:i%2===0,pair:demoPicks(seed),strategy:demoStyle(seed)})
 assert.equal(route.cleared,12)
 console.log('Cleared all twelve Tower floors with seed',seed,'in',route.turns,'turns')
}
{
 const kind='tournament'
 const c=newCampaign(483),before=structuredClone(c)
 let run=newRun(c,kind,true),turns=0
 while(run){
  const b=runBattle(run)
  const state={...saveTag,c,b,ctx:{kind,run},home:false}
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
    const save={...saveTag,c:guest,b:duel,ctx:{kind,run:trial},home:false}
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
     assert.deepEqual(guest.bag,rankedBag(c))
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
 assert.deepEqual(c.bag,rankedBag(before))
 assert.equal(c.coins,before.coins+200)
 assert.equal(c.arenas,1)
 console.log('Cleared',kind,'in',turns,'turns using rental partners.')
}

