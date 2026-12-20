import assert from 'node:assert/strict'
import test from 'node:test'
import {moves} from '../src/rules.js'
import {species} from '../src/roster.js'
import {plainFight} from './combat-fixture.mjs'
import {wildCase} from './kanto-wild-fixtures.mjs'
import {save} from './kanto-path.mjs'
import {restoreSave} from '../src/saves.js'
import {act,active,alive,itemMove,unit,wait} from '../src/combat.js'
import {rememberWild} from '../src/kanto/wild-tactics.js'
import {habitatBias,signatureValue,noticeWild,weatherResponse,wildGesture} from '../src/kanto/wild-sense.js'
import {wildIntent} from '../src/strategy.js'
import {auto,plan} from '../src/ai.js'

function roaming(id=19){
 const f=plainFight({wild:true,enemy:[id,25,41]})
 f.b.mode='Expedition'
 return f
}
test('One disturbance per wild actor, with a local radius and priority for its own hit or a capture',()=>{
 const {b,u,v,w,y}=roaming()
 y.i=10
 const base=structuredClone(b)
 for(const action of ['hit','spark','caught','throw']){
  b.tutorial='catch2';noticeWild(b,u,v,action);delete b.tutorial
  noticeWild(b,v,u,action)
 }
 assert.deepEqual(b,base)
 noticeWild(b,u,v,'spark')
 assert.deepEqual(v.notice,{uid:u.uid,tile:v.i,reason:'hit'})
 assert.equal(w.notice.reason,'spark')
 assert.equal(y.notice,undefined)
 noticeWild(b,u,w,'throw')
 assert.equal(w.notice.reason,'throw')
 assert.equal(v.notice.reason,'hit')
 noticeWild(b,u,v,'caught')
 assert.equal(w.notice.reason,'caught')
 w.notice=undefined
 noticeWild(b,u,v,'hit')
 assert.equal(w.notice.reason,'help')
 const turn=v.turns
 rememberWild(b,v,{i:v.i})
 assert.equal(v.notice,undefined)
 assert.equal(turn,v.turns)
 assert.equal(b.time,0)
 assert.equal(b.seed,base.seed)
 assert.ok(!b.actions)
})
test('Real hits and throws leave a signal without changing the number of actions',()=>{
 for(const choice of ['Thunder Shock','Poké Ball','Master Ball']){
  const {b,u,v,w}=roaming()
  const model=moves[choice]||itemMove(choice)
  u.moves=[choice];b.bag[choice]=2
  assert.ok(act(b,model,v.i))
  assert.equal(b.actions,1)
  assert.equal(w.notice.uid,u.uid)
  if(choice==='Thunder Shock')assert.equal(w.notice.reason,'spark')
  else if(choice==='Master Ball'){assert.equal(w.notice.reason,'caught');assert.ok(v.captured)}
  else assert.equal(w.notice.reason,v.captured?'caught':'help')
 }
})
test('Saves retain a disturbance exactly until the responding turn, reject invalid owners, support previous suspensions',()=>{
 const {c,b,ctx}=wildCase('forest',17)
 const foe=alive(b).find(u=>u.side),attacker=alive(b).find(u=>!u.side)
 for(let turns=0;!active(b).side&&turns<20;turns++)wait(b)
 const wild=active(b)
 assert.ok(wild.wild)
 noticeWild(b,attacker,wild,'throw')
 b.events=[]
 const get=()=>JSON.parse(JSON.stringify(save(c,b,ctx)))
 const resume=restoreSave(get()).b
 assert.deepEqual(active(resume).notice,wild.notice)
 const old=get()
 delete unit(old.b,wild.uid).notice
 assert.ok(restoreSave(old))
 for(const patch of [{uid:foe.uid},{uid:99999},{tile:-1},{tile:88},{reason:'outside'},{uid:'1'}]){
  const invalid=get()
  Object.assign(unit(invalid.b,wild.uid).notice,patch)
  assert.ok(!restoreSave(invalid))
 }
 const a=plan(b)
 assert.deepEqual(a,plan(resume))
 auto(b,a);auto(resume)
 assert.ok(b.events.some(e=>e.type==='response'))
 assert.equal(unit(b,wild.uid).notice,undefined)
 assert.deepEqual(JSON.parse(JSON.stringify(b)),JSON.parse(JSON.stringify(resume)))
})
test('A companion being hurt can focus the protector and pack without granting movement or feeding a loop',()=>{
 const {b,u,v,w,g}=roaming(115)
 v.den=v.i;w.hp=25
 const read=()=>wildIntent(b,v,[v,w],[u,g])
 noticeWild(b,u,w,'hit')
 assert.equal(read().ward,w)
 assert.equal(wildGesture(b,v,{i:v.i}).text,'Protecting a partner')
 v.id=19;v.style='pack'
 assert.ok(!read().ward)
 assert.ok(!read().retreat)
 noticeWild(b,u,v,'throw')
 assert.ok(read().retreat)
 v.wildTurn={hp:v.hp,quiet:2}
 assert.ok(read().stale&&!read().retreat)
 delete v.wildTurn
 assert.equal(wildGesture(b,v,{i:60}).text,'On alert')
 v.style='timid'
 assert.equal(wildGesture(b,v,{i:60}).pose,'notice')
 v.notice.reason='caught'
 assert.equal(wildGesture(b,v,{i:60}).text,'Partner caught')
})
test('Position tie breakers favor species habitats and give way when movement stalls',()=>{
 const {b,u,v,w}=roaming()
 const t=b.tiles[37];b.tiles[36].prop='rock';t.h=2
 b.lightning=39;b.weather='Thunder'
 v.notice={reason:'help',uid:u.uid,tile:37}
 const score=(id,more={})=>{
  v.id=id
  v.hp=60
  return habitatBias(b,v,t,{focus:u,style:species[id].style,companions:[w],roaming:true,provoked:true,...more})
 }
 for(const id of [10,25,41,74,92,104,130]){
  assert.ok(score(id)>0,'habitat '+id)
  assert.equal(score(id,{stale:true}),0)
  assert.equal(score(id,{roaming:false}),0)
 }
 t.kind='water'
 assert.ok(score(129)>3)
 t.kind='grass'
 u.i=46
 assert.ok(score(19,{retreat:true})<0)
 const style={roaming:true}
 for(const [id,name]of [[10,'String Shot'],[11,'Harden'],[14,'Harden'],[130,'Water Gun'],[143,'Rest']]){
  v.id=id
  assert.ok(signatureValue(v,moves[name],u,{...style,provoked:true})>0)
  assert.equal(signatureValue(v,moves[name],u,{...style,stale:true}),0)
  assert.equal(signatureValue(v,moves[name],u,{}),0)
 }
 v.id=10;u.stages={speed:-1}
 assert.equal(signatureValue(v,moves['String Shot'],u,style),0)
})
test('Instinct displays follow actual paid actions and never alter the board or RNG',()=>{
 const {b,v}=roaming()
 v.energy=2
 b.tiles[36].prop='rock'
 const check=(id,reason,move,intent,expected,i=37,low=false)=>{
  v.id=id;v.style=species[id].style
  v.hp=low?12:v.max
  if(reason)v.notice={reason,uid:1,tile:37}
  else delete v.notice
  const state=structuredClone(b)
  assert.equal(wildGesture(b,v,{i,intent,m:moves[move]})?.text,expected,id+' '+move)
  assert.deepEqual(b,state)
 }
 check(16,null,null,null,'Flocking')
 check(16,null,null,null,'Foraging',v.i)
 check(19,null,null,'retreat','Scattering',60,false)
 check(19,null,null,'retreat','Scattering')
 check(19,null,null,null,'Foraging',v.i)
 check(10,null,'String Shot',null,'Spinning silk')
 check(11,null,'Harden',null,'Hardening')
 check(25,'spark',null,null,'Sensing electricity')
 check(63,null,'Teleport',null,'Blink away')
 check(129,null,'Splash',null,'Splash away')
 check(54,null,null,null,'Looking around')
 check(74,null,null,'defend','Defending home')
 check(95,'hit','Tackle',null,'Defending home')
 check(41,null,'Tackle',null,'Taking cover')
 check(92,null,'Tackle',null,'Taking cover')
 check(104,null,null,'retreat','Bracing',37,true)
 check(115,'help',null,null,'Protecting a partner')
 check(132,null,'Transform',null,'Studying a form')
 check(143,null,'Rest',null,'Resting')
 check(143,'hit',null,null,'Disturbed')
 check(143,null,null,null,'Resting',v.i)
 check(130,'hit',null,null,'Riled up')
 check(10,null,null,'retreat','Seeking cover')
 check(10,null,null,'retreat','Retreat',60)
 check(10,'help',null,null,'Partner under attack')
 check(10,null,null,null,'Investigating')
 check(10,null,null,null,'Spotted you',v.i)
 check(10,'hit',null,null,'On alert')
 v.turns=3
 check(10,null,null,null,undefined)
 v.turns=1
 for(const [bird,weather] of [[144,'Snow'],[145,'Thunder'],[146,'Sun']]){
  b.weather=weather
  check(bird,null,null,null,weather)
  assert.ok(weatherResponse({id:132,transformed:bird},weather))
  assert.ok(!weatherResponse({id:bird},'Clear'))
 }
 b.tutorial='catch'
 assert.equal(wildGesture(b,v,{i:v.i}),undefined)
})
