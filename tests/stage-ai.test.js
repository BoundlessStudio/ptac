import test from 'node:test'
import assert from 'node:assert/strict'
import {plainFight}from'./combat-fixture.mjs'
import {plan,auto}from'../src/ai.js'
import {where}from'../src/combat.js'
function scenario(difficulty,enemy=[133,35,19]){
 const f=plainFight({difficulty,fieldLimit:2,enemy,team:[25]})
 const {b,u:target,v:user,w:partner,y:bench}=f
 b.cur=user.uid;target.at=30;user.at=0;user.turns=1
 user.moves=['Haze','Tackle','Recover','Swift']
 target.moves=['Tackle','Swift']
 if(partner){partner.moves=['Tackle','Swift'];partner.at=5}
 if(bench)bench.moves=['Swift','Tackle']
 return {b,user,target,partner,bench}
}

function decision(b){
 const before=structuredClone(b)
 const pick=plan(b)
 assert.deepEqual(b,before)
 assert.deepEqual(plan(b),pick)
 return pick
}
for(const d of ['Relaxed','Standard','Expert']){
 test(d+' · choose a reset that helps, account for partners, and take a final knockout first',()=>{
  for(const mode of ['reset','healing','partner','finish','neutral']){
   const {b,user,partner,target}=scenario(d)
   if(mode!=='neutral')target.stages={attack:3,spAttack:2}
   if(mode==='partner')partner.stages={speed:2,defense:4}
   if(mode==='healing'){user.hp=60;user.stages={defense:-4,attack:-2}}
   if(mode==='finish'){target.hp=1;target.stages={attack:6,defense:6,spDefense:6,speed:6}}
   const choice=decision(b),wantsReset=['reset','healing'].includes(mode)
   assert.equal(choice.m?.name==='Haze',wantsReset,mode)
   auto(b,choice)
   if(mode==='finish')assert.ok(b.end&&target.hp===0)
   if(wantsReset){
    assert.equal(target.stages,undefined)
    assert.equal(user.stages,undefined)
    assert.equal(user.energy,user.cap-2)
   }
   if(mode==='partner')assert.deepEqual(partner.stages,{speed:2,defense:4})
  }
 })
 test(d+' · aim Clear Smog at a boost, avoid a Steel immunity and keep a useful reduction in place',()=>{
  for(const k of ['positive','negative','immune']){
   const {b,user,target}=scenario(d)
   user.moves=['Clear Smog',k==='immune'?'Water Gun':'Tackle']
   target.stages={attack:k==='negative'?-3:3}
   if(k==='immune')target.types=['Steel']
   const choice=decision(b)
   assert.equal(choice.m?.name,k==='positive'?'Clear Smog':user.moves[1])
   auto(b,choice)
   assert.ok(target.hp<target.max)
   assert.equal(!target.stages,k==='positive')
  }
 })
 test(d+' · recall a weakened partner, keep a valuable setup, and heal when there is no safe replacement',()=>{
  for(const mode of ['recall','health','fainted','bind','noReserve','rooted','finish']){
   const {b,user,target,bench}=scenario(d,mode==='noReserve'?[133,35]:undefined)
   user.hp=60;user.stages={defense:-4,attack:-2};user.moves=['Recover','Tackle']
   if(mode==='health')user.stages={defense:4}
   if(mode==='fainted')bench.hp=0
   if(mode==='bind')user.status.bind=2
   if(mode==='rooted')user.status.ingrain=2
   if(mode==='finish')target.hp=1
   const choice=decision(b)
   if(mode==='recall'){
    assert.equal(choice.switch,bench.uid)
    auto(b,choice)
    assert.ok(user.reserve&&!bench.reserve)
    assert.equal(user.stages,undefined)
    assert.equal(bench.stages,undefined)
   }else if(mode==='finish'){
    assert.equal(choice.m?.name,'Tackle')
    auto(b,choice)
    assert.ok(b.end)
   }else{
    assert.equal(choice.m?.name,'Recover',mode)
    const before=structuredClone(user.stages)
    auto(b,choice)
    assert.ok(user.hp>60)
    assert.deepEqual(user.stages,before)
   }
  }
 })
 test(d+' · set up out of reach, stop at a cap, pressure an immediate threat, rest for EP, and rotate against an immunity',()=>{
  for(const mode of ['setup','cap','threat','energy','immune']){
   const {b,user,target,bench}=scenario(d)
   user.moves=['Swords Dance','Tackle','Agility','Growth']
   if(mode==='setup'||mode==='cap')target.i=85
   if(mode==='cap')user.stages={attack:6,speed:6,spAttack:6}
   if(mode==='threat')target.stages={attack:4}
   if(mode==='energy'){user.energy=0;user.stages={attack:3}}
   if(mode==='immune'){
    target.types=['Ghost'];bench.moves=['Bubble']
    user.stages={attack:6};user.moves=['Tackle','Swords Dance']
   }
   const choice=decision(b)
   if(mode==='setup')assert.equal(choice.m?.name,'Swords Dance')
   if(mode==='cap'||mode==='energy')assert.ok(!choice.m&&!choice.switch)
   if(mode==='immune')assert.equal(choice.switch,bench.uid)
   if(mode==='threat')assert.equal(choice.m?.name,'Tackle')
   auto(b,choice)
   if(mode==='setup')assert.equal(user.stages.attack,2)
   if(mode==='energy'){assert.ok(user.energy>0);assert.equal(user.stages.attack,3)}
   if(mode==='immune')assert.ok(user.reserve&&!bench.reserve)
   if(mode==='threat')assert.ok(target.hp<target.max)
  }
 })
 test(d+' · an imminent knockout can make Baton Pass more valuable than another attack',()=>{
  const {b,user,bench}=scenario(d)
  user.moves=['Baton Pass','Recover','Tackle'];user.stages={attack:4,defense:4};user.hp=8
  const choice=decision(b)
  assert.equal(choice.m?.name,'Baton Pass')
  assert.equal(choice.passenger,bench.uid)
  auto(b,choice)
  assert.ok(user.reserve)
  assert.deepEqual(bench.stages,{attack:4,defense:4})
 })
}

