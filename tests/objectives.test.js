import {fieldSave} from './kanto-fixtures.mjs'
import test from 'node:test'
import assert from 'node:assert/strict'
import {battle,active,alive,wait,rally,escortPlan,footprint,movement} from '../src/combat.js'
import {travelPartner,canRally,waveBlocked,waveTiles,bannerState,reinforcement} from '../src/objectives.js'
import {newCampaign,encounter} from '../src/campaign.js'
import {validSave} from '../src/saves.js'
import {at} from '../src/boards.js'
import {requests} from '../src/story.js'
import {missionContent} from '../src/ui.js'

function fixture(objective,foe=20,team=[135]){
 const b=battle({map:0,objective,team,enemy:[foe],level:25,wild:false})
 const [u]=b.units
 for(const t of b.tiles)Object.assign(t,{h:1,prop:'',kind:'grass'})
 b.time=0;b.cur=u.uid;u.i=at(b,2,3).i;u.at=0;u.turns=1
 for(const x of b.units.slice(1))x.at=60
 if(b.objective==='escort')travelPartner(b).i=at(b,1,4).i
 b.events=[];b.wave=reinforcement(b)
 return b
}
const clear=b=>{for(const v of b.units)if(v.side)v.hp=0}
function advance(b){
 const round=b.round
 for(let n=0;b.round===round&&!b.end&&n<50;n++)wait(b)
 assert.ok(b.round!==round||b.end)
}

test('eliminating defenders cannot bypass a field objective',()=>{
 for(const kind of ['guard','survive','block','control','siege','escort','sneak','escape','rescue']){
  const b=fixture(kind)
  clear(b)
  wait(b)
  assert.ok(!b.end,kind)
 }
 for(const kind of ['defeat','duel']){
  const b=fixture(kind)
  clear(b);wait(b)
  assert.equal(b.end,'win',kind)
 }
})

test('the entry explanation follows the marker when a line is full, open or blocked',()=>{
 const b=fixture('block')
 b.fieldLimit=1
 assert.match(missionContent(b),/green because their side is full.*if a spot opens/)
 b.fieldLimit=2
 assert.match(missionContent(b),/red marker shows where a foe can arrive/)
 Object.assign(b.tiles[b.wave.i],{prop:'wall',duration:2})
 assert.match(missionContent(b),/green marker shows a blocked entry/)
 b.wave=null
 assert.doesNotMatch(missionContent(b),/marker/)
})

test('a saved entry is fixed, respects a blocking unit or wall and expires with its wave',()=>{
 for(const prop of ['partner','wall','vines']){
  const b=fixture('guard',95),entry=waveTiles(b)
  assert.equal(entry.length,1)
  assert.equal(waveBlocked(b),false)
  clear(b)
  if(prop==='partner')active(b).i=entry[0].i
  else Object.assign(entry[0],{prop,duration:3})
  assert.ok(waveBlocked(b))
  assert.equal(b.wave.i,entry[0].i)
  assert.ok(canRally(b))
  assert.ok(rally(b))
  assert.equal(b.round,2)
  assert.equal(b.units.length,2)
  assert.equal(b.wave.round,3)
  assert.ok(b.log.some(x=>x.includes('blocked')))
 }
})

test('an arriving Onix takes entry damage once on the announced square',()=>{
 const b=fixture('survive',95)
 clear(b)
 const tiles=waveTiles(b)
 assert.equal(tiles.length,1)
 tiles[0].burn=3
 assert.ok(rally(b))
 const v=alive(b).find(x=>x.side)
 assert.equal(v.id,95)
 assert.equal(v.i,tiles[0].i)
 assert.deepEqual(new Set(footprint(b,v)),new Set(tiles))
 assert.equal(v.hp,v.max-Math.ceil(v.max*.12))
 assert.ok(v.at>=b.time&&v.npc&&!v.wild)
 assert.equal(canRally(b),false)
})

test('barriers that expire at the boundary cannot block a later entry',()=>{
 const b=fixture('survive')
 clear(b)
 const t=b.tiles[b.wave.i]
 Object.assign(t,{prop:'wall',duration:1})
 assert.equal(waveBlocked(b),false)
 assert.equal(rally(b),true)
 assert.ok(alive(b).some(v=>v.side&&v.i===t.i))
})

