import test from 'node:test'
import assert from 'node:assert/strict'
import {wildCase,runWild} from './kanto-wild-fixtures.mjs'
import {field} from './combat-fixture.mjs'
import {plan} from '../src/ai.js'
import {affected,forecast,movement,validTarget,where} from '../src/combat.js'
import {approachForAttack} from '../src/strategy.js'
import {moves} from '../src/rules.js'

for(const difficulty of ['Relaxed','Standard','Expert']){
 test(difficulty+' · Seafoam Seel finds a clean attack around Zubat instead of guarding in the corner',()=>{
  const state=wildCase('seafoam',369,true,'guard',undefined,difficulty)
  const trace=runWild(state,{limit:240,check:u=>u.id===86&&[8,9].includes(u.turns)})
  const seel=trace.filter(r=>r.id===86)
  assert.equal(state.b.end,'loss')
  assert.ok(seel.every(r=>!r.harm),'Never hit a companion to unblock the shot')
  assert.ok(seel.some(r=>r.turn>=8&&r.turn<=10&&r.hits?.some(([name])=>name==='Raichu')))
  if(difficulty==='Relaxed'){
   // On the old route Seel stepped west to 11. Zubat blocked every
   // shot from there and Seel guarded four times in a row at full EP.
   const flank=seel.find(r=>r.turn===8),shot=seel.find(r=>r.turn===9)
   assert.deepEqual([flank.from,flank.to,shot.to,shot.move],[12,13,24,'Hydro Pump'])
   assert.ok(shot.hits?.some(([name])=>name==='Raichu'))
  }
 })
}

// Recreate just the blocked lane. The rock screens a shot from 12.
// One snow step is all Seel can make this turn.
function lane(friend=41,move='Hydro Pump'){
 const {b,u:foe,v:seel,w:mate}=field({team:[26],enemy:[86,friend],mode:'Expedition',wild:true,level:50})
 b.cur=seel.uid
 foe.at=90
 foe.i=44
 mate.i=22
 Object.assign(seel,{at:0,moves:[move],i:11,turns:9,wildTurn:{quiet:2,from:12,hp:seel.hp,caught:0}})
 for(const t of b.tiles)t.kind='snow'
 b.tiles[0].kind='void'
 b.tiles[23].prop='rock'
 const route=()=>approachForAttack(b,seel,movement(b,seel),[foe],new Set())
 return {b,foe,seel,mate,route}
}

test('A legal aim through a vulnerable companion is not a firing position, but an immune ally need not delay the shot',()=>{
 for(const friend of [41,134]){
  const {b,seel,foe,mate,route}=lane(friend)
  const move=moves['Hydro Pump'],target=where(b,foe)
  assert.deepEqual([...movement(b,seel).keys()],[12])
  assert.ok(validTarget(b,seel,move,target))
  assert.ok(affected(b,seel,move,target).includes(mate))
  const before=structuredClone(b)
  if(friend===41){
   assert.ok(forecast(b,seel,move,mate).power>0)
   assert.equal(route(),12)
   const a=plan(b)
   assert.equal(a.i,12)
   assert.ok(!a.m)
  }else{
   assert.equal(forecast(b,seel,move,mate).power,0)
   assert.equal(route(),undefined)
   const a=plan(b)
   assert.deepEqual([a.i,a.m.name,a.target],[11,'Hydro Pump',44])
  }
  assert.deepEqual(b,before)
 }
})

test('A clear off-center line or cone still takes priority over a detour',()=>{
 for(const [name,dest] of [['Hydro Pump',3],['Icy Wind',13]]){
  const {b,seel,foe,mate,route}=lane(41,name)
  b.tiles[23].prop=''
  mate.i=2
  foe.i=dest
  assert.ok(affected(b,seel,moves[name],where(b,foe)).includes(mate))
  assert.equal(route(),undefined)
  const a=plan(b)
  assert.equal(a.i,seel.i)
  assert.equal(a.m.name,name)
  assert.notEqual(a.target,foe.i)
  assert.ok(validTarget(b,seel,a.m,b.tiles[a.target]))
  assert.deepEqual(affected(b,seel,a.m,b.tiles[a.target]).map(v=>v.uid),[foe.uid])
 }
})
