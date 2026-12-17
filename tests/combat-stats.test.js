import test from 'node:test'
import assert from 'node:assert/strict'
import {moves} from '../src/rules.js'
import {act,active,actions,alive,where,wait,unit,validTarget,forecast,projectImpact,changeWeather,speedDelay,
 timeline,movementBudget,movement,move,undo,switchPokemon,projectSwitch,captureOdds,itemMove} from '../src/combat.js'
import {battleStat,stageKeys,stageOf,changeStat,changes,statSummary} from '../src/battle-stats.js'
import {statExample} from '../src/stat-preview.js'
import {preview,needsWarning} from '../src/planning.js'
import {resultMark} from '../src/field-cues.js'
import {statChoices} from '../src/strategy.js'
import {plan} from '../src/ai.js'
import {plainFight} from './combat-fixture.mjs'

const expected={
 'Growl':['attackDown'],'Charm':['attackDown'],'Tail Whip':['defenseDown'],'Harden':['defenseUp'],
 'Calm Mind':['spAttackUp','spDefenseUp'],'Swords Dance':['attackUp'],'Nasty Plot':['spAttackUp'],
 'Agility':['haste'],'Metal Sound':['spDefenseDown'],'Fake Tears':['spDefenseDown'],
 'Bulk Up':['attackUp','defenseUp'],'Amnesia':['spDefenseUp'],'Growth':['attackUp','spAttackUp'],
 'Dragon Dance':['attackUp','haste'],'String Shot':['slow']
}
const old={attack:36,defense:30,spAttack:42,spDefense:24,speed:95}
const scaled={attackUp:54,attackDown:24,defenseUp:45,defenseDown:20,spAttackUp:63,spAttackDown:28,
 spDefenseUp:36,spDefenseDown:16,haste:128,slow:65}
const held=(keys,n)=>Object.fromEntries(keys.map(k=>[k,n]))
function setup(k,options){
 const f=plainFight(options),{b,u,v}=f
 const m=moves[k],recipient=m.target==='ally'?u:v,t=where(b,m.r?recipient:u)
 u.moves=[k,'Tackle','Swift','Bubble']
 v.moves=['Tackle','Swift','Bubble','Growl']
 return {...f,m,recipient,t}
}

test('All direct stat moves report the exact outcome, change only the intended stats and expire on recipient turns',()=>{
 assert.deepEqual(Object.keys(scaled).sort(),stageKeys.slice().sort())
 for(const [name,keys] of Object.entries(expected)){
  const {b,m,u,v,recipient:r,t}=setup(name)
  const turns=['Charm','Amnesia','Metal Sound'].includes(name)?3:2
  const state=structuredClone(b)
  const p=preview(b,u,m,t)
  const row=p.rows.find(q=>q.uid===r.uid)
  assert.deepEqual(b,state,name+' mutated on hover')
  assert.deepEqual(row.stats.map(q=>q.token).sort(),keys.slice().sort(),name)
  for(const q of row.stats){
   assert.equal(q.before,old[q.key],name)
   assert.equal(q.value,scaled[q.token],name)
   assert.equal(q.turns,turns,name)
   assert.match(statSummary(q),/→.*turns/)
  }
  assert.equal(needsWarning(p),false,name)
  assert.ok(act(b,m,t.i),name)
  assert.deepEqual(r.status,held(keys,turns),name)
  assert.equal(u.energy,u.cap-m.c,name)
  assert.deepEqual((r===u?v:u).status,{},name)
  for(const [stat,base] of Object.entries(old)){
   assert.equal(r[stat],base,name+' trained '+stat)
   const key=keys.find(k=>changes[k].stat===stat)
   assert.equal(battleStat(r,stat,b),key?scaled[key]:base,name+' effective '+stat)
  }
  let remaining=turns
  for(let steps=0;remaining&&steps<50;steps++){
   const affected=active(b)===r
   assert.ok(wait(b,false))
   if(affected)remaining--
   for(const k of keys)assert.equal(r.status[k]||0,remaining,name+' clock '+k)
  }
  assert.equal(remaining,0)
  for(const [k,value] of Object.entries(old))assert.equal(battleStat(r,k,b),value)
 }
})

