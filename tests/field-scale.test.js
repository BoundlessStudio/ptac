import test from 'node:test'
import assert from 'node:assert/strict'
import {alive,battle,footprint,forecast,gap,occupant,projectSwitch,recallTicks,reserves,speedDelay,switchPlan,switchPokemon} from '../src/combat.js'
import {postgame} from './kanto-fixtures.mjs'
import {saveTag} from '../src/saves.js'
import {runBattle} from '../src/challenges.js'
import {reachFloor} from './tower-fixture.mjs'
import {fieldSetup} from '../src/framing.js'
import {template} from '../src/workshop.js'
import {ids} from '../src/roster.js'
import {moves} from '../src/rules.js'
import {restoreSave,validSave} from '../src/saves.js'
import {obstruction} from '../src/selection-fade.js'

test('All field sizes have a single tactical anchor, from Rattata to Onix',()=>{
 const b=battle({team:[19],enemy:[95],wild:false}),[left,right]=b.units
 assert.equal(ids.length,151)
 for(const id of ids){
  const u={...left,id},setting=fieldSetup(u)
  assert.ok(setting.size>0&&Number.isFinite(setting.size))
  assert.equal(setting.size,fieldSetup({...u,luminous:true}).size)
  assert.deepEqual(footprint(b,u),[b.tiles[left.i]])
  assert.deepEqual(footprint(b,{...u,boss:true},b.tiles[right.i]),[b.tiles[right.i]])
 }
 assert.deepEqual([19,25,5,6,95].map(id=>fieldSetup({id}).size),[.58,.65,.93,1.47,2.12])
})

test('Onix can switch into the last square with a teammate and a guardian beside it',()=>{
 const map=template(-1).map
 map.starts=[[87,86,80,71,38,35],[76]]
 const b=battle({map,team:[19,6,95,1,9,5],enemy:[150],objective:'boss',wild:false,fieldLimit:2})
 const [rat,ally,onix,,,,guardian]=b.units
 rat.at=b.time=0;b.cur=rat.uid
 assert.equal(b.tiles.length,88)
 assert.deepEqual([rat.i,ally.i,guardian.i],[87,86,76])
 const plan=switchPlan(b,rat,onix)
 assert.equal(plan.reason,'')
 assert.equal(plan.recall,recallTicks)
 assert.equal(plan.deploy,Math.ceil(speedDelay(b,onix)/2))
 const preview=projectSwitch(b,onix.uid)
 assert.equal(occupant(preview,preview.tiles[87]).id,95)
 assert.equal(occupant(b,b.tiles[87]),rat)
 assert.ok(switchPokemon(b,onix.uid))
 assert.equal(onix.at,plan.ticks)
 assert.equal(occupant(b,b.tiles[87]),onix)
 assert.equal(occupant(b,b.tiles[86]),ally)
 assert.equal(occupant(b,b.tiles[76]),guardian)
 assert.equal(gap(b,onix,guardian),1)
 assert.equal(alive(b).filter(u=>!u.side).length,2)
 assert.equal(reserves(b,onix).length,4)
 assert.ok(reserves(b,onix).includes(rat))
})

test('Tower guardians keep one tactical tile through reload and reject obsolete footprints',()=>{
 const c=postgame(483),run=reachFloor(c,7)
 const b=runBattle(run),guardian=b.units.find(u=>u.boss)
 const state={...saveTag,c,b,ctx:{kind:'tower',run},home:false}
 assert.ok(validSave(state))
 const restored=restoreSave(JSON.parse(JSON.stringify(state))).b
 const monster=restored.units.find(u=>u.boss)
 assert.ok(!Object.hasOwn(monster,'wide'))
 assert.equal(monster.hp,guardian.hp)
 const old=structuredClone(state)
 old.b.units.find(u=>u.boss).wide=true
 assert.equal(restoreSave(old),null)
 assert.equal(monster.i,guardian.i)
 assert.deepEqual(footprint(restored,monster),[restored.tiles[guardian.i]])
 assert.deepEqual([restored.cur,restored.time,restored.seed],[b.cur,b.time,b.seed])
})

test('The Tower rental can still hit the Storm guardian with immunity and Pressure correctly separated',()=>{
 const run=reachFloor(postgame(1),7)
 const b=runBattle(run),jolteon=b.units.find(u=>u.id===135),zapdos=b.units.find(u=>u.boss)
 assert.equal(zapdos.id,145)
 assert.equal(jolteon.passive,'Volt Absorb')
 assert.equal(zapdos.passive,'Pressure')
 assert.ok(forecast(b,jolteon,moves.Thunderbolt,zapdos).power>0)
 assert.equal(forecast(b,zapdos,moves.Thunderbolt,jolteon).reason,'Volt Absorb')
 assert.ok(jolteon.moves.some(k=>moves[k].c===1&&forecast(b,jolteon,moves[k],zapdos).power>0))
})

test('Smaller, distant, hidden or fainted neighbours never obscure the selection mask',()=>{
 const model=height=>({radius:height*.5,height,root:{visible:true,userData:{}}})
 const little=model(.58),large=model(1.4)
 const p={x:0,y:0,z:-7},q={x:0,y:0,z:-6}
 assert.ok(obstruction(little,large,p,q)>0)
 assert.equal(obstruction(little,little,p,q),0)
 assert.equal(obstruction(large,little,p,q),0)
 assert.equal(obstruction(little,large,q,p),0)
 assert.equal(obstruction(little,large,p,{...q,x:3}),0)
 large.root.visible=false
 assert.equal(obstruction(little,large,p,q),0)
 large.root.visible=true
 large.root.userData.fainted=true
 assert.equal(obstruction(little,large,p,q),0)
})

