// Compare three legal ways out of Viridian from the same guided opening.
// Results describe the Auto player with the indicated constraints. They
// do not predict player win rates or assume the player spent money.
import assert from 'node:assert/strict'
import {mkdirSync,writeFileSync} from 'node:fs'
import {opening} from './kanto-guide.mjs'
import {visit,verify} from './kanto-path.mjs'
import {strictAction} from './battle-runner.mjs'
import {invariant} from './battle-invariants.mjs'
import {catalogByKey,contextOf} from '../src/story.js'
import {starters} from '../src/trainer.js'
import {difficulties} from '../src/challenges.js'
import {gyms} from '../src/kanto/leaders.js'
import {prepareExpedition,revealExpedition,expedition,encounter,contract,need,settle,healAtCentre} from '../src/campaign.js'
import {plan} from '../src/ai.js'
import {catchTurn} from '../src/auto-catch.js'
import {prepare} from './kanto-pregame.mjs'
import {derive,health} from '../src/roster.js'

const count=Number(process.argv[2]||12)
assert.ok(Number.isInteger(count)&&count>=1&&count<=1024)
const controls=['direct','matchups','explore']
const report={count,controls,rows:[],battles:0,actions:0,openings:0,exploration:0,heals:0,swaps:0,lessons:0}
const branches=gyms.filter(g=>g.id!==7)
assert.equal(branches.length,7)
function play(c,ctx,difficulty,control){
 const q=contract(c,ctx)
 assert.equal(need(c,q),'',q.key||'hunt')
 if(control!=='direct'&&!ctx.expedition)prepare(c,ctx,difficulty,report)
 const b=encounter(c,ctx,difficulty)
 const app={b,c,ctx,settings:{autoCatch:'All Wild'},autoThrows:new Map()}
 for(let n=0;n<500&&!b.end;n++){
  const aim=ctx.expedition&&catchTurn(app)
  if(aim?.catchUid!=null)app.autoThrows.set(aim.catchUid,(app.autoThrows.get(aim.catchUid)||0)+1)
  strictAction(b,aim&&!aim.pause?aim:plan(b))
  report.actions++
  b.events=[]
 }
 assert.ok(b.end)
 invariant(b)
 report.battles++
 const coins=c.coins,day=c.day
 settle(c,b,ctx)
 if(b.end==='loss'){
  assert.equal(c.day,day+1)
  assert.equal(c.coins,coins-Math.floor(coins/10))
  assert.equal(c.place,c.lastCenter)
  assert.ok(c.order.every(i=>health(c.box[i])===derive(c.box[i]).max))
 }
 return b.end==='win'
}
function stop(c,where){
 visit(c,where)
 if(healAtCentre(c))report.heals++
}
function expand(c,difficulty){
 for(const where of ['viridian','cerulean']){
  stop(c,where)
  const q=prepareExpedition(c)
  revealExpedition(c,q)
  play(c,{expedition:expedition(c)},difficulty,'explore')
  report.exploration++
 }
 verify(c)
 return c
}
function attempt(c,gym,difficulty,control){
 const base=structuredClone(c)
 const steps=[catalogByKey['coach'+gym],catalogByKey['gym'+gym]]
 const lead=c.order.slice(),size=lead.length
 let wins=0
 for(const step of steps){
  stop(c,step.place)
  const ctx=contextOf(step)
  if(!play(c,ctx,difficulty,control)){
   assert.ok(!c.badges.includes(gym))
   stop(c,step.place)
   assert.equal(need(c,step),'','A lost fight must be retryable')
   break
  }
  wins++
 }
 verify(c)
 assert.equal(c.badges.includes(gym),wins===2)
 assert.equal(base.badges.length,0)
 return {size,wins}
}
for(const difficulty of difficulties)for(const first of starters)for(const pick of [19,69]){
 for(let i=0;i<count;i++){
  const seed=(i+1)*757+13
  const {c}=opening(first,seed,pick,difficulty,false)
  c.cityStep=5
  assert.deepEqual(c.box.map(m=>m.id),[first,16,pick])
  verify(c)
  report.openings++
  const extended=expand(structuredClone(c),difficulty)
  for(const {id:gym} of branches)for(const control of controls){
   const team=structuredClone(control==='explore'?extended:c)
   const {size,wins}=attempt(team,gym,difficulty,control)
   report.rows.push({difficulty,first,pick,seed,gym,control,size,wins})
  }
 }
 console.log(difficulty,first,pick,report.rows.length,'first Gym paths,',report.battles,'battles')
}
assert.equal(report.rows.length,count*starters.length*2*difficulties.length*7*3)
assert.equal(report.exploration,report.openings*2)
assert.ok(report.swaps&&report.lessons)
mkdirSync('.work/kanto',{recursive:true})
writeFileSync('.work/kanto/first-gym-'+count+'.json',JSON.stringify(report))
for(const difficulty of difficulties){
 for(const control of controls){
  const paths=report.rows.filter(r=>r.control===control&&r.difficulty===difficulty)
  console.log(difficulty,control,paths.length,'paths · clearances by Leader',branches.map(g=>paths.filter(r=>r.gym===g.id&&r.wins===2).length).join('/'))
 }
}
console.log('Complete',JSON.stringify({...report,rows:report.rows.length}))
