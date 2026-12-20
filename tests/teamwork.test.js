import {saveTag} from '../src/saves.js'
import assert from 'node:assert/strict'
import test from 'node:test'
import {act,active,changeWeather,affected,validTarget,wait,unit,switchPokemon,reserves,move,undo} from '../src/combat.js'
import {moves,moveInWeather} from '../src/rules.js'
import {at} from '../src/boards.js'
import {partnerSetup} from './partner-fixture.mjs'
import {preview,needsWarning} from '../src/planning.js'
import {teamPlays,followThrough} from '../src/teamwork.js'
import {restoreSave,validSave} from '../src/saves.js'
import {reviewPlan} from '../src/strategy.js'
import {plan,auto} from '../src/ai.js'

test('Surf joins a separate pool. A reachable four-slot Electric move can now hit both foes',()=>{
 const {b,c,ctx,u,v,x,y,m,i}=partnerSetup(),deck=v.moves.slice(),saved=structuredClone(b)
 assert.ok(v.moves.length===4)
 const p=preview(b,u,m,b.tiles[i])
 assert.deepEqual(b,saved)
 const expected=p.follow
 assert.ok(expected)
 const t=b.tiles[expected.i]
 const action=moves[expected.move]
 assert.equal(action.type,'Electric')
 assert.ok(!affected(b,v,action,t).includes(x))
 assert.ok(act(b,m,i))
 assert.equal(active(b),v)
 assert.equal(u.energy,u.cap-m.c)
 assert.deepEqual(v.moves,deck)
 const f=followThrough(b,v)
 assert.deepEqual(f,expected)
 assert.deepEqual(f.targets.toSorted(),[x.uid,y.uid])
 const state={...saveTag,home:false,c,b,ctx}
 assert.ok(validSave(state))
 const copy=restoreSave(JSON.parse(JSON.stringify(state)))
 assert.deepEqual(teamPlays(copy.b),[expected])
 for(const invalid of [{uid:v.uid},{uid:x.uid},{at:-1},{move:'Thunderbolt'},{cells:[-1]},{cells:[0,0]},{move:'constructor'}]){
  const d=structuredClone(state)
  Object.assign(unit(d.b,v.uid).assist,invalid)
  assert.ok(!validSave(d))
 }
 const before=v.energy
 const hit=preview(b,v,action,b.tiles[f.i])
 assert.ok(!needsWarning(hit))
 assert.ok(act(b,action,f.i))
 assert.equal(v.energy,before-action.c)
 assert.equal(v.assist,undefined)
 for(const row of hit.rows)assert.equal(unit(b,row.uid).hp,row.hp)
})
test('An assist expires on use of another action, a switch, or the next skipped turn',()=>{
 for(const how of ['wait','switch','flinch']){
  const {b,u,v,m,i}=partnerSetup()
  if(how==='flinch')v.status.flinch=1
  assert.ok(act(b,m,i))
  if(how==='wait')assert.ok(wait(b))
  if(how==='switch')assert.ok(switchPokemon(b,reserves(b,v)[0].uid))
  assert.equal(v.assist,undefined,how)
  assert.equal(followThrough(b,v),undefined,how)
 }
})
test('Dry ground, friendly fire, caught targets and zero energy withdraw unsafe recommendations',()=>{
 for(const update of [
  ({b})=>{for(const t of b.tiles)if(t.kind==='water')t.kind='ice'},
  ({v})=>v.energy=0,
  ({x,y})=>{x.types=y.types=['Ground']},
  ({b,w})=>w.i=at(b,6,3).i,
  ({x,y})=>{x.hp=y.hp=0},
  ({x,y})=>{x.wild=x.luminous=y.wild=y.luminous=true;x.hp=y.hp=1},
  ({b,y})=>{b.objective='capture';b.mark=y.uid;y.hp=1}
 ]){
  const d=partnerSetup()
  assert.ok(act(d.b,d.m,d.i))
  assert.ok(followThrough(d.b,d.v))
  update(d)
  assert.equal(followThrough(d.b,d.v),undefined,String(update))
 }
})
test('Weather and Helping Hand offer a move only while the actual benefit is available',()=>{
 for(const key of ['Sunny Day','Rain Dance','Storm Call','Hail','Helping Hand']){
  const {b,u,v,m,i}=partnerSetup(key)
  const projected=preview(b,u,m,b.tiles[i])
  assert.ok(projected.follow,key)
  assert.ok(act(b,m,i))
  const f=followThrough(b,v)
  assert.deepEqual(f,projected.follow)
  assert.equal(f.first,key)
  assert.ok(v.moves.includes(f.move))
  const action=moveInWeather(moves[f.move],b.weather)
  assert.ok(!action.delay)
  assert.ok(validTarget(b,v,action,b.tiles[f.i]))
  if(key==='Sunny Day'){
   assert.equal(f.move,'Solar Beam')
   assert.equal(moves[f.move].delay,42)
  }
  if(key==='Helping Hand')delete v.status.help
  else changeWeather(b,'Clear')
  assert.equal(followThrough(b,v),undefined)
 }
})
test('Trainer chooses a legal two-turn Surf and Thunderbolt attack. Relaxed and wild opponents omit the plan',()=>{
 for(const difficulty of ['Standard','Expert']){
  const {b,u,v}=partnerSetup('Surf',1,difficulty)
  u.energy=2
  const lead=plan(b)
  assert.equal(lead.m.name,'Surf')
  auto(b,lead)
  assert.equal(active(b),v)
  const play=followThrough(b,v)
  assert.equal(play.move,'Thunderbolt')
  const follow=plan(b)
  assert.equal(follow.m.name,play.move)
  auto(b,follow)
  assert.ok(b.log.some(s=>s.includes('used Thunderbolt')))
 }
 for(const difficulty of ['Relaxed','Standard']){
  const {b,u,m,i}=partnerSetup('Surf',1,difficulty)
  if(difficulty==='Standard')u.wild=true
  assert.ok(act(b,m,i))
  assert.deepEqual(teamPlays(b),[])
 }
})

