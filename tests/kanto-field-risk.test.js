import assert from 'node:assert/strict'
import test from 'node:test'
import {wildCase,runWild} from './kanto-wild-fixtures.mjs'
import {field} from './combat-fixture.mjs'
import {plan,auto} from '../src/ai.js'
import {active,act,wait,move,where,unit,projectImpact,afterRecovery} from '../src/combat.js'
import {unsafeWildHit} from '../src/kanto/wild-tactics.js'
import {friendlyCondition,wildLanding} from '../src/kanto/wild-risk.js'
import {reviewPlan} from '../src/strategy.js'
import {preview} from '../src/planning.js'
import {moves} from '../src/rules.js'

const bands=['Relaxed','Standard','Expert']
function habitat(team,enemy,i,difficulty='Standard'){
 const f=field({team,enemy,difficulty,wild:true,level:15,mode:'Expedition'})
 const {b,v}=f
 b.cur=v.uid
 b.mode='Expedition'
 for(const [j,u] of b.units.entries()){
  u.i=i[j]
  u.den=u.i
  u.at=u===v?0:72+u.uid
  u.turns=u===v?1:0
  if(u.side)u.wild=true
 }
 return f
}
const powder=moves['Sleep Powder']
const inspect=(b,choice)=>{
 const copy=structuredClone(b),u=active(copy)
 if(choice.i!==u.i)assert.ok(move(copy,choice.i))
 const p=preview(copy,u,choice.m,copy.tiles[choice.target],choice.passenger)
 assert.ok(p)
 return {copy,u,p}
}
test('Forest 17 and 104 · every Sleep Powder spares the user, allies and the temporary Wisp',()=>{
 for(const n of [17,104])for(const difficulty of bands){
  const state=wildCase('forest',n,false,'guard',undefined,difficulty)
  let powders=0,observed=0
  runWild(state,{limit:220,check:(u)=>u.turns===2,each(b,u,a){
   if(a.m?.effect!=='sleep')return
   const {copy,u:actor,p}=inspect(b,a)
   assert.equal(unsafeWildHit(copy,actor,a.m,p),false)
   for(const hit of p.rows)if(unit(copy,hit.uid).side===u.side){
    assert.ok(!hit.added.includes('sleep'),u.name+' turn '+u.turns)
   }
   if(u.id===(n===17?114:48))observed++
   powders++
  }})
  assert.ok(state.b.end,difficulty+' '+n)
  if(difficulty==='Standard')assert.ok(powders&&observed)
 }
})
test('Moving and aiming off-center prevents losing two allied activations',()=>{
 for(const d of bands){
  const {b,v,w}=habitat([81,82],[114,19],[47,59,49,37],d)
  v.moves=[powder.name]
  const before=structuredClone(b)
  const p=preview(b,v,powder,b.tiles[48])
  assert.deepEqual(p.rows.map(h=>h.added),Array(4).fill(['sleep']))
  assert.ok(unsafeWildHit(b,v,powder,p))
  const a=plan(b)
  assert.deepEqual(b,before)
  assert.equal(a.m?.name,powder.name)
  const {copy,u,p:safe}=inspect(b,a)
  assert.equal(unsafeWildHit(copy,u,a.m,safe),false)
  assert.equal(safe.rows.filter(h=>h.added.includes('sleep')).length,2)
  assert.ok(safe.rows.every(h=>!unit(b,h.uid).side))
  assert.ok(act(copy,a.m,a.target))
  assert.ok(!u.status.sleep&&!unit(copy,w.uid).status.sleep)
  auto(b,a)
  assert.equal(b.seed,before.seed)
  assert.equal(b.actions,1)
  assert.equal(active(b).uid,w.uid)
 }
})
test('Only real conditions count. Protect Insomnia, Alert, Synchrony, Lum and disabled partners accurately',()=>{
 const {b,v,w}=habitat([81,82],[114,19],[47,59,49,37])
 v.moves=[powder.name]
 const aim=()=>preview(b,v,powder,b.tiles[48])
 v.passive='Insomnia'
 w.status.alert=1
 const clear=aim()
 assert.deepEqual(clear.rows.filter(h=>h.added.length).map(h=>unit(b,h.uid).side),[0,0])
 assert.equal(friendlyCondition(b,v,clear),false)
 delete w.status.alert
 w.held='Lum Berry'
 const berry=aim()
 assert.equal(berry.berries[0].prevented,'sleep')
 assert.ok(friendlyCondition(b,v,berry))
 assert.equal(w.held,'Lum Berry')
 const chosen=plan(b)
 assert.ok(chosen.m)
 assert.ok(!inspect(b,chosen).p.berries)
 w.held=''
 v.passive='Run Away'
 w.passive='Friend Guard';v.passive='Vital Spirit'
 w.i=38
 const p=aim()
 const protectedHit=p.rows.find(h=>h.uid===v.uid)
 assert.equal(protectedHit.blockedBy,'Vital Spirit')
 assert.deepEqual(protectedHit.added,[])
 assert.equal(unsafeWildHit(b,v,powder,p),false)
 for(const effect of ['paralysis','sleep','snare','slow','toxic','poison','burn','attackDown']){
  const row={uid:w.uid,added:[effect],removed:[]}
  assert.ok(friendlyCondition(b,v,{rows:[row]}))
  assert.ok(friendlyCondition(b,v,{rows:[{...row,uid:v.uid}]}))
 }
 assert.equal(friendlyCondition(b,v,{rows:[{uid:w.uid,added:['shell','haste'],removed:['poison']}]}),false)
})
test('The planner scores the missed turn, not the number of bodies in the burst',()=>{
 const {b,v,u,g}=habitat([81,82],[114,19],[47,59,49,37])
 v.moves=[powder.name]
 const choice={i:60,m:powder,target:58,score:10}
 const landing=wildLanding(b,v,b.tiles[60])
 const score=()=>reviewPlan(b,v,choice,[],true,0,landing).score
 const both=score()
 u.status.alert=1
 const single=score()
 assert.ok(single<both)
 g.held='Lum Berry'
 assert.ok(score()<single)
 assert.equal(g.held,'Lum Berry')
})
test('Burn 2 · Horsea and Geodude move to water, hit as hard, then survive the next activation',()=>{
 for(const d of bands)for(const [id,name,src,aim] of [[116,'Surf',46,44],[74,'Mud Shot',48,45]]){
  const {b,v}=habitat([7,1],[id],[45,44,49],d)
  b.tiles[47].kind='water'
  v.moves=[name]
  v.hp=5
  v.status.burn=2
  const dry=inspect(b,{i:src,target:aim,m:moves[name]})
  const a=plan(b)
  assert.equal(a.i,47)
  assert.equal(a.m.name,name)
  const wet=inspect(b,a)
  assert.equal(wet.u.status.burn,undefined)
  const damage=report=>report.rows.reduce((n,r)=>n+Math.max(0,-r.delta),0)
  assert.equal(damage(wet.p),damage(dry.p))
  for(const {copy,u} of [dry,wet]){
   assert.ok(act(copy,a.m,copy===dry.copy?aim:a.target))
   for(let i=0;i<10&&!copy.end&&active(copy)!==u;i++)assert.ok(wait(copy))
   assert.equal(u.hp,copy===wet.copy?5:0)
  }
 }
})
test('Quick Attack checks the actual landing, including fire and a poison cloud',()=>{
 for(const d of bands)for(const k of ['burn','cloud']){
  const {b,v}=habitat([7],[19],[45,49],d)
  v.moves=['Quick Attack']
  v.hp=7
  b.tiles[46][k]=3
  const bad=projectImpact(b,v,moves[v.moves[0]],b.tiles[45])
  const dest=unit(bad,v.uid)
  assert.equal(dest.i,46)
  assert.ok(!dest.hp||!afterRecovery(bad,dest,65).hp)
  const a=plan(b)
  assert.equal(a.m?.name,v.moves[0])
  const {copy,u}=inspect(b,a)
  assert.ok(act(copy,a.m,a.target))
  assert.notEqual(u.i,46)
  assert.equal(u.hp,7)
  assert.ok(!u.status.poison)
 }
})
test('Recovery projection respects expiry, immunity, cure timing and consumables without using them',()=>{
 const {b,v}=habitat([7],[116],[45,49])
 v.hp=5
 v.status.burn=1
 assert.equal(afterRecovery(b,v,60).hp,5)
 v.status.burn=2
 assert.equal(afterRecovery(b,v,60).hp,0)
 const dest=b.tiles[47]
 dest.cloud=2
 dest.kind='water'
 v.held='Lum Berry'
 const src=where(b,v)
 const before=structuredClone(b)
 const safe=wildLanding(b,v,dest)
 assert.equal(safe.actor.held,'')
 assert.equal(safe.actor.berryUsed,'Lum Berry')
 assert.deepEqual(safe.actor.status,{})
 assert.ok(safe.score>wildLanding(b,v,src).score)
 assert.deepEqual(b,before)
 v.types=['Poison']
 assert.equal(wildLanding(b,v,dest).actor.held,'Lum Berry')
 v.mode='fly'
 assert.equal(wildLanding(b,v,dest).actor.status.burn,2)
})

