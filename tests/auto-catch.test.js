import {fieldParty,withParty} from './kanto-fixtures.mjs'
import {diglettParty} from './hunt-lead.mjs'
import test from 'node:test'
import assert from 'node:assert/strict'
import {expedition,encounter,prepareExpedition,revealExpedition} from '../src/campaign.js'
import {offerReturn} from '../src/kanto/oak.js'
import {act,active,ballChoices,itemMove,move,unit} from '../src/combat.js'
import {auto} from '../src/ai.js'
import {preview} from '../src/planning.js'
import {moves} from '../src/rules.js'
import {catchTarget,catchTurn,recordCatchTurn} from '../src/auto-catch.js'
import {catchWatch} from '../src/catch-feedback.js'
import {clear,fresh,helper,verify,viridian,visit} from './kanto-path.mjs'

function hunt(seed=0,expeditions=0){
 const c=fieldParty(seed)
 c.expeditions=expeditions
 const ctx={expedition:expedition(c)},b=encounter(c,ctx)
 return {b,c,ctx,settings:{autoCatch:'Tracked & Shiny'},wild:b.units.filter(v=>v.wild)}
}
function expeditionApp(c){
 const ctx={expedition:expedition(c)},b=encounter(c,ctx)
 return {b,c,ctx,settings:{autoCatch:'Unregistered'},autoThrows:new Map(),autoSetups:new Map()}
}
function takeTurn(app,choice=catchTurn(app)){
 assert.ok(!choice?.pause)
 app.b.events=[]
 auto(app.b,choice)
 recordCatchTurn(app,choice)
 return choice
}
// Viridian, seed 89097. Stand still for the first two throws to replay
// the same two misses, then let Auto choose where to throw the last one.
function lastPidgey(){
 const c=viridian(7,89097)
 revealExpedition(c,prepareExpedition(c))
 const app=expeditionApp(c),{b}=app
 for(let turn=0;turn<9;turn++){
  if(turn===2||turn===6){
   const v=catchTarget(app)
   takeTurn(app,{i:active(b).i,m:itemMove('Poké Ball'),target:v.i,catchUid:v.uid})
  }else takeTurn(app)
 }
 verify(c,b,app.ctx)
 return app
}
test('The same 75% throw can save the last Pidgey from Poison Fang and secure a safe return',()=>{
 const app=lastPidgey(),{b,c,ctx}=app,u=active(b),v=catchTarget(app)
 assert.deepEqual([u.id,u.i,u.hp,u.max,v.id,app.autoThrows.get(v.uid)],[16,25,24,82,21,2])
 assert.equal(ballChoices(b,u,v).find(o=>o.name==='Poké Ball').chance,75)
 const stationary=structuredClone(app),turn=catchTurn(app)
 assert.deepEqual(app,stationary)
 assert.deepEqual([turn.catchUid,turn.m.name,turn.i],[v.uid,'Poké Ball',23])
 takeTurn(stationary,{...turn,i:25})
 takeTurn(app,turn)
 for(const run of [stationary,app]){
  assert.deepEqual(run.b.captured,[v.uid])
  assert.equal(active(run.b).id,29)
  takeTurn(run)
  verify(run.c,run.b,run.ctx)
 }
 assert.ok(stationary.b.events.some(e=>e.type==='cast'&&e.name==='Poison Fang'))
 assert.equal(stationary.b.end,'loss')
 assert.equal(u.hp,24)
 assert.ok(offerReturn(c,b,ctx))
})
test('An optional throw reposition avoids hazards and direct hits, respecting ties and committed moves',()=>{
 const initial=lastPidgey()
 for(const [change,expected] of [
  [(b,u)=>{u.i=3},3], // Other equally distant throwing positions.
  [(b,u)=>{u.moved=true},25],
  [(b,u)=>{u.status.pursuit=2},25],
  [b=>{b.lightning=23},25],
  [b=>{b.tiles[23].prop='rock'},13],
  [b=>{unit(b,3).moves=['Thunderbolt']},25], // Longer reach covers the new positions.
  ...[{burn:2},{cloud:2},{kind:'water'}].map(hazard=>[(b,u)=>{
   u.status.grounded=2
   Object.assign(b.tiles[23],hazard)
  },13])
 ]){
  const app=structuredClone(initial),{b}=app
  change(b,active(b))
  const before=structuredClone(b),turn=catchTurn(app)
  assert.equal(turn.i,expected,String(change))
  assert.equal(turn.catchUid,3)
  assert.deepEqual(b,before)
 }
})
// The six-Badge Cerulean hunt, with a tracked Psyduck and the same three
// leads, gear, encounter seed and ball inventory as the player.
function duckHunt(){
 const c=viridian(25)
 for(const i of [1,5,3,0,4,2])for(const type of ['coach','gym'])clear(c,type+i,{check:false})
 visit(c,'cerulean')
 withParty(c,[143,26,38,71,18,103],40)
 Object.assign(c,{expeditions:6,seed:786146190,hour:10,day:10,trail:54,clues:{54:2}})
 c.discoveries=['pool'];c.observations=['pool'];c.bond.Research=7 // No Net Ball loan.
 c.bag={'Great Ball':9,'Ultra Ball':3,'Master Ball':1,'Poké Ball':4,'Premier Ball':1}
 const [tank,raichu,fox]=c.order.map(i=>c.box[i])
 Object.assign(tank,{nature:'Curious',iv:[3,2,0,3,3,0],bond:75,skills:[0,2,4,6],moves:['Rest','Body Slam','Protect','Bulldoze'],held:'Leftovers'})
 Object.assign(raichu,{nature:'Spirited',iv:[3,1,0,1,0,0],bond:100,skills:[1,2,5,6],moves:['Thunderbolt','Iron Tail','Quick Attack','Trailblaze'],held:'Expert Belt'})
 Object.assign(fox,{nature:'Spirited',iv:[0,3,0,3,2,2],bond:100,skills:[0,3,4,6],moves:['Ember','Snarl','Flamethrower','Solar Beam'],held:'Charcoal'})
 const app=expeditionApp(c)
 verify(c,app.b,app.ctx)
 return app
}
test('Auto uses an isolated Thunderbolt before spending a ball on a full-health Psyduck',()=>{
 const app=duckHunt(),{b,c,ctx}=app,v=catchTarget(app)
 const odds=()=>ballChoices(b,active(b),v).find(o=>o.name==='Great Ball').chance
 assert.deepEqual([v.id,v.hp,v.max,odds()],[54,193,193,29])
 const before=structuredClone(b),turn=catchTurn(app)
 assert.deepEqual(b,before)
 assert.deepEqual([turn.i,turn.m.name,turn.setupUid],[4,'Thunderbolt',v.uid])
 const manual=structuredClone(b)
 manual.events=[]
 assert.ok(move(manual,turn.i))
 const hit=preview(manual,active(manual),turn.m,manual.tiles[v.i]).rows.find(r=>r.uid===v.uid)
 assert.deepEqual(hit.afterCatch,{name:'Ultra Ball',chance:79})
 assert.ok(act(manual,turn.m,turn.target))
 takeTurn(app,turn)
 assert.deepEqual(b,manual)
 assert.deepEqual([v.hp,odds(),active(b).id],[79,66,38])
 assert.equal(takeTurn(app).m.name,'Great Ball')
 assert.deepEqual(b.captured,[v.uid])
 takeTurn(app) // Poliwrath uses Surf.
 assert.equal(takeTurn(app).m.name,'Body Slam')
 assert.equal(takeTurn(app).m.name,'Thunderbolt')
 assert.equal(catchTarget(app).hp,10)
 assert.equal(takeTurn(app).m.name,'Great Ball')
 assert.deepEqual([b.end,b.captured,b.bag['Great Ball'],b.bag['Ultra Ball'],b.bag['Master Ball']],['win',[8,7],9,3,1])
 verify(c,b,ctx)
})
test('Auto refuses a chain with a second wild target, a wet ally, or a lethal hit',()=>{
 const initial=duckHunt()
 for(const risk of ['wild','decoy','ally','knockout']){
  const app=structuredClone(initial),{b}=app,v=catchTarget(app),other=unit(b,risk==='ally'?3:7)
  active(b).moves=['Thunderbolt']
  if(risk==='knockout')v.hp=90 // Below the early-throw threshold, still lethal from every angle.
  else{
   other.i=v.i+1
   if(risk==='decoy')other.decoy=10
   if(risk==='ally')b.tiles[v.i].kind=b.tiles[other.i].kind='water'
  }
  const manual=structuredClone(b)
  assert.ok(move(manual,4))
  const shot=preview(manual,active(manual),moves.Thunderbolt,manual.tiles[v.i])
  if(risk==='knockout')assert.ok(shot.rows.some(r=>r.uid===v.uid&&r.ko))
  else if(risk==='decoy')assert.ok(shot.rows.some(r=>r.uid===other.uid&&r.decoy===10&&!r.delta))
  else assert.ok(shot.rows.some(r=>r.uid===other.uid&&r.delta<0),risk)
  const before=structuredClone(b)
  assert.equal(catchTurn(app).catchUid,v.uid,risk)
  assert.deepEqual(b,before)
 }
})
// Rebuild the original scouted groups, including the pre-update levels
// needed for the precise HP, turn order and throw breakpoints below.
function originalHunt(c){
 revealExpedition(c,expedition(c,{level:4}))
 return expeditionApp(c)
}
function routeSeven(){
 const c=fresh(25)
 clear(c,'duel');clear(c,'catch');c.grassPick=69;clear(c,'catch2');clear(c,'relay')
 visit(c,'r7');helper(c,21,3)
 Object.assign(c,{expeditions:1,seed:2762537028,hour:17,trail:37})
 c.bag['Poké Ball']=9
 const [p,n,b,s]=c.box
 Object.assign(p,{iv:[3,1,0,1,0,0],nature:'Spirited',condition:78/92,skills:[1]})
 p.moves[3]='Trailblaze'
 Object.assign(n,{nickname:'Nugget',iv:[3,1,1,1,2,1],nature:'Gentle',level:5,bond:25,skills:[1]})
 Object.assign(b,{iv:[2,3,0,1,1,0],nature:'Gentle',level:4,bond:20,skills:[0]})
 Object.assign(s,{iv:[3,3,1,1,1,3],nature:'Wild'})
 const app=originalHunt(c)
 verify(c,app.b,app.ctx)
 takeTurn(app) // Meowth uses Snarl.
 assert.equal(takeTurn(app).m.name,'Thunder Wave')
 return app
}
test('A paralyzed, full-health Exeggcute on Route 7 gets the same safe Gust as manual play before Auto spends a ball',()=>{
 const app=routeSeven(),{b,c,ctx}=app,v=catchTarget(app)
 const odds=()=>ballChoices(b,active(b),v).find(o=>o.name==='Poké Ball').chance
 assert.equal(active(b).name,'Nugget')
 assert.deepEqual([v.name,v.hp,v.max,v.status.paralysis,odds()],['Exeggcute',81,81,3,29])
 const manual=structuredClone(b),shot=catchTurn(app)
 assert.deepEqual(b,manual)
 assert.equal(shot.m.name,'Gust')
 assert.equal(shot.i,28)
 assert.equal(shot.setupUid,v.uid)
 assert.equal(shot.catchUid,undefined)
 manual.events=[]
 assert.ok(move(manual,shot.i)&&act(manual,shot.m,shot.target))
 takeTurn(app,shot)
 assert.deepEqual(b,manual)
 assert.deepEqual([v.hp,odds()],[41,54])
 takeTurn(app);takeTurn(app)
 assert.equal(takeTurn(app).m.name,'Quick Attack')
 assert.deepEqual([v.hp,odds(),b.bag['Poké Ball']],[15,74,9])
 assert.equal(app.autoThrows.size,0)
 assert.equal(app.autoSetups.get(v.uid),3)
 assert.equal(takeTurn(app).catchUid,v.uid)
 assert.ok(b.log.includes('Exeggcute broke free of the Poké Ball.'))
 assert.equal(takeTurn(app).catchUid,v.uid)
 assert.deepEqual(b.captured,[v.uid])
 assert.equal(b.bag['Poké Ball'],7)
 verify(c,b,ctx)
 // Meowth now acts between Pikachu's turns. Take a real shot even though
 // another Quick Attack would improve the odds at the cost of a free hit.
 takeTurn(app);takeTurn(app)
 assert.equal(active(b).name,'Pikachu')
 assert.equal(active(b).hp,31)
 assert.equal(takeTurn(app).m.name,'Poké Ball')
 takeTurn(app);takeTurn(app)
 assert.equal(b.end,'win')
 assert.equal(b.units[0].hp,31)
 assert.deepEqual(b.captured,[5,6])
 verify(c,b,ctx)
})
test('Auto rechecks after a miss, and stops after three misses without another attack or throw',()=>{
 const app=routeSeven(),{b}=app,v=catchTarget(app)
 takeTurn(app,{i:37,m:itemMove('Poké Ball'),target:v.i,catchUid:v.uid})
 takeTurn(app);takeTurn(app)
 assert.equal(app.autoThrows.get(v.uid),1)
 assert.equal(v.hp,81)
 assert.equal(catchTurn(app).m.name,'Gust')
 takeTurn(app)
 assert.equal(v.hp,38)
 assert.equal(app.autoThrows.get(v.uid),1)
 const stalled=expeditionApp(viridian(25,87))
 for(let i=0;i<8;i++)takeTurn(stalled)
 const prior=structuredClone(stalled.b)
 stalled.autoPause=catchTurn(stalled)
 const watch=catchWatch(stalled)
 assert.equal(watch.auto,'Auto paused · 3 misses')
 assert.match(watch.lines[0],/three misses.*Pidgey/)
 assert.equal(stalled.b.log.filter(row=>row==='Pidgey broke free of the Poké Ball.').length,3)
 assert.deepEqual(stalled.b,prior)
 verify(stalled.c,stalled.b,stalled.ctx)
})
test('Auto never pushes a catch onto a hazard or risks a knockout, chip damage, or a shiny for higher odds',()=>{
 const initial=routeSeven()
 for(const update of [
  (v,b)=>{b.tiles[43].burn=2;active(b).moves=['Gust']},
  (v,b)=>{b.tiles[43].cloud=2;active(b).moves=['Gust']},
  (v,b)=>{b.casts=[{uid:v.uid,name:'Solar Beam',i:v.i,at:b.time+1}]},
  (v,b)=>{active(b).hp=8},
  (v,b)=>{active(b).hp=Math.floor(active(b).max/2)},
  (v,b)=>{b.units[0].hp=0}, // Two active foes against one partner.
  (v,b)=>{active(b).status.confusion=2},
  (v,b)=>{active(b).moves=['Thunderbolt']},
  (v,b)=>{active(b).moves=['Gust'];v.hp=31},
  (v,b)=>{v.types=['Rock','Steel'];active(b).moves=['Gust']},
  v=>{v.luminous=true},v=>{v.status.burn=1},v=>{v.status.poison=1},
  (v,b,app)=>app.autoSetups.set(v.uid,3)
 ]){
  const app=structuredClone(initial),{b}=app,v=unit(b,b.mark)
  update(v,b,app)
  const before=structuredClone(b)
  assert.equal(catchTurn(app).catchUid,v.uid,String(update))
  assert.deepEqual(b,before)
 }
})
test('A ranged hit can set up a strong throw when outnumbered, including a sand-immune Diglett before the next tick',()=>{
 const c=diglettParty(2284)
 c.order=[0,2,1]
 const app=originalHunt(c),{b}=app
 app.settings.autoCatch='Tracked & Shiny'
 takeTurn(app);takeTurn(app)
 const v=catchTarget(app)
 assert.deepEqual([active(b).id,v.id,v.hp,b.time,b.nextRound],[69,50,63,56,105])
 assert.equal(b.units.filter(u=>u.side&&u.hp&&!u.reserve).length,3)
 const odds=()=>ballChoices(b,active(b),v).find(o=>o.name==='Poké Ball').chance
 assert.equal(odds(),22)
 assert.equal(catchTurn(app).m.name,'Razor Leaf')
 for(const change of [u=>{u.attack=5},u=>{u.moves=['Gust']}]){
  const copy=structuredClone(app)
  change(active(copy.b))
  assert.equal(catchTurn(copy).catchUid,v.uid)
 }
 b.weather='Sandstorm'
 const soon=structuredClone(app),exposed=structuredClone(app)
 soon.b.nextRound=57 // Squirtle acts at the same tick, after the sand.
 assert.equal(catchTurn(soon).catchUid,v.uid)
 Object.assign(catchTarget(exposed),{types:['Water'],passive:''})
 assert.equal(catchTurn(exposed).catchUid,v.uid)
 exposed.b.weather='Clear'
 assert.equal(catchTurn(exposed).setupUid,v.uid)
 assert.equal(takeTurn(app).m.name,'Razor Leaf')
 assert.deepEqual([v.hp,odds(),active(b).id,b.time],[3,81,7,57])
 assert.equal(catchTurn(app).catchUid,v.uid)
})
test('Auto Catch respects the four modes, including catches still pending a win',()=>{
 const app=hunt(),{b,c,settings,wild:[a,d]}=app
 assert.equal(catchTarget(app),undefined)
 b.trailUid=d.uid
 assert.equal(catchTarget(app),d)
 a.luminous=true
 assert.equal(catchTarget(app),a)
 settings.autoCatch='Off'
 assert.equal(catchTurn(app),undefined)
 settings.autoCatch='Unregistered'
 c.caught.push(a.id)
 assert.equal(catchTarget(app),a)
 a.luminous=false
 delete b.trailUid
 assert.equal(catchTarget(app),d)
 b.captured.push(a.uid);a.hp=0;d.id=a.id;c.caught=[]
 assert.equal(catchTarget(app),undefined)
 settings.autoCatch='All Wild'
 assert.equal(catchTarget(app),d)
 d.reserve=true
 assert.equal(catchTarget(app),undefined)
})
test('Auto Catch yields to manual play for exhausted supplies and individual limits',()=>{
 const app=hunt(),{b,wild:[a,d]}=app
 b.trailUid=a.uid
 app.autoThrows=new Map([[a.uid,3]])
 assert.match(catchTurn(app).pause,/three misses/)
 b.trailUid=d.uid
 d.hp=1
 assert.equal(catchTurn(app).catchUid,d.uid)
 b.bag={}
 assert.match(catchTurn(app).pause,/No Poké Balls/)
 b.bag={'Master Ball':1}
 assert.match(catchTurn(app).pause,/Master Ball manually/)
 assert.equal(b.bag['Master Ball'],1)
})
test('Auto Catch leaves mission AI, practice, NPCs and wild turns alone',()=>{
 const app=hunt(),{b}=app
 app.settings.autoCatch='All Wild'
 assert.ok(catchTurn(app))
 assert.equal(catchTurn({...app,ctx:{main:0}}),undefined)
 for(const overrides of [{practice:true},{objective:'capture'},{wild:false}]){
  assert.equal(catchTurn({...app,b:{...b,...overrides}}),undefined)
 }
 active(b).npc=true
 assert.equal(catchTurn(app),undefined)
 active(b).npc=false
 b.cur=app.wild[0].uid
 assert.equal(catchTurn(app),undefined)
})
test('Auto previews a safe setup without spending inventory or advancing the roll',()=>{
 for(const [expeditions,index,tile] of [[0,0,42],[1,1,18]]){
 const app=hunt(0,expeditions),{b}=app,v=app.wild[index]
 assert.equal(v.i,tile)
 b.trailUid=v.uid
 const before=structuredClone(b),turn=catchTurn(app)
 assert.deepEqual(b,before)
 assert.equal(turn.target,v.i)
 assert.equal(turn.m.shape,'single')
 assert.ok(!turn.m.item)
 auto(b,turn)
 assert.ok(v.hp>0)
 assert.deepEqual(b.bag,before.bag)
 }
})
test('A spread-out first hunt permits a safe throw when the setup is out of range',()=>{
 const app=hunt(),{b,wild:[,v]}=app
 assert.equal(v.i,20)
 b.trailUid=v.uid
 const before=structuredClone(b),turn=catchTurn(app)
 assert.deepEqual(b,before)
 assert.equal(turn.catchUid,v.uid)
 assert.equal(turn.target,20)
 assert.ok(turn.m.item)
 auto(b,turn)
 assert.equal(b.bag[turn.m.name],before.bag[turn.m.name]-1)
})
test('Auto uses real battle odds and inventory for tracked and shiny targets',()=>{
 for(const seed of [483,264]){
  const app=hunt(seed),{b,wild}=app
  b.trailUid=wild[1].uid
  const target=seed===264?wild.find(v=>v.luminous):wild[1]
  if(seed===483)target.hp=1
  const turn=catchTurn(app),before=b.bag[turn.m.name]
  assert.equal(turn.catchUid,target.uid)
  auto(b,turn)
  assert.equal(b.bag[turn.m.name],before-1)
  assert.deepEqual(b.captured,[target.uid])
  assert.equal(b.objective,'defeat')
 }
})
