import assert from 'node:assert/strict'
import test from 'node:test'
import {active,act,wait,forecast,projectImpact,unit,where,validTarget,timeline} from '../src/combat.js'
import {moves,statusText} from '../src/rules.js'
import {preview} from '../src/planning.js'
import {resultMark} from '../src/field-cues.js'
import {typeReading} from '../src/move-reading.js'
import {conditionMarks,conditionDetails} from '../src/status-ui.js'
import {plainFight} from './combat-fixture.mjs'
import {partnerSetup} from './partner-fixture.mjs'
import {validSave,restoreSave} from '../src/saves.js'

const disabling=Object.values(moves).filter(m=>m.effect==='stun'||m.effect==='sleep')
const fixture=()=>{
 const f=plainFight({team:[39],enemy:[143]})
 f.u.moves=['Thunder Wave','Spore','Tackle','Swift']
 f.v.at=45
 return f
}
test('After a lost turn, every sleep and stun pairing respects Alert, including charges, damage and Lum Berry',()=>{
 let pairs=0
 assert.equal(disabling.length,11)
 for(const first of disabling){
  const {b,u,v}=fixture()
  if(!u.moves.includes(first.name))u.moves[3]=first.name
  // Aim the cross one tile beyond the foe so the user stays awake.
  assert.ok(act(b,first,first.shape==='cross'?v.i+1:v.i),first.name)
  assert.equal(active(b),u,first.name)
  assert.equal(v.turns,1)
  assert.equal(v.status.alert,1)
  assert.equal(v.status[first.effect]||0,first.arg-1)
  assert.match(conditionMarks(v),/Alert/)
  assert.ok(conditionDetails(v).includes(statusText.alert))
  v.held='Lum Berry'
  for(const second of disabling){
   const name=first.name+' → '+second.name
   assert.ok(validTarget(b,u,second,where(b,v)),name)
   const notes=[],p=forecast(b,u,second,v,where(b,u),null,notes)
   const copy=projectImpact(b,u,second,where(b,v)),after=unit(copy,v.uid)
   assert.equal(after.held,'Lum Berry',name)
   assert.equal(after.status.alert,1,name)
   assert.equal(after.status.stun,undefined,name)
   assert.equal(after.status.sleep,second.p?undefined:v.status.sleep,name)
   assert.equal(v.hp-after.hp,p.power,name)
   if(second.p){
    assert.ok(p.power>0,name)
    assert.ok(notes.includes('Alert blocks '+second.effect),name)
   }else{
    assert.equal(p.mult,0,name)
    assert.equal(p.reason,'Alert blocks '+second.effect,name)
   }
   pairs++
  }
 }
 assert.equal(pairs,121)
})
test('Spore still costs two turns, then one playable turn clears Alert. Reapplying sleep cannot extend the lock',()=>{
 const {b,u,v}=fixture()
 assert.ok(act(b,moves.Spore,v.i))
 assert.equal(active(b),u)
 const skip=[]
 timeline(b,5,null,{skips:skip})
 assert.equal(skip.length,1)
 assert.equal(skip[0].uid,v.uid)
 assert.equal(v.status.sleep,1)
 assert.equal(v.status.alert,1)
 assert.ok(act(b,moves.Spore,v.i))
 assert.equal(v.turns,2)
 assert.equal(v.status.sleep,undefined)
 assert.equal(v.status.alert,1)
 assert.equal(active(b),u)
 assert.ok(act(b,moves['Thunder Wave'],v.i))
 assert.equal(active(b),v)
 assert.equal(v.turns,3)
 assert.equal(v.status.alert,1)
 assert.ok(wait(b,false))
 assert.equal(v.status.alert,undefined)
 assert.equal(forecast(b,u,moves.Sing,v).mult,1)
})
test('Waking on damage before missing a turn does not grant Alert',()=>{
 const {b,u,v}=fixture()
 v.status.sleep=2
 assert.ok(act(b,moves.Tackle,v.i))
 assert.equal(active(b),v)
 assert.equal(v.status.sleep,undefined)
 assert.equal(v.status.alert,undefined)
 assert.ok(v.hp<v.max)
})
test('Field labels distinguish temporary Alert from Ground immunity and an innate Static ability',()=>{
 const {b,u,v}=fixture()
 v.status.alert=1
 const m=moves['Thunder Wave']
 const read=()=>preview(b,u,m,where(b,v)).rows.find(r=>r.uid===v.uid)
 const blocked=read()
 assert.equal(blocked.blockedBy,'Alert')
 assert.equal(typeReading(m,blocked.mult,blocked),'Alert')
 assert.equal(resultMark(blocked).text,'Alert')
 v.passive='Static'
 const permanent=read()
 assert.equal(permanent.blockedBy,'Static')
 assert.equal(typeReading(m,permanent.mult,permanent),'Immune')
 v.types=['Ground']
 assert.equal(read().reason,'No effect')
 assert.equal(resultMark(read()).text,'Immune')
})
test('Alert persists across a saved turn and rejects a forged duration',()=>{
 const {c,b,ctx,x}=partnerSetup()
 x.status.alert=1
 const data=JSON.parse(JSON.stringify({version:2,c,b,ctx,home:false}))
 assert.ok(validSave(data))
 assert.equal(unit(restoreSave(structuredClone(data)).b,x.uid).status.alert,1)
 unit(data.b,x.uid).status.alert=2
 assert.equal(validSave(data),false)
})
