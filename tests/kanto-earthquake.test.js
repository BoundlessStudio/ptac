import {test} from 'node:test'
import assert from 'node:assert/strict'
import {field} from './combat-fixture.mjs'
import {plan} from '../src/ai.js'
import {strictAction} from './battle-runner.mjs'
import {act,area,affected,forecast,targets,validTarget} from '../src/combat.js'
import {moves} from '../src/rules.js'
import {moveNote} from '../src/move-guide.js'
import {preview} from '../src/planning.js'

const quake=moves.Earthquake
function setup(ally=25,enemy=133,level=15){
 const f=field({team:[76,ally],enemy:[enemy,7],level})
 const {u,g,v,w}=f
 u.i=38;g.i=27;v.i=40;w.i=41
 u.moves=[quake.name];u.energy=u.cap=8
 return f
}
test('Earthquake keeps its full terrain burst but never hits its caster on any of the twelve legal flat aims',()=>{
 for(const level of [5,15,50]){
  const {u,b}=setup(25,133,level)
  const aims=targets(b,u,quake)
  assert.equal(aims.length,12)
  for(const goal of aims){
   const f=setup(25,133,level),t=f.b.tiles[goal.i]
   const old=structuredClone(f.b),hp=f.u.hp
   const cells=area(f.b,f.u,quake,t)
   assert.ok(cells.includes(f.b.tiles[f.u.i]))
   assert.equal(cells.length,t.i===16?12:13) // Aim 16 reaches the north edge.
   assert.ok(!affected(f.b,f.u,quake,t).includes(f.u))
   assert.equal(forecast(f.b,{...f.u},quake,f.u).power,0)
   const report=preview(f.b,f.u,quake,t)
   assert.deepEqual(report.cells,cells.map(c=>c.i))
   assert.ok(!report.risks.includes(f.u.uid))
   assert.ok(!report.rows.some(r=>r.uid===f.u.uid&&r.delta<0))
   assert.deepEqual(f.b,old)
   assert.ok(act(f.b,quake,t.i))
   assert.equal(f.u.hp,hp)
   for(const row of report.rows)assert.equal(f.b.units.find(v=>v.uid===row.uid).hp,row.hp)
  }
 }
 assert.match(moveNote(quake,5),/user.*grounded.*allies.*cover/)
})
test('Shared damage and warning calculations account for allies, height, grounded opponents, immunity and broken cover',()=>{
 for(const who of [25,16])for(const foe of [133,16,109])for(const high of [false,true]){
  const {u,b,v,g,w}=setup(who,foe)
  b.tiles[28].prop='rock'
  if(high)b.tiles[u.i].h=2
  const t=b.tiles[39]
  assert.ok(validTarget(b,u,quake,t))
  const p=preview(b,u,quake,t)
  assert.deepEqual(p.risks,who===25?[g.uid]:[])
  assert.ok(p.changes.break.includes(28))
  const before=[u,g,v,w].map(x=>x.hp)
  assert.ok(act(b,quake,t.i))
  assert.equal(b.tiles[28].prop,'')
  assert.equal(u.hp,before[0])
  for(const [index,target] of [g,v,w].entries()){
   const row=p.rows.find(r=>r.uid===target.uid)
   assert.ok(row)
   const immune=[16,109].includes(target.id)
   assert.equal(row.immune,immune)
   assert.equal(row.friendly,target===g&&!immune)
   assert.equal(target.hp,row.hp)
   assert.equal(target.hp<before[index+1],!immune)
  }
 }
})
test('Earthquake is safe from a new origin and the AI takes a legal, friendly-fire-free aim at each difficulty',()=>{
 for(const difficulty of ['Relaxed','Standard','Expert']){
  const {u,g,b,v,w}=setup()
  b.difficulty=difficulty
  const a=plan(b)
  assert.equal(a.m.name,quake.name)
  const hits=affected(b,u,quake,b.tiles[a.target],b.tiles[a.i])
  assert.deepEqual(hits,[v,w])
  const before=[u.hp,g.hp]
  strictAction(b,a)
  assert.deepEqual([u.hp,g.hp],before)
  assert.ok(v.hp<v.max&&w.hp<w.max)
 }
})
test('The exception belongs to the move and user only. A second Golem and other area moves keep their usual interactions',()=>{
 const {b,u,g}=setup(76)
 const t=b.tiles[39]
 assert.ok(affected(b,u,quake,t).includes(g))
 assert.ok(forecast(b,u,quake,g).power>0)
 for(const skill of [moves.Blizzard,moves.Surf]){
  assert.ok(affected(b,u,skill,t).includes(u))
  assert.ok(forecast(b,u,skill,u).power>0)
 }
 assert.ok(!affected(b,u,moves.Dig,t).includes(u))
})
