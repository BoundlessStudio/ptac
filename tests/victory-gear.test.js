import test from 'node:test'
import assert from 'node:assert/strict'
import {applyItemPlan} from '../src/bag.js'
import {rematchGear,rematchTip,retryGearAction} from '../src/matchup-ui.js'
import {derive} from '../src/roster.js'
import {restoreSave} from '../src/saves.js'
import {save,verify} from './kanto-path.mjs'
import {road,roadFight,lostRoad} from './victory-gear.mjs'

const attempt=lostRoad()
test('A ready evolution compares real Speed, retains attacks and requires a separate confirmation',()=>{
 const {c,b,ctx}=lostRoad(true)
 const before=structuredClone(c)
 const plan=rematchGear(c,b)
 assert.equal(plan.m.id,100)
 assert.deepEqual(plan.growth,{path:0,id:101,name:'Electrode',speed:124,later:157})
 assert.match(rematchTip(c,b),/Electrode raises Speed from 124 to 157/)
 const calls=[]
 const app={c,b,ctx,page:'retryGear',world(){this.home=true},showTeam(){},profile(...args){calls.push(args)},previewEvolution(...args){calls.push(args)}}
 retryGearAction(app,'retryEvolve',5,'26')
 retryGearAction(app,'retryEvolve',0,'101')
 assert.deepEqual(calls,[])
 retryGearAction(app,'retryEvolve',5,'101')
 assert.deepEqual(calls,[[5,'gear'],[5,0,'profile:gear']])
 assert.deepEqual(c,before)
 // An empty Bag or an occupied held slot must not hide a level evolution.
 c.box[5].held='Expert Belt'
 c.bag['Expert Belt']=0
 assert.match(rematchTip(c,b),/Review evolution/)
 assert.deepEqual(rematchGear(c,b).options,[])
 c.box[5].level=29
 assert.equal(rematchGear(c,b)?.growth??null,null)
})
const state=()=>structuredClone(attempt)
const opened=()=>({...state(),page:'retryGear',world(){this.home=true},toast(t){this.note=t}})

test('Victory Road offers earned gear for the current type matchup and keeps the actual outcome uncertain',()=>{
 const {c,b}=state()
 const before=structuredClone({c,b})
 const plan=rematchGear(c,b)
 assert.equal(plan.m.id,25)
 assert.equal(plan.index,c.order[2])
 assert.match(plan.tip,/Thunderbolt.+Pidgeot and Gyarados/)
 assert.deepEqual(plan.options.map(o=>o.key),['Eviolite','Expert Belt'])
 assert.match(plan.options[0].summary,/Defense 42 → 63.*Sp\. Def 43 → 65/)
 assert.match(plan.options[1].summary,/Super effective attacks deal 15% more damage/)
 assert.match(rematchTip(c,b),/Compare gear/)
 assert.deepEqual({c,b},before)
 const clean=road().c
 for(const [key,end] of [[null,'loss'],['Eviolite','win'],['Expert Belt','loss']]){
  const copy=structuredClone(clean)
  if(key)assert.ok(applyItemPlan(copy,plan.index,key,'give'))
  assert.equal(roadFight(copy).end,end)
 }
})
test('Retry suggestions skip used, missing and inactive gear, other battles, expired offers and fainted partners',()=>{
 const {c,b}=state()
 for(const change of [{end:'win'},{mode:'League'},{reward:null},{place:'viridian'},{id:-1},{objective:'guard'}])
  assert.equal(rematchGear(c,{...b,...change}),undefined)
 const p=c.box[0]
 p.held='Shell Bell'
 assert.equal(rematchGear(c,b),undefined)
 delete p.held
 p.id=26
 assert.deepEqual(rematchGear(c,b).options.map(o=>o.key),['Expert Belt','Wise Glasses'])
 p.id=25
 p.condition=0
 assert.notEqual(rematchGear(c,b)?.index,0)
 delete p.condition
 c.bag['Expert Belt']=0;c.bag.Eviolite=0
 assert.match(rematchTip(c,b),/Review gear/)
 assert.deepEqual(rematchGear(c,b).options.map(o=>o.key),['Wise Glasses'])
 c.bag['Wise Glasses']=0
 assert.equal(rematchGear(c,b),undefined)
 assert.doesNotMatch(rematchTip(c,b),/retryGear/)
})
test('Giving from the retry screen rechecks the partner and item, spends one copy and persists across saves',()=>{
 for(const key of ['Eviolite','Expert Belt']){
  const app=opened(),{c,b}=app
  const before=structuredClone(c)
  for(const [i,k] of [[1,key],[0,'Shell Bell'],[0,'Wise Glasses'],[0,'toString']])
   retryGearAction(app,'giveRetryGear',i,k)
  app.ctx.replay=true
  retryGearAction(app,'giveRetryGear',0,key)
  delete app.ctx.replay
  app.page='result'
  retryGearAction(app,'giveRetryGear',0,key)
  app.page='retryGear'
  c.bag[key]=0
  retryGearAction(app,'giveRetryGear',0,key)
  c.bag[key]=1
  assert.deepEqual(c,before)
  retryGearAction(app,'giveRetryGear',0,key)
  retryGearAction(app,'giveRetryGear',0,key)
  assert.ok(app.home)
  assert.match(app.note,/Pikachu/)
  before.bag[key]--
  before.box[0].held=key
  assert.deepEqual(c,before)
  assert.equal(rematchGear(c,b),undefined)
  verify(c)
  const reload=restoreSave(save(c)).c
  assert.equal(reload.box[0].held,key)
  assert.equal(reload.bag[key]||0,0)
  if(key==='Eviolite')assert.equal(derive(reload.box[0]).defense,63)
 }
})