test('Trainers break up repeated healing when they have a useful attack, without locking a player or lone medic out of recovery',()=>{
 for(const difficulty of ['Relaxed','Standard','Expert']){
  for(const n of [0,1,2]){
   const {b,user,target}=scenario(difficulty,[133,35])
   user.hp=65;user.moves=['Recover','Tackle'];user.stages={defense:4}
   if(n)user.healChain=n
   const c=decision(b)
   assert.equal(c.m.name,n===2?'Tackle':'Recover')
   auto(b,c)
   assert.equal(user.healChain,n===2?undefined:n+1)
   assert.equal(target.hp<target.max,n===2)
   assert.equal(user.hp>65,n!==2)
   assert.equal(user.stages.defense,4)
  }
  const {b,user,target}=scenario(difficulty,[133,35])
  user.hp=65;user.moves=['Recover','Tackle'];user.healChain=2
  target.types=['Ghost']
  assert.equal(decision(b).m.name,'Recover')
 }
})

import {wildCase,runWild} from './kanto-wild-fixtures.mjs'
import {active,alive,speedDelay} from '../src/combat.js'
test('A Speed drop should not strand the entire wild group waiting for a sleeping target’s distant turn',()=>{
 // In the Safari reserve the last partner had Speed −6. An early Sleep
 // Powder made three wild Pokémon guard for thirteen straight activations.
 const s=wildCase('reserve',1,false,'guard',undefined,'Relaxed',{level:4})
 let moment
 const trace=runWild(s,{limit:240,each(b,u){
  const foes=alive(b).filter(v=>!v.side)
  if(u.id===114&&foes.length===1&&foes[0].stages?.speed===-6&&foes[0].hp===16)moment=structuredClone(b)
 }})
 assert.ok(s.b.end)
 assert.ok(moment)
 const tail=trace.slice(-2)
 assert.deepEqual(tail.map(r=>r.move),['Vine Whip','Bug Bite'])
 for(const difficulty of ['Relaxed','Standard','Expert']){
  const b=structuredClone(moment),u=active(b),v=alive(b).find(v=>!v.side)
  b.difficulty=difficulty
  const delay=speedDelay(b,u)
  v.at=b.time+delay*3
  assert.equal(decision(b).m.name,'Vine Whip')
  v.at=b.time+delay
  assert.equal(decision(b).m.name,'Sleep Powder')
  v.at=b.time+delay*3
  const friend=alive(b).find(t=>t.id===46)
  b.casts.push({uid:v.uid,name:'Solar Beam',i:friend.i,at:b.time+15})
  const interrupt=decision(b)
  assert.equal(interrupt.m.name,'Sleep Powder','immediate interruption still matters')
  const hp=friend.hp
  auto(b,interrupt)
  assert.equal(b.casts.length,0)
  assert.ok(v.status.sleep)
  assert.equal(friend.hp,hp)
 }
})

test('A melee pack can keep attacking instead of pushing the last target into a pocket with one approach',()=>{
 for(const difficulty of ['Relaxed','Standard','Expert']){
  const state=wildCase('cerulean',965,true,'guard',undefined,difficulty)
  let pocket
  const trace=runWild(state,{limit:240,detour:true,each(b,u,a){
   const target=alive(b).find(v=>!v.side&&v.i===68)
   if(u.id===118&&target&&a.i===57&&!pocket&&b.units.some(v=>v.id===129&&v.hp))pocket=structuredClone(b)
  }})
  assert.equal(state.b.end,'loss')
  let idle=0
  for(const r of trace.filter(v=>v.id===118)){
   idle=r.from===r.to&&!r.move?idle+1:0
   assert.ok(idle<4)
  }
  if(difficulty==='Standard')continue  // A different approach, no pocket.
  assert.ok(pocket)
  assert.equal(pocket.tiles[80].prop,'tree')
  const target=alive(pocket).find(v=>!v.side&&v.i===68)
  assert.equal(decision(pocket).m.name,'Peck')
  const old=target.hp
  auto(pocket)
  assert.ok(target.hp<old)
  assert.equal(target.i,68)
  assert.ok(trace.some(r=>r.move==='Horn Attack'),'shoving still useful on an open tile or knockout')
 }
})

