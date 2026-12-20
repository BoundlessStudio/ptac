import test from 'node:test'
import assert from 'node:assert/strict'
import {act,alive,targets,unit,where,forecast} from '../src/combat.js'
import {moves} from '../src/rules.js'
import {currentStages} from '../src/battle-stats.js'
import {preview,needsWarning} from '../src/planning.js'
import {plainFight} from './combat-fixture.mjs'
import {aim,encounterFor} from './kanto-phase-field.mjs'

const both={attack:6,defense:-4,spAttack:1,spDefense:-2,speed:-3}
const smog=moves['Clear Smog'],haze=moves.Haze

test('Haze resets only combatants on the field, bypasses protection, and keeps weather, ailments, gear and cover intact',()=>{
 const {b,u,v,g,w,observer,y}=plainFight({fieldLimit:2,weather:'Rain'})
 g.at=1;u.moves=['Haze']
 for(const member of alive(b))member.stages={...both}
 g.stages={defense:-1,speed:-3}
 v.status={paralysis:2,protect:1,burn:3,reflect:3}
 g.held='Lum Berry';g.decoy=15;w.passive='Clear Body'
 b.tiles[20].kind='ice';b.tiles[20].ice=3
 b.tiles[6].prop='tree'
 // Sentinels also catch accidental iteration over the whole team.
 observer.stages={attack:-3};y.stages={speed:1}
 const before=structuredClone(b)
 assert.deepEqual(targets(b,u,haze).map(t=>t.i),[u.i])
 const p=preview(b,u,haze,where(b,u))
 assert.deepEqual(b,before)
 assert.ok(needsWarning(p))
 assert.deepEqual(p.risks,[u.uid])
 assert.deepEqual(p.rows.map(r=>r.uid),[u.uid,g.uid,v.uid,w.uid])
 for(const row of p.rows){
  assert.ok(!row.immune)
  assert.equal(row.delta,0)
  const source=unit(b,row.uid)
  assert.equal(row.stats.length,Object.keys(source.stages).length)
  for(const q of row.stats)assert.deepEqual([q.prior,q.stage,q.value],[source.stages[q.key],0,source===v&&q.key==='speed'?48:source[q.key]])
 }
 assert.ok(act(b,haze,u.i))
 assert.deepEqual([u.energy,b.seed,b.weather],[u.cap-2,before.seed,'Rain'])
 assert.deepEqual(b.tiles,before.tiles)
 assert.deepEqual(v.status,unit(before,v.uid).status)
 assert.equal(g.held,'Lum Berry')
 assert.equal(g.decoy,15)
 for(const a of alive(b)){
  assert.equal(a.stages,undefined)
  assert.ok(b.log.some(s=>s.includes('Haze cleared '+a.name)&&s.includes(currentStages(unit(before,a.uid)))))
 }
 assert.deepEqual(observer.stages,{attack:-3});assert.deepEqual(y.stages,{speed:1})
})

test('A neutral Haze wastes a turn without a false warning. Losing only drops is safe, losing a partner boost warns',()=>{
 for(const setup of [{},{attack:-4},{speed:2}]){
  const {b,u,g,observer}=plainFight()
  u.moves=['Haze'];observer.at=1
  if(Object.keys(setup).length)g.stages=setup
  const p=preview(b,u,haze,where(b,u))
  assert.equal(needsWarning(p),!!setup.speed)
  assert.deepEqual(p.risks,setup.speed?[g.uid]:[])
  assert.ok(act(b,haze,u.i))
  assert.equal(u.energy,u.cap-2)
  assert.equal(g.stages,undefined)
  assert.equal(b.log.includes('No stat stages to clear.'),!Object.keys(setup).length)
 }
})

