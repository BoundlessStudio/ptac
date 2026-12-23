import {test} from 'node:test'
import assert from 'node:assert/strict'
import {save,verify,eight,visit,clearBattle} from './kanto-path.mjs'
import {fieldParty} from './kanto-fixtures.mjs'
import {enterLeague,leaveLeague,leagueContext,leagueLead,leagueFormation,leagueHeal,leagueKit} from '../src/kanto/league.js'
import {validSave,restoreSave} from '../src/saves.js'
import {contract,encounter,expedition,settle} from '../src/campaign.js'
import {healTeam} from '../src/kanto/care.js'
import {capFor} from '../src/kanto/leaders.js'
import {companion,legalPartner} from '../src/community/design.js'
import {costForLevel,levelUp} from '../src/roster.js'
import {useReserveMedicine} from '../src/combat.js'
import {trade} from '../src/mart.js'
import {invariant} from './battle-invariants.mjs'

const file=eight(fieldParty(12,[16,1,6,16,7,25],36),{check:false})
healTeam(file.box)
function entrant(){
 const c=structuredClone(file)
 Object.assign(c.bag,{Revive:12,'Full Restore':9,'Full Heal':3,Protein:2})
 c.box[c.order[0]].condition=.45
 c.box[c.order[4]].condition=0
 return c
}
const checkCopy=c=>restoreSave(JSON.parse(JSON.stringify(save(c)))).c
function round(c,n,loss){
 const ctx=leagueContext(c)
 assert.equal(ctx.league,n)
 const b=encounter(c,ctx)
 invariant(b);verify(c,b,ctx)
 for(const u of b.units.filter(v=>!v.side&&v.index!=null)){
  const m=c.league.squad[u.index]
  assert.equal(u.id,m.id)
  assert.deepEqual(u.iv,m.iv)
 }
 if(!loss){
  const active=b.units.find(v=>!v.side&&!v.reserve)
  active.hp=Math.ceil(active.max*.23)
  active.status.burn=3
 }
 b.end=loss?'loss':'win'
 const before=structuredClone(b)
 const entry={ending:c.ending,hall:structuredClone(c.hall),defenses:c.leagueRematches,money:c.coins}
 const r=settle(c,b,ctx)
 if(loss||n<4){
  assert.equal(c.ending,entry.ending,'Only beating the rival can confer the title')
  assert.deepEqual(c.hall,entry.hall)
  assert.equal(c.leagueRematches,entry.defenses)
  assert.equal(c.coins,entry.money)
  assert.equal(r.coins,0)
  assert.ok(!r.champion)
  assert.equal(c.league?.n,loss?undefined:n+1,'Each win advances exactly one match')
 }else assert.equal(c.league,undefined)
 verify(c,b,ctx)
 const paid=structuredClone(c)
 assert.equal(settle(c,b,ctx),r)
 settle(c,before,ctx)
 assert.deepEqual(c,paid)
 return r
}
const original=c=>structuredClone([c.order,c.bag,c.box,c.coins,c.badges,c.done,c.bond])
test('Lead moves one healthy partner to the front during the League, even with duplicate species',()=>{
 const c=entrant(),before=original(c)
 assert.ok(enterLeague(c))
 for(const invalid of [0,4,-1,1.1,'1',6,null,NaN])assert.equal(leagueLead(c,invalid),false)
 assert.ok(leagueLead(c,3))
 assert.deepEqual(c.league.order,[3,0,1,2,4,5].map(i=>c.order[i]))
 assert.deepEqual(c.league.squad.map(m=>m.iv),c.league.order.map(i=>c.box[i].iv))
 assert.deepEqual(original(c),before)
 assert.ok(leagueHeal(c,4,'Revive'))
 assert.ok(leagueLead(c,4))
 assert.ok(c.league.squad[0].condition>=.5)
 assert.equal(c.league.pack.Revive,c.bag.Revive-1)
 assert.ok(!leagueHeal(c,0,'Revive'))
 const data=save(c,encounter(c,leagueContext(c)),leagueContext(c))
 assert.ok(validSave(data))
 for(const mutate of [r=>r.order[1]=r.order[2],r=>r.order.reverse(),r=>delete r.order,r=>r.pack.Potion++,r=>r.squad[1].level++,
  r=>r.squad[0].held='Lucky Egg',r=>r.squad[0].moves.reverse()]){
  const broken=structuredClone(data)
  mutate(broken.c.league)
  assert.equal(validSave(broken),false,mutate.toString())
 }
 const resumed=checkCopy(c)
 assert.deepEqual(resumed.league,c.league)
 assert.ok(leaveLeague(resumed))
 assert.deepEqual(original(resumed),before)
})
for(let n=0;n<5;n++)test('Losing match '+(n+1)+' resets the entire challenge to Lorelei with the original team and supplies',()=>{
 let c=entrant()
 const initial=original(c)
 assert.ok(enterLeague(c))
 assert.ok(!enterLeague(c))
 for(let i=0;i<=n;i++){
  assert.equal(contract(c,leagueContext(c)).league,i)
  assert.ok(leagueLead(c,1))
  c=checkCopy(c)
  round(c,i,i===n)
  if(i<n){
   assert.ok(c.league.squad[0].condition<.3)
   assert.ok(leagueHeal(c,0,'Full Restore'))
   assert.equal(c.league.pack['Full Restore'],c.bag['Full Restore']-i-1)
   assert.ok(!c.league.squad[0].fieldAilments)
  }
 }
 assert.ok(!c.league&&!c.ending)
 assert.deepEqual(original(c),initial)
 assert.ok(enterLeague(c))
 assert.equal(c.league.n,0)
 assert.deepEqual(c.league.pack,c.bag)
 assert.deepEqual(c.league.order,c.order)
})
test('First championship and rematch each need all five wins, with a single payout',()=>{
 const c=entrant(),before=original(c)
 for(const rematch of [false,true]){
  assert.ok(enterLeague(c))
  assert.equal(c.league.rematch,rematch)
  assert.deepEqual(c.league.pack,rematch?leagueKit:c.bag)
  assert.notEqual(c.league.pack,rematch?leagueKit:c.bag)
  if(rematch){
   assert.ok(leagueHeal(c,4,'Revive'))
   const broken=save(structuredClone(c))
   broken.c.league.pack.Revive=leagueKit.Revive+1
   assert.equal(validSave(broken),false)
  }
  for(let i=0;i<5;i++){
   const ctx=leagueContext(c)
   assert.equal(ctx.rematch,rematch)
   const q=contract(c,ctx)
   assert.equal(q.level,rematch?55:45+2*i)
   if(i===4)assert.equal(q.enemy.at(-1),6)
   const r=round(c,i,false)
   if(i===4)assert.equal(r.coins,rematch?0:1200)
  }
  assert.equal(c.ending,c.commitment)
  assert.equal(c.leagueRematches||0,Number(rematch))
  assert.ok(!c.league)
  const after=structuredClone(before)
  after[3]+=1200
  assert.deepEqual(original(c),after)
 }
})

