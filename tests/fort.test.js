import assert from 'node:assert/strict'
import test from 'node:test'
import {moves,affinity,moveInWeather} from '../src/rules.js'
import {active,act,beaconGuard,area,validTarget,projectImpact,beaconHit,changeWeather,move,goalHelp,undo} from '../src/combat.js'
import {victoryDetail} from '../src/objectives.js'
import {contract} from '../src/campaign.js'
import {contextOf,catalogByKey} from '../src/story.js'
import {at} from '../src/boards.js'
import {preview} from '../src/planning.js'
import {barriers,barrierUp,layerHP,coreMax} from '../src/barriers.js'
import {fortMoves,aimAtFort} from '../src/fort.js'
import {planPositions,comparePositions} from '../src/positions.js'
import {positionControls} from '../src/position-controls.js'
import {positionHUD,aimHUD} from '../src/tactical-ui.js'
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
 for(const move of ['Quick Attack','Waterfall','Fly','Seismic Toss','Dig']){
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

test('Siege comparisons re-aim cones from each walk tile while free aim keeps the original target',()=>{
 for(const ctx of forts){
  const {b}=fortSetup({ctx,squad:[38,26,3,6,18,134]}),u=active(b)
  u.i=at(b,6,7).i;u.moves=['Flamethrower']
  for(const hp of [b.goalMax,coreMax(b)]){
   b.goalHP=hp
   changeWeather(b,barrierUp(b)?barriers[b.barrier].sky:barriers[b.barrier].after)
   const before=structuredClone(b),[pick]=fortMoves(b)
   assert.ok(pick.aim.walk&&pick.aim.aim!==b.goal)
   const app={...positionControls,b,page:'fort',player:()=>true,close(){this.page=null},
    select(mode,m,subject){this.skill=m;this.aimSubject=subject},redraw(){}}
   aimAtFort(app,0)
   assert.equal(app.aimSubject,'fort')
   const p=app.positions,{byCell}=p.options
   assert.equal(p.selected.i,pick.aim.i)
   const manual=comparePositions(p,null,pick.aim.aim)
   assert.ok([...manual.byCell.values()].some(c=>!c.impact.goal&&!byCell.has(c.i)))
   assert.ok([...manual.byCell.values()].some(c=>!c.impact.goal&&byCell.get(c.i)?.aim===b.goal))
   const viable=new Set()
   for(const origins of p.tiles.values())for(const {position:{field:f,actor:a,i},aim} of origins.values()){
    if(area(f,a,p.m,f.tiles[aim]).includes(f.tiles[f.goal]))viable.add(i)
   }
   assert.deepEqual(new Set(byCell.keys()),viable)
   for(const c of byCell.values()){
    assert.equal(c.impact.goal,pick.hit.power)
    const live=structuredClone(b)
    assert.ok(move(live,c.i)&&act(live,p.m,c.aim))
    assert.equal(hp-live.goalHP,c.impact.goal)
   }
   assert.deepEqual(b,before)
  }
 }
})

test('Guarded beacon damage leads the position row and confirmation, with the defender still in the details',()=>{
 const {b}=fortSetup({squad:[18,26,3,6,38,134]}),u=active(b),v=b.units.find(v=>v.side)
 Object.assign(v,{i:at(b,7,4).i,hp:v.max,replaced:false})
 b.goalHP=60;u.moves=['Wing Attack']
 const m=moves['Wing Attack'],plan=planPositions(b,m)
 plan.options=comparePositions(plan,'fort')
 const c=plan.selected=plan.options.featured[0]
 const goal='−'+c.impact.goal+' HP',foe='−'+-c.impact.rows.find(r=>r.uid===v.uid).delta+' HP'
 assert.notEqual(goal,foe)
 const html=positionHUD({b,positions:plan})
 const rows=html.split('class="position-list">')[1].split('</div>')[0]
 const visible=rows.replace(/<[^>]*>/g,'')
 assert.ok(visible.includes(goal)&&!visible.includes(foe))
 assert.ok(visible.includes('+1 foe'))
 assert.ok(rows.includes(goal+' · Also hits '+v.name+' '+foe))
 const detail=html.split('class="position-details">')[1]
 assert.ok(detail.includes(v.name)&&detail.includes(foe))
 const f=c.position.field
 const aim=aimHUD({b:f,skill:m,target:c.aim,optionsInRange:[],points:new Map(),aimSubject:'fort'},f.tiles[c.aim],c.impact)
 assert.ok(aim.includes('Beacon '+goal)&&aim.indexOf('Beacon '+goal)<aim.indexOf(foe))
 const lock=comparePositions(plan,v.uid)
 assert.equal(lock.byCell.get(c.i).row.uid,v.uid)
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
    if(m.name==='Seismic Toss'){
     assert.equal(hit.type,1)
     assert.equal(hit.same,false)
     assert.equal(hit.power,Math.min(layerHP(b),beaconGuard(b)?Math.ceil(u.level/2):u.level))
    }else assert.equal(hit.type,barrierUp(b)?affinity(m.type,[b.barrier]):1)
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
 assert.equal(damage.length,134)
 assert.equal(samples,forts.length*2*damage.length)
})

test('All five barrier types return in the Kanto journey and use the actual weather of their battle',()=>{
 const fields=forts.map(ctx=>fortSetup({ctx,clear:false}))
 assert.deepEqual(fields.map(d=>d.b.barrier).sort(),Object.keys(barriers).sort())
 for(const d of fields){
  assert.equal(d.b.weather,barriers[d.b.barrier].sky)
  assert.ok(validSave(d),d.b.label)
 }
})

test('Each operation has one target from the briefing through the weather change and result',()=>{
 const operations={
  raid:['lift generator','lift generator','Rocket lift disabled'],
  signal:['transmitter console','transmitter console','Transmitter disabled'],
  notebook:['furnace','furnace','Mansion furnace shut down'],
  mentor6:['heat sensor','heat sensor','Heat sensor offline'],
  casefile:['machine in Cerulean Cave','machine in Cerulean Cave','Cave machine shut down']
 }
 assert.equal(forts.length,Object.keys(operations).length)
 for(const ctx of forts){
  const d=fortSetup({ctx}),{b}=d,q=contract(d.c,ctx)
  const [target,event,result]=operations[q.key]
  for(const setup of [b,q])assert.ok(goalHelp(setup).includes(target))
  b.goalHP=coreMax(b)+1
  const pick=fortMoves(b).find(row=>row.aim?.i===active(b).i)
  assert.ok(act(b,pick.m,pick.aim.aim))
  assert.ok(b.log.some(line=>line.includes(event)&&line.includes('beacon')))
  assert.doesNotMatch(b.log.join(' '),/gate opened|signal went silent/)
  assert.equal(b.weather,barriers[b.barrier].after)
  assert.equal(b.goalHP,coreMax(b))
  assert.ok(goalHelp(b).includes(target))
  assert.ok(validSave(d))
  assert.deepEqual(restoreSave(structuredClone(d)),d)
  b.goalHP=1
  const finish=fortMoves(b).find(row=>row.aim?.i===active(b).i)
  assert.ok(finish)
  assert.ok(act(b,finish.m,finish.aim.aim))
  assert.equal(b.end,'win')
  assert.ok(victoryDetail(b).startsWith(result+' · '))
 }
})

test('A suspended Silph battle, its Undo history and a second restore keep the right console and defender',()=>{
 const d=fortSetup({ctx:contextOf(catalogByKey.signal)})
 const {b}=d
 b.goalHP=coreMax(b)
 const stale='The tide gate opened and the clouds parted. '
 b.log.unshift(stale+'Mr. Mime guards the beacon.',stale+'The beacon is exposed!')
 assert.ok(move(b,at(b,5,4).i))
 assert.ok(validSave(d))
 const got=restoreSave(structuredClone(d))
 const expected=[barriers.Water.event+' Mr. Mime guards the beacon.',barriers.Water.event+' The beacon is exposed!']
 assert.deepEqual(got.b.log.slice(0,2),expected)
 assert.deepEqual(restoreSave(structuredClone(got)),got)
 assert.ok(undo(got.b))
 assert.deepEqual(got.b.log.slice(0,2),expected)
})

test('Journey beacons require the right barrier. Unshielded practice forts still work',()=>{
 const d=fortSetup(),{b}=d
 for(const key of ['Dark','valueOf','<bad>',null,{}]){
  b.barrier=key;assert.equal(validSave(d),false)
 }
 b.barrier='Fire';b.goalHP=b.goalMax+1;assert.equal(validSave(d),false)
 b.goalHP=b.goalMax
 delete b.barrier
 assert.equal(restoreSave(JSON.parse(JSON.stringify(d))),null)
 const after=structuredClone(b)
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

test('Changing the sky before impact updates a queued move without moving the impact time',()=>{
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

