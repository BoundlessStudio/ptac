import assert from 'node:assert/strict'
import test from 'node:test'
import {cast,catalogByKey,contextOf} from '../src/story.js'
import {contract,opponentsFor,encounter,need,party} from '../src/campaign.js'
import {gymPlan} from '../src/move-reminder.js'
import {gymAdvice} from '../src/matchup-ui.js'
import {species} from '../src/roster.js'
import {moves} from '../src/rules.js'
import {rematches} from '../src/kanto/arenas.js'
import {missionAt} from '../src/kanto/progress.js'
import {fieldLines} from '../src/kanto/field-lines.js'
import {questions,talkWith,invitationLine} from '../src/community/conversation.js'
import {viridian,helper,clear,visit,rocketRoute,save} from './kanto-path.mjs'
import {postgame,withParty} from './kanto-fixtures.mjs'
import {restoreSave} from '../src/saves.js'
globalThis.__HOSTED__=true
const {screens}=await import('../src/screens.js')
delete globalThis.__HOSTED__
const opts={check:false}
const appFor=c=>({...screens,c,settings:{difficulty:1},home:true,page:'journal',stage:{},audio:{setScene(){}},
 dialog(page,title,body,opts){this.page=page;this.output=body;this.previous=opts?.back;this.foot=opts?.foot}})
