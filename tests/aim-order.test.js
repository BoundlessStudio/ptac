import assert from 'node:assert/strict'
import test from 'node:test'
import {plainFight} from './combat-fixture.mjs'
import {incomingBattle} from './field-fixture.mjs'
import {moves,moveInWeather} from '../src/rules.js'
import {act,active,itemMove,timeline,where,unit,wait,speedDelay,validTarget} from '../src/combat.js'
import {fieldOrder,aimedOrders,orderPanel,pendingAim} from '../src/orders.js'
import {initiativeQueue} from '../src/ui.js'
import {preview} from '../src/planning.js'
import {bannerState,waveNote} from '../src/objectives.js'

function read(b,m,t){
 const {projected,orders}=aimedOrders(b,m,t)
 const strip=initiativeQueue(b,9,orders,m,t,projected)
 const panel=fieldOrder(b,m,t)
 const turns=panel.filter(e=>e.kind==='turn').map(({uid,tick})=>({uid,tick}))
 assert.deepEqual(turns,timeline(b,9,null,{move:m,aim:t}))
 const entries=strip.filter(e=>e.uid&&!e.reason).map(({uid,tick})=>({uid,tick}))
 assert.deepEqual(entries,turns.slice(0,entries.length))
 return {turns,strip,panel}
}

test('All instant and recharge moves forecast turn order after impact, including a KO or waking a sleeper',()=>{
 let cases=0
 for(const raw of Object.values(moves))for(const hp of [1,320]){
  const {b,u,v,g,w,y}=plainFight({weather:'Sun',fieldLimit:3})
  const m=moveInWeather(raw,b.weather)
  if(m.delay)continue
  b.nextRound=10000
  u.moves=[m.name,...['Tackle','Growl','Swift','Agility'].filter(k=>k!==m.name).slice(0,3)]
  v.hp=hp;v.at=18;w.at=25;y.at=40
  if(hp>1)v.status.sleep=2
  g.hp-=35
  const t=!m.r?where(b,u):m.target==='ally'?where(b,g):m.target==='empty'?b.tiles[37]:where(b,v)
  assert.ok(validTarget(b,u,m,t),m.name)
  const original=structuredClone(b)
  const {turns}=read(b,m,t)
  assert.deepEqual(b,original,m.name)
  assert.deepEqual(turns.shift(),{uid:u.uid,tick:0})
  assert.ok(act(b,m,t.i))
  assert.ok(!b.end)
  // New arrivals have their own forecast. They become inspectable
  // only after the action, never invent a portrait in the current UI.
  const now=timeline(b,20).filter(r=>unit(original,r.uid)).slice(0,turns.length)
   .map(({uid,tick})=>({uid,tick:tick+b.time}))
  assert.deepEqual(turns,now,m.name+' '+hp+' HP')
  cases++
 }
 assert.ok(cases>420)
})

test('Thunder Wave removes a charge and pushes the missed turn back. Cancelling restores both',()=>{
 const {b,a,v,w}=incomingBattle()
 const m=moves['Thunder Wave'],t=where(b,v)
 const start=structuredClone(b),ordinary=read(b)
 const aimed=read(b,m,t)
 assert.deepEqual(b,start)
 assert.deepEqual(aimed.panel.filter(e=>e.kind==='impact').map(e=>e.order.uid),[w.uid])
 assert.deepEqual(aimed.strip.filter(e=>e.impact).map(e=>e.impact.uid),[w.uid])
 assert.equal(aimed.panel.find(e=>e.kind==='skip'&&e.uid===v.uid).tick,v.at)
 assert.equal(aimed.turns.find(e=>e.uid===v.uid).tick,v.at+speedDelay(b,v))
 assert.deepEqual(read(b),ordinary)
 assert.ok(act(b,m,t.i))
 assert.equal(b.casts.some(c=>c.uid===v.uid),false)
 assert.equal(a.energy,a.cap-m.c)
})

test('A special stat drop changes the projected damage of a pending attack, never its impact tick',()=>{
 const {b,a,v}=incomingBattle()
 const m=moves.Snarl
 a.moves=['Snarl','Tackle','Growl','Quick Attack']
 b.casts.length=1
 const look=(m,t)=>fieldOrder(b,m,t).find(e=>e.kind==='impact')
 const pending=look(),reduced=look(m,where(b,v))
 assert.equal(reduced.tick,pending.tick)
 const loss=row=>row.hits.find(h=>h.uid===a.uid).damage
 assert.ok(loss(reduced)<loss(pending))
 assert.deepEqual(look(),pending)
 const hp=a.hp
 assert.ok(act(b,m,v.i))
 assert.notEqual(active(b),a)
 assert.ok(wait(b,true))
 assert.equal(a.hp,hp-loss(reduced))
})

test('Charge KO labels use HP after the aimed heal or hit. Cancelling restores both forecasts',()=>{
 for(const heal of [true,false]){
  const {b,u,v,g}=plainFight()
  const m=heal?itemMove('Potion'):moves.Swift,target=heal?u:v,source=heal?v:g
  u.moves=['Swift','Harden','Agility','Tackle']
  g.i=38;b.bag.Potion=2
  b.casts=[{uid:source.uid,name:'Hydro Pump',at:16,i:target.i,first:true,full:true}]
  target.hp=heal?27:58
  const before=structuredClone(b),aim=where(b,target)
  const label=(...args)=>orderPanel(b,...args).match(/<li class="impact-order">[\s\S]*?<\/li>/)[0]
  const initial=label(),projected=label(m,aim)
  assert.equal(initial.includes(target.name+' KO'),heal)
  assert.equal(projected.includes(target.name+' KO'),!heal)
  assert.equal(label(),initial)
  assert.deepEqual(b,before)
  assert.ok(act(b,m,aim.i))
  assert.equal(target.hp,heal?20:0)
 }
})

