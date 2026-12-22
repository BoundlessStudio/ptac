import test from 'node:test'
import assert from 'node:assert/strict'
import {active,alive,wait,unit,withReplacementChoice,sendReplacement,medicinePlan,useReserveMedicine,reviveTarget,restTicks,routeAlarm,act,itemMove,switchPokemon} from '../src/combat.js'
import {lineup,sharedKnockouts} from './pokeball-fixture.mjs'
import {preview,targetPoints} from '../src/planning.js'
import {invariant} from './battle-invariants.mjs'
import {itemPlan,applyItemPlan} from '../src/bag.js'
import {carryHealth,party} from '../src/kanto/care.js'
import {health,derive} from '../src/roster.js'
import {command,executeCommand} from '../src/community/match.js'
import {comparePositions,planPositions} from '../src/positions.js'
import {validSave,restoreSave} from '../src/saves.js'
import {at} from '../src/boards.js'
const front=b=>alive(b).filter(v=>!v.side).map(v=>v.uid)
const fainted=b=>b.units.filter(v=>!v.side&&!v.hp)
const revive=itemMove('Revive')

for(const count of [3,4])test('One Revive can select any of '+count+' partners knocked out on one tile',()=>{
 const original=sharedKnockouts(count),down=fainted(original.b),tile=down[0].i
 assert.equal(down.length,count)
 assert.ok(down.every(v=>v.i===tile))
 const open=count===4
 const points=targetPoints(original.b,active(original.b),revive)
 assert.deepEqual([...points.keys()],open?down.map(v=>v.uid):[])
 for(const {uid,max} of down){
  const d=structuredClone(original),{b}=d,u=active(b),v=unit(b,uid)
  const plan=medicinePlan(b,uid,'Revive')
  assert.equal(plan.landing,open?tile:null)
  assert.equal(plan.hp,Math.ceil(max/2))
  assert.equal(plan.energy,Math.ceil(v.cap/2))
  if(open){
   const p=preview(b,u,revive,b.tiles[tile],uid)
   assert.deepEqual(p.rows.map(r=>[r.uid,r.hp]),[[uid,plan.hp]])
   assert.equal(v.energy+p.rows[0].energy,plan.energy)
  }
  assert.deepEqual(b,original.b)
  b.events=[]
  assert.ok(useReserveMedicine(b,uid,'Revive'))
  assert.equal(v.hp,plan.hp)
  assert.equal(v.energy,plan.energy)
  assert.equal(!!v.reserve,!open)
  assert.deepEqual(fainted(b).map(q=>q.uid),down.filter(q=>q.uid!==uid).map(q=>q.uid))
  assert.deepEqual(b.events.filter(e=>e.type==='arrive').map(e=>e.uid),open?[uid]:[])
  assert.equal(b.actions,original.b.actions+1)
  assert.equal(u.at,original.b.time+plan.ticks)
  assert.equal(b.bag.Revive,0)
  invariant(b)
  const loaded=restoreSave(JSON.parse(JSON.stringify(d))).b
  assert.equal(unit(loaded,uid).hp,plan.hp)
  assert.equal(unit(loaded,uid).energy,plan.energy)
  assert.deepEqual(front(loaded),front(b))
 }
})
test('Revive sets half of maximum EP regardless of energy at knockout, then normal reserve recovery resumes',()=>{
 for(const count of [3,4])for(const cap of [6,7,8])for(const energy of [0,1,cap]){
  const {b}=sharedKnockouts(count),v=unit(b,5),now=b.time
  Object.assign(v,{cap,energy})
  unit(b,3).at=now+restTicks
  const expected=Math.ceil(cap/2)
  assert.equal(medicinePlan(b,v.uid,'Revive').energy,expected)
  assert.ok(useReserveMedicine(b,v.uid,'Revive'))
  assert.equal(b.time,now+restTicks)
  assert.equal(v.energy,expected+(count===3?1:0))
  invariant(b)
 }
})
test('Revive rejects stale or mismatched field choices without spending an item or turn',()=>{
 const {b}=sharedKnockouts(),u=active(b),t=b.tiles[fainted(b)[0].i]
 for(const id of [u.uid,7,99]){
  const before=structuredClone(b)
  assert.ok(!preview(b,u,revive,t,id))
  assert.equal(act(b,revive,t.i,id),false)
  assert.equal(useReserveMedicine(b,id,'Revive'),false)
  assert.deepEqual(b,before)
 }
 unit(b,5).i=at(b,2,6).i
 const before=structuredClone(b)
 assert.ok(!preview(b,u,revive,t,5))
 assert.equal(act(b,revive,t.i,5),false)
 assert.deepEqual(b,before)
})
test('Position comparisons and challenge replays preserve the chosen partner on a shared tile',()=>{
 const {b}=sharedKnockouts(),v=unit(b,5)
 const plan=planPositions(b,revive,v.uid)
 const choices=comparePositions(plan,null,v.i)
 assert.ok(choices.featured.length)
 for(const option of choices.featured)assert.equal(option.impact.rows[0].uid,v.uid)
 for(const [id,expected] of [[v.uid,5],[null,1]]){
  const copy=structuredClone(b)
  const bytes=command(b,'act',revive,v.i,id)
  executeCommand(copy,bytes)
  assert.deepEqual(front(copy),[2,3,expected].sort((a,z)=>a-z))
  assert.equal(copy.bag.Revive,0)
 }
})
test('A full field keeps a Revive in the ball even after the substitute moves away',()=>{
 const {b}=sharedKnockouts(3),v=unit(b,4)
 unit(b,6).i=at(b,2,3).i
 assert.ok(reviveTarget(b,active(b),b.tiles[v.i],v.uid))
 assert.equal(medicinePlan(b,v.uid,'Revive').landing,null)
 assert.ok(useReserveMedicine(b,v.uid,'Revive'))
 assert.ok(v.hp&&v.reserve)
 assert.deepEqual(front(b),[2,3,6])
 invariant(b)
})
test('A blocked or distant tile revives in the ball until a switch or a new knockout',()=>{
 for(const why of ['occupied','far','cover','sight']){
  const d=sharedKnockouts(),{b}=d,v=unit(b,5),tile=b.tiles[v.i]
  if(why==='occupied')unit(b,7).i=v.i
  if(why==='far')active(b).i=at(b,0,7).i
  if(why==='cover')tile.prop='vines'
  if(why==='sight')at(b,3,5).prop='rock'
  assert.equal(medicinePlan(b,v.uid,'Revive').landing,null,why)
  assert.ok(useReserveMedicine(b,v.uid,'Revive'))
  assert.equal(v.hp,Math.ceil(v.max/2))
  assert.equal(v.reserve,true)
  assert.deepEqual(front(b),[2,3])
  const loaded=restoreSave(JSON.parse(JSON.stringify(d))).b
  assert.equal(unit(loaded,v.uid).reserve,true)
  if(why==='occupied'){
   const last=unit(loaded,2)
   last.hp=1;last.status.poison=1;last.at=loaded.time+1
   assert.ok(wait(loaded,false))
   assert.equal(last.hp,0)
   assert.equal(unit(loaded,v.uid).i,last.i)
  }else assert.ok(switchPokemon(loaded,v.uid))
  assert.ok(front(loaded).includes(v.uid))
  assert.equal(front(loaded).length,2)
  invariant(loaded)
 }
})
test('Between battles one Revive can go to any of four fainted party members',()=>{
 const {c,b}=sharedKnockouts()
 carryHealth(b,party(c))
 c.bag.Revive=1
 const ids=c.order.filter(i=>itemPlan(c,i,'Revive','use')?.mode==='use')
 assert.equal(ids.length,4)
 for(const i of ids){
  const copy=structuredClone(c)
  assert.ok(applyItemPlan(copy,i,'Revive','use'))
  assert.equal(copy.bag.Revive,0)
  assert.equal(health(copy.box[i]),Math.ceil(derive(copy.box[i]).max/2))
  for(const j of c.order)if(j!==i)assert.deepEqual(copy.box[j],c.box[j])
 }
})
function substitute(){
 const d=lineup(),{b}=d
 withReplacementChoice(b,()=>wait(b,false))
 assert.ok(sendReplacement(b,4))
 assert.equal(b.cur,2)
 return d
}
test('Revive targets a replaced partner directly and never takes the substitute’s tile',()=>{
 const d=substitute(),{b}=d
 const v=unit(b,1),actor=active(b),cell=b.tiles[v.i],incoming=unit(b,4)
 assert.equal(incoming.i,v.i)
 assert.equal(reviveTarget(b,actor,cell),undefined)
 const original=structuredClone(b)
 const p=medicinePlan(b,v.uid,'Revive')
 assert.equal(p.hp,Math.ceil(v.max/2))
 assert.equal(p.alarm,false)
 assert.deepEqual(b,original)
 b.events=[]
 assert.ok(useReserveMedicine(b,v.uid,'Revive'))
 assert.equal(b.actions,2)
 assert.equal(b.bag.Revive,original.bag.Revive-1)
 assert.equal(actor.at,original.time+p.ticks)
 assert.equal(v.hp,p.hp)
 assert.equal(v.reserve,true)
 assert.equal(v.replaced,undefined)
 assert.equal(v.restAt,original.time+Math.floor((b.time-original.time)/restTicks)*restTicks)
 assert.deepEqual(front(b),[2,4])
 assert.equal(unit(b,4).i,cell.i)
 assert.ok(b.events.some(e=>e.type==='cast'&&e.i===actor.i&&e.to===actor.i&&e.name==='Revive'))
 assert.ok(!b.events.some(e=>['arrive','hp'].includes(e.type)&&e.uid===v.uid))
 assert.ok(validSave(d))
 const save=restoreSave(JSON.parse(JSON.stringify(d)))
 assert.deepEqual(front(save.b),[2,4])
 assert.equal(unit(save.b,1).hp,p.hp)
 assert.equal(unit(save.b,1).reserve,true)
})
test('Reserve medicine previews actual immediate gains, preserves rest progress and ends one turn',()=>{
 for(const key of ['Potion','Full Restore','Ether']){
  const {b}=lineup(),v=unit(b,3),u=active(b)
  b.casts=[];u.hp=u.max
  v.hp=10;v.status={burn:3,snare:1,power:2};v.energy=0
  b.time=u.at=13
  // A partner gets the next turn at tick 25, one tick after rest.
  unit(b,2).at=25
  const prev=structuredClone(b),plan=medicinePlan(b,v.uid,key)
  assert.deepEqual(b,prev)
  assert.ok(useReserveMedicine(b,v.uid,key))
  assert.equal(v.hp,key==='Full Restore'?v.max:key==='Potion'?42:10)
  assert.equal(v.hp,plan.hp)
  assert.equal(plan.energy,key==='Ether'?5:0)
  assert.equal(v.energy,plan.energy+1)
  assert.equal(v.restAt,24)
  assert.deepEqual(plan.cleared,key==='Potion'?[]:['burn','snare'])
  assert.deepEqual(v.status,key==='Potion'?{burn:3,snare:1,power:2}:{power:2})
  assert.equal(b.actions,prev.actions+1)
  assert.equal(u.at,13+plan.ticks)
  assert.equal(b.bag[key],prev.bag[key]-1)
  assert.equal(b.time,25)
  assert.equal(b.cur,2)
  assert.equal(v.reserve,true)
 }
})
test('Ailment-only treatments are valid. Refused or stale medicine choices leave battle unchanged',()=>{
 const fail=(b,id,key)=>{
  const before=structuredClone(b)
  assert.equal(medicinePlan(b,id,key),undefined)
  assert.equal(useReserveMedicine(b,id,key),false)
  assert.deepEqual(b,before)
 }
 const {b}=lineup(),v=unit(b,3)
 v.energy=v.cap;v.status={power:1}
 for(const key of ['Potion','Full Restore','Ether','Revive','Poké Ball','Tackle','Bad','toString'])fail(b,3,key)
 v.status.poison=2
 for(const key of ['Full Restore','Ether'])assert.deepEqual(medicinePlan(b,3,key).cleared,['poison'])
 v.hp=1
 for(const id of [1,2,7,8,0,undefined])fail(b,id,'Potion')
 for(const change of [{practice:true},{lesson:0},{end:'loss'},{cur:7},{fieldLimit:0},{replacement:1},{bag:{Potion:0}}])
  fail({...b,...change},3,'Potion')
 for(const change of [{wild:true},{npc:true},{escort:true},{side:1},{left:true},{hp:0},{reserve:false},{index:null}]){
  const copy=structuredClone(b)
  Object.assign(unit(copy,3),change)
  fail(copy,3,'Full Restore')
 }
 assert.equal(useReserveMedicine(b,3,'Revive'),false)
 withReplacementChoice(b,()=>wait(b,false))
 assert.ok(b.replacement)
 fail(b,1,'Revive')
 fail(b,3,'Potion')
})
test('An empty field slot keeps normal Revive range and placement. Field healing still cues the partner',()=>{
 for(const key of ['Revive','Potion','Full Restore','Ether']){
  const {b}=lineup({size:2}),v=unit(b,2)
  b.casts=[];v.hp=key==='Revive'?0:1;v.energy=0;v.at=1
  if(key==='Revive')assert.equal(medicinePlan(b,v.uid,key).landing,v.i)
  else assert.equal(medicinePlan(b,v.uid,key),undefined)
  assert.ok(act(b,itemMove(key),v.i))
  if(key==='Revive')assert.equal(v.energy,Math.ceil(v.cap/2))
  assert.ok(!v.reserve)
  assert.deepEqual(front(b),[1,2])
  if(key!=='Ether')assert.ok(b.events.some(e=>e.type===(key==='Revive'?'arrive':'hp')&&e.uid===v.uid))
 }
})
test('Medicine after moving clears undo and exposes the real third-alarm consequence',()=>{
 const {b}=lineup()
 b.objective='sneak';b.casts=[];b.progress=2
 const u=active(b),v=unit(b,3),foe=b.units.find(q=>q.side)
 u.moved=true;u.undo={};v.hp=3
 foe.i=at(b,4,4).i
 for(let d=0;d<4&&!routeAlarm(b,u,[u.i]);d++)foe.dir=d
 assert.ok(medicinePlan(b,3,'Potion').alarm)
 assert.ok(useReserveMedicine(b,3,'Potion'))
 assert.equal(b.progress,3)
 assert.equal(b.end,'loss')
 assert.equal(u.undo,undefined)
 assert.equal(v.hp,35)
})

