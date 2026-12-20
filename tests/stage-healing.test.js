import test from 'node:test'
import assert from 'node:assert/strict'
import {moves} from '../src/rules.js'
import {act,active,itemMove,speedDelay,validTarget,wait,where,forecast} from '../src/combat.js'
import {battleStat} from '../src/battle-stats.js'
import {preview} from '../src/planning.js'
import {plainFight} from './combat-fixture.mjs'

function advance(b,partner){
 for(let i=0;active(b)!==partner&&i<60;i++)assert.ok(wait(b,false))
 assert.equal(active(b),partner)
}
const mixed={attack:3,defense:-2,spAttack:-1,spDefense:4,speed:-2}
function damaged(f){
 const {u,v,g}=f
 u.hp=100
 u.stages={...mixed}
 g.hp=135
 g.stages={...mixed,speed:1}
 v.stages={attack:-3,defense:2}
 return f
}
function kept({u,g,v}){
 assert.deepEqual(u.stages,mixed)
 assert.deepEqual(g.stages,{...mixed,speed:1})
 assert.deepEqual(v.stages,{attack:-3,defense:2})
}

test('Swords Dance, Tail Whip and String Shot still matter after Full Restore cures paralysis and restores every HP',()=>{
 const {b,u,v}=plainFight()
 u.types=['Water'] // no Same Type Attack Bonus
 u.moves=['Swords Dance','Tail Whip','String Shot','Tackle']
 const normal=forecast(b,u,moves.Tackle,v).power
 v.status.paralysis=9;v.hp=10;v.at=215
 for(const [name,target] of [['Swords Dance',u],['Tail Whip',v],['String Shot',v]]){
  advance(b,u)
  assert.ok(act(b,moves[name],target.i))
 }
 advance(b,v)
 assert.equal(speedDelay(b,v),400)
 const heal=itemMove('Full Restore')
 const row=preview(b,v,heal,where(b,v)).rows.find(q=>q.uid===v.uid)
 assert.equal(row.delta,310)
 assert.ok(row.removed.includes('paralysis'))
 assert.ok(!row.stats)
 assert.ok(act(b,heal,v.i))
 assert.equal(b.bag['Full Restore'],1)
 assert.equal(v.hp,v.max)
 assert.deepEqual(v.status,{})
 assert.equal(speedDelay(b,v),200)
 assert.deepEqual(v.stages,{defense:-1,speed:-2})
 assert.deepEqual(u.stages,{attack:2})
 assert.equal(validTarget(b,v,heal,where(b,v)),false,'a stage is not curable')
 advance(b,u)
 const attack=preview(b,u,moves.Tackle,where(b,v)).rows.find(q=>q.uid===v.uid)
 const damage=Math.round(14*(1+15*.021)+72*.46-20*.5)
 assert.deepEqual([attack.offense,attack.defense,-attack.delta],[72,20,damage])
 assert.ok(damage>normal)
 assert.ok(act(b,moves.Tackle,v.i))
 assert.equal(v.max-v.hp,damage)
 assert.equal(battleStat(u,'attack',b),72)
 assert.equal(battleStat(v,'defense',b),20)
 assert.deepEqual([u.attack,v.defense,v.speed],[36,30,95])
})

test('Potion, Full Restore and Ether cannot erase either side of a stage even when used repeatedly',()=>{
 const f=damaged(plainFight()),{b,u,g}=f
 u.status.burn=3
 for(const [name,target,hp] of [['Potion',u],['Potion',u],['Full Restore',u,320],['Full Restore',g,320],['Ether',g,320]]){
  advance(b,u)
  if(name==='Ether'){g.energy=1;g.status.poison=1}
  const m=itemMove(name),before=target.hp
  assert.ok(act(b,m,target.i))
  // A burning Pokémon may lose HP between its own activations. Medicine
  // only clears the ailment on a Full Restore or Ether.
  if(name==='Potion')assert.equal(target.hp,before+32)
  else {assert.equal(target.hp,hp);assert.deepEqual(target.status,{})}
  kept(f)
 }
})

test('Healing moves, delayed Wish, drains, Rest and healing a partner do not consume a stage',()=>{
 for(const name of ['Recover','Soft-Boiled','Synthesis','Life Dew','Rest','Wish','Absorb','Mega Drain','Leech Life','Draining Kiss']){
  const f=damaged(plainFight()),{b,u,g,v}=f
  const m=moves[name]
  u.moves=[name]
  const t=m.p>0?v:name==='Soft-Boiled'?g:u
  if(name==='Rest'||name==='Soft-Boiled')t.status.paralysis=4
  const before=structuredClone(b)
  const p=preview(b,u,m,where(b,t))
  assert.deepEqual(b,before)
  assert.ok(act(b,m,t.i),name)
  const healed=m.p>0?u:t
  assert.ok(healed.hp>before.units.find(a=>a.uid===healed.uid).hp,name)
  if(name!=='Wish')assert.equal(p.rows.find(q=>q.uid===healed.uid)?.delta,healed.hp-before.units.find(a=>a.uid===healed.uid).hp,name)
  if(name==='Life Dew')assert.ok(g.hp>135)
  if(name==='Rest'){assert.ok(u.status.sleep);assert.equal(u.hp,u.max)}
  if(name==='Rest'||name==='Soft-Boiled')assert.equal(t.status.paralysis,undefined)
  kept(f)
  advance(b,u)
  kept(f)
 }
})

test('Berry, ability, Shell Bell and repeated passive healing retain all five stages',()=>{
 for(const effect of ['Sitrus Berry','Lum Berry','Volt Absorb','Water Absorb','Shell Bell','Leftovers','aquaRing','ingrain','Dry Skin']){
  const f=damaged(plainFight({weather:effect==='Dry Skin'?'Rain':'Clear'})),{b,u,v}=f
  const incoming={'Sitrus Berry':'Tackle','Lum Berry':'Hypnosis','Volt Absorb':'Thunderbolt','Water Absorb':'Water Gun'}[effect]
  if(['aquaRing','ingrain'].includes(effect))u.status[effect]=5
  else if(['Volt Absorb','Water Absorb','Dry Skin'].includes(effect))u.passive=effect
  else u.held=effect
  if(incoming){
   b.cur=v.uid;v.at=0;u.at=90
   v.moves=[incoming]
   assert.ok(act(b,moves[incoming],u.i),effect)
   if(effect.endsWith('Berry'))assert.equal(u.held,'')
   if(effect==='Lum Berry')assert.equal(u.status.sleep,undefined)
   else assert.ok(u.hp>100,effect)
  }else if(effect==='Shell Bell'){
   u.moves=['Tackle'];assert.ok(act(b,moves.Tackle,v.i))
   assert.ok(u.hp>100)
  }else{
   for(let n=1;n<=4;n++){
    assert.ok(wait(b,false));advance(b,u)
    assert.ok(u.hp>100,effect)
    kept(f)
   }
  }
  kept(f)
 }
})
