import test from 'node:test'
import assert from 'node:assert/strict'
import {newCampaign,prepareExpedition,expedition,revealExpedition,encounter,opponentsFor,
 settle,advance,healAtCentre,canRun,leaveWild,returnPlan,travel,heal} from '../src/campaign.js'
import {species,ids,wildMon,getLearn,createMon,derive} from '../src/roster.js'
import {pinTrail,progress,syncBattleTrail,trailForecast,expeditionHints} from '../src/trails.js'
import {validSave,restoreSave,resumeHunt} from '../src/saves.js'
import {moves} from '../src/rules.js'
import {balls,ballCount} from '../src/balls.js'
import {unit,switchPokemon,fieldSize} from '../src/combat.js'
import {wildStars} from '../src/collection.js'
import {preview,needsWarning} from '../src/planning.js'
import {auto} from '../src/ai.js'
import {battleStat} from '../src/battle-stats.js'
import {populations} from '../src/story.js'
const copy=x=>JSON.parse(JSON.stringify(x))
const home=c=>({version:2,c,home:true})
const start=c=>{
 const q=prepareExpedition(c)
 revealExpedition(c,q)
 const ctx={expedition:expedition(c)}
 return {version:2,c,home:false,ctx,b:encounter(c,ctx)}
}
function reload(d){
 assert.ok(validSave(d))
 const save=restoreSave(copy(d))
 assert.ok(save)
 resumeHunt(save)
 return save
}
function play({b,c,ctx}){
 for(let i=0;i<350&&!b.end;i++)auto(b)
 assert.equal(b.end,'win')
 return settle(c,b,ctx)
}
function pin(d,id){
 assert.equal(pinTrail(d.c,id),true)
 syncBattleTrail(d.c,d.b,d.ctx.expedition)
}
function group(c,q=expedition(c)){
 return opponentsFor(c,{expedition:q})
}

test('An atlas entry survives shrinking and expanding the party, pin changes, storage and reload',()=>{
 for(const solo of [false,true]){
  let c=newCampaign(230)
  if(solo)c.order=[0]
  const q=prepareExpedition(c),foes=group(c)
  assert.deepEqual(q.enemy,solo?[7,10]:[46,10,56])
  assert.equal(q.map,solo?1:0)
  assert.equal(expeditionHints(c,q).tracks,solo?'Tracks of Squirtle':'Tracks of Paras')
  c.order=solo?[0,1,2,3]:[0]
  c.box[0].level=42
  c=reload(home(c)).c
  assert.deepEqual(prepareExpedition(c),q)
  pinTrail(c,10)
  assert.deepEqual(group(c),foes)
  pinTrail(c,10)
  assert.deepEqual(expedition(c),q)
  const d=start(c)
  assert.deepEqual(d.b.units.filter(v=>v.wild).map(v=>v.id),q.enemy)
  assert.equal(d.b.id,q.map)
  assert.deepEqual(group(reload(d).c),foes)
  healAtCentre(c)
  assert.deepEqual(group(c),foes)
  advance(c,1)
  assert.equal(c.hunt,undefined)
  assert.ok(prepareExpedition(c).level>q.level)
 }
})

