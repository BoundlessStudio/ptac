import assert from 'node:assert/strict'
import test from 'node:test'
import {canCompare,planPositions,comparePositions} from '../src/positions.js'
import {active,unit,actions,move,itemMove,validTarget,footprint,act,wait} from '../src/combat.js'
import {preview,needsWarning} from '../src/planning.js'
import {moves,balls} from '../src/rules.js'
import {at} from '../src/boards.js'
import {battlefield} from './field-fixture.mjs'

function checkPlan(b,m,passenger=null){
 const before=structuredClone(b)
 const plan=planPositions(b,m,passenger)
 assert.ok(plan?.tiles.size,m.name+' has no options')
 const key=plan.picks.at(-1)
 const target=key?comparePositions(plan,key.uid):comparePositions(plan,null,[...plan.tiles.keys()].at(-1))
 assert.ok(target?.featured.length,m.name+' has no projections')
 assert.ok(target.featured.length<=3)
 for(const c of target.featured){
  const f=structuredClone(b),u=active(f)
  if(c.i!==u.i)assert.ok(move(f,c.i))
  assert.equal(u.i,c.i)
  assert.ok(validTarget(f,u,m,f.tiles[c.aim]),m.name)
  assert.deepEqual(c.impact,preview(f,u,m,f.tiles[c.aim],passenger),m.name+' at '+c.i)
  if(key&&m.effect==='wish')assert.equal(c.impact.wish.i,key.i)
  else if(key)assert.ok(c.impact.rows.some(r=>r.uid===key.uid),m.name+' missed '+key.name)
  assert.ok(c.threats.every(id=>unit(f,id).side!==u.side))
  assert.equal(c.threats.length,new Set(c.threats).size)
 }
 assert.deepEqual(before,b,'a comparison must never change the battle')
 return {target,plan}
}

test('plan → walk → real aim agrees for every comparable skill, including ally, ring, area and contact moves',()=>{
 let checked=0
 for(const m of Object.values(moves)){
  const {b,a,g}=battlefield()
  a.moves=[m.name,'Tackle'];a.energy=a.cap=9;a.steps=3
  g.hp-=17;g.i=at(b,2,3).i
  if(!canCompare(b,a,m)){assert.ok(!m.r&&m.shape!=='ring',m.name);continue}
  assert.ok(actions(a).includes(m))
  checkPlan(b,m)
  checked++
 }
 console.log('Compared',checked,'of',Object.keys(moves).length,'skills. The others target the caster’s own tile.')
 assert.ok(checked===Object.values(moves).filter(m=>m.r||m.shape==='ring').length)
})

test('a selected Ferry passenger must still be adjacent from the new position',()=>{
 const {b,a,g,v}=battlefield({team:[131,4,25],enemy:[20]})
 g.i=at(b,2,3).i;v.i=at(b,3,2).i
 a.moves=['Ferry'];a.energy=6
 assert.notEqual(g.uid,v.uid)
 const {plan,target}=checkPlan(b,moves.Ferry,v.uid)
 for(const c of target.byCell.values()){
  assert.ok(c.impact.rows.some(r=>r.uid===v.uid&&r.landing!=null))
  assert.ok(!c.impact.rows.some(r=>r.uid===g.uid))
 }
 assert.equal(plan.passenger,v.uid)
})
test('captures only forecast odds and items, a revival and Onix use legal landing cells',()=>{
 const {b,a,g,v}=battlefield({team:[95,4],enemy:[20]})
 assert.equal(footprint(b,a).length,1)
 g.i=at(b,1,2).i;g.hp-=27
 v.wild=true
 for(const item of ['Potion','Revive',balls[0]]){
  b.bag[item]=2
  if(item==='Revive')g.hp=0
  const {target}=checkPlan(b,itemMove(item))
  if(item===balls[0])assert.ok(target.featured.every(c=>c.row.chance!=null&&c.row.ko==null))
 }
 a.moves=['Tackle'];checkPlan(b,moves.Tackle)
})
test('exclude lethal terrain and a final alarm, and keep encounter rolls and undo untouched',()=>{
 const {b,a,v}=battlefield({objective:'sneak'})
 a.moves=['Thunder Shock'];a.hp=1;b.progress=2
 a.i=at(b,3,1).i;v.i=at(b,5,3).i
 Object.assign(v,{dir:2})
 const watched=at(b,3,3),fire=at(b,2,1)
 fire.burn=2
 const plan=planPositions(b,moves['Thunder Shock'])
 for(const origins of plan.tiles.values()){
  assert.ok(!origins.has(fire.i)&&!origins.has(watched.i))
 }
 assert.equal(b.progress,2);assert.equal(a.hp,1);assert.ok(!a.undo)
 assert.ok(move(b,at(b,3,0).i))
 assert.equal(canCompare(b,a,moves['Thunder Shock']),false)
})
test('an instant flinch silences a sentry before the alarm, while a charge or wait leaves the user exposed',()=>{
 for(const name of ['Bite','Thunder Wave','Sky Attack','wait']){
  const {b,a,v}=battlefield({team:[25],enemy:[20],objective:'sneak'})
  const foe=b.units[1]
  foe.i=at(b,3,2).i;foe.dir=2
  a.moves=[name];a.energy=6;b.progress=2
  if(name==='wait')wait(b,false)
  else{
   const p=preview(b,a,moves[name],b.tiles[foe.i])
   assert.equal(needsWarning(p),name!=='Bite')
   assert.ok(act(b,moves[name],foe.i))
  }
  if(name==='Bite'){assert.ok(!b.end);assert.equal(b.progress,2)}
  else assert.equal(b.end,'loss')
 }
})
