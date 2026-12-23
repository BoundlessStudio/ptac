import {fieldParty,huntParty,postgame} from './kanto-fixtures.mjs'
import {save,helper} from './kanto-path.mjs'
import {expedition} from '../src/campaign.js'
import {test} from 'node:test'
import assert from 'node:assert/strict'
import {moves,types,typeItems,items} from '../src/rules.js'
import {battle,active,projectSwitch,switchPokemon,act,wait,forecast,where,exposure,alive,unit,itemMove,affected,targets} from '../src/combat.js'
import {preview,switchOutlook} from '../src/planning.js'
import {fieldOrder} from '../src/orders.js'
import {createMon,ids,species,getLearn,derive,health,costForLevel,evolve} from '../src/roster.js'
import {applyItemPlan,itemPlan} from '../src/bag.js'
import {validSave,restoreSave} from '../src/saves.js'
import {template} from '../src/workshop.js'
import {newCampaign,encounter,settle,captureMessage,restPlan,heal} from '../src/campaign.js'
import {faintedReport} from '../src/rewards.js'
import {healTeam} from '../src/kanto/care.js'

function trial(replacement=7){
 const map=template(-1).map
 map.starts=[[46,35,13,24],[49,60,51,29]]
 const b=battle({team:[25,4,replacement,1],enemy:[133,7,25,1],map,wild:false,fieldLimit:2})
 const [a,g,v,w,t]=b.units
 b.time=0;b.cur=a.uid;b.units.forEach((f,i)=>{f.at=i?90:0})
 return {b,a,g,v,w,t}
}
test('Training never changes the four equipped moves or Ditto’s single Transform',()=>{
 assert.equal(Object.keys(moves).length,192)
 for(const id of ids){
  const m=createMon(id,55)
  assert.deepEqual(getLearn(m),species[id].learn)
  for(const skills of [[0,2,4,6],[1,3,5,7],[1,2,5,6]]){
   const trained={...m,skills}
   assert.deepEqual(getLearn(trained),getLearn(m))
   assert.equal(trained.moves.length,Math.min(4,getLearn(m).length))
  }
 }
})
test('Review a charge in the queue before aiming. No turn, energy, or target committed',()=>{
 const {b,a}=trial()
 const move=moves['Sky Attack']
 a.moves[0]=move.name
 const snap=structuredClone(b)
 const list=fieldOrder(b,move)
 const marker=list.find(e=>e.kind==='preview')
 assert.equal(marker.plan.name,move.name)
 assert.equal(marker.tick,move.delay)
 assert.equal(list[0].uid,a.uid)
 assert.deepEqual(b,snap)
 assert.ok(!fieldOrder(b,moves.Thunderbolt).some(e=>e.kind==='preview'))
 assert.ok(!fieldOrder(b).some(e=>e.kind==='preview'))
})
test('A switch forecasts type, immunity and HP on the actual tile, including before a tied turn',()=>{
 for(const [id,expected] of [[7,2],[1,.5],[27,0]]){
  const {b,a,v,t}=trial(id)
  const time=projectSwitch(b,v.uid).units[2].at
  b.casts=[{uid:t.uid,i:a.i,name:'Thunderbolt',at:time}]
  const snap=structuredClone(b),preview=switchOutlook(b,v.uid)
  assert.equal(preview.delay,time)
  assert.equal(preview.impacts.length,1)
  const hit=preview.impacts[0]
  assert.equal(hit.mult,expected)
  assert.equal(hit.tick,time)
  assert.deepEqual(b,snap)
  assert.ok(switchPokemon(b,v.uid))
  assert.equal(v.i,snap.units[0].i)
  assert.equal(v.hp,snap.units[2].hp-hit.damage)
  if(!expected)assert.ok(!hit.damage&&!v.status.paralysis)
  assert.equal(b.casts.length,0)
 }
})
test('A switch warns only about applicable ground hazards and counts earlier opposing turns',()=>{
 const {b,a,v,w,t}=trial(16)
 const cell=where(b,a)
 cell.burn=2;cell.cloud=2
 t.at=4
 const p=switchOutlook(b,v.uid),q=switchOutlook(b,w.uid)
 assert.equal(p.before[0].uid,t.uid)
 assert.ok(!p.effects.poison&&!p.effects.scorch)
 assert.ok(q.effects.scorch&&!q.effects.poison)
 assert.equal(switchOutlook(b,t.uid),undefined)
})
test('Move categories apply consistently to current moves. Levitate and status immunity are represented',()=>{
 const {b,a,t}=trial()
 assert.equal(moves['Quick Attack'].type,'Normal')
 assert.equal(moves['Wing Attack'].type,'Flying')
 assert.equal(moves['String Shot'].category,'Status')
 assert.equal(moves.Dig.category,'Physical')
 t.passive='Levitate'
 const air=forecast(b,a,moves.Earthquake,t)
 assert.equal(air.power,0);assert.equal(air.reason,'Levitate')
 t.passive='Limber'
 const wave=forecast(b,a,moves['Thunder Wave'],t)
 assert.equal(wave.power,0);assert.equal(wave.mult,0)
})
test('Held items boost only the advertised types. Recovery items change real HP and the preview',()=>{
 const {b,a,t}=trial()
 assert.deepEqual(Object.values(typeItems).sort(),[...types].sort())
 for(const [name,type] of Object.entries(typeItems)){
  const m=Object.values(moves).find(m=>m.type===type&&m.p>0)
  t.types=type==='Ghost'?['Grass']:['Normal']
  const normal=forecast(b,a,m,t)
  const boosted=forecast(b,{...a,held:name},m,t)
  assert.ok(items[name]&&boosted.gearBoost&&boosted.power>=normal.power,name)
 }
 t.types=['Water']
 assert.ok(forecast(b,{...a,held:'Expert Belt'},moves.Thunderbolt,t).gearBoost)
 assert.ok(!forecast(b,{...a,held:'Expert Belt'},moves.Ember,t).gearBoost)
 b.units[1].at=25 // Put another turn between this hit and the next recovery.
 a.hp-=24;a.held='Shell Bell'
 const m=moves['Thunder Shock'],tile=where(b,t)
 const p=preview(b,a,m,tile)
 assert.ok(p.rows.find(r=>r.uid===a.uid)?.delta>0)
 assert.ok(act(b,m,t.i))
 assert.equal(a.hp,p.rows.find(r=>r.uid===a.uid).hp)
 const before=a.hp
 a.held='Leftovers'
 while(active(b)!==a&&!b.end)wait(b,true)
 assert.equal(a.hp,before+Math.floor(a.max/16))
})
test('Medicine works between battles, with exact HP and no wasted items',()=>{
 const c=newCampaign(),p=c.box[0],max=derive(p).max,old=c.bag.Potion
 assert.equal(applyItemPlan(c,0,'Potion','use'),false)
 assert.equal(applyItemPlan(c,0,'Revive','use'),false)
 assert.equal(applyItemPlan(c,0,'Poké Ball','use'),false)
 assert.equal(c.bag.Potion,old)
 p.condition=1/max
 assert.equal(itemPlan(c,0,'Potion','use').after,33)
 assert.ok(applyItemPlan(c,0,'Potion','use'))
 assert.equal(c.bag.Potion,old-1)
 assert.equal(health(p),33)
 assert.equal(encounter(c,{main:0}).units[0].hp,33)
 assert.ok(applyItemPlan(c,0,'Full Restore','use'))
 assert.equal(health(p),max)
})
test('Giving gear returns the previous item. Choosing an evolution never spends it until confirmed',()=>{
 const c=fieldParty(),m=c.box[1],stone='Thunder Stone'
 c.bag[stone]=1
 assert.equal(itemPlan(c,2,stone,'use').reason,'No effect')
 assert.equal(applyItemPlan(c,2,stone,'use'),false)
 assert.ok(applyItemPlan(c,1,'Leftovers','give'))
 const snap=structuredClone(c)
 assert.equal(itemPlan(c,1,stone,'use').path,0)
 assert.equal(applyItemPlan(c,1,stone,'use'),false)
 assert.deepEqual(c,snap)
 assert.ok(applyItemPlan(c,1,stone,'give'))
 assert.equal(c.bag[stone],0)
 assert.equal(c.bag['Leftovers'],1)
 assert.equal(m.held,stone)
 assert.equal(applyItemPlan(c,1,stone,'give'),false)
 assert.ok(evolve(m,species[m.id].evolutions[0],c))
 assert.equal(m.id,26)
 assert.equal(m.held,'')
 assert.equal(c.bag[stone],0)
})
test('A ball, place, first catch and individual EXP survive the result screen and are earned once',()=>{
 const c=huntParty(),ctx={expedition:expedition(c)},b=encounter(c,ctx),v=b.units.at(-1)
 c.box[1].xp=costForLevel(5)-10
 const d=save(c,b,ctx)
 const before=structuredClone(c)
 v.i=48;v.hp=1;b.seed=0
 Object.assign(b.tiles[48],{h:b.tiles[47].h,kind:'grass',prop:''})
 assert.ok(act(b,itemMove('Ultra Ball'),v.i))
 assert.equal(v.caughtIn,'Ultra Ball')
 assert.deepEqual(b.captured,[v.uid])
 assert.equal(c.bag['Ultra Ball'],1)
 assert.ok(validSave(d))
 b.end='win'
 const r=settle(c,b,ctx)
 assert.equal(c.bag['Ultra Ball'],0)
 assert.equal(c.coins,before.coins+r.coins)
 assert.equal(r.growth.length,4)
 assert.deepEqual(r.growth[0],{index:1,from:5,xp:33,choices:0,moves:['Trailblaze']})
 assert.deepEqual(c.box[1].moves,before.box[1].moves)
 assert.deepEqual(r.arrivals,[{index:4,first:true}])
 assert.deepEqual(c.box[4].met,{day:1,place:'forest',map:3,level:v.level,ball:'Ultra Ball'})
 const restored=restoreSave(JSON.parse(JSON.stringify(d)))
 assert.ok(restored)
 assert.deepEqual(settle(restored.c,restored.b,restored.ctx),r)
 assert.deepEqual(restored.c,c)
 for(const edit of [
  d=>d.c.box[4].met.map=99,d=>d.c.box[4].met.ball='Unknown',
  d=>d.b.reward.growth[0].index=30,d=>d.b.reward.arrivals[0].index=0,
  d=>d.b.reward.growth[0].moves.push('Unknown'),d=>d.b.reward.arrivals[0].first=1]){
  const x=structuredClone(d);edit(x);assert.equal(validSave(x),false)
 }
 delete c.box[4].met;delete v.caughtIn;delete r.arrivals;delete r.growth
 assert.equal(restoreSave({...d,version:2}),null,'Earlier releases have no Kanto progress')
})
test('A win names only deployed partners who fainted, missed EXP and still need care',()=>{
 const c=huntParty()
 c.box[c.order[0]].nickname='Zip & Zap'
 c.box[c.order[2]].condition=0 // Sat out the battle.
 const ctx={expedition:expedition(c)},b=encounter(c,ctx)
 b.units[0].hp=b.units[1].hp=0
 b.end='win'
 const r=settle(c,b,ctx)
 assert.deepEqual(r.growth.map(g=>g.index),[c.order[3]])
 const report=faintedReport(c,b)
 assert.match(report,/Zip &amp; Zap and Charmander fainted and earned no EXP/)
 assert.match(report,/Revive from your Bag or heal for free at a Pokémon Center/)
 assert.doesNotMatch(report,/Squirtle|Bulbasaur/)
 c.bag.Revive=0
 assert.match(faintedReport(c,b),/Heal for free at a Pokémon Center/)
 assert.doesNotMatch(faintedReport(c,b),/Revive/)
 assert.equal(faintedReport(c,{...b,reward:{xp:0}}),'')
 assert.equal(faintedReport(c,{...b,end:'loss'}),'')
 const loan={...b.units[0],index:c.order.length}
 assert.equal(faintedReport(c,{...b,units:[loan,{...b.units[1],npc:true},{...b.units[0],side:1}]}),'')
 healTeam(c.box)
 assert.equal(faintedReport(c,b),'')
})
test('Full party sends a duplicate to storage, preserving the lead order and capping EXP at 60',()=>{
 const c=postgame(483)
 helper(c,16);helper(c,18)
 const ctx={expedition:expedition(c)}
 ctx.expedition.enemy=[16,19]
 c.order=[1,3,2,0,5,4]
 c.box[1].level=60
 c.box[3].level=59;c.box[3].xp=costForLevel(59)-4
 const b=encounter(c,ctx)
 const v=b.units.find(v=>v.side&&v.id===16)
 b.captured=[v.uid];b.end='win'
 const r=settle(c,b,ctx)
 assert.equal(c.box.length,7)
 assert.deepEqual(c.order,[1,3,2,0,5,4])
 assert.deepEqual(r.growth.map(v=>v.index),c.order)
 assert.equal(r.growth[0].xp,0)
 assert.equal(r.growth[1].xp,4)
 assert.equal(c.box[3].level,60)
 assert.deepEqual(r.arrivals,[{index:6,first:false}])
 assert.ok(validSave(save(c,b,ctx)))
})
test('Dig uses physical stats, surfaces on an empty tile and leaves its user out of friendly fire',()=>{
 const {b,a,t}=trial()
 const m=moves.Dig
 a.moves[0]=m.name
 const dest=targets(b,a,m).find(x=>affected(b,a,m,x).includes(t))
 assert.ok(dest)
 assert.equal(m.category,'Physical')
 const power=forecast(b,a,m,t).power
 const hp=a.hp,enemy=t.hp
 assert.ok(power>0)
 assert.ok(!affected(b,a,m,dest).includes(a))
 assert.ok(act(b,m,dest.i))
 assert.equal(a.i,dest.i)
 assert.equal(a.hp,hp)
 assert.equal(t.hp,Math.max(0,enemy-power))
})
test('Capture forecasts distinguish practice from a party catch or overflow to storage',()=>{
 const c=huntParty(),ctx={expedition:expedition(c)},b=encounter(c,ctx),v=b.units.at(-1)
 assert.match(captureMessage(c,b,{kind:'sandbox'},v.id),/Practice catch/)
 assert.match(captureMessage(c,b,{kind:'skirmish'},v.id),/Stays in this battle/)
 assert.match(captureMessage(c,b,ctx,v.id),/New Pokédex entry · Will join your party on victory/)
 b.captured=[v.uid]
 assert.match(captureMessage(c,b,ctx,v.id),/Already caught this battle · Will join/)
 b.captured.push(b.units.at(-2).uid)
 assert.match(captureMessage(c,b,ctx,25),/Already in your Pokédex · Will go to storage/)
})
test('A long switch queue counts opponents beyond twenty turns instead of promising a safe switch',()=>{
 const {b,v}=trial()
 v.speed=68;v.status.sleep=3
 for(const foe of alive(b).filter(w=>w.side)){foe.speed=225;foe.at=4}
 const outlook=switchOutlook(b,v.uid)
 assert.ok(outlook.before.length>=20)
 assert.ok(outlook.first>outlook.delay)
 assert.ok(outlook.before.every(turn=>turn.tick<outlook.first))
})

test('Every possible rest preview leaves the save intact and matches the exact day and hour on confirmation',()=>{
 for(let hour=0;hour<24;hour++)for(const dusk of [false,true]){
  const c=newCampaign()
  c.day=14;c.hour=hour;c.box[0].condition=.4;c.bag['Poké Ball']=0
  const previous=structuredClone(c),p=restPlan(c,dusk)
  assert.deepEqual(c,previous)
  const target=dusk?19:7
  assert.equal(p.wakeDay,hour<target?14:15)
  assert.equal(p.wakeHour,target)
  assert.equal(p.hours,hour<target?target-hour:target+24-hour)
  heal(c,dusk)
  assert.equal(p.wakeDay,c.day)
  assert.equal(p.wakeHour,c.hour)
  assert.equal(c.box[0].condition,undefined)
  assert.equal(c.bag['Poké Ball'],0)
 }
})
