import {saveTag} from '../src/saves.js'
import {postgame as newCampaign,charmParty} from './kanto-fixtures.mjs'
// Cross the ordered draft pairs, fees, Shiny Charm, party capacity and all
// 27 routes through the three supply stops. These are settlement probes.
// ascent.mjs and battle-rentals.mjs play unmodified battles separately.
import assert from 'node:assert/strict'
import {register,prepareExpedition,revealExpedition,expedition} from '../src/campaign.js'
import {guardians} from '../src/collection.js'
import {createMon,ids,health} from '../src/roster.js'
import {towerDraft,towerStage,opponentsAt,offersFor,leaveTower,takeSupply,towerEquip,recruitTower,
 swapTower,campaignPartner,claimTower,canKeep,originalMember} from '../src/tower.js'
import {shinyRates} from '../src/wild-odds.js'
import {draftPair,clearFloor} from './tower-fixture.mjs'
import {validSave,restoreSave} from '../src/saves.js'

const json=d=>JSON.parse(JSON.stringify(d))
const report={runs:0,floors:0,skips:0,recruits:0,replaced:0,swaps:0,fainted:0,refunds:0,withdrawals:0,
 money:0,party:0,storage:0,blocked:0,checks:0,shiny:0}
const prizes=new Set(),origins=new Set()
for(const paid of [false,true])for(const charm of [false,true])for(const full of [false,true])
for(let a=0;a<6;a++)for(let b=0;b<6;b++)if(a!==b)for(let gifts=0;gifts<27;gifts++){
 const j=report.runs++,c=(charm?charmParty:newCampaign)(j+1)
 if(full){
  c.box.push(createMon(38,22),createMon(97,19))
  c.order.push(c.box.length-1,c.box.length-2)
  register(c,38);register(c,97)
 }
 c.coins=50
 prepareExpedition(c);revealExpedition(c,expedition(c))
 const home=json(c),hunt=expedition(c)
 if(paid){
  const prior=draftPair(c)
  assert.ok(leaveTower(c,prior))
  report.withdrawals++
 }
 let r=draftPair(c,[a,b])
 assert.equal(r.charm,charm)
 assert.equal(c.coins,paid?0:50)
 for(let n=1;n<=12;n++){
  const {next,state}=clearFloor(c,r,field=>{
   const players=field.units.filter(v=>!v.side&&!v.npc)
   assert.deepEqual(players.map(m=>[m.floor,m.slot]),r.squad.filter(m=>m.condition).map(m=>[m.floor,m.slot]))
   if(players.length>1&&n>1&&(j+n)%3===1){
    const down=players[(n+j)%Math.min(players.length,3)]
    down.hp=0;report.fainted++
   }
   for(const u of players)if(u.hp>0)u.hp=Math.max(1,u.hp-(n+j)%20)
  })
  report.floors++
  assert.equal(c.coins,paid&&n<4?0:50)
  if(paid&&n===4)report.refunds++
  const offers=offersFor(next)
  const list=state.b.units.filter(v=>v.side&&!v.boss)
  assert.deepEqual(offers.map(m=>[m.id,m.luminous]),list.map(m=>[m.id,m.luminous]))
  if(n%4===0){
   assert.ok(!recruitTower(next,0,next.squad.length===6?0:undefined))
   report.blocked++
  }
  if((j+n)%5===2||gifts===26){
   const previous=json(next.squad)
   assert.ok(recruitTower(next,-1))
   assert.deepEqual(next.squad,previous)
   report.skips++
  }else{
   const pick=offers[(j+n)%offers.length]
   const k=next.squad.length===6?(j*7+n)%6:undefined
   if(k!=null){assert.ok(!recruitTower(next,pick.slot));report.replaced++}
   assert.ok(recruitTower(next,pick.slot,k))
   assert.deepEqual(next.squad[k??next.squad.length-1],pick)
   assert.ok(next.squad.length<=6)
   report.recruits++
  }
  if(next.phase==='supply'){
   const choice=Math.floor(gifts/3**(n/3-1))%3
   assert.ok(takeSupply(next,choice))
   assert.equal(takeSupply(next,choice),false)
   const i=(j+n)%next.squad.length
   if(next.locker.length&&next.squad[i].held!==next.locker[0])assert.ok(towerEquip(next,i,0))
  }
  if(next.phase==='ready'){
   const slots=next.squad.flatMap((m,i)=>m.condition?[i]:[])
   if(slots.length>1){
    assert.ok(swapTower(next,slots[0],slots.at(-1)))
    report.swaps++
   }
  }
  assert.ok(validSave(state),'invalid settlement '+j+' floor '+n)
  if((j+n)%6===0){
   const reload=restoreSave(json(state))
   assert.ok(reload);assert.deepEqual(reload.b.reward.next,json(next));report.checks++
  }
  r=next
 }
 prizes.add(r.gifts.join(','))
 assert.equal(r.phase,'prize')
 assert.deepEqual(expedition(c),hunt)
 assert.equal(c.coins,50)
 const eligible=r.squad.flatMap((m,i)=>canKeep(r,m)?[i]:[])
 for(const [i,m] of r.squad.entries()){
  assert.equal(eligible.includes(i),m.floor>0&&!guardians.includes(m.id))
  if(!eligible.includes(i)){assert.ok(!claimTower(c,r,i));report.blocked++;continue}
  const p=campaignPartner(c,r,i)
  assert.equal(p.id,m.id)
  assert.equal(p.luminous,m.luminous)
  assert.equal(p.held,'');assert.equal(p.skills.length,0)
  assert.equal(p.level,Math.round(home.order.reduce((n,i)=>n+home.box[i].level,0)/home.order.length))
  assert.equal(health(p),health({...p,condition:1}))
  assert.deepEqual(originalMember(r,m).iv,p.iv)
  assert.equal(p.met.tower,m.floor)
  origins.add(m.floor)
 }
 const target=(j%4===3||!eligible.length)?-1:eligible[j%eligible.length],copy=json(r)
 assert.ok(claimTower(c,r,target))
 assert.ok(!claimTower(c,copy,-1))
 assert.ok(!claimTower(c,copy,eligible[0]))
 if(target===-1){assert.equal(c.coins,650);assert.deepEqual(c.box,home.box);report.money++}
 else{
  assert.equal(c.coins,50)
  assert.equal(c.box.length,home.box.length+1);assert.equal(c.order.length,full?6:5)
  assert.equal(c.box.at(-1).id,r.squad[target].id)
  assert.deepEqual(c.box.slice(0,-1),home.box)
  if(c.box.at(-1).luminous)report.shiny++
  if(full)report.storage++;else report.party++
 }
 assert.deepEqual(c.bag,home.bag);assert.deepEqual(c.hunt,home.hunt)
 assert.equal(c.seed,home.seed);assert.equal(c.tower,12)
 assert.ok(validSave({...saveTag,c,home:true}))
 if(report.runs%1080===0)console.log(report.runs,'settlement paths checked')
}
assert.equal(report.runs,2*2*2*30*27);assert.equal(report.floors,report.runs*12)
assert.equal(origins.size,12);assert.ok(prizes.size>27)
assert.ok(Object.values(report).every(n=>n>0))
console.log('Tower transitions',report,'gift sequences',prizes.size)

// Color is tied to an individual, independent of payments and reservations.
// Verify all species and traits match between the ordinary and Charm runs.
let compared=0,base=0,boosted=0
for(let seed=0;compared<100000;seed++){
 const r=towerDraft(newCampaign(seed)),charmed={...r,charm:true}
 for(let n=0;n<12;n++){
  const q=towerStage(r,n)
  const ordinary=opponentsAt(r,n),bonus=opponentsAt(charmed,n)
  assert.deepEqual(q.foes,bonus.map(v=>v.id))
  for(const [i,m] of ordinary.entries()){
   const v=bonus[i]
   if(guardians.includes(m.id)){assert.ok(!m.luminous&&!v.luminous);continue}
   assert.deepEqual({...m,luminous:v.luminous},v)
   if(m.luminous){assert.ok(v.luminous);base++}
   if(v.luminous)boosted++
   if(++compared===100000)break
  }
  if(compared===100000)break
 }
}
assert.equal(shinyRates.wild,512)
for(const [actual,expected] of [[base,compared/512],[boosted,compared*(1-(511/512)**2)]]){
 assert.ok(Math.abs(actual-expected)<5*Math.sqrt(expected),actual+' compared to '+expected)
}
console.log('Tower color checks',{compared,base,boosted})
