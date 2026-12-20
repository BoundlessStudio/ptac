import {fieldSave} from './kanto-fixtures.mjs'
import assert from 'node:assert/strict'
import test from 'node:test'
import {battle,move,movement,routeAlarm,undo,wait,watched} from '../src/combat.js'
import {routeInfo} from '../src/planning.js'
import {at} from '../src/boards.js'
import {newCampaign} from '../src/campaign.js'
import {validSave} from '../src/saves.js'

function crossing(){
 const b=battle({team:[25],enemy:[20],level:19,objective:'sneak',wild:false})
 const [u,v]=b.units
 b.time=0;b.cur=u.uid
 for(const p of b.tiles)Object.assign(p,{kind:'grass',h:1,prop:''})
 const start=at(b,3,1),goal=at(b,3,5)
 b.goal=at(b,9,4).i
 Object.assign(u,{i:start.i,steps:4,at:0})
 Object.assign(v,{i:at(b,5,3).i,dir:2,at:45})
 return {b,u,v,start,goal}
}
test('sentries hear crossing a striped tile, even with a safe destination, once per turn',()=>{
 const {b,u,goal}=crossing()
 const path=movement(b,u).get(goal.i)
 assert.equal(watched(b,u,goal),false)
 assert.equal(path.filter(i=>watched(b,u,b.tiles[i])).length,3)
 assert.equal(routeInfo(b,u,goal,path).alarm,true)
 assert.ok(move(b,goal.i))
 assert.equal(b.progress,1)
 assert.ok(wait(b))
 assert.equal(b.progress,1)
})
test('a legal stealth detour is preferred, but a shorter unsafe path stays available',()=>{
 const {b,u,goal}=crossing()
 u.steps=8
 const route=movement(b,u).get(goal.i)
 assert.equal(routeAlarm(b,u,route),false)
 assert.equal(route.length,8)
 u.steps=7
 assert.equal(routeAlarm(b,u,movement(b,u).get(goal.i)),true)
})
test('an alarm raised by travel can be undone safely, including after reloading a save',()=>{
 const {b,u,start,goal}=crossing()
 const log=b.log.slice()
 assert.ok(move(b,goal.i))
 const reload=JSON.parse(JSON.stringify(fieldSave(b)))
 assert.ok(validSave(reload))
 assert.ok(undo(reload.b))
 assert.equal(reload.b.progress,0)
 assert.equal(reload.b.units[0].i,start.i)
 assert.deepEqual(reload.b.log,log)
 assert.ok(undo(b));assert.equal(u.spotted,undefined)
})
test('breaking sight with a wall, concealment, sleep or flinch prevents an alarm',()=>{
 for(const protection of ['wall','veil','sleep','flinch']){
  const {b,u,v,goal}=crossing()
  if(protection==='wall')at(b,4,3).prop='wall'
  else if(protection==='veil')u.status.veil=2
  else v.status[protection]=1
  assert.equal(watched(b,u,at(b,3,3)),false)
  if(protection!=='wall'){
   assert.ok(move(b,goal.i));wait(b)
   assert.equal(b.progress,0)
  }
 }
})
test('the third alarm takes priority over reaching the seal',()=>{
 const {b,u,goal}=crossing()
 b.goal=goal.i;b.progress=2
 const path=movement(b,u).get(goal.i)
 assert.equal(routeInfo(b,u,goal,path).alarmLoss,true)
 move(b,goal.i)
 assert.equal(b.end,'loss')
 assert.equal(b.progress,3)
})

