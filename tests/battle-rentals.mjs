// Winning the first invitational also crosses the League rank at 25.
function rankedBag(c){
 const bag={...c.bag}
 assert.ok(c.bond.League<25&&c.bond.League+3>=25)
 for(const k of ['Expert Belt','Shell Bell'])bag[k]=(bag[k]||0)+1
 return bag
}
import {saveTag} from '../src/saves.js'
import {postgame as newCampaign} from './kanto-fixtures.mjs'
// Exhaust the opening orders for both rental modes. Fainted Tower partners
// are left in the squad, interleaved with the surviving lineup. Test each
// distinct order of one through six survivors, including an empty bench.
import assert from 'node:assert/strict'
import {newRun,runBattle,stageFor,prizeFor} from '../src/challenges.js'
import {campHeal,recruitTower,takeSupply,claimTower,towerLevel} from '../src/tower.js'
import {reachFloor} from './tower-fixture.mjs'
import {fieldSize,alive,actions} from '../src/combat.js'
import {getLearn,derive} from '../src/roster.js'
import {invariant} from './battle-invariants.mjs'
import {selection} from './battle-coverage.mjs'
import {battleRun} from './battle-runner.mjs'
import {validSave,restoreSave} from '../src/saves.js'

function orders(list,prefix=[]){
 const rest=[]
 for(const id of list){
  const seq=[...prefix,id]
  rest.push(seq,...orders(list.filter(i=>i!==id),seq))
 }
 return rest
}
const slots=[0,1,2,3,4,5]
const lineups=orders(slots)
const full=lineups.filter(q=>q.length===6)
assert.equal(new Set(lineups.map(a=>a.join())).size,1956)
assert.equal(full.length,720)
const c=newCampaign(483),cases=[]
for(const kind of ['tower','tournament']){
 for(let n=0;n<(kind==='tower'?12:4);n++){
  const base=kind==='tower'?reachFloor(newCampaign(483),n):newRun(c,kind,true)
  for(const order of kind==='tower'?lineups:full)cases.push({base,n,order})
 }
}
assert.equal(cases.length,26352)
// These survivor orders could reach the time limit on Ivory Ramparts.
// Keep the full fight, recovery and payout checks in the quick suite too.
const regressions=process.argv.includes('--regressions')
const floorEleven=[
 19594,19660,19692,19725,19763,19790,19793,19858,19866,19937,19959,19975,20083,
 20132,20216,20247,20312,20325,20328,20426,20489,20491,20528,20551,20573,20630,
 20643,20664,20671,20711,20716,20723,20725,20728,20737,20742,20752,20776,20785,
 20789,20790,20792,20802,20807,20870,20875,20878,20880,20958,21057,21058,21141,
 21144,21196,21197,21344,21377,21378,21404,21417,21441,21444
]
// A wave arriving with only Water attacks can stall a slowed banner
// holder with Water Absorb in Vermilion Harbor.
const harbor=[2245,2261,2408,2773,2841,3035,3050,3314,3566,3571,3605,3857]
const chosen=regressions?[...harbor,...floorEleven]:selection(cases.length)
if(regressions){
 assert.ok(process.argv.includes('--play'),'Run --regressions together with --play')
 assert.equal(new Set(chosen).size,chosen.length)
 assert.ok(floorEleven.every(i=>cases[i].base.kind==='tower'&&cases[i].n===10))
 assert.ok(harbor.every(i=>cases[i].base.kind==='tower'&&cases[i].n===1))
}
let tower=0,tournament=0,openings=0,reserves=0
const seen=new Set()
const simulate=process.argv.includes('--play'),diagnose=process.argv.includes('--diagnose')
const {play,history,report}=battleRun({full:true,trace:process.argv.includes('--trace')})
const extra={advances:0,finals:0,blessings:0,supplies:0,heals:0,rejected:0}
const results={},failures=[]
const json=x=>JSON.parse(JSON.stringify(x))

