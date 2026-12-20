import test from 'node:test'
import assert from 'node:assert/strict'
import {strictAction} from './battle-runner.mjs'
import {field} from './combat-fixture.mjs'
import {board} from '../src/boards.js'
import {movement,exposure,alive} from '../src/combat.js'
import {approachForAttack} from '../src/strategy.js'
import {plan} from '../src/ai.js'
import {bannerState} from '../src/objectives.js'

// End of an Expert Gym rematch in rain, down to the final pair. A flinch
// still procs Leftovers. Neither trainer can afford to spend 2 EP and
// then repeatedly wait for energy while the opponent heals it all back.
function duel(difficulty){
 const {b,u,v}=field({team:[20],enemy:[59],level:25,weather:'Rain',difficulty,objective:'duel'})
 Object.assign(b,{fieldLimit:3,gym:true,trainerStyle:'flare',round:13,time:1307,nextRound:1365,cur:v.uid})
 Object.assign(u,{i:15,cap:6,held:'Leftovers',dir:3,energy:2,at:1358,speed:125,hp:102,max:162,attack:55,defense:34,spDefense:35,bond:90,turns:20,status:{alert:1},moves:['Iron Tail','Bite','Quick Attack','Tail Whip']})
 Object.assign(v,{i:4,cap:6,held:'Leftovers',dir:1,energy:0,at:1307,speed:123,hp:128,max:179,attack:51,spAttack:58,defense:36,spDefense:37,bond:10,turns:17,moves:['Flame Burst','Bite','Flamethrower','Fire Fang']})
 for(const t of b.tiles){t.kind='sand';t.h=3}
 return b
}

test('Sustained healing favors efficient attacks over an endless Bite and rest cycle',()=>{
 for(const difficulty of ['Relaxed','Standard','Expert']){
  const b=duel(difficulty),sequence=[]
  while(!b.end&&sequence.length<30){
   const p=plan(b)
   sequence.push(p.m?.name||'wait')
   strictAction(b,p)
   b.events=[]
  }
  assert.ok(b.end&&b.round<25&&alive(b).length===1,difficulty+' '+sequence.join(' / '))
  assert.ok(sequence.includes('Quick Attack')&&sequence.includes('Fire Fang'))
 }
})

// Reduced from skirmish 29507. The nearest shot is across lava. Weedle
// cannot continue into the sand on the same turn, but there is a side path.
function pass(objective){
 const {b,u,v,w,y}=field({team:[13],enemy:[1,47,10],weather:'Rain',level:45,objective,difficulty:'Expert'})
 Object.assign(b,{tiles:board(46).tiles,fieldLimit:3,goal:42,round:9})
 Object.assign(u,{i:14,energy:3,jump:3,steps:3,turns:8,moves:['Poison Sting','Bug Bite','String Shot']})
 v.i=41;w.i=50;y.i=30
 return {b,u,foes:[v,w,y]}
}
test('Search beyond the nearest firing square without pacing back and forth in rain',()=>{
 for(const objective of ['defeat','siege']){
  const {b,u,foes}=pass(objective)
  const paths=movement(b,u)
  assert.ok(paths.has(15)&&!paths.has(17))
  const step=approachForAttack(b,u,paths,foes,new Set())
  assert.equal(step,25)
  assert.ok(paths.has(step)&&!exposure(b,u,b.tiles[step]).scorch)
  u.i=step
  const p=plan(b)
  assert.equal(p.m?.name,'Poison Sting')
  assert.ok(movement(b,u).has(p.i)&&!exposure(b,u,b.tiles[p.i]).scorch)
 }
})

