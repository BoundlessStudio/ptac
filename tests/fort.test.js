import assert from 'node:assert/strict'
import test from 'node:test'
import {moves,affinity,moveInWeather} from '../src/rules.js'
import {active,act,beaconGuard,area,validTarget,projectImpact,beaconHit,changeWeather,move} from '../src/combat.js'
import {at} from '../src/boards.js'
import {preview} from '../src/planning.js'
import {barriers,barrierUp,layerHP,coreMax} from '../src/barriers.js'
import {fortMoves} from '../src/fort.js'
import {validSave,restoreSave} from '../src/saves.js'
import {forts,fortSetup} from './fort-fixture.mjs'

test('One correct hit breaks the Fire barrier, douses the board and stops before the beacon',()=>{
 const d=fortSetup(),{b}=d,u=active(b)
 assert.ok(validSave(d))
 b.tiles[0].burn=3
 assert.equal(b.goalMax,136);assert.equal(layerHP(b),55)
 const original=structuredClone(b)
 const choices=fortMoves(b)
 assert.equal(choices.length,4);assert.deepEqual(b,original)
 const water=choices.find(x=>x.m.name==='Water Gun')
 assert.equal(water.aim.i,u.i)
 assert.equal(water.hit.type,2)
 assert.equal(water.hit.sky,.7)
 assert.equal(water.hit.same,true)
 const p=preview(b,u,water.m,b.tiles[b.goal])
 assert.equal(p.goal,55);assert.equal(p.weather,'Rain')
 assert.ok(act(b,water.m,b.goal))
 assert.equal(b.weather,'Rain')
 assert.equal(b.goalHP,81)
 assert.ok(!barrierUp(b)&&!b.tiles[0].burn&&!b.end)
 assert.equal(b.actions,1)
 assert.equal(beaconHit(b,active(b),moves['Water Gun']).type,1)
 assert.equal(beaconHit(b,active(b),moves['Water Gun']).sky,1.25)
 const live=restoreSave(JSON.parse(JSON.stringify(d)))
 assert.ok(live)
 assert.equal(live.b.goalHP,81)
 assert.equal(live.b.barrier,'Fire')
 assert.equal(live.b.weather,'Rain')
})

test('Contact moves hit the fort. Dig needs a separate landing and a real area of effect',()=>{
 for(const move of ['Quick Attack','Waterfall','Fly','Seismic drop','Dig']){
  const {b}=fortSetup(),u=active(b)
  u.i=at(b,7,4).i
  u.moves[0]=move
  const option=fortMoves(b)[0],target=b.tiles[option.aim.aim]
  assert.equal(target.i===b.goal,move!=='Dig',move)
  assert.ok(validTarget(b,u,option.m,target))
  assert.ok(area(b,u,option.m,target).includes(b.tiles[b.goal]))
  const after=projectImpact(b,u,option.m,target)
  assert.equal(after.goalHP,b.goalHP-option.hit.power,move)
  assert.notEqual(active(after).i,b.goal)
 }
})

test('Movement and the current weather determine which of the four moves can hit',()=>{
 const {b}=fortSetup(),u=active(b)
 const bubble=fortMoves(b)[3]
 assert.equal(bubble.m.name,'Bubble')
 assert.ok(bubble.aim.walk)
 assert.ok(move(b,bubble.aim.i))
 const option=fortMoves(b)[3]
 assert.ok(!option.aim.walk)
 const hit=preview(b,u,option.m,b.tiles[option.aim.aim])
 assert.equal(hit.goal,option.hit.power)
 u.energy=0
 assert.ok(fortMoves(b).every(x=>x.m.c===0||!x.aim&&x.reason==='Not enough EP'))
})

