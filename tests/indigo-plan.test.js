import test from 'node:test'
import assert from 'node:assert/strict'
import {indigoPlans,leagueMoves} from '../src/kanto/league-plan.js'
import {getLearn,createMon,ids,species} from '../src/roster.js'
import {applyLineup} from '../src/move-reminder.js'
import {moves} from '../src/rules.js'
import {viridian,save} from './kanto-path.mjs'
import {fieldParty} from './kanto-fixtures.mjs'
import {expedition,prepareExpedition,encounter} from '../src/campaign.js'
import {restoreSave} from '../src/saves.js'

test('Indigo preview only offers up to four available moves, preserves unchanged slots, and leaves Transform alone',()=>{
 // Include the first staggered unlock. Most fresh Lv. 5 kits have no alternatives yet.
 const changed=new Map([5,6,41,55].map(level=>[level,0]))
 for(const id of ids)for(const level of changed.keys()){
  const m=createMon(id,level,id*101)
  const c={box:[m],order:[0]},original=structuredClone(c)
  const d={summit:true,draft:new Map(),order:[0]}
  const list=indigoPlans(c,d),kit=leagueMoves(m)
  assert.deepEqual(c,original)
  assert.equal(kit.length,Math.min(4,species[id].learn.length))
  assert.equal(new Set(kit).size,kit.length)
  assert.ok(kit.every(k=>m.moves.includes(k)||getLearn(m).includes(k)))
  if(id===132){assert.deepEqual(kit,['Transform']);assert.equal(list.length,0)}
  if(!list.length){assert.deepEqual(kit.toSorted(),m.moves.toSorted());continue}
  const [v]=list
  changed.set(level,changed.get(level)+1)
  assert.deepEqual(v.next.moves.toSorted(),kit.toSorted())
  for(const [j,k] of m.moves.entries()){
   if(kit.includes(k))assert.equal(v.next.moves[j],k)
   else assert.ok(moves[v.next.moves[j]].p>0)
  }
  d.draft.set(0,v.next)
  assert.deepEqual(indigoPlans(c,d),[])
  assert.ok(applyLineup(c,d))
  assert.deepEqual(m.moves,v.next.moves)
  assert.deepEqual(indigoPlans(c,{...d,draft:new Map()}),[])
 }
 assert.ok(changed.get(5)>0&&changed.get(6)>=100)
 assert.ok(changed.get(41)>=140&&changed.get(55)>=140)
 assert.ok([...changed.values()].reduce((n,x)=>n+x,0)>300)
})
test('Type matchups protect pending choices, duplicate individuals, and locked, borrowed and downed teams',()=>{
 const c=fieldParty(43,[130,130,22,20,18,3],45)
 const d={entry:true,order:c.order.slice(),draft:new Map()}
 const list=indigoPlans(c,d)
 assert.equal(list.length,6)
 const [a,b,t]=list
 d.draft.set(b.index,b.next)
 c.box[t.index].condition=0
 assert.deepEqual(indigoPlans(c,d).map(p=>p.index),[a.index,...d.order.slice(3)])
 assert.deepEqual(indigoPlans(c,{...d,entry:false}),[])
 assert.deepEqual(indigoPlans(c,{...d,team:{}}),[])
 assert.deepEqual(indigoPlans(c,{...d,draft:null}),[])
 assert.deepEqual(indigoPlans({...c,league:{}},d),[])
 d.draft.set(a.index,{...a.next,moves:['Transform','Splash','Surf','Fly']})
 const before=structuredClone(c)
 assert.equal(applyLineup(c,d),false)
 assert.deepEqual(c,before)
})
test('An old unscouted Viridian group is renewed at the current Badge tier. A scouted group is preserved across restores.',()=>{
 const c=viridian(1,43)
 prepareExpedition(c)
 c.hunt.enemy=[16,31,29]
 const backup=save(c)
 const old=restoreSave(structuredClone(backup)).c
 const a=prepareExpedition(old)
 assert.ok(!a.enemy.includes(31))
 const renewed=restoreSave(structuredClone(save(old))).c
 assert.deepEqual(prepareExpedition(renewed),a)
 for(const last of [29,16,31]){
  c.hunt.enemy=[16,31,29].filter(id=>id!==last).concat(last)
  c.hunt.revealed=last
  c.hunt.charm=false
  const before=structuredClone(c.hunt)
  const resumed=restoreSave(structuredClone(backup)).c
  const q=prepareExpedition(resumed)
  assert.deepEqual(q.enemy,before.enemy)
  assert.deepEqual(expedition(resumed).enemy,before.enemy)
  assert.deepEqual(resumed.hunt,before)
  const ctx={expedition:q}
  const b=encounter(resumed,ctx,'Standard')
  const restored=restoreSave(structuredClone(save(resumed,b,ctx)))
  assert.deepEqual(restored.b.units,b.units)
  assert.deepEqual(restored.c.hunt,before)
 }
})

test('Indigo preparations keep an affordable attack and both native types when a repeat would displace Bug Buzz',()=>{
 for(const id of [12,49]){
  const m=createMon(id,55,id*101)
  const kit=leagueMoves(m)
  assert.ok(kit.includes('Bug Buzz'))
  assert.ok(kit.some(k=>moves[k].c<=2))
  assert.ok(species[id].types.every(type=>kit.some(k=>moves[k].type===type)))
  if(id===12)assert.ok(kit.includes('Electroweb'))
 }
})
