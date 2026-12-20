import {challengeTemplate} from './community-fixture.mjs'
import {test} from 'node:test'
import assert from 'node:assert/strict'
import {goals} from '../src/community/tables.js'
import {loaners,rental,resetGoal} from '../src/community/design.js'
import {publishable,openCard,buildMatch,executeCommand,replay,summary} from '../src/community/match.js'
import {encodeCard} from '../src/community/codec.js'
import {alive,unit} from '../src/combat.js'

// Use deliberately uneven but legal teams so the objective checks don't
// depend on subtle differences in the two AIs. Balanced teams are covered
// separately by community-matrix.mjs.
for(const objective of goals){
 test('Challenge objective · '+objective+' · certified win, genuine defeat and rematch',()=>{
  for(const strong of [true,false]){
   const c=challengeTemplate()
   c.objective=objective
   c.levels='Original'
   c.limit=objective==='escape'?5:14
   const aces=loaners([150,143,149]),rookie=[rental(129,1)]
   c.allies=strong?aces:rookie
   c.team=strong?rookie:aces
   resetGoal(c)
   const before=structuredClone(c)
   const b=buildMatch(c),tape=[]
   while(!b.end&&tape.length<600)tape.push(...executeCommand(b,[0]))
   assert.equal(b.end,strong?'win':'loss',objective+' '+b.reason)
   assert.ok(b.round<=c.limit+1)
   const report=summary(b)
   assert.deepEqual(summary(replay(c,null,tape)),report)
   assert.deepEqual(c,before)
   assert.throws(()=>openCard(encodeCard(c,tape.slice(0,-1))))
   if(!strong){
    assert.throws(()=>publishable(c,tape))
    assert.throws(()=>openCard(encodeCard(c,tape)))
    continue
   }
   assert.equal(report.outcome,'win')
   if(objective==='capture')assert.ok(b.captured.includes(b.mark))
   if(objective==='boss')assert.ok(!unit(b,b.mark).hp)
   if(objective==='control')assert.ok(b.progress>=3)
   if(objective==='siege')assert.equal(b.goalHP,0)
   if(objective==='escort')assert.equal(alive(b).find(u=>u.escort)?.i,b.goal)
   if(['block','survive','guard'].includes(objective))assert.ok(b.round>5)
   if(['sneak','escape'].includes(objective))assert.ok(alive(b).some(u=>u.side===0&&u.i===b.goal))
   if(['defeat','duel'].includes(objective))assert.equal(alive(b).filter(u=>u.side===1).length,0)
   const opened=openCard(publishable(c,tape))
   assert.deepEqual(opened.card,before)
   assert.deepEqual(summary(replay(opened.card,null,opened.tape)),report)
  }
 })
}
