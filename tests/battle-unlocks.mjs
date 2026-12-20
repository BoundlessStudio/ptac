// Commit every species' native move at the first level where it is available
// and every inherited move from a real evolution chain, in each of four slots.
// Other participants wait until the first action or pending cast is observable.
import assert from 'node:assert/strict'
import {field} from './combat-fixture.mjs'
import {evolved} from './evolution-fixture.mjs'
import {selection} from './battle-coverage.mjs'
import {invariant} from './battle-invariants.mjs'
import {ids,species,createMon,getLearn,derive} from '../src/roster.js'
import {recallMove} from '../src/move-reminder.js'
import {active,actions,act,where} from '../src/combat.js'
import {preview} from '../src/planning.js'
import {moves,skies} from '../src/rules.js'
const users=[]
for(const id of ids){
 const s=species[id],late=evolved(id)
 for(const k of getLearn(late)){
  const i=s.learn.indexOf(k),native=i>=0
  const mon=native?createMon(id,s.levels[i],id*231+i):structuredClone(late)
  assert.ok(native||mon.legacy.includes(k))
  const opening=getLearn(mon).filter(name=>name!==k).slice(0,4)
  if(id===132){assert.equal(k,'Transform');assert.deepEqual(opening,[]);continue}
  assert.equal(opening.length,Math.min(4,getLearn(mon).length-1))
  users.push({k,native,mon:{...mon,moves:opening}})
 }
}
const options=users.flatMap(user=>Array.from({length:Math.min(4,user.mon.moves.length+1)},(_,slot)=>({user,slot})))
options.push({user:{mon:createMon(132,1),k:'Transform',native:true},slot:0})
const size=options.length
assert.equal(size,12419)
const trials=selection(size)
const count={native:0,inherited:0,queued:0,instant:0,recharge:0}
function play(i,{mon,k,native},slot){
 const next=mon.id===132?mon:recallMove(mon,slot,k)
 assert.ok(next)
 assert.deepEqual(next.moves,slot===mon.moves.length?[...mon.moves,k]:mon.moves.with(slot,k))
 const {b,u,g,v,observer}=field({team:[next,7,25,1],fieldLimit:3,enemy:[133,35,19],level:mon.level,weather:skies[(i+Math.floor(i/4))%6],seed:i+27932})
 u.speed=derive(next).speed
 // The adjacent ally can be hit by a ring or splash. Keep a separate
 // observer out of the area so even a friendly knockout is testable.
 observer.at=2;u.hp-=Math.ceil(u.hp*.2);g.hp=Math.ceil(g.max/2)
 const allyHP=g.hp
 const m=actions(u,b)[slot]
 assert.equal(m.name,k)
 assert.ok(m.c<=u.cap)
 const aim=!m.r?where(b,u):m.target==='ally'?where(b,g):m.target==='empty'?b.tiles[37]:where(b,v)
 const before=JSON.stringify(b)
 const p=preview(b,u,m,aim)
 assert.ok(p?.turn)
 assert.equal(before,JSON.stringify(b))
 assert.ok(act(b,m,aim.i))
 assert.equal(active(b),observer)
 if(u.hp){
  if(p.turn.pivot){assert.ok(u.reserve);assert.equal(b.units[3].at,p.turn.pivot.delay)}
  else assert.equal(u.at,p.turn.skip??p.turn.ticks)
  assert.equal(u.energy,p.turn.ep)
 }else{
  const own=p.rows.find(r=>r.uid===u.uid)
  assert.ok(own?.ko&&(own.friendly||own.recoil),'forecast self-KO')
  assert.equal(p.turn.ticks,undefined,'no next turn after self-KO')
  assert.equal(u.energy,u.cap+own.energy)
 }
 assert.equal(b.actions,1)
 if(m.delay){
  assert.equal(b.casts.length,1)
  const [cast]=b.casts
  assert.equal(cast.name,k)
  assert.equal(cast.uid,u.uid)
  assert.equal(cast.i,aim.i)
  assert.equal(cast.at,m.delay)
  count.queued++
 }else{
  const ally=p.rows.find(r=>r.uid===g.uid)
  assert.equal(g.hp,ally?.hp??allyHP,'adjacent party HP')
  if(!g.hp)assert.ok(ally?.ko&&ally.friendly,'forecast flags friendly KO')
  assert.ok(b.events.some(e=>e.type==='cast'&&e.name===k&&e.uid===u.uid))
  if(m.recharge){
   count.recharge++
   if(u.hp){
    assert.equal(u.status.recharge,1)
    assert.ok(p.turn.skip>0&&p.turn.ticks>p.turn.skip)
   }
  }else{
   assert.ok(!u.status.recharge&&!p.turn.skip)
   count.instant++
  }
 }
 assert.equal(m.type,moves[k].type)
 invariant(b)
 count[native?'native':'inherited']++
}
for(const index of trials){
 const {slot,user}=options[index]
 try{play(index,user,slot)}catch(e){
  console.error('node tests/battle-unlocks.mjs --case='+index,species[user.mon.id].name,'Lv.',user.mon.level,user.k,slot+1)
  throw e
 }
}
if(trials.length===size){
 assert.equal(count.native,11919)
 assert.equal(count.inherited,125*4)
 assert.equal(count.queued+count.instant+count.recharge,size)
 assert.ok(count.queued>0&&count.instant>0&&count.recharge>0)
}
console.log('Learned move commits',count)
