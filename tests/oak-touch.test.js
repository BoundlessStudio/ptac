import test from 'node:test'
import assert from 'node:assert/strict'
import {fresh,clear,save,verify} from './kanto-path.mjs'
import {follow} from './kanto-guide.mjs'
import {contextOf,catalogByKey} from '../src/story.js'
import {encounter} from '../src/campaign.js'
import {recommendation} from '../src/kanto/oak.js'
import {active,actions,unit,where,move,movement,validTarget,act,switchPokemon} from '../src/combat.js'
import {preview} from '../src/planning.js'
import {restoreSave} from '../src/saves.js'

test('Oak names the move that cannot reach Bellsprout and only suggests Ember if it leaves HP',()=>{
 const c=fresh(4,3)
 clear(c,'duel');clear(c,'catch');c.grassPick=69
 const ctx=contextOf(catalogByKey.catch2),b=encounter(c,ctx)
 const u=active(b),v=unit(b,b.mark),tile=where(b,v)
 assert.deepEqual([u.id,u.i,v.id,v.i,v.hp],[4,47,69,42,76])
 assert.ok(move(b,39))
 const [swipe,ember]=actions(u,b)
 assert.deepEqual([swipe.name,ember.name],['False Swipe','Ember'])
 assert.ok(!validTarget(b,u,swipe,tile))
 assert.ok(validTarget(b,u,ember,tile))
 for(const hp of [56,57,58,76]){
  const trial=structuredClone(b)
  unit(trial,v.uid).hp=hp
  const before=structuredClone(trial)
  const tip=recommendation({b:trial,mode:'skills'})
  assert.equal(tip.title,'False Swipe can’t reach')
  assert.equal(tip.text,(hp>57?'Check Ember':'Try Catch')+' or End Turn to wait for a closer shot.','catch advice at '+hp+' HP')
  assert.equal(tip.cmd,'wait')
  assert.deepEqual(trial,before)
 }
 const before=structuredClone(b)
 const result=preview(b,u,ember,tile).rows.find(r=>r.uid===v.uid)
 assert.deepEqual([result.delta,result.hp,result.ko,result.added],[-57,19,false,['burn']])
 assert.deepEqual(b,before)
 assert.ok(act(b,ember,tile.i))
 assert.deepEqual([v.hp,v.status.burn,b.report[0].damage,b.report[0].kos],[19,2,57,0])
 verify(c,b,ctx)
})

test('In each starter’s switch lesson the recalled partner actually recovers EP, including across a save',()=>{
 for(const [starter,lead,time] of [[1,16,55],[4,4,48],[7,16,57],[25,25,48]]){
  const c=fresh(starter,43)
  for(const k of ['duel','catch','catch2'])clear(c,k)
  const ctx=contextOf(catalogByKey.relay),b=encounter(c,ctx)
  const u=active(b),spot=u.i
  const hint=b=>recommendation({b,mode:'move',paths:movement(b,active(b))})
  assert.deepEqual([u.id,b.time,u.energy,u.cap],[lead,0,4,6],'relay starts with a tired lead')
  assert.equal(hint(b).cmd,'switch')
  assert.ok(hint(b).text.includes(u.name+' has 4/6 EP'))
  assert.ok(switchPokemon(b,3))
  for(let i=0;i<6&&active(b).side;i++)follow(b)
  assert.equal(active(b).side,0)
  assert.deepEqual([b.time,u.energy,!!u.reserve,unit(b,3).i],[time,6,true,spot])
  assert.ok(hint(b).text.includes(u.name+' now has 6/6 EP in its Poké Ball.'))
  const stored=restoreSave(JSON.parse(JSON.stringify(save(c,b,ctx))))
  assert.equal(unit(stored.b,u.uid).energy,6)
  assert.equal(unit(stored.b,3).i,spot)
  assert.deepEqual(hint(stored.b),hint(b))
 }
})
