// Exhaust every ordered prefix, executing travel and settling the actual fields.
// Wins here isolate campaign state. The battle simulator tests the fights.
import assert from 'node:assert/strict'
import {performance} from 'node:perf_hooks'
import {viridian,helper,clear,verify} from './kanto-path.mjs'
import {gyms,unmet} from '../src/kanto/progress.js'
import {catalogByKey,complete} from '../src/story.js'
import {capFor,caps} from '../src/kanto/leaders.js'
import {getLearn} from '../src/roster.js'
import {alive} from '../src/combat.js'
const start=performance.now(),report={orders:0,transitions:0,checkpoints:0}
const seen=new Set()
function walk(c,starter,remaining){
 const count=c.badges.length
 assert.equal(capFor(c),caps[count])
 assert.equal(complete(c,'forestClinic'),false)
 assert.ok(!c.visited.includes('forest'))
 assert.ok(unmet(c,catalogByKey.coach7),'Giovanni cannot be first, or precede Silph')
 assert.ok(unmet(c,catalogByKey.gym7))
 if(!remaining.length){
  report.orders++
  assert.deepEqual([...c.badges].sort(),[0,1,2,3,4,5,6])
  return
 }
 for(const g of remaining){
  const id=g.id,copy=structuredClone(c)
  assert.equal(unmet(copy,catalogByKey['coach'+id]),'')
  assert.ok(unmet(copy,catalogByKey['gym'+id]))
  const first=starter+'.'+id+'.'+count
  const check=!seen.has(first)
  const trainer=clear(copy,'coach'+id,{check})
  assert.equal(copy.badges.length,count)
  assert.ok(complete(copy,'coach'+id))
  assert.equal(unmet(copy,catalogByKey['gym'+id]),'')
  const {b,q,r}=clear(copy,'gym'+id,{check})
  report.transitions+=2
  assert.equal(b.id,g.map)
  assert.equal(trainer.b.id,g.map)
  assert.equal(q.level,caps[count]-2)
  assert.equal(q.level,trainer.q.level+2)
  assert.deepEqual(q.enemy,g.teams[count])
  const foe=b.units.filter(v=>v.side&&v.index!=null)
  assert.ok(foe.length<=6)
  assert.equal(foe.at(-1).level,caps[count]-1)
  assert.ok(foe.at(-1).moves.includes(g.tm),g.name+' needs '+g.tm+' at '+count)
  assert.equal(alive(b).filter(v=>!v.side&&!v.npc).length,count?3:2)
  assert.ok(copy.box.every(m=>m.level<=capFor(copy)&&m.moves.every(k=>getLearn(m).includes(k))))
  assert.equal(r.badge,g.badge)
  assert.deepEqual(copy.badges,[...c.badges,id])
  assert.deepEqual(copy.tms,[...c.tms,g.tm])
  assert.ok(unmet(copy,catalogByKey['gym'+id]))
  if(check){verify(copy);seen.add(first);report.checkpoints++}
  walk(copy,starter,remaining.filter(other=>other!==g))
 }
}
const starters=process.argv.includes('--quick')?[1]:[1,4,7,25]
for(const starter of starters){
 const c=viridian(starter,508+starter)
 helper(c,16);helper(c,19)
 walk(c,starter,gyms.slice(0,7))
 console.log('Starter',starter,JSON.stringify(report))
}
assert.equal(report.checkpoints,49*starters.length)
assert.equal(report.orders,5040*starters.length)
console.log('Gym orders verified in '+((performance.now()-start)/1000).toFixed(1)+'s')
