// Recover in Viridian after the rival battle and travel to Saffron. Make a real track, catch Voltorb,
// compare leaving it in storage, deploying it, and evolving it. Each match
// starts from the same post-hunt team, Bag, rival and random seed.
import assert from 'node:assert/strict'
import {entry} from './kanto-summit-entry.mjs'
import {writeFileSync,mkdirSync} from 'node:fs'
import {catalogByKey,contextOf} from '../src/story.js'
import {encounter,need,contract,prepareExpedition,revealExpedition,expedition,leaveWild,canRun,settle,healAtCentre,register} from '../src/campaign.js'
import {restoreSave} from '../src/saves.js'
import {pinTrail} from '../src/trails.js'
import {trade} from '../src/mart.js'
import {catchTurn} from '../src/auto-catch.js'
import {species,evolve} from '../src/roster.js'
import {plan,auto} from '../src/ai.js'
import {strictAction} from './battle-runner.mjs'
import {invariant} from './battle-invariants.mjs'
import {save,visit,verify} from './kanto-path.mjs'
const ctx=contextOf(catalogByKey.summit)
const raw=entry()
let {c}=restoreSave(structuredClone(raw))
const replay=()=>{
 const data=restoreSave(JSON.parse(JSON.stringify(save(c))))
 assert.ok(data)
 c=data.c
}
function fight(team,difficulty,counts){
 const b=encounter(team,ctx,difficulty)
 for(let n=0;!b.end&&n<500;n++){
  strictAction(b,plan(b))
  if(counts)counts.turns++
  b.events=[]
 }
 invariant(b)
 assert.ok(['win','loss'].includes(b.end))
 return b
}
const lost=fight(c,'Standard')
assert.equal(lost.end,'loss')
assert.equal(lost.round,4)
settle(c,lost,ctx)
replay()
assert.equal(c.place,'viridian')
assert.equal(c.day,28)
assert.equal(c.hour,7)
assert.equal(c.coins,3986)
visit(c,'saffron',true)
const original=c.order.slice()
assert.ok(pinTrail(c,100))
const journeys=[]
const search=()=>{
 healAtCentre(c)
 for(const [type,n] of [['Poké Ball',5],['Great Ball',4]])while((c.bag[type]||0)<n)assert.ok(trade(c,type,true,1))
 const q=prepareExpedition(c)
 assert.equal(q.trail,100)
 revealExpedition(c,q)
 const context={expedition:expedition(c)}
 const b=encounter(c,context,'Standard')
 const app={b,c,ctx:context,settings:{autoCatch:'Tracked & Shiny'},autoThrows:new Map()}
 for(let n=0;!b.end&&n<450;n++){
  const shot=catchTurn(app)
  if(canRun(b,context)&&(b.captured.length||shot?.pause)){
   assert.ok(leaveWild(c,b,context))
   break
  }
  b.events=[]
  auto(b,shot)
  if(shot?.catchUid!=null&&b.events.some(e=>e.type==='capture')){
   app.autoThrows.set(shot.catchUid,(app.autoThrows.get(shot.catchUid)||0)+1)
  }
 }
 assert.ok(b.end)
 if(!b.reward)settle(c,b,context)
 verify(c,b,context)
 journeys.push({outcome:b.end,foes:q.enemy,day:c.day,level:c.order.map(i=>c.box[i].level)})
 replay()
}
for(let n=0;n<24&&!c.box.some(m=>m.id===100);n++)search()
const index=c.order.find(i=>c.box[i].id===100)
assert.ok(Number.isInteger(index))
const caught=c.box[index]
assert.equal(caught.level,42)
assert.equal(caught.met.level,42)
assert.ok(caught.moves.includes('Thunderbolt'))
assert.equal(journeys.length,2)
assert.deepEqual(journeys.map(j=>j.outcome),['win','escaped'])
assert.deepEqual([c.coins,c.day,c.hour,c.seed],[4150,28,13,1314147951])
assert.equal(caught.met.place,'saffron')
assert.deepEqual(c.order,[...original,index])
healAtCentre(c)
visit(c,'victory',true)
assert.equal(need(c,contract(c,ctx)),'')
const count=Number(process.argv[2]||32)
assert.ok(Number.isInteger(count)&&count>0&&count<=1024)
const result={count,journeys,tests:[],turns:0,battles:0,day:c.day,coins:c.coins}
for(const difficulty of ['Relaxed','Standard','Expert'])for(const extra of [0,100,101]){
 const team=structuredClone(c)
 // The PC's Store button removes only this slot. A direct evolution
 // without learning a new move retains the caught partner's loadout.
 if(!extra)team.order=team.order.filter(i=>i!==index)
 else if(extra===101){
  const mon=team.box[index]
  assert.ok(evolve(mon,species[mon.id].evolutions[0],team))
  register(team,mon.id)
  assert.equal(mon.id,101)
  assert.deepEqual(mon.moves,caught.moves)
 }
 assert.deepEqual(team.order.slice(0,5),original)
 assert.equal(team.coins,c.coins)
 assert.deepEqual(team.bag,c.bag)
 verify(team)
 const row={difficulty,extra,wins:0,outcomes:[]}
 for(let i=0;i<count;i++){
  const game=structuredClone(team)
  game.seed=(game.seed+Math.imul(0x9e3779b9,i))>>>0
  const b=fight(game,difficulty,result)
  assert.deepEqual(b.units.filter(u=>u.side).map(u=>u.id),[18,112,65,130,59,9])
  assert.deepEqual(b.units.filter(u=>!u.side).map(u=>u.id),[114,6,55,18,20,...extra?[extra]:[]])
  result.battles++
  row.wins+=Number(b.end==='win')
  row.outcomes.push(b.end==='win'?b.round:-b.round)
 }
 result.tests.push(row)
 console.log(difficulty,extra?species[extra].name:'Original five',row.wins,'of',count,'wins')
}
assert.equal(result.battles,9*count)
assert.ok(result.turns>result.battles)
assert.deepEqual(raw,entry())
mkdirSync('.work/kanto',{recursive:true})
writeFileSync('.work/kanto/summit-sixth-'+count+'.json',JSON.stringify(result))
console.log('Victory Road after Saffron',result.battles,'battles',result.turns,'turns')
