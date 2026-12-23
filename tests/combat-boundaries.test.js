// Independent release examples. Read rule inputs from the reviewed 2.1
// tables. Only the observed path imports game logic. All units are genuine
// level 25, zero-IV partners unless a fixture explicitly says otherwise.
import test from 'node:test'
import assert from 'node:assert/strict'
import {field} from './combat-fixture.mjs'
import {dex,rules,pairs} from './contract/reference.mjs'
import {fighter,clock,hit,scenario} from './contract/oracle.mjs'
import {build} from './contract/exercise.mjs'
import {createMon,derive} from '../src/roster.js'
import {actions,act,validTarget,forecast,itemMove,captureOdds,affordable,switchPokemon,projectSwitch,wait} from '../src/combat.js'
import {preview,needsWarning} from '../src/planning.js'
import {aimHUD} from '../src/tactical-ui.js'

function aim(b,m,v,p){
 const t=b.tiles[v.i]
 const ui=aimHUD({b,skill:m,optionsInRange:[v],points:new Map([[v.uid,t.i]]),target:t.i},t,p)
 assert.match(ui,/data-act="confirm"/)
 return ui
}
const partner=(id,held='',moves)=>({...createMon(id,25,0),held,...(moves&&{moves})})

// Frozen rates for Magikarp, Rattata, Pidgey, Squirtle and Mewtwo. Bonuses
// are points, including the five-point weather bonus. The first rejected
// roll is ceil(probability × 2^32). A 50% example falls exactly on a tie.
const rates={129:255,19:255,16:255,7:45,150:3}
const limit=2**32
const initial=roll=>Math.imul(roll-1013904223,4276115653)>>>0
function toss({id=129,ball='Poké Ball',sky='Clear',round=1,bonus=0,night=false,place,injury=0,
 status='',slow=false,charm=false,shiny=false,expected,recipient,max=fighter(id,25).max}={}){
 const hp=max-injury
 const value=22*rates[id]/255+62*injury/max+bonus+(sky==='Rain'||sky==='Snow'?5:0)+
  (charm?12:0)+(shiny?-6:0)+(status||slow?16:0)
 const chance=ball==='Master Ball'?100:Math.min(99,Math.max(5,Math.floor(value+.5)))
 if(expected!=null)assert.equal(chance,expected,'fixture odds')
 const edge=Math.ceil(chance*limit/100)
 for(const roll of chance===100?[0,limit-1]:[edge-1,edge,edge+1]){
  const {b,u,v,observer}=field({team:[partner(25,charm?'Catching Charm':''),1,4],level:25,wild:true,
   enemy:[recipient||partner(id),35,16],bag:{[ball]:2},weather:sky})
  assert.equal(v.id,id)
  assert.equal(v.max,max)
  b.round=round;b.night=night;b.seed=initial(roll);observer.at=1
  if(place)b.place=place
  assert.equal((Math.imul(b.seed,1664525)+1013904223)>>>0,roll)
  v.hp=hp;v.luminous=shiny
  if(status)v.status[status]=2
  if(slow)v.stages={speed:-1}
  const label=[id,ball,'HP',hp,sky,round,'seed',b.seed].join(' ')
  const before=JSON.stringify(b),m=itemMove(ball),t=b.tiles[v.i]
  assert.ok(validTarget(b,u,m,t),label)
  assert.equal(captureOdds(b,u,v,m),chance,'capture percentage '+label)
  assert.equal(forecast(b,u,m,v).chance,chance,label)
  const p=preview(b,u,m,t)
  assert.deepEqual(p.rows,[{uid:v.uid,chance}],label)
  const html=aim(b,m,v,p)
  assert.ok(html.includes('Throw · '+chance+'%'),'throw confirmation '+label)
  assert.ok(html.includes(chance+'%<small>'+hp+' / '+max+' HP'),label)
  assert.equal(JSON.stringify(b),before,'preview consumed RNG '+label)
  const succeeds=roll<edge
  assert.ok(act(b,m,v.i),label)
  const throws=b.events.filter(e=>e.type==='capture')
  assert.equal(throws.length,1)
  assert.equal(throws[0].success,succeeds,'capture roll '+label)
  assert.equal(b.seed,roll,'one draw '+label)
  assert.equal(b.bag[ball],1)
  assert.equal(u.energy,6)
  assert.deepEqual(b.captured,succeeds?[v.uid]:[])
  assert.equal(v.hp,succeeds?0:hp)
  assert.equal(!!v.captured,succeeds)
  if(succeeds)assert.equal(v.caughtIn,ball)
 }
}
test('capture cutoff accepts the final winning roll and rejects equality and higher rolls',()=>{
 toss({ball:'Great Ball',bonus:13,sky:'Rain',injury:21,expected:50})
 toss({ball:'Great Ball',bonus:13,sky:'Rain',expected:40})
 toss({ball:'Net Ball',bonus:42,sky:'Rain',expected:69})
 toss({id:150,expected:5})
 toss({ball:'Master Ball',id:150,expected:100})
})
test('Oak’s Pidgey · catch preview, throw and both sides of the roll agree at every live HP',()=>{
 // The same full-health chance can reach 56% with 33 HP left. The
 // seeded touch journey gets a guarded hit and reaches 50% at 40 HP.
 const points={73:22,51:41,40:50,33:56,1:83}
 for(let hp=73;hp>0;hp--){
  toss({id:16,recipient:createMon(16,3,483),max:73,injury:73-hp,expected:points[hp]})
 }
})
test('capture bonuses respect the Timer cap, round, weather, condition and species',()=>{
 for(const [round,bonus] of [[1,0],[5,0],[6,5],[7,10],[10,25],[14,45],[15,50],[16,50]])
  toss({round,ball:'Timer Ball',bonus,expected:22+bonus})
 for(const round of [1,2,5,6,7]){
  toss({round,ball:'Quick Ball',bonus:round===1?42:0,expected:round===1?64:22})
 }
 for(const night of [false,true]){
  for(const place of ['moon','rock','diglett','seafoam','victory','cave'])
   toss({ball:'Dusk Ball',place,night,bonus:42,expected:64})
  for(const place of [undefined,'r4','tower','plant','cerulean'])
   toss({ball:'Dusk Ball',place,night,bonus:night?42:0,expected:night?64:22})
 }
 toss({ball:'Net Ball',id:19})
 toss({ball:'Premier Ball',id:7,slow:true})
 toss({ball:'Ultra Ball',bonus:26,id:7,sky:'Snow',shiny:true,charm:true,status:'sleep',slow:true})
 for(const injury of [92,93,94,130])toss({ball:'Ultra Ball',bonus:26,injury,sky:'Rain'})
})