// Skirmish 45731. Both ledges have a tempting path through lava. The
// detour along the rock shelf starts two steps away from the objective.
test('Parasect commits to a safe series of turns instead of deferring the same lava landing',()=>{
 for(const difficulty of ['Relaxed','Standard','Expert']){
  const {b,u,v,w,y}=field({team:[47],enemy:[103,91,140],weather:'Snow',objective:'siege',difficulty,level:25})
  Object.assign(b,{tiles:board(46).tiles,goal:42,goalHP:97,goalMax:97,goalSide:1,round:9})
  Object.assign(u,{i:4,energy:6,jump:4,steps:3,turns:7,moves:['Bug Bite','Energy Ball','Rock Smash','Mega Drain']})
  v.i=31;w.i=41;y.i=53
  const seen=[u.i]
  for(let n=0;n<10;n++){
   const next=plan(b)
   assert.ok(!exposure(b,u,b.tiles[next.i]).scorch)
   if(next.m){assert.ok(next.m.p>0);break}
   assert.ok(movement(b,u).has(next.i))
   assert.ok(!seen.includes(next.i),difficulty+' repeats '+next.i+' after '+seen)
   seen.push(next.i);u.i=next.i;u.turns++
  }
  assert.deepEqual(seen.slice(0,3),[4,15,14])
  assert.ok(plan(b).m?.p>0)
 }
})
// Lineup 14090. Water Absorb makes both ranged moves ineffective.
// Leave a flank open only while another Pokémon contests the banner.
test('Route 20 sends a spare defender around the shoals to land a physical hit',()=>{
 for(const difficulty of ['Relaxed','Standard','Expert']){
  const {b,u,v,w}=field({team:[134],enemy:[90,118],objective:'control',difficulty,level:10})
  Object.assign(b,{tiles:board(26).tiles,goal:38,round:15,cur:w.uid})
  Object.assign(u,{i:37,hp:25,passive:'Water Absorb'})
  Object.assign(v,{i:38,hp:60,wild:true,moves:['Water Gun','Ferry','Surf','Life Dew']})
  Object.assign(w,{i:39,steps:4,jump:1,wild:true,turns:11,moves:['Horn Attack','Peck','Ferry','Water Gun']})
  const flank=plan(b)
  assert.equal(flank.i,50)
  assert.ok(movement(b,w).has(flank.i))
  w.i=flank.i;w.turns++
  assert.equal(bannerState(b).text,'Contested')
  const hit=plan(b)
  assert.equal(hit.m?.name,'Horn Attack')
  assert.equal(hit.target,u.i)
  w.i=39;v.hp=0
  assert.ok(bannerState(b).zone.includes(b.tiles[plan(b).i]))
 }
})

// A trainer can seal off all but a single lane. Pay the scorch cost
// only when necessary and only when the first landing can be survived.
test('A single exposed route never authorizes walking onto a charge or into lethal lava',()=>{
 const {b,u,v}=field({team:[13],enemy:[1],objective:'duel'})
 Object.assign(u,{i:44,steps:2,moves:['Bug Bite']})
 v.i=54
 for(const t of b.tiles)t.kind=t.i<44||t.i>54?'void':t.i>44&&t.i<49?'lava':'grass'
 const next=(hazards=[])=>approachForAttack(b,u,movement(b,u),[v],new Set(hazards))
 assert.equal(next(),45)
 assert.equal(next([45]),undefined)
 u.hp=exposure(b,u,b.tiles[45]).scorch
 assert.ok(u.hp>0)
 assert.equal(next(),undefined)
})

test('With only Fire attacks against Flash Fire, Confuse Ray still matters late in the duel',()=>{
 for(const difficulty of ['Relaxed','Standard','Expert']){
  const {b,u,v}=field({team:[38],enemy:[37],objective:'duel',difficulty})
  u.moves=['Ember','Sunny Day','Confuse Ray','Fire Blast']
  v.i=46
  b.round=13
  const p=plan(b)
  assert.equal(p.m?.name,'Confuse Ray')
  assert.equal(p.target,v.i)
  v.status.confusion=1
  assert.notEqual(plan(b).m?.name,'Confuse Ray')
 }
})
