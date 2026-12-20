import assert from 'node:assert/strict'
import test from 'node:test'
import {ids,species} from '../src/roster.js'
import {moves} from '../src/rules.js'
import {alive,forecast,where,act,speedDelay,movementBudget} from '../src/combat.js'
import {statChoices,weatherValue,wildAttack,wildIntent,wildPosition} from '../src/strategy.js'
import {plan} from '../src/ai.js'
import {field,plainFight} from './combat-fixture.mjs'
import {strictAction} from './battle-runner.mjs'
import {invariant} from './battle-invariants.mjs'

test('Trainers value each weather move for the side with a real damage advantage',()=>{
 for(const [name,attack] of [
  ['Rain Dance','Water Gun'],['Sunny Day','Ember'],['Hail','Ice Beam'],
  ['Storm Call','Thunder Shock'],['Sandstorm','Rock Tomb'],['Sandstorm','Bulldoze']
 ]){
  const {b,u,v}=plainFight(),m=moves[name],hit=moves[attack]
  u.moves=[name,attack,'Growl','Agility']
  v.moves=['Tackle','Agility','Swift','Harden']
  const before=structuredClone(b)
  const damage=forecast(b,u,hit,v).power
  assert.ok(weatherValue(b,m,[u],[v])>0,name+' for '+attack)
  assert.ok(weatherValue(b,m,[v],[u])<0,name+' helps only the rival')
  assert.deepEqual(b,before)
  assert.ok(act(b,m,u.i))
  assert.equal(b.weather,m.arg)
  assert.equal(weatherValue(b,m,[u],[v]),0,name+' already active')
  assert.ok(forecast(b,u,hit,v).power>damage,attack)
 }
})

test('A weather choice accounts for passives, weakened allies, fire on the tile and a queued Solar Beam',()=>{
 for(const [name,passive,weak] of [['Sunny Day','Chlorophyll','Water'],['Rain Dance','Swift Swim','Fire'],['Sandstorm','Sand Veil']]){
  const {b,u,v}=plainFight(),m=moves[name]
  u.moves=[name,'Tackle','Swift','Agility']
  v.moves=['Tackle','Swift','Agility','Harden']
  const rate=()=>weatherValue(b,m,[u],[v])
  const ordinary=rate()
  u.passive=passive
  assert.ok(rate()>ordinary,name)
  u.passive='Run Away'
  if(weak){
   u.types=[weak];assert.ok(rate()<ordinary,name)
   u.types=['Normal']
  }
  if(name==='Rain Dance'){
   where(b,u).burn=2
   assert.ok(rate()>ordinary)
  }
  if(name==='Sunny Day'){
   b.casts=[{uid:v.uid,name:'Solar Beam',i:u.i,at:80,first:true,full:true}]
   u.moves[1]='Solar Beam'
  }
  assert.ok(act(b,m,u.i))
  if(name==='Rain Dance')assert.ok(!where(b,u).burn)
  if(name==='Sunny Day'){
   assert.equal(b.casts[0].at,80,'an existing charge keeps its clock')
   assert.equal(b.weather,'Sun')
  }
 }
})

test('Trainer setup scores use recovery for Speed and evaluate Attack and Defense on opposite sides',()=>{
 for(const smart of [true,false]){
  const {b,u,v}=plainFight()
  u.moves=['Tackle','Agility','Harden','Snarl']
  v.moves=['Tackle','Growl','Snarl','Calm Mind']
  const value=statChoices(b,u,smart)
  for(const [ally,rival] of [['attackUp','attackDown'],['spAttackUp','spAttackDown'],
   ['defenseUp','defenseDown'],['spDefenseUp','spDefenseDown'],['haste','slow']]){
   assert.ok(value(u,ally)>0&&value(v,rival)>0,ally)
   assert.ok(value(v,ally)<0&&value(u,rival)<0,rival)
  }
  assert.equal(value(v,'burn'),0)
  v.held='Lum Berry'
  assert.ok(statChoices(b,u,smart)(v,'slow')>0)
  v.held='';v.stages={speed:-6}
  assert.equal(statChoices(b,u,smart)(v,'slow'),0)
  const normal=speedDelay(b,u),steps=movementBudget(u)
  b.weather='Sun';u.passive='Chlorophyll'
  assert.ok(speedDelay(b,u)<normal)
  assert.ok(statChoices(b,u,smart)(u,'haste')>0,'Speed stages stack with weather')
  assert.equal(movementBudget(u),steps)
  b.casts=[{uid:v.uid,name:'Solar Beam',i:u.i,at:40,first:true,full:true}]
  const urgent=statChoices(b,u,smart)
  assert.ok(urgent(v,'spAttackDown')>urgent(v,'attackDown'))
 }
})

test('All 151 wild leads make legal decisions with and without a pack, including a wounded companion',()=>{
 const styles=new Set()
 for(const id of ids)for(const group of [false,true]){
  const {b,v,u,w}=field({team:[7,1],enemy:group?[id,19,20]:[id],wild:true,level:25,seed:30125+id})
  b.cur=v.uid;v.at=0;v.turns=1;u.at=50;u.turns=0
  v.den=v.i
  if(group){w.hp=1;v.hp=Math.ceil(v.max*.35)}
  const friends=alive(b).filter(a=>a.side),rivals=alive(b).filter(a=>!a.side)
  const before=structuredClone(b),key=species[id].name
  const intent=wildIntent(b,v,friends,rivals)
  styles.add(intent.style)
  assert.equal(intent.style,species[id].style,key)
  assert.ok(rivals.includes(intent.focus),key)
  assert.equal(intent.ward,group&&intent.style==='parent'?w:undefined,key)
  assert.equal(intent.retreat,group&&intent.style==='timid',key)
  for(const t of [where(b,v),b.tiles[1]]){
   assert.ok(Number.isFinite(wildPosition(b,v,t,intent)),key)
   for(const foe of rivals)assert.ok(Number.isFinite(wildAttack(b,v,foe,t,intent)),key)
  }
  const action=plan(b)
  assert.deepEqual(b,before,key)
  assert.ok(!action.m?.item&&!action.switch,key)
  strictAction(b,action)
  invariant(b)
 }
 assert.deepEqual([...styles].sort(),['ambush','hunter','keeper','pack','parent','timid'])
})
