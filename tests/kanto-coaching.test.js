import assert from 'node:assert/strict'
import test from 'node:test'
import {encounter,settle,healAtCentre} from '../src/campaign.js'
import {catalogByKey,contextOf} from '../src/story.js'
import {createMon,getLearn} from '../src/roster.js'
import {availablePool} from '../src/kanto/populations.js'
import {landmarks} from '../src/kanto/atlas.js'
import {trailTo} from '../src/kanto/travel.js'
import {counterOption,gymAdvice,gymGuide,rematchTip} from '../src/matchup-ui.js'
import {collectionLimit} from '../src/capacity.js'
import {gymLesson} from '../src/move-reminder.js'
import {viridian,visit,verify,clear,rocketRoute} from './kanto-path.mjs'
import {withParty} from './kanto-fixtures.mjs'

function setup(first,coach){
 const c=withParty(viridian(first,501),[first,16,69],7)
 c.cityStep=5
 if(coach===7){
  for(const i of [0,1,2,3,4,5,6]){
   clear(c,'coach'+i)
   clear(c,'gym'+i)
  }
  for(const key of rocketRoute)clear(c,key)
 }
 const q=catalogByKey['coach'+coach]
 visit(c,q.place)
 healAtCentre(c)
 const ctx=contextOf(q),b=encounter(c,ctx)
 return {c,b,q,ctx}
}
test('All eight Gym trainers offer a reachable recovery route without receiving Leader bonuses',()=>{
 for(let i=0;i<8;i++){
  const {c,b,q,ctx}=setup(1,i)
  assert.equal(b.gym,false)
  assert.equal(b.level,i===7?41:6)
  assert.equal(gymLesson(q),i,q.key+' missing the lesson')
  assert.equal(gymLesson(catalogByKey['gym'+i]),i)
  assert.equal(gymLesson(catalogByKey['rematch'+i]),i)
  assert.equal(gymLesson(catalogByKey.gate),undefined)
  assert.ok(b.units.filter(u=>u.side).every(u=>!u.held))
  verify(c,b,ctx)
  for(const p of c.box)p.condition=0
  const before=structuredClone([c,b])
  const choice=counterOption(c,b)
  assert.ok(choice?.id,q.key+' did not suggest a trail')
  const {place,id,move}=choice
  assert.ok(availablePool(c,landmarks[place]).includes(id))
  assert.ok(!trailTo(c,place).blocked)
  assert.ok(getLearn({id,level:5}).includes(move))
  assert.match(rematchTip(c,b),/Pokédex/)
  assert.deepEqual([c,b],before)
  for(const change of [{mode:'Expedition'},{mode:'Skirmish'},{mode:'Request'},{place:'indigo'},{objective:'escape'},{label:'Custom duel'},{id:0}]){
   assert.equal(counterOption(c,{...b,...change}),undefined)
  }
 }
})
test('Cinnabar and Vermilion teach the tactic before the Leader. A real partner in storage takes priority over a hunt',()=>{
 for(const [gym,id,place,name,move] of [[6,54,'cerulean','Psyduck','Rain Dance'],[2,50,'diglett','Diglett','Mud Shot']]){
  const {c,b}=setup(1,gym)
  assert.match(gymAdvice(c,gym),new RegExp(name))
  assert.ok(getLearn({id,level:5}).includes(move))
  const o=counterOption(c,b)
  assert.ok(o)
  assert.equal(o.id,id)
  assert.equal(o.place,place)
  assert.match(rematchTip(c,b),gym===6?/Psyduck.*Rain Dance.*Fire/:/Diglett is immune to Electric moves/)
  const index=c.box.length
  c.box.push(createMon(id,7))
  c.box[index].moves=[o.move,...getLearn(c.box[index]).filter(k=>k!==o.move).slice(0,3)]
  if(gym===6)assert.match(gymAdvice(c,gym),/Psyduck in your PC.*Rain Dance/)
  assert.equal(counterOption(c,b)?.index,index)
  assert.match(rematchTip(c,b),/in your PC/)
  c.box[index].condition=0
  assert.equal(counterOption(c,b)?.id,id)
 }
})
test('A Cinnabar training loss brings a small team home and keeps the free weather lesson available',()=>{
 const {c,b,ctx}=setup(7,6)
 const {coins,day,order}=structuredClone(c)
 b.end='loss'
 settle(c,b,ctx)
 verify(c,b,ctx)
 assert.equal(c.day,day+1)
 assert.equal(c.coins,coins-Math.floor(coins/10))
 assert.deepEqual(c.order,order)
 assert.equal(c.place,c.lastCenter)
 assert.equal(c.badges.length,0)
 assert.ok(!c.done.includes(catalogByKey.coach6.n))
 assert.match(rematchTip(c,b),/free Move Reminder.*Squirtle Rain Dance/)
})

