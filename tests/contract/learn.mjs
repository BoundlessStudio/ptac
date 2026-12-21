import assert from 'node:assert/strict'
import {createMon,getLearn,levelUp,evolve} from '../../src/roster.js'
import {teachTM} from '../../src/kanto/care.js'
import {recallMove} from '../../src/move-reminder.js'
import {dex,line} from './reference.mjs'

// Use actual level transitions and the same teaching/evolution APIs as
// the party screen. The source level can precede a mandatory evolution.
export function learn(row){
 const {move,id,from,unlock,level,route}=row
 const m=createMon(from,Math.max(1,unlock-1),from*927+13)
 if(unlock>1){
  assert.ok(!getLearn(m).includes(move),'unlocked early')
  assert.equal(recallMove(m,0,move),undefined)
  assert.equal(levelUp(m,40+4*m.level),1)
 }
 assert.equal(m.level,unlock)
 if(route==='tm'){
  assert.ok(!getLearn(m).includes(move))
  assert.equal(teachTM({box:[m],tms:[]},0,move),false)
  const c={box:[m],tms:[move]}
  assert.equal(teachTM(c,0,move),true)
  assert.equal(teachTM(c,0,move),false)
 }
 assert.ok(getLearn(m).includes(move))
 const chain=line(id)
 for(const s of chain.slice(0,chain.findIndex(a=>a.id===from)).reverse()){
  const e=s.evolution,c={bag:{}}
  assert.equal(m.id,s.parent)
  if(e[1]==='Level'){
   if(m.level<e[2]){
    assert.equal(evolve({...m,level:e[2]-1},e,c),false)
    for(;m.level<e[2];)assert.equal(levelUp(m,40+4*m.level),1)
   }
  }else{
   assert.equal(evolve(m,e,c),false)
   c.bag[e[2]]=1
  }
  assert.ok(evolve(m,e,c))
  if(e[1]==='Item')assert.equal(c.bag[e[2]],0)
  assert.ok(m.legacy.includes(move))
  assert.ok(getLearn(m).includes(move))
 }
 assert.equal(m.id,id);assert.equal(m.level,level)
 assert.ok(dex[id].native.has(move)||m.legacy?.includes(move))
 return equip(m,move)
}
export function equip(m,move){
 const pool=getLearn(m)
 const others=pool.filter(k=>k!==move).slice(0,4)
 if(!others.length){
  assert.equal(m.id,132);assert.deepEqual(m.moves,['Transform'])
  return m
 }
 const before={...m,moves:others}
 const next=recallMove(before,0,move)
 assert.equal(next?.moves[0],move)
 assert.ok(!before.moves.includes(move),'preview mutated the party')
 assert.equal(recallMove(next,1,move),undefined)
 return next
}