test('Breaking the barrier changes the next attack to the exposed beacon in the new weather',()=>{
 const {b,u,g}=plainFight({objective:'siege'})
 Object.assign(b,{goal:37,goalMax:200,goalHP:124,barrier:'Fire',weather:'Sun'})
 g.i=36
 u.moves=['Water Gun','Harden','Agility','Tackle']
 b.casts=[{uid:g.uid,name:'Hydro Pump',at:16,i:b.goal,first:true,full:true}]
 const m=moves['Water Gun'],t=b.tiles[b.goal],before=structuredClone(b)
 const label=(...args)=>fieldOrder(b,...args).find(e=>e.kind==='impact').layer
 assert.equal(label(),'Fire barrier −4 HP · Rain weather')
 assert.equal(label(m,t),'Beacon −56 HP')
 assert.deepEqual(b,before)
 assert.ok(act(b,m,t.i))
 assert.equal(b.goalHP,64)
 assert.equal(b.weather,'Rain')
})

test('An aimed KO can clear a banner and free the next reinforcement tile in the same move',()=>{
 const {b,u,v}=plainFight({objective:'control'})
 Object.assign(b,{goal:u.i,wave:{id:1,i:v.i,round:2}})
 u.moves=['Tackle','Harden','Agility','Swift']
 v.hp=1
 const m=moves.Tackle,t=where(b,v)
 const conditions=(...args)=>fieldOrder(b,...args).find(e=>e.kind==='round').conditions
 assert.deepEqual(conditions(m,t),['Bulbasaur arriving','Holding · 0/3'])
 assert.deepEqual(conditions(),['Bulbasaur blocked','Contested · 0/3'])
 assert.ok(act(b,m,t.i))
 assert.equal(bannerState(b).text,'Holding')
 assert.match(waveNote(b),/Bulbasaur arriving/)
})

test('Only an equipped and affordable charge previews its impact. It must beat the closing tick',()=>{
 for(const objective of ['guard','block','survive','escape']){
  const {b,u,v}=plainFight({objective,weather:'Thunder'})
  const m=moves['Solar Beam']
  b.round=5;b.nextRound=m.delay+1;b.wave=null;b.lightning=u.i
  u.moves=['Agility','Tackle','Thunder','Harden']
  assert.equal(pendingAim(b,m),undefined,'unequipped')
  u.moves[0]=m.name;u.energy=m.c-1
  assert.equal(pendingAim(b,m),undefined,'short one EP')
  u.energy=m.c
  assert.equal(pendingAim(b,m).tick,m.delay)
  assert.equal(fieldOrder(b,m).find(e=>e.kind==='preview').tick,m.delay)
  assert.ok(!fieldOrder(b).some(e=>e.kind==='preview'))
  b.nextRound=m.delay
  b.casts=[{uid:v.uid,i:u.i,name:'Blizzard',at:b.nextRound}]
  const panel=orderPanel(b,m)
  assert.ok(panel.includes(objective==='escape'?'Reach the exit before this point':'Keep defending through this point'))
  assert.ok(panel.includes('End of round 5'))
  assert.ok(panel.includes('Lightning'))
  assert.ok(!panel.includes('Blizzard')&&!panel.includes('Solar Beam'))
  assert.deepEqual(fieldOrder(b,m).map(e=>e.kind),['turn','round','impact'])
  const hp=u.hp
  assert.ok(wait(b,true))
  assert.equal(b.time,m.delay)
  assert.equal(b.end,objective==='escape'?'loss':'win')
  assert.equal(u.hp,hp-12)
 }
})

test('Healing, a Speed change and a legal interruption in turn order agree with the resolved charge',()=>{
 for(const healing of [false,true]){
  const {b,u,v,g}=plainFight()
  const source=healing?g:v
  u.hp-=100
  u.moves=['Thunder Wave','Agility','Growl','Harden']
  b.casts=[{uid:source.uid,name:healing?'Dawn chorus':'Blizzard',at:22,i:u.i,first:true,full:true}]
  const before=structuredClone(b),html=orderPanel(b)
  const order=fieldOrder(b).find(e=>e.kind==='impact')
  const hit=order.hits.find(h=>h.uid===u.uid)
  assert.equal(hit.ko,false)
  assert.ok(html.includes('Pikachu '+(healing?'+':'−')+Math.abs(hit.damage)+' HP · '+(healing?'Regen':'Speed −32%')))
  assert.equal(html.includes('Preview Thunder Wave'),!healing)
  assert.deepEqual(b,before)
  // Wait without Guard so the charge is the same one shown in the panel.
  const hp=u.hp
  assert.ok(wait(b,false))
  assert.equal(u.hp,hp-hit.damage)
  assert.ok(u.status[healing?'regen':'slow'])
 }
})

test('A charged move must not remove a future target or reveal a KO before its impact',()=>{
 const {b,u,v}=plainFight()
 const m=moves['Sky Attack']
 u.moves=['Sky Attack','Growl','Tackle','Agility']
 v.hp=1;v.at=13
 const t=where(b,v)
 assert.ok(preview(b,u,m,t).rows.find(r=>r.uid===v.uid).ko)
 const {turns,panel}=read(b,m,t)
 assert.equal(turns[1].uid,v.uid)
 assert.equal(panel.find(e=>e.kind==='preview').tick,m.delay)
 assert.ok(act(b,m,t.i))
 assert.equal(active(b).uid,v.uid)
})
