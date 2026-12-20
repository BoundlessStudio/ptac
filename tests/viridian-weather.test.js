import test from 'node:test'
import assert from 'node:assert/strict'
import {sandRun} from './viridian-weather.mjs'
import {counterOption,rematchTip} from '../src/matchup-ui.js'
import {opponents} from '../src/kanto/counters.js'
import {compareTypes,typeOptions} from '../src/matchups.js'
import {getLearn} from '../src/roster.js'
import {collectionLimit} from '../src/capacity.js'
import {landmarks} from '../src/kanto/atlas.js'
import {availablePool} from '../src/kanto/populations.js'
import {trailTo} from '../src/kanto/travel.js'
import {moves} from '../src/rules.js'
import {healAtCentre} from '../src/kanto/care.js'

test('A party exposed to Viridian’s whole front line gets an immediate ranged answer usable in sand',()=>{
 const {loss:{c,b},stored,success}=sandRun()
 const before=structuredClone({c,b})
 const front=opponents(b).slice(0,b.fieldLimit)
 assert.equal(b.weather,'Sandstorm')
 assert.equal(front.length,3)
 assert.equal(c.order.filter(i=>c.box[i].moves.includes('Solar Beam')).length,4)
 assert.ok(c.order.every(i=>front.some(v=>compareTypes(c.box[i],v).back.mult>1)))
 const plan=counterOption(c,b)
 assert.equal(plan.sand,true)
 assert.equal(plan.move,'Hydro Pump')
 assert.ok(!moves[plan.move].delay&&!moves[plan.move].recharge&&moves[plan.move].r>=2)
 assert.ok(getLearn({id:plan.id,level:front[0].level-6}).includes(plan.move))
 assert.ok(availablePool(c,landmarks[plan.place]).includes(plan.id))
 assert.ok(!trailTo(c,plan.place).blocked)
 assert.match(rematchTip(c,b),/Solar Beam needs a turn.+Poliwrath in Cerulean City.+Hydro Pump/)
 assert.equal(counterOption(c,{...b,weather:'Sun'})?.sand,undefined)
 assert.equal(counterOption({...c,box:Array.from({length:collectionLimit},(_,i)=>c.box[i]||c.box[0])},b),undefined)
 assert.deepEqual({c,b},before)
 const pc=counterOption(stored.c,stored.b)
 assert.equal(pc.index,stored.c.box.length-1)
 assert.equal(pc.m.nickname,'Nimbus')
 assert.match(rematchTip(stored.c,stored.b),/Nimbus from your PC.+Hydro Pump/)
 for(const v of front){
  assert.ok(typeOptions(pc.m,v).some(hit=>hit.mult>1&&hit.move.name===pc.move))
  assert.ok(!typeOptions(v,pc.m).some(hit=>hit.mult>1))
 }
 // The winning team includes fainted Pokémon. Compare only after care,
 // when a partner with an immediate attack is actually available.
 assert.ok(healAtCentre(success.c)>0)
 assert.ok(!counterOption(success.c,b)?.sand)
 pc.m.condition=0
 assert.equal(counterOption(stored.c,b).id,plan.id)
 pc.m.condition=1
 pc.m.level=10
 assert.equal(counterOption(stored.c,b).id,plan.id)
 for(const i of c.order)c.box[i].moves=c.box[i].moves.filter(k=>k!=='Solar Beam')
 assert.doesNotMatch(rematchTip(c,b),/Solar Beam/)
})
