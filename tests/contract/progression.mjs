import test from 'node:test'
import assert from 'node:assert/strict'
import {select,dex} from './reference.mjs'
import {learn} from './learn.mjs'
import {routes} from '../pair-arithmetic.mjs'
import {recallMove} from '../../src/move-reminder.js'
import {charmParty} from '../kanto-fixtures.mjs'
import {save} from '../kanto-path.mjs'
import {restoreSave} from '../../src/saves.js'
import {getLearn} from '../../src/roster.js'
import {field} from '../combat-fixture.mjs'
import {actions} from '../../src/combat.js'

const rows=select()
const earlier=new Map(routes.filter(({first,row})=>first!==row).map(({first})=>[first.case,first]))
assert.equal(earlier.size,350)
const c=charmParty(43),slot=c.box.length
function reload(m){
 c.box[slot]=m
 const again=restoreSave(JSON.parse(JSON.stringify(save(c))))?.c.box[slot]
 assert.deepEqual(again,m)
 return again
}
function check(route){
 const {move,id,level}=route
 const m=reload(learn(route))
 assert.equal(m.moves[0],move)
 assert.ok(getLearn(m).includes(move))
 let equipped=m
 if(id!==132){
  // Actually replace the move, leave the party and load it without
  // the move equipped. This exposes a lost legacy record on reload.
  const replacement=getLearn(m).find(k=>!m.moves.includes(k))
  assert.ok(replacement,'need a different move to remember')
  const without=reload(recallMove(m,0,replacement))
  assert.ok(!without.moves.includes(move))
  assert.ok(getLearn(without).includes(move),move+' was forgotten')
  equipped=reload(recallMove(without,0,move))
  assert.deepEqual(equipped,m)
 }
 const {b,u}=field({team:[equipped,7,25],level,seed:id*927+13})
 assert.equal(actions(u,b)[0].name,move)
 assert.equal(u.level,level)
}
for(const row of rows){
 test(row.case+' · '+dex[row.id].name+' · '+row.route+' · Lv. '+row.level,()=>{
  check(row)
  if(earlier.has(row.case))check(earlier.get(row.case))
 })
}
