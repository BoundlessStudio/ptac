import test from 'node:test'
import assert from 'node:assert/strict'
import {field} from './combat-fixture.mjs'
import {playJourney} from './kanto-player.mjs'
import {save,viridian} from './kanto-path.mjs'
import {adviceFor} from '../src/kanto/advice.js'
import {coverageRescue} from '../src/kanto/recovery.js'
import {useReserveMedicine} from '../src/combat.js'
import {strictAction} from './battle-runner.mjs'

function levitate(){
 const f=field({team:[3,76,119],enemy:[92],objective:'defeat',fieldLimit:3})
 f.u.moves=['Tackle','Vine Wall','Synthesis','Bulldoze']
 f.g.moves=['Rock Wall','Earthquake','Mud Shot','Harden']
 f.observer.moves=['Water Gun','Horn Attack','Mud Shot','Ferry']
 f.observer.hp=0
 f.b.round=10
 return f
}
test('Oak distinguishes a one-sided immunity from low EP and recommends real field or Poké Ball targets',()=>{
 const c=viridian(1)
 for(const [i,where] of [[37,'Use a Revive'],[43,'Move within'],[11,'Poké Ball']]){
  const {u,b,observer}=levitate()
  observer.i=i
  if(i===11){observer.reserve=true;observer.restAt=0}
  const before=structuredClone(b)
  const {text,action}=coverageRescue(b,u)
  assert.match(text,/Gastly is immune.*Seaking can hit it with/)
  for(const topic of [undefined,'Tactics']){
   assert.equal(adviceFor(c,topic,{b,actor:u}).text,text)
  }
  assert.ok(text.includes(where),text)
  assert.deepEqual(b,before)
  if(action.inBall)assert.ok(useReserveMedicine(b,action.inBall,'Revive'))
  else strictAction(b,action)
  assert.ok(observer.hp)
  assert.equal(b.bag.Revive,before.bag.Revive-1)
  assert.equal(coverageRescue(b,u),undefined)
 }
})
test('Oak suggests recovery in the ball when the tile is occupied or the actor cannot walk into range',()=>{
 for(const occupied of [true,false]){
  const {b,u,g,observer}=levitate()
  observer.i=occupied?g.i:43
  u.moved=!occupied
  const {action,text}=coverageRescue(b,u)
  assert.equal(action.inBall,observer.uid)
  assert.match(text,/select Seaking.*Poké Ball/)
  assert.ok(useReserveMedicine(b,action.inBall,'Revive'))
  assert.ok(observer.hp&&observer.reserve)
 }
})
test('An unavailable or unnecessary Revive is never suggested',()=>{
 for(const change of [
  f=>f.b.bag.Revive=0,f=>f.b.end='loss',f=>f.b.practice=true,f=>f.b.replacement=1,
  f=>f.u.status.recharge=1,f=>f.b.cur=f.v.uid,f=>f.b.objective='control',
  f=>f.b.casts.push({}),f=>f.observer.moves=['Mud Shot'],f=>f.observer.left=true,
  f=>f.observer.npc=true,f=>f.u.moves.push('Transform'),
  f=>{f.g.moves=['Rock Throw'];f.g.energy=0},f=>f.v.hp=0,f=>f.v.passive='Static',
  f=>f.b.units.push({...f.v,uid:6,i:18})
 ]){
  const f=levitate()
  f.observer.i=43
  change(f)
  assert.equal(coverageRescue(f.b,f.u),undefined,String(change))
 }
})
test('Correct Magnemite typing prevents the old Vermilion training draw on an earned Expert journey',()=>{
 const run={id:1,pick:69,profile:'trained',difficulty:'Expert',route:'Research',path:'Research',
  seed:663010716,late:false,fieldTips:true,compact:true,order:[6,0,3,5,4,2,1]}
 let checkpoint
 for(let n=1;n<=5;n++)checkpoint=JSON.stringify(save(playJourney({...run,checkpoint,stopAfter:n}).c))
 const {c,log}=playJourney({...run,checkpoint,stopAfter:6,coverageAdvice:true})
 // This journey used to treat hovering Magnemite as Ground-immune.
 // Gastly above still exercises the legal recovery against Levitate.
 assert.ok(!log.recoveries?.some(tip=>tip.key==='coach2'&&tip.tip.includes('Magnemite is immune')))
 const fight=log.battles.find(b=>b.key==='coach2')
 assert.ok(fight.won&&fight.rounds<20)
 assert.deepEqual(c.badges,[6,0,3,5,4,2])
})