test('Purchased supplies last across the first run and are deducted once on victory, including the final battle',()=>{
 const c=entrant()
 assert.ok(trade(c,'Revive',true,7))
 const bag={...c.bag}
 assert.ok(enterLeague(c))
 assert.ok(leagueHeal(c,0,'Potion'))
 const ctx=leagueContext(c),b=encounter(c,ctx)
 assert.equal(b.bag.Revive,19)
 assert.equal(b.bag.Protein,2)
 b.cur=b.units.find(u=>!u.side&&!u.reserve).uid
 assert.ok(useReserveMedicine(b,b.units.find(u=>!u.side&&u.index===4).uid,'Revive'))
 assert.equal(b.bag.Revive,18)
 const suspended=save(c,b,ctx)
 const over=structuredClone(suspended)
 over.b.bag.Revive=20
 assert.equal(validSave(over),false)
 const resumed=restoreSave(structuredClone(suspended))
 resumed.b.end='win'
 settle(resumed.c,resumed.b,resumed.ctx)
 const run=checkCopy(resumed.c)
 assert.equal(run.league.pack.Revive,18)
 assert.deepEqual(run.bag,bag)
 for(let i=1;i<4;i++)round(run,i,false)
 const last=leagueContext(run),final=encounter(run,last)
 assert.equal(final.bag.Revive,18)
 final.bag.Protein--
 final.end='win'
 settle(run,final,last)
 settle(run,final,last)
 assert.deepEqual(run.bag,{...bag,Revive:18,Potion:bag.Potion-1,Protein:1})
 verify(run,final,last)
 assert.ok(enterLeague(run))
 assert.deepEqual(run.league.pack,leagueKit)
 assert.deepEqual(encounter(run,leagueContext(run)).bag,leagueKit)
})