test('Clear Smog uses pre-hit defenses, needs a hit on the target itself, never resets a neighbour or leaves a poison cloud',()=>{
 for(const mode of ['immune','guard','sub','shield','normal','protected','clearBody','friendly','empty','neutral','focus']){
  const {b,u,v,w,g,observer}=plainFight()
  u.moves=[smog.name];observer.at=2
  const target=mode==='friendly'?g:v
  for(const partner of [u,target,w])partner.stages={...both}
  target.status.poison=3
  if(mode==='immune')target.types=['Steel']
  if(mode==='guard')target.status.guard=2
  if(mode==='sub')target.decoy=2
  if(mode==='shield')target.passive='Shield Dust'
  if(mode==='protected')target.status.protect=1
  if(mode==='clearBody')target.passive='Clear Body'
  if(mode==='neutral')delete target.stages
  if(mode==='focus'){target.hp=target.max=10;target.held='Focus Sash'}
  const tile=mode==='empty'?b.tiles[59]:where(b,target),prior=structuredClone(b)
  const damage=forecast(b,u,smog,target).power
  const p=preview(b,u,smog,tile)
  const row=p.rows.find(q=>q.uid===target.uid)
  const connects=!['immune','protected','empty','sub'].includes(mode)
  assert.deepEqual(b,prior)
  assert.equal(needsWarning(p),mode==='friendly',mode)
  assert.equal(row?.stats?.length||0,connects&&mode!=='neutral'?5:0,mode)
  if(mode==='normal')assert.deepEqual([row.offense,row.defense],[63,12])
  assert.ok(act(b,smog,tile.i))
  assert.equal(target.max-target.hp,connects?damage:0,mode)
  assert.equal(target.max-target.hp,-(row?.delta||0)||0,mode)
  assert.deepEqual(target.stages,connects?undefined:both,mode)
  assert.deepEqual(u.stages,both);assert.deepEqual(w.stages,both)
  assert.equal(target.status.poison,3)
  assert.equal(tile.cloud,0)
  if(mode==='focus')assert.deepEqual([target.hp,target.held],[1,''])
  if(mode==='sub')assert.equal(target.decoy,undefined)
 }
})

test('Blocked changes, genuine reductions, Competitive and Lightning Rod respect stage limits',()=>{
 for(const [ability,name,stages,result] of [
  ['Competitive','Growl',{attack:-5,spAttack:5},{attack:-6,spAttack:6}],
  ['Competitive','Growl',{attack:-6},{attack:-6}],
  ['Competitive','Growl',{attack:2,spAttack:-3},{attack:1,spAttack:-1}],
  ['Lightning Rod','Thunderbolt',{spAttack:-1},undefined],
  ['Lightning Rod','Thunderbolt',{spAttack:6},{spAttack:6}],
  ['Clear Body','String Shot',{speed:2},{speed:2}],
  ['Hyper Cutter','Charm',{attack:1},{attack:1}],
  ['Shield Dust','Chilling Water',{attack:2},{attack:2}],
  ['Shield Dust','Growl',{attack:2},{attack:1}]]){
  const {b,u,v,observer}=plainFight()
  u.moves=[name];observer.at=1;v.passive=ability;v.stages=stages
  const row=preview(b,u,moves[name],where(b,v)).rows.find(q=>q.uid===v.uid)
  assert.ok(act(b,moves[name],v.i))
  assert.deepEqual(v.stages,result,name)
  for(const stat of row.stats||[])assert.equal(stat.stage,result?.[stat.key]||0)
  if(ability==='Lightning Rod')assert.equal(v.max,v.hp)
 }
})

test('Legendary phases add one Attack and Sp. Atk stage. A reset never rewinds an arena phase or reruns the weather change',()=>{
 for(const id of [144,145,146,150,151])for(const version of ['a','b']){
  const b=encounterFor(id,version),u=b.units[0],v=unit(b,b.mark)
  const other=alive(b).find(a=>a!==u&&a!==v)
  const ready=()=>{
   for(const a of alive(b))a.at=b.time+500
   other.at=b.time+1;u.at=b.time;u.energy=u.cap;b.cur=u.uid;b.events=[]
  }
  aim(b);ready()
  v.hp=Math.floor(v.max*.66)+1
  v.stages={attack:1,spAttack:-1}
  assert.ok(act(b,moves.Swift,v.i))
  assert.deepEqual([v.phase,v.stages.attack,v.stages.spAttack],[2,2,undefined])
  const weather=b.weather,tiles=structuredClone(b.tiles)
  ready();u.moves=['Haze']
  const p=preview(b,u,haze,where(b,u))
  assert.ok(!p.phase)
  assert.ok(act(b,haze,u.i))
  assert.equal(v.stages,undefined)
  assert.equal(v.phase,2)
  assert.equal(b.weather,weather)
  assert.deepEqual(b.tiles,tiles)
  aim(b);ready()
  v.hp=Math.floor(v.max*.33)+1
  assert.ok(act(b,moves.Swift,v.i))
  assert.deepEqual([v.phase,v.stages.attack,v.stages.spAttack],[3,1,1])
 }
})
