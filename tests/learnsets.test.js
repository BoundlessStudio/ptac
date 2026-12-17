import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {ids,createMon,species,v12Moves,getLearn} from '../src/roster.js'
import {newCampaign} from '../src/campaign.js'
import {validSave,restoreSave} from '../src/saves.js'
import {moves} from '../src/rules.js'

test('The 151 starting sets are distinct, include a 1 EP attack outside Ditto, and match the reference move data',()=>{
 const table=JSON.parse(readFileSync(new URL('./reference-moves.json',import.meta.url)))
 const signatures=new Map(),covered=new Set()
 assert.equal(Object.keys(table).length,139)
 for(const [k,[type,category]] of Object.entries(table)){
  assert.equal(moves[k].type,type,k)
  assert.equal(moves[k].category,category,k)
 }
 for(const id of ids){
  const s=species[id],m=createMon(id,1)
  const key=m.moves.slice().sort().join('/')
  assert.ok(!signatures.has(key),s.name+' shares a kit with '+signatures.get(key))
  signatures.set(key,s.name)
  if(id===132)assert.deepEqual(m.moves,['Transform'])
  else assert.ok(m.moves.some(k=>moves[k].c===1&&moves[k].p>0),s.name+' has no quick attack')
  assert.ok(m.moves.every(k=>getLearn(m).includes(k)))
  assert.equal(new Set(s.learn).size,s.learn.length,s.name)
  for(const k of s.learn){
   assert.ok(Object.hasOwn(moves,k))
   if(table[k])assert.ok(table[k].slice(2).includes(id),s.name+' cannot learn '+k)
   covered.add(k)
  }
 }
 assert.deepEqual(covered,new Set(Object.keys(moves)))
 for(const [k,expected] of [['Transform',[132,151]],['Bonemerang',[104,105]],['Spore',[46,47]]]){
  assert.deepEqual(ids.filter(id=>species[id].learn.includes(k)),expected,k)
 }
 assert.equal(species[129].learn[0],'Splash')
 assert.ok(!species[129].learn.includes('Surf'))
})
test('Old partners keep their unlocks at every level, except Ditto’s retired moves. Fresh saves gain no extras.',()=>{
 for(let level=1;level<=55;level++){
  const c=newCampaign()
  delete c.moveEdition
  c.box=ids.map(id=>{
   const m=createMon(id,level)
   m.moves=v12Moves(m).slice(-4)
   return m
  })
  const original={version:2,c,home:true}
  const copy=restoreSave(structuredClone(original))
  assert.ok(copy&&validSave(copy))
  assert.equal(copy.c.moveEdition,1)
  for(const [j,m] of copy.c.box.entries()){
   const prior=c.box[j],now=getLearn(m)
   if(m.id===132){
    assert.deepEqual(m.moves,['Transform'])
    assert.deepEqual(now,m.moves)
    assert.equal(m.legacy,undefined)
    continue
   }
   assert.deepEqual(m.moves,prior.moves)
   assert.deepEqual(new Set(now),new Set([...getLearn(prior),...v12Moves(prior)]))
   assert.equal(now.length,new Set(now).size)
  }
  assert.deepEqual(restoreSave(structuredClone(copy)),copy)
 }
 const c=newCampaign()
 c.box=ids.map(id=>createMon(id,55))
 const modern={version:2,c,home:true}
 assert.deepEqual(restoreSave(structuredClone(modern)),modern)
 c.moveEdition=4
 assert.equal(restoreSave(modern),null)
})

