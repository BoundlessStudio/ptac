import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import * as T from 'three'
import {ids,species} from '../src/roster.js'
import {moves} from '../src/rules.js'
import {medicines} from '../src/combat.js'
import {attackMotion,stepPose} from '../src/action-motion.js'
import {itemMotions,recipientPose} from '../src/item-motion.js'
import {travelLeg} from '../src/field-travel.js'
import {gestureFor,jointPerformance} from '../src/field-gesture.js'
import {choreography} from '../src/skill-style.js'
import {elementFX} from '../src/effects.js'
import {plainFight} from './combat-fixture.mjs'

const battleSupplies=Object.keys(itemMotions)
const models=JSON.parse(readFileSync('assets/manifest.json'))
const bank=JSON.parse(readFileSync('tools/action-sources.json'))
const actor=(model,optional=true)=>({model,u:{...species[model],status:{}},
 actions:{...models[model].clips,...(optional?bank[model].sources:{})}})

test('Each damaging learnset has multiple source takes on first use, independent of turn order',()=>{
 let count=0
 for(const id of ids){
  const a=actor(id),primary=new Set()
  for(const name of species[id].learn){
   count++
   const m=moves[name],ev={name,delayed:!!m.delay}
   const take=attackMotion(a,ev)
   assert.ok(a.actions[take],id+' '+name)
   if(m.p>0)primary.add(a.actions[take])
   assert.ok(gestureFor(name))
   assert.ok(a.actions[attackMotion(a,ev,true)])
  }
  if(id===132)assert.deepEqual(species[id].learn,['Transform'])
  else assert.ok(primary.size>=2,species[id].name)
 }
 assert.equal(count,2982)
 const weezing=actor(110)
 const spray=attackMotion(weezing,{name:'Acid Spray'})
 assert.notEqual(weezing.actions[spray],weezing.actions[attackMotion(weezing,{name:'Flamethrower'})])
 assert.notEqual(gestureFor('Sludge Bomb'),gestureFor('Flamethrower'))
 const pika=actor(25)
 assert.deepEqual(['Thunder Shock','Thunderbolt','Quick Attack','Iron Tail','Tackle'].map(name=>attackMotion(pika,{name})),
  ['cast','release','run','strike','melee'])
 assert.equal(attackMotion(pika,{name:'Tackle'},true),'strike')
})

test('Each rig can walk, run, jump, cross water and withstand a shove with either clip bank',()=>{
 const {b}=plainFight(),path=[48,37,26,15,4]
 const take=(a,n,style)=>{
  const g=stepPose(b,a.u,{path:path.slice(0,n+1),style})
  return g.legs.map(leg=>travelLeg(a,leg,g,style))
 }
 for(const id of ids)for(const loaded of [true,false]){
  const a=actor(id,loaded)
  for(const i of path)b.tiles[i].kind='grass'
  for(const legs of [take(a,1),take(a,2),take(a,4),take(a,2,'push'),take(a,1,'hop')]){
   for(const leg of legs)assert.ok(a.actions[leg.name],id+' '+leg.name)
  }
  assert.ok(take(a,2,'push').every(l=>!l.fly&&!l.rise&&!l.water))
  if(id===23||id===148)assert.equal(take(a,1)[0].name,'run')
  const air=[6,123,144,145,146,149].includes(id)
  if(air&&loaded){
   assert.equal(take(a,4)[0].name,'flight')
   a.u.status.grounded=1
   assert.equal(take(a,4)[0].name,'run')
   delete a.u.status.grounded
  }
  for(const i of path)b.tiles[i].kind='water'
  if(a.actions.swim&&a.u.mode==='swim'){
   assert.equal(take(a,2)[0].name,'paddle')
   assert.equal(take(a,4)[0].name,'swim')
  }
  assert.ok(take(a,1,'hop')[0].rise)
 }
 for(const i of path)b.tiles[i].kind='grass'
 b.tiles[26].h=b.tiles[15].h=b.tiles[4].h=2
 assert.deepEqual(take(actor(25),4).map(l=>l.name),['run','spring','run','run'])
 assert.equal(take(actor(6),2)[1].name,'glide')
})

test('All supplies have a giver and recipient performance with a valid fallback on every body',()=>{
 assert.ok(medicines.every(name=>itemMotions[name]))
 assert.equal(new Set(Object.values(itemMotions).map(o=>o.kind)).size,15)
 for(const name of battleSupplies){
  assert.equal(choreography({name}).style,'supply')
  for(const id of ids)for(const loaded of [true,false]){
   const a=actor(id,loaded)
   for(const pose of [attackMotion(a,{name}),recipientPose(a,itemMotions[name])]){
    assert.ok(a.actions[pose],id+' '+name+' '+pose)
    assert.ok(!['cast','melee','strike','release'].includes(pose))
   }
  }
 }
})

test('All 15 supply effects render finite geometry and fully dispose after use',async t=>{
 t.mock.method(T.TextureLoader.prototype,'load',()=>new T.Texture())
 const {b}=plainFight()
 const field={b,models:new Map(),camera:new T.PerspectiveCamera(),scene:new T.Scene(),
  gfx:{getPixelRatio:()=>1},settings:{},fxToken:1}
 for(const name of battleSupplies){
  const ev={i:48,to:47,name,cells:name==='Slow Smoke'?[36,46,47,48,58]:[47],element:'Fairy'}
  const design=choreography(ev)
  let drawn=0
  await elementFX(field,ev,design.duration,async(ms,tick)=>{
   for(const p of [0,.24,design.impact,.56,.79,1]){
    tick(p)
    field.scene.updateMatrixWorld(true)
    field.scene.traverseVisible(o=>{
     if(!o.isMesh)return
     assert.ok(o.matrixWorld.elements.every(Number.isFinite),name)
     if(o.isInstancedMesh){
      assert.ok(o.instanceMatrix.array.every(Number.isFinite),name)
      if(p>0&&p<1)drawn++
     }
    })
   }
  })
  assert.ok(drawn,name)
  assert.equal(field.scene.children.length,0,name)
 }
})

test('Gesture offsets do not accumulate across samples, interrupted gestures or repeated actions',()=>{
 const body=new T.Group(),head=new T.Bone(),jaw=new T.Bone()
 head.name='head';jaw.name='jaw';body.add(head);head.add(jaw)
 head.rotateY(.13)
 const original=head.quaternion.clone(),joints=jointPerformance(body,19)
 for(const action of ['jaw','give','bite','recover','spray','brace']){
  joints.start(action,.7)
  for(let i=0;i<23;i++){
   joints.restore()
   assert.deepEqual(head.quaternion.toArray(),original.toArray())
   joints.sample(1/60)
  }
  assert.ok(head.quaternion.angleTo(original)>.0001)
  joints.start('')
  assert.deepEqual(head.quaternion.toArray(),original.toArray())
  assert.deepEqual(jaw.quaternion.toArray(),[0,0,0,1])
 }
})