import {readFileSync} from 'node:fs'
import {restoreSave} from '../src/saves.js'

test('Blaine · Ditto and Ninetales keep enough EP for a hit instead of trading Hypnosis until nightfall',()=>{
 // Earned on Expert in Gym order 50416, seed 298118096. Both last
 // partners have Flash Fire and Snarl has reduced both Sp. Atks to −6.
 const entry=JSON.parse(readFileSync('tests/fixtures/blaines-mirror.json','utf8'))
 const data=restoreSave(entry)
 assert.deepEqual(data.c.badges,[5,0,4,1])
 assert.equal(data.b.label,'Cinnabar Gym')
 let crossed=false,sleeps=0
 for(let n=0;n<100&&!data.b.end;n++){
  const b=data.b,u=active(b)
  if(!crossed&&b.round>=13&&u.energy===2&&u.id===38){
   crossed=true
   const foe=alive(b).find(v=>v.side!==u.side)
   assert.equal(foe.transformed,38)
   assert.equal(u.hp,10)
   assert.deepEqual(alive(b).map(v=>v.stages.spAttack),[-6,-6])
   const mid=JSON.parse(JSON.stringify(data))
   for(const difficulty of ['Relaxed','Standard','Expert']){
    const {b:field}=restoreSave(structuredClone(mid))
    field.difficulty=difficulty
    for(const id of [38,132]){
     assert.equal(active(field).id,id)
     const a=decision(field)
     assert.equal(a.m.name,'Snarl')
     auto(field,a)
    }
    const remaining=field.units.find(v=>v.id===38).hp
    assert.ok(remaining>=0&&remaining<10)
    if(difficulty==='Expert')assert.equal(remaining,2)
   }
   const {b:options}=restoreSave(mid)
   active(options).energy=4
   assert.equal(decision(options).m.name,'Hypnosis','enough energy left to follow it up')
   active(options).energy=2
   options.casts.push({name:'Solar Beam',uid:foe.uid,i:u.i,at:b.time+10})
   assert.equal(decision(options).m.name,'Hypnosis','interrupt an imminent charge')
   auto(options)
   assert.equal(options.casts.length,0)
  }
  const action=plan(b)
  if(action.m?.name==='Hypnosis')sleeps++
  auto(b,action)
  b.events=[]
 }
 assert.ok(crossed&&sleeps>0)
 assert.equal(data.b.end,'win')
 assert.ok(data.b.round<=16)
 assert.equal(alive(data.b)[0].id,132)
})

test('Blaine · bank EP for super effective damage instead of trading neutral hits with a fast Leftovers user',()=>{
 // Expert, order 521346, seed 298118096. Rock Smash used to trade
 // with Bite and four 12 HP recoveries until nightfall in round 50.
 const data=restoreSave(JSON.parse(readFileSync('tests/fixtures/blaines-leftovers.json','utf8')))
 assert.deepEqual(data.c.badges,[5,2,1,3,4])
 let checked=false
 for(let n=0;n<90&&!data.b.end;n++){
  const b=data.b,u=active(b)
  if(b.round===7&&u.id===76){
   checked=true
   const mid=JSON.parse(JSON.stringify(data))
   for(const difficulty of ['Relaxed','Standard','Expert']){
    const {b:f}=restoreSave(structuredClone(mid))
    f.difficulty=difficulty
    const foe=alive(f).find(v=>v.side)
    assert.equal(foe.id,136)
    assert.equal(foe.held,'Leftovers')
    assert.equal(active(f).energy,1)
    assert.equal(decision(f).m,undefined)
    foe.held=null
    assert.equal(decision(f).m.name,'Rock Smash','ordinary neutral attack')
    foe.held='Leftovers'
    foe.hp=1
    assert.equal(decision(f).m.name,'Rock Smash','immediate finish')
    foe.hp=183
    auto(f)
    for(let i=0;i<12&&!f.end&&active(f).side;i++)auto(f)
    assert.equal(active(f).id,76)
    assert.equal(decision(f).m.name,'Fault line')
    auto(f)
    assert.equal(f.end,'win')
   }
  }
  auto(b)
  b.events=[]
 }
 assert.ok(checked)
 assert.equal(data.b.end,'win')
 assert.equal(data.b.round,9)
})
