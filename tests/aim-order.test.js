import assert from 'node:assert/strict'
import test from 'node:test'
import {stageApplies} from '../src/battle-stats.js'
import {plainFight} from './combat-fixture.mjs'
import {incomingBattle} from './field-fixture.mjs'
import {moves,moveInWeather} from '../src/rules.js'
import {act,active,itemMove,timeline,where,unit,wait,speedDelay,validTarget,withReplacementChoice,replacements} from '../src/combat.js'
import {fieldOrder,aimedOrders,orderPanel,pendingAim} from '../src/orders.js'
import {initiativeQueue} from '../src/ui.js'
import {preview,targetPoints} from '../src/planning.js'
import {aimHUD} from '../src/tactical-ui.js'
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

test('Bubble accounts for the opposing reserve before promising Puddles another turn',()=>{
 // Giovanni. Two partners act next, then Marowak at +55, then Puddles at +60.
 for(const cause of ['Bubble','Poison','slow reserve']){
  const {b,u,g,observer,v,w,y}=plainFight({team:[54,143,62],enemy:[112,53,34,105],fieldLimit:3})
  const reserve=b.units[6],m=moves.Bubble,t=where(b,v)
  Object.assign(u,{name:'Puddles',hp:6,energy:1,moves:['Bubble'],types:['Water'],speed:158,spAttack:120})
  Object.assign(v,{hp:235,types:['Ground','Rock'],at:114})
  g.at=8;observer.at=15;w.at=67;y.at=68
  reserve.speed=cause==='slow reserve'?70:87
  if(cause==='Poison'){
   v.types=['Normal']
   w.hp=1;w.at=2;w.turns=1;w.status.poison=1
  }
  const original=structuredClone(b),points=targetPoints(b,u,m)
  const p=preview(b,u,m,t),app={b,skill:m,target:t.i,points,optionsInRange:[...points.keys()].map(uid=>unit(b,uid))}
  if(cause!=='Poison')assert.equal(p.rows.find(row=>row.uid===v.uid).delta,-235)
  const html=aimHUD(app,t,p),{turns,panel}=read(b,m,t)
  const slow=cause==='slow reserve'
  assert.match(html,slow?/Go again before the next foe/:/Marowak acts before you/)
  const before=turns.slice(1,turns.findIndex((row,i)=>i&&row.uid===u.uid)+1)
  assert.deepEqual(before.map(row=>row.tick),slow?[8,15,60]:[8,15,cause==='Poison'?57:55,60])
  const entry=panel.find(e=>e.uid===reserve.uid)
  const cell=cause==='Poison'?w.i:v.i
  assert.equal(entry.arrival.i,cell)
  assert.notEqual(cell,reserve.i)
  assert.match(orderPanel(b,m,t),/Opponent · Incoming/)
  assert.deepEqual(b,original)
  assert.ok(act(b,m,t.i))
  for(const row of before){
   assert.deepEqual([active(b).uid,b.time],[row.uid,row.tick])
   if(row.uid!==u.uid)assert.ok(wait(b))
  }
  assert.equal(reserve.i,cell)
 }
})

test('A simultaneous knockout schedules both rival replacements and leaves our reserve choice open',()=>{
 const {b,u,g,v,w}=plainFight({team:[105,7,25,1,4],enemy:[112,53,34,105,143],fieldLimit:3})
 u.moves=['Earthquake']
 g.hp=v.hp=w.hp=1
 const original=structuredClone(b),m=moves.Earthquake,t=where(b,v)
 const {projected}=aimedOrders(b,m,t)
 assert.equal(projected.replacement,g.uid)
 assert.deepEqual(replacements(projected).map(o=>o.uid),[4,5])
 const {turns,panel}=read(b,m,t)
 assert.deepEqual(turns.slice(1,3),[{uid:9,tick:50},{uid:10,tick:50}])
 assert.ok(!turns.some(o=>o.uid===4||o.uid===5))
 assert.deepEqual(b,original)
 assert.ok(withReplacementChoice(b,()=>act(b,m,t.i)))
 assert.deepEqual(replacements(b),replacements(projected))
 for(const uid of [9,10]){
  assert.equal(unit(b,uid).i,panel.find(e=>e.uid===uid).arrival.i)
  assert.equal(unit(b,uid).at,unit(projected,uid).at)
 }
})

test('All instant and recharge moves forecast turn order after impact, including a KO or waking a sleeper',()=>{
 let cases=0
 for(const raw of Object.values(moves))for(const hp of [1,320]){
  const {b,u,v,g,w,y}=plainFight({weather:'Sun',team:[25,7,4,1],fieldLimit:3})
  const m=moveInWeather(raw,b.weather)
  if(m.delay)continue
  b.nextRound=10000
  u.moves=[m.name,...['Tackle','Growl','Swift','Agility'].filter(k=>k!==m.name).slice(0,3)]
  v.hp=hp;v.at=18;w.at=25;y.at=40
  if(hp>1)v.status.sleep=2
  g.hp-=35;u.hp-=20
  const t=!m.r?where(b,u):m.target==='wish'||m.target==='ally'?where(b,g):m.target==='empty'?b.tiles[37]:where(b,v)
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
 assert.equal(cases,2*Object.values(moves).filter(m=>!moveInWeather(m,'Sun').delay).length)
})

test('Hypnosis removes a charge and pushes the missed turn back. Cancelling restores both',()=>{
 const {b,a,v,w}=incomingBattle()
 a.moves[1]='Hypnosis'
 const m=moves.Hypnosis,t=where(b,v)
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
  u.moves=['Feint','Agility','Growl','Harden']
  if(healing)b.wishes=[{uid:g.uid,i:u.i,at:22,hp:80}]
  else while(!stageApplies(b,source,u,moves.Blizzard))b.seed++
  if(!healing)b.casts=[{uid:source.uid,name:'Blizzard',at:22,i:u.i,first:true,full:true}]
  const before=structuredClone(b),html=orderPanel(b)
  const order=fieldOrder(b).find(e=>e.kind===(healing?'wish':'impact'))
  const hit=healing?{damage:-order.order.hp,ko:false}:order.hits.find(h=>h.uid===u.uid)
  assert.equal(hit.ko,false)
  assert.ok(html.includes(healing?'Restore up to 80 HP':'Pikachu −'+hit.damage+' HP · Speed −1'))
  assert.equal(html.includes('Preview Feint'),!healing)
  assert.deepEqual(b,before)
  const hp=u.hp
  assert.ok(wait(b,false))
  assert.equal(u.hp,hp-hit.damage)
  if(healing)assert.ok(!b.wishes?.length)
  else assert.equal(u.stages.speed,-1)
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
