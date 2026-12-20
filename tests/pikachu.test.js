import test from 'node:test'
import assert from 'node:assert/strict'
import {viridian,save,clear,visit,verify,fresh} from './kanto-path.mjs'
import {partnerSources} from '../src/kanto/sources.js'
import {catalogByKey,contextOf} from '../src/story.js'
import {encounter,contract,register,need} from '../src/campaign.js'
import {evolve,species} from '../src/roster.js'
import {boxFull,collectionLimit} from '../src/capacity.js'
import {rivalFirst,rivalTeam} from '../src/kanto/leaders.js'
import {restoreSave} from '../src/saves.js'
import {firstPartner} from '../src/trainer.js'
import {follow} from './kanto-guide.mjs'
import {replayLesson} from '../src/kanto/oak.js'
const assignments={starterA:1,starterB:4,mentor1:7}
function eligible(first=25){
 const c=viridian(first)
 for(const i of [1,0,2,3])for(const j of ['coach','gym'])clear(c,j+i,{check:false})
 return c
}
test('Pikachu makes Eevee the rival’s partner, then Jolteon at four Badges through the Championship',()=>{
 assert.equal(rivalFirst(25),133)
 assert.deepEqual(rivalTeam(25,0,0),[133])
 for(let count=0;count<=8;count++)for(let stage=1;stage<=5;stage++){
  const party=rivalTeam(25,stage,count)
  assert.ok(party.includes(count<4?133:135))
  assert.ok(!party.includes(134))
  assert.equal(party.length,new Set(party).size)
 }
 for(const [id,ace] of [[1,6],[4,9],[7,3],[25,135]])for(const stage of [6,7]){
  const party=rivalTeam(id,stage)
  assert.equal(party.at(-1),ace)
  assert.equal(new Set(party).size,6)
 }
})
test('Oak only lends Pikachu False Swipe during a capture lesson. Replays do not replace its loadout or award extra partners',()=>{
 const c=fresh(25)
 const normal=[...c.box[0].moves]
 assert.equal(normal.length,4)
 assert.ok(!normal.includes('False Swipe'))
 const ctx=contextOf(catalogByKey.duel)
 assert.match(encounter(c,ctx).desc,/Eevee/)
 clear(c,'duel')
 for(const key of ['catch','catch2']){
  if(key==='catch2')c.grassPick=69
  const ctx=contextOf(catalogByKey[key])
  const b=encounter(c,ctx)
  assert.equal(b.units[0].moves[0],'False Swipe')
  assert.equal(b.units[0].moves.length,4)
  clear(c,key)
  assert.deepEqual(c.box[0].moves,normal)
 }
 clear(c,'relay')
 const before=structuredClone(c)
 for(const key of ['catch','catch2']){
  const {b,ctx}=replayLesson(c,key)
  assert.deepEqual(b.units.filter(v=>v.wild).map(v=>v.id),[key==='catch'?16:69])
  verify(c,b,ctx)
  for(let turn=0;turn<70&&!b.end;turn++)follow(b)
  assert.equal(b.end,'win')
  assert.equal(b.captured.length,1)
 }
 assert.deepEqual(c,before)
})
test('All three lab partners are obtainable in every reward order, including after a real Thunder Stone evolution and reload',()=>{
 const base=eligible()
 const missions=Object.keys(assignments)
 for(const first of missions)for(const second of missions.filter(k=>k!==first)){
  const third=missions.find(k=>k!==first&&k!==second)
  let c=structuredClone(base)
  if(second==='starterA'||third==='mentor1'){
   c.bag['Thunder Stone']=1
   assert.ok(evolve(c.box[0],species[25].evolutions[0],c))
   register(c,26)
   assert.equal(c.bag['Thunder Stone'],0)
  }
  const start=c.box[0].id
  for(const key of [first,second,third]){
   const id=assignments[key],mission=catalogByKey[key]
   assert.ok(partnerSources(c,id).remaining.some(x=>x.key===key))
   visit(c,mission.place)
   const q=contract(c,contextOf(mission))
   assert.ok(q.details.includes(species[id].name))
   assert.equal(need(c,q),'')
   const index=c.box.length
   const {r}=clear(c,key)
   assert.equal(r.arrivals.length,1)
   assert.equal(c.box[index].id,id)
   assert.equal(c.box[index].level,5)
   c=restoreSave(JSON.parse(JSON.stringify(save(c)))).c
   assert.equal(firstPartner(c).id,start)
   assert.equal(c.trainer.first,25)
   assert.ok(!partnerSources(c,id).remaining.some(m=>m.key===key))
  }
  assert.deepEqual(c.box.slice(1).map(m=>m.id).sort(),[1,4,7])
 }
})
test('Misty’s Squirtle reserves PC space only for a Pikachu journey. Other starters keep their original two gifts',()=>{
 for(const id of [25,1,4,7]){
  const c=eligible(id)
  visit(c,'cerulean')
  const q=contract(c,contextOf(catalogByKey.mentor1))
  const gift=id===25
  assert.equal(q.partner===7,gift)
  const full={...c,box:Array(collectionLimit).fill(c.box[0])}
  assert.equal(need(full,q),gift?boxFull:'')
  if(gift)assert.throws(()=>clear(full,'mentor1',{check:false}),/PC Storage is full/)
  const {r}=clear(c,'mentor1')
  assert.equal(r.arrivals.length,Number(gift))
  for(const key of ['starterA','starterB'])clear(c,key)
  assert.deepEqual(c.box.map(m=>m.id).sort((a,b)=>a-b),gift?[1,4,7,25]:[1,4,7])
 }
})

test('Oak teaches a native close attack to each starter. Iron Tail belongs to Pikachu and Eevee uses Tackle',()=>{
 for(const id of [1,4,7,25]){
  const c=fresh(id),ctx=contextOf(catalogByKey.duel),before=structuredClone(c)
  const b=encounter(c,ctx),[lead,rival]=b.units
  const key=id===25?'Iron Tail':'Tackle'
  assert.deepEqual(lead.moves,[key])
  assert.deepEqual(rival.moves,['Tackle'])
  assert.ok(species[id].learn.includes(key))
  assert.ok(b.desc.includes(key))
  assert.deepEqual(c,before)
  verify(c,b,ctx)
 }
})