test('Flail warns if contact damage will prevent the next turn and respects a timely Wish',()=>{
 const row=pairs.find(r=>r.case==='129-flail')
 // At 227 max HP, Poison costs 29 HP and Burn costs 16. The observer
 // and the distant opponents do nothing until Magikarp gets another turn.
 for(const [id,cause,loss] of [[32,'Poison',29],[126,'Burn',16]]){
  for(const [hp,heal] of [[1,0],[loss-1,0],[loss,0],[loss+1,0],[1,loss]]){
   const {b,u,v,w,y}=build(scenario(row,id,'Clear',4237028404))
   assert.equal(u.max,227)
   u.hp=hp;v.at=91;w.at=86;y.at=90
   if(heal)b.wishes=[{i:u.i,uid:2,at:70,hp:heal}]
   const before=JSON.stringify(b),m=actions(u,b)[0]
   const p=preview(b,u,m,b.tiles[v.i])
   assert.equal(p.turn.ticks,88)
   const html=aim(b,m,v,p)
   const turn=html.match(/<div class="turn-cost">([\s\S]*?)<\/div>/)?.[1]
   assert.ok(turn)
   const expectedHP=Math.max(0,hp+heal-loss)
   if(!expectedHP){
    assert.ok(turn.includes(cause+' could knock you out'),'contact warning '+cause+' at '+hp+' HP')
    assert.ok(turn.includes('will faint in 88 ticks'))
    assert.doesNotMatch(turn,/Ready in|before you|Go again/)
   }else{
    assert.match(turn,/They get 1 turn before you/,'survives '+cause+' at '+hp+' HP')
    assert.doesNotMatch(turn,/knock you out|will faint/)
   }
   assert.equal(JSON.stringify(b),before)
   assert.ok(act(b,m,v.i))
   assert.equal(u.status[cause.toLowerCase()],2)
   for(let i=0;i<8&&u.hp&&b.cur!==u.uid&&!b.end;i++)assert.ok(wait(b,false))
   assert.equal(u.hp,expectedHP)
   assert.equal(b.cur===u.uid,!!expectedHP)
   if(expectedHP)assert.equal(b.time,88)
   else assert.ok(b.log.includes('Magikarp fainted.'))
  }
 }
})

