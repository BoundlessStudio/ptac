// A controlled comparison based on the team in the Rain phone journey.
// The snapshot is reconstructed from the levels and moves in the report.
// These are seeded Auto decisions and cannot predict a human win rate.
import assert from 'node:assert/strict'
import {mkdirSync,writeFileSync} from 'node:fs'
import {withParty} from './kanto-fixtures.mjs'
import {viridian,visit,clear,verify} from './kanto-path.mjs'
import {invariant} from './battle-invariants.mjs'
import {strictAction} from './battle-runner.mjs'
import {pinTrail} from '../src/trails.js'
import {catchTurn} from '../src/auto-catch.js'
import {trade} from '../src/mart.js'
import {plan} from '../src/ai.js'
import {unit} from '../src/combat.js'
import {contextOf,catalogByKey} from '../src/story.js'
import {encounter,healAtCentre,prepareExpedition,revealExpedition,expedition,leaveWild,canRun,settle} from '../src/campaign.js'
import {recallMove} from '../src/move-reminder.js'

import {followUp} from './kanto-gym-followup.mjs'

const retry=process.argv.includes('--follow')
const backups=[]
const count=Number(process.argv[2]||128)
const orderings={original:[0,1,2],mud:[0,1,2],pair:[0,2,1],grass:[2,0,1],reserve:[2,1,0]}
const result={count,autoWins:Object.fromEntries(Object.keys(orderings).map(k=>[k,0])),
 trials:0,sightings:Array(8).fill(0),caught:Array(8).fill(0),unresolved:0,winsAfter:0,outcomes:{},rounds:0}
const ctx=contextOf(catalogByKey.gym2)
function starter(seed){
 const c=withParty(viridian(7,seed),[7,16,69])
 clear(c,'coach2')
 healAtCentre(c)
 for(const [i,m] of c.box.entries()){
  assert.equal(m.id,[7,16,69][i])
  m.level=[7,3,6][i];m.xp=0;m.skills=m.level>=4?[0]:[]
 }
 c.coins=345;c.expeditions=5
 c.bag={'Poké Ball':5,'Great Ball':4,Potion:5,Revive:1,'Full Restore':2,Ether:1}
 verify(c)
 return c
}
function battle(c,ctx){
 const b=encounter(c,ctx,'Standard')
 const app={b,c,ctx,settings:{autoCatch:'Tracked & Shiny'},autoThrows:new Map()}
 let turns=0
 while(!b.end&&turns++<500){
  if(ctx.expedition&&b.captured.some(i=>unit(b,i).id===50)&&canRun(b,ctx)){
   assert.ok(leaveWild(c,b,ctx))
   break
  }
  const aim=ctx.expedition&&catchTurn(app)
  if(aim?.catchUid!=null)app.autoThrows.set(aim.catchUid,(app.autoThrows.get(aim.catchUid)||0)+1)
  strictAction(b,aim&&!aim.pause?aim:plan(b))
  b.events=[]
 }
 assert.ok(b.end)
 invariant(b)
 result.trials++
 result.rounds+=b.round
 return b
}
for(let index=1;index<=count;index++){
 const c=starter(index*757+13)
 for(const [name,order] of Object.entries(orderings)){
  if(name==='mud')c.box[0]=recallMove(c.box[0],1,'Mud Shot')
  c.order=order.slice()
  const b=battle(c,ctx)
  if(b.end==='win')result.autoWins[name]++
 }
 c.order=[0,1,2]
 assert.ok(pinTrail(c,50))
 let seen=false,found=false
 for(let n=0;n<8;n++){
  visit(c,'vermilion')
  healAtCentre(c)
  for(const [k,max] of [['Great Ball',4],['Poké Ball',5]])while((c.bag[k]||0)<max&&trade(c,k,true,1)){}
  visit(c,'diglett')
  const q=prepareExpedition(c)
  assert.equal(q.trail,50)
  if(!seen&&q.enemy.includes(50)){seen=true;result.sightings[n]++}
  revealExpedition(c,q)
  const hunt={expedition:expedition(c)}
  const b=battle(c,hunt)
  settle(c,b,hunt)
  result.outcomes[b.end]=(result.outcomes[b.end]||0)+1
  verify(c)
  const index=c.box.findIndex(m=>m.id===50)
  if(index<0)continue
  assert.ok(seen)
  found=true;result.caught[n]++
  visit(c,'vermilion')
  healAtCentre(c)
  c.order=[index,1,2,0]
  if(battle(c,ctx).end==='win')result.winsAfter++
  break
 }
 if(!found&&retry)backups.push({checkpoint:c,seed:index*757+13})
 if(!found)result.unresolved++
 if(index%32===0)console.log(index,JSON.stringify(result))
}
assert.equal(result.caught.reduce((a,b)=>a+b,0)+result.unresolved,count)
mkdirSync('.work/kanto',{recursive:true})
writeFileSync('.work/kanto/surge-options-'+count+'.json',JSON.stringify(result,null,2))
console.log(JSON.stringify(result))
if(retry)followUp(2,backups,battle)
