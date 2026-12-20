// Commit the first move, then give the opponent exactly one turn to
// respond before impact. Both casts use the normal clock and resolution.
// Under Sun, Solar Beam is an instant response, never a queued opening.
import assert from 'node:assert/strict'
import {plainFight} from './combat-fixture.mjs'
import {invariant} from './battle-invariants.mjs'
import {selection} from './battle-coverage.mjs'
import {moves,moveInWeather,skies} from '../src/rules.js'
import {active,act,where,unit,validTarget,restTicks} from '../src/combat.js'
import {preview,orderImpact,needsWarning} from '../src/planning.js'
import {aimedOrders} from '../src/orders.js'

const list=Object.values(moves)
const trials=[]
for(const sky of skies)for(const a of list){
 const first=moveInWeather(a,sky)
 if(!first.delay)continue
 for(const m of list)trials.push([sky,first,moveInWeather(m,sky)])
}
assert.equal(trials.length,4416)
const totals={cases:0,instant:0,competing:0,tied:0,broken:0,prevented:0,lands:0,statChange:0}
const kit=m=>[m.name,...['Tackle','Growl','Harden','Calm Mind'].filter(k=>k!==m.name).slice(0,3)]
const point=(b,u,foe,ally,m)=>m.r===0?where(b,u):m.target==='empty'?b.tiles[37]:where(b,m.target==='ally'?ally:foe)
const pick=(q,v)=>q.rows.find(r=>r.uid===v.uid)
function run(i,sky,first,response){
 const {b,u,v,g,w,observer}=plainFight({fieldLimit:3,weather:sky,enemy:response.effect==='baton'||response.effect==='pivot'?[133,35,19,1]:undefined})
 u.moves=kit(first);v.moves=kit(response)
 u.speed=72;v.speed=75
 // Sample weakened and protected targets, include ties in both-move cases.
 if(i%9===2)u.hp=8
 if(i%13===7)v.hp=7
 if(response.effect==='rest')v.hp=Math.min(v.hp,v.max-1)
 if(response.effect==='substitute')v.hp=Math.max(v.hp,1+v.max/4)
 if(response.effect==='wish'||response.effect==='baton'||response.effect==='pivot')observer.at=first.delay+2
 if(i%5===0)v.held='Lum Berry'
 if(i%9===4)u.held='Sitrus Berry'
 if(i%11===1)v.status.alert=1
 if(i%3===0)u.stages={attack:1}
 const tie=response.delay&&first.delay>=response.delay&&i%3!==1
 v.at=tie?first.delay-response.delay:1
 const start=point(b,u,v,g,first)
 assert.ok(validTarget(b,u,first,start))
 assert.ok(act(b,first,start.i))
 assert.equal(active(b),v)
 assert.equal(b.casts.length,1)
 assert.equal(b.casts[0].at,first.delay)
 const initial=JSON.stringify(b)
 const t=point(b,v,u,w,response)
 assert.ok(validTarget(b,v,response,t))
 const p=preview(b,v,response,t)
 assert.ok(p)
 assert.equal(JSON.stringify(b),initial)
 const scheduled=aimedOrders(b,response,t)
 assert.equal(JSON.stringify(b),initial)
 if(p.rows.some(r=>r.stats?.length))totals.statChange++
 // A direct reply can remove a charge now. A queued reply has to
 // survive all earlier commitments, including ties, to land at all.
 const already=v.at
 const order=scheduled.orders.find(c=>c.uid===u.uid)
 const effect=order&&!response.delay?orderImpact(scheduled.field,order):null
 if(order)assert.equal(order.tick+already,first.delay)
 if(response.delay){
  totals.competing++
  assert.ok(order)
  if(tie)totals.tied++
 }else{
  totals.instant++
  assert.equal(!!order,!pick(p,u)?.interrupted)
 }
 if(p.turn.interruption)assert.ok(needsWarning(p))
 const beforeEvents=b.events.length
 assert.ok(act(b,response,t.i))
 invariant(b)
 assert.equal(active(b).uid,observer.uid,'another actor intervened')
 assert.equal(b.casts.length,0,'unresolved commitment')
 const casts=b.events.slice(beforeEvents).filter(e=>e.type==='cast')
 const hits=(a,m)=>casts.filter(e=>e.uid===a.uid&&e.name===m.name).length
 const fired=hits(u,first),countered=hits(v,response)
 assert.equal(fired,Number(!pick(p,u)?.interrupted),'first move interruption forecast')
 assert.equal(countered,Number(!p.turn.interruption),'reply interruption forecast')
 if(!fired)totals.broken++
 if(!countered)totals.prevented++
 if(fired&&countered){
  totals.lands++
  const order=first.delay>already+response.delay?[v.uid,u.uid]:[u.uid,v.uid]
  assert.deepEqual(casts.map(e=>e.uid),order,'impact order')
 }
 if(tie)assert.equal(fired,1,'the first commitment wins an impact tie')
 if(effect){
  // No one else acts between the instant response and the impact.
  // Compare the UI's revised damage, knockback and EP with real results.
  for(const before of scheduled.field.units){
   if(!before.hp)continue
   const hit=effect.hits.find(r=>r.uid===before.uid)
   const after=unit(b,before.uid)
   assert.equal(after.hp,before.hp-(hit?.damage||0),'projected HP '+before.name)
   if(hit)assert.equal(hit.ko,after.hp===0,'projected KO '+before.name)
   assert.equal(after.i,hit?.moved??before.i,'projected landing '+before.name)
   const rest=before.reserve?Math.floor((b.time-before.restAt)/restTicks):0
   assert.equal(after.energy,Math.min(before.cap,before.energy+(hit?.energy||0)+rest),'projected EP '+before.name)
  }
 }
 totals.cases++
}
let failures=0
const groups={}
const cases=selection(trials.length)
for(const index of cases)try{run(index,...trials[index])}catch(error){
 const [sky,first,reply]=trials[index],reason=error.message.split('\n')[0]
 groups[reason]=(groups[reason]||0)+1
 if(failures++<12)console.error('node tests/battle-counterplay.mjs --case='+index,first.name,'vs',reply.name,sky,error.stack)
 if(!process.argv.includes('--diagnose'))throw error
}
console.log('Reactions to charges',totals,groups)
assert.equal(failures,0,'failed responses')
assert.equal(totals.cases,cases.length)
if(cases.length===trials.length){
 assert.equal(totals.cases,totals.instant+totals.competing)
 assert.equal(totals.cases,totals.broken+totals.prevented+totals.lands)
 for(const [key,count] of Object.entries(totals))assert.ok(count>0,key)
}
