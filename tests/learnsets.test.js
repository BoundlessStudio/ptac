import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {ids,createMon,species,getLearn} from '../src/roster.js'
import {postgame} from './kanto-fixtures.mjs'
import {save} from './kanto-path.mjs'
import {guardians} from '../src/collection.js'
import {validSave,restoreSave} from '../src/saves.js'
import {moves} from '../src/rules.js'

test('The 151 starting sets are distinct, include a 1 EP attack outside Ditto, and match the reference move data',()=>{
 const table=JSON.parse(readFileSync(new URL('./reference-moves.json',import.meta.url)))
 const signatures=new Map(),covered=new Set()
 assert.equal(Object.keys(table).length,184)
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
test('All species retain the exact level pool. The four slots, or Ditto’s single move, never expand on reload',()=>{
 const c=postgame(23)
 // Legendary recruitment and its specific two-trial record have separate tests.
 const wild=ids.filter(id=>!guardians.includes(id))
 c.caught=wild.slice()
 c.seen=ids.slice()
 for(let level=1;level<=55;level++){
  c.box=wild.map(id=>createMon(id,level))
  const d=save(c)
  const copy=restoreSave(structuredClone(d))
  assert.ok(copy&&validSave(copy),'Lv. '+level)
  assert.deepEqual(copy,d)
  for(const m of [...copy.c.box,...guardians.map(id=>createMon(id,level))]){
   const s=species[m.id],available=s.learn.filter((k,i)=>s.levels[i]<=level)
   assert.deepEqual(getLearn(m),available)
   assert.deepEqual(m.moves,available.slice(0,4))
   assert.equal(new Set(available).size,available.length)
   assert.equal(m.legacy,undefined)
  }
  const old={version:2,c,home:true}
  assert.equal(restoreSave(old),null)
 }
})
