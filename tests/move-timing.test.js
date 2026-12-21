import {fieldSave,postgame} from './kanto-fixtures.mjs'
import {missionAt,leagueEncounter} from '../src/kanto/progress.js'
import {catalogByKey,contextOf} from '../src/story.js'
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

const charged=['Future Sight','Skull Bash','Sky Attack','Solar Beam']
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
 return {...f,data:fieldSave(b)}
}
test('All 192 moves have exactly one timing, with only four charges and three recharge attacks',()=>{
 for(const sky of skies){
  const list=Object.values(moves).map(m=>moveInWeather(m,sky))
  assert.equal(list.length,192)
  assert.deepEqual(list.filter(m=>moveTiming(m)==='Charge').map(m=>m.name).sort(),charged.filter(n=>sky!=='Sun'||n!=='Solar Beam'))
  assert.deepEqual(list.filter(m=>moveTiming(m)==='Recharge').map(m=>m.name).sort(),recharge)
  assert.equal(list.filter(m=>moveTiming(m)==='Instant').length,sky==='Sun'?186:185)
  assert.ok(list.every(m=>!m.delay||!m.recharge))
 }
 for(const name of ['Thunderbolt','Hydro Pump','Earthquake','Thunder','Blizzard','Thunder Wave','Rock Slide','Fly','Dig']){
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
test('Fast flocks and Fire teams avoid overlapping bursts without changing natural rolls',()=>{
 const c=postgame(73)
 const members=[[77,'Flame Wheel','Fire Blast'],[136,'Mystical Fire','Fire Blast'],[142,'Ancient Power','Rock Slide'],[18,'Fly','Hyper Beam']]
 const q={enemy:members.map(a=>a[0]),level:44,n:15}
 const ctx={main:q.n}
 const team=opponentsFor(c,ctx,q)
 const original=opponentsFor(c,ctx,{...q,openingMoves:Object.fromEntries(members.map(([id,,k])=>[id,[0,k]]))})
 assert.deepEqual(team.map(({moves,...m})=>m),original.map(({moves,...m})=>m))
 for(const [id,fast,prior] of members){
  const m=team.find(v=>v.id===id)
  assert.equal(new Set(m.moves).size,4)
  assert.ok(m.moves.includes(fast)&&getLearn(m).includes(fast))
  assert.ok(!m.moves.includes(prior))
  assert.ok(original.find(v=>v.id===id).moves.includes(prior))
 }
})
test('Lance separates his immediate finishers and the Last Gym keeps Giovanni’s six',()=>{
 const c=postgame(73)
 const q=leagueEncounter({...c,league:{n:3}})
 const team=opponentsFor(c,{league:3},q)
 const attacks=list=>list.flatMap(v=>v.moves.filter(k=>moves[k].recharge))
 assert.deepEqual(team.map(v=>v.id),[130,148,142,149])
 assert.deepEqual(attacks(team.slice(0,3)),['Hyper Beam'])
 assert.deepEqual(attacks(team.slice(3)),[])
 const rematch=opponentsFor(c,{league:3,rematch:true})
 assert.deepEqual(rematch.map(v=>v.id),[130,148,142,6,149])
 assert.deepEqual(attacks(rematch.slice(0,3)),['Hyper Beam'])
 assert.deepEqual(attacks(rematch.slice(3)),['Blast Burn'])
 const last=catalogByKey.gym7
 assert.deepEqual(opponentsFor(c,contextOf(last)).map(m=>m.id),[51,53,31,34,112,105])
})
test('Only Zapdos opens with Thunder on either visit to the Power Plant',()=>{
 const [first,second]=['legend145a','legend145b'].map(k=>catalogByKey[k])
 for(const q of [first,second]){
  const c=postgame(817),ctx=contextOf(q)
  if(q===second)c.side.push(first.n)
  const team=opponentsFor(c,ctx)
  assert.deepEqual(team.map(m=>m.id),q===second?[145,125,82]:[145,82])
  assert.equal(team[0].level,q.level)
  assert.deepEqual(team.filter(m=>m.moves.includes('Thunder')).map(m=>m.id),[145])
  assert.ok(team.at(-1).moves.includes('Metal Sound'))
  if(q===second)assert.ok(team[1].moves.includes('Thunder Wave'))
  for(const m of team){
   assert.equal(new Set(m.moves).size,4)
   assert.ok(m.moves.every(k=>getLearn(m).includes(k)))
   assert.ok(m.moves.some(k=>moves[k].p>0&&moves[k].c===1))
  }
  const other=opponentsFor(c,ctx,{...q,edict:'echo'})
  assert.ok(other.slice(1).every(m=>m.moves.includes('Thunder')))
  assert.deepEqual(team.slice(1).map(({moves,...v})=>v),other.slice(1).map(({moves,...v})=>v))
 }
})
test('Each special timing is demonstrated on a learned four-move set with a cheap attack',()=>{
 const c=postgame(73),shown=new Set()
 for(const first of [1,4,7,25]){
  c.trainer.first=first
  for(const job of [...requests,...storyline]){
   if(job.wild&&!job.openingMoves||job.edict)continue
   const q=missionAt(c,job)
   for(const m of opponentsFor(c,contextOf(job),q)){
    const picked=m.moves.filter(k=>recharge.includes(k)||['Skull Bash','Sky Attack'].includes(k))
    if(!picked.length)continue
    assert.equal(new Set(m.moves).size,4,'duplicate move for #'+m.id)
    assert.ok(m.moves.some(k=>moves[k].c===1&&moves[k].p>0),'missing cheap attack for #'+m.id)
    for(const k of picked){assert.ok(getLearn(m).includes(k));shown.add(k)}
   }
  }
 }
 assert.deepEqual([...shown].sort(),[...recharge,'Sky Attack','Skull Bash'].sort())
})
test('A charged move telegraphs the correct tiles before impact. Walking away or interrupting protects the target',()=>{
 for(const k of charged)for(const reply of ['dodge','interrupt','stay']){
  const {b,u,v,g,observer,w,y}=plainFight()
  gearUp(u,k);gearUp(v,'Bite')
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
  if(reply==='interrupt')assert.ok(act(b,moves.Bite,u.i))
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
 for(const reply of ['Thunder Wave','Bite','Sing','Gust','Sunny Day','Rain Dance']){
  const {b,u,g,v}=plainFight({fieldLimit:3})
  const m=moves[reply],sky=m.effect==='weather',tile=u.i
  g.i=27;v.at=8
  if(sky)u.passive=reply==='Sunny Day'?'Chlorophyll':'Swift Swim'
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
  const disabled=reply==='Bite'||reply==='Sing'
  if(reply==='Thunder Wave')assert.equal(u.status.paralysis,3)
  if(disabled)assert.equal(u.status[m.effect],1)
  const skips=[]
  const next=timeline(b,32,u.uid,{skips}).at(-1)
  assert.deepEqual(skips.filter(s=>s.uid===u.uid),[{uid:u.uid,tick:due-b.time,reason:'Recharging'}])
  const ready=b.time+next.tick
  assert.equal(ready,sky?174:reply==='Thunder Wave'?300:200,reply)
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
test('Every current charge retains its remaining time, energy, area and damage across a reload',()=>{
 for(const name of charged){
  const {b,u,g,v,data}=party()
  const m=moves[name]
  u.moves[0]=name
  u.energy=u.cap=6
  b.time=0;g.at=1
  assert.ok(act(b,m,v.i),name)
  const cast=b.casts[0]
  assert.ok(cast,name)
  const energy=u.energy
  const resumed=restoreSave(json(data))?.b
  assert.ok(resumed,name)
  const [order]=incoming(resumed)
  assert.equal(order.tick,cast.at-b.time,name)
  assert.deepEqual(orderImpact(resumed,order),orderImpact(b,incoming(b)[0]))
  assert.equal(queuedMove(cast),m)
  for(const state of [b,resumed]){
   assert.ok(wait(state,false))
   assert.equal(state.log.filter(s=>s.includes('used '+name+'.')).length,1,name)
   assert.equal(unit(state,u.uid).energy,energy)
   assert.equal(state.casts.length,0)
  }
  assert.deepEqual(json(resumed),json(b))
 }
})
test('Instant and recharge moves cannot be smuggled into a Kanto save as paid charges',()=>{
 const {b,u,v,data}=party()
 for(const name of Object.keys(moves)){
  b.casts=[{uid:u.uid,name,at:42,i:v.i,full:true}]
  assert.equal(validSave(json(data)),charged.includes(name),name)
  assert.equal(restoreSave({...json(data),version:2}),null)
 }
})
test('A wild Skirmish stalemate can use a practice ball, without spending supplies in other modes or overlooking coverage',()=>{
 const {b,u,v}=field({mode:'Skirmish',objective:'duel',team:[27],enemy:[145],wild:true})
 b.round=8
 u.moves=['Mud Shot','Bulldoze','Dig','Sand Tomb']
 v.moves=['Thunder Shock','Thunder','Agility','Thunder Wave']
 const pick=plan(b)
 assert.equal(pick.m.target,'wild')
 assert.equal(pick.target,v.i)
 const noThrow=()=>assert.notEqual(plan(b).m?.target,'wild')
 b.mode='Expedition';b.objective='defeat';noThrow()
 b.mode='Skirmish';assert.equal(plan(b).m.target,'wild')
 u.energy=0
 u.moves[0]='Slash';noThrow()
 u.moves[0]='Mud Shot'
 v.moves[0]='Drill Peck';noThrow()
 v.moves[0]='Thunder Shock'
 v.wild=false;noThrow();v.wild=true
 b.units.push({...u,uid:3,reserve:true});noThrow();b.units.pop()
 b.bag={};noThrow()
})
test('In the last twelve rounds a practice catch can break one-HP attrition without spending journey supplies',()=>{
 const {b,u,v}=field({mode:'Skirmish',objective:'defeat',team:[100],enemy:[32],level:50,weather:'Snow',wild:true})
 u.moves=['Swift','Volt Switch','Light Screen','Substitute']
 v.moves=['Poison Sting','Confusion','Water Pulse','Amnesia']
 v.stages={spDefense:6,speed:-6}
 u.energy=1
 for(const name of u.moves.slice(0,2))assert.equal(forecast(b,u,moves[name],v).power,1)
 const noBall=()=>assert.notEqual(plan(b).m?.target,'wild')
 v.hp=34;b.round=36;noBall()
 b.round=37
 for(const hp of [23,24]){v.hp=hp;noBall()}
 v.hp=25
 assert.equal(plan(b).m.target,'wild')
 b.mode='Expedition';noBall()
 b.mode='Skirmish'
 const bag={...b.bag}
 b.bag={'Master Ball':1};noBall()
 b.bag=bag
 // A better hit still counts when the current EP cannot pay for it.
 v.stages.spDefense=5
 u.moves[1]='Thunder'
 assert.equal(forecast(b,u,moves.Swift,v).power,1)
 assert.ok(moves.Thunder.c>u.energy&&forecast(b,u,moves.Thunder,v).power>1)
 noBall()
 v.stages.spDefense=6
 u.moves[1]='Volt Switch'
 v.hp=34
 const before=json(b),pick=plan(b)
 assert.deepEqual(json(b),before)
 assert.equal(pick.m.name,'Great Ball')
 assert.equal(pick.target,v.i)
 if(pick.i!==u.i)assert.ok(move(b,pick.i))
 assert.ok(act(b,pick.m,pick.target))
 assert.equal(b.bag['Great Ball'],1)
 assert.equal(b.end,'win')
})
test('The late practice throw checks every partner before giving up on a stronger hit',()=>{
 const {b,u,v,g}=field({mode:'Skirmish',objective:'defeat',team:[100,101],enemy:[32],level:50,weather:'Snow',wild:true})
 u.moves=['Swift','Volt Switch','Light Screen','Substitute']
 g.moves=[...u.moves]
 v.stages={spDefense:6,speed:-6}
 b.round=37;u.energy=1;g.energy=0
 for(const hp of [47,48]){v.hp=hp;assert.notEqual(plan(b).m?.target,'wild','both partners can finish at '+hp+' HP')}
 v.hp=49
 assert.equal(plan(b).m.target,'wild','practice throw at 49 HP')
 v.stages.spDefense=5
 g.moves[0]='Thunder'
 assert.ok(forecast(b,g,moves.Thunder,v).power>1)
 assert.notEqual(plan(b).m?.target,'wild','ally can save EP for Thunder')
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
