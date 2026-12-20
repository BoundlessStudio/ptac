import test from 'node:test'
import assert from 'node:assert/strict'
import {createMon,trainerGear,derive,ids,species} from '../src/roster.js'
import {itemPlan,inactiveGear,applyItemPlan} from '../src/bag.js'
import {reviewMoves} from '../src/move-guide.js'
import {moves} from '../src/rules.js'

test('Trainer gear can help the chosen attacks or boost an unevolved partner at every level',()=>{
 for(const id of ids)for(let level=1;level<=55;level++){
  const m=createMon(id,level,12)
  for(const key of ['Eviolite','Muscle Band','Wise Glasses','Choice Scarf','Leftovers']){
   const item=trainerGear(m,key)
   assert.equal(inactiveGear(m,item),'')
   if(item==='Eviolite')assert.ok(species[id].evolutions.length)
   if(item==='Muscle Band'||item==='Wise Glasses'){
    const category=item==='Muscle Band'?'Physical':'Special'
    assert.ok(m.moves.some(k=>moves[k].category===category&&moves[k].p))
   }
   if(key==='Choice Scarf'||key==='Leftovers')assert.equal(item,key)
  }
  assert.equal(m.held,'')
 }
})

test('An inactive held item explains how to use its bonus without blocking storage or changing other gear',()=>{
 for(const [id,item,kit,warning] of [
  [20,'Eviolite',['Bite'],/can still evolve/],
  [25,'Assault Vest',['Thunder Wave','Thunderbolt'],/only damaging/],
  [20,'Wise Glasses',['Bite'],/special attacks/],
  [25,'Muscle Band',['Thunderbolt'],/physical attacks/]
 ]){
  const m={...createMon(id,40),moves:kit,held:'Leftovers'}
  const c={box:[m],bag:{[item]:1}},before=structuredClone(c)
  assert.match(itemPlan(c,0,item,'give').summary,warning)
  assert.deepEqual(c,before)
  assert.ok(applyItemPlan(c,0,item,'give'))
  assert.equal(m.held,item)
  assert.equal(c.bag.Leftovers,1)
  assert.equal(c.bag[item],0)
  assert.match(inactiveGear(m),warning)
 }
 const pika={...createMon(25,23),moves:['Thunderbolt'],held:'Eviolite'}
 assert.equal(inactiveGear(pika),'')
 assert.ok(derive(pika).defense>derive({...pika,held:''}).defense)
 assert.equal(inactiveGear(pika,'Wise Glasses'),'')
 assert.equal(inactiveGear(pika,'Assault Vest'),'')
 assert.equal(inactiveGear(createMon(132,25),'Muscle Band'),'')
})

test('Assault Vest identifies every healing move and previews the exact stat change either way',()=>{
 const recovery=Object.keys(moves).filter(k=>moves[k].p<0)
 assert.equal(recovery.length,6)
 for(const k of recovery){
  const id=ids.find(i=>species[i].learn.includes(k)&&species[i].learn.filter(s=>moves[s].p>0).length>=4)
  assert.ok(id,k)
  const m=createMon(id,45)
  m.held='Assault Vest'
  m.moves=species[id].learn.filter(s=>moves[s].p>0).slice(0,4)
  const prior=structuredClone(m)
  const next={...m,moves:[k,...m.moves.slice(1)]}
  const high=derive(m).spDefense,low=derive(next).spDefense
  assert.ok(high>low)
  assert.equal(inactiveGear(m),'')
  assert.match(inactiveGear(next),/only damaging/)
  assert.ok(reviewMoves(m,k,0).includes('Assault Vest inactive · Sp. Def '+high+' → '+low))
  assert.ok(reviewMoves(next,m.moves[0],0).includes('Assault Vest active · Sp. Def '+low+' → '+high))
  assert.ok(!reviewMoves(next,m.moves[0],2).includes('Assault Vest active'))
  assert.deepEqual(m,prior)
 }
})