test('A pin change cannot transfer shiny Doduo’s color or IVs to Bellsprout, in either direction',()=>{
 for(const pinFirst of [false,true]){
  let c=newCampaign(446)
  pinTrail(c,69)
  play(start(c))
  assert.equal(progress(c),2)
  assert.equal(c.seed,1756282373)
  const natural={...c,trail:undefined},a=group(natural),b=group(c)
  assert.equal(a.at(-1).id,84)
  assert.equal(a.at(-1).luminous,true)
  assert.equal(b.at(-1).id,69)
  assert.equal(b.at(-1).luminous,false)
  assert.notDeepEqual(a.at(-1).iv,b.at(-1).iv)
  assert.deepEqual(a[0],b[0])
  if(!pinFirst)pinTrail(c,69)
  const before=prepareExpedition(c)
  revealExpedition(c,before)
  const locked=group(c)
  pinTrail(c,69)
  c=reload(home(c)).c
  assert.deepEqual(group(c),locked)
  assert.equal(expeditionHints(c,expedition(c)).pin,pinFirst?'':'Next group')
  const d=start(c)
  assert.equal(wildStars(d.b).length,pinFirst?0:1)
  assert.equal(d.b.trailUid,undefined)
  d.b.end='loss'
  settle(c,d.b,d.ctx)
  assert.deepEqual(group(reload(d).c),locked)
  assert.deepEqual(group(reload(home(c)).c),locked)
  const retry=start(c)
  assert.ok(canRun(retry.b,retry.ctx))
  assert.ok(leaveWild(c,retry.b,retry.ctx))
  assert.equal(c.hunt,undefined)
  if(pinFirst)pinTrail(c,69)
  assert.equal(progress(c),2)
  assert.ok(prepareExpedition(c).enemy.includes(69))
 }
})

test('Every habitat keeps the original lead, other wild Pokémon and size when the last slot is replaced',()=>{
 for(const [region,list] of populations.entries())for(const complete of [false,true])for(const rare of [false,true]){
  const c={...newCampaign(304+region),region}
  if(complete)c.seen=c.caught=ids
  const standard=expedition(c,{rare}),initial=group(c,standard)
  for(const id of list){
   const search={...c,trail:id,clues:{[id]:2}}
   const q=expedition(search,{rare}),planned=group(search,q)
   assert.equal(q.map,standard.map)
   assert.equal(q.enemy.length,standard.enemy.length)
   assert.ok(q.enemy.includes(id))
   assert.deepEqual(planned.slice(0,-1),initial.slice(0,-1))
   assert.deepEqual(planned,group(search,q))
   if(!standard.enemy.includes(id)){
    assert.equal(q.replaced,standard.enemy.at(-1))
    assert.equal(planned.at(-1).id,id)
   }else assert.deepEqual(planned,initial)
  }
 }
})

test('A scouted charm bonus, group and traits survive a reload. Time, travel and wins start new groups',()=>{
 const c=newCampaign(87)
 c.caught=ids.slice();c.seen=ids.slice()
 const d=start(c),v=group(c)
 assert.ok(v.some(u=>u.luminous))
 assert.deepEqual(group(reload(d).c),v)
 for(const mutate of [a=>heal(a),a=>{a.badges=[0];travel(a,1)},a=>{const d=start(a);d.b.end='win';settle(a,d.b,d.ctx)}]){
  const a=copy(c)
  mutate(a)
  assert.equal(a.hunt,undefined)
  prepareExpedition(a)
  assert.notEqual(a.hunt.key,c.hunt.key)
 }
})

