import test from 'node:test'
import assert from 'node:assert/strict'
import {field,plainFight} from './combat-fixture.mjs'
import {plan,auto,shouldGuard} from '../src/ai.js'
import {movement,where,forecast,active,act,validTarget,routeAlarm,escortPlan} from '../src/combat.js'
import {at,dist} from '../src/boards.js'
import {moves} from '../src/rules.js'
import {preview} from '../src/planning.js'
import {reviewPlan} from '../src/strategy.js'

test('A trainer waits at three EP for a four-EP attack, then fires across the ravine',()=>{
 const {b,u,v}=field({team:[38],enemy:[136]})
 Object.assign(u,{i:3,moves:['Ember','Fire Spin','Solar Beam','Tail Whip'],energy:3,turns:4})
 Object.assign(v,{i:7,at:100})
 for(const t of b.tiles)if([4,5,6].includes(t.x))t.kind='void'
 Object.assign(b.tiles[5],{h:5,kind:'grass'})
 assert.equal(shouldGuard(b,u),false)
 assert.equal(plan(b).m,undefined)
 auto(b)
 assert.ok(u.energy>=moves['Solar Beam'].c)
 assert.ok(!u.status.guard)
 assert.equal(active(b),u)
 assert.equal(plan(b).m?.name,'Solar Beam')
 assert.ok(shouldGuard(b,u))
 auto(b)
 assert.ok(b.casts.length||v.hp<v.max)
})
test('Routing to an attack can take a legal step away from the target before crossing a bridge',()=>{
 const {b,u,v}=field({team:[136],enemy:[38]})
 Object.assign(u,{i:3,moves:['Fire Fang','Bite','Tackle','Tail Whip'],steps:2,turns:5})
 Object.assign(v,{i:7,at:300})
 for(const t of b.tiles)if([4,5,6].includes(t.x)&&t.z!==3)t.kind='void'
 const initial=dist(where(b,u),where(b,v))
 for(let turn=0;turn<8;turn++){
  b.cur=u.uid;u.at=b.time;u.moved=false
  const a=plan(b)
  if(!turn)assert.ok(dist(b.tiles[a.i],where(b,v))>initial)
  if(a.m?.p>0){assert.equal(a.target,v.i);return}
  assert.ok(movement(b,u).has(a.i),'a legal stopping point on the detour')
  u.i=a.i;u.turns++
 }
 assert.fail('never reached a firing position')
})
test('Siege continues around an impassable ridge after the last defender faints',()=>{
 const {b,u,v}=field({team:[30],enemy:[24],objective:'siege',weather:'Snow',level:22})
 v.hp=0;b.goal=7
 Object.assign(u,{i:3,moves:['Water Pulse','Acid pool','Poison Fang','Iron Tail'],steps:3,turns:5})
 for(const t of b.tiles)if([4,5,6].includes(t.x)&&t.z<3)t.kind='void'
 const distance=dist(where(b,u),b.tiles[b.goal])
 const first=plan(b)
 assert.ok(movement(b,u).has(first.i))
 assert.ok(dist(b.tiles[first.i],b.tiles[b.goal])>distance)
 let turns=0
 while(!b.end&&turns++<20)auto(b)
 assert.equal(b.end,'win')
 assert.equal(b.goalHP,0)
})
test('Contact moves can damage an unshielded opposing beacon without jumping onto it or earning a hit boost',()=>{
 const {b,u}=field({team:[25],enemy:[24],objective:'siege'})
 b.goal=37
 u.moves=['Trailblaze','Growl','Quick Attack','Thunderbolt']
 const target=b.tiles[b.goal],hp=b.goalHP
 assert.equal(b.barrier,undefined)
 assert.equal(validTarget(b,u,moves.Growl,target),false)
 b.goalSide=u.side
 assert.equal(validTarget(b,u,moves.Trailblaze,target),false)
 b.goalSide=1-u.side
 assert.equal(validTarget(b,u,moves.Trailblaze,target),true)
 const p=preview(b,u,moves.Trailblaze,target)
 assert.ok(p.goal)
 assert.ok(act(b,moves.Trailblaze,target.i))
 assert.ok(b.goalHP<hp)
 assert.notEqual(u.i,b.goal)
 assert.equal(u.status.haste,undefined)
})
test('A guardian can hit an immune-to-Electric target with Drill Peck and stays anchored',()=>{
 const {b,u,v}=field({team:[31],enemy:[145],objective:'boss'})
 b.cur=v.uid;v.at=0;u.at=45
 v.turns=1
 assert.ok(v.boss)
 assert.deepEqual(v.moves,['Storm Call','Thunder','Thunderbolt','Drill Peck'])
 const pick=plan(b)
 assert.equal(pick.m?.name,'Drill Peck')
 const start=v.i,hp=u.hp
 assert.ok(act(b,pick.m,u.i))
 assert.equal(v.i,start)
 assert.ok(u.hp<hp)
})
test('A Sitrus Berry can make a Water Gun shove net positive HP without negating the shove',()=>{
 const {b,u,v}=plainFight({team:[118],enemy:[9]})
 u.moves=['Water Gun','Horn Attack','Ferry','Ripple cure']
 Object.assign(v,{held:'Sitrus Berry',hp:170,types:['Water']})
 const m=moves['Water Gun'],target=where(b,v)
 const p=preview(b,u,m,target)
 assert.ok(p.berries[0].heal>forecast(b,u,m,v).power)
 assert.ok(p.rows[0].delta>0&&p.rows[0].landing!=null)
 const option={score:25,m,i:u.i,target:v.i}
 const best=reviewPlan(b,u,option,[],true)
 assert.equal(best.score,option.score)
 assert.ok(plan(b).m?.p>0)
 assert.ok(act(b,m,target.i))
 assert.equal(v.berryUsed,'Sitrus Berry')
 assert.equal(v.i,p.rows[0].landing)
})
test('In a drawn-out duel, a lone healer attacks through resisted chip damage',()=>{
 const {b,u,v}=plainFight({team:[118],enemy:[9]})
 b.round=23
 u.moves=['Horn Attack','Ripple cure','Ferry','Water Gun']
 u.hp=u.max-55
 v.types=['Water']
 const a=plan(b)
 assert.ok(a.m.p>0&&a.target===v.i)
})
test('Poliwhirl heals early but counterattacks when outnumbered late in a battle',()=>{
 const {b,u,v}=field({team:[134,139],enemy:[61],difficulty:'Relaxed',level:22,objective:'defeat'})
 u.at=100;b.cur=v.uid
 Object.assign(v,{moves:['Mud Shot','Whirlpool','Ripple cure','Hydro Pump'],at:0,turns:4,energy:2,hp:46,status:{defenseDown:1}})
 b.round=5
 assert.equal(plan(b).m?.name,'Ripple cure')
 b.round=23
 for(const difficulty of ['Standard','Expert','Relaxed']){
  b.difficulty=difficulty
  assert.ok(plan(b).m?.p>0,difficulty)
 }
})
test('A stealth detour uses an unseen landing or spends a spare alarm, never the last one',()=>{
 const {b,u,v}=field({team:[106],enemy:[127],objective:'sneak'})
 for(const t of b.tiles)if(t.z!==3&&t.i!==at(b,5,2).i)t.kind='void'
 b.goal=at(b,9,3).i
 u.i=at(b,4,3).i;u.turns=4;u.steps=1;u.energy=0
 v.i=at(b,5,2).i;v.dir=1
 const path=movement(b,u).get(at(b,5,3).i)
 assert.ok(routeAlarm(b,u,path))
 for(const progress of [0,1,2]){
  b.progress=progress
  const a=plan(b)
  if(progress<2)assert.equal(a.i,at(b,5,3).i)
  else assert.ok(!routeAlarm(b,u,movement(b,u).get(a.i)||[u.i]))
 }
})
test('After the last knockout a teammate clears the only snow landing for a vulnerable traveler',()=>{
 const {b,u,v}=field({team:[82],enemy:[6],objective:'escort',weather:'Snow'})
 const traveler=b.units.find(x=>x.escort)
 v.hp=0;u.i=53;b.goal=42
 Object.assign(traveler,{i:52,hp:Math.floor(traveler.max*.25),steps:2})
 for(const t of b.tiles)if(![42,52,53,54].includes(t.i))t.kind='void'
 assert.equal(escortPlan(b).i,52)
 const a=plan(b)
 assert.equal(a.i,54)
 u.i=a.i
 assert.equal(escortPlan(b).i,53)
})
