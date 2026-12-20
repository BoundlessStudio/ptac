import {test} from 'node:test'
import assert from 'node:assert/strict'
import {encounterFor,aim} from './kanto-phase-field.mjs'
import {act,unit,projectImpact,occupant} from '../src/combat.js'
import {preview} from '../src/planning.js'
import {aimHUD} from '../src/tactical-ui.js'
import {moves} from '../src/rules.js'
import {dist,wet,near,valid} from '../src/boards.js'
import {phaseTiles,bosses} from '../src/kanto/legend-rules.js'

function resolve(b,phase){
 const u=b.units[0],v=unit(b,b.mark),t=b.tiles[v.i]
 const witness=b.units.find(x=>!x.reserve&&x!==u&&x!==v&&x.hp)
 assert.ok(witness)
 v.hp=Math.floor(v.max*(phase===1?.66:.33))+1
 assert.equal(v.phase,phase)
 for(const x of b.units)x.at=b.time+500
 witness.at=b.time+1;u.at=b.time;u.energy=u.cap;b.cur=u.uid;b.events=[]
 const before=structuredClone(b)
 const p=preview(b,u,moves.Swift,t)
 const copy=projectImpact(b,u,moves.Swift,t)
 assert.deepEqual(structuredClone(b),before)
 assert.ok(p?.phase)
 const event=p.phase,k=phase===1&&b.firstEdict||b.edict
 assert.equal(event.phase,phase+1);assert.equal(event.edict,k)
 assert.equal(event.name,bosses[k][1])
 assert.deepEqual(phaseTiles(b,v,k,phase===2).map(s=>s.i),event.cells)
 const html=aimHUD({b,skill:moves.Swift,points:new Map([[v.uid,v.i]]),optionsInRange:[v],target:v.i},t,p)
 assert.ok(html.includes(event.warning),html.slice(-700))
 if(k==='storm'){
  assert.ok(p.risks.length>0)
  assert.match(html,/Crosswind · /)
  assert.doesNotMatch(html,/Friendly fire · /)
  for(const uid of p.risks){
   const row=p.rows.find(r=>r.uid===uid)
   assert.equal(row.hazard,'Crosswind')
   assert.ok(row.notes.includes('Crosswind −10 HP'))
  }
 }
 assert.ok(act(b,moves.Swift,t.i))
 assert.equal(b.cur,witness.uid)
 assert.deepEqual(b.events.find(e=>e.phase===phase+1),event)
 assert.deepEqual(b.tiles,copy.tiles)
 assert.ok(b.log.includes(event.warning))
 assert.equal(b.weather,p.weather||before.weather)
 assert.equal(b.night,copy.night)
 assert.equal(v.hp,unit(copy,v.uid).hp)
 assert.equal(v.phase,phase+1)
 return {before,p,k,cells:event.cells}
}
for(const id of [144,145,146,150,151])for(const side of ['a','b']){
 test('Legend '+id+side+' · both previews show the real arena changes on the original field',()=>{
  const b=encounterFor(id,side)
  aim(b)
  const v=unit(b,b.mark),origin=b.tiles[v.i]
  for(const phase of [1,2]){
   const {before,p,k,cells}=resolve(b,phase)
   assert.ok(cells.length>0)
   assert.equal(new Set(cells).size,cells.length)
   for(const i of cells){
    const s=b.tiles[i],old=before.tiles[i]
    if(!['storm','echo'].includes(k))assert.notDeepEqual(s,old)
    if(!['current','storm','echo'].includes(k)&&!wet(old))assert.ok((phase===1?[1]:[2,3]).includes(dist(origin,s)))
    if(k==='current'){
     assert.ok(!wet(old)&&wet(s))
     assert.ok(p.changes.flood.includes(i))
    }
    if(k==='seed'){
     assert.equal(s.prop,'vines');assert.ok(p.changes.vines.includes(i));assert.ok(!occupant(b,s))
    }
    if(k==='frost'||k==='tide'&&phase===2){
     assert.notEqual(old.kind,'ice');assert.equal(s.kind,'ice');assert.ok(p.changes.freeze.includes(i))
    }
    if(k==='flare'||k==='ash'||k==='mirror'&&phase===2)assert.equal(s.burn,3)
    if(k==='quake')assert.ok(wet(s)||s.h<old.h||old.prop&&!s.prop)
   }
   if(k==='storm'){
    assert.equal(cells.length,26)
    for(const i of cells){
     const {x,z}=b.tiles[i]
     assert.equal(Math.min(x,z,b.w-x-1,b.h-z-1),1)
    }
   }
   if(k==='echo')assert.notEqual(before.night,b.night)
   assert.equal(v.i,origin.i)
  }
 })
}

