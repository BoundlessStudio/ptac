// Each mission, three difficulties, four real parties, all starting skies.
// Save and immediately resume after breaking through the barrier.
import assert from 'node:assert/strict'
import {skies} from '../src/rules.js'
import {active,changeWeather} from '../src/combat.js'
import {barriers,barrierUp,coreMax} from '../src/barriers.js'
import {difficulties} from '../src/challenges.js'
import {auto,plan} from '../src/ai.js'
import {restoreSave,validSave} from '../src/saves.js'
import {fortSetup,forts} from './fort-fixture.mjs'
const teams=[
 [[26,5,8,2,17,134],[26,6,9,3,18,134]],
 [[2,8,5,25,33,35],[3,9,6,26,34,36]],
 [[8,25,5,2,135,40],[9,26,6,3,135,40]],
 [[5,2,8,25,12,20],[6,3,9,26,12,20]]
]
const series={}
let runs=0,wins=0,saves=0,turns=0
for(const ctx of forts)for(const difficulty of difficulties)for(const [n,team] of teams.entries())for(const weather of skies){
 const squad=team[n%2===0?0:1]
 const d=fortSetup({ctx,squad,clear:false,difficulty,seed:n*169})
 let {b}=d
 const type=b.barrier,site=series[type]??={name:b.label,wins:0,difficulty:{},breaks:0,longest:0}
 assert.equal(b.weather,barriers[type].sky)
 changeWeather(b,weather)
 const before=structuredClone(b)
 let count=0,broken=false
 while(!b.end&&count++<400){
  const shell=barrierUp(b),prev=b.goalHP,actor=active(b)
  assert.ok(actor&&!b.replacement)
  auto(b,plan(b));b.events=[]
  assert.ok(b.goalHP>=0&&b.goalHP<=prev)
  if(shell&&!barrierUp(b)){
   assert.ok(!broken)
   assert.ok(b.goalHP<=coreMax(b))
   site.breaks++;broken=true
   const data={...d,b}
   assert.ok(validSave(data),'Invalid save on '+site.name)
   const loaded=restoreSave(JSON.parse(JSON.stringify(data)))
   assert.ok(loaded)
   assert.equal(loaded.b.barrier,type)
   assert.equal(loaded.b.goalHP,b.goalHP)
   assert.equal(loaded.b.weather,b.weather)
   b=loaded.b;saves++
  }
 }
 assert.ok(b.end&&b.round<48,JSON.stringify({type,squad,difficulty,weather,count,round:b.round,end:b.end}))
 assert.ok(validSave({...d,b}),b.label+' result')
 if(b.end==='win'){
  assert.ok(broken&&b.goalHP===0)
  wins++;site.wins++;site.difficulty[difficulty]=(site.difficulty[difficulty]||0)+1
 }
 site.longest=Math.max(site.longest,count)
 turns+=count;runs++
}
for(const s of Object.values(series))for(const difficulty of difficulties)assert.ok(s.difficulty[difficulty],s.name+' '+difficulty)
assert.equal(forts.length,5)
assert.deepEqual(Object.keys(series).sort(),Object.keys(barriers).sort())
assert.equal(runs,forts.length*difficulties.length*teams.length*skies.length)
console.log(JSON.stringify({runs,wins,turns,saves,series}))