test('Physical and special hits use the correct pair of stats from preview through actual HP loss',()=>{
 // Flat ground, neutral typing, front hit and no boosts from weather, equipment or allies.
 // Use the known effective values directly so a shared error in the display and attack fails.
 const signs=['Down','','Up']
 const stages=(pair,stage)=>stage?{[pair+stage]:2}:{}
 const stat=(pair,stage)=>stage?scaled[pair+stage]:old[pair]
 for(const a of signs)for(const s of signs)for(const d of signs)for(const r of signs){
  for(const special of [false,true]){
   const {b,u,v}=plainFight()
   u.moves=['Swift','Tackle','Agility','Harden']
   u.types=['Water']
   u.status={...stages('attack',a),...stages('spAttack',s)}
   v.status={...stages('defense',d),...stages('spDefense',r)}
   const m=special?moves.Swift:moves.Tackle
   const name=[m.name,a,s,d,r].join('/')
   const offense=special?stat('spAttack',s):stat('attack',a)
   const defense=special?stat('spDefense',r):stat('defense',d)
   const expected=Math.max(1,Math.round(m.p*(1+15*.021)+offense*.46-defense*.5))
   const row=preview(b,u,m,where(b,v)).rows.find(q=>q.uid===v.uid)
   assert.deepEqual([row.offense,row.defense,-row.delta],[offense,defense,expected],name)
   const start=v.hp
   assert.ok(act(b,m,v.i),name)
   assert.equal(start-v.hp,expected,name)
  }
 }
})

test('Every pair of stat operations commutes on unrelated stats, caps repeats and cancels opposites',()=>{
 for(const a of stageKeys)for(const z of stageKeys)for(const oldTurns of [1,2,3])for(const newTurns of [1,2,3]){
  const v={...old,status:{burn:2,[a]:oldTurns}}
  const combine=changes[a].opposite!==z
  assert.equal(changeStat(v,z,newTurns),combine)
  const result=combine?{burn:2,[a]:oldTurns,[z]:a===z?Math.max(oldTurns,newTurns):newTurns}:{burn:2}
  assert.deepEqual(v.status,result)
  for(const [key,value] of Object.entries(old)){
   const applied=Object.keys(result).find(k=>changes[k]?.stat===key)
   assert.equal(stageOf(v,key),applied?changes[applied].up?1:-1:0)
   assert.equal(battleStat(v,key),applied?scaled[applied]:value)
  }
 }
})

test('Stat attacks preview their initial damage before the drop. Drops and new boosts require a real hit',()=>{
 const list={
  'Chilling Water':'attackDown','Breaking Swipe':'attackDown','Snarl':'spAttackDown','Mystical Fire':'spAttackDown',
  Pounce:'slow',Bulldoze:'slow','Skitter Smack':'spAttackDown','Mud Shot':'slow','Icy Wind':'slow','Low Sweep':'slow',
  Lunge:'attackDown','Acid Spray':'spDefenseDown',Electroweb:'slow','Play Rough':'attackDown',
  'Flash Cannon':'spDefenseDown','Bug Buzz':'spDefenseDown','Energy Ball':'spDefenseDown','Rock Smash':'defenseDown'
 }
 for(const [name,key] of Object.entries(list)){
  const {b,u,m,v,t}=setup(name)
  const raw=forecast(b,u,m,v),p=preview(b,u,m,t),row=p.rows.find(r=>r.uid===v.uid)
  assert.ok(raw.power,name)
  assert.equal(row.delta,-raw.power,name)
  assert.equal(row.stats[0].token,key,name)
  assert.equal(row.stats[0].value,scaled[key])
  assert.equal(resultMark(row,false,true).text,'−'+raw.power)
  assert.ok(act(b,m,t.i),name)
  assert.equal(v.hp,320-raw.power)
  assert.equal(v.status[key],2,name)
  assert.equal(v.status.stun,undefined,name)
 }
 for(const [name,keys] of [['Trailblaze',['haste']],['Flame Charge',['haste']],['Steel Wing',['defenseUp']],['Ancient Power',['attackUp','defenseUp']]]){
  for(const mode of ['hit','knockout','recoil','ally only','miss','cancel']){
   const {b,u,m,v,t,g}=setup(name)
   if(mode==='recoil'){u.hp=1;v.passive='Spines'}
   if(mode==='knockout')v.hp=1
   if(mode==='cancel')for(const k of keys)u.status[changes[k].opposite]=2
   const point=mode==='ally only'?where(b,g):mode==='miss'?b.tiles[37]:t
   if(!validTarget(b,u,m,point)){
    assert.ok(['ally only','miss'].includes(mode)&&m.target==='enemy')
    assert.equal(act(b,m,point.i),false)
    assert.equal(u.energy,u.cap)
   }else{
    const p=preview(b,u,m,point)
    assert.ok(act(b,m,point.i))
    assert.equal(u.at,p.turn.ticks??u.at)
    if(mode==='recoil')assert.equal(u.hp,0)
   }
   const boost=['hit','knockout'].includes(mode)
   for(const key of keys)assert.equal(u.status[key],boost?2:undefined,name+' '+mode)
  }
 }
})

