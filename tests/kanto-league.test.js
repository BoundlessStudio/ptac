import {test} from 'node:test'
import assert from 'node:assert/strict'
import {save,verify,eight} from './kanto-path.mjs'
import {fieldParty} from './kanto-fixtures.mjs'
import {enterLeague,leaveLeague,leagueContext,leagueLead,leagueFormation,leagueHeal,leagueKit} from '../src/kanto/league.js'
import {validSave,restoreSave} from '../src/saves.js'
import {contract,encounter,settle} from '../src/campaign.js'
import {healTeam} from '../src/kanto/care.js'
import {invariant} from './battle-invariants.mjs'

const file=eight(fieldParty(12,[16,1,6,16,7,25],36),{check:false})
healTeam(file.box)
function entrant(){
 const c=structuredClone(file)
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
 assert.equal(c.league.pack.Revive,leagueKit.Revive-1)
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
   assert.equal(c.league.pack['Full Restore'],leagueKit['Full Restore']-i-1)
   assert.ok(!c.league.squad[0].fieldAilments)
  }
 }
 assert.ok(!c.league&&!c.ending)
 assert.deepEqual(original(c),initial)
 assert.ok(enterLeague(c))
 assert.equal(c.league.n,0)
 assert.deepEqual(c.league.pack,leagueKit)
 assert.deepEqual(c.league.order,c.order)
})
test('First championship and rematch each need all five wins, with a single payout',()=>{
 const c=entrant(),before=original(c)
 for(const rematch of [false,true]){
  assert.ok(enterLeague(c))
  assert.equal(c.league.rematch,rematch)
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
