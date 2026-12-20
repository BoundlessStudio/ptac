import {fresh} from './kanto-path.mjs'
import {fieldParty,postgame} from './kanto-fixtures.mjs'
import {saveTag} from '../src/saves.js'
import test from 'node:test'
import assert from 'node:assert/strict'
import {moves,items,gear} from '../src/rules.js'
import {act,wait,unit,battle,where,forecast,movement,move,undo,projectImpact} from '../src/combat.js'
import {preview,routeInfo,orderImpact,incoming} from '../src/planning.js'
import {openField,settle,expedition,encounter,returnPlan,leaveWild} from '../src/campaign.js'
import {template} from '../src/workshop.js'
import {newRun,runBattle,prizeFor} from '../src/challenges.js'
import {draftPair} from './tower-fixture.mjs'
import {validSave,restoreSave} from '../src/saves.js'
import {trade} from '../src/mart.js'
import {applyItemPlan} from '../src/bag.js'
import {isBerry,takeBerry,berries} from '../src/berries.js'
import {berryIcon} from '../src/berry-icons.js'
const gold='Sitrus Berry',green='Lum Berry',red='Leppa Berry'
function pair(id=19){
 const map=template(-1).map
 map.starts=[[48,47],[49]]
 const b=battle({map,team:[4,7],enemy:[id],wild:false,weather:'Clear'})
 const [a,g,v]=b.units
 a.at=0;a.turns=1;b.time=0;b.cur=a.uid;g.at=60;v.at=90
 return {b,a,v,t:where(b,v),g}
}
test('Berries come from the Mart, occupy a single held slot and return to the Bag when swapped unused',()=>{
 const c=fresh()
 assert.deepEqual(Object.keys(berries),[gold,green,red])
 assert.equal(new Set(Object.keys(berries).map(k=>berryIcon(k))).size,3)
 let previous
 for(const k of Object.keys(berries)){
  assert.ok(isBerry(k));assert.equal(items[k],gear[k])
  assert.ok(trade(c,k,true,1))
  assert.ok(applyItemPlan(c,0,k,'give'))
  assert.equal(c.box[0].held,k);assert.equal(c.bag[k],0)
  if(previous)assert.equal(c.bag[previous],1)
  previous=k
  assert.ok(validSave({...saveTag,c,home:true}))
 }
})
test('Sitrus restores HP once at the inclusive halfway threshold. No reaction to lethal or non-damaging effects',()=>{
 for(const hp of [0,1,49,50,51,100]){
  const v={max:100,hp,held:gold}
  assert.ok(!takeBerry(v,{status:'burn'}));assert.ok(!takeBerry(v,'ep'))
  const event=takeBerry(v,'hp'),eaten=hp>0&&hp<=50
  assert.equal(!!event,eaten)
  assert.equal(v.hp,hp+(eaten?25:0))
  assert.equal(v.held,eaten?'':gold)
  if(eaten){
   assert.equal(v.berryUsed,gold);v.hp=1
   assert.ok(!takeBerry(v,'hp'));assert.equal(v.hp,1)
  }
 }
})
test('Actual damage powers Shell Bell even if the target immediately eats Sitrus. Preview is pure and matches net HP',()=>{
 const {b,a,v,t}=pair()
 a.held='Shell Bell';a.hp=12;a.moves[0]='Tackle';v.held=gold
 const m=moves.Tackle,n=forecast(b,a,m,v).power
 v.hp=Math.floor(v.max/2)+n
 const prior=structuredClone(b),p=preview(b,a,m,t)
 assert.deepEqual(b,prior)
 assert.equal(p.berries[0].name,gold)
 assert.ok(act(b,m,v.i));assert.equal(v.held,'')
 assert.equal(v.hp,Math.floor(v.max/2)+Math.floor(v.max/4))
 assert.equal(a.hp,12+Math.ceil(n/8))
 assert.equal(p.rows.find(row=>row.uid===v.uid).hp,v.hp)
 assert.equal(p.rows.find(row=>row.uid===a.uid).hp,a.hp)
 assert.equal(b.events.filter(e=>e.type==='berry').length,1)
})
test('A Lum Berry prevents one ailment and preserves a pending charge. Immunity comes first',()=>{
 const {a,b,v,t}=pair()
 v.held=green
 b.casts=[{name:'Solar Beam',uid:v.uid,i:a.i,at:43}]
 const first=projectImpact(b,a,moves.Hypnosis,t)
 assert.ok(first);assert.equal(first.casts.length,1)
 assert.equal(unit(first,v.uid).held,'')
 assert.deepEqual(unit(first,v.uid).status,{})
 assert.equal(first.events.find(e=>e.type==='berry').prevented,'sleep')
 const second=projectImpact(first,unit(first,a.uid),moves.Hypnosis,first.tiles[t.i])
 assert.ok(unit(second,v.uid).status.sleep)
 assert.equal(second.casts.length,0)
 v.passive='Insomnia'
 const immune=projectImpact(b,a,moves.Hypnosis,t)
 assert.equal(unit(immune,v.uid).held,green)
 assert.equal(immune.casts.length,1)
})
test('Leppa restores 3 EP on payment, even before a charged move lands. Training with unlimited EP spends nothing',()=>{
 for(const k of ['Ember','Solar Beam'])for(const practice of [false,true]){
  const {a,b,v,t}=pair()
  const m=moves[k]
  a.held=red;a.energy=m.c;a.moves[0]=k;b.practice=practice
  const p=preview(b,a,m,t)
  assert.equal(a.held,red)
  assert.equal(!!p.berries?.some(e=>e.name===red),!practice)
  assert.ok(act(b,m,v.i))
  assert.equal(a.held,practice?red:'')
  assert.equal(a.energy,practice?a.cap:3)
  assert.equal(b.events.filter(e=>e.type==='berry').length,practice?0:1)
 }
})
test('Both terrain Berries survive repeated route previews and Undo, including through a saved game',()=>{
 for(const k of [green,gold]){
  const c=fieldParty(483),ctx={expedition:expedition(c)};c.box[c.order[0]].held=k
  const b=encounter(c,ctx),u=b.units[0];b.cur=u.uid
  const [i,path]=[...movement(b,u)][0]
  const tile=b.tiles[i]
  if(k===green)tile.cloud=2
  else{tile.burn=2;u.hp=Math.floor(u.max/2)+1}
  const {hp,held,status}=structuredClone(u),before=structuredClone(b)
  const info=routeInfo(b,u,tile,path,[])
  assert.equal(info.berry,k)
  assert.deepEqual(b,before)
  assert.equal(info.poison,false)
  assert.ok(move(b,i));assert.equal(u.held,'')
  assert.equal(u.berryUsed,k);assert.equal(u.hp,info.hp)
  assert.ok(!u.status.poison)
  const data={...saveTag,c,b,ctx,home:false}
  assert.ok(validSave(data))
  const corrupt=structuredClone(data)
  unit(corrupt.b,u.uid).undo[5]='Choice Scarf'
  assert.equal(validSave(corrupt),false)
  const resumed=restoreSave(structuredClone(data))
  assert.ok(undo(resumed.b))
  const returned=unit(resumed.b,u.uid)
  assert.equal(returned.held,held);assert.equal(returned.berryUsed,undefined)
  assert.equal(returned.hp,hp);assert.deepEqual(returned.status,status)
  assert.deepEqual(resumed.b.log,before.log)
  assert.ok(validSave(resumed))
 }
})
test('Winning, returning and blackouts spend exactly the deployed berries',()=>{
 for(const kind of ['win','loss','escape']){
  const c=fieldParty(483);c.order=[3,0,1,2]
  for(const m of c.box)m.held=gold
  const ctx={expedition:expedition(c)}
  const b=encounter(c,ctx)
  for(const u of b.units.filter(v=>!v.side&&!v.reserve)){
   u.hp=1;assert.ok(takeBerry(u,'hp'))
  }
  if(kind==='escape'){
   b.cur=b.units[0].uid
   const plan=returnPlan(c,b,ctx)
   assert.deepEqual(plan.spent,[[gold,2]])
   assert.ok(c.box.every(m=>m.held===gold))
   assert.ok(leaveWild(c,b,ctx));assert.ok(!leaveWild(c,b,ctx))
  }else{b.end=kind;b.reason=kind;settle(c,b,ctx)}
  assert.deepEqual(c.box.slice(0,4).map(m=>m.held),['',gold,gold,''])
  assert.ok(validSave({...saveTag,c,b,ctx,home:false}))
  c.box[3].held=gold
  const saved=structuredClone(c)
  settle(c,b,ctx)
  assert.deepEqual(c,saved)
 }
})
test('Challenge rounds spend berries only in their own lineup, even with a fainted partner off the field',()=>{
 for(const kind of ['tower','tournament']){
  const c=postgame(483)
  const run=kind==='tower'?draftPair(c):newRun(c,kind,true)
  run.squad[0].condition=0;run.squad[1].held=gold
  const b=runBattle(run),u=b.units[0]
  u.hp=1;assert.ok(takeBerry(u,'hp'))
  b.end='win'
  const result=prizeFor(c,b,{run})
  assert.equal(result.next.squad[1].held,'')
  assert.equal(run.squad[1].held,gold)
  assert.ok(c.box.every(m=>!m.held))
 }
})

