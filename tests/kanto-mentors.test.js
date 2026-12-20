import test from 'node:test'
import assert from 'node:assert/strict'
import {viridian,champion,clear,verify,visit,helper} from './kanto-path.mjs'
import {gyms,missionAt,unmet,honor} from '../src/kanto/progress.js'
import {contextOf,requests,catalogByKey} from '../src/story.js'
import {encounter,guestFor} from '../src/campaign.js'
import {species} from '../src/roster.js'
import {auto} from '../src/ai.js'

test('All local jobs, leader encounters and legendary visits have their own opening and closing',()=>{
 const quests=requests.filter(q=>q.local||q.mentor!=null||q.rematch!=null||q.edict)
 assert.equal(quests.length,30+16+10)
 for(const field of ['details','closing']){
  assert.ok(quests.every(q=>q[field].length>30))
  assert.equal(new Set(quests.map(q=>q[field])).size,quests.length)
 }
})
test('Each Leader can send one independent guest. It never takes a slot or becomes a capture, even after a reload',()=>{
 const base=viridian()
 for(const n of [16,19,4,7,25])helper(base,n,9)
 champion(base)
 for(const m of base.box)m.level=55
 assert.equal(requests.filter(q=>q.support).length,8)
 for(const {id,name} of gyms){
  const c=structuredClone(base),key='mentor'+id,mentor=catalogByKey[key]
  const job=catalogByKey[mentor.assist],support=job.support
  assert.equal(support.mentor,id)
  assert.equal(mentor.place,job.place)
  assert.equal(guestFor(c,missionAt(c,job)),null)
  assert.equal(unmet(c,mentor),'')
  assert.ok(missionAt(c,mentor).setup.includes(job.title))
  const promise=clear(c,key)
  assert.ok(promise.q.closing.includes(species[support.partner].name))
  const q=missionAt(c,job)
  assert.ok(q.branch.includes(name))
  assert.ok(q.branch.includes(species[support.partner].name))
  assert.equal(guestFor(c,q),support.partner)
  const lineup=c.order.slice(),captured=c.caught.slice(),team=c.box.map(m=>m.id)
  visit(c,job.place)
  const ctx=contextOf(job),b=encounter(c,ctx)
  verify(c,b,ctx)
  const guests=b.units.filter(u=>u.npc&&!u.side&&!u.escort)
  assert.deepEqual(guests.map(u=>u.id),[support.partner])
  assert.equal(b.units.filter(u=>!u.npc&&!u.side&&!u.reserve).length,b.fieldLimit)
  assert.equal(b.units.filter(u=>!u.npc&&!u.side).length,6)
  let n=0
  while(!b.end){
   assert.ok(++n<400,name)
   b.events=[]
   auto(b)
   if(n===4)verify(c,b,ctx)
  }
  assert.ok(['win','loss'].includes(b.end))
  clear(c,job.key)
  assert.deepEqual(c.box.map(m=>m.id),team)
  assert.deepEqual(c.order,lineup)
  assert.deepEqual(c.caught,captured)
  assert.ok(!honor(c,job.place))
  const later=missionAt(c,catalogByKey['rematch'+id])
  assert.equal(guestFor(c,later),null)
  verify(c)
  // Completing the local job first still grants a rematch and introduces
  // no hint that would ask the player to repeat a completed mission.
  const early=structuredClone(base)
  clear(early,job.key)
  const result=clear(early,key)
  assert.equal(result.q.setup,undefined)
  assert.ok(!result.q.closing.includes(job.title))
  assert.equal(unmet(early,catalogByKey['rematch'+id]),'')
  verify(early)
 }
})
