import test from 'node:test'
import assert from 'node:assert/strict'
import {field} from './combat-fixture.mjs'
import {fieldSave} from './kanto-fixtures.mjs'
import {restoreSave} from '../src/saves.js'
import {struggle} from '../src/rules.js'
import {actions,validTarget,act,where,active} from '../src/combat.js'
import {preview} from '../src/planning.js'
import {auto} from '../src/ai.js'

function lastPair(){
 const pair=field({team:[28],enemy:[145],objective:'duel'})
 pair.u.moves=['Agility','Mud Shot','Dig','Earthquake']
 pair.v.moves=['Thunderbolt','Thunder','Metal Sound','Thunder Shock']
 pair.b.round=10;pair.b.nextRound=1050
 return pair
}
const names=(b,u)=>actions(u,b).map(m=>m.name)
const blocked=({b,u,v})=>{
 for(const [a,z] of [[u,v],[v,u]]){
  assert.deepEqual(names(b,a),a.moves)
  assert.ok(!validTarget(b,a,struggle,where(b,z)))
 }
}
test('A mutually immune final pair gets a temporary Struggle from round ten with real recoil, without adding or learning a move',()=>{
 const {b,u,v}=lastPair(),before=structuredClone(b)
 assert.deepEqual(names(b,u),['Agility','Struggle','Dig','Earthquake'])
 assert.deepEqual(names(b,v),['Struggle','Thunder','Metal Sound','Thunder Shock'])
 assert.ok(validTarget(b,u,struggle,where(b,v)))
 const p=preview(b,u,struggle,where(b,v))
 assert.ok(p.rows.find(r=>r.uid===u.uid).recoil)
 assert.deepEqual(b,before)
 const saved=restoreSave(JSON.parse(JSON.stringify(fieldSave(b))))
 assert.ok(saved)
 assert.deepEqual(names(saved.b,active(saved.b)),names(b,u))
 assert.ok(act(b,struggle,v.i))
 assert.equal(u.hp,u.max-Math.ceil(u.max/4))
 assert.ok(v.hp<v.max)
 for(let i=0;i<2;i++)assert.deepEqual(b.units[i].moves,before.units[i].moves)
 for(let i=0;i<30&&!b.end;i++)auto(b)
 assert.ok(b.end)
})
test('Immunity on just one side, EP, terrain, objectives, status damage and available reserves never create the emergency move',()=>{
 for(const modify of [
  ({b})=>b.round=9,({b})=>b.objective='control',({b})=>b.wave={id:39},({b})=>b.casts.push({uid:1}),
  ({b,v})=>b.units.push({...v,uid:3,reserve:true,moves:['Tackle']}),({b,u})=>b.units.push({...u,uid:3,i:23,moves:['Slash']}),
  ({v})=>v.status.poison=1,({u})=>u.status.burn=2,({v})=>v.npc=true,({v})=>v.status.seed=2,
  ({u})=>{u.moves[1]='Slash';u.energy=0},({v})=>v.moves[0]='Drill Peck',
  ({u})=>u.moves=['Agility'],({v})=>v.moves[0]='Transform',({v})=>v.moves[0]='Slash'
 ]){
  const f=lastPair();modify(f);blocked(f)
 }
})
test('Knocked-out reserves do not strand both sides, but Revive returns their original commands instantly',()=>{
 const {b,u,v}=lastPair()
 const extra={...u,uid:5,reserve:true,hp:0,moves:['Slash']}
 b.units.push(extra)
 assert.ok(names(b,u).includes('Struggle'))
 assert.ok(names(b,v).includes('Struggle'))
 extra.hp=30
 blocked({b,u,v})
})

test('Blaine · a group of Flash Fire partners can break a four-way immunity without editing the party',()=>{
 const {b,u}=field({team:[38],enemy:[78,38,136],objective:'duel',fieldLimit:3})
 b.round=10;b.nextRound=1050
 for(const v of b.units){
  v.moves=['Ember','Fire Spin']
  assert.equal(v.passive,'Flash Fire')
 }
 const before=b.units.map(v=>v.moves.slice())
 assert.ok(b.units.every(v=>names(b,v).includes('Struggle')))
 for(let i=0;i<80&&!b.end;i++)auto(b)
 assert.ok(b.end&&b.round<48)
 assert.deepEqual(b.units.map(v=>v.moves),before)
 assert.ok(u.hp===0||b.units.slice(1).every(v=>!v.hp))
})
