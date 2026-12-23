import test from 'node:test'
import assert from 'node:assert/strict'
import {createMon,getLearn,wildMon,species,ids} from '../src/roster.js'
import {prepareMoves} from '../src/kanto/opponents.js'
import {moves} from '../src/rules.js'
import {effectiveness} from '../src/combat.js'
import {wildCase,runWild} from './kanto-wild-fixtures.mjs'

// The generator may not use the human team's identity. Test coverage
// against the entire roster, including immunities provided by Abilities.
const canHit=(k,id)=>k!=='False Swipe'&&moves[k].p>0&&effectiveness(moves[k],species[id])>0
const cheap=k=>k!=='False Swipe'&&moves[k].p>0&&moves[k].c<=2
const answer=new Map()
function coverage(kit){
 const key=kit.join('/')
 if(!answer.has(key))answer.set(key,new Set(ids.filter(id=>kit.some(k=>canHit(k,id)))))
 return answer.get(key)
}

test('Wild rolls retain a finisher and minimize newly lost matchups. No Baton Pass without a bench',()=>{
 const checks=new Set()
 for(const id of ids)for(let level=1;level<=55;level++){
  const plain=createMon(id,level).moves
  const reach=coverage(plain)
  for(let i=0;i<6;i++){
   const mon=wildMon(id,level,.42,true,i/6)
   const variant=mon.moves.find(k=>!plain.includes(k))
   const name=id+' '+level+' '+i
   if(variant&&!checks.has(id+':'+variant)){
    checks.add(id+':'+variant)
    const score=kit=>[...coverage(kit)].filter(id=>reach.has(id)).length
    for(let j=1;j<plain.length;j++){
     const other=plain.with(j,variant)
     if(!other.some(cheap))continue
     // Only alternate slots preserving another independently affordable
     // attack qualify, even when the variant itself happens to be cheap.
     if(!plain.some((k,p)=>p!==j&&cheap(k)))continue
     assert.ok(score(mon.moves)>=score(other),name+' '+mon.moves+' vs '+other)
    }
   }
   prepareMoves(mon,{wild:true},level>25?7:level>10?2:0)
   assert.ok(mon.moves.length&&mon.moves.length<=4)
   assert.equal(mon.moves.includes('Baton Pass'),false,name)
   assert.equal(new Set(mon.moves).size,mon.moves.length,name)
   assert.ok(mon.moves.every(k=>getLearn(mon).includes(k)),name)
   assert.ok(id===132||mon.moves.some(cheap),name)
   assert.equal(mon.luminous,true)
  }
 }
 assert.ok(checks.size>400)
 const eevee=createMon(133,30)
 prepareMoves(eevee,{wild:true},4)
 assert.ok(!eevee.moves.includes('Baton Pass')&&getLearn(eevee).includes('Baton Pass'))
})

test('A contact-only group can use a low-cost ranged move as soon as it is learned, with support options still available',()=>{
 for(const [id,level] of [[56,21],[68,18],[107,12]]){
  const before=createMon(id,level-1)
  const ranged=k=>cheap(k)&&moves[k].r>1
  assert.ok(before.moves.every(k=>moves[k].p>0&&moves[k].r===1))
  assert.ok(!getLearn(before).some(ranged))
  const rolls=Array.from({length:6},(_,i)=>wildMon(id,level,.42,false,i/6).moves)
  assert.ok(rolls.some(kit=>kit.some(ranged)))
  assert.ok(rolls.every(kit=>kit.some(k=>moves[k].r!==1)))
 }
 const machamp=Array.from({length:6},(_,i)=>wildMon(68,49,.42,false,i/6).moves)
 assert.ok(machamp.some(kit=>kit.includes('Detect')))
 assert.ok(machamp.some(kit=>kit.includes('Smack Down')))
})

for(const difficulty of ['Relaxed','Standard','Expert']){
 test(difficulty+' · high-level wild groups can pressure a Flying survivor and route around a dangerous firing tile',()=>{
  for(const [place,seed,name,answer,variation] of [
   ['r3',5481,'Sandslash','Leech Life'],['r3',104,'Sandslash','Leech Life'],['r3',17,'Sandshrew','Night Slash'],
   // Replay the original scenarios too. The staggered level order changed
   // which legal variant a given seed selects from the six recent lessons.
   ['r3',5481,'Sandslash','Slash','Protect'],['r3',104,'Sandslash','Slash','Protect'],
   ['r3',17,'Sandshrew','Smack Down','Smack Down'],['r17',1,'Doduo','Peck'],['mansion',5481,'Drowzee','Psybeam']
  ]){
   const state=wildCase(place,seed,true,'guard',undefined,difficulty,{level:49})
   if(variation){
    const wild=state.b.units.find(u=>u.name===name)
    const variants=Array.from({length:6},(_,i)=>wildMon(wild.id,wild.level,.42,false,i/6).moves)
    wild.moves=variants.find(kit=>kit.includes(variation))
    assert.ok(wild.moves?.includes(answer))
   }
   const history=runWild(state,{detour:true,check:u=>u.name===name&&u.turns===2})
   assert.ok(state.b.end)
   const trail=history.filter(r=>r.name===name)
   assert.ok(trail.some(r=>r.move===answer&&r.hits?.length),name+' needs '+answer+' at seed '+seed)
   if(name==='Sandslash')assert.ok(trail.some(r=>r.move===answer&&r.hits?.some(([n])=>n==='Charizard')))
   let quiet=0
   for(const r of trail){
    if(r.move)quiet=0
    else assert.ok(++quiet<=3,name+' stalled')
   }
   if(name==='Drowzee'){
    assert.ok(trail.findIndex(r=>r.move==='Psybeam')<4)
    assert.ok(trail.every(r=>state.b.tiles[r.to].kind!=='lava'))
   }
  }
 })
}