test('Old first-run checkpoints add the Bag once, preserve spent kit items and never award leftover supplies',()=>{
 const c=entrant(),bag={...c.bag}
 assert.ok(enterLeague(c))
 delete c.league.supplies
 c.league.pack={...leagueKit,Revive:2}
 c.league.n=4
 const desk=checkCopy(c)
 assert.deepEqual(desk.league.pack,{...bag,Revive:14,Potion:12,'Full Restore':15,Ether:5})
 assert.deepEqual(checkCopy(desk).league,desk.league)
 const ctx=leagueContext(c),b=encounter(c,ctx)
 b.bag.Revive--
 const resumed=restoreSave(structuredClone(save(c,b,ctx)))
 assert.equal(resumed.b.bag.Revive,13)
 assert.deepEqual(restoreSave(structuredClone(resumed)),resumed)
 resumed.b.end='win'
 settle(resumed.c,resumed.b,ctx)
 assert.deepEqual(resumed.c.bag,bag)
 verify(resumed.c)
})

test('Eight Badges allow training past 55 to 60 without scaling up the League or wild opponents',()=>{
 const c=entrant()
 assert.equal(capFor(c),60)
 visit(c,'r1')
 healTeam(c.box)
 for(const i of c.order)c.box[i].level=55
 const lead=c.box[c.order[0]]
 lead.xp=costForLevel(55)-1
 clearBattle(c,{expedition:expedition(c)})
 assert.ok(lead.level>55)
 for(const i of c.order)levelUp(c.box[i],100000)
 assert.deepEqual([lead.level,lead.xp],[60,0])
 assert.ok(legalPartner(companion(lead)))
 assert.ok(!legalPartner({...companion(lead),level:61}))
 const {b}=clearBattle(c,{expedition:expedition(c)})
 assert.ok(b.units.filter(u=>u.side).every(u=>u.level<=55))
 assert.deepEqual([lead.level,lead.xp],[60,0])
 const broken=save(structuredClone(c))
 broken.c.box[c.order[0]].level=61
 assert.equal(validSave(broken),false)
 visit(c,'indigo')
 assert.ok(enterLeague(c))
 for(let n=0;n<5;n++){
  const field=encounter(c,leagueContext(c))
  assert.ok(field.units.every(u=>u.level===(u.side?45+n*2:60)))
  round(c,n,false)
 }
 assert.ok(checkCopy(c).hall.team.every(m=>m.level===60))
})

test('League matchups preserve downed slots, duplicated partners, supplies, entry state and checkpoint order',()=>{
 const c=entrant(),before=original(c)
 assert.equal(leagueFormation(c,[]),false)
 assert.ok(enterLeague(c))
 const first=structuredClone(c.league)
 for(const order of [null,[],[0,1,2,3,4],[3,1,2,0,6],[0,1,2,3,3],[0,1,2,3,4,5],[3,1,2,0,'5']]){
  assert.equal(leagueFormation(c,order),false)
  assert.deepEqual(c.league,first)
 }
 assert.ok(leagueFormation(c,[3,1,2,0,5]))
 assert.deepEqual(c.league.squad,[3,1,2,0,4,5].map(j=>first.squad[j]))
 assert.deepEqual(c.league.order,[3,1,2,0,4,5].map(j=>first.order[j]))
 assert.deepEqual(c.league.pack,first.pack)
 assert.deepEqual(checkCopy(c).league,c.league)
 assert.deepEqual(original(c),before)
 round(c,0,true)
 assert.deepEqual(original(c),before)
})
