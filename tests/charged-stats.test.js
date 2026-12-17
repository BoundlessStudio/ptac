import assert from 'node:assert/strict'
import test from 'node:test'
import {moves,moveInWeather,skies} from '../src/rules.js'
import {act,unit,where,validTarget,forecast,projectCharge,launchStats,wait} from '../src/combat.js'
import {preview,incoming,orderImpact} from '../src/planning.js'
import {plainFight} from './combat-fixture.mjs'

test('Every charged attack agrees at aim, launch and impact as the caster’s stats expire',()=>{
 let casts=0
 const charged=Object.values(moves).filter(m=>m.delay)
 for(const original of charged)for(const sky of skies)for(const n of [1,2]){
  const {b,u,v:foe,observer,g}=plainFight({weather:sky}),m=moveInWeather(original,sky)
  const v=m.target==='ally'?g:foe
  if(m.p<0)v.hp-=100
  u.moves=[m.name,'Harden','Growl','Tackle']
  u.status={power:n,spAttackUp:n,attackDown:n}
  const t=where(b,v)
  const key=m.name+' · '+sky+' · '+n
  assert.ok(validTarget(b,u,m,t),key)
  const p=preview(b,u,m,t)
  const row=p.rows.find(q=>q.uid===v.uid)
  assert.ok(row,key)
  const special=m.category==='Special'
  if(row.offense!=null)assert.equal(row.offense,n===1&&m.delay?(special?42:36):(special?63:24),key)
  // The trainer estimates each cast with a light projection, separately
  // from the player's full preview. Both must account for the user's last turn.
  const originalUser=structuredClone(u)
  const launcher=launchStats(u,m)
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
   assert.equal(row.offense,n===1?42:63)
   if(n===1)assert.equal(v.max-v.hp,49)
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
 assert.equal(u.status.spAttackDown,2)
 assert.equal(u.at,ready)
 assert.equal(tick,initial.delay)
 assert.equal(b.casts.length,0)
 assert.ok(v.max-v.hp < -initial.rows.find(q=>q.uid===v.uid).delta)
 assert.equal(v.max-v.hp,forecast(b,u,moves['Solar Beam'],v).power)
})
