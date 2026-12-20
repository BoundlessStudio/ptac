import assert from 'node:assert/strict'
import {active,alive,fieldCap,unit,footprint} from '../src/combat.js'
import {valid} from '../src/boards.js'
import {moves,statusText,skies} from '../src/rules.js'
import {stageKeys,statKeys} from '../src/battle-stats.js'
import {validAssist} from '../src/assists.js'

export function invariant(b){
 assert.ok(skies.includes(b.weather),b.weather)
 assert.ok(Number.isInteger(b.time)&&b.time>=0)
 assert.ok(Number.isInteger(b.seed)&&b.seed>=0&&b.seed<=0xffffffff)
 assert.ok(Number.isInteger(b.round)&&b.round>0&&b.round<=49)
 if(!b.end&&!b.replacement){
  assert.ok(active(b)?.hp&&!active(b).reserve,'expected live actor')
  assert.ok(!active(b).status.recharge,'a recharging Pokémon cannot take an action')
  assert.equal(active(b).at,b.time,'actor clock')
 }
 const live=alive(b)
 const occupied=live.flatMap(v=>footprint(b,v))
 assert.equal(occupied.length,live.length,'one tile per active Pokémon')
 assert.equal(new Set(occupied.map(t=>t.i)).size,occupied.length,'no overlap')
 assert.ok(occupied.every(valid),'occupied tile must be playable')
 assert.equal(new Set(b.units.map(v=>v.uid)).size,b.units.length)
 if(b.fieldLimit)for(const side of [0,1]){
  const team=live.filter(v=>v.side===side&&!v.npc&&v.index!=null)
  assert.ok(team.length<=fieldCap(b,side),'field cap')
 }
 for(const v of b.units){
  assert.ok(Number.isInteger(v.hp)&&v.hp>=0&&v.hp<=v.max,v.name+' HP')
  assert.ok(Number.isInteger(v.energy)&&v.energy>=0&&v.energy<=v.cap,v.name+' EP')
  assert.ok(Number.isInteger(v.at)&&v.at>=0)
  assert.ok(v.moves.length>0&&v.moves.length<=4&&v.moves.every(k=>Object.hasOwn(moves,k)),v.name+' invalid moves')
  assert.equal(new Set(v.moves).size,v.moves.length,v.name+' repeated moves')
  assert.ok(validAssist(b,v),'invalid assist')
  // A partner that entered the encounter already fainted may stay in its
  // ball. No new knockout, hostile or deployed partner can use this state.
  if(v.reserve&&!v.hp)assert.ok(!v.side&&!v.deployed&&!v.npc&&v.condition===0&&v.index!=null)
  for(const [key,ticks] of Object.entries(v.status)){
   assert.ok(Object.hasOwn(statusText,key)&&Number.isInteger(ticks)&&ticks>0,key+' clock')
   if(key==='alert')assert.equal(ticks,1)
   if(key==='recharge'){
    assert.equal(ticks,1)
    assert.ok(v.hp&&!v.reserve,'recharge belongs to a living Pokémon on the field')
   }
   assert.ok(!stageKeys.includes(key),'A stat must not have a turn counter')
  }
  for(const [key,n] of Object.entries(v.stages||{})){
   assert.ok(statKeys.includes(key)&&Number.isInteger(n)&&n!==0&&Math.abs(n)<=6,key+' stage')
   assert.ok(v.hp&&!v.reserve&&!b.end,v.name+' kept stat changes after leaving the field')
  }
 }
 for(const c of b.casts){
  const u=unit(b,c.uid)
  assert.ok(u?.hp&&!u.reserve&&moves[c.name]?.delay>0,'live caster and known charge')
  assert.ok(Number.isInteger(c.at)&&c.at>=b.time&&b.tiles[c.i])
 }
 for(const n of Object.values(b.bag))assert.ok(Number.isInteger(n)&&n>=0,'invalid inventory count')
}
