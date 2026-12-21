import {fieldParty} from './kanto-fixtures.mjs'
import {expedition} from '../src/campaign.js'
import {saveTag} from '../src/saves.js'
import {test} from 'node:test'
import assert from 'node:assert/strict'
import {battlefields,valid} from '../src/boards.js'
import {battle,footprint,alive,unit,active,wait} from '../src/combat.js'
import {squad,placement,lineup,applyLineup,openingOrder} from '../src/formation.js'
import {battlefield} from './field-fixture.mjs'
import {template} from '../src/workshop.js'
import {validSave} from '../src/saves.js'
import {newCampaign,encounter} from '../src/campaign.js'
import {clear,visit,rocketRoute} from './kanto-path.mjs'
import {catalogByKey,contextOf} from '../src/story.js'
import {formationRetry,openingQuake} from '../src/formation-rules.js'
import {reachableEnemies} from '../src/planning.js'
import {oakDebrief} from '../src/battle-report-ui.js'
import {auto} from '../src/ai.js'

test('Viridian Formation counts a walking Earthquake and only offers a rematch placement that reduces its reach',()=>{
 const c=fieldParty(483,[143,55,62,26,18,38],45)
 for(const i of [1,5,3,0,4,2,6])for(const name of ['coach','gym'])clear(c,name+i,{check:false})
 for(const k of rocketRoute)clear(c,k,{check:false})
 visit(c,'viridian')
 c.box[c.order[0]].nickname='Tank'
 for(const key of ['coach7','gym7']){
  const ctx=contextOf(catalogByKey[key]),b=encounter(c,ctx)
  const loss={...b,end:'loss',reward:{}},before=structuredClone({c,b})
  const tip=formationRetry(c,loss,ctx)
  assert.match(tip,/Dugtrio.*three starters.*Earthquake.*Tank 3 tiles back/)
  assert.match(oakDebrief(c,loss,tip),/retryFormation/)
  assert.equal(formationRetry(c,b,ctx),undefined)
  assert.equal(formationRetry(c,loss,{...ctx,replay:true}),undefined)
  const flying=structuredClone(c)
  ;[flying.order[0],flying.order[4]]=[flying.order[4],flying.order[0]]
  assert.equal(formationRetry(flying,loss,ctx),undefined,'Pidgeot is immune to Ground')
  const lead=b.units[0],foe=b.units.find(v=>v.name==='Dugtrio')
  assert.deepEqual(openingQuake(b),{foe:foe.name,count:3})
  assert.ok(!reachableEnemies(b,lead).includes(foe.uid))
  assert.ok(reachableEnemies(b,lead,true).includes(foe.uid))
  assert.deepEqual({c,b},before)
  const moved=structuredClone(b)
  applyLineup(moved,placement(moved,moved.units[0],moved.tiles[44],lineup(moved)))
  assert.equal(openingQuake(moved).count,2)
  assert.ok(!reachableEnemies(moved,moved.units[0],true).includes(foe.uid))
  if(key==='coach7'){
   auto(b);auto(moved)
   assert.ok(b.log.includes('Dugtrio used Earthquake.'))
   assert.equal(squad(b).filter(v=>v.hp<v.max).length,3)
   assert.equal(squad(moved).filter(v=>v.hp<v.max).length,1)
  }
  clear(c,key,{check:false})
 }
})

test('Formation ranks tied turns in actual battle order and counts delays from the start',()=>{
 const {b,a,g,v,w}=battlefield({team:[25,16],enemy:[60,118]})
 b.time=a.at=v.at=31
 g.at=44;w.at=45
 const before=structuredClone(b),html=openingOrder(b)
 assert.deepEqual(b,before)
 assert.deepEqual([...html.matchAll(/<small>(.*?)<\/small><em>(.*?)<\/em>/g)].map(m=>m.slice(1)),[
  ['1st','Start'],['2nd','Start'],['3rd','13 ticks'],['4th','14 ticks']])
 const labels=[...html.matchAll(/aria-label="([^"]+ goes [^"]+)"/g)].map(m=>m[1])
 for(const rank of ['1st','2nd','3rd','4th']){
  const ticks=b.time-before.time
  assert.equal(labels.shift(),active(b).name+' goes '+rank+(ticks?', '+ticks+' ticks after the start':' at the start'))
  wait(b)
 }
})

test('Formation keeps every footprint separate on all built-in fields, with six partners, an ally and a guardian',()=>{
 let count=0
 for(const map of battlefields){
  const b=battle({map,team:[25,95,9,6,131,143],enemy:[145,95,4,7,132,130],ally:113,objective:'boss'})
  const baseline=lineup(b)
  assert.equal(squad(b).length,6)
  const foes=b.units.filter(v=>v.side||v.npc)
  const untouched=JSON.stringify(foes)
  for(const v of squad(b))for(const t of b.tiles){
   const change=placement(b,v,t,baseline)
   if(!change)continue
   count++
   applyLineup(b,change)
   const cells=alive(b).flatMap(q=>footprint(b,q))
   assert.equal(cells.length,new Set(cells).size,map.name+' overlap')
   assert.ok(cells.every(valid))
   assert.equal(v.i,t.i)
   assert.ok(cells.every(c=>c.i!==b.goal))
   applyLineup(b,baseline)
  }
  assert.equal(JSON.stringify(foes),untouched)
  assert.deepEqual(lineup(b),baseline)
 }
 assert.ok(count>2000,count+' legal placements')
})
test('Blocked swaps, stolen objectives, and hostile or NPC placements are refused',()=>{
 const map=template(-1).map;map.starts=[[46,23],[50]]
 const b=battle({map,team:[25,95],enemy:[145],objective:'control',goal:49,ally:113})
 const init=lineup(b),[p,o,enemy,npc]=b.units
 b.tiles[58].prop='tree'
 assert.ok(placement(b,p,b.tiles[o.i],init),'the rock on a diagonal must not block Onix')
 assert.ok(placement(b,o,b.tiles[p.i],init))
 b.tiles[p.i].prop='tree'
 assert.ok(!placement(b,p,b.tiles[o.i],init))
 assert.ok(!placement(b,o,b.tiles[p.i],init))
 b.tiles[p.i].prop=''
 assert.ok(!placement(b,p,b.tiles[49],init))
 assert.ok(!placement(b,p,b.tiles[enemy.i],init))
 assert.ok(!placement(b,p,b.tiles[npc.i],init))
 assert.ok(!placement(b,enemy,b.tiles[12],init))
 assert.ok(!placement(b,npc,b.tiles[12],init))
 assert.deepEqual(lineup(b),init)
})
test('A valid campaign deployment can be saved without a new schema or a second initiative roll',()=>{
 const c=fieldParty(483),ctx={expedition:expedition(c)},b=encounter(c,ctx),seed=b.seed
 applyLineup(b,placement(b,b.units[0],b.tiles[25],lineup(b)))
 assert.equal(b.units[0].i,25);assert.equal(b.units[1].i,47)
 assert.equal(seed,b.seed)
 assert.ok(validSave({...saveTag,c,ctx,b,home:false}))
})
