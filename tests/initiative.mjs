// Compare the displayed order to the queue when everyone holds position.
// No movement, attacks, switch, weather transitions, captures or items.
import assert from 'node:assert/strict'
import {ids} from '../src/roster.js'
import {active,wait,timeline} from '../src/combat.js'
import {battlefield} from './field-fixture.mjs'
const cases={
 normal:({})=>{},
 oneHaste:({a})=>a.stages={speed:1},
 twoSlow:({g})=>g.stages={speed:-2},
 statusOverlap:({a,g,v,w})=>{
  a.stages={speed:2};g.stages={speed:-1};v.stages={speed:-1};w.stages={speed:1};v.status={flinch:2};w.status={sleep:2}
 },
 burnWakes:({v})=>{v.turns=1;v.status={sleep:2,burn:2}},
 tileWakes:({w,b})=>{w.turns=1;w.status={sleep:2};b.tiles[w.i].burn=3},
}
let schedules=0,actions=0,failed=0
for(const [name,arrange] of Object.entries(cases)){
 const errors=[],byIndex={}
 for(const id of ids){
  const f=battlefield({team:[id,7],enemy:[19,4]})
  const {b,a,g,v,w}=f
  b.nextRound=10000
  a.turns=1;g.at=22;v.at=32;w.at=40
  if(name==='tileWakes')w.types=['Normal']
  arrange(f)
  const old=JSON.stringify(b)
  const visible=timeline(b,14)
  assert.equal(JSON.stringify(b),old,'Opening Turn order changed the battle')
  schedules++
  for(const [i,event] of visible.entries()){
   const current=active(b)
   actions++
   if(current.uid!==event.uid||event.tick!==b.time){
    errors.push({id,i,expected:[current.uid,b.time],shown:[event.uid,event.tick]})
    byIndex[i]=(byIndex[i]||0)+1
    break
   }
   wait(b,true)
  }
 }
 console.log(name,errors.length,'mistimed schedules',JSON.stringify(errors[0]||{}),JSON.stringify(byIndex))
 failed+=errors.length
}
console.log({schedules,actions,failed})
if(failed)process.exitCode=1