function equipped(id,item,offensive=true){
 const s=fighter(id,25)
 const boost=(stat,n)=>s[stat]=Math.floor((s[stat]*n+5)/10)
 if(item==='Eviolite'&&dex[id].evolutions.length){
  boost('defense',15)
  boost('spDefense',15)
 }
 if(item==='Assault Vest'&&offensive)boost('spDefense',15)
 if(item==='Choice Scarf')boost('speed',15)
 if(item==='Muscle Band')boost('attack',11)
 if(item==='Wise Glasses')boost('spAttack',11)
 return s
}
function strike({actor=25,target=7,name='Thunder Shock',sky='Clear',gear='',armor='',bond=10,
 angle='Front',high=0,wet=false,cover=false,intimidate=false,guard=false,screen=false,
 life,injury=0,help=false,repeat=0,stage=0,defenseStage=0,offensive=true}={}){
 const m=rules[name],physical=m.category==='Physical'
 assert.ok(dex[actor].native.get(name)<=25,'test move '+name)
 const a=equipped(actor,gear),d=equipped(target,armor,offensive)
 a.hp=life??a.hp
 d.hp-=injury
 if(stage)a.stages[physical?'attack':'spAttack']=stage
 if(defenseStage)d.stages[physical?'defense':'spDefense']=defenseStage
 if(guard)d.status.guard=1
 if(screen)d.status[physical?'reflect':'screen']=2
 if(help)a.status.help=1
 const itemBoost=gear==='Magnet'&&m.type==='Electric'||gear==='Charcoal'&&m.type==='Fire'||
    gear==='Black Belt'&&m.type==='Fighting'||gear==='Expert Belt'&&[7,19].includes(target)
 const options={high,angle,wet,cover,intimidate:intimidate||target===130,gear:itemBoost,bond:bond>=35,
  repeat,sash:armor==='Focus Sash',umbrella:[gear,armor].includes('Utility Umbrella')}
 const expected=hit(m,a,d,sky,options),loss=Math.min(d.hp,expected.power)
 const {b,u,g,v,w,y,observer}=field({level:25,weather:sky,team:[partner(actor,gear,[name]),16,4],
  enemy:[partner(target,armor,armor==='Assault Vest'?(offensive?['Tackle']:['Tackle','Withdraw']):undefined),39,130]})
 const t=b.tiles[v.i]
 observer.at=1
 u.speed=derive(u).speed // restore the actor's real speed after field()
 assert.equal(u.speed,a.speed,'speed with equipment')
 // Check the real unaltered stat inputs, including gear before stages.
 for(const [x,s] of [[u,a],[v,d]])for(const k of ['level','max','attack','spAttack','defense','spDefense','passive']){
  assert.equal(x[k],s[k],k+' '+x.id+' '+x.held)
 }
 Object.assign(u,{hp:a.hp,bond,status:{...a.status},stages:{...a.stages}})
 if(repeat)u.repeat={name,count:repeat}
 g.bond=bond
 Object.assign(v,{hp:d.hp,dir:{Front:2,Flank:1,Rear:0}[angle],status:{...d.status},stages:{...d.stages}})
 w.i=cover?38:27
 y.i=intimidate?37:26
 b.tiles[u.i].h=Math.max(0,high)
 t.h=Math.max(0,-high)
 if(wet)t.kind='water'
 const label=JSON.stringify({actor,target,name,sky,gear,armor,angle,high,life,stage,defenseStage})
 const skill=actions(u,b)[0]
 const before=JSON.stringify(b)
 if(m.r===1&&Math.abs(high)>2){
  assert.equal(validTarget(b,u,skill,t),false,'melee cliff '+label)
  assert.equal(preview(b,u,skill,t),undefined,'melee preview '+label)
  assert.equal(act(b,skill,t.i),false,'melee commitment '+label)
  assert.equal(JSON.stringify(b),before,'invalid aim must be free')
  return 'blocked by height'
 }
 assert.ok(affordable(u,skill)&&validTarget(b,u,skill,t),'legal strike '+label)
 const f=forecast(b,u,skill,v)
 assert.equal(f.high,Math.min(3,Math.max(-2,high)),'height cap')
 assert.equal(f.gearBoost,itemBoost,'item boost')
 assert.equal(f.friendship,bond>=35,'friendship threshold')
 for(const k of Object.keys(expected))assert.equal(f[k],expected[k],'strike '+k+' '+label)
 const p=preview(b,u,skill,t),row=p.rows.find(r=>r.uid===v.uid)
 assert.equal(row.delta,-loss)
 assert.equal(row.hp,d.hp-loss)
 assert.equal(row.ko,loss===d.hp)
 assert.equal(p.turn.ep,6-m.c)
 assert.equal(p.turn.ticks,clock(a,sky))
 const html=aim(b,skill,v,p)
 assert.ok(html.includes('−'+loss+' HP<small>'+(d.hp-loss)+' / '+d.max+' HP'),'strike HUD '+label)
 assert.equal(JSON.stringify(b),before,'strike preview changed battle')
 assert.ok(act(b,skill,t.i))
 assert.equal(d.hp-v.hp,loss,'committed strike '+label)
 assert.equal(u.energy,6-m.c)
 assert.equal(u.at,clock(a,sky))
 assert.equal(b.report[0].damage,loss)
 assert.equal(b.report[0].kos,Number(loss===d.hp))
 return loss
}
test('adjacent protection, terrain and facing combine before the one final rounding',()=>{
 let runs=0,blocked=0
 for(const angle of ['Front','Flank','Rear'])for(const high of [-3,-2,-1,0,1,2,3,4])for(const bond of [34,35,36]){
  strike({angle,high,bond,wet:true,cover:true,guard:true,sky:'Thunder',gear:'Magnet'})
  const result=strike({angle,high,bond,actor:56,target:19,name:'Karate Chop',cover:true,intimidate:true,screen:true,gear:'Black Belt'})
  if(result==='blocked by height')blocked++
  runs+=2
 }
 assert.equal(runs,144)
 assert.equal(blocked,27)
})
test('held equipment boosts the correct stat and respects type, evolution and item thresholds',()=>{
 for(const gear of ['','Muscle Band','Wise Glasses','Choice Scarf','Magnet','Charcoal','Expert Belt']){
  for(const armor of ['','Eviolite','Assault Vest']){
   strike({gear,armor})
   strike({gear,armor,actor:56,name:'Karate Chop',target:19})
  }
 }
 strike({armor:'Assault Vest',offensive:false})
 strike({armor:'Eviolite',target:9})
 for(const repeat of [0,1,2,3])strike({repeat,gear:'Metronome'})
 for(const sky of ['Rain','Sun','Clear'])for(const gear of ['Charcoal','Utility Umbrella']){
  for(const armor of ['Utility Umbrella',''])strike({actor:4,target:1,name:'Ember',gear,armor,sky})
 }
})
test('stages, Blaze, Helping Hand and Focus Sash have exact HP boundaries',()=>{
 for(const stage of [-6,-1,0,1,6])for(const defenseStage of [-6,-1,0,1,6]){
  strike({actor:56,name:'Karate Chop',target:19,stage,defenseStage})
 }
 const threshold=Math.floor(fighter(6,25).max/2)
 for(const life of [threshold-1,threshold,threshold+1]){
  for(const injury of [0,1,2])strike({actor:6,target:1,name:'Ember',life,sky:'Sun',help:true,armor:'Focus Sash',injury,angle:'Rear',high:2})
 }
})

