// Resolve the first Gym as a beginner could, starting with real Route 1
// saves. Teach Rain Dance, use it when legal, and follow the recommended
// trail on a loss. Track partial recoveries without assuming a guaranteed
// catch. No free XP, changes to encounters, extra partners or items.
import assert from 'node:assert/strict'
import {mkdirSync,writeFileSync} from 'node:fs'
import {opening} from './kanto-guide.mjs'
import {visit,verify,save} from './kanto-path.mjs'
import {restoreSave} from '../src/saves.js'
import {starters} from '../src/trainer.js'
import {invariant} from './battle-invariants.mjs'
import {strictAction} from './battle-runner.mjs'
import {plan} from '../src/ai.js'
import {active,actions,affordable,where,validTarget,unit} from '../src/combat.js'
import {pinTrail} from '../src/trails.js'
import {catchTurn,recordCatchTurn} from '../src/auto-catch.js'
import {trade} from '../src/mart.js'
import {contextOf,catalogByKey} from '../src/story.js'
import {gymPlan,applyLineup,recallMove,initialSlot,gymLesson} from '../src/move-reminder.js'
import {counterOption,gymAdvice,rematchTip} from '../src/matchup-ui.js'
import {swapLeads,setOrder} from '../src/matchups.js'
import {encounter,healAtCentre,prepareExpedition,revealExpedition,expedition,leaveWild,canRun,settle,need} from '../src/campaign.js'

import {followUp} from './kanto-gym-followup.mjs'