test('Both phases use the current type matchup, stat and damage cap for every damaging move',()=>{
 const damage=Object.values(moves).filter(m=>m.p>0)
 let samples=0
 for(const ctx of forts){
  const {b}=fortSetup({ctx}),u=active(b)
  u.i=at(b,7,4).i
  u.attack=22;u.spAttack=48
  for(const hp of [b.goalMax,coreMax(b)]){
   b.goalHP=hp
   changeWeather(b,barrierUp(b)?barriers[b.barrier].sky:barriers[b.barrier].after)
   for(const move of damage){
    const m=moveInWeather(move,b.weather)
    u.moves[0]=m.name
    const t=[b.tiles[b.goal],...b.tiles].find(t=>validTarget(b,u,m,t)&&area(b,u,m,t).includes(b.tiles[b.goal]))
    assert.ok(t,b.barrier+' '+m.name+' has no legal aim')
    const hit=beaconHit(b,u,m)
    assert.equal(hit.type,barrierUp(b)?affinity(m.type,[b.barrier]):1)
    assert.ok(hit.power>0&&hit.power<=layerHP(b))
    const after=projectImpact(b,u,m,t)
    assert.equal(hp-after.goalHP,hit.power,m.name)
    if(barrierUp(b)&&hit.breaks){
     assert.equal(after.goalHP,coreMax(b))
     assert.equal(after.weather,barriers[b.barrier].after)
    }
    samples++
   }
  }
 }
 assert.equal(damage.length,194)
 assert.equal(samples,forts.length*2*damage.length)
})

test('Old siege saves keep their original rules. Invalid barriers cannot be loaded',()=>{
 const d=fortSetup(),{b}=d
 for(const key of ['Dark','valueOf','<bad>',null,{}]){
  b.barrier=key;assert.equal(validSave(d),false)
 }
 b.barrier='Fire';b.goalHP=b.goalMax+1;assert.equal(validSave(d),false)
 b.goalHP=b.goalMax
 delete b.barrier
 const after=restoreSave(JSON.parse(JSON.stringify(d))).b
 assert.ok(!after.barrier)
 const u=active(after),m=moves['Water Gun']
 assert.equal(beaconHit(after,u,m).power,m.p+Math.round(u.spAttack*.5))
 assert.ok(act(after,m,after.goal))
 assert.equal(after.weather,'Sun')
})

test('A defending Pokémon halves the hit that knocks it out. Its protection ends before the next hit',()=>{
 const {b}=fortSetup(),u=active(b),v=b.units.find(x=>x.side)
 changeWeather(b,'Rain')
 Object.assign(v,{hp:1,i:at(b,8,3).i,at:300})
 assert.ok(!beaconGuard(b),'the barrier itself has no extra protection')
 b.goalHP=coreMax(b)
 assert.equal(beaconGuard(b),v)
 const m=moves.Surf,unprotected=beaconHit(b,u,m,null).power
 const hit=beaconHit(b,u,m)
 assert.equal(hit.power,Math.ceil(unprotected/2))
 const p=preview(b,u,m,b.tiles[b.goal])
 assert.equal(p.goal,hit.power)
 assert.ok(p.rows.find(row=>row.uid===v.uid)?.ko)
 const before=b.goalHP
 assert.ok(act(b,m,b.goal))
 assert.equal(v.hp,0)
 assert.equal(b.goalHP,before-hit.power)
 assert.ok(!beaconGuard(b))
 assert.ok(!b.end)
 assert.equal(beaconHit(b,u,m).power,Math.min(b.goalHP,unprotected))
})

test('Changing the sky before impact updates a legacy queued move without moving the impact time',()=>{
 const {b}=fortSetup(),u=active(b),m=moves['Hydro Pump']
 b.goalHP=coreMax(b)
 changeWeather(b,'Sun')
 b.casts.push({uid:u.uid,i:b.goal,name:m.name,at:24})
 const arrival=b.casts[0].at
 const estimate=beaconHit(b,u,m).power
 changeWeather(b,'Rain')
 assert.equal(b.casts[0].at,arrival)
 assert.ok(beaconHit(b,u,m).power>estimate)
})