test('No damage, bonus, drop or false forecast against immunities. Lum and catch conditions remain distinct',()=>{
 for(const [k,type,passive] of [['Acid Spray','Steel'],['Breaking Swipe','Fairy'],['Snarl','Normal','Conduit'],['Electroweb','Ground'],['Bulldoze','Flying'],['Mud Shot','Normal','Levitate']]){
  const {b,u,m,v,t}=setup(k)
  v.types=[type]
  if(passive)v.passive=passive
  const row=preview(b,u,m,t).rows.find(q=>q.uid===v.uid)
  if(k==='Snarl'){
   assert.equal(row.immune,false)
   assert.equal(row.stats[0].token,'spAttackDown')
   continue
  }
  assert.ok(row.immune,k)
  assert.equal(row.stats,undefined)
  assert.ok(act(b,m,t.i))
  assert.deepEqual(v.status,{})
  assert.equal(v.hp,v.max)
 }
 for(const k of ['Charm','Growl','Tail Whip','Metal Sound','String Shot']){
  const {b,u,m,v,t}=setup(k,{wild:true})
  v.held='Lum Berry';v.hp=170
  const chance=()=>captureOdds(b,u,v,itemMove('Poké Ball'))
  const prior=chance(),p=preview(b,u,m,t)
  assert.ok(act(b,m,t.i))
  assert.equal(v.held,k==='String Shot'?'':'Lum Berry')
  assert.equal(chance(),prior)
  const block=k==='String Shot'
  assert.equal(!!p.berries?.length,block)
  assert.equal(!!v.status[m.effect],!block)
 }
 for(const passive of ['Clear scales','Frost coat']){
  const {b,u,v,m,t}=setup('String Shot')
  v.passive=passive
  assert.ok(preview(b,u,m,t).rows[0].immune)
  assert.ok(act(b,m,t.i));assert.deepEqual(v.status,{})
 }
})

test('Stats and Steps remain separate across a speed boost, lowered Speed, snare, weather, a pending attack and Undo',()=>{
 const {b,u,v,g,m,t}=setup('Agility')
 const base=movementBudget(u),walk=[...movement(b,u).keys()]
 b.casts=[{uid:v.uid,i:g.i,at:80,name:'Hydro Pump',full:false,first:true}]
 const before=structuredClone(b.casts)
 u.status.slow=2
 const p=preview(b,u,m,t)
 assert.equal(p.turn.ticks,100)
 assert.deepEqual(p.rows[0].stats,[{key:'speed',before:65,value:95,turns:0,token:undefined}])
 assert.equal(p.turn.ticks,timeline(b,12,null,{move:m,aim:t}).filter(e=>e.uid===u.uid)[1].tick)
 assert.ok(act(b,m,t.i));assert.equal(u.at,100);assert.deepEqual(u.status,{})
 assert.deepEqual(b.casts,before)
 assert.deepEqual([...movement(b,u).keys()],walk)
 for(const state of [{haste:3},{slow:2},{slow:2,snare:2},{haste:1,snare:2}]){
  u.status=state
  assert.equal(movementBudget(u),state.snare?1:base)
  assert.equal(speedDelay(b,u),state.haste?74:147)
 }
 u.status={};u.passive='Swift swim'
 changeWeather(b,'Rain')
 assert.equal(speedDelay(b,u),74)
 u.status.haste=2
 assert.equal(speedDelay(b,u),74,'Weather never double stacks Speed')
 changeWeather(b,'Clear')
 assert.equal(speedDelay(b,u),74)
 b.cur=u.uid
 const previous={...u.status}
 assert.ok(move(b,37))
 assert.ok(undo(b));assert.deepEqual(u.status,previous)
})