const retry=process.argv.includes('--follow')
const backups=[]
const count=Number(process.argv[2]||8)
assert.ok(Number.isInteger(count)&&count>=1&&count<=128)
const result={count,battles:0,turns:0,casts:0,taught:0,sightings:0,balls:0,escaped:0,checked:0,rows:[]}
const stops=['coach6','gym6'].map(key=>catalogByKey[key])
function play(c,ctx,change=false,retryPlan=false){
 const b=encounter(c,ctx,'Standard')
 const app={b,c,ctx,settings:{autoCatch:'Tracked & Shiny'},autoThrows:new Map(),autoSetups:new Map()}
 let rain=false
 for(let turn=0;turn<500&&!b.end;turn++){
  if(ctx.expedition&&b.captured.some(uid=>unit(b,uid).id===54)&&canRun(b,ctx)){
   assert.ok(leaveWild(c,b,ctx));result.escaped++
   break
  }
  const aim=ctx.expedition&&catchTurn(app)
  const u=active(b)
  const action=aim&&!aim.pause?aim:plan(b)
  const move=!u.side&&change&&b.weather==='Sun'&&actions(u,b).find(m=>m.name==='Rain Dance')
  // Leave the first two trials identical. On a return trip a low-HP
  // partner can take its attack while Sunny Day is still a threat.
  const hitNow=retryPlan&&u.hp*2<=u.max&&action.m?.p>0&&b.units.some(v=>v.side&&v.hp>0&&v.moves.includes('Sunny Day'))
  if(move&&!hitNow&&affordable(u,move)&&validTarget(b,u,move,where(b,u))){
   strictAction(b,{i:u.i,m:move,target:u.i})
   result.casts++
   rain=true
  }else{
   strictAction(b,action)
   recordCatchTurn(app,action)
   if(b.events.some(e=>e.type==='capture'))result.balls++
  }
  result.turns++
  b.events=[]
 }
 assert.ok(b.end)
 invariant(b)
 if(!b.reward)settle(c,b,ctx)
 result.battles++
 verify(c)
 return {b,rain}
}
function stop(c,place='cinnabar'){
 visit(c,place)
 healAtCentre(c)
}
function teach(c,q){
 const ctx=contextOf(q),b=encounter(c,ctx)
 const other=b.units.filter(o=>o.side)
 const d={order:c.order.slice(),draft:new Map(),other,weather:b.weather,limit:b.fieldLimit,gymId:gymLesson(q)}
 const tip=gymPlan(c,d)
 if(!tip)return
 assert.equal(tip.move.name,'Rain Dance')
 const m=c.box[tip.index]
 const next=recallMove(m,initialSlot(m,tip.move,other),tip.move.name)
 assert.ok(next)
 d.draft.set(tip.index,next)
 const money=c.coins
 assert.ok(applyLineup(c,d))
 assert.equal(money,c.coins)
 assert.match(gymAdvice(c,6),/has Rain Dance/)
 result.taught++
}
function search(c,row){
 if(c.trail!==54)assert.ok(pinTrail(c,54))
 for(let i=0;i<8;i++){
  stop(c,'cerulean')
  for(const [key,n] of [['Great Ball',3],['Poké Ball',5]])while((c.bag[key]||0)<n&&trade(c,key,true,1)){}
  const q=prepareExpedition(c)
  assert.equal(q.trail,54)
  if(q.enemy.includes(54))result.sightings++
  revealExpedition(c,q)
  play(c,{expedition:expedition(c)})
  row.hunts++
  const idx=c.order.findIndex(i=>c.box[i].id===54)
  if(idx<0)continue
  stop(c)
  const target=c.trainer.first===7?1:0
  assert.ok(setOrder(c,swapLeads(c.order,idx,target)))
  row.tracked=true
  break
 }
}
for(const first of starters)for(const pick of [19,69]){
 const total=result.rows.length
 for(let i=0;i<count;i++){
  const seed=(i+1)*757+13
  let {c}=opening(first,seed,pick,'Standard',false)
  c.cityStep=5
  const row={first,pick,seed,firstTry:true,afterPractice:false,tracked:false,hunts:0,losses:[],weather:false}
  for(let attempt=0;attempt<2;attempt++){
   for(const q of stops){
    if(c.done.includes(q.n))continue
    stop(c)
    assert.equal(need(c,q),'')
    teach(c,q)
    const {b,rain}=play(c,contextOf(q),true)
    if(rain)row.weather=true
    if(b.end==='win')continue
    row.firstTry=false
    row.losses.push(q.key)
    assert.equal(b.end,'loss')
    assert.equal(c.badges.length,0)
    assert.equal(c.place,c.lastCenter)
    const fresh=restoreSave(JSON.parse(JSON.stringify(save(c,b,contextOf(q)))))
    assert.ok(fresh)
    assert.equal(rematchTip(fresh.c,fresh.b),rematchTip(c,b))
    result.checked++
    if(!attempt){
     const tip=counterOption(fresh.c,fresh.b)
     c=fresh.c
     if(tip?.id===54){
      assert.equal(tip.place,'cerulean')
      search(c,row)
     }else assert.equal(first,7,'Expected a Psyduck trail when the starter cannot make rain')
    }
    break
   }
   if(c.badges.includes(6))break
  }
  row.afterPractice=c.badges.includes(6)
  assert.equal(c.badges.length,Number(row.afterPractice))
  if(retry&&!row.afterPractice)backups.push({checkpoint:c,seed})
  result.rows.push(row)
 }
 const sample=result.rows.slice(total)
 console.log(first,pick,sample.length,'teams. First attempts',sample.filter(r=>r.firstTry).length,'badge by second try',sample.filter(r=>r.afterPractice).length)
}
const {rows,...stats}=result
assert.equal(rows.length,count*8)
assert.ok(result.checked&&result.casts&&result.taught&&result.sightings)
console.log(JSON.stringify({...stats,runs:rows.length,earned:rows.filter(r=>r.afterPractice).length}))
mkdirSync('.work/kanto',{recursive:true})
writeFileSync('.work/kanto/cinnabar-'+count+'.json',JSON.stringify(result))
if(retry)followUp(6,backups,(c,ctx)=>play(c,ctx,!ctx.expedition,true).b,teach)
