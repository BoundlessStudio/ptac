import {fresh,save} from './kanto-path.mjs'
import {postgame} from './kanto-fixtures.mjs'
import test from 'node:test'
import assert from 'node:assert/strict'
import {active,actions,affordable,move,movement,undo} from '../src/combat.js'
import {newCampaign,openField} from '../src/campaign.js'
import {createMon} from '../src/roster.js'
import {setup,customBattle,riverSetup,runBattle,prizeFor} from '../src/challenges.js'
import {campHeal,recruitTower} from '../src/tower.js'
import {reachFloor} from './tower-fixture.mjs'
import {variants} from '../src/variants.js'
import {modelId,hasVariants,isBaseId} from '../src/forms.js'
import {validSave,restoreSave} from '../src/saves.js'

const first=()=>{
 const c=fresh(),b=openField(c)
 return save(c,b,{main:0})
}
const copy=x=>JSON.parse(JSON.stringify(x))
test('A backup preserves earned moves and rejects damaged data before it replaces progress',()=>{
 const d=first()
 d.c.box[0].legacy=['Tackle','Vine Whip']
 assert.ok(validSave(copy(d)))
 for(const change of [
  v=>v.c.box[0].legacy.push('Broken'),v=>v.c.box[0].legacy.push('Tackle'),
  v=>v.c.box[0].legacy.push('Hyper Beam'),v=>v.c.box[0].legacy.push('Colony'),
  v=>{v.c.box[0].legacy.push('Transform');v.c.box[0].moves[0]='Transform'},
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
test('Current undo states round-trip but incompatible campaigns and removed conditions are rejected',()=>{
 const d=first(),u=active(d.b)
 u.status.haste=2
 assert.ok(move(d.b,[...movement(d.b,u).keys()].find(i=>i!==u.i)))
 const lesson=riverSetup()
 const paused={...d,resume:copy({ctx:d.ctx,b:d.b}),ctx:{kind:'sandbox',rules:lesson},b:customBattle(lesson)}
 for(const file of [d,paused]){
  assert.ok(validSave(file))
  const loaded=restoreSave(copy(file))
  const {b}=loaded.resume||loaded
  assert.ok(undo(b))
  assert.deepEqual(active(b).status,{})
  assert.deepEqual(active(b).stages,{speed:1})
  assert.ok(actions(active(b),b).every(m=>affordable(active(b),m)))
  for(const duration of [0,1,2,100,'1']){
   for(const slot of ['undo','status']){
    const lost=copy(file),v=active((lost.resume||lost).b)
    const state=slot==='undo'?v.undo[3]:v.status
    state.silence=duration
    assert.equal(restoreSave(lost),null)
   }
  }
  for(const journey of [undefined,1,'Kanto','kanto-1','kanto-2','__proto__']){
   assert.equal(restoreSave({...copy(file),journey}),null)
  }
  for(const version of [undefined,0,1,2,3,'4',5]){
   assert.equal(restoreSave({...copy(file),version}),null)
  }
 }
})
test('All 93 alternate models stay locked in party, field and skirmish backups',()=>{
 assert.equal(Object.keys(variants).length,93)
 for(const [key,[id]] of Object.entries(variants)){
  const d=first(),o=setup('skirmish')
  o.teams[0][0]=id
  o.custom['0-0']=createMon(id)
  d.ctx={kind:o.kind,rules:o}
  d.b=customBattle(o)
  assert.ok(hasVariants(id)&&isBaseId(id)&&!isBaseId(+key))
  assert.ok(validSave(copy(d)))
  assert.equal(modelId(d.b.units[0]),id)
  for(const pick of [f=>f.ctx.rules.custom['0-0'],f=>f.b.units[0],f=>f.c.box[0]]){
   const trial=copy(d)
   pick(trial).form=+key
   assert.equal(validSave(trial),false)
   assert.equal(restoreSave(trial),null)
   assert.equal(modelId(trial.b.units[0]),id)
  }
 }
})
test('Tower camp supplies are limited to the run and never spent on an invalid target',()=>{
 const c=postgame(),before=copy(c.bag),run=reachFloor(c,1)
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
 assert.ok(validSave(copy(save(c,b,{kind:'tower',run}))))
 assert.deepEqual(before,c.bag)
})

