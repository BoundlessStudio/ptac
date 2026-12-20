import test from 'node:test'
import assert from 'node:assert/strict'
import {viridian} from './kanto-path.mjs'
import {catalogByKey,contextOf} from '../src/story.js'
import {gyms,caps} from '../src/kanto/leaders.js'
import {missionAt} from '../src/kanto/progress.js'
import {opponentsFor} from '../src/campaign.js'
import {moves} from '../src/rules.js'

test('all 108 Gym opponents keep distinct species, a usable attack and the promised signature TM across Badge counts',()=>{
 const c=viridian(),initial=structuredClone(gyms)
 let count=0
 for(const g of gyms){
  for(const n of g.id===7?[7,8]:[0,1,2,3,4,5,6,8]){
   c.badges=gyms.filter(other=>n===8||other.id!==g.id).slice(0,n).map(other=>other.id)
   for(const part of n===8?['rematch']:['coach','gym']){
    const q=missionAt(c,catalogByKey[part+g.id])
    const team=opponentsFor(c,contextOf(q),q)
    const names=team.map(m=>m.id)
    const where=g.name+' · '+n+' Badges · '+part
    assert.deepEqual(names,q.enemy,where)
    assert.equal(new Set(names).size,names.length,where)
    assert.ok(names.length>=2&&names.length<=6,where)
    for(const m of team){
     assert.equal(new Set(m.moves).size,4,where)
     assert.ok(m.moves.some(k=>moves[k].p>0),where)
    }
    if(part==='coach'){
     assert.deepEqual(names.slice(0,g.apprentice.length),g.apprentice,where)
     assert.equal(team.length,g.apprentice.length+(n>=2?2:0),where)
    }else{
     assert.equal(team.at(-1).level,n===8?55:caps[n]-1,where)
     assert.ok(team.at(-1).moves.includes(g.tm),where)
     assert.equal(q.signature,g.tm)
     if(n===8){
      assert.equal(names.length,6,where)
      assert.notDeepEqual(names,g.teams.at(-1),where)
      assert.ok(names.includes([142,131,135,103,94,121,6,115][g.id]),where)
      if(g.id===2||g.id===3)assert.equal(names[0],g.id===2?135:103,where)
     }
    }
    count++
   }
  }
 }
 assert.equal(count,108)
 assert.deepEqual(gyms,initial)
})
