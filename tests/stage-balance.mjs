// Fixed starting situations, real AI turns to completion. Progression helpers
// only set up each checkpoint. No multipliers, retries or free heals during play.
// Copy this file next to the same fixtures in the release build to compare.
import assert from 'node:assert/strict'
import {writeFileSync} from 'node:fs'
import {viridian,eight,clear,clearBattle,visit,helper,fresh} from './kanto-path.mjs'
import {withParty} from './kanto-fixtures.mjs'
import {strictAction} from './battle-runner.mjs'
import {field} from './combat-fixture.mjs'
import {reachFloor} from './tower-fixture.mjs'
import {encounter} from '../src/campaign.js'
import {guardians,sanctuaries} from '../src/collection.js'
import {contextOf,catalogByKey} from '../src/story.js'
import {leagueContext,enterLeague} from '../src/kanto/league.js'
import {healTeam} from '../src/kanto/care.js'
import {runBattle,difficulties} from '../src/challenges.js'
import {active,unit} from '../src/combat.js'
import {plan} from '../src/ai.js'
import {moves} from '../src/rules.js'
import {statGroups} from '../src/battle-stats.js'
const baseline=!moves.Haze
const rows=[]
function simulate(b,group,key,starter){
 const trace=process.argv.includes('--trace='+[key,starter,b.difficulty].join('/'))
 const row={group,key,starter,difficulty:b.difficulty,actions:0,setup:0,reset:0,recover:0,healing:0,
  healsWon:0,streak:0,positive:0,negative:0,drop:0,swap:0,pivot:0,pass:0,run:0}
 const runs=new Map(),streaks=new Map(),healed=new Set()
 while(!b.end){
  assert.ok(++row.actions<900,JSON.stringify(row))
  const u=active(b),choice=plan(b),m=choice.m
  if(choice.switch){row.swap++;if(Object.values(u.stages||{}).some(n=>n<0))row.drop++}
  const recover=m?.p<0
  if(recover)row.recover++
  const streak=recover?(streaks.get(u.uid)||0)+1:0
  streaks.set(u.uid,streak)
  row.streak=Math.max(streak,row.streak)
  if(m&&!m.p&&statGroups[m.effect])row.setup++
  if(['haze','smog'].includes(m?.effect))row.reset++
  if(['pivot','baton'].includes(m?.effect))row.pivot++
  if(m?.effect==='baton')row.pass++
  if(trace)console.log(b.round,b.time,u.uid,u.name,u.hp+'/'+u.max,u.energy,JSON.stringify(u.stages||{}),m?.name||choice.switch&&'switch '+choice.switch||'wait',choice.target,Math.round(choice.score||0))
  b.events=[]
  strictAction(b,choice)
  for(const e of b.events){
   const v=unit(b,e.uid)
   if(e.type==='hp'&&e.amount<0){
    row.healing-=e.amount
    if(recover&&v?.side===u.side)healed.add(u.side)
   }
   if(e.type==='faint'&&v?.side!==u.side){
    const n=(runs.get(u.uid)||0)+1
    runs.set(u.uid,n);row.run=Math.max(n,row.run)
   }
  }
  for(const v of b.units){
   if(!baseline&&(b.end||v.reserve||v.hp<=0))assert.ok(!v.stages)
   for(const n of Object.values(v.stages||{})){
    row.positive=Math.max(n,row.positive)
    row.negative=Math.min(n,row.negative)
    assert.ok(Number.isInteger(n)&&Math.abs(n)<=6&&n!==0)
   }
  }
 }
 row.round=b.round;row.victory=b.end==='win'?1:0
 row.healsWon=Number(healed.has(row.victory?0:1))
 row.night=Number(b.round>48)
 assert.ok(b.end==='loss'||b.end==='win')
 rows.push(row)
}
function trials(c,ctx,group,key){
 const start=JSON.stringify(c)
 for(const difficulty of difficulties){
  const player=JSON.parse(start)
  const b=encounter(player,ctx,difficulty)
  simulate(b,group,key,c.trainer.first)
 }
 assert.equal(JSON.stringify(c),start)
}
const options={check:false}
for(const [i,starter] of [1,4,7,25].entries()){
 const seed=[43,19,337,12345][i]
 const home=fresh(starter,seed)
 trials(home,contextOf(catalogByKey.duel),'opening','duel')
 for(let j=0;j<7;j++){
  const early=viridian(starter,seed)
  clear(early,'coach'+j,options)
  trials(early,contextOf(catalogByKey['gym'+j]),'first Gym','gym'+j)
 }
 const c=eight(withParty(viridian(starter,seed),[starter,16,6,31,65,9],40),options)
 withParty(c,[26,143,6,31,65,9],55)
 healTeam(c.box)
 for(const rematch of [false,true]){
  assert.ok(enterLeague(c))
  for(let n=0;n<5;n++){
   const ctx=leagueContext(c)
   trials(c,ctx,rematch?'title defense':'League','league'+n)
   clearBattle(c,ctx,options)
  }
  healTeam(c.box)
 }
 for(const key of ['warden','notebook','casefile','pallet0','pallet1','pallet2','research','trace'])clear(c,key,options)
 for(const id of [95,18])helper(c,id,35)
 for(const id of guardians)for(const q of sanctuaries(id)){
  visit(c,q.place)
  trials(c,contextOf(q),'legendary',q.key)
  clearBattle(c,contextOf(q),options)
 }
 for(let n=0;n<12;n++){
  const run=reachFloor(structuredClone(c),n,{pair:[i,i+1],offer:0,supply:i%3})
  const copy=structuredClone(run),b=runBattle(run)
  simulate(b,'Tower','floor'+(n+1),starter)
  assert.deepEqual(run,copy)
 }
 console.log('Completed',starter,rows.length)
}
// Mirrors and asymmetric recovery duels use real move data with artificial
// move combinations. They are diagnostic scenarios, never campaign win rates.
for(const difficulty of difficulties)for(const [j,kit] of [
 [['Recover','Tackle'],['Recover','Tackle']],
 [['Swords Dance','Recover','Tackle'],['Growl','Recover','Tackle']],
 [['Nasty Plot','Swift','Recover'],['Amnesia','Swift','Recover']],
 [['Bulk Up','Rest','Rock Smash'],['Harden','Rest','Bite']],
 [['Dragon Dance','Tail Whip','Tackle'],['Recover','Acid Spray','Thunderbolt']],
 [['Agility','Quick Attack','Life Dew'],['Tailwind','Soft-Boiled','Swift']],
 [['Growth','Synthesis','Mega Drain'],['Calm Mind','Recover','Swift']],
 [['Swords Dance','Tackle','Recover'],['Baton Pass','Growl','Recover','Tackle']]
].entries())for(const swaps of [false,true]){
 const {b,u,v}=field({team:swaps?[133,35,25]:[133],enemy:swaps?[133,35,7]:[133],level:25,fieldLimit:2,difficulty,seed:367+j})
 u.moves=kit[0];v.moves=kit[1]
 for(const x of [u,v]){
  x.speed=95;x.hp=Math.floor(x.max*.58);x.held='Leftovers'
 }
 simulate(b,swaps?'recovery + substitutes':'recovery solo',j,0)
}
assert.equal(rows.length,4*(28*3+12)+3*8*2)
const summary={}
for(const group of new Set(rows.map(r=>r.group))){
 const games=rows.filter(r=>r.group===group),sum=k=>games.reduce((v,q)=>v+q[k],0)
 summary[group]={battles:games.length,wins:sum('victory'),turns:sum('actions'),max:Math.max(...games.map(r=>r.actions)),
  heals:sum('recover'),healedWinners:sum('healsWon'),switches:sum('swap'),pivots:sum('pivot'),setup:sum('setup'),reset:sum('reset'),
  fullBoosts:games.filter(r=>r.positive===6).length,timeouts:sum('night'),maxHeals:Math.max(...games.map(r=>r.streak))}
}
console.table(summary)
if(process.argv[2])writeFileSync(process.argv[2],JSON.stringify({baseline,rows,summary},null,1)+'\n')
if(!baseline){
 assert.ok(rows.some(r=>r.healsWon)&&rows.some(r=>r.swap)&&rows.some(r=>r.setup))
 assert.ok(rows.filter(r=>r.starter).every(r=>!r.night),'Inspect the timed-out story battle')
}
