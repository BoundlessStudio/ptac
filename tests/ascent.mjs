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
import {climb,demoRoute} from './tower-pilot.mjs'
import {active} from '../src/combat.js'
// Keep both control teams. Earlier control battles change the health
// brought to Mew. The exact original fourth floors and the two original
// responses are also replayed from 20590e2 in tower-history.test.js.
{
 let quake=false,counter=false
 const run=climb(623,{check:true,pair:[1,2],onTurn(b,floor){
  if(floor===1&&b.log.includes('Golem used Earthquake.'))quake=true
  if(floor!==4)return
  const mew=b.units.find(u=>u.side&&u.id===151)
  if(mew?.transformed!==61)return
  assert.deepEqual(mew.types,['Water'])
  assert.ok(mew.boss&&mew.moves.includes('Water Gun'))
  counter||=b.log.includes('Mew used Water Gun.')
 }})
 assert.deepEqual(run.lineups[0],[3,76])
 assert.ok(quake&&counter,'Golem uses Earthquake and Mew copies Poliwhirl’s Water Gun')
 assert.equal(run.cleared,3)
}
{
 let shock=false
 const run=climb(623,{check:true,onTurn(b,floor){
  if(floor===4&&b.log.includes('Mew used Thunderbolt.')&&b.log.some(s=>s.startsWith('Poliwhirl lost')&&s.includes('Super effective')))shock=true
 }})
 assert.deepEqual(run.lineups[0],[76,85])
 assert.ok(shock)
 assert.equal(run.cleared,11)
}
{
 const run=climb(713,{check:true})
 assert.deepEqual(run.lineups[0],[126,149])
 assert.equal(run.cleared,11)
}
// Keep the previous five demo drafts as losing controls. They must still
// restore every transition and leave the campaign alone.
for(const [seed,pair,strategy,cleared] of [
 [535,[2,3],null,7],[623,[1,3],'lead',3],[627,[0,5],null,7],
 [637,[2,3],'sweep',11],[713,[1,3],null,3]
])assert.equal(climb(seed,{check:true,pair,strategy}).cleared,cleared,'prior draft '+seed)
// The original Magneton/Cloyster pair exits on five. A second pair on
// the same seed reaches Mewtwo and loses. The third goes on to win.
for(const [pair,team,floor] of [[[3,4],[82,91],5],[[1,3],[34,82],12]]){
 let result
 const run=climb(535,{check:true,pair,onTurn(b,f){
  if(f===floor&&b.end)result=b.end
 }})
 assert.deepEqual(run.lineups[0],team)
 assert.equal(run.cleared,floor-1)
 assert.equal(result,'loss')
}
// No forced victories or edited stats. Play every round and reload each transition.
for(const [i,seed] of [535,623,627,637,713].entries()){
 const route=climb(seed,{check:true,keep:i%2===0,...demoRoute(seed)})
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

