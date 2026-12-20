import {test} from 'node:test'
import assert from 'node:assert/strict'
import {moves} from '../src/rules.js'
import {battle,unit,act,where,forecast,projectStart,wait,active,switchPokemon,startDamage,projectImpact} from '../src/combat.js'
import {preview,switchOutlook} from '../src/planning.js'
import {ids,species,passives} from '../src/roster.js'
import {template} from '../src/workshop.js'

function trial(id,enemy=19,reserve=7){
 const map=template(-1).map
 map.starts=[[48,47,26],[49,50]]
 const b=battle({team:[id,25,reserve],enemy:[enemy,19],map,weather:'Clear',fieldLimit:2,wild:false,level:10})
 const [a,g,v,t,w]=b.units
 b.time=0;b.cur=a.uid;a.turns=1
 b.units.forEach((f,i)=>{f.at=i?98:0;f.status={}})
 b.tiles[48].kind='grass';b.tiles[49].kind='grass'
 return {b,a,g,v,t,w,cell:where(b,t)}
}
const notes=(b,a,t,m=moves.Tackle)=>preview(b,a,m,where(b,t)).rows.find(r=>r.uid===t.uid).notes||[]
test('Each partner has a described ability. The three starter abilities reward the inclusive half-HP threshold',()=>{
 assert.ok(ids.every(i=>passives[species[i].passive]?.length))
 for(const [id,skill] of [[4,'Ember'],[7,'Water Gun'],[1,'Vine Whip']]){
  const {b,a,t,cell}=trial(id),m=moves[skill]
  a.hp=a.max=100
  const full=forecast(b,a,m,t).power
  a.hp=51
  assert.equal(forecast(b,a,m,t).power,full)
  assert.deepEqual(notes(b,a,t,m),[])
  a.hp=50
  assert.deepEqual(notes(b,a,t,m),[a.passive+' +40%'])
  assert.ok(Math.abs(forecast(b,a,m,t).power-full*1.4)<=1)
  assert.deepEqual(notes(b,a,t),[])
  const p=preview(b,a,m,cell),before=t.hp
  a.moves=[skill];assert.ok(act(b,m,t.i))
  assert.equal(t.hp,p.rows.find(r=>r.uid===t.uid).hp)
  assert.ok(t.hp<before)
 }
})
test('Physical and special damage explain the active bonuses and reductions once each',()=>{
 const {b,a,t}=trial(52,149)
 const m=moves.Tackle
 assert.deepEqual(notes(b,a,t),['Technician +30%','Multiscale −50%'])
 t.hp--
 assert.deepEqual(notes(b,a,t),['Technician +30%'])
 a.passive='Guts';a.status.poison=1
 t.status.guard=1;t.status.reflect=1
 assert.deepEqual(notes(b,a,t),['Guts +25%','Reflect −50%','Guard −50%'])
 assert.deepEqual(notes(b,a,t,moves.Ember),['Guard −50%'])
 const old=forecast(b,a,m,t).power
 delete a.status.poison
 assert.ok(forecast(b,a,m,t).power<=old)
 t.status={};t.passive='Sand Veil';b.weather='Sandstorm'
 assert.deepEqual(notes(b,a,t),['Sand Veil −20%'])
 t.passive='Intimidate'
 assert.ok(notes(b,a,t).includes('Intimidate −13%'))
 assert.ok(!notes(b,a,t,moves.Ember).includes('Intimidate −13%'))
 a.passive='Inner Focus'
 assert.ok(!notes(b,a,t).includes('Intimidate −13%'))
})
test('Secondary effects show why a surviving target is protected and leave its Lum Berry alone',()=>{
 for(const [id,m,description] of [[4,'Ember','Fire type blocks Burn'],[72,'Ice Beam','Clear Body blocks Speed ↓'],[25,'Body Slam','Electric type blocks Paralysis · Speed −50%'],[41,'Bite','Inner Focus blocks Flinched'],[10,'Ember','Shield Dust blocks Burn'],[1,'Poison Sting','Poison type blocks Poison']]){
  const {b,a,t,cell}=trial(19,id),move=moves[m]
  t.held='Lum Berry';t.max=t.hp=240
  assert.ok(notes(b,a,t,move).includes(description),m)
  const after=projectImpact(b,a,move,cell)
  const v=unit(after,t.uid)
  assert.ok(v.hp<t.hp);assert.ok(!v.status[move.effect]);assert.equal(v.stages,undefined);assert.equal(v.held,'Lum Berry')
 }
})
test('Switch previews distinguish first appearance, return, poison clouds and actual HP at the next start',()=>{
 for(const turns of [0,1])for(const held of ['','Lum Berry','Sitrus Berry','Leftovers'])for(const status of [false,true]){
  const {b,a,v}=trial(4)
  v.turns=turns;v.held=held;v.hp=41
  if(status)v.status.burn=2
  const home=where(b,a)
  home.burn=2;home.cloud=2
  const before=structuredClone(b)
  const {start,effects}=switchOutlook(b,v.uid)
  assert.deepEqual(b,before)
  assert.ok(effects.poison&&effects.scorch)
  assert.ok(switchPokemon(b,v.uid))
  assert.equal(active(b).uid,v.uid)
  assert.equal(v.hp,start.hp);assert.equal(v.energy,start.energy)
  assert.deepEqual(v.status,start.status);assert.equal(v.berryUsed,start.berry?.name)
  if(!turns)assert.ok(!v.status.poison)
 }
})
test('A mid-turn Berry can prevent lethal status stacking. A fatal first hit can never be rescued',()=>{
 const {b,a,t}=trial(25)
 t.turns=1;t.status={poison:2,burn:2};t.max=100;t.hp=18;t.held='Sitrus Berry'
 assert.equal(startDamage(b,t),0)
 const start=projectStart(b,t)
 assert.equal(start.hp,23);assert.equal(start.berry.name,'Sitrus Berry')
 t.hp=7
 assert.equal(startDamage(b,t),7)
 assert.equal(projectStart(b,t).hp,0)
 t.hp=18;t.at=1;wait(b)
 assert.equal(active(b).uid,t.uid);assert.equal(t.hp,start.hp)
 assert.equal(t.berryUsed,start.berry.name)
})