test('Two opposing turns before the follow-up reduce the incentive to rely on a double hit',()=>{
 const {b,u,v,x,y,m,i}=partnerSetup()
 const score=()=>reviewPlan(b,u,{m,i:u.i,target:i,score:0},[],true).score
 v.at=15
 const ready=score()
 x.at=5
 const exposed=score()
 y.at=11
 const delayed=score()
 assert.ok(ready>exposed&&exposed>delayed)
 assert.ok(delayed<ready*.4)
})
test('Leaving the water takes a target out of the attack and Undo restores the warning',()=>{
 const {b,u,x,y,m,i}=partnerSetup('Surf',1)
 x.at=9
 assert.ok(act(b,m,i));assert.equal(active(b),x)
 assert.deepEqual(teamPlays(b)[0].targets,[x.uid,y.uid])
 assert.ok(move(b,30))
 assert.deepEqual(teamPlays(b)[0].targets,[y.uid])
 assert.ok(undo(b))
 assert.deepEqual(teamPlays(b)[0].targets,[x.uid,y.uid])
})

test('Weather without a partner opportunity still risks the last alarm',()=>{
 const {b,u,v,w,x,y,m}=partnerSetup('Sunny Day')
 b.objective='sneak';b.progress=2
 u.i=at(b,3,3).i;x.i=at(b,5,3).i;x.dir=2
 y.i=at(b,7,6).i
 v.moves=w.moves=['Tackle']
 const p=preview(b,u,m,b.tiles[u.i])
 assert.ok(!p.follow&&p.alarmLoss)
 const o={i:u.i,score:100,m,target:u.i,spotted:true}
 const choice=reviewPlan(b,u,o,[],true,8800)
 assert.equal(choice.spotted,true)
 assert.equal(choice.score,-8700)
 x.status.flinch=1
 assert.equal(reviewPlan(b,u,o,[],true,8800).score,100)
})