test('Changing a partner resets temporary stats while keeping other conditions and the incoming partner intact',()=>{
 for(const positive of [true,false]){
  const {b,u,observer}=plainFight({fieldLimit:2})
  const kept={poison:3,shell:2}
  u.status={...kept,...Object.fromEntries(stageKeys.filter(k=>changes[k].up===positive).map(k=>[k,2]))}
  for(const v of b.units)if(v!==u)v.at=1
  const before=structuredClone(b),projected=projectSwitch(b,observer.uid)
  assert.ok(projected)
  assert.deepEqual(b,before)
  assert.ok(switchPokemon(b,observer.uid))
  assert.ok(u.reserve)
  assert.deepEqual(u.status,{poison:2,shell:1})
  assert.deepEqual(observer.status,{})
  assert.deepEqual(unit(projected,u.uid).status,u.status)
 }
})

test('The on-screen stat example isolates a legal move at current positions, with a live damage or timing comparison',()=>{
 for(const k of ['Growl','Tail Whip','Harden','Metal Sound','Calm Mind','Agility']){
  const {b,u,v,m,t,recipient}=setup(k)
  const prior=structuredClone(b)
  const row=preview(b,u,m,t).rows.find(q=>q.uid===recipient.uid)
  const example=statExample(b,row)
  assert.ok(example,k)
  assert.deepEqual(b,prior)
  const after=projectImpact(b,u,m,t)
  if(k==='Agility'){
   assert.deepEqual(example,{timing:true,old:100,now:74,score:0})
   continue
  }
  const a=alive(b).find(q=>q.name===example.user),z=alive(b).find(q=>q.name===example.target)
  const chosen=moves[example.move]
  assert.ok(actions(a).includes(chosen)&&validTarget(b,a,chosen,where(b,z)))
  assert.equal(example.old,forecast(b,a,chosen,z).power,k)
  assert.equal(example.now,forecast(after,unit(after,a.uid),chosen,unit(after,z.uid)).power,k)
  assert.notEqual(example.old,example.now)
 }
})

test('The trainer rates physical and special threats separately, respects immunity and avoids redundant boosts',()=>{
 const {b,u,v}=setup('Growl',{enemy:[133]})
 for(const category of ['Physical','Special']){
  v.moves=category==='Physical'?['Tackle']:['Swift']
  const scored=statChoices(b,u,true)
  assert.equal(scored(v,'attackDown')>0,category==='Physical')
  assert.equal(scored(v,'spAttackDown')>0,category==='Special')
  assert.equal(scored(u,'defenseUp')>0,category==='Physical')
  assert.equal(scored(u,'spDefenseUp')>0,category==='Special')
 }
 u.moves=['Calm Mind'];u.status={spAttackUp:2,spDefenseUp:2}
 assert.equal(plan(b).m,undefined)
 v.passive='Frost coat';u.moves=['String Shot']
 assert.equal(statChoices(b,u,true)(v,'slow'),0)
 u.status={};v.moves=['Tackle'];b.casts=[{uid:v.uid,i:u.i,at:30,name:'Hyper Beam'}]
 const pending=statChoices(b,u,true)
 assert.ok(pending(v,'spAttackDown')>pending(v,'attackDown'))
})