test('Incoming lightning only shows a Berry on nonlethal damage. A charge resolves to the same net HP in a preview and live play',()=>{
 const {b,a,v,t}=pair()
 v.held=gold
 v.hp=Math.floor(v.max/2)+4
 const now=v.hp
 const storm={name:'Lightning',cells:[v.i],tick:12}
 assert.equal(orderImpact(b,storm).hits[0].damage,12-Math.floor(v.max/4))
 assert.equal(orderImpact(b,storm).hits[0].berry,gold)
 assert.equal(v.held,gold)
 v.hp=12;assert.equal(orderImpact(b,storm).hits[0].berry,undefined)
 assert.equal(orderImpact(b,storm).hits[0].damage,12)
 const m=moves['Solar Beam']
 v.hp=Math.min(v.max,Math.floor(v.max/2)+forecast(b,a,m,v).power)
 assert.ok(v.hp>now)
 b.casts=[{name:m.name,uid:a.uid,i:t.i,at:18}]
 const order=incoming(b).find(o=>o.uid===a.uid)
 const initial=structuredClone(b)
 const hit=orderImpact(b,order).hits.find(h=>h.uid===v.uid)
 assert.equal(hit.berry,gold);assert.deepEqual(b,initial)
 const prev=v.hp
 wait(b,false)
 assert.equal(v.hp,prev-hit.damage)
 assert.equal(v.berryUsed,gold)
})

test('Berry previews name each trigger, including a holder spending its last EP on the same hit that activates the target’s Berry',()=>{
 const {a,b,v,t}=pair()
 const m=moves.Ember
 v.held=gold;v.hp=Math.floor(v.max/2)+5
 a.held=red;a.energy=m.c
 const p=preview(b,a,m,t)
 assert.deepEqual(p.berries.map(e=>e.name),[gold,red])
 assert.equal(v.held,gold);assert.equal(a.held,red)
 assert.ok(act(b,m,t.i))
 assert.equal(v.held,'');assert.equal(a.held,'')
 assert.equal(v.hp,p.rows.find(r=>r.uid===v.uid).hp)
 assert.equal(a.energy,3)
 assert.equal(b.events.filter(e=>e.type==='berry').length,2)
})

