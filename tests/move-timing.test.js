import assert from 'node:assert/strict'
import test from 'node:test'
import {field,plainFight} from './combat-fixture.mjs'
import {moves,moveTiming,moveInWeather,moveInfo,skies} from '../src/rules.js'
import {active,act,actions,unit,where,move,movement,terrainCost,wait,undo,speedDelay,forecast,timeline,queuedMove,withReplacementChoice,
 switchPlan,projectSwitch,switchPokemon,itemMove,sendReplacement,replacements,medicinePlan} from '../src/combat.js'
import {plan} from '../src/ai.js'
import {reviewPlan} from '../src/strategy.js'
import {requests,storyline} from '../src/story.js'
import {createMon,getLearn} from '../src/roster.js'
import {opponentsFor,newCampaign} from '../src/campaign.js'
import {restoreSave,validSave} from '../src/saves.js'
import {fieldOrder,orderPanel,pendingAim} from '../src/orders.js'
import {incoming,preview,routeInfo,threatMap,orderImpact} from '../src/planning.js'
import {initiativeQueue} from '../src/ui.js'
import {conditionMarks,conditionDetails} from '../src/status-ui.js'
import {guideText} from '../src/battle-moves.js'

const charged=['Astral storm','Meteor','Skull Bash','Sky Attack','Solar Beam','Starfall']
const recharge=['Blast Burn','Giga Impact','Hyper Beam']
const json=o=>JSON.parse(JSON.stringify(o))
const gearUp=(u,name)=>{u.moves=[name,'Quick Attack','Harden','Tackle'];u.energy=u.cap=6}
const party=()=>{
 const c=newCampaign(483)
 c.order=[0,1,2,3]
 c.caught=[143,6,9,7];c.seen=c.caught.slice()
 c.box=c.caught.map(id=>createMon(id,30))
 const f=field({fieldLimit:2,team:c.box,enemy:[130,84]})
 const {b,u,g,v}=f
 gearUp(u,'Hyper Beam')
 g.at=7;v.hp=v.max=500
 return {...f,data:{version:2,c,b,ctx:{main:0},home:false}}
}
test('All 257 moves have exactly one timing, with only six charges and three recharge attacks',()=>{
 for(const sky of skies){
  const list=Object.values(moves).map(m=>moveInWeather(m,sky))
  assert.equal(list.length,257)
  assert.deepEqual(list.filter(m=>moveTiming(m)==='Charge').map(m=>m.name).sort(),charged.filter(n=>sky!=='Sun'||n!=='Solar Beam'))
  assert.deepEqual(list.filter(m=>moveTiming(m)==='Recharge').map(m=>m.name).sort(),recharge)
  assert.equal(list.filter(m=>moveTiming(m)==='Instant').length,sky==='Sun'?249:248)
  assert.ok(list.every(m=>!m.delay||!m.recharge))
 }
 for(const name of ['Thunderbolt','Hydro Pump','Earthquake','Thunder','Blizzard','Storm Bolt','Rock Slide','Fly','Dig']){
  const m=moves[name]
  assert.equal(moveTiming(m),'Instant')
  const {b,u,v,g}=plainFight()
  gearUp(u,name);g.at=10
  const target=m.target==='empty'?b.tiles[37]:where(b,v)
  const p=preview(b,u,m,target)
  assert.equal(p.delay,0,name)
  assert.ok(act(b,m,target.i),name)
  assert.equal(active(b),g)
  assert.equal(b.casts.length,0)
  assert.ok(b.events.some(e=>e.type==='cast'&&e.name===name))
  assert.ok(!u.status.recharge)
 }
})
test('Fast flocks and the bakery beacon avoid stacked instant bursts without changing encounter rolls',()=>{
 const c=newCampaign(73)
 for(const q of storyline.filter(q=>q.openingMoves)){
  const ctx={main:q.n}
  const team=opponentsFor(c,ctx,q)
  const original=opponentsFor(c,ctx,{...q,openingMoves:null})
  assert.deepEqual(team.map(({moves,...m})=>m),original.map(({moves,...m})=>m))
  const choices=q.n===17?[[77,'Flame Wheel','Falling sun'],[136,'Mystical Fire','Falling sun']]:
   [[142,'Ancient Power','Rock Slide'],[18,'Fly','Skyfall']]
  for(const [id,fast,prior] of choices){
   const m=team.find(v=>v.id===id)
   assert.equal(new Set(m.moves).size,4)
   assert.ok(m.moves.includes(fast)&&getLearn(m).includes(fast))
   assert.ok(!m.moves.includes(prior))
   assert.ok(original.find(v=>v.id===id).moves.includes(prior))
  }
 }
 assert.deepEqual(storyline.filter(q=>q.openingMoves).map(q=>q.n),[17,24,26,27])
 assert.deepEqual(storyline[27].enemy,[18,130,123,142,6,149])
})
test('The last Gym separates its two immediate finishers and still fields all six opponents',()=>{
 const q=storyline[30],team=opponentsFor(newCampaign(73),{main:q.n},q)
 const attacks=list=>list.flatMap(v=>v.moves.filter(k=>moves[k].recharge))
 assert.deepEqual(team.map(v=>v.id),[6,9,3,149,130,65])
 assert.deepEqual(attacks(team.slice(0,3)),['Blast Burn'])
 assert.deepEqual(attacks(team.slice(3)),['Hyper Beam'])
})
test('Only Zapdos opens with Thunder at Lightning Rod in either guardian order',()=>{
 const q=requests.find(q=>q.edict==='current'),first=requests.find(q=>q.edict==='storm')
 for(const second of [false,true]){
  const c=newCampaign(817),ctx={side:q.n}
  if(second)c.side.push(first.n)
  const team=opponentsFor(c,ctx)
  assert.deepEqual(team.map(m=>m.id),[145,101,82])
  assert.equal(team[0].level,second?first.level+2:q.level)
  assert.deepEqual(team.filter(m=>m.moves.includes('Thunder')).map(m=>m.id),[145])
  assert.ok(team[1].moves.includes('Hyper Beam')&&team[2].moves.includes('Metal Sound'))
  for(const m of team){
   assert.equal(new Set(m.moves).size,4)
   assert.ok(m.moves.every(k=>getLearn(m).includes(k)))
   assert.ok(m.moves.some(k=>moves[k].p>0&&moves[k].c===1))
  }
  // This matchup is specific to the sanctuary. The same two Pokémon
  // still know Thunder in ordinary encounters.
  const other=opponentsFor(c,ctx,{...q,level:team[0].level,edict:'storm'})
  assert.ok(other.slice(1).every(m=>m.moves.includes('Thunder')))
  assert.deepEqual(team.slice(1).map(({moves,...v})=>v),other.slice(1).map(({moves,...v})=>v))
 }
})
test('Campaign trainer examples have exactly four learned moves and retain a cheap attack',()=>{
 const c=newCampaign(73),shown=new Set()
 for(const q of [...requests,...storyline]){
  if(q.wild||q.edict)continue
  const ctx=storyline.includes(q)?{main:q.n}:{side:q.n}
  for(const m of opponentsFor(c,ctx,q)){
   const picked=m.moves.filter(k=>recharge.includes(k)||['Skull Bash','Sky Attack'].includes(k))
   if(!picked.length)continue
   assert.equal(new Set(m.moves).size,4)
   assert.ok(m.moves.some(k=>moves[k].c===1&&moves[k].p>0),'missing cheap attack for #'+m.id)
   for(const k of picked){assert.ok(getLearn(m).includes(k));shown.add(k)}
  }
 }
 assert.deepEqual([...shown].sort(),[...recharge,'Sky Attack','Skull Bash'].sort())
})
test('A charged move telegraphs the correct tiles before impact. Walking away or interrupting protects the target',()=>{
 for(const k of charged)for(const reply of ['dodge','interrupt','stay']){
  const {b,u,v,g,observer,w,y}=plainFight()
  gearUp(u,k);gearUp(v,'Thunder Wave')
  const m=moves[k],t=where(b,v),hp=v.hp
  // Keep the rest of the board clear for long line and burst moves.
  g.i=8;w.i=10;y.i=87;v.at=4;observer.at=60
  const p=preview(b,u,m,t)
  assert.equal(pendingAim(b,m).tick,m.delay)
  assert.ok(p.turn.before.includes(v.uid))
  assert.ok(act(b,m,t.i))
  assert.equal(active(b),v)
  assert.equal(v.hp,hp)
  const order=incoming(b)[0]
  assert.deepEqual(order.cells,p.cells,k)
  assert.equal(order.tick,m.delay-4)
  assert.ok(fieldOrder(b).some(e=>e.kind==='impact'&&e.tick===order.tick))
  assert.equal(switchPlan(b,u,g),undefined)
  if(reply==='dodge')assert.ok(move(b,52))
  if(reply==='interrupt')assert.ok(act(b,moves['Thunder Wave'],u.i))
  else assert.ok(wait(b,false))
  assert.equal(b.casts.length,0,k)
  assert.equal(v.hp,reply==='stay'?p.rows.find(r=>r.uid===v.uid).hp:hp,k+' '+reply)
  assert.equal(b.log.some(s=>s.includes('lost its charge')),reply==='interrupt')
 }
})
test('A snared target can evade a charged hit by one legal tile, even in snow',()=>{
 const {b,u,v}=plainFight({weather:'Snow',team:[25],enemy:[84]})
 u.steps=2
 b.tiles[47].kind='water'
 b.tiles[59].prop='tree'
 const open=movement(b,u)
 assert.equal(terrainCost(b,u,b.tiles[37]),2)
 assert.equal(open.has(47),false)
 u.status.snare=2
 b.casts=[{uid:v.uid,name:'Sky Attack',i:u.i,at:35}]
 assert.ok(incoming(b)[0].cells.includes(u.i))
 const paths=movement(b,u)
 assert.deepEqual([...paths],[[37,[37]]])
 const route=routeInfo(b,u,b.tiles[37],paths.get(37),incoming(b))
 assert.equal(route.budget,1)
 assert.equal(route.cost,1)
 assert.equal(terrainCost(b,u,b.tiles[47]),3)
 assert.ok(move(b,37)&&undo(b)&&move(b,37))
 assert.ok(wait(b,false))
 assert.equal(b.casts.length,0)
 assert.equal(u.hp,u.max)
})
test('Solar Beam chooses its timing at launch. Sunlight cannot pull an existing cast forward',()=>{
 for(const sky of ['Sun','Clear']){
  const {b,u,g,v}=plainFight({weather:sky})
  gearUp(u,'Solar Beam');g.at=9
  const hp=v.hp,m=moves['Solar Beam']
  const sun=sky==='Sun'
  assert.equal(actions(u,b)[0].delay,sun?0:42)
  assert.equal(!!pendingAim(b,m),!sun)
  assert.ok(act(b,m,v.i))
  assert.equal(b.casts.length,sun?0:1)
  assert.equal(v.hp<hp,sun)
  b.weather=sun?'Clear':'Sun'
  if(!sun)assert.equal(incoming(b)[0].tick,33)
  wait(b,false)
  assert.equal(b.casts.length,0)
  assert.ok(v.hp<hp)
  assert.ok(!u.status.recharge)
 }
})
test('Immediate heavy attacks pay EP once and lose exactly the next scheduled turn, even on a KO or immunity',()=>{
 for(const k of recharge)for(const variant of ['hit','KO','immune','haste','slow']){
  if(k==='Blast Burn'&&variant==='immune')continue
  const {b,u,g,v}=plainFight({fieldLimit:3})
  gearUp(u,k);g.at=8
  if(variant==='KO')v.hp=1
  if(variant==='immune')v.types=['Ghost']
  if(['slow','haste'].includes(variant))u.status[variant]=1
  const hp=v.hp,m=moves[k],t=where(b,v),original=json(b)
  const p=preview(b,u,m,t),skip=speedDelay(b,u),ready=skip+speedDelay(b,{...u,status:{}})
  assert.equal(p.turn.skip,skip)
  assert.equal(p.turn.ticks,ready)
  assert.equal(p.delay,0)
  assert.match(moveInfo(m),/Recharge.*skip next turn/i)
  assert.match(guideText(b,u,m),/Recharge/)
  assert.equal(pendingAim(b,m),undefined)
  for(const aim of [undefined,t]){
   const planned=fieldOrder(b,m,aim)
   assert.equal(planned.find(e=>e.kind==='skip').tick,skip)
   assert.equal(initiativeQueue(b,12,[],m,aim).find(e=>e.reason==='Recharging').tick,skip)
   assert.match(orderPanel(b,m,aim),/Preview · Recharging · Misses this turn/)
  }
  assert.deepEqual(json(b),original)
  assert.ok(act(b,m,t.i))
  assert.equal(u.energy,6-m.c)
  assert.equal(v.hp,p.rows.find(r=>r.uid===v.uid).hp)
  assert.equal(v.hp===hp,variant==='immune')
  assert.equal(v.hp===0,variant==='KO')
  assert.equal(u.status.recharge,1)
  assert.equal(u.at,skip)
  assert.equal(b.casts.length,0)
  assert.match(conditionMarks(u),/Recharging/)
  assert.match(conditionDetails(u),/skips next turn/i)
  assert.equal(threatMap(b,u).size,0)
  assert.ok(fieldOrder(b).some(e=>e.reason==='Recharging'&&e.tick===skip-b.time))
  assert.ok(!timeline(b,20).some(e=>e.uid===u.uid&&e.tick+b.time<ready))
  for(let i=0;i<40&&active(b)!==u;i++)assert.ok(wait(b,false))
  assert.equal(active(b),u)
  assert.equal(b.time,ready)
  assert.equal(u.energy,6-m.c)
  assert.equal(u.status.alert,undefined)
  assert.equal(u.status.recharge,undefined)
  assert.equal(b.log.filter(s=>s===u.name+' is recharging.').length,1)
  assert.equal(u.turns,3)
 }
})
test('Interrupts and displacement cannot cancel recharge. Weather can change the interval after it',()=>{
 for(const reply of ['Thunder Wave','Sing','Gust','Sunny Day','Rain Dance']){
  const {b,u,g,v}=plainFight({fieldLimit:3})
  const m=moves[reply],sky=m.effect==='weather',tile=u.i
  g.i=27;v.at=8
  if(sky)u.passive=reply==='Sunny Day'?'Chlorophyll':'Swift swim'
  gearUp(u,'Hyper Beam');gearUp(v,reply)
  assert.ok(act(b,moves['Hyper Beam'],v.i))
  assert.equal(active(b),v)
  const due=u.at
  assert.equal(due,100)
  assert.ok(act(b,m,sky?v.i:u.i),reply)
  assert.equal(u.at,due)
  assert.equal(u.status.recharge,1,reply)
  assert.equal(u.i!==tile,reply==='Gust')
  if(sky)assert.equal(b.weather,m.arg)
  const disabled=reply==='Thunder Wave'||reply==='Sing'
  if(disabled)assert.equal(u.status[m.effect],1)
  const skips=[]
  const next=timeline(b,32,u.uid,{skips}).at(-1)
  assert.deepEqual(skips.filter(s=>s.uid===u.uid),[{uid:u.uid,tick:due-b.time,reason:'Recharging'}])
  const ready=b.time+next.tick
  assert.equal(ready,sky?174:200,reply)
  for(let i=0;i<40&&active(b)!==u;i++)assert.ok(wait(b,false))
  assert.equal(active(b),u)
  assert.equal(b.time,ready,reply)
  assert.equal(u.status.recharge,undefined)
  assert.equal(!!u.status.alert,disabled)
  assert.equal(u.turns,3)
 }
})
test('A recharge move has more immediate power than a standard move in its own category',()=>{
 const {b,u,v}=plainFight()
 for(const [k,other] of [['Hyper Beam','Swift'],['Giga Impact','Body Slam'],['Blast Burn','Flamethrower']]){
  assert.equal(moves[k].category,moves[other].category)
  assert.equal(moves[k].type,moves[other].type)
  assert.ok(forecast(b,u,moves[k],v).power>1.5*forecast(b,u,moves[other],v).power,k)
 }
})
test('Recovery survives a save and Full Restore. A partner may switch without buying the user a free turn',()=>{
 const {b,u,g,v,data}=party()
 u.status.burn=3;u.hp-=10;b.bag['Full Restore']=1
 assert.ok(act(b,moves['Hyper Beam'],v.i))
 assert.equal(active(b),g)
 assert.ok(validSave(json(data)))
 const restored=restoreSave(json(data)),ally=unit(restored.b,u.uid)
 assert.ok(ally.status.recharge)
 const before=b.time,skip=u.at
 assert.ok(act(restored.b,itemMove('Full Restore'),ally.i))
 assert.equal(ally.status.recharge,1)
 assert.equal(ally.status.burn,undefined)
 assert.equal(ally.at,skip)
 const reserve=b.units.find(x=>x.reserve)
 assert.ok(switchPokemon(b,reserve.uid))
 assert.ok(b.time>before)
 assert.equal(u.at,skip)
 assert.equal(u.status.recharge,1)
 assert.equal(v.status.recharge,undefined)
 for(const tweak of [
  (b,u)=>u.status.recharge=2,(b,u)=>u.status.recharge=0,
  (b,u)=>b.cur=u.uid,(b,u)=>u.hp=0,
  (b,u)=>b.units.find(x=>x.reserve).status.recharge=1,
  (b,u)=>u.undo=[u.i,u.dir,u.hp,{recharge:1}]
 ]){
  const bad=json(data)
  tweak(bad.b,bad.b.units[0]);assert.ok(!validSave(bad),tweak.toString())
 }
})
test('No player operation can bypass recovery, even if a stale prompt tries to target the caster',()=>{
 const {b,u,v}=party()
 const reserve=b.units.find(x=>x.reserve)
 reserve.hp--;b.bag.Potion=1
 u.status.recharge=1;u.undo=[u.i,u.dir,u.hp,{}]
 const before=json(b)
 assert.match(switchPlan(b,u,reserve).reason,/recharge/i)
 assert.equal(projectSwitch(b,reserve.uid),undefined)
 assert.equal(switchPokemon(b,reserve.uid),false)
 assert.equal(medicinePlan(b,reserve.uid,'Potion'),undefined)
 assert.equal(act(b,moves['Hyper Beam'],v.i),false)
 assert.equal(wait(b),false)
 assert.equal(undo(b),false)
 assert.equal(move(b,37),false)
 assert.deepEqual(json(b),before)
})
test('A forced ally replacement can interrupt the queue without removing the caster’s debt',()=>{
 const {b,u,v,g,data}=party()
 gearUp(u,'Blast Burn')
 g.i=v.i+11;g.hp=1
 assert.ok(withReplacementChoice(b,()=>act(b,moves['Blast Burn'],v.i)))
 assert.equal(b.replacement,g.uid)
 assert.equal(active(b),u)
 assert.ok(validSave(json(data)))
 const {b:resume}=restoreSave(json(data))
 assert.equal(replacements(resume).length,2)
 assert.ok(sendReplacement(resume,replacements(resume)[1].uid))
 const caster=unit(resume,u.uid)
 assert.equal(caster.status.recharge,1)
 const expected=caster.at+speedDelay(resume,caster)
 for(let i=0;i<24&&active(resume)!==caster;i++)assert.ok(wait(resume,false))
 assert.equal(resume.time,expected)
 assert.ok(!caster.status.recharge)
})
test('An old Hyper Beam already in the queue resolves once at its paid power',()=>{
 const {b,u,g,v,data}=party()
 u.at=90;b.cur=g.uid;g.at=0;u.energy=1
 b.casts=[{uid:u.uid,name:'Hyper Beam',at:40,i:v.i,full:true}]
 const old=restoreSave(json(data)).b,cast=old.casts[0],caster=unit(old,u.uid),target=unit(old,v.uid)
 assert.equal(queuedMove(cast).p,38)
 const hit=orderImpact(old,incoming(old)[0]).hits.find(r=>r.uid===v.uid)
 const hp=target.hp
 assert.ok(wait(old,false))
 assert.equal(old.casts.length,0)
 assert.equal(hp-target.hp,hit.damage)
 assert.equal(caster.energy,1)
 assert.ok(!caster.status.recharge)
 assert.equal(old.log.filter(s=>s.includes('used Hyper Beam')).length,1)
})
test('All 29 pre-overhaul charges keep the paid cost, impact tick, damage and self effects on reload',()=>{
 // Recorded on the prior clock at tick 7. Each row gives the name, impact
 // tick, paid EP, damage to target and user, then the user's effect and turns.
 const original=[
  ['Echo burst',25,3,47,47],
  ['Comet tackle',35,4,67,0],
  ['Falling sun',44,4,61,61],
  ['Hydro Pump',24,3,46,0],
  ['Seaquake',48,4,55,55,'slow',2],
  ['Storm Bolt',32,3,53,0],
  ['Thunder',48,4,56,56],
  ['Elder grove',54,4,55,-28],
  ['Winter hush',25,3,40,0],
  ['Blizzard',45,4,58,58,'slow',3],
  ['Seismic drop',25,4,140,0],
  ['Toxic rain',32,3,33,33,'poison',3],
  ['Black bloom',42,4,53,53],
  ['Fault line',30,3,46,0],
  ['Earthquake',44,4,59,59],
  ['Cyclone',20,3,46,46],
  ['Skyfall',50,4,55,55],
  ['Mind bend',28,3,46,0],
  ['Starfall',50,4,61,61],
  ['Swarm',48,4,58,58,'poison',2],
  ['Rock Slide',34,3,47,47,'snare',2],
  ['Monolith',42,4,64,64],
  ['Afterworld',55,4,0,0],
  ['Astral storm',55,5,66,66,'marked',2],
  ['Abyss',35,4,69,117],
  ['Meteor',55,4,67,67],
  ['Dawn chorus',40,4,0,-66,'regen',3],
  ['Hyper Beam',50,5,82,0],
  ['Solar Beam',42,4,59,0]
 ]
 const c=newCampaign(483)
 c.caught=[143,6,9];c.seen=c.caught.slice();c.order=[0,1,2]
 c.box=c.caught.map(id=>createMon(id,30))
 for(const [name,at,cost,hit,self,effect,turns] of original){
  const {b,u,g,v}=plainFight({team:c.box,level:30})
  u.hp=231;u.moves=[name,'Quick Attack','Harden','Tackle']
  u.at=100;u.energy-=cost;g.at=7;g.turns=1
  b.time=7;b.cur=g.uid;b.actions=1
  b.casts=[{uid:u.uid,name,at,i:name==='Dawn chorus'?u.i:v.i,full:true,momentum:false,first:true}]
  const saved=json({version:2,c,b,ctx:{main:0},home:false})
  assert.ok(validSave(saved),name)
  const resumed=restoreSave(saved).b
  const [order]=incoming(resumed)
  assert.equal(order.tick,at-7,name)
  const projected=orderImpact(resumed,order).hits
  assert.equal(projected.find(r=>r.uid===v.uid)?.damage??0,hit,name)
  assert.equal(projected.find(r=>r.uid===u.uid)?.damage??0,self,name)
  assert.ok(wait(resumed,false),name)
  const user=unit(resumed,u.uid)
  assert.equal(resumed.casts.length,0,name)
  assert.equal(resumed.log.filter(s=>s.includes('used '+name+'.')).length,1,name)
  assert.equal(user.energy,u.energy,name)
  assert.equal(320-unit(resumed,v.uid).hp,hit,name)
  assert.equal(231-user.hp,self,name)
  assert.deepEqual(user.status,effect?{[effect]:turns}:{},name)
 }
})
test('A wild Skirmish stalemate can use a practice ball, without spending supplies in other modes or overlooking coverage',()=>{
 const {b,u,v}=field({mode:'Skirmish',objective:'duel',team:[27],enemy:[145],wild:true})
 b.round=8
 u.moves=['Mudball','Bulldoze','Dig','Dust devil']
 v.moves=['Thunder Shock','Thunder','Agility','Thunder Wave']
 const pick=plan(b)
 assert.equal(pick.m.target,'wild')
 assert.equal(pick.target,v.i)
 const noThrow=()=>assert.notEqual(plan(b).m?.target,'wild')
 b.mode='Expedition';b.objective='defeat';noThrow()
 b.mode='Skirmish';assert.equal(plan(b).m.target,'wild')
 u.energy=0
 u.moves[0]='Slash';noThrow()
 u.moves[0]='Mudball'
 v.moves[0]='Drill Peck';noThrow()
 v.moves[0]='Thunder Shock'
 v.wild=false;noThrow();v.wild=true
 b.units.push({...u,uid:3,reserve:true});noThrow();b.units.pop()
 b.bag={};noThrow()
})
test('AI prices the extra turn only against possible replies and still takes a clean finisher',()=>{
 const {b,u,g,v,w,y}=plainFight()
 u.moves=['Hyper Beam','Swift','Harden','Tackle'];u.moved=true;u.hp=132
 v.hp=100;w.i=31;y.i=26
 for(const x of [v,w,y]){x.moves=['Hydro Pump'];x.at=70}
 const choice={i:u.i,target:v.i,m:moves['Hyper Beam'],score:100}
 const before=json(b)
 const danger=reviewPlan(b,u,choice,[],true).score
 assert.equal(plan(b).m.name,'Swift')
 assert.deepEqual(json(b),before)
 assert.ok(reviewPlan(b,u,choice,[{cells:[u.i],tick:103}],true).score<danger)
 for(const x of [v,w,y])x.at=235
 const safe=reviewPlan(b,u,choice,[],true).score
 assert.ok(safe>danger)
 assert.equal(plan(b).m.name,'Hyper Beam')
 v.hp=65;v.at=1;w.hp=y.hp=0
 assert.equal(reviewPlan(b,u,choice,[],true).score,choice.score)
 assert.equal(plan(b).m.name,'Hyper Beam')
 g.at=2
 assert.ok(act(b,choice.m,choice.target))
 assert.equal(b.end,'win')
})
