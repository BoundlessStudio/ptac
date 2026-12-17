import assert from 'node:assert/strict'
import test from 'node:test'
import {active,unit,act,itemMove} from '../src/combat.js'
import {health,createMon} from '../src/roster.js'
import {newCampaign,openField,encounter,expedition,canRun,returnPlan,leaveWild,settle} from '../src/campaign.js'
import {validSave,restoreSave} from '../src/saves.js'
import {pinTrail} from '../src/trails.js'

function outing(){
 const c=newCampaign(483),ctx={expedition:expedition(c)},b=encounter(c,ctx)
 return {version:2,c,b,ctx,home:false}
}
test('Only a player turn on an actual wild expedition enables Run',()=>{
 const file=outing(),{b,c,ctx}=file
 assert.ok(canRun(b,ctx));assert.ok(validSave(file))
 for(const overrides of [{wild:false},{end:'loss'},{practice:true},{mode:'Story'},{objective:'capture'},{cur:b.mark},{reward:{}}]){
  assert.equal(canRun({...b,...overrides},ctx),false)
 }
 for(const bogus of [{},{main:0},{...ctx,main:1},{side:1},{...ctx,kind:'sandbox'}]){
  assert.equal(canRun(b,bogus),false)
 }
 const copy=structuredClone(c),story=openField(c)
 assert.equal(leaveWild(c,story,{main:0}),false)
 assert.deepEqual(c,copy)
})
test('Returning costs one game hour even at midnight and never pays cash, experience or clues',()=>{
 for(let hour=0;hour<24;hour++){
  const {b,c,ctx}=outing()
  c.hour=hour;c.day=8
  pinTrail(c,43);c.clues={43:1};ctx.expedition.trail=43
  const before=structuredClone(c)
  const info=returnPlan(c,b,ctx)
  assert.deepEqual(before,c)
  assert.equal(info.day,hour===23?9:8)
  assert.equal(info.hour,(hour+1)%24)
  assert.ok(leaveWild(c,b,ctx))
  assert.equal(c.hour,info.hour);assert.equal(c.day,info.day)
  assert.equal(c.expeditions,1)
  assert.notEqual(c.seed,before.seed)
  assert.equal(c.trail,43);assert.deepEqual(c.clues,{43:1})
  for(const key of ['wins','losses','coins','rank','done','badges','side','bond','bag'])assert.deepEqual(c[key],before[key])
  assert.deepEqual(c.box.map(m=>[m.xp,m.bond]),before.box.map(m=>[m.xp,m.bond]))
  assert.ok(validSave({version:2,c,b,ctx,home:false}))
 }
})
test('Run returns loaned balls, closes a completed trail and preserves a shiny catch in the PC across reload',()=>{
 const file=outing(),{c,b,ctx}=file
 c.box.push(createMon(15),createMon(23));c.order.push(4,5)
 const lead=active(b),target=unit(b,7),guest=unit(b,2)
 target.luminous=true
 pinTrail(c,target.id);c.clues={[target.id]:2}
 ctx.expedition.trail=target.id;b.trailUid=target.uid
 lead.hp=13;guest.hp=0
 assert.ok(act(b,itemMove('Ultra Ball'),target.i))
 // The next opponent may have the turn. Resume at the uninjured reserve.
 const partner=b.units.find(v=>!v.side&&v.hp&&!v.reserve)
 b.cur=partner.uid
 ctx.expedition.supplies=2;b.bag['Great Ball']++
 const before=structuredClone(file)
 const info=returnPlan(c,b,ctx)
 assert.deepEqual(info.spent,[['Ultra Ball',1]])
 assert.equal(info.fainted,1)
 assert.deepEqual(before,file)
 assert.ok(leaveWild(c,b,ctx))
 assert.equal(c.trail,undefined)
 assert.equal(c.clues[43],undefined)
 assert.equal(c.bag['Great Ball'],3)
 assert.equal(c.bag['Ultra Ball'],0)
 assert.equal(c.order.length,6);assert.equal(c.box.length,7)
 assert.equal(c.box[6].id,target.id);assert.equal(c.box[6].luminous,true)
 assert.deepEqual(c.box[6].iv,target.iv)
 assert.equal(c.box[6].nature,target.nature)
 assert.equal(c.box[6].met.ball,'Ultra Ball')
 assert.equal(health(c.box[0]),Math.max(1,lead.hp))
 assert.equal(health(c.box[1]),1)
 assert.ok(validSave(file))
 const saved=structuredClone(file)
 assert.equal(leaveWild(c,b,ctx),false)
 assert.equal(settle(c,b,ctx),b.reward)
 assert.deepEqual(file,saved)
 assert.ok(restoreSave(structuredClone(file)))
 for(const unsafe of [f=>f.b.reward=null,f=>f.b.reward.coins=100,f=>f.b.captured.push(7),f=>f.b.reward.arrivals[0].index=0,f=>f.ctx={main:0},f=>f.b.mode='Story']){
  const copy=structuredClone(file);unsafe(copy)
  assert.equal(validSave(copy),false)
 }
})

