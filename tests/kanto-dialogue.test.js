import test from 'node:test'
import assert from 'node:assert/strict'
import {viridian,clear} from './kanto-path.mjs'
import {catalogByKey,cast,storyline,requests} from '../src/story.js'
import {fieldLines} from '../src/kanto/field-lines.js'
import {leagueAdvice} from '../src/kanto/leaders.js'
import {missionAt,leagueEncounter} from '../src/kanto/progress.js'

const check=(q,c)=>{
 const snapshot=structuredClone(q)
 const lines=fieldLines(q,c)
 assert.deepEqual(q,snapshot,q.key)
 assert.equal(lines.length,q.talk.length,q.key)
 assert.deepEqual(lines.slice(0,-1),q.talk.slice(0,-1))
 const [who,text]=lines.at(-1)
 assert.ok(cast[who]&&who===q.speaker,q.key)
 assert.notEqual(text,q.details,q.key)
 assert.notEqual(text,q.closing,q.key)
 assert.ok(text.length>=30&&text.length<=140&&text.trim()===text,q.key)
 assert.doesNotMatch(text,/undefined|\[object|<|>/)
 assert.deepEqual(fieldLines(q,c),lines,'a resumed conversation should pick up exactly where it stopped')
 return text
}

test('every briefed mission has its own short field line, with the same conversation steps and speaker',()=>{
 const c=viridian()
 const voices=new Set(),source=structuredClone(catalogByKey)
 for(const item of [...storyline,...requests]){
  const q=missionAt(c,item)
  if(['duel','catch','catch2','relay'].includes(q.key)){
   const lines=fieldLines(q,c)
   assert.deepEqual(lines,q.talk)
   assert.notEqual(lines,q.talk)
   continue
  }
  const text=check(q,c)
  assert.ok(!voices.has(text),q.key)
  voices.add(text)
  const custom={...q,talk:[[q.speaker,'A special tutorial line.']]}
  assert.deepEqual(fieldLines(custom,c),custom.talk)
 }
 assert.equal(voices.size,118)
 assert.deepEqual(catalogByKey,source)
})

test('The rival’s ship victory refers to the Gym loss he mentioned in Cerulean',()=>{
 const c=viridian()
 assert.match(check(missionAt(c,catalogByKey.riverside),c),/lost my first Gym match/)
 assert.match(check(missionAt(c,catalogByKey.ship),c),/beat that Gym Leader!.*flank.*high ground/)
})

test('the field scene keeps evidence, Rocket reactions and all three Silph acknowledgements in order',()=>{
 for(const evidence of ['fossils','bridge']){
  const c=viridian()
  clear(c,evidence);clear(c,'harbor');clear(c,'raid')
  const q=missionAt(c,catalogByKey.scope)
  assert.match(q.details,evidence==='fossils'?/fossils/:/bridge.*docks/)
  assert.equal(q.talk.length,2)
  check(q,c)
 }
 for(const heat of [1,10])for(const commitment of ['Research','Rescue','League']){
  const c={...viridian(),commitment,heat}
  for(const item of [...storyline,...requests].filter(x=>x.rocket||x.gymId===7)){
   const q=missionAt(c,item)
   assert.equal(q.talk.length,2,q.key)
   if(q.gymId===7)assert.ok(q.talk[0][1].includes(commitment))
   check(q,c)
  }
 }
})

test('League desk, briefing, challenge and title defense each have different lines',()=>{
 for(let n=0;n<5;n++){
  const text=new Set([leagueAdvice[n]])
  for(const rematch of [false,true]){
   const c={...viridian(),league:{n,rematch}}
   const q=leagueEncounter(c)
   text.add(check(q,c))
   text.add(q.details)
  }
  assert.ok(leagueAdvice[n]?.length)
  assert.equal(text.size,5,'Round '+n)
 }
})
