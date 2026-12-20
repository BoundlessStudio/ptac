// From actual skirmish turns, branch into the alternatives the trainer
// didn't pick. Each branch is isolated. The original battle still plays
// to completion and must produce the same state after a checkpoint.
import assert from 'node:assert/strict'
import {invariant} from './battle-invariants.mjs'
import {saveTag,validSave,restoreSave} from '../src/saves.js'
import {preview} from '../src/planning.js'
import {active,unit,actions,affordable,act,targets,move,movement,undo,wait,
 reserves,switchPokemon,switchPlan,withReplacementChoice,replacements,sendReplacement,
 itemMove,medicines,medicinePlan,useReserveMedicine} from '../src/combat.js'
import {balls,moves} from '../src/rules.js'
import {ids,species,createMon,getLearn} from '../src/roster.js'
import {setup} from '../src/challenges.js'
import {field} from './combat-fixture.mjs'
import {fieldParty} from './kanto-fixtures.mjs'

const json=value=>JSON.parse(JSON.stringify(value))
function canonical(b){
 const copy=json(b)
 copy.events=[]
 for(const u of copy.units)if(!u.moved)delete u.moved
 return copy
}

export function playerDecisions(){
 const examined=new WeakMap(),used=new Set(),stock=new Set(),slots=[0,0,0,0]
 const counts={openings:0,turns:0,walks:0,undo:0,loadedUndo:0,rejectedWalks:0,pass:0,guard:0,
  switches:0,blockedSwitches:0,replacements:0,fieldItems:0,benchItems:0,balls:0,moves:0,charges:0,walkAim:0}
 function inspect(d,requiredMove){
  const {b}=d,u=active(b)
  if(u.side||u.npc||b.replacement||b.end)return
  const turn=examined.get(b)||0
  if(turn>=4)return
  if(!turn)counts.openings++
  examined.set(b,turn+1)
  counts.turns++
  const before=JSON.stringify(b),original=canonical(b)
  let tried=false
  const clone=()=>JSON.parse(before)
  function check(field){
   invariant(field)
   assert.ok(validSave({...d,b:field}),'invalid branch save')
   if(field.replacement){
    const options=replacements(field)
    assert.ok(options.length>=2)
    for(const {uid} of options){
     const branch=restoreSave(json({...d,b:field})).b
     assert.ok(sendReplacement(branch,uid))
     invariant(branch)
     assert.ok(validSave({...d,b:branch}))
     counts.replacements++
    }
   }
  }
  function commit(apply,field=clone()){
   assert.ok(withReplacementChoice(field,()=>apply(field)))
   assert.ok(field.time>=b.time)
   check(field)
  }
  // Try both end-turn actions with every facing. The next actor may
  // already have hit the defender by the time the turn returns.
  for(const dir of [0,1,2,3])for(const guard of [true,false]){
   commit(field=>wait(field,guard,dir))
   counts[guard?'guard':'pass']++
  }
  const bench=reserves(b,u)
  for(const v of bench){
   const option=switchPlan(b,u,v)
   if(option&&!option.reason){
    commit(field=>switchPokemon(field,v.uid))
    counts.switches++
   }
  }
  for(const v of b.units)for(const name of medicines){
   if(!medicinePlan(b,v.uid,name))continue
   commit(field=>useReserveMedicine(field,v.uid,name))
   counts.benchItems++
  }
  function cast(field,m,t,slot,walk=false){
   const actor=active(field)
   const aim=field.tiles[t.i]
   const state=JSON.stringify(field)
   const result=preview(field,actor,m,aim)
   assert.ok(result,'preview for '+m.name)
   assert.equal(JSON.stringify(field),state,'preview changed the field')
   const qty=field.bag[m.name]
   commit(q=>act(q,m,t.i),field)
   if(m.item){
    assert.equal(field.bag[m.name],qty-1,m.name)
    counts[m.target==='wild'?'balls':'fieldItems']++
    stock.add(m.name)
   }else{
    slots[slot]++
    used.add(m.name)
    if(m.name===requiredMove&&!walk)tried=true
    counts.moves++
    if(m.delay)counts.charges++
    if(walk)counts.walkAim++
   }
  }
  function aim(field,actor,m){
   const possible=targets(field,actor,m)
   const occupied=possible.filter(t=>field.units.some(v=>v.hp&&!v.reserve&&v.i===t.i))
   const choices=occupied.length?occupied:possible
   return choices.length?choices[(field.seed+actor.uid+turn)%choices.length]:null
  }
  for(const [slot,m] of actions(u,b).entries())if(affordable(u,m)){
   const t=aim(b,u,m)
   if(t)cast(clone(),m,t,slot)
  }
  for(const k of [...medicines,...balls])if(b.bag[k]>0){
   const m=itemMove(k),t=aim(b,u,m)
   if(t)cast(clone(),m,t)
  }
  // Try every opening landing. Later player turns sample two landings
  // on the changed map (weather, cover, status, EP and nearby units).
  const legal=[...movement(b,u).keys()]
  const steps=turn?[...new Set([legal[0],legal.at(-1)])].filter(i=>i!=null):legal
  let reloaded=false,triedAttack=false
  for(const i of steps){
   let q=clone()
   assert.ok(withReplacementChoice(q,()=>move(q,i)))
   counts.walks++
   check(q)
   if(q.end||q.replacement||active(q)?.uid!==u.uid||!unit(q,u.uid).hp)continue
   const actor=active(q)
   assert.ok(actor.moved&&actor.undo)
   const placed=JSON.stringify(q)
   assert.equal(move(q,u.i),false)
   counts.rejectedWalks++
   if(bench.length){
    assert.equal(switchPokemon(q,bench[0].uid),false)
    counts.blockedSwitches++
   }
   assert.equal(JSON.stringify(q),placed,'rejected choice mutated the battle')
   if(!triedAttack){
    for(const [slot,m] of actions(actor,q).entries())if(affordable(actor,m)){
     const t=aim(q,actor,m)
     if(!t)continue
     cast(JSON.parse(placed),m,t,slot,true)
     triedAttack=true
     break
    }
   }
   if(!reloaded){
    const loaded=restoreSave(json({...d,b:q}))
    assert.ok(loaded,'could not resume a walk')
    q=loaded.b
    reloaded=true
    counts.loadedUndo++
   }
   assert.ok(undo(q))
   counts.undo++
   assert.deepEqual(canonical(q),original,'undo drift after walking '+u.uid+' to '+i)
   assert.equal(undo(q),false)
  }
  if(requiredMove)assert.ok(tried,'missing targeted command '+requiredMove)
  assert.equal(JSON.stringify(b),before,'branch changed the original save')
 }
 function summary(complete){
  console.log('Player alternatives',{...counts,distinct:used.size,stock:[...stock].sort(),slots})
  if(!complete)return
  assert.ok(counts.openings>450)
  for(const [name,n] of Object.entries(counts))assert.ok(n>0,'unexercised '+name)
  assert.equal(counts.guard,4*counts.turns)
  assert.equal(counts.pass,counts.guard)
  assert.equal(counts.undo,counts.rejectedWalks)
  assert.ok(slots.every(n=>n>0))
  // The pairwise matrix uses Lv. 10 and 22. Don't rely on random early
  // opponents, terrain, and kits to expose every late-game command.
  // Exercise every move again with a legal user, a reserve, and an ally
  // beside water. Apply exactly the same preview, save, and undo checks.
  const c=fieldParty(489)
  for(const name of Object.keys(moves)){
   const id=ids.find(i=>species[i].learn.includes(name))
   const mon=createMon(id,55,614)
   assert.ok(getLearn(mon).includes(name),name)
   mon.moves=[name]
   const rules={...setup('skirmish'),level:55,teams:[[id,4,19,3],[133,35,19]],custom:{'0-0':mon}}
   const {b,u,g}=field({team:[mon,4,19,3],level:55,fieldLimit:3})
   u.hp--;g.hp--;b.tiles[g.i].kind='water'
   const d={...saveTag,c,b,ctx:{kind:'skirmish',rules},home:false}
   assert.ok(validSave(d),name)
   inspect(d,name)
  }
  assert.deepEqual(used,new Set(Object.keys(moves)))
  console.log('Verified player choices across all',used.size,'moves including late unlocks')
  for(const k of [...medicines,'Poké Ball','Great Ball','Ultra Ball'])assert.ok(stock.has(k),k)
 }
 return {inspect,summary}
}
