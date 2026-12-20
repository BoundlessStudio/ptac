import test from 'node:test'
import assert from 'node:assert/strict'
import {field} from './combat-fixture.mjs'
import {fieldParty} from './kanto-fixtures.mjs'
import {adviceFor} from '../src/kanto/advice.js'
import {transform} from '../src/transform.js'
import {battleStat} from '../src/battle-stats.js'
import {act,actions,effectiveness,validTarget} from '../src/combat.js'
import {ids,createMon} from '../src/roster.js'
import {modelId} from '../src/forms.js'
import {readMoves} from '../src/move-reading.js'

const c=fieldParty(48)
const advice=({b,u},topic='Types',id)=>adviceFor(c,topic,{b,actor:u,id})
test('Oak explains Seismic Toss as level-based in battle and in the Pokédex, with no type bonus or Attack comparison',()=>{
 const f=field({team:[68],enemy:[52],level:30})
 f.u.moves=['Seismic Toss']
 for(const topic of ['Moves','Types']){
  const {text,preview}=advice(f,topic)
  assert.match(text,/Seismic Toss.*Fixed damage.*Lv\. 30/)
  assert.doesNotMatch(text,/Super effective|against Defense/i)
  assert.equal(preview.damage,30)
 }
 const state=fieldParty(48)
 state.order=[0]
 state.box[0]=createMon(68,30)
 state.box[0].moves=['Seismic Toss']
 assert.match(adviceFor(state,'Moves',{id:68}).text,/Seismic Toss.*fixed damage.*Ghost types are immune/)
 assert.doesNotMatch(adviceFor(state,'Types',{id:52}).text,/Seismic Toss/)
 state.box[0]=createMon(129,5)
 assert.match(adviceFor(state,'Moves',{id:129}).text,/knows 3 moves\. Equip up to four/)
})
test('Oak uses the live attack preview instead of a healthy partner in the pre-battle party',()=>{
 const f=field({team:[1,25],enemy:[7]})
 const {b,u,g,v}=f
 u.moves=['Vine Whip']
 g.moves=['Thunderbolt']
 g.hp=0
 u.stages={attack:2}
 assert.equal(battleStat(u,'attack'),u.attack*2)
 assert.match(adviceFor(c,'Types',{id:7}).text,/Thunderbolt/)
 assert.doesNotMatch(advice(f).text,/Thunderbolt/)
 const info=advice(f,'Types',7)
 assert.equal(info.species,7)
 assert.match(info.text,/Vine Whip.*Super effective/)
 const physical=advice(f,'Moves')
 assert.equal(physical.species,1)
 assert.ok(physical.text.includes('Attack '+battleStat(u,'attack')+' against Defense '+v.defense))
 const before=v.hp
 assert.ok(act(b,actions(u,b)[0],v.i))
 assert.ok(info.text.includes((before-v.hp)+' HP'),info.text)
})
test('A transform, recharge, sunlight and attack delays change Oak’s explanation on the current turn',()=>{
 const f=field({team:[132,25],enemy:[7]})
 f.g.moves=['Thunderbolt']
 assert.match(advice(f,'Moves').text,/Transform copies/)
 assert.ok(transform(f.u,f.g))
 f.g.hp=0
 const detail=advice(f,'Moves')
 assert.equal(detail.species,25)
 assert.match(detail.text,/Pikachu.*Thunderbolt.*Special.*Sp\. Atk.*Sp\. Def/)
 f.u.moves=['Hyper Beam']
 assert.match(advice(f).text,/sit out/)
 f.u.moves=['Solar Beam']
 assert.match(advice(f).text,/charges first/)
 f.b.weather='Sun'
 assert.doesNotMatch(advice(f).text,/charges first/)
 f.u.energy=0
 assert.doesNotMatch(advice(f).text,/could take/)
 f.u.energy=f.u.cap
 f.u.status.recharge=1
 assert.doesNotMatch(advice(f).text,/could take/)
})
test('No unsafe aim, immune foe or capture target is advertised as a safe hit',()=>{
 const f=field({team:[25],enemy:[27]})
 f.u.moves=['Thunderbolt']
 assert.match(advice(f).text,/Electric attacks won’t hurt Sandshrew.*safe hit/)
 f.u.moves=['Tackle']
 f.b.objective='capture';f.b.mark=f.v.uid
 assert.match(advice(f).text,/Keep your target standing/)
 const splash=field({team:[76,25],enemy:[7]})
 splash.g.i=38
 splash.u.moves=['Earthquake']
 // There is now a safe edge aim which also covers Golem. Put the ally
 // directly between the combatants to make every useful aim unsafe.
 assert.match(advice(splash).text,/Earthquake could take/)
 splash.g.i=49;splash.v.i=50
 assert.doesNotMatch(advice(splash).text,/could take/)
 const away=field({team:[25],enemy:[7]})
 away.v.i=87
 assert.doesNotMatch(advice(away).text,/could take/)
 assert.equal(advice(away,'Types',150).species,150)
 assert.equal(advice(away,'Moves',7).species,7)
 away.v.hp=0
 assert.doesNotMatch(advice(away).text,/could take/)
})
test('All 151 species hear only affordable commands with an exact legal aim and no friendly-fire warning',()=>{
 let hits=0
 for(const id of ids){
  const f=field({team:[createMon(id,45,3)],enemy:[(id+36)%151+1]})
  const {b,u}=f,copy=structuredClone(b)
  const r=readMoves(b,null,false)
  const a=advice(f),m=advice(f,'Moves')
  assert.deepEqual(b,copy)
  assert.equal(a.species,modelId(r.v))
  assert.equal(m.species,modelId(u))
  for(const {text} of [a,m]){
   assert.doesNotMatch(text,/undefined|NaN|\[object/)
   if(!r.best)assert.doesNotMatch(text,/could take/)
   else assert.ok(text.includes(r.best.m.name+' could take '+(-r.best.hit.delta)+' HP'),text)
  }
  if(r.best){
   hits++
   assert.ok(!r.best.risk&&r.best.m.c<=u.energy&&effectiveness(r.best.m,r.v))
   assert.ok(validTarget(b,u,r.best.m,b.tiles[r.best.aim]))
  }
 }
 assert.ok(hits>80,hits+' safe aims')
})