const read=app=>app.output.replaceAll('&#39;',"'").replaceAll('&amp;','&')
test('Pewter’s survey crew is underground while Oak and the player guard the lamp outside',()=>{
 const c=viridian(25,48),ctx=contextOf(catalogByKey.beacon)
 visit(c,'pewter')
 const app=appFor(c)
 for(const [day,hour] of [[11,7],[12,22]]){
  Object.assign(c,{day,hour})
  const q=contract(c,ctx),b=encounter(c,ctx)
  assert.equal(b.place,'pewter')
  assert.equal(b.objective,'guard')
  if(day===11)assert.equal(b.weather,'Sun')
  else assert.ok(b.night)
  assert.match(invitationLine(c,q,q.speaker),/Pewter Quarry.*watch outside/)
  app.brief(ctx)
  assert.match(read(app),/museum crew.*below us.*survey lamp outside.*way back/)
  const [[who,line]]=fieldLines(q,c)
  assert.equal(cast[who][0],'Professor Oak')
  assert.match(line,/called down to the crew.*echo up here/)
  assert.doesNotMatch(line,/dark|shadow|down here/i)
 }
})
test('briefings explain free lead changes only when Party can change the starters',()=>{
 const c=viridian(25,48),ctx=contextOf(catalogByKey.coach1)
 visit(c,'cerulean')
 const app=appFor(c)
 app.brief(ctx)
 assert.doesNotMatch(read(app),/Switch position/)
 for(const id of [143,17,38,70,102])helper(c,id)
 const order=[...c.order]
 app.brief(ctx)
 assert.match(read(app),/Change who starts for free.*Party.*Switch position.*switching takes a turn/)
 app.home=false
 app.brief(ctx)
 assert.doesNotMatch(read(app),/Switch position/)
 assert.deepEqual(c.order,order)
})
test('Moltres warns about low starting HP and returns to the same brief after declining or accepting Rescue',async()=>{
 const c=withParty(postgame(48),[18,55,62,26,143,38],45),ctx=contextOf(catalogByKey.legend146a)
 visit(c,'victory')
 c.commitment='Rescue'
 const [bird,duck,,reserve]=party(c)
 Object.assign(bird,{nickname:'Nugget',condition:.05})
 Object.assign(duck,{nickname:'Puddles',condition:.22})
 reserve.condition=.05
 const app=appFor(c),before=structuredClone(c)
 let saved=0
 app.save=()=>saved++;app.audio.fx=app.toast=()=>{}
 app.brief(ctx,'journal')
 const low=encounter(c,ctx).units.filter(v=>!v.side&&v.deployed&&v.hp<=v.max/4)
 assert.deepEqual(low.map(v=>v.name),['Nugget','Puddles'])
 assert.ok(read(app).includes('Low HP · '+low.map(v=>v.name+' '+v.hp+'/'+v.max).join(', ')+'</strong>'))
 assert.match(read(app),/data-act="rescueCall"/)
 await app.journey('rescueCall',[])
 assert.equal(app.page,'rescueCall')
 assert.match(read(app),/for free.*once a day/)
 assert.match(app.foot,/data-act="returnBrief".*Cancel/)
 await app.journey(app.previous,[])
 assert.equal(app.page,'brief')
 assert.deepEqual(c,before)
 await app.journey('rescueCall',[])
 await app.journey('callJoy',[])
 assert.equal(saved,1)
 assert.equal(app.page,'brief')
 assert.deepEqual(app.preview,ctx)
 assert.equal(app.previous,'journal')
 assert.deepEqual([c.day,c.hour,c.coins,c.rescueDay],[before.day,before.hour,before.coins,c.day])
 assert.ok(party(c).every(m=>!m.condition))
 assert.doesNotMatch(read(app),/starter-care|rescueCall/)
 reserve.condition=.25
 app.brief(ctx)
 assert.doesNotMatch(read(app),/starter-care/)
 bird.condition=0
 app.brief(ctx)
 assert.match(read(app),/Low HP · Raichu 55\/220.*Tap Party to change who starts/)
 assert.doesNotMatch(read(app),/rescueCall/)
 app.home=false
 app.brief(ctx)
 assert.doesNotMatch(read(app),/starter-care/)
})
test('free care at a Center uses battle HP rounding and leaves one heal button when a partner fainted too',async()=>{
 const c=viridian(25,48),ctx=contextOf(catalogByKey.coach1)
 visit(c,'cerulean')
 helper(c,143)
 const [lead,partner]=party(c),app=appFor(c)
 app.save=app.audio.fx=app.toast=()=>{}
 lead.condition=.25 // 20/77 is above the low HP threshold after rounding.
 app.brief(ctx)
 assert.doesNotMatch(read(app),/starter-care/)
 lead.condition=.24
 app.brief(ctx)
 assert.match(read(app),/Low HP · Pikachu 19\/77.*data-act="healBrief"/)
 await app.journey('healBrief',[])
 assert.equal(lead.condition,undefined)
 assert.doesNotMatch(read(app),/starter-care/)
 lead.condition=.24;partner.condition=0
 app.brief(ctx)
 assert.match(read(app),/Low HP .*Tap Heal free below/)
 assert.doesNotMatch(read(app),/data-act="healBrief"/)
 assert.match(app.foot,/data-act="healBrief".*Snorlax fainted/)
})
function compare(c,key){
 const original=catalogByKey[key],ctx=contextOf(original),snapshot=JSON.stringify(c)
 const q=contract(c,ctx),team=opponentsFor(c,ctx)
 assert.deepEqual(missionAt(c,original),q)
 assert.ok(q.talk.some(([id,line])=>id===q.speaker&&line===q.details))
 const a=appFor(c);a.home=false;a.viewMission(key)
 assert.ok(read(a).includes(q.details),key+' · '+q.details)
 assert.ok(read(a).includes(cast[q.speaker][0]))
 if(q.setup)assert.ok(read(a).includes(q.setup))
 assert.equal(JSON.stringify(c),snapshot)
 visit(c,q.place)
 assert.equal(need(c,q),'')
 const local=appFor(c)
 local.viewMission(key)
 assert.ok(read(local).includes(q.details),key+' on site '+q.details)
 if(q.setup)assert.ok(read(local).includes(q.setup))
 const b=encounter(c,ctx)
 assert.equal(b.desc,[q.details,q.branch].filter(Boolean).join(' · '))
 const foes=b.units.filter(u=>u.side)
 assert.deepEqual(foes.map(u=>[u.id,...u.moves]),team.map(m=>[m.id,...m.moves]))
 const levels=foes.map(u=>u.level)
 const shown=read(local).match(/Opponents · Lv\. (\d+)(?:–(\d+))?/)
 assert.ok(shown,key+' opponent levels')
 assert.deepEqual([+shown[1],+(shown[2]||shown[1])],[Math.min(...levels),Math.max(...levels)],key)
 const knows=k=>foes.find(u=>u.moves.includes(k))
 if(q.gym)assert.ok(foes.at(-1).moves.includes(q.signature))
 if(q.coach===2||q.gymId===2){
  const sweeper=knows('Low Sweep')
  assert.equal(q.details.includes('Low Sweep'),!!sweeper,key+' '+c.badges.length)
  if(sweeper){
   assert.equal(moves['Low Sweep'].r,1)
   assert.equal(moves['Low Sweep'].effect,'slow')
   assert.ok(q.details.includes(species[sweeper.id].name))
  }else if(q.coach===2)assert.equal(knows('Flash Cannon').id,81)
  else assert.equal(moves[knows('Thunder Wave').moves.find(k=>k==='Thunder Wave')].effect,'paralysis')
 }
 if(q.gymId===4){
  const haze=knows('Clear Smog')
  assert.equal(q.details.includes('Clear Smog'),!!haze)
  assert.equal(!!haze,c.badges.length>=3)
  if(haze)assert.equal(haze.id,110)
 }
 if(q.coach===4){
  assert.equal(q.details.includes('poison'),!!knows('Sludge Bomb'))
  if(!knows('Sludge Bomb'))assert.equal(knows('Confuse Ray').id,41)
 }
 if(q.mentor===5||q.coach===5||q.gymId===5){
  const push=knows('Psychic')
  assert.equal(q.details.includes('push'),!!push)
  assert.equal(q.details.includes('Teleport'),!push)
  assert.ok(q.details.includes(species[(push||knows('Teleport')).id].name))
  if(q.mentor===5){
   assert.equal(knows('Teleport').id,63)
   assert.ok(!foes.flatMap(u=>u.moves).some(k=>['push','pull','swap'].includes(moves[k].effect)))
   assert.doesNotMatch([invitationLine(c,q,9),talkWith(c,9,q),questions(c,9,q).flat()].join(' '),/push|shove|suddenly moved/)
  }
 }
 if(q.coach===6||q.gymId===6){
  assert.equal(b.weather,'Sun')
  assert.doesNotMatch(q.details,/recharg/i)
  assert.ok(!foes.flatMap(v=>v.moves).some(k=>moves[k].recharge))
  if(q.coach===6)assert.equal(knows('Flame Charge').id,77)
 }
 if(q.gymId!=null){
  const tip=questions(c,q.speaker,q).flat()
  assert.ok(tip.includes(q.details),key+' phone')
 }
 if(q.rematch!=null){
  assert.equal(q.setup,rematches[q.rematch].brief)
  assert.equal(b.weather,q.weather)
  for(const [x,z,kind,h] of rematches[q.rematch].changes){
   const t=b.tiles[z*b.w+x]
   assert.equal(t.kind,kind);assert.equal(t.h,h)
  }
  if(q.rematch===5){
   assert.equal(moves[knows('Whirlpool').moves.find(k=>k==='Whirlpool')].effect,'pull')
   assert.doesNotMatch(q.setup,/push/)
  }
  if(q.rematch===6){
   assert.equal(knows('Blast Burn').id,6)
   assert.ok(moves['Blast Burn'].recharge)
   assert.ok(!knows('Sunny Day'))
   assert.doesNotMatch(q.setup+' '+gymAdvice(c,6,b.weather),/sun(light|ny)?\b/i)
  }
 }
 const after=restoreSave(JSON.parse(JSON.stringify(save(c,b,ctx))))
 assert.deepEqual(contract(after.c,after.ctx).details,q.details)
 assert.equal(after.b.desc,b.desc)
 return q
}
test('Every Gym slot and mentoring tier matches the real enemy loadouts, remote Journal, call, local briefing and deployment',()=>{
 let checks=0
 for(let i=0;i<8;i++){
  const order=[5,2,0,3,1,6,4].filter(k=>k!==i)
  const c=viridian([1,4,7,25][i%4],42+i)
  if(i===7){
   for(const j of order)for(const type of ['coach','gym'])clear(c,type+j,opts)
   for(const k of rocketRoute)clear(c,k,opts)
  }
  for(let n=c.badges.length;n<=(i===7?7:6);n++){
   const run=structuredClone(c)
   compare(run,'coach'+i)
   clear(run,'coach'+i,opts)
   compare(run,'gym'+i)
   clear(run,'gym'+i,opts)
   compare(run,'mentor'+i)
   checks+=3
   if(n<order.length)for(const type of ['coach','gym'])clear(c,type+order[n],opts)
  }
  const after=postgame()
  if(i!==7)compare(after,'mentor'+i)
  clear(after,'mentor'+i,opts)
  compare(after,'rematch'+i)
 }
 assert.equal(checks,150)
})
test('Sandstorm is named in the Fire rematch’s Reminder even for an unequipped TM',()=>{
 const c=postgame()
 const index=helper(c,54,50)
 c.order=[index]
 const m=c.box[index]
 m.moves=m.moves.filter(name=>name!=='Rain Dance')
 const tip=gymPlan(c,{gymId:6,weather:'Sandstorm',draft:new Map(),order:c.order})
 assert.match(tip.purpose,/Change Sandstorm to Rain/)
})
