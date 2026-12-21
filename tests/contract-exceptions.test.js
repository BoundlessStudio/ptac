import assert from 'node:assert/strict'
import test from 'node:test'
import {byKey} from './contract/reference.mjs'
import {encounter,skipLesson,settle} from '../src/campaign.js'
import {createMon,getLearn,levelUp,evolve} from '../src/roster.js'
import {contextOf,catalogByKey} from '../src/story.js'
import {recallMove} from '../src/move-reminder.js'
import {restoreSave} from '../src/saves.js'
import {fresh,save,verify} from './kanto-path.mjs'
import {charmParty} from './kanto-fixtures.mjs'

test('Pikachu can borrow False Swipe for both capture lessons without learning it',()=>{
 const c=fresh(25,483)
 const permanent=getLearn(c.box[0])
 assert.equal(byKey['025-false-swipe'],undefined)
 assert.ok(!permanent.includes('False Swipe'))
 assert.ok(skipLesson(c,'duel'))
 for(const key of ['catch','catch2']){
  const ctx=contextOf(catalogByKey[key]),b=encounter(c,ctx)
  assert.equal(b.units[0].moves[0],'False Swipe')
  const copy=restoreSave(JSON.parse(JSON.stringify(save(c,b,ctx))))
  assert.equal(copy.b.units[0].moves[0],'False Swipe')
  assert.deepEqual(getLearn(copy.c.box[0]),permanent)
  assert.equal(recallMove(copy.c.box[0],0,'False Swipe'),undefined)
  const invalid=structuredClone(copy.c)
  invalid.box[0].moves=['False Swipe']
  assert.ok(!restoreSave(save(invalid)))
  assert.ok(skipLesson(c,key))
 }
 const ctx=contextOf(catalogByKey.relay),b=encounter(c,ctx)
 assert.deepEqual(b.units.filter(v=>!v.side).map(v=>v.id),[25,16,19])
 assert.ok(!b.units[0].moves.includes('False Swipe'))
 assert.equal(b.units[0].energy,4)
 verify(c,b,ctx)
 b.end='win'
 settle(c,b,ctx)
 verify(c,b,ctx)
 assert.deepEqual(c.box.map(m=>m.id),[25])
 assert.ok(!getLearn(c.box[0]).includes('False Swipe'))
})
test('a level 24 Blastoise has no invented Withdraw and a trained Wartortle retains it',()=>{
 const c=charmParty(43),slot=c.box.length
 const direct=createMon(9,24)
 assert.ok(!getLearn(direct).includes('Withdraw'))
 c.box[slot]={...direct,moves:['Withdraw']}
 assert.ok(!restoreSave(save(c)))
 for(const level of [25,26,27]){
  assert.equal(levelUp(direct,40+4*direct.level),1)
  assert.equal(getLearn(direct).includes('Withdraw'),level>=26)
 }
 const s=createMon(7,16)
 assert.ok(evolve(s,[8,'Level',16],c))
 assert.ok(s.legacy.includes('Withdraw'))
 assert.ok(!getLearn(createMon(8,16)).includes('Withdraw'))
 c.box[slot]={...s,moves:['Withdraw']}
 assert.deepEqual(restoreSave(save(c))?.c.box[slot],c.box[slot])
})
test('temporary transformations and Struggle cannot enter the permanent move pool',()=>{
 const c=charmParty(43),slot=c.box.length
 assert.equal(byKey['132-transform'].route,'native')
 assert.equal(byKey['151-transform'].route,'native')
 for(const mutation of [{moves:['Struggle']},{moves:['Ember']},{legacy:['Ember']},
  {transformed:4},{original:{id:132}},{copy:{id:4}}]){
  c.box[slot]={...createMon(132,55),...mutation}
  assert.ok(!restoreSave(save(c)),JSON.stringify(mutation))
 }
})