test('Blaine’s weather advice still opens a trail when Bulldoze already covers every lead',()=>{
 const {c}=setup(1,6)
 clear(c,'coach6')
 const tank=createMon(143,35)
 tank.moves=['Bulldoze']
 c.order.unshift(c.box.push(tank)-1)
 c.trail=50
 const b=encounter(c,contextOf(catalogByKey.gym6))
 b.end='loss'
 const before=structuredClone([c,b])
 assert.equal(counterOption(c,b),undefined)
 assert.deepEqual(gymGuide(c,6).trail,{id:54,name:'Psyduck',place:'cerulean'})
 const tip=rematchTip(c,b)
 assert.match(tip,/Bulldoze.*every opponent.*Track Psyduck in Cerulean City/)
 assert.match(tip,/data-act="findCounter".*Pokédex · Psyduck/)
 assert.deepEqual([c,b],before)
 for(const unavailable of [{league:{}},{box:[...c.box,createMon(54,3)]},{box:[...c.box,...Array(collectionLimit-c.box.length).fill(tank)]}]){
  const other={...c,...unavailable}
  assert.equal(gymGuide(other,6).trail,undefined)
  assert.doesNotMatch(rematchTip(other,b),/Track Psyduck|Pokédex · Psyduck/)
 }
})

test('Cinnabar explains how to train an existing Psyduck and when to attack through Sunny Day',async()=>{
 const {readFileSync}=await import('node:fs')
 const {restoreSave}=await import('../src/saves.js')
 const {gymBoard}=await import('../src/kanto/gym-ui.js')
 const {rainLevel}=await import('../src/rain-advice.js')
 const {auto}=await import('../src/ai.js')
 // Earned from the full opening and campaign outings in kanto-cinnabar,
 // seeds 7583 and 9097. Each originally lost eight consecutive retries.
 for(const [partner,key] of [['psyduck','coach6'],['squirtle','gym6']]){
  const raw=JSON.parse(readFileSync(new URL('./fixtures/cinnabar-'+partner+'.json',import.meta.url)))
  const {c}=restoreSave(raw)
  const ctx=contextOf(catalogByKey[key]),b=encounter(c,ctx,'Standard')
  for(let i=0;i<300&&!b.end;i++)auto(b)
  assert.equal(b.end,'loss')
  settle(c,b,ctx)
  verify(c,b,ctx)
  const snapshot=JSON.stringify({b,c})
  const line=rematchTip(c,b)
  assert.equal(JSON.stringify({b,c}),snapshot)
  if(partner==='squirtle'){
   assert.match(line,/Vulpix.*Sunny Day.*half HP.*strong hit/)
   for(const v of b.units)v.moves=v.moves.filter(move=>move!=='Sunny Day')
   assert.doesNotMatch(rematchTip(c,b),/Sunny Day/)
   continue
  }
  const i=c.box.findIndex(m=>m.id===54)
  assert.equal(rainLevel,5)
  assert.equal(c.box[i].level,3)
  assert.match(line,/Psyduck learns Rain Dance at Lv\. 5.*reserve earns EXP/)
  assert.doesNotMatch(line,/Track Psyduck|findCounter/)
  assert.match(gymBoard(c),/Train your Psyduck to Lv\. 5/)
  for(let level=1;level<rainLevel;level++){
   c.box[i].level=level
   assert.ok(!getLearn(c.box[i]).includes('Rain Dance'))
   assert.doesNotMatch(gymAdvice(c,6),/in Cerulean|Track Psyduck/)
  }
  c.order=c.order.filter(j=>j!==i)
  assert.match(gymAdvice(c,6),/Bring Psyduck in your PC.*Rain Dance at Lv\. 5/)
  assert.doesNotMatch(rematchTip(c,b),/Track Psyduck|Pokédex · Psyduck/)
  c.box[i].level=rainLevel
  assert.ok(getLearn(c.box[i]).includes('Rain Dance'))
  assert.match(gymBoard(c),/PC can use Rain Dance/)
  c.box[i].condition=0
  assert.match(gymBoard(c),/Heal your Psyduck/)
  assert.match(gymAdvice(c,6),/Heal Psyduck in your PC/)
  healAtCentre(c)
  c.order.push(i)
  assert.match(gymBoard(c),/Use Rain Dance to weaken Fire/)
  assert.match(gymAdvice(c,6),/free Move Reminder.*Psyduck Rain Dance/)
 }
})