test('Surf warns about the user and a teammate and awards only opposing damage',()=>{
 const {b,u,g,v,w,y,observer}=field({level:25,weather:'Rain',team:[partner(7,'',['Surf']),partner(19),partner(4)],
  enemy:[partner(133),partner(35),partner(16)]})
 g.i=50;g.dir=2;w.i=9;y.i=10;observer.at=1
 const m=actions(u,b)[0],t=b.tiles[v.i],before=structuredClone(b)
 const p=preview(b,u,m,t),html=aim(b,m,v,p)
 const source=fighter(7,25)
 const losses=[7,19,133].map(id=>hit(rules.Surf,source,fighter(id,25),'Rain').power)
 assert.deepEqual(losses,[13,30,27])
 assert.deepEqual(p.risks,[1,2],'friendly fire marks the user and ally')
 assert.ok(needsWarning(p),'friendly fire needs confirmation')
 assert.deepEqual(p.rows.map(({uid,delta,friendly})=>[uid,delta,friendly]),[[1,-13,true],[2,-30,true],[4,-27,false]])
 assert.match(html,/Confirm risk · 1 ally/)
 assert.match(html,/Squirtle, Rattata/)
 assert.deepEqual(b,before)
 assert.ok(act(b,m,t.i))
 assert.deepEqual([u.hp,g.hp,v.hp],[128,106,119])
 assert.equal(b.report[0].damage,27)
 assert.equal(b.report[0].kos,0)
})
test('Water Gun projects displacement only when the landing tile is free',()=>{
 for(const occupied of [true,false]){
  const {b,u,g,v,w,y,observer}=field({level:25,weather:'Rain',team:[partner(7,'',['Water Gun']),partner(19),partner(4)],
   enemy:[partner(133),partner(35),partner(16)]})
  w.i=9;y.i=10;observer.at=1;g.i=occupied?50:51
  const m=actions(u,b)[0],t=b.tiles[v.i],p=preview(b,u,m,t)
  const row=p.rows.find(r=>r.uid===v.uid)
  assert.equal(row.landing,occupied?null:50,'blocked shove')
  assert.equal(row.delta,-42)
  assert.ok(act(b,m,t.i))
  assert.equal(v.hp,104)
  assert.equal(v.i,occupied?49:50)
  assert.equal(g.i,occupied?50:51)
 }
})
test('recall clears stages, ticks conditions once and restores one EP per 24 ticks',()=>{
 for(const time of [23,24,25,47,48,49])for(const energy of [4,5,6]){
  const {b,u,g,observer}=field({level:25,fieldLimit:2,team:[partner(25),partner(7),partner(4)]})
  g.at=time
  u.status={poison:3,shell:1}
  u.stages={defense:6,speed:-6,spAttack:1}
  u.energy=energy
  const before=structuredClone(b)
  const copy=projectSwitch(b,observer.uid)
  assert.deepEqual(b,before)
  assert.ok(switchPokemon(b,observer.uid))
  assert.equal(b.time,time)
  assert.equal(b.cur,g.uid)
  assert.equal(u.reserve,true)
  assert.ok(!observer.reserve)
  assert.equal(observer.i,48)
  assert.equal(observer.at,18+Math.ceil(clock(fighter(4,25),'Clear')/2))
  assert.equal(u.stages,undefined,'recall drops stages')
  assert.equal(observer.stages,undefined)
  assert.deepEqual(u.status,{poison:2})
  assert.deepEqual(copy.units[0].status,u.status)
  assert.equal(u.energy,Math.min(6,energy+Math.floor(time/24)),'resting EP at '+time)
 }
})
test('a knockout does not end the battle while the other team can send a reserve',()=>{
 for(const reserves of [0,1]){
  const {b,u,v,w}=field({level:25,fieldLimit:1,team:[partner(25,'',['Thunder Shock'])],
   enemy:reserves?[partner(7),partner(19)]:[partner(7)]})
  const m=actions(u,b)[0],t=b.tiles[v.i]
  v.hp=1
  const p=preview(b,u,m,t)
  assert.ok(p.rows.find(r=>r.uid===v.uid).ko)
  assert.ok(act(b,m,t.i))
  assert.equal(v.hp,0)
  assert.equal(b.report[0].kos,1)
  if(reserves){
   assert.ok(!b.end&&!w.reserve&&w.deployed,'replacement before victory')
   assert.equal(w.i,49)
   assert.equal(w.hp,fighter(19,25).max)
  }else assert.equal(b.end,'win')
 }
})
