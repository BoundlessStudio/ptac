import test from 'node:test'
import assert from 'node:assert/strict'
import {earnedTeam} from './cerulean-route.mjs'
import {counterOption,rematchTip} from '../src/matchup-ui.js'
import {battleHint,compareTypes} from '../src/matchups.js'
import {reminderRisk} from '../src/reminder-ui.js'
import {moves} from '../src/rules.js'
import {createMon} from '../src/roster.js'
import {register} from '../src/campaign.js'
import {restoreSave} from '../src/saves.js'
import {collectionLimit} from '../src/capacity.js'
import {opponents,partyCounter} from '../src/kanto/counters.js'

test('Expert Cerulean after six other Gyms. Both stuck routes can find an answer, win and earn the title.',()=>{
 let scouted=0
 for(const key of ['2354601','2450361']){
  const {c,log,results}=earnedTeam(key)
  assert.ok(c.hall)
  assert.equal(c.ending,'Rescue')
  assert.deepEqual(c.badges,[...[...key].map(Number),7])
  assert.ok(results.length<=16&&results.at(-1).won)
  // The pilot seeks a new counter only on attempt four. A route
  // that won earlier still has its failed attempt examined below.
  const followed=!!log.scouted?.some(v=>v.key==='gym1'&&v.goal===100&&v.source==='r5')
  assert.equal(followed,results.length>=4,key)
  if(followed)scouted++
  const loss=results.find(r=>!r.won&&counterOption(r.state.c,r.state.b)?.reserve)
  assert.ok(loss)
  const start=restoreSave(structuredClone(loss.state))
  const story=start.c,b=start.b,other=opponents(b)
  const before=structuredClone(start)
  // At least one safe answer to each active enemy was not enough.
  for(const foe of other.filter(v=>v.index<b.fieldLimit)){
   assert.ok(story.order.some(i=>{
    const {out,back}=compareTypes(story.box[i],foe)
    return out?.mult>=2&&!(back?.mult>1)
   }))
  }
  const advice=counterOption(story,b)
  assert.equal(advice.id,100)
  assert.equal(advice.reserve.id,130)
  assert.equal(advice.move,'Thunderbolt')
  assert.match(rematchTip(story,b),/Gyarados starts in reserve.+Voltorb on Route 5.+Thunderbolt.+4×/)
  assert.match(rematchTip(story,b),/Lv\. 13–17.+reserve earns EXP/)
  assert.deepEqual(start,before,'Inspecting advice cannot advance the save')
  const best=battleHint(story,other,b.fieldLimit).best
  assert.equal(partyCounter(story,b,other.filter(v=>v.index<b.fieldLimit),best),undefined)
  assert.equal(counterOption({...story,box:Array.from({length:collectionLimit},(_,i)=>story.box[i]||story.box[0])},b),undefined)
  const ix=story.box.length
  const backup=createMon(100,40,705)
  story.box.push(backup)
  register(story,100)
  assert.equal(counterOption(story,b)?.index,ix)
  assert.match(rematchTip(story,b),/in your PC knows Thunderbolt/)
  assert.doesNotMatch(rematchTip(story,b),/Lv\. 13–17/)
  backup.condition=0
  assert.equal(counterOption(story,b)?.id,100)
  backup.condition=1
  story.order[story.order.findIndex(i=>story.box[i].id===6)]=ix
  assert.equal(counterOption(story,b),undefined,'A ready partner already covers the switch')
 }
 assert.ok(scouted,'At least one route must play out the Route 5 counter plan')
})

test('Charge risks reflect the actual leads and weather, and the range warning follows the selected slot',()=>{
 const other=[55,62,87,130].map((id,index)=>({...createMon(id,38),index}))
 other[0].moves=['Whirlpool']
 other[1].moves=other[2].moves=['Surf']
 other[3].moves=['Hyper Beam']
 const d={other,limit:3,weather:'Rain'},m=createMon(6,38),beam=moves['Solar Beam']
 const before=structuredClone({m,d})
 assert.match(reminderRisk(m,beam,d),/All opposing leads.*Charizard.*Whirlpool can interrupt/)
 assert.match(reminderRisk(m,beam,{...d,limit:2}),/Both opposing leads/)
 assert.match(reminderRisk(m,beam,{...d,limit:1}),/Golduck/)
 assert.match(reminderRisk(m,beam,{...d,weather:'Clear'}),/interrupt/)
 assert.equal(reminderRisk(m,beam,{...d,weather:'Sun'}),'')
 assert.equal(reminderRisk(m,beam,{...d,other:[]}), '')
 assert.equal(reminderRisk(m,beam,{...d,limit:4}), '')
 assert.equal(reminderRisk(m,moves['Rock Smash'],d),'')
 assert.deepEqual({m,d},before)
 other[0].moves=['Surf']
 assert.match(reminderRisk(m,beam,d),/Protect it/)
 const crab={...createMon(99,39),moves:['Hydro Pump','Mud Shot','Icy Wind','Ferry']}
 const brick=moves['Brick Break']
 const report=reminderRisk(crab,brick,d,0)
 assert.match(report,/Rain boosts Hydro Pump by 25%.*5 to 1 tile/)
 assert.equal(reminderRisk(crab,brick,d,3),'')
 assert.equal(reminderRisk({...crab,held:'Utility Umbrella'},brick,d,0),'')
 assert.equal(reminderRisk(crab,brick,{...d,weather:'Clear'},0),'')
 const duck={...createMon(55,39),moves:['Hydro Pump','Future Sight','Ferry','Mud Shot']}
 assert.equal(reminderRisk(duck,moves['Low Sweep'],d,0),'')
 duck.moves[1]='Water Gun'
 assert.match(reminderRisk(duck,moves['Low Sweep'],d,0),/Rain boosts Hydro Pump/)
})
