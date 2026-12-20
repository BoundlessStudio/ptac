import assert from 'node:assert/strict'
import test from 'node:test'
import {cast,catalogByKey,contextOf} from '../src/story.js'
import {contract,opponentsFor,encounter,need} from '../src/campaign.js'
import {gymPlan} from '../src/move-reminder.js'
import {gymAdvice} from '../src/matchup-ui.js'
import {species} from '../src/roster.js'
import {moves} from '../src/rules.js'
import {rematches} from '../src/kanto/arenas.js'
import {missionAt} from '../src/kanto/progress.js'
import {questions,talkWith,invitationLine} from '../src/community/conversation.js'
import {viridian,helper,clear,visit,rocketRoute,save} from './kanto-path.mjs'
import {postgame} from './kanto-fixtures.mjs'
import {restoreSave} from '../src/saves.js'
globalThis.__HOSTED__=true
const {screens}=await import('../src/screens.js')
delete globalThis.__HOSTED__
const opts={check:false}
const appFor=c=>({...screens,c,settings:{difficulty:1},home:true,page:'journal',stage:{},audio:{setScene(){}},
 dialog(page,title,body){this.page=page;this.output=body}})
const read=app=>app.output.replaceAll('&#39;',"'").replaceAll('&amp;','&')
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
