import {postgame} from './kanto-fixtures.mjs'
import {saveTag} from '../src/saves.js'
import test from 'node:test'
import assert from 'node:assert/strict'
import {newCampaign,party} from '../src/campaign.js'
import {effectiveness} from '../src/combat.js'
import {ids,species,getLearn,derive,health} from '../src/roster.js'
import {moves} from '../src/rules.js'
import {guardians} from '../src/collection.js'
import {towerDraft,towerFloors,towerLevel,offersFor,takeSupply,recruitTower,campaignPartner,claimTower,towerEquip} from '../src/tower.js'
import {validSave,restoreSave} from '../src/saves.js'
import {draftPair,clearFloor,reachFloor} from './tower-fixture.mjs'

function examples(){
 const all=new Set(towerFloors.flatMap(f=>f.pool))
 const paths=new Map()
 for(let seed=0;seed<256&&paths.size<all.size;seed++){
  const r=towerDraft(postgame(seed))
  for(let n=1;n<=12;n++)for(const m of offersFor({...r,n,phase:'recruit'})){
   if(!paths.has(m.id))paths.set(m.id,{m,seed,n,slot:m.slot})
  }
 }
 assert.deepEqual(new Set(paths.keys()),all)
 return paths
}
test('Every recruitable rival has a playable set at level 25, even as the last survivor',()=>{
 for(const [id,{m}] of examples()){
  assert.ok(!guardians.includes(id))
  assert.equal(m.level,towerLevel)
  const attacks=m.moves.map(k=>moves[k]).filter(v=>v.p>0)
  assert.ok(attacks.some(v=>v.c===1),species[id].name+' needs a 1 EP attack')
  for(const i of ids)assert.ok(attacks.some(a=>effectiveness(a,species[i])>0),species[id].name+' cannot hurt '+species[i].name)
 }
})
test('The last PC slot can take a prize. Full storage preserves the cash choice and never spends the prize twice',()=>{
 for(const capacity of [4999,5000]){
  const c=postgame(42),initial=c.coins
  const r=reachFloor(c,12)
  c.box.push(...Array.from({length:capacity-c.box.length},()=>structuredClone(c.box[0])))
  c.order=[0,1,2,3,4,5]
  const before=JSON.stringify({c,r})
  if(capacity===5000){
   assert.ok(!claimTower(c,r,2))
   assert.equal(JSON.stringify({c,r}),before)
   assert.ok(claimTower(c,r,-1))
   assert.equal(c.coins,initial+600)
  }else{
   assert.ok(claimTower(c,r,2))
   assert.equal(c.coins,initial)
   assert.equal(c.box.at(-1).met.tower,1)
  }
  assert.equal(c.box.length,5000)
  assert.deepEqual(c.order,[0,1,2,3,4,5])
  assert.ok(!claimTower(c,r,-1))
  assert.ok(validSave({...saveTag,c,home:true}))
 }
})
test('All Tower recruits can transfer at every campaign level with legal moves, full HP and no borrowed gear',()=>{
 const paths=examples()
 let previews=0
 for(const [id,{m,seed,n,slot}] of paths){
  const c=postgame(seed)
  let run=draftPair(c)
  for(let i=1;i<=12;i++){
   run=clearFloor(c,run).next
   assert.ok(recruitTower(run,i===n?slot:-1))
   if(run.phase==='supply')assert.ok(takeSupply(run,0))
   if(run.phase==='ready'&&run.squad.length===3&&!run.squad[2].held&&run.locker.length)assert.ok(towerEquip(run,2,0))
  }
  assert.equal(run.squad[2].id,id)
  assert.equal(run.squad[2].floor,n)
  assert.equal(run.phase,'prize')
  for(let level=1;level<=55;level++){
   for(const member of party(c))member.level=level
   const preview=campaignPartner(c,run,2)
   const label=species[id].name+' at Lv. '+level
   assert.equal(preview.level,level,label)
   assert.equal(preview.id,id,label)
   assert.equal(preview.luminous,m.luminous,label)
   assert.deepEqual(preview.iv,m.iv,label)
   assert.equal(preview.nature,m.nature,label)
   assert.equal(preview.held,'',label)
   assert.deepEqual(preview.skills,[],label)
   assert.equal(health(preview),derive(preview).max,label)
   assert.equal(new Set(preview.moves).size,4,label)
   assert.ok(preview.moves.every(k=>getLearn(preview).includes(k)),label)
   assert.ok(preview.moves.some(k=>moves[k].p&&moves[k].c===1),label)
   previews++
  }
  const expected=campaignPartner(c,run,2)
  assert.ok(claimTower(c,run,2))
  assert.deepEqual(c.box.at(-1),expected)
  const home={...saveTag,home:true,c}
  assert.ok(validSave(home))
  const loaded=restoreSave(JSON.parse(JSON.stringify(home)))
  assert.ok(loaded)
  assert.deepEqual(loaded.c.box.at(-1),expected)
 }
 assert.equal(previews,55*paths.size)
})