test('Live safety switches immediately. Winning keeps the original search even after clearing or switching the pin',()=>{
 for(const id of [13,14,10,131]){
  const c=newCampaign(0)
  pinTrail(c,13)
  let d=start(c)
  assert.equal(unit(d.b,d.b.trailUid).id,13)
  const group=copy(d.ctx.expedition.enemy)
  pin(d,id)
  d=reload(d)
  assert.deepEqual(d.ctx.expedition.enemy,group)
  assert.equal(unit(d.b,d.b.trailUid)?.id,id===14?14:undefined)
  assert.equal(d.ctx.expedition.clueTarget,13)
  const result=play(d)
  assert.equal(progress(d.c,13),2)
  assert.equal(progress(d.c,14),0)
  assert.equal(progress(d.c,10),0)
  assert.match(result.extras.join(' '),/Weedle/)
  assert.equal(d.c.trail,id===13?undefined:id)
  assert.equal(reload(d).c.clues[13],2)
 }
})
test('Retargeting moves knockout protection for direct hits and splash damage, including after reload',()=>{
 let d=start(newCampaign(0))
 const foes=d.b.units.filter(u=>u.wild)
 assert.deepEqual(foes.map(u=>u.id),[13,14])
 for(const i of [47,48,49,50])Object.assign(d.b.tiles[i],{kind:'grass',h:1,prop:''})
 const actor=d.b.units[0]
 assert.equal(actor.uid,d.b.cur)
 actor.i=47
 for(const [i,v] of foes.entries()){v.i=49+i;v.hp=1}
 for(const [id,direct,splash] of [[13,true,true],[14,false,true],[14,false,false]]){
  pin(d,id)
  for(const state of [d,reload(d)]){
   const b=state.b,before=copy(b)
   for(const [move,risk] of [['Quick Attack',direct],['Thunderbolt',splash]]){
    const p=preview(b,b.units[0],moves[move],b.tiles[49])
    assert.equal(p.rows.filter(r=>r.ko).length,move==='Thunderbolt'?2:1)
    assert.equal(p.trailRisk,risk)
    assert.equal(needsWarning(p),risk)
   }
   assert.deepEqual(copy(b),before)
  }
  d=reload(d)
 }
})
test('A new pin in battle gains warnings and credit. Imports repair stale pins without changing the original reward',()=>{
 let d=start(newCampaign(0))
 assert.equal(d.b.trailUid,undefined)
 pin(d,13)
 assert.equal(unit(d.b,d.b.trailUid).id,13)
 d=reload(d)
 assert.equal(unit(d.b,d.b.trailUid).id,13)
 play(d)
 assert.equal(progress(d.c,13),2)
 const c=newCampaign(0)
 pinTrail(c,13)
 const old=start(c)
 delete c.hunt
 c.trail=14
 const corrected=reload(old)
 assert.equal(unit(corrected.b,corrected.b.trailUid).id,14)
 assert.equal(corrected.ctx.expedition.clueTarget,13)
 assert.deepEqual(prepareExpedition(corrected.c).enemy,[13,14])
 play(corrected)
 assert.equal(progress(corrected.c,13),2)
})
test('Only one search earns clues, no progress is overwritten, and catching the old target closes its trail',()=>{
 for(const capture of [false,true]){
  const c=newCampaign(0)
  c.clues={10:1,13:1}
  pinTrail(c,capture?13:10)
  const d=start(c)
  pin(d,14);pin(d,13);pin(d,14)
  if(capture){
   const v=d.b.units.find(m=>m.id===13)
   d.b.captured=[v.uid];v.hp=0;v.captured=true;v.caughtIn='Great Ball'
  }
  d.b.end='win'
  settle(c,d.b,d.ctx)
  assert.equal(progress(c,10),capture?1:2)
  assert.equal(progress(c,13),capture?0:1)
  assert.equal(progress(c,14),0)
  assert.equal(c.trail,14)
 }
})

test('Speed checks use deployed party stats, including a switched or recalled partner, excluding weather',()=>{
 for(const speed of [124,125,126])for(const pos of ['lead','sent','recalled','unused']){
  const c=newCampaign(0),lead=pos==='lead'||pos==='recalled'
  const m=createMon(64,5,14)
  m.nature='Modest';m.iv[5]=speed-124
  assert.equal(derive(m).speed,speed)
  c.box[lead?0:3]=m
  pinTrail(c,10)
  const d=start(c),q=d.ctx.expedition
  const hint=trailForecast(c,q,fieldSize(q.level))
  assert.ok(!hint.includes('undefined'))
  assert.equal(hint.startsWith('Two clues on victory'),lead&&speed>=125)
  if(!lead&&speed>=125)assert.match(hint,/Send out Kadabra .* from reserve/)
  if(pos==='sent'||pos==='recalled')assert.ok(switchPokemon(d.b,d.b.units[3].uid))
  play(d)
  assert.equal(progress(c,10),speed>=125&&pos!=='unused'?2:1)
 }
 const c=newCampaign(0)
 c.hour=12;c.box[0]=createMon(55,5,11)
 pinTrail(c,10)
 const d=start(c),golduck=d.b.units[0]
 assert.equal(d.b.weather,'Rain')
 assert.equal(golduck.speed,111)
 assert.equal(battleStat(golduck,'speed',d.b),150)
 assert.match(trailForecast(c,d.ctx.expedition,2),/One clue/)
 play(d)
 assert.equal(progress(c),1)
 const ribbon=newCampaign(0)
 ribbon.box[0].nature='Curious';ribbon.box[0].held='Dawn ribbon'
 pinTrail(ribbon,10)
 assert.match(trailForecast(ribbon,expedition(ribbon),2),/Two clues on victory/)
 play(start(ribbon))
 assert.equal(progress(ribbon),2)
})

