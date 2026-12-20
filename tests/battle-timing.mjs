// Exercise the turn strip with a declared move. Nobody changes course
// afterwards. Compared with tests/initiative.mjs this includes the action
// itself, successful and blocked boosts, opposing changes and weather.
import assert from 'node:assert/strict'
import {field} from './combat-fixture.mjs'
import {selection} from './battle-coverage.mjs'
import {ids,species} from '../src/roster.js'
import {moves,skies,moveInWeather} from '../src/rules.js'
import {altersSpeed} from '../src/battle-stats.js'
import {active,where,timeline,act,wait,speedDelay,unit} from '../src/combat.js'
import {preview} from '../src/planning.js'

const list=Object.values(moves).filter(m=>m.delay||m.recharge||altersSpeed(m)||m.effect==='paralysis'||m.effect==='weather'||m.name==='Quick Attack')
const total=list.length*ids.length*skies.length
const cases=selection(total)
const summary={schedules:0,turns:0,ended:0,delayed:0,earlyCaster:0,recharges:0,quick:0,unchanged:0,sooner:0,later:0}
const effects=[{}, {speed:1}, {speed:-1}, {speed:2}, {speed:-3}, {speed:6}, {speed:-6}]
const sample=(k,n=0)=>({...effects[(k+n)%effects.length]})
function trial(i,m,id,sky){
 m=moveInWeather(m,sky)
 // Copy-compatible kits isolate timing from learn restrictions. The same
 // species is tested on both sides with the real passive, Speed and Steps.
 const {b,u,g,v,w}=field({team:[id,id],enemy:[id,id],level:25,weather:sky,seed:34863+i})
 b.nextRound=10000
 Object.assign(u,{moves:[m.name,...['Tackle','Growl','Charm','Splash'].filter(k=>k!==m.name).slice(0,3)],speed:v.speed})
 for(const [n,a] of [u,g,v,w].entries()){
  a.hp=a.max=1000
  a.stages=sample(i+Math.floor(i/skies.length),n)
  a.turns=1
 }
 if(i%7===0)v.held='Lum Berry'
 if(i%11===0)w.status.flinch=1
 g.at=5;v.at=17+i%27;w.at=28+i%25
 // A teammate acts before each charge. A very fast caster can also act.
 if(m.delay){u.speed=90;g.speed=70;g.at=10;v.at=66;w.at=76}
 const t=where(b,!m.r?u:m.target==='ally'?g:v)
 const before=JSON.stringify(b)
 const p=preview(b,u,m,t)
 // A −6 Speed actor may not return in the next eleven actions. Follow
 // a recharging user to its next activation, retaining the same 12-step
 // prediction for the independent commit-and-wait check below.
 const skips=[],order=timeline(b,12,null,{move:m,aim:t,skips})
 if(m.recharge&&!skips.some(s=>s.uid===u.uid)){
  const full=[]
  const future=timeline(b,512,null,{move:m,aim:t,skips:full})
  assert.deepEqual(future.slice(0,12),order)
  skips.splice(0,skips.length,...full)
 }
 assert.equal(JSON.stringify(b),before,'forecast changed battle state')
 assert.ok(p?.turn,'legal aim with recovery forecast')
 const steps=b.units.map(a=>a.steps)
 const initial=b.units.map(a=>speedDelay(b,a))
 assert.equal(order[0].uid,u.uid)
 assert.equal(order[0].tick,0)
 const second=order.slice(1).find(a=>a.uid===u.uid)
 if(second)assert.equal(second.tick,p.turn.ticks,'next projected action')
 assert.ok(act(b,m,t.i))
 assert.equal(u.at,p.turn.skip??p.turn.ticks,'recovery at commit')
 const skipped=skips.filter(s=>s.uid===u.uid&&s.reason==='Recharging')
 assert.equal(skipped.length,m.recharge?1:0)
 if(m.recharge){
  assert.equal(skipped[0].tick,u.at)
  assert.equal(u.status.recharge,1)
  assert.equal(b.casts.length,0)
  summary.recharges++
 }
 if(m.name==='Quick Attack')summary.quick++
 if(m.delay){
  summary.delayed++
  assert.equal(b.casts[0]?.at,m.delay)
  assert.equal(b.casts[0]?.name,m.name)
  assert.equal(active(b).uid,order[1].uid)
  assert.equal(b.time,order[1].tick)
  assert.ok(wait(b,true))
  assert.equal(b.casts.length,+(p.turn.ticks<m.delay))
  // A delayed Speed change must not move the already scheduled turn.
  assert.equal(active(b).uid,order[2].uid)
  assert.equal(b.time,order[2].tick)
  if(p.turn.ticks<m.delay){
   summary.earlyCaster++
   assert.equal(active(b),u)
   assert.equal(b.casts[0].at,m.delay)
   assert.equal(b.time,p.turn.ticks)
   assert.ok(wait(b,true))
   assert.ok(b.time>=m.delay)
  }
  assert.equal(b.casts.length,0)
 }
 for(const [n,a] of b.units.entries()){
  assert.equal(a.steps,steps[n],'Speed altered movement')
  const change=speedDelay(b,a)-initial[n]
  summary[change<0?'sooner':change>0?'later':'unchanged']++
 }
 // Once a projectile lands the timeline knows its result. Before then it
 // predicts through the pending hit, without promising future effects.
 const upcoming=m.delay?timeline(b,11):order.slice(1)
 const origin=m.delay?b.time:0
 for(const [j,row] of upcoming.entries()){
  const actor=active(b)
  assert.equal(actor.uid,row.uid,'turn '+j+' expected '+unit(b,row.uid).name+' at '+(origin+row.tick))
  assert.equal(b.time,origin+row.tick,'tick '+j)
  summary.turns++
  if(j+1<upcoming.length)assert.ok(wait(b,true))
 }
 if(upcoming.length<11){
  // Exhaust the last listed turn too. Fire and sun can finish both
  // opponents without another action, even from the 1,000 HP fixture.
  assert.ok(wait(b,true))
  assert.equal(b.end,'win')
  summary.ended+=11-upcoming.length
 }
 summary.schedules++
}
for(const i of cases){
 const m=list[Math.floor(i/(ids.length*skies.length))]
 const id=ids[Math.floor(i/skies.length)%ids.length],sky=skies[i%skies.length]
 try{trial(i,m,id,sky)}catch(e){
  console.error('node tests/battle-timing.mjs --case='+i,m.name,species[id].name,sky)
  throw e
 }
}
assert.equal(summary.schedules,cases.length)
if(cases.length===total){
 for(const k of Object.keys(summary))assert.ok(summary[k]>0,k)
 assert.equal(summary.turns+summary.ended,11*total)
 assert.equal(summary.recharges,3*ids.length*skies.length)
 assert.equal(summary.delayed,ids.length*(4*skies.length-1))
 console.log(list.length,'timing moves ×',ids.length,'species ×',skies.length,'skies')
}
console.log('Timing',summary)
