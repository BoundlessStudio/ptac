import {fieldParty} from './kanto-fixtures.mjs'
import {expedition} from '../src/campaign.js'
import {saveTag} from '../src/saves.js'
import {test} from 'node:test'
import assert from 'node:assert/strict'
import {battlefields,valid} from '../src/boards.js'
import {battle,footprint,alive,unit} from '../src/combat.js'
import {squad,placement,lineup,applyLineup} from '../src/formation.js'
import {template} from '../src/workshop.js'
import {validSave} from '../src/saves.js'
import {newCampaign,encounter} from '../src/campaign.js'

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