test('Moving off the origin changes both entrance and next-turn hazards, even when the attack is deferred',()=>{
 for(const d of bands)for(const kind of ['burn','cloud'])for(const shelter of [true,false]){
  const {b,v}=habitat([7,1],[116],[45,44,49],d)
  const from=where(b,v),to=b.tiles[48]
  v.hp=kind==='burn'?Math.ceil(v.max*.12)+1:5
  const hazard=shelter?from:to
  hazard[kind]=4
  const snapshot=structuredClone(b)
  const landing=wildLanding(b,v,to)
  const forecast=afterRecovery(b,landing.actor,65)
  assert.equal(landing.penalty<=-180,!shelter)
  assert.equal(!!forecast.hp,shelter)
  assert.deepEqual(b,snapshot)
  assert.ok(move(b,to.i))
  assert.equal(v.hp,landing.actor.hp)
  assert.deepEqual(v.status,landing.actor.status)
  assert.ok(wait(b))
  for(let i=0;i<10&&!b.end&&active(b)!==v;i++)assert.ok(wait(b))
  assert.equal(v.hp,forecast.hp)
 }
})
test('The skipped activation after a recharge move really ticks poison, even if it expires before the next playable turn',()=>{
 for(const d of bands)for(const turns of [2,3]){
  const {b,v}=habitat([7,1],[143],[45,44,48],d)
  const beam=moves['Hyper Beam']
  v.moves=[beam.name]
  v.status.poison=turns
  const ticks={}
  const impact=projectImpact(b,v,beam,b.tiles[45],null,ticks)
  assert.ok(ticks.skip>0&&ticks.ticks>ticks.skip)
  const forecast=afterRecovery(impact,unit(impact,v.uid),ticks.ticks,false,ticks.skip)
  const hp=v.hp
  assert.ok(act(b,beam,45))
  for(let i=0;i<15&&!b.end&&active(b)!==v;i++)assert.ok(wait(b))
  assert.equal(active(b),v)
  assert.equal(v.hp,forecast.hp)
  assert.equal(hp-v.hp,Math.ceil(v.max/8)*(turns-1))
  assert.ok(!forecast.status.recharge)
 }
})