test('timed victories require five complete rounds even if every entry is denied',()=>{
 for(const kind of ['guard','block','survive']){
  const b=fixture(kind)
  clear(b)
  for(let i=1;i<=5;i++){
   assert.equal(b.round,i)
   assert.ok(!b.end)
   if(i<5)active(b).i=b.wave.i
   assert.ok(rally(b))
  }
  assert.equal(b.round,6)
  assert.equal(b.end,'win')
  assert.ok(!b.wave)
 }
})

test('only the deployed squad scores banner rounds and contested turns do not count',()=>{
 const b=fixture('control',20,[135,113]),[u,w,v]=b.units
 w.i=b.goal;w.npc=true
 assert.equal(bannerState(b).held,false)
 w.npc=false
 v.i=b.goal+1
 assert.equal(bannerState(b).text,'Contested')
 advance(b)
 assert.equal(b.progress,0)
 clear(b)
 // Clearing the board by hand can leave the turn on the unit we just removed.
 if(!active(b).hp){b.cur=u.uid;u.at=b.time}
 assert.equal(bannerState(b).secure,true)
 for(let i=1;i<=3;i++){
  if(b.wave)u.i=b.wave.i
  assert.ok(rally(b))
  assert.equal(b.progress,i)
 }
 assert.equal(b.end,'win')
})

test('a breach and a destroyed beacon both take precedence over the clock',()=>{
 for(const kind of ['block','guard']){
  const b=fixture(kind)
  b.round=5
  if(kind==='block')b.units[1].i=b.goal
  else b.goalHP=0
  wait(b)
  assert.equal(b.end,'loss')
 }
})

test('the escort takes a safe detour and actually reaches the gate',()=>{
 const b=fixture('escort')
 clear(b)
 b.goal=at(b,9,4).i
 const p=travelPartner(b)
 for(let z=2;z<=6;z++)at(b,3,z).prop='rock'
 at(b,3,7).burn=3
 const route=escortPlan(b)
 assert.ok(route.remaining.includes(at(b,3,1).i))
 assert.ok(!route.remaining.includes(at(b,3,7).i))
 assert.deepEqual(route.path,movement(b,p).get(route.i))
 assert.ok(rally(b))
 assert.equal(b.end,'win')
 assert.equal(p.i,b.goal)
 assert.equal(p.hp,p.max)
 assert.ok(b.actions>1)
})

test('rally cannot skip enemy turns, enemy charges or a blocked traveler',()=>{
 const b=fixture('escort')
 assert.equal(rally(b),false)
 clear(b)
 b.casts=[{name:'Thunder',i:1,uid:active(b).uid,at:b.time+25}]
 assert.equal(rally(b),false)
 b.casts=[]
 const p=travelPartner(b)
 for(const q of b.tiles)if(Math.abs(q.x-b.tiles[p.i].x)+Math.abs(q.z-b.tiles[p.i].z)===1)q.prop='rock'
 assert.equal(rally(b),false)
 assert.equal(b.time,0)
 const q=requests.find(v=>v.key==='cerulean1')
 assert.equal(travelPartner(encounter(newCampaign(),{side:q.n})).id,54)
})

test('save validation rejects corrupt wave metadata and permits a pending defense wave',()=>{
 const b=fixture('guard',95)
 const state=fieldSave(b)
 const original=structuredClone(b.wave)
 assert.ok(validSave(JSON.parse(JSON.stringify(state))))
 for(const bad of [{level:54},{id:25},{i:88},{round:4},{round:-5}]){
  b.wave={...original,...bad}
  assert.equal(validSave(state),false,JSON.stringify(bad))
 }
 delete b.wave
 assert.ok(validSave(state))
 advance(b)
 assert.equal(b.wave.round,3)
})

test('survival cannot be won on the strength of a summon alone',()=>{
 const b=fixture('survive',20,[135,113])
 b.units[0].hp=0
 b.units[1].npc=true;b.cur=b.units[1].uid
 wait(b)
 assert.equal(b.end,'loss')
})

