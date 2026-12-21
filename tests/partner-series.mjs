import {exercise} from './kanto-states.mjs'
import {saveTag} from '../src/saves.js'
import assert from 'node:assert/strict'
import {difficulties} from '../src/challenges.js'
import {createMon,getLearn} from '../src/roster.js'
import {encounter} from '../src/campaign.js'
import {storyline,requests} from '../src/story.js'
import {auto,plan} from '../src/ai.js'
import {active,unit,affected,validTarget,affordable,actions} from '../src/combat.js'
import {supports} from '../src/assists.js'
import {teamPlays,followThrough} from '../src/teamwork.js'
import {moves} from '../src/rules.js'
import {preview,needsWarning} from '../src/planning.js'
import {invariant} from './battle-invariants.mjs'
import {restoreSave} from '../src/saves.js'

const variants=[
 [[25,4,7,1,16,133],[26,5,8,2,17,134],[26,6,9,3,18,134]],
 [[7,25,1,4,35,133],[8,25,2,5,36,133],[9,26,3,6,36,135]],
 [[4,1,25,7,16,133],[5,2,25,8,17,133],[6,3,26,9,18,134]],
 [[133,25,7,1,16,4],[133,25,8,2,17,5],[133,26,9,3,18,6]],
 [[7,25,133,1,35,4],[8,26,133,2,36,5],[9,26,133,3,36,6]],
 // Give a legal Giga Impact user a turn rather than relying on an
 // opponent rolling it on a late-game trainer team.
 [[25,129,1,4,16,133],[26,129,2,5,17,134],[130,26,3,6,18,134]]
]
let total=0,wins=0,turns=0,saves=0,checkpoints=0,offers=0,used=0,exact=0
const activations={},rivals={},results={}
const timings={instant:0,charged:0,recharge:0,solarInSun:0,solarOutOfSun:0}
const delays={},recovery={}
function observeMove(b,u,m,offset,weather){
 if(!m||m.item)return
 // Count the committed attack exactly once. A later impact can trigger
 // a boss phase and change the weather before the next command appears.
 const events=b.events.slice(offset)
 const queued=events.some(e=>e.type==='label'&&e.text==='Charging')
 const cast=events.some(e=>e.type==='cast'&&e.uid===u.uid&&e.name===m.name)
 if(!queued&&!cast)return // The walk ended the battle or knocked out the user.
 assert.equal(queued,!!m.delay,m.name+' in '+weather)
 if(m.name==='Solar Beam'){
  assert.equal(queued,weather!=='Sun')
  if(queued)timings.solarOutOfSun++
  else timings.solarInSun++
 }
 if(queued){
  delays[m.name]=(delays[m.name]||0)+1
  timings.charged++
 }else if(m.recharge){
  assert.ok(cast)
  if(u.hp)assert.ok(events.some(e=>e.type==='label'&&e.text==='Recharge next turn'))
  recovery[m.name]=(recovery[m.name]||0)+1
  timings.recharge++
 }else timings.instant++
}
for(const difficulty of difficulties){
 for(const [index,levels] of variants.entries())for(const [key,list] of [['main',storyline],['side',requests]])for(const q of list){
  const {c,ctx}=exercise(q,{levels,seed:483+index*123})
  if(!q.tutorial)for(const i of c.order){
    const m=c.box[i]
   if(index>0){
    const priorities=index===5?['Giga Impact','Dragon Dance','Roar']:index===1?['Skull Bash','Surf','Thunderbolt','Thunder Shock']:index===2?['Sunny Day','Solar Beam']:
     index===3?['Helping Hand','Surf','Thunderbolt']:['Rock Smash','Acid Spray','Tail Whip','Trailblaze','Thunderbolt','Quick Attack']
    const learned=getLearn(m)
    m.moves=[...new Set([...priorities.filter(k=>learned.includes(k)),...m.moves])].slice(0,4)
   }
  }
  if(index===1)for(const i of c.order){
   const m=c.box[i]
   // Keep Skull Bash the sole damaging attack. A freshly created level-24
   // Blastoise has no inherited moves and learns Withdraw at level 26.
   if(m.id===9&&getLearn(m).includes('Skull Bash')){
    m.moves=['Skull Bash','Haze','Tail Whip','Rain Dance']
    assert.ok(m.moves.every(name=>getLearn(m).includes(name)),m.moves.join(', '))
   }
  }
  let b=encounter(c,ctx,difficulty)
  let steps=0
  while(!b.end&&steps++<900){
   const options=teamPlays(b)
   if(options.length){
    checkpoints++
    if(steps%3===0||!saves){
     const data={...saveTag,home:false,c,b,ctx}
     const copy=restoreSave(JSON.parse(JSON.stringify(data)))
     assert.ok(copy,[difficulty,index,key,q.n,steps])
     assert.deepEqual(teamPlays(copy.b),options)
     b=copy.b;saves++
    }
   }
   const u=active(b)
   const play=followThrough(b,u),choice=plan(b)
   if(play){
    const m=actions(u,b).find(k=>k.name===play.move),t=b.tiles[play.i]
    assert.ok(m&&!m.delay&&affordable(u,m)&&validTarget(b,u,m,t))
    const hit=affected(b,u,m,t)
    assert.ok(hit.every(v=>v.side!==u.side))
    assert.ok(play.targets.every(id=>hit.includes(unit(b,id))))
    const before=JSON.stringify(b)
    const outcome=preview(b,u,m,t)
    assert.equal(JSON.stringify(b),before)
    assert.ok(!needsWarning(outcome),JSON.stringify({ctx,index,difficulty,play,outcome}))
    const hits=outcome.rows.filter(r=>play.targets.includes(r.uid))
    assert.equal(hits.length,play.targets.length)
    assert.ok(hits.every(r=>r.delta<0))
    assert.equal(play.damage,-hits.reduce((n,r)=>n+r.delta,0))
    if(choice.m?.name===play.move&&choice.target===play.i&&choice.i===u.i)exact++
    offers++
    const table=u.side?rivals:activations
    if(u.side){
     assert.notEqual(difficulty,'Relaxed')
     assert.ok(!u.wild)
    }
    const summary=table[play.first]??={offers:0,accepted:0,sites:{}}
    summary.offers++
    const record=summary.sites[q.title]??=[0,0]
    record[0]++
    if(choice.m&&supports(moves[play.first],choice.m)&&!choice.switch){
     summary.accepted++;record[1]++;used++
    }
   }
   const offset=b.events.length,weather=b.weather
   auto(b,choice)
   observeMove(b,u,choice.m,offset,weather)
   invariant(b)
   turns++
  }
  total++
  assert.ok(b.end&&b.round<48,[difficulty,index,key,q.n,'stalled'].join(' '))
  if(b.end==='win')wins++
  const row=results[difficulty]??={wins:0,losses:0,failures:{}}
  if(b.end==='win')row.wins++
  else{
   row.losses++
   if(key==='main')row.failures[q.n+1]=(row.failures[q.n+1]||0)+1
  }
 }
 console.log(difficulty,JSON.stringify(results[difficulty]))
}
console.log(JSON.stringify({total,wins,turns,saves,checkpoints,offers,used,exact}))
console.log('Trainer options',JSON.stringify(rivals))
console.log('Partner options',JSON.stringify(Object.fromEntries(Object.entries(activations).map(([k,r])=>[k,[r.offers,r.accepted]]))))
console.log('Committed moves',timings,'charges',delays,'recharge attacks',recovery)
assert.ok(timings.solarInSun>0&&timings.solarOutOfSun>0)
assert.ok(timings.instant>timings.charged+timings.recharge)
assert.deepEqual(Object.keys(recovery).sort(),['Blast Burn','Giga Impact','Hyper Beam'])
for(const name of ['Skull Bash','Sky Attack','Solar Beam'])assert.ok(delays[name]>0,name)
assert.equal(total,(storyline.length+requests.length)*difficulties.length*variants.length)
assert.ok(offers>0&&used>0&&saves>0)

