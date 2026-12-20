import assert from 'node:assert/strict'
import test from 'node:test'
import {moves,moveInWeather,skies} from '../src/rules.js'
import {act,active,speedDelay,timeline,unit,where,validTarget,forecast,projectCharge,launchStats,wait} from '../src/combat.js'
import {preview,incoming,orderImpact} from '../src/planning.js'
import {plainFight} from './combat-fixture.mjs'

test('Every charged attack agrees at aim, launch and impact as the caster’s timed effects expire and stages remain',()=>{
 let casts=0
 const charged=Object.values(moves).filter(m=>m.delay)
 for(const original of charged)for(const sky of skies)for(const n of [1,2]){
  const {b,u,v:foe,observer,g}=plainFight({weather:sky}),m=moveInWeather(original,sky)
  const v=m.target==='ally'?g:foe
  if(m.p<0)v.hp-=100
  u.moves=[m.name,'Harden','Growl','Tackle']
  u.status={reflect:n};u.stages={spAttack:n,attack:-n}
  const t=where(b,v)
  const key=m.name+' · '+sky+' · '+n
  assert.ok(validTarget(b,u,m,t),key)
  const p=preview(b,u,m,t)
  const row=p.rows.find(q=>q.uid===v.uid)
  assert.ok(row,key)
  const special=m.category==='Special'
  if(row.offense!=null)assert.equal(row.offense,special?(n===1?63:84):(n===1?24:18),key)
  // The trainer estimates each cast with a light projection, separately
  // from the player's full preview. Both must account for the user's last turn.
  const originalUser=structuredClone(u)
  const launcher=launchStats(u,m)
  assert.equal(!!launcher.status.reflect,!m.delay||n>1,key+' timed shield')
  assert.deepEqual(launcher.stages,u.stages,key+' stages')
  if(row.offense!=null)assert.equal(forecast(b,launcher,m,v).offense,row.offense,key)
  assert.deepEqual(u,originalUser,key)
  if(m.delay)observer.at=1
  assert.ok(act(b,m,t.i),key)
  if(m.delay){
   assert.equal(b.casts.length,1,key)
   const order=incoming(b).find(c=>c.uid===u.uid)
   assert.equal(order.tick,m.delay-1,key)
   const packet=orderImpact(b,order)
   assert.equal(packet.hits.find(h=>h.uid===v.uid).damage,-row.delta||0,key)
   const projection=projectCharge(b,b.casts[0]).after
   assert.equal(unit(projection,v.uid).hp,row.hp,key)
   assert.ok(wait(b,false))
   casts++
  }
  assert.equal(b.casts.length,0,key)
  assert.equal(v.hp,row.hp,key)
  if(row.landing!=null)assert.equal(row.landing,v.i,key)
  if(m.name==='Solar Beam'&&sky==='Clear'){
   assert.equal(row.offense,n===1?63:84)
   assert.equal(v.max-v.hp,n===1?59:69)
  }
 }
 assert.equal(casts,charged.length*12-2)
})

test('A special attack drop after launch changes damage but leaves both scheduled ticks alone',()=>{
 const {b,u,v,observer}=plainFight()
 u.moves=['Solar Beam','Water Gun','Bubble','Growl']
 v.moves=['Snarl','Tackle','Charm','Swift']
 v.at=5;observer.at=55
 const initial=preview(b,u,moves['Solar Beam'],where(b,v))
 assert.ok(act(b,moves['Solar Beam'],v.i))
 const tick=b.casts[0].at,ready=u.at
 assert.ok(act(b,moves.Snarl,u.i))
 assert.equal(u.stages.spAttack,-1)
 assert.equal(u.at,ready)
 assert.equal(tick,initial.delay)
 assert.equal(b.casts.length,0)
 assert.ok(v.max-v.hp < -initial.rows.find(q=>q.uid===v.uid).delta)
 assert.equal(v.max-v.hp,forecast(b,u,moves['Solar Beam'],v).power)
})

test('At maximum Speed an extra turn does not retime a pending attack, including interruption and instant Solar Beam in sun',()=>{
 for(const raw of Object.values(moves).filter(m=>m.delay))for(const weather of ['Clear','Sun']){
  for(const interrupt of [false,true]){
   const {b,u,v,g}=plainFight({weather})
   u.speed=135;u.stages={speed:6,spAttack:1,defense:-2};u.moves=[raw.name]
   g.at=1
   const m=moveInWeather(raw,weather),t=where(b,v)
   const ticks=37
   const receipt=preview(b,u,m,t)
   assert.equal(receipt.turn.ticks,ticks)
   const order=timeline(b,12,null,{move:raw,aim:t})
   assert.equal(order.slice(1).find(a=>a.uid===u.uid).tick,ticks)
   assert.equal(speedDelay(b,u),37)
   assert.ok(act(b,m,v.i))
   assert.equal(u.at,ticks)
   assert.equal(active(b),g)
   if(m.delay){
    assert.equal(b.casts[0].at,m.delay)
    assert.equal(v.hp,v.max)
    if(interrupt){
     // A separate opponent flinches the caster after commitment.
     v.at=b.time+1;v.moves=['Bite']
     assert.ok(wait(b,false));assert.equal(active(b),v)
     assert.ok(act(b,moves.Bite,u.i))
     assert.equal(b.casts.length,0)
     assert.equal(v.hp,v.max)
     assert.ok(b.log.some(s=>s.includes('lost its charge')))
     assert.ok(u.at>=ticks)
     assert.deepEqual(u.stages,{speed:6,spAttack:1,defense:-2})
     continue
    }
   }else assert.ok(v.hp<v.max)
   assert.ok(wait(b,false))
   assert.equal(active(b),u)
   assert.equal(b.time,ticks)
   if(m.delay>ticks){
    assert.equal(b.casts[0].at,m.delay)
    assert.equal(v.hp,v.max)
    assert.ok(wait(b,false))
   }
   assert.equal(b.casts.length,0)
   assert.equal(v.hp,receipt.rows.find(a=>a.uid===v.uid).hp)
   assert.deepEqual(u.stages,{speed:6,spAttack:1,defense:-2})
  }
 }
})
test('Recharge, sleep and flinch skip only their own activations and never spend stat stages',()=>{
 for(const name of ['recharge','sleep','flinch']){
  const {b,u,g,v}=plainFight()
  const stages={speed:2,defense:-3,attack:4}
  u.stages={...stages};u.moves=['Hyper Beam'];g.at=1
  if(name==='recharge')assert.ok(act(b,moves['Hyper Beam'],v.i))
  else{u.status[name]=2;assert.ok(wait(b,false))}
  for(let i=0;active(b)!==u&&i<30;i++)assert.ok(wait(b,false))
  assert.equal(active(b),u)
  assert.deepEqual(u.stages,stages)
  assert.equal(u.status[name],undefined)
  assert.ok(b.events.some(e=>e.kind==='skip'&&e.uid===u.uid&&e.causes.includes(name)),name)
 }
})
