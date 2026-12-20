import test from 'node:test'
import assert from 'node:assert/strict'
import {vermilionLoss,vermilionMatch} from './vermilion-retry.mjs'
import {surgeEvolution,rematchTip,surgeAction} from '../src/matchup-ui.js'
import {price} from '../src/campaign.js'
import {trade} from '../src/mart.js'
import {createMon,evolve,getLearn,species} from '../src/roster.js'
import {registerEvolution} from '../src/kanto/rewards.js'
import {typeOptions} from '../src/matchups.js'
import {restoreSave} from '../src/saves.js'
import {verify,save} from './kanto-path.mjs'

test('An earned six-Badge party can beat Surge after one real stone purchase and a free move change',()=>{
 const d=vermilionLoss(),{c,b}=restoreSave(d)
 const before=structuredClone(c),offer=surgeEvolution(c,b),m=c.box[offer.index]
 assert.deepEqual([m.id,offer.move,offer.stone,offer.buy],[30,'Earthquake','Moon Stone',true])
 assert.equal(offer.cost,price(c,offer.stone))
 const tip=rematchTip(c,b)
 assert.match(tip,/Nidorina.*Moon Stone.*88 ₽.*Nidoqueen.*immune to Electric.*Earthquake.*Keep allies clear/)
 assert.match(tip,/data-act="retryStone"/)
 assert.deepEqual(c,before)
 const purchase=trade(c,offer.stone,true,1)
 assert.equal(purchase.total,offer.cost)
 assert.equal(surgeEvolution(c,b).buy,false)
 assert.match(rematchTip(c,b),/in your Bag.*Preview evolution/s)
 assert.ok(evolve(m,species[m.id].evolutions[offer.path],c))
 registerEvolution(c,m.id)
 assert.equal(m.id,31)
 assert.equal(c.bag[offer.stone],0)
 assert.ok(getLearn(m).includes(offer.move))
 assert.equal(m.moves[2],'Growl')
 m.moves[2]=offer.move
 assert.deepEqual(c.order,before.order)
 assert.equal(c.coins,before.coins-offer.cost)
 assert.deepEqual(c.badges,before.badges)
 const attacks=b.units.filter(v=>v.side).flatMap(v=>typeOptions(v,m)).filter(t=>t.move.type==='Electric')
 assert.ok(attacks.length&&attacks.every(t=>t.mult===0))
 verify(c)
 const replay=vermilionMatch(restoreSave(save(c)).c)
 assert.equal(replay.b.end,'win')
 assert.deepEqual(replay.c.badges,[6,1,4,3,5,0,2])
 assert.ok(replay.c.caught.includes(31))
 assert.equal(replay.c.bag['Moon Stone'],0)
})
test('Surge only recommends a legal evolution, using real costs, current types and the future learnset',()=>{
 const {c,b,ctx}=vermilionLoss(),m=c.box[3]
 const stone='Moon Stone'
 for(const id of [30,33]){
  c.box[3]=createMon(id,40,9)
  const plan=surgeEvolution(c,b)
  assert.equal(plan.index,3)
  assert.ok(plan.text.includes(id===30?'Nidoqueen':'Nidoking'))
  assert.ok(getLearn({id:id+1,level:40}).includes(plan.move))
 }
 c.box[3]=m
 for(const override of [{mode:'Sandbox'},{end:'win'},{place:'pallet'},{reward:null},{gym:false},{id:41}]){
  assert.equal(surgeEvolution(c,{...b,...override}),undefined)
 }
 assert.equal(surgeEvolution({...c,order:[0,2,3]},b),undefined)
 assert.equal(surgeEvolution({...c,league:{}},b),undefined)
 const poor={...c,coins:price(c,stone)-1}
 for(const state of [poor,{...c,place:'r1'}]){
  assert.equal(surgeEvolution(state,b),undefined)
  assert.doesNotMatch(rematchTip(state,b),/retryStone|Venusaur has Bulldoze/)
 }
 // A stale link cannot spend money, modify an item or open another mission.
 const app={c:poor,b,ctx,page:'result',world(){assert.fail('stale offer')}}
 surgeAction(app)
 surgeAction({...app,c,page:'brief'})
 surgeAction({...app,c,ctx:{...ctx,replay:true}})
 m.held=stone
 assert.equal(surgeEvolution(poor,b).buy,false)
 assert.match(surgeEvolution(poor,b).text,/it’s holding/)
 m.condition=0
 assert.equal(surgeEvolution(poor,b),undefined)
 delete m.condition
 c.box[1]=createMon(50,40,9)
 assert.equal(surgeEvolution(c,b),undefined)
})
