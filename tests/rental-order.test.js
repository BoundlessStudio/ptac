import test from 'node:test'
import assert from 'node:assert/strict'
import {newCampaign} from '../src/campaign.js'
import {newRun,leadPartner,stageFor,runBattle} from '../src/challenges.js'
import {campHeal,swapTower} from '../src/tower.js'
import {reachFloor} from './tower-fixture.mjs'
import {derive} from '../src/roster.js'
import {alive,fieldSize} from '../src/combat.js'

test('Every pair across all surviving rental subsets respects the camp order, HP, moves and gear',()=>{
 const c=newCampaign(483),base=reachFloor(c,4)
 const party=structuredClone(c)
 let allowed=0,rejected=0
 for(let mask=1;mask<64;mask++)for(let start=0;start<6;start++)for(const i of [-1,0,1,2,3,4,5,6,2.5,null,'1']){
  const run=structuredClone(base)
  for(const [index,m] of run.squad.entries())m.condition=mask&(1<<index)?.75:0
  const before=structuredClone(run)
  const ok=Number.isInteger(i)&&i>=0&&i<6&&i!==start&&!!(mask&(1<<start))&&!!(mask&(1<<i))
  assert.equal(swapTower(run,start,i),ok)
  if(!ok){assert.deepEqual(run,before);rejected++;continue}
  allowed++
  const want=before.squad
  ;[want[i],want[start]]=[want[start],want[i]]
  assert.deepEqual(run,before)
  const b=runBattle(run)
  const first=alive(b).filter(v=>!v.side&&!v.npc)
  assert.deepEqual(first.map(v=>v.id),want.filter(m=>m.condition>0).slice(0,fieldSize(stageFor(run).level)).map(m=>m.id))
  assert.equal(first[0].hp,Math.ceil(first[0].max*.75))
 }
 assert.equal(allowed,30*16)
 assert.equal(rejected,63*6*11-allowed)
 assert.ok(!leadPartner(base,1))
 assert.deepEqual(c,party)
})

test('All four medicines respect camp availability, health, stock and spending rules',()=>{
 for(const kind of ['tower','tournament'])for(const n of [0,1,2])for(const hp of [0,.2,.75,1]){
  const c=newCampaign(483),base=kind==='tower'?reachFloor(c,4):newRun(c,kind,true)
  base.n=n
  for(const m of base.squad)m.condition=hp
  const camp=kind==='tower'&&n>0
  for(const i of [-1,0,1,2,3,4,5,6])for(const item of ['Potion','Full Restore','Revive','Ether'])for(const count of [0,2]){
   const run=structuredClone(base)
   run.pack[item]=count
   const before=structuredClone(run)
   const ok=!!(camp&&run.squad[i]&&count&&hp<1&&(item==='Revive'?hp===0:item!=='Ether'&&hp>0))
   assert.equal(campHeal(run,i,item),ok)
   if(ok){
    const m=before.squad[i]
    m.condition=item==='Revive'?.5:item==='Potion'?Math.min(1,hp+32/derive(m).max):1
    before.pack[item]--
   }
   assert.deepEqual(run,before)
  }
 }
})
test('The tournament keeps its own six-partner lead control, including fallback and invalid choices',()=>{
 const c=newCampaign(483),before=structuredClone(c)
 for(const rentals of [true,false]){
  const base=newRun(c,'tournament',rentals)
  for(let i=-1;i<=base.squad.length;i++){
   const r=structuredClone(base),expected=structuredClone(base.squad)
   const ok=i>0&&i<expected.length
   if(ok)expected.unshift(expected.splice(i,1)[0])
   assert.equal(leadPartner(r,i),ok)
   assert.deepEqual(r.squad,expected)
   assert.deepEqual(runBattle(r).units.filter(v=>!v.side).map(m=>m.id),expected.map(m=>m.id))
  }
 }
 assert.deepEqual(c,before)
})