// Try each camp alternative from the same checkpoint. Healing a survivor
// must not consume a Revive or spend the campaign trainer's own supplies.
function campOptions(next){
 assert.ok(recruitTower(next,-1))
 if(next.phase==='supply'){assert.ok(takeSupply(next,0));extra.supplies++}
 for(const [k,m] of next.squad.entries())for(const item of Object.keys(next.pack)){
  const q=structuredClone(next),hp=m.condition
  const allowed=next.pack[item]>0&&(item==='Revive'?hp===0:['Potion','Full Restore'].includes(item)&&hp>0&&hp<1)
  assert.equal(campHeal(q,k,item),allowed,item+' at '+hp)
  if(!allowed){assert.deepEqual(q,next);extra.rejected++;continue}
  extra.heals++
  const restored=item==='Revive'?.5:item==='Potion'?Math.min(1,hp+32/derive(m).max):1
  assert.equal(q.squad[k].condition,restored)
  assert.deepEqual(q.pack,{...next.pack,[item]:next.pack[item]-1})
  for(const [i,other] of next.squad.entries())if(i!==k)assert.deepEqual(q.squad[i],other)
 }
}

function finish(i,run,b){
 const {kind,n}=run,ctx={kind,run},guest=structuredClone(c)
 const isTower=kind==='tower',state={...saveTag,c:guest,b,ctx,home:false}
 if(isTower){
  if(n<4)guest.seed=483+i
  guest.tower=n;guest.towerEntry={id:run.attempt,cleared:n,closed:false}
 }
 play(state,['auto','first','quickest','last'][i%4])
 const row=results[kind+' '+(n+1)]??={win:0,loss:0}
 row[b.end]++
 const reward=prizeFor(guest,b,ctx),won=b.end==='win',final=won&&n+1===run.limit
 assert.equal(!!reward.next,won&&(!final||isTower))
 assert.deepEqual(guest.box,c.box)
 assert.deepEqual(guest.bag,final&&!isTower?rankedBag(c):c.bag)
 assert.equal(guest.arenas,c.arenas+Number(final&&!isTower))
 assert.equal(guest.coins,c.coins+(final&&!isTower?200:0))
 assert.equal(guest.tower,isTower?n+Number(won):c.tower)
 if(!won&&!isTower)assert.deepEqual(guest,c)
 if(isTower)assert.equal(guest.towerEntry.closed,!won)
 if(final)extra.finals++
 const saved=json(state)
 assert.ok(validSave(saved))
 const loaded=restoreSave(saved)
 assert.ok(loaded)
 // Reopening the results after a reload cannot pay out a second time.
 assert.deepEqual(prizeFor(loaded.c,loaded.b,loaded.ctx),json(reward))
 assert.deepEqual(loaded.c,json(guest))
 if(!reward.next)return
 if(!final)extra.advances++
 const next=loaded.b.reward.next
 assert.equal(next.n,n+1)
 assert.equal(next.kind,kind)
 if(!isTower){assert.deepEqual(next.squad,json(run.squad));return}
 assert.deepEqual(next.pack,json(b.bag))
 const blessing=next.n===8
 if(blessing)extra.blessings++
 for(const [k,m] of next.squad.entries()){
  const survivor=b.units.find(v=>!v.side&&!v.npc&&v.floor===m.floor&&v.slot===m.slot)
  assert.equal(m.id,run.squad[k].id)
  assert.equal(m.level,towerLevel)
  const ratio=survivor?survivor.hp/survivor.max:0
  assert.equal(m.condition,Math.min(1,ratio+(blessing?.5:0)))
 }
 if(final){
  assert.ok(recruitTower(next,-1))
  assert.ok(claimTower(loaded.c,next,-1))
  assert.ok(!claimTower(loaded.c,next,-1))
  assert.equal(loaded.c.coins,guest.coins+600)
 }else campOptions(next)
 assert.ok(validSave(loaded))
}