test('An exhausted surface still gives an honest preview and resolves the weather',()=>{
 for(const [id,side,phase,kind] of [[144,'b',1,'ice'],[144,'b',2,'ice'],[145,'a',1,'water'],[145,'a',2,'water'],[146,'b',2,'water'],[150,'b',2,'water'],[151,'a',1,'water']]){
  const b=encounterFor(id,side),v=unit(b,b.mark)
  for(const t of b.tiles)if(!['void','bridge','wood'].includes(t.kind)){
   t.kind=kind
   if(kind==='ice'){t.ice=3;t.thaw='water'}
  }
  v.phase=phase
  aim(b)
  const {p,cells}=resolve(b,phase)
  assert.deepEqual(cells,[])
  assert.match(p.phase.warning,/no eligible tiles\./)
  assert.equal(b.weather,id===144?'Snow':id===145?'Thunder':id===146?'Sandstorm':id===150?'Sun':'Clear')
 }
})

test('The first circuit takes the lowest dry tiles even when the bottom level is wet or absent',()=>{
 const b=encounterFor(145,'b'),v=unit(b,b.mark)
 for(const t of b.tiles)if(valid(t)){
  t.h=2
  if(t.kind==='ice')t.kind='stone'
 }
 const ring=b.tiles.filter(t=>valid(t)&&!['bridge','wood'].includes(t.kind)&&t.i!==b.goal)
 const [wetTile,iceTile,next]=ring
 wetTile.kind='water';wetTile.h=0
 iceTile.h=next.h=1;iceTile.kind='ice';iceTile.thaw='water';iceTile.ice=2;next.kind='grass'
 assert.equal(phaseTiles(b,v,'current',false).length,1)
 assert.deepEqual(phaseTiles(b,v,'current',true).map(t=>t.i),[iceTile.i,next.i])
 v.phase=1;aim(b)
 const {cells,p}=resolve(b,1)
 assert.ok(cells.every(i=>[iceTile.i,next.i].includes(i)))
 assert.ok(cells.every(i=>wet(b.tiles[i])))
 assert.ok(!p.phase.warning.includes('no eligible'))
})

test('Stationary and displaced Mew leave exits free, skip occupied squares and never overwrite terrain',()=>{
 const b=encounterFor(151,'a'),v=unit(b,b.mark)
 const first=phaseTiles(b,v,'seed',false)
 assert.ok(first.length)
 for(const t of near(b,b.tiles[v.i]))t.prop='tree'
 assert.deepEqual(phaseTiles(b,v,'seed',false),[])
 const point=b.tiles.find(t=>valid(t)&&!occupant(b,t)&&dist(t,b.tiles[v.i])>3&&near(b,t).filter(t=>valid(t)&&!occupant(b,t)&&!wet(t)).length>=3)
 v.i=point.i
 const options=phaseTiles(b,v,'seed',false)
 assert.ok(options.length>0)
 assert.ok(options.every(t=>dist(t,point)===1&&valid(t)&&!occupant(b,t)))
 for(const t of near(b,point))if(t.i!==options[0].i)t.prop='rock'
 assert.deepEqual(phaseTiles(b,v,'seed',false),[])
})

test('A moved boss uses its current square. The ring skips the interior, the goal, voids and bridges',()=>{
 for(const id of [144,145,146,150,151]){
  const b=encounterFor(id,'a'),v=unit(b,b.mark)
  const old=b.tiles[v.i]
  v.i=b.tiles.find(t=>valid(t)&&!occupant(b,t)&&dist(t,old)>3&&near(b,t).filter(valid).length>=2).i
  aim(b)
  v.phase=2
  const {cells,k,before}=resolve(b,2)
  for(const i of cells){
   const s=before.tiles[i]
   assert.ok(!['void','bridge','wood'].includes(s.kind)&&i!==b.goal)
   if(k!=='current'&&!wet(s))assert.ok([2,3].includes(dist(s,b.tiles[v.i])))
  }
 }
})
