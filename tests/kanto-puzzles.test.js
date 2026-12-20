import assert from 'node:assert/strict'
import test from 'node:test'
import {postgame} from './kanto-fixtures.mjs'
import {save,verify,visit,viridian,clear,solutions,rocketRoute} from './kanto-path.mjs'
import {travel} from '../src/campaign.js'
import {restoreSave} from '../src/saves.js'
import {travelPlan,puzzles,puzzleMove,startPuzzle,trailTo,access,gateFor} from '../src/kanto/travel.js'
import {routes,landmarks,numRoute} from '../src/kanto/atlas.js'

function reject(c,change){
 const d=save(structuredClone(c))
 change(d.c)
 assert.equal(restoreSave(d),null)
}
test('Resume Cut, Flash and both Strength puzzles after every input. Reject impossible or stale puzzle states.',()=>{
 for(const [id,near] of Object.entries({grove:'celadon',rock:'r9',seafoam:'r19',victory:'r23'})){
  let c=postgame()
  if(id==='rock')clear(c,'beacon')
  if(id==='seafoam')clear(c,'warden')
  if(id==='victory'){
   // Revisit the gate with eight Badges but no completed gate or League.
   c=viridian()
   for(const i of [0,1,2,3,4,5,6])for(const k of ['coach','gym'])clear(c,k+i,{check:false})
   for(const k of [...rocketRoute,'coach7','gym7','boulder'])clear(c,k,{check:false})
  }
  visit(c,near)
  assert.ok(startPuzzle(c,id),JSON.stringify(travelPlan(c,id)))
  c.destination=id
  verify(c)
  for(const change of [
   x=>x.puzzle.id='blocked',x=>x.opened.push(id),x=>x.destination='viridian',x=>x.puzzle.lit=1,x=>x.puzzle.step=-1,
   x=>x.puzzle.rock=0,x=>x.puzzle.step=4,x=>x.puzzle.rock=34,x=>x.puzzle.id='__proto__'
  ])reject(c,change)
  if(id==='grove'){
   reject(c,x=>x.puzzle.lit=true);reject(c,x=>x.puzzle.step=2)
  }else if(id==='rock'){
   reject(c,x=>x.puzzle.step=1)
   assert.equal(puzzleMove(c,solutions.rock[1]),false)
  }else{
   reject(c,x=>x.puzzle.lit=true)
   reject(c,x=>x.puzzle.step=1)
   reject(c,x=>x.puzzle.rock=puzzles[id].hole)
  }
  assert.ok(puzzleMove(c,solutions[id][0]))
  const first=structuredClone(c.puzzle)
  assert.ok(startPuzzle(c,id))
  assert.notDeepEqual(c.puzzle,first)
  assert.equal(puzzleMove(c,'wrong'),false)
  for(const turn of solutions[id]){
   const before=structuredClone(c.puzzle)
   c=restoreSave(JSON.parse(JSON.stringify(save(c)))).c
   assert.deepEqual(c.puzzle,before)
   assert.ok(puzzleMove(c,turn))
  }
  assert.ok(!c.puzzle)
  assert.equal(puzzleMove(c,solutions[id].at(-1)),false)
  assert.ok(travel(c,id))
  delete c.destination
  assert.equal(c.opened.filter(key=>key===id).length,1)
  verify(c)
  assert.equal(startPuzzle(c,id),false)
  assert.equal(gateFor(c,landmarks[id]),null)
 }
})
test('Unknown passages and disconnected destinations fail closed and never spend time or advance a seed',()=>{
 const c=viridian(),before=structuredClone(c)
 const gate=landmarks.rock.gate
 const edges=routes.slice()
 try{
  landmarks.rock.gate='unconfigured'
  assert.match(access(c,'rock'),/closed/)
  routes.splice(0)
  assert.match(trailTo(c,'pewter').blocked,/connecting path/)
  assert.equal(travel(c,'pewter'),false)
  assert.deepEqual(c,before)
 }finally{
  landmarks.rock.gate=gate
  routes.splice(0,routes.length,...edges)
 }
 assert.equal(numRoute('r22'),22)
 assert.equal(numRoute('tower'),null)
 assert.equal(trailTo(c,'pewter').blocked,undefined)
 reject(c,x=>x.opened.push('grove'))
})
