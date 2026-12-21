import assert from 'node:assert/strict'
import {byKey,caseId,dex,ids,names,rules,skies,line} from './reference.mjs'
import {moves,skies as weather} from '../../src/rules.js'
import {ids as all,species,createMon,getLearn} from '../../src/roster.js'
import {tmFor,legalMovePool,teachTM} from '../../src/kanto/care.js'
import {recallMove} from '../../src/move-reminder.js'
import {restoreSave} from '../../src/saves.js'
import {save} from '../kanto-path.mjs'
import {charmParty} from '../kanto-fixtures.mjs'
import {evolved} from '../evolution-fixture.mjs'

// Direct catches, retained moves and teaching discs have different rules.
// Reject both an illegal equipped deck and a forged retention record.
assert.deepEqual(all,ids)
assert.deepEqual(weather,skies)
assert.deepEqual(Object.keys(moves).sort(),names.slice().sort())
for(const k of names)assert.deepEqual(moves[k],rules[k],'rule drift · '+k)
const c=charmParty(43),slot=c.box.length
const counts={native:0,inherited:0,tm:0,rejected:0}
let forbidden=0,earlyDiscs=0
for(const id of ids){
 const s=dex[id],live=species[id]
 for(const [key,value] of Object.entries(s))if(!['native','tm','parent','evolution'].includes(key))assert.deepEqual(live[key],value,s.name+' '+key)
 assert.deepEqual(live.learn,[...s.native.keys()])
 assert.deepEqual(live.levels,[...s.native.values()])
 const family=line(id)
 for(let level=1;level<=55;level++){
  const expected=[...s.native].filter(([,unlock])=>unlock<=level).map(([k])=>k)
  assert.deepEqual(getLearn({id,level}),expected,id+' Lv.'+level)
  // Save compatibility includes inherited moves and teaching a disc
  // before that species would learn a move naturally.
  const allowed=new Set(family.flatMap(form=>[...form.tm,...Array.from(form.native)
   .filter(([,at])=>at<=level).map(([move])=>move)]))
  assert.deepEqual(legalMovePool({id,level}),allowed,id+' legal record at Lv.'+level)
 }
 for(const move of s.tm){
  const level=s.native.get(move)
  if(!(level>1))continue
  const m=createMon(id,level-1),taught={box:[m],tms:[move]}
  assert.ok(!getLearn(m).includes(move))
  assert.equal(teachTM(taught,0,move),true)
  assert.ok(getLearn(m).includes(move))
  c.box[slot]={...m,moves:[move]}
  assert.deepEqual(restoreSave(save(c))?.c.box[slot],c.box[slot],id+' early '+move)
  assert.equal(teachTM({box:[createMon(id,level)],tms:[move]},0,move),false)
  earlyDiscs++
 }
 const born=createMon(id,55),late=evolved(id),deck=new Set(getLearn(late)),pool=legalMovePool(late)
 for(const k of names){
  const key=caseId(id,k),route=byKey[key]?.route||'rejected'
  counts[route]++
  assert.equal(tmFor(id,k),s.tm.has(k),key+' TM')
  assert.equal(pool.has(k),route!=='rejected',key+' permanent pool')
  assert.equal(deck.has(k),route==='native'||route==='inherited',key+' inherited')
  assert.equal(born.moves.includes(k)||!!recallMove(born,0,k),route==='native',key+' direct catch')
  assert.equal(late.moves.includes(k)||!!recallMove(late,0,k),deck.has(k),key+' reminder')
  if(!deck.has(k)){
   forbidden++
   c.box[slot]={...late,moves:[k]}
   assert.ok(!restoreSave(save(c)),key+' unlocked without teaching')
   if(route==='rejected'){
    c.box[slot]={...born,moves:[k],legacy:[k]}
    assert.ok(!restoreSave(save(c)),key+' illegal legacy')
   }
  }
 }
 c.box[slot]={...born,moves:['Struggle'],legacy:['Struggle']}
 assert.ok(!restoreSave(save(c)),'Struggle is temporary')
}
assert.deepEqual(counts,{native:2982,inherited:125,tm:317,rejected:25568})
assert.equal(forbidden,25885)
assert.ok(earlyDiscs>0)
console.log(ids.length*55,'level-specific save pools ·',earlyDiscs,'early native TM lessons')
console.log(ids.length*names.length,'pairings ·',counts,'·',forbidden,'blocked without a TM or outside the permanent pool')
