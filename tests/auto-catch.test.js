import {fieldParty} from './kanto-fixtures.mjs'
import test from 'node:test'
import assert from 'node:assert/strict'
import {newCampaign,expedition,encounter} from '../src/campaign.js'
import {active} from '../src/combat.js'
import {auto} from '../src/ai.js'
import {catchTarget,catchTurn} from '../src/auto-catch.js'

function hunt(seed=0,expeditions=0){
 const c=fieldParty(seed)
 c.expeditions=expeditions
 const ctx={expedition:expedition(c)},b=encounter(c,ctx)
 return {b,c,ctx,settings:{autoCatch:'Tracked & Shiny'},wild:b.units.filter(v=>v.wild)}
}
test('Auto Catch respects the four modes, including catches still pending a win',()=>{
 const app=hunt(),{b,c,settings,wild:[a,d]}=app
 assert.equal(catchTarget(app),undefined)
 b.trailUid=d.uid
 assert.equal(catchTarget(app),d)
 a.luminous=true
 assert.equal(catchTarget(app),a)
 settings.autoCatch='Off'
 assert.equal(catchTurn(app),undefined)
 settings.autoCatch='Unregistered'
 c.caught.push(a.id)
 assert.equal(catchTarget(app),a)
 a.luminous=false
 delete b.trailUid
 assert.equal(catchTarget(app),d)
 b.captured.push(a.uid);a.hp=0;d.id=a.id;c.caught=[]
 assert.equal(catchTarget(app),undefined)
 settings.autoCatch='All Wild'
 assert.equal(catchTarget(app),d)
 d.reserve=true
 assert.equal(catchTarget(app),undefined)
})
test('Auto Catch yields to manual play for exhausted supplies and individual limits',()=>{
 const app=hunt(),{b,wild:[a,d]}=app
 b.trailUid=a.uid
 app.autoThrows=new Map([[a.uid,3]])
 assert.match(catchTurn(app).pause,/three misses/)
 b.trailUid=d.uid
 d.hp=1
 assert.equal(catchTurn(app).catchUid,d.uid)
 b.bag={}
 assert.match(catchTurn(app).pause,/No Poké Balls/)
 b.bag={'Master Ball':1}
 assert.match(catchTurn(app).pause,/Master Ball manually/)
 assert.equal(b.bag['Master Ball'],1)
})
test('Auto Catch leaves mission AI, practice, NPCs and wild turns alone',()=>{
 const app=hunt(),{b}=app
 app.settings.autoCatch='All Wild'
 assert.ok(catchTurn(app))
 assert.equal(catchTurn({...app,ctx:{main:0}}),undefined)
 for(const overrides of [{practice:true},{objective:'capture'},{wild:false}]){
  assert.equal(catchTurn({...app,b:{...b,...overrides}}),undefined)
 }
 active(b).npc=true
 assert.equal(catchTurn(app),undefined)
 active(b).npc=false
 b.cur=app.wild[0].uid
 assert.equal(catchTurn(app),undefined)
})
test('Auto previews a safe setup without spending inventory or advancing the roll',()=>{
 for(const [expeditions,index,tile] of [[0,0,42],[1,1,18]]){
 const app=hunt(0,expeditions),{b}=app,v=app.wild[index]
 assert.equal(v.i,tile)
 b.trailUid=v.uid
 const before=structuredClone(b),turn=catchTurn(app)
 assert.deepEqual(b,before)
 assert.equal(turn.target,v.i)
 assert.equal(turn.m.shape,'single')
 assert.ok(!turn.m.item)
 auto(b,turn)
 assert.ok(v.hp>0)
 assert.deepEqual(b.bag,before.bag)
 }
})
test('A spread-out first hunt permits a safe throw when the setup is out of range',()=>{
 const app=hunt(),{b,wild:[,v]}=app
 assert.equal(v.i,20)
 b.trailUid=v.uid
 const before=structuredClone(b),turn=catchTurn(app)
 assert.deepEqual(b,before)
 assert.equal(turn.catchUid,v.uid)
 assert.equal(turn.target,20)
 assert.ok(turn.m.item)
 auto(b,turn)
 assert.equal(b.bag[turn.m.name],before.bag[turn.m.name]-1)
})
test('Auto uses real battle odds and inventory for tracked and shiny targets',()=>{
 for(const seed of [483,264]){
  const app=hunt(seed),{b,wild}=app
  b.trailUid=wild[1].uid
  const target=seed===264?wild.find(v=>v.luminous):wild[1]
  if(seed===483)target.hp=1
  const turn=catchTurn(app),before=b.bag[turn.m.name]
  assert.equal(turn.catchUid,target.uid)
  auto(b,turn)
  assert.equal(b.bag[turn.m.name],before-1)
  assert.deepEqual(b.captured,[target.uid])
  assert.equal(b.objective,'defeat')
 }
})
