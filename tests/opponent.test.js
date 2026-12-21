import assert from 'node:assert/strict'
import test from 'node:test'
import {battlefield} from './field-fixture.mjs'
import {compareOpponent} from '../src/opponent.js'
import {showOpponent} from '../src/opponent-ui.js'
import {aimHUD} from '../src/tactical-ui.js'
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
test('Bite shows catch odds with and without a flinch before the next partner can throw',()=>{
 for(const mode of ['flinch','other status','master','master only','immune']){
  const {b,a,g,v}=battlefield({team:[52,25],enemy:[37,43],options:{wild:true}})
  a.moves=['Bite'];v.i=at(b,3,2).i;v.at=1;g.at=5
  b.trailUid=v.uid;b.bag={'Great Ball':1}
  if(mode==='other status')v.status.poison=2
  if(mode==='immune')v.passive='Inner Focus'
  if(mode==='master')b.bag['Master Ball']=1
  if(mode==='master only')b.bag={'Master Ball':1}
  const before=structuredClone(b),choices=compareOpponent(b,v),entry=choices.rows[0]
  const {hit,m,aim}=entry
  if(b.bag['Master Ball'])assert.deepEqual([choices.ball.name,choices.ball.chance],['Master Ball',100])
  if(mode==='master only')assert.deepEqual(hit.afterCatch,{name:'Master Ball',chance:100})
  else assert.equal(hit.afterCatch.name,'Great Ball')
  if(mode!=='flinch'&&mode!=='master'){
   assert.equal(hit.withoutFlinch,undefined)
   continue
  }
  assert.equal(hit.afterCatch.chance-hit.withoutFlinch,16)
  const label=hit.withoutFlinch+'% without flinch · '+hit.afterCatch.chance+'% while flinched'
  const app={b,c:{caught:[]},player:()=>true,guiding:()=>false,dialog:(page,title,html)=>app.html=html,
   skill:m,target:aim,optionsInRange:[v],points:new Map([[v.uid,aim]])}
  showOpponent(app,v.uid)
  assert.ok(app.html.includes('Catch '+label))
  const panel=aimHUD(app,b.tiles[aim],entry.impact)
  assert.ok(panel.includes('Great Ball after hit · '+label))
  assert.match(panel,/Great Ball after hit.*?Atk \d+ vs Def \d+/)
  assert.deepEqual(b,before)
  assert.ok(act(b,m,aim))
  assert.equal(active(b),g)
  assert.ok(!v.status.flinch)
  assert.equal(ballChoices(b,g,v).find(o=>o.name==='Great Ball').chance,hit.withoutFlinch)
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