test('The preview lists actual levels, accounts for every ball type and uses loaned balls before owned balls',()=>{
 const c=newCampaign(0)
 c.bag={}
 assert.doesNotMatch(expedition(c).details,/catch|capture/i)
 pinTrail(c,13)
 assert.equal(ballCount(c.bag),0)
 assert.match(expedition(c).details,/Poké Mart/)
 for(const k of balls){
  assert.equal(ballCount({[k]:1}),1)
  assert.match(expedition({...c,bag:{[k]:1}}).details,/use Catch/)
 }
 c.bond.Keepers=3
 const q=prepareExpedition(c)
 assert.equal(ballCount(c.bag,q.supplies),2)
 assert.match(q.details,/use Catch/)
 const d=start(c)
 assert.deepEqual(group(c).map(v=>v.level),[6,5])
 assert.deepEqual(d.b.units.filter(u=>u.wild).map(u=>u.level),[6,5])
 assert.equal(ballCount(d.b.bag),2)
 d.b.bag['Great Ball']--
 const plan=returnPlan(c,d.b,d.ctx)
 assert.equal(plan.bag['Great Ball'],0)
 assert.deepEqual(plan.spent,[])
})

test('Wild Pokémon vary one slot as they grow. Ditto always arrives with Transform alone',()=>{
 let diverse=0
 for(const id of new Set(populations.flat())){
  const base=species[id].learn.slice(0,4),sets=new Set()
  assert.deepEqual(wildMon(id,55,.38).moves,base,'Unconfigured practice opponents keep the authored moves')
  for(let level=2;level<=55;level++)for(let k=0;k<6;k++){
   const m=wildMon(id,level,.38,false,k/6)
   if(id===132){
    assert.deepEqual(m.moves,['Transform'])
    assert.deepEqual(getLearn(m),m.moves)
    continue
   }
   assert.equal(m.moves.length,4)
   assert.equal(new Set(m.moves).size,4)
   assert.equal(m.moves[0],base[0])
   assert.ok(m.moves.every(key=>getLearn(m).includes(key)))
   assert.ok(m.moves.some(key=>moves[key].p&&moves[key].c<=2))
   const changes=m.moves.filter((key,i)=>key!==base[i]).length
   assert.equal(changes,level<8?0:1)
   if(level===55)sets.add(m.moves.join('/'))
  }
  if(sets.size>1)diverse++
 }
 assert.ok(diverse>=140)
})

test('New save fields reject stale and malformed group plans and invalid clue credit',()=>{
 const d=start(newCampaign(0))
 assert.ok(validSave(d))
 for(const patch of [{enemy:[10]},{enemy:[10,10]},{enemy:[10,151]},{key:1},{revealed:13},{charm:5},{rare:true},{region:7},{map:39},{level:61}]){
  const bad=copy(d);Object.assign(bad.c.hunt,patch)
  assert.ok(!validSave(bad),JSON.stringify(patch))
 }
 for(const patch of [{replaced:14},{replaced:151},{clueTarget:151},{locked:1},{charm:'yes'}]){
  const bad=copy(d);Object.assign(bad.ctx.expedition,patch)
  assert.ok(!restoreSave(bad))
 }
})
