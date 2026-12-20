import assert from 'node:assert/strict'
import test from 'node:test'
import {battlefield} from './field-fixture.mjs'
import {compareOpponent} from '../src/opponent.js'
import {at} from '../src/boards.js'
import {guardExercise,fieldParty} from './kanto-fixtures.mjs'
import {sharedWeakness} from '../src/matchups.js'
import {act,active,ballChoices,move,wait} from '../src/combat.js'
import {preview} from '../src/planning.js'
import {comparePositions,planPositions} from '../src/positions.js'
import {moves} from '../src/rules.js'

test('Choice of lead changes the hint, using this reserve partner’s four equipped moves',()=>{
 const c=fieldParty(483),b=guardExercise(c)
 const threats=b.units.filter(u=>u.side)
 const read=()=>sharedWeakness(c,threats,2,b.weather)
 const hint=read()
 assert.equal(hint.foe.name,'Sandshrew')
 assert.equal(hint.move.type,'Ground')
 assert.equal(hint.reply.m.id,7)
 assert.equal(hint.reply.move.name,'Water Gun')
 c.box[c.order[2]].moves=['Bubble','Tackle','Surf','Life Dew']
 assert.notEqual(read().reply.move.name,'Water Gun')
 c.order=[2,1,0,3].map(i=>c.order[i])
 assert.equal(read(),undefined)
 assert.equal(sharedWeakness(c,threats,1,b.weather),undefined)
})
test('The target sheet avoids hitting a partner when a different Surf aim reaches the same foe',()=>{
 const {b,a,g,v}=battlefield()
 a.hp-=10
 a.moves=['Surf','Tackle','Rest','Vine Wall']
 v.i=at(b,4,2).i;g.i=at(b,4,3).i
 const m=moves['Surf']
 const direct=preview(b,a,m,b.tiles[v.i])
 assert.ok(direct.risks.includes(g.uid))
 const sheet=compareOpponent(b,v)
 const row=sheet.rows[0]
 assert.ok(!row.risk)
 assert.notEqual(row.aim,v.i)
 assert.ok(row.hit.delta<0)
 assert.ok(!row.impact.risks.length)
 assert.equal(sheet.rows[2].support,'Use on self')
 assert.equal(sheet.rows[3].support,'Choose a tile')
})
test('A ring attack can reach a foe on a move-first row without aiming at its body',()=>{
 const {b,a,v}=battlefield()
 a.moves=['Bulldoze','Tackle','Quick Attack','Harden']
 const row=compareOpponent(b,v).rows[0]
 assert.ok(row.walk)
 const plan=planPositions(b,row.m),best=comparePositions(plan,v.uid).featured[0]
 assert.ok(move(b,best.i))
 const next=compareOpponent(b,v).rows[0]
 assert.equal(next.aim,a.i)
 assert.equal(next.hit.delta,best.row.delta)
 assert.ok(act(b,row.m,next.aim))
 assert.equal(v.hp,next.hit.hp)
})
test('Best current throw and the estimate after a status hit use the actual inventory and immunity',()=>{
 for(const lum of [false,true]){
  const {b,a,v}=battlefield({team:[25,7],enemy:[19,4],options:{wild:true}})
  v.i=at(b,3,2).i
  v.held=lum?'Lum Berry':''
  b.bag={'Net Ball':1,'Quick Ball':1,'Timer Ball':1};b.round=1
  a.moves=['Thunder Wave','False Swipe','Quick Attack','Thunderbolt']
  const pick=compareOpponent(b,v)
  assert.equal(pick.ball.name,'Quick Ball')
  const hit=pick.rows[0]
  assert.equal(hit.hit.afterCatch.chance>pick.ball.chance,!lum)
  assert.ok(act(b,hit.m,hit.aim))
  assert.equal(hit.hit.afterCatch.chance,ballChoices(b,a,v)[0].chance)
  assert.equal(Object.values(b.bag).reduce((s,n)=>s+n,0),3)
 }
})
test('Instant Thunder triggers Volt Absorb, pays EP once and never pays for an earlier charge',()=>{
 const {b,a,g,v,w}=battlefield({team:[145,7],enemy:[33,4]})
 a.moves=['Thunder','Thunder Shock','Quick Attack','Fly']
 a.energy=a.cap=6;a.speed=95;a.passive='Volt Absorb';a.hp-=10
 v.i=at(b,3,2).i;g.at=10;w.at=56
 const row=compareOpponent(b,v).rows[0]
 assert.equal(row.impact.turn.ep,2)
 assert.equal(row.impact.rows.find(r=>r.uid===a.uid).energy,-4)
 const before=v.hp
 assert.ok(act(b,row.m,row.aim))
 assert.ok(v.hp<before)
 assert.equal(b.casts.length,0)
 assert.equal(active(b),g)
 assert.equal(a.energy,2)
 assert.equal(a.hp,a.max)
 b.casts.push({uid:a.uid,i:v.i,name:'Future Sight',at:48})
 wait(b)
 assert.equal(b.casts.length,0)
 assert.equal(active(b),w)
 assert.equal(a.energy,2)
})

