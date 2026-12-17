// Exercise all named escort and rescue missions with real parties, different
// faction routes, all weather and each difficulty. A timeout is a failed test.
import assert from 'node:assert/strict'
import {mkdirSync,writeFileSync} from 'node:fs'
import {skies} from '../src/rules.js'
import {active,alive,changeWeather,escortPlan,movement} from '../src/combat.js'
import {storyline,requests} from '../src/story.js'
import {travelPartner} from '../src/objectives.js'
import {newCampaign,encounter} from '../src/campaign.js'
import {difficulties} from '../src/challenges.js'
import {auto,plan} from '../src/ai.js'
import {createMon} from '../src/roster.js'
import {restoreSave,validSave} from '../src/saves.js'
const trial=process.argv[2]
const teams=[
 [[25,4,7,1,16,133],[26,5,8,2,17,134],[26,6,9,3,18,134]],
 [[1,7,4,25,32,35],[2,8,5,25,33,35],[3,9,6,26,34,36]],
 [[7,25,4,1,133,39],[8,25,5,2,135,40],[9,26,6,3,135,40]],
]
const factions=['Commons','Crown','Keepers']
const profiles=trial?[factions.indexOf(trial)]:[0,1,2]
const runs=[],stalls=[]
let turns=0,walks=0,saves=0
mkdirSync('.work/return',{recursive:true})
for(const i of profiles)for(const [mode,series] of [['main',storyline],['side',requests]])for(const q of series){
 if(!['rescue','escort'].includes(q.objective))continue
 assert.ok(q.traveler,q.title)
 for(const difficulty of difficulties)for(const [j,weather] of skies.entries()){
  const c=newCampaign(483),ctx={[mode]:q.n}
  const party=teams[i][q.level<9?0:q.level<18?1:2]
  c.box=party.map((id,k)=>createMon(id,q.level+1,k*11+9))
  c.order=party.map((_,k)=>k);c.region=q.region;c.caught=c.seen=party.slice()
  c.seed+=1379*j+i*195
  c.flags[2]=factions[i]
  if(i===0)c.bond.Commons=4
  let b=encounter(c,ctx,difficulty)
  changeWeather(b,weather)
  let n=0,freed=0
  while(!b.end&&n++<400){
   const u=active(b)
   assert.ok(u.hp&&!u.reserve)
   const choice=plan(b)
   if(u.escort&&u.i!==choice.i){
    assert.ok(movement(b,u).has(choice.i))
    walks++
   }
   auto(b,choice);b.events=[];turns++
   if(b.rescue?.uid&&!freed){
    freed=b.round
    assert.ok(travelPartner(b).id===q.traveler)
    assert.notEqual(b.goal,b.rescue.seal)
    const data={version:2,c,b,ctx,home:false}
    assert.ok(validSave(data),q.title+' save')
    b=restoreSave(JSON.parse(JSON.stringify(data))).b
    saves++
   }
  }
  const p=travelPartner(b),info={mission:q.title,faction:factions[i],difficulty,weather,level:q.level,round:b.round,won:b.end==='win',reason:b.reason,objective:q.objective,freed}
  if(info.won){
   assert.equal(p.id,q.traveler)
   assert.ok(p.hp>0&&p.i===b.goal)
   if(q.objective==='rescue')assert.ok(freed)
  }
  if(!b.end||b.round>=48){
   console.error('Stall',info.mission,info.faction,difficulty,weather,p?.i,b.goal,alive(b).map(v=>v.i),p&&escortPlan(b,p).remaining)
   stalls.push(info)
   writeFileSync('.work/return/'+factions[i]+'-'+mode+q.n+'-'+weather+'-'+difficulty+'.json',JSON.stringify(b))
  }
  runs.push(info)
 }
}
writeFileSync('.work/return/results-'+(trial||'all')+'.json',JSON.stringify(runs))
console.log({runs:runs.length,won:runs.filter(r=>r.won).length,saves,turns,walks,stalls:stalls.length})
assert.deepEqual(stalls,[])
assert.equal(runs.length,profiles.length*288)
assert.ok(saves>0&&walks>0)

