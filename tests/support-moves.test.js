import {fresh} from './kanto-path.mjs'
import {saveTag} from '../src/saves.js'
import assert from 'node:assert/strict'
import test from 'node:test'
import {species,ids,createMon,getLearn} from '../src/roster.js'
import {moves} from '../src/rules.js'
import {customBattle,setup} from '../src/challenges.js'
import {reviewMoves} from '../src/move-guide.js'
import {recallMove} from '../src/move-reminder.js'
import {validSave,restoreSave} from '../src/saves.js'
import {plan} from '../src/ai.js'
import {active} from '../src/combat.js'
import {invariant} from './battle-invariants.mjs'
import {strictAction} from './battle-runner.mjs'

test('Warn before the last attack leaves a deck. Four support moves and False Swipe remain legal',()=>{
 let pure=0,catching=0
 for(const id of ids){
  const all=species[id].learn,other=all.filter(k=>moves[k].p<=0)
  const attack=all.find(k=>k!=='False Swipe'&&moves[k].p>0)
  if(!attack||other.length<3)continue
  const options=[]
  if(other[3]){pure++;options.push([other[3],/no direct damage/])}
  if(all.includes('False Swipe')){catching++;options.push(['False Swipe',/leaves at least 1 HP/])}
  for(let i=0;i<4;i++)for(const [name,text] of options){
   const m=createMon(id,55,46)
   m.moves=other.slice(0,3)
   m.moves.splice(i,0,attack)
   const backup=structuredClone(m)
   const word=reviewMoves(m,name,i)
   assert.match(word,/class="kit-warning"/)
   assert.match(word,text)
   assert.doesNotMatch(reviewMoves(m,name,(i+1)%4),/class="kit-warning"/)
   assert.deepEqual(m,backup)
   const next=recallMove(m,i,name)
   assert.equal(next.moves.length,4)
   assert.equal(next.moves[i],name)
   assert.deepEqual(recallMove(next,i,attack),m)
  }
 }
 assert.equal(pure,131)
 assert.equal(catching,27)
})

// No species or ability in these hand-picked loadouts can deal damage
// on this field. Nightfall is required only in that deliberately unwinnable
// duel. The general sweeps continue to treat time limits as failures.
test('With no attacks on either side, positioning can win. A duel still ends, with no invented fifth move',()=>{
 const kit=['Growl','Tail Whip','Agility','Nasty Plot']
 for(const objective of ['escape','sneak','rescue','duel']){
  const rules=setup('skirmish','Standard',0)
  Object.assign(rules,{teams:[[25],[25]],objective,weather:'Clear',level:30})
  for(const side of [0,1]){
   const m=createMon(25,rules.level)
   assert.ok(kit.every(k=>getLearn(m).includes(k)))
   rules.custom[side+'-0']={...m,moves:kit.slice()}
  }
  const b=customBattle(rules),c=fresh(1,rules.seed)
  const d={...saveTag,c,b,ctx:{kind:'skirmish',rules},home:false}
  for(let n=0;!b.end;n++){
   assert.ok(n<500)
   const a=plan(b)
   assert.deepEqual(active(b).moves,kit)
   if(a.m)assert.ok(kit.includes(a.m.name))
   strictAction(b,a)
   b.events=[]
   invariant(b)
   assert.equal(b.units.length,2)
   assert.ok(b.units.every(u=>u.hp===u.max))
   if(n%12===0){
    const saved=JSON.parse(JSON.stringify(d))
    assert.ok(validSave(saved))
    assert.deepEqual(restoreSave(saved).b,JSON.parse(JSON.stringify(b)))
   }
  }
  if(objective==='duel'){
   assert.equal(b.end,'loss')
   assert.equal(b.round,49)
   assert.match(b.reason,/The battle ended after 48 rounds/)
  }else{
   assert.equal(b.end,'win',objective)
   assert.ok(b.round<6)
  }
 }
})
