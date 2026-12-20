// Real Koga and Lorelei matches against a player who intentionally
// sets up first. The regular AI-vs-AI trials rarely open with three boosts.
import {strict as assert} from 'node:assert'
import {viridian,eight,clear,save} from './kanto-path.mjs'
import {withParty} from './kanto-fixtures.mjs'
import {strictAction} from './battle-runner.mjs'
import {invariant} from './battle-invariants.mjs'
import {encounter,party,need,contract} from '../src/campaign.js'
import {catalogByKey,contextOf} from '../src/story.js'
import {leagueContext,enterLeague} from '../src/kanto/league.js'
import {capFor} from '../src/kanto/leaders.js'
import {getLearn} from '../src/roster.js'
import {recallMove} from '../src/move-reminder.js'
import {active,actions,affordable,validTarget,where,unit} from '../src/combat.js'
import {difficulties} from '../src/challenges.js'
import {plan} from '../src/ai.js'
import {restoreSave} from '../src/saves.js'

const options={check:false}
const team=[25,20,64,42,35,130]
const training=['Nasty Plot','Swords Dance','Calm Mind','Nasty Plot','Amnesia','Dragon Dance']
function setup(n,seed){
 const c=viridian(25,seed)
 let ctx
 if(n===8){
  eight(c,options)
 }else{
  for(const i of [0,1,2,3,5,6].slice(0,n))for(const k of ['coach','gym'])clear(c,k+i,options)
  clear(c,'coach4',options)
  ctx=contextOf(catalogByKey.gym4)
 }
 withParty(c,team,capFor(c))
 for(const [i,m] of party(c).entries()){
  assert.ok(getLearn(m).includes(training[i]),m.id+' '+training[i])
  if(!m.moves.includes(training[i]))m.moves=recallMove(m,3,training[i]).moves
 }
 if(n===8){
  assert.ok(enterLeague(c))
  ctx=leagueContext(c)
 }else assert.equal(need(c,contract(c,ctx)),'')
 return {c,ctx}
}
function boosts(u){return Object.values(u.stages||{}).filter(n=>n>0).reduce((s,n)=>s+n,0)}
function play(b,c,ctx,times){
 let commands=0,buffs=0,attempts=0,cleared=0,saved=0
 const uses=new Map()
 while(!b.end){
  const u=active(b),used=uses.get(u.uid)||0
  let command
  const next=training[team.indexOf(u.id)]
  if(!u.side&&used<times){
   const m=actions(u,b).find(m=>m.name===next)
   if(m&&affordable(u,m)&&validTarget(b,u,m,where(b,u))){
    uses.set(u.uid,used+1)
    command={m,i:u.i,target:u.i}
    buffs++
   }
  }
  command??=plan(b)
  const reset=u.side&&['haze','smog'].includes(command.m?.effect)
  const current=reset?b.units.filter(t=>!t.side&&boosts(t)).map(t=>t.uid):[]
  if(reset){
   attempts++
   const file=restoreSave(JSON.parse(JSON.stringify(save(c,b,ctx))))
   assert.ok(file)
   assert.deepEqual(plan(file.b),command)
   saved++
  }
  strictAction(b,command)
  invariant(b)
  if(reset)cleared+=current.filter(id=>{
   const target=unit(b,id)
   return target.hp>0&&!target.reserve&&!b.end&&!boosts(target)
  }).length
  assert.ok(++commands<350)
 }
 assert.ok(b.round<=48&&['win','loss'].includes(b.end),'A setup match must resolve before the deadline')
 return {commands,buffs,attempts,cleared,saved,wins:+(b.end==='win')}
}
const report={}
for(const n of [3,4,5,6,8])for(const seed of [43,19])for(const difficulty of difficulties)for(const times of [1,2,3]){
 const {c,ctx}=setup(n,seed),b=encounter(c,ctx,difficulty)
 const key=(n===8?'Lorelei ':'Koga ')+difficulty
 const stats=report[key]??={battles:0}
 stats.battles++
 const row=play(b,c,ctx,times)
 for(const [k,v] of Object.entries(row))stats[k]=(stats[k]||0)+v
}
for(const [k,r]of Object.entries(report)){
 assert.ok(r.buffs>=r.battles,k+' player never tried to set up')
 assert.ok(r.attempts>0&&r.cleared>0,k+' never answered a setup')
 assert.equal(r.saved,r.attempts)
}
console.table(report)
