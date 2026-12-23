import test from 'node:test'
import assert from 'node:assert/strict'
import {wildCase,runWild} from './kanto-wild-fixtures.mjs'
import {field} from './combat-fixture.mjs'
import {allyValue} from '../src/battle-intent.js'
import {where} from '../src/combat.js'
import {moves} from '../src/rules.js'

const groups=[
 [23821,114,['pallet','r2','forest','grove']],
 [965,70,['r7','garden']]
]
for(const difficulty of ['Relaxed','Standard','Expert']){
 for(const [seed,id,places] of groups)for(const place of places){
  test(difficulty+' · '+place+' '+seed+' · healthy wild Pokémon approach instead of rooting beyond attack range',()=>{
   const state=wildCase(place,seed,true,'guard',undefined,difficulty,{level:49})
   const user=state.b.units.find(v=>v.side&&v.id===id)
   assert.ok(user.moves.includes('Ingrain'))
   const rows=runWild(state,{limit:240,check:u=>u===user&&u.turns===1})
   const turns=rows.filter(r=>r.uid===user.uid)
   const [opener,attack]=turns
   assert.equal(opener.hp,user.max)
   assert.notEqual(opener.move,'Ingrain')
   assert.notEqual(opener.from,opener.to)
   assert.ok(attack.distance<opener.distance)
   assert.ok(attack.hits?.length,'A legal attack should land by turn two')
   assert.ok(turns.every(r=>!r.harm))
   assert.equal(state.b.end,'loss')
   let holds=0
   for(const r of turns){
    if(r.move||r.from!==r.to)holds=0
    else assert.ok(++holds<4,'Four consecutive holds at tile '+r.from)
   }
  })
 }
 test(difficulty+' · wounded Tangela and Weepinbell can still root and recover',()=>{
  for(const [seed,id,places] of groups){
   const state=wildCase(places.at(-1),seed,true,'guard',undefined,difficulty,{level:49})
   const user=state.b.units.find(v=>v.side&&v.id===id)
   user.hp=Math.floor(user.max*.6)
   const rows=runWild(state,{limit:18})
   const [first,next]=rows.filter(r=>r.uid===user.uid)
   assert.equal(first.move,'Ingrain')
   assert.equal(next.hp,first.hp+Math.floor(user.max/8))
   assert.equal(next.from,first.to)
   assert.equal(next.to,next.from)
  }
 })
}

test('Ingrain remains useful against ongoing damage. Trainer decisions and Aqua Ring are unchanged',()=>{
 const {b,u:foe,v:user}=field({team:[26],enemy:[114],mode:'Expedition',wild:true,level:50})
 const score=()=>allyValue(b,user,user,moves.Ingrain,where(b,user),[foe],false)
 assert.equal(score(),0)
 for(const effect of ['burn','poison','toxic','bind','seed']){
  user.status[effect]=2
  assert.ok(score()>0,effect)
  delete user.status[effect]
 }
 user.status.ingrain=1
 assert.equal(score(),0)
 delete user.status.ingrain
 b.mode='Duel'
 user.wild=false
 assert.ok(score()>0)
 const {b:wild,u:rival,v:swimmer}=field({team:[26],enemy:[134],mode:'Expedition',wild:true,level:50})
 assert.ok(allyValue(wild,swimmer,swimmer,moves['Aqua Ring'],where(wild,swimmer),[rival],false)>0)
})