function check(i,{base,n,order}){
 // Floors 1–4 cannot yet have six partners. Keep all 1,956 probes on
 // each floor, varying the draft and using only reachable squad sizes.
 const early=base.kind==='tower'&&n<4
 const run=early?reachFloor(newCampaign(483+i),n):structuredClone(base)
 run.n=n
 const stage=stageFor(run)
 const roster=run.squad.slice()
 if(early){
  order=order.filter(k=>k<roster.length)
  if(!n)order=order[0]===1?[1,0]:[0,1]
  if(!order.length)order=[0]
 }
 const live=order.map(k=>roster[k])
 const down=slots.filter(k=>k<roster.length&&!order.includes(k))
 const arranged=live.slice()
 for(const k of down){
  roster[k].condition=0
  arranged.splice((i+k)%(arranged.length+1),0,roster[k])
 }
 run.squad=arranged
 if(run.kind==='tower')tower++
 else tournament++
 const snapshot=structuredClone(run)
 const b=runBattle(run)
 assert.deepEqual(run,snapshot,'opening changed the camp')
 invariant(b)
 const cap=fieldSize(stage.level)
 assert.equal(b.fieldLimit,cap)
 assert.equal(b.weather,stage.weather)
 const active=alive(b).filter(v=>!v.side&&!v.npc)
 const party=b.units.filter(v=>!v.side&&!v.npc)
 assert.deepEqual(active.map(v=>v.id),live.slice(0,cap).map(m=>m.id))
 assert.deepEqual(party.map(v=>v.id),live.map(m=>m.id))
 assert.deepEqual(party.map(v=>v.index),live.map((_,j)=>j))
 for(const [k,v] of party.entries()){
  const m=live[k]
  assert.equal(!!v.reserve,k>=cap)
  assert.equal(v.held,m.held)
  assert.equal(v.level,m.level)
  assert.equal(v.hp,v.max)
  assert.equal(v.moves.length,v.id===132?1:4)
  assert.ok(m.moves.every(key=>getLearn(m).includes(key)))
  assert.deepEqual(actions(v,b).map(a=>a.name),m.moves)
  openings++
  if(v.reserve)reserves++
 }
 const code=[base.kind,n,run.seed,...party.map(v=>v.floor==null?v.id:v.floor+':'+v.slot)].join('/')
 assert.ok(!seen.has(code),'duplicate rental order')
 seen.add(code)
 if(simulate)finish(i,run,b)
}
for(const i of chosen){
 try{check(i,cases[i])}
 catch(error){
  const {base,n,order}=cases[i]
  console.error('node tests/battle-rentals.mjs '+(simulate?'--play ':'')+'--case='+i,base.kind,n,order,error.message,JSON.stringify(history))
  if(!diagnose)throw error
  failures.push(i)
 }
 if(simulate&&(i+1)%1000===0)console.log('Played',i+1,'of',chosen.length,'rentals ·',report.turns,'turns ·',failures.length,'failures')
}
assert.deepEqual(failures,[])
assert.equal(seen.size,chosen.length)
if(simulate){
 assert.equal(report.battles,chosen.length)
 assert.equal(report.wins,extra.advances+extra.finals)
 assert.equal(report.wins+report.losses,chosen.length)
 assert.equal(report.late,0)
 if(chosen.length===cases.length){
  for(const [stage,row] of Object.entries(results))assert.equal(row.win+row.loss,stage.startsWith('tower')?1956:720)
  assert.equal(Object.keys(results).length,16)
  for(const [k,v] of Object.entries(extra))assert.ok(v>0,k)
 }
 console.log('Rental battles',report,extra,results)
}
if(chosen.length===cases.length){
 assert.equal(tower,12*1956)
 assert.equal(tournament,4*720)
 assert.ok(reserves>0)
}
console.log('Rental openings',{tower,tournament,partners:openings,reserves})
