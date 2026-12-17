import test from 'node:test'
import assert from 'node:assert/strict'
import {active,actions,affordable,move,undo} from '../src/combat.js'
import {newCampaign,openField} from '../src/campaign.js'
import {createMon} from '../src/roster.js'
import {setup,customBattle,riverSetup,runBattle,prizeFor} from '../src/challenges.js'
import {campHeal,recruitTower} from '../src/tower.js'
import {reachFloor} from './tower-fixture.mjs'
import {variants} from '../src/variants.js'
import {modelId,legacyForm,hasVariants,isBaseId} from '../src/forms.js'
import {validSave,restoreSave} from '../src/saves.js'

const first=()=>{
 const c=newCampaign(),b=openField(c)
 return {version:2,c,b,ctx:{main:0},home:false}
}
const copy=x=>JSON.parse(JSON.stringify(x))
test('A backup preserves earned moves and rejects damaged data before it replaces progress',()=>{
 const d=first()
 d.c.box[0].legacy=['Tackle','Thunder Wave']
 assert.ok(validSave(copy(d)))
 for(const change of [
  v=>v.c.box[0].legacy.push('Broken'),
  v=>v.c.box[0].iv.pop(),v=>v.c.order.push(2),v=>v.c.flags={2:'Unknown'},
  v=>v.c.done=Array.from({length:32},(_,i)=>i),v=>v.ctx.intro=1,v=>v.b.manual='no',
  v=>v.b.units[0].luminous=9,v=>v.b.units[0].name=null,v=>v.b.units[0].status.bad=1,
  v=>v.b.units[0].original={moves:['Tackle'],types:['invalid']},v=>v.b.lesson=3,
  v=>v.b.tiles[0].kind='Bog',v=>v.b.cur=9000,v=>v.b.units[1].uid=1,v=>v.b.bag['Unknown']=1,
  v=>v.c.box[0].nickname='<script>',v=>v.b.units[0].form=652
 ]){
  const sample=copy(d);change(sample)
  assert.equal(validSave(copy(sample)),false,String(change))
 }
 const lesson=riverSetup()
 const sandbox={...d,resume:{ctx:d.ctx,b:d.b},b:customBattle(lesson),ctx:{kind:'sandbox',rules:lesson}}
 assert.ok(validSave(copy(sandbox)))
 sandbox.b.lesson=4
 assert.equal(validSave(copy(sandbox)),false)
})
test('Old active and suspended battles clear Silence from both teams, reserves and Undo',()=>{
 const d=first(),u=active(d.b)
 u.status.haste=2
 assert.ok(move(d.b,49))
 d.resume=copy({ctx:d.ctx,b:d.b})
 const expected=copy(d)
 for(const {b} of [d,d.resume]){
  for(const v of b.units)v.status.silence=2
  active(b).undo[3].silence=1
 }
 const loaded=restoreSave(copy(d))
 assert.deepEqual(loaded,expected)
 for(const {b} of [loaded,loaded.resume]){
  assert.ok(undo(b))
  const a=active(b)
  assert.deepEqual(a.status,{haste:2})
  assert.ok(actions(a,b).every(m=>affordable(a,m)))
 }
 assert.ok(validSave(loaded))
 for(const duration of [0,100,'1']){
  active(d.resume.b).undo[3].silence=duration
  assert.equal(restoreSave(copy(d)),null)
 }
})
test('All 93 alternate models stay locked and all 78 previously playable forms migrate safely',()=>{
 let n=0
 assert.equal(Object.keys(variants).length,93)
 for(const [key,[id]] of Object.entries(variants)){
  const d=first(),o=setup('skirmish')
  o.teams[0][0]=id;o.custom['0-0']={...createMon(id),form:+key}
  d.ctx={kind:o.kind,rules:o}
  d.b=customBattle(o)
  const ok=legacyForm(id,+key)
  assert.ok(hasVariants(id)&&isBaseId(id)&&!isBaseId(+key))
  assert.equal(validSave(copy(d)),ok)
  assert.equal(modelId(d.b.units[0]),id)
  if(!ok){assert.equal(restoreSave(copy(d)),null);continue}
  d.resume=copy({ctx:d.ctx,b:d.b})
  d.c.box.push({...createMon(id),form:+key})
  const loaded=restoreSave(copy(d))
  assert.ok(validSave(loaded))
  assert.equal(loaded.c.box.at(-1).form,undefined)
  for(const {ctx,b} of [loaded,loaded.resume]){
   assert.equal(ctx.rules.custom['0-0'].form,undefined)
   assert.equal(b.units[0].form,undefined)
   assert.equal(modelId(b.units[0]),id)
   assert.deepEqual(b.units[0].moves,d.b.units[0].moves)
  }
  n++
 }
 assert.equal(n,78)
})
test('Tower camp supplies are limited to the run and never spent on an invalid target',()=>{
 const c=newCampaign(),before=copy(c.bag),run=reachFloor(c,1)
 const b=runBattle(run)
 b.units[1].hp=0;b.units[2].hp=1;b.end='win'
 const next=prizeFor(c,b,{run}).next
 assert.ok(recruitTower(next,-1))
 assert.ok(!campHeal(next,0,'Full Restore')&&!campHeal(next,1,'Potion')&&!campHeal(next,2,'Revive'))
 assert.equal(next.pack.Potion,2)
 assert.ok(campHeal(next,1,'Revive'))
 assert.equal(next.squad[1].condition,.5)
 assert.ok(campHeal(next,2,'Potion')&&campHeal(next,2,'Full Restore'))
 assert.equal(next.pack.Potion,1);assert.equal(next.squad[2].condition,1)
 assert.equal(next.pack['Full Restore'],0)
 assert.ok(validSave(copy({version:2,c,b,home:false,ctx:{kind:'tower',run}})))
 assert.deepEqual(before,c.bag)
})

