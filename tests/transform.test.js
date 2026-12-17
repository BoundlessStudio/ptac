import test from 'node:test'
import assert from 'node:assert/strict'
import {field} from './combat-fixture.mjs'
import {invariant} from './battle-invariants.mjs'
import {createMon,getLearn,ids,species,wildMon,derive} from '../src/roster.js'
import {active,act,actions,affordable,alive,effectiveness,forecast,itemMove,projectImpact,projectSwitch,
 projectedTurn,skyborn,speedDelay,switchPokemon,targets,unit,validTarget,wait,where} from '../src/combat.js'
import {ballBonus} from '../src/balls.js'
import {auto,plan} from '../src/ai.js'
import {moves,struggle} from '../src/rules.js'
import {fieldSetup,floatsAtRest} from '../src/framing.js'
import {modelId} from '../src/forms.js'
import {formStats,canCopy,transform,revert,formNameOf} from '../src/transform.js'
import {innateBlock} from '../src/conditions.js'
import {needsWarning,preview,targetPoints} from '../src/planning.js'
import {planPositions} from '../src/positions.js'
import {compareOpponent} from '../src/opponent.js'
import {newCampaign,encounter,expedition,leaveWild,settle} from '../src/campaign.js'
import {resolveTrail,inHabitat} from '../src/trails.js'
import {validSave,restoreSave} from '../src/saves.js'
import {setup,customBattle} from '../src/challenges.js'

const json=x=>JSON.parse(JSON.stringify(x))
const T=moves.Transform
const controlled=(b,u)=>{
 b.cur=u.uid
 for(const v of alive(b))v.at=b.time+(v===u?0:5)
}
const saved=(b,c=newCampaign())=>json({version:2,c,b,ctx:{main:1,read:true},home:false})
const snapshot=u=>Object.fromEntries(['id','uid','i','name','nickname','level','iv','nature','hp','max','cap','held','side','luminous','bond','wild','index'].map(key=>[key,u[key]]))
const base=u=>Object.fromEntries(['types','moves','mode','passive',...formStats].map(key=>[key,u[key]]))

test('Only Ditto is a one-move species. It keeps Transform at every level and Mew still knows 37 moves',()=>{
 for(const id of ids)for(const level of [1,5,8,12,25,55]){
  const m=createMon(id,level)
  assert.equal(m.moves.length,id===132?1:4)
  if(id===132){
   assert.deepEqual(m.moves,['Transform'])
   assert.deepEqual(getLearn({...m,legacy:['Vault','Drive']}),['Transform'])
   assert.deepEqual(wildMon(132,level,.777,true,.95).moves,m.moves)
  }
 }
 assert.deepEqual(species[132].levels,[1])
 assert.equal(getLearn(createMon(151,55)).length,37)
 assert.deepEqual(createMon(151).moves,['Transform','Teleport','Life Dew','Thunderbolt'])
 assert.equal(innateBlock(species[132],'stun'),'Limber')
})

test('Ditto and Mew can become every eligible ally and foe. Forecasts, models, stats, energy and save round trips agree',()=>{
 let count=0
 for(const id of [132,151])for(const target of ids)for(const ally of [false,true]){
  const {b,u,g,v}=field({team:[id,ally?target:7,4],enemy:[ally?7:target,6],level:27})
  const other=ally?g:v
  u.hp-=12;u.energy=4;u.name=u.nickname='Mochi';u.luminous=true;u.status.attackUp=3
  other.hp=4;other.energy=1;other.status.defenseUp=2
  b.units[2].at=1
  const t=where(b,other),initial=structuredClone(b)
  const p=preview(b,u,T,t)
  assert.deepEqual(b,initial)
  if(target===132){
   assert.equal(p,undefined)
   assert.equal(act(b,T,t.i),false)
   assert.deepEqual(b,initial)
   continue
  }
  assert.equal(needsWarning(p),false)
  assert.deepEqual(p.rows.find(r=>r.copied).form,{id:target,...base(other)})
  assert.equal(p.rows.find(r=>r.source).uid,other.uid)
  const original=structuredClone(snapshot(u)),kit=structuredClone(base(u)),expected=structuredClone(base(other)),dest=projectedTurn(b,T,t)
  assert.equal(dest.units[0].at,p.turn.ticks)
  assert.equal(dest.units[0].at,speedDelay(dest,dest.units[0]))
  assert.deepEqual(b,initial)
  assert.ok(act(b,T,t.i))
  assert.deepEqual(snapshot(u),original)
  assert.equal(u.energy,2)
  assert.equal(u.at,p.turn.ticks)
  assert.equal(b.actions,1)
  assert.equal(u.transformed,target)
  assert.equal(modelId(u),target)
  assert.equal(floatsAtRest(u),floatsAtRest(other))
  assert.deepEqual(fieldSetup(u),{...fieldSetup(other),shiny:true})
  assert.deepEqual(base(u),expected)
  assert.deepEqual(u.original,kit)
  assert.notEqual(u.types,other.types)
  assert.notEqual(u.moves,other.moves)
  assert.deepEqual(u.status,{attackUp:2})
  assert.ok(b.events.some(e=>e.type==='transform'&&e.id===target&&e.uid===u.uid))
  const data=saved(b)
  assert.ok(validSave(data),[id,target,ally])
  assert.deepEqual(restoreSave(json(data)),data)
  invariant(b)
  other.moves[0]='Tackle';other.types[0]='Dark';other.speed=1;other.hp=0
  assert.deepEqual(base(u),expected)
  revert(u)
  assert.deepEqual(base(u),kit)
  assert.deepEqual(snapshot(u),original)
  assert.equal(u.energy,2)
  count++
 }
 assert.equal(count,600)
})

test('Direct aim, quick targets, position comparison and opponent cards obey distance, line of sight and exclusions',()=>{
 const {b,u,g,v,w,observer}=field({team:[132,95,84],enemy:[25,1,35],fieldLimit:2})
 w.i=52;w.status.veil=1
 assert.ok(!targets(b,u,T).includes(where(b,u)))
 assert.ok(!validTarget(b,u,T,b.tiles[0]))
 assert.ok(validTarget(b,u,T,b.tiles[47],where(b,u),false))
 assert.ok(!canCopy(u,observer))
 assert.ok(!validTarget(b,u,T,where(b,w)))
 assert.deepEqual([...targetPoints(b,u,T).keys()],[g.uid,v.uid])
 const positions=planPositions(b,T)
 assert.ok(positions.byUnit.has(g.uid)&&positions.byUnit.has(v.uid))
 assert.ok(!positions.byUnit.has(u.uid)&&!positions.byUnit.has(observer.uid))
 assert.equal(compareOpponent(b,v).rows[0].aim,v.i)
 assert.equal(compareOpponent(b,v).rows[0].hit.source,true)
 w.i=50
 assert.ok(validTarget(b,u,T,where(b,w)))
 w.i=52;delete w.status.veil;v.i=37
 assert.ok(validTarget(b,u,T,where(b,w)))
 b.tiles[50].prop='tree'
 assert.ok(!validTarget(b,u,T,where(b,w)))
 b.tiles[50].prop=''
 for(const invalid of [{hp:0},{reserve:true},{left:true},{wisp:true},{id:132},{original:{moves:['Transform']}},{moves:['Transform']}]){
  const copy=structuredClone(b),pick=Object.assign(unit(copy,v.uid),invalid)
  const first=structuredClone(copy)
  assert.equal(preview(copy,active(copy),T,where(copy,pick)),undefined)
  assert.equal(act(copy,T,pick.i),false)
  assert.deepEqual(copy,first)
 }
 u.energy=1
 assert.equal(act(b,T,g.i),false)
 u.energy=2
 assert.equal(act(b,T,g.i),true)
 assert.equal(u.energy,0)
})

test('No time limit, no chain copies and no copied boss rights, status, HP, EP, gear or trainer progress',()=>{
 const {b,u,v,g}=field({team:[132,151,7],enemy:[151,150],level:20,fieldLimit:2,objective:'boss'})
 v.status={shell:3,guard:1};v.phase=2;v.energy=0
 u.held='Fang bead';u.attack+=4;v.held='Dawn ribbon';v.speed+=10
 const old=snapshot(u),stats=base(u),target=derive({...v,held:u.held})
 assert.ok(act(b,T,v.i))
 assert.deepEqual(snapshot(u),old)
 assert.equal(u.passive,'Mender')
 assert.equal(u.speed,target.speed)
 assert.equal(u.attack,target.attack)
 assert.equal(u.boss,false)
 assert.equal(u.phase,undefined)
 assert.deepEqual(u.status,{})
 assert.ok(!validTarget(b,u,T,where(b,v)))
 assert.ok(!validTarget(b,g,T,where(b,u)))
 assert.ok(!affordable(u,T))
 assert.ok(!act(b,T,u.i))
 for(let n=0;n<7;n++){
  controlled(b,u)
  assert.ok(wait(b,false))
  assert.equal(u.transformed,151)
  assert.equal(u.copy,undefined)
 }
 controlled(b,u)
 const savedBefore=json(b),bench=b.units[2]
 const previewed=projectSwitch(b,bench.uid)
 assert.deepEqual(base(unit(previewed,u.uid)),stats)
 assert.deepEqual(json(b),savedBefore)
 assert.ok(switchPokemon(b,bench.uid))
 assert.equal(u.reserve,true)
 assert.deepEqual(base(u),stats)
 assert.equal(modelId(u),132)
 assert.equal(u.original,undefined)
 controlled(b,bench)
 assert.ok(switchPokemon(b,u.uid))
 assert.deepEqual(u.moves,['Transform'])
 controlled(b,u)
 assert.ok(act(b,T,g.i))
 assert.equal(u.transformed,151)
})

test('An ally can grant actual flight and a new move set. A later faint and Revive restore the exact owner',()=>{
 const {b,u,g,v}=field({team:[151,6,35],enemy:[9,3]})
 u.moves=['Transform','Blast Burn','Thunderbolt','False Swipe']
 u.status.burn=4
 const original=base(u)
 const hp=u.hp
 assert.ok(act(b,T,g.i))
 assert.equal(u.status.burn,3)
 assert.equal(u.hp,hp)
 assert.deepEqual(u.types,['Fire','Flying'])
 assert.equal(u.mode,'fly')
 assert.ok(skyborn(u))
 assert.equal(u.passive,'Blaze')
 assert.equal(effectiveness(moves.Earthquake,u),0)
 controlled(b,u)
 assert.equal(act(b,moves.Thunderbolt,v.i),false)
 const expected=forecast(b,u,moves.Flamethrower,v).power,prior=v.hp
 assert.ok(expected>0)
 assert.ok(act(b,moves.Flamethrower,v.i))
 assert.equal(prior-v.hp,expected)
 controlled(b,v)
 u.hp=1;v.energy=v.cap;v.moves=['Tackle']
 assert.ok(act(b,moves.Tackle,u.i))
 assert.equal(u.hp,0)
 assert.equal(u.transformed,undefined)
 assert.deepEqual(base(u),original)
 assert.equal(modelId(u),151)
 controlled(b,g)
 assert.ok(act(b,itemMove('Revive'),u.i))
 assert.ok(u.hp>0)
 assert.deepEqual(base(u),original)
})

test('Copied attacks keep their charge and recharge turns after the source is recalled, even across a save',()=>{
 for(const id of [132,151])for(const k of ['Solar Beam','Blast Burn']){
  const {b,u,g,v}=field({team:[id,6,7],enemy:[143,35],level:30,fieldLimit:2})
  const home=base(u),bench=b.units[2],m=moves[k]
  g.moves=['Solar Beam','Blast Burn','Slash','Flamethrower']
  assert.ok(act(b,T,g.i))
  controlled(b,g)
  assert.ok(switchPokemon(b,bench.uid))
  assert.ok(g.reserve)
  assert.equal(u.transformed,6)
  controlled(b,u)
  u.energy=u.cap
  const p=preview(b,u,m,where(b,v))
  const hp=p.rows.find(r=>r.uid===v.uid).hp
  assert.ok(act(b,m,v.i))
  if(m.delay){
   assert.equal(b.casts[0].uid,u.uid)
   assert.equal(b.casts[0].name,k)
   assert.equal(v.hp,v.max)
  }else{
   assert.equal(u.status.recharge,1)
   assert.equal(v.hp,hp)
  }
  const data=saved(b)
  assert.ok(validSave(data))
  const resume=restoreSave(data).b,copy=unit(resume,u.uid)
  assert.equal(copy.transformed,6)
  assert.equal(unit(resume,v.uid).hp,m.delay?v.max:hp)
  const locked=structuredClone(resume)
  locked.cur=copy.uid
  assert.ok(!switchPokemon(locked,g.uid))
  for(let n=0;n<40&&active(resume)!==copy;n++)assert.ok(wait(resume,false))
  assert.equal(active(resume),copy)
  // Blast Burn's Scorch and the adjacent Mender both tick before recovery.
  if(m.delay)assert.equal(unit(resume,v.uid).hp,hp)
  else assert.equal(resume.log.filter(s=>s===copy.name+' is recharging.').length,1)
  assert.equal(copy.transformed,6)
  assert.equal(copy.status.recharge,undefined)
  assert.equal(resume.casts.length,0)
  assert.ok(switchPokemon(resume,g.uid))
  assert.deepEqual(base(copy),home)
 }
})

test('Only a field with no copyable form unlocks neutral Struggle and recoil. Both trainers can finish a mirror duel',()=>{
 const {b,u,v}=field({team:[132],enemy:[132]})
 u.energy=0
 assert.deepEqual(actions(u,b),[struggle])
 assert.equal(affordable(u,struggle),true)
 assert.equal(effectiveness(struggle,{...v,types:['Ghost']}),1)
 assert.equal(transform(u,v),false)
 assert.equal(formNameOf(u),'')
 const before=json(b),after=projectImpact(b,u,struggle,where(b,v))
 const p=preview(b,u,struggle,where(b,v))
 assert.equal(p.rows.find(r=>r.uid===u.uid)?.recoil,true,'Struggle must show recoil on the user')
 assert.deepEqual(p.risks,[])
 assert.ok(!needsWarning(p))
 const weak=structuredClone(b)
 weak.units[0].hp=1
 assert.ok(needsWarning(preview(weak,active(weak),struggle,weak.tiles[v.i])))
 assert.deepEqual(json(b),before)
 assert.equal(after.units[0].hp,u.max-Math.ceil(u.max/4))
 assert.ok(after.units[1].hp<v.hp)
 assert.ok(act(b,struggle,v.i))
 assert.equal(u.hp,after.units[0].hp)
 assert.equal(v.hp,after.units[1].hp)
 assert.deepEqual(u.moves,['Transform'])
 const far=field({team:[132],enemy:[6]})
 far.u.i=0;far.u.turns=2;far.v.i=87
 assert.ok(!validTarget(far.b,far.u,T,where(far.b,far.v)))
 assert.deepEqual(actions(far.u,far.b),[T])
 assert.ok(!act(far.b,struggle,far.v.i))
 for(let i=0;i<10&&!far.u.original&&!far.b.end;i++){
  const a=plan(far.b)
  if(!i)assert.notEqual(a.i,far.u.i)
  assert.notEqual(a.m?.name,'Struggle')
  auto(far.b,a)
 }
 assert.equal(far.u.transformed,6)
 for(const difficulty of ['Relaxed','Standard','Expert']){
  const rules=setup('skirmish',difficulty,0)
  rules.teams=[[132],[132]]
  const duel=customBattle(rules)
  let hits=0
  for(let i=0;i<30&&!duel.end;i++){
   invariant(duel)
   const a=plan(duel)
   if(a.m){assert.equal(a.m.name,'Struggle');hits++}
   auto(duel,a)
  }
  assert.ok(duel.end&&duel.round<49&&hits>=2)
  assert.ok(duel.units.some(w=>!w.hp))
 }
})

test('Resisted drain and Regrowth mirrors finish before nightfall without using any Bag items',()=>{
 for(const [foe,weather,side] of [[44,'Clear',0],[44,'Snow',0],[44,'Thunder',0],[2,'Snow',1],[79,'Snow',1]]){
  const rules=setup('skirmish','Standard',0)
  rules.teams=side?[[foe],[132]]:[[132],[foe]]
  rules.weather=weather
  const b=customBattle(rules),bag={...b.bag}
  let climbed=false,copied=false
  for(let i=0;i<160&&!b.end;i++){
   const a=plan(b),u=active(b)
   if(u.transformed===foe)copied=true
   if(!u.side&&b.tiles[a.i].h>1)climbed=true
   assert.ok(!a.m?.item)
   auto(b,a)
  }
  assert.ok(copied&&b.end&&b.round<48,[foe,weather,b.reason])
  if(weather==='Clear'){
   assert.equal(b.end,'win')
   assert.ok(climbed)
  }
  assert.deepEqual(b.bag,bag)
 }
})

test('Both trainers can pick the allied counter instead of mirroring a resistant opponent. Limber is only the base Ability',()=>{
 for(const difficulty of ['Relaxed','Standard','Expert'])for(const side of [0,1]){
  const {b,u,g,v,w}=field({team:side?[6]:[132,9],enemy:side?[132,9]:[6],difficulty})
  const user=side?v:u,ally=side?w:g
  controlled(b,user)
  assert.equal(innateBlock(user,'stun'),'Limber')
  const a=plan(b)
  assert.equal(a.m.name,'Transform')
  assert.equal(a.target,ally.i)
  auto(b,a)
  assert.equal(formNameOf(user),'Blastoise')
  assert.equal(user.passive,ally.passive)
  assert.ok(!innateBlock(user,'stun'))
  assert.ok(!affordable(user,T))
  revert(user)
  assert.equal(innateBlock(user,'stun'),'Limber')
 }
})

test('Catching a disguised wild Ditto uses actual species, ball bonus, personality and shiny flag on return or victory',()=>{
 for(const leave of [false,true])for(const shiny of [false,true]){
  const c=newCampaign(123);c.order=[2,0,1,3];c.bag['Ultra Ball']=2
  const q=expedition(c);q.enemy=[132,4]
  const ctx={expedition:q},b=encounter(c,ctx)
  const u=b.units[0],v=b.units.find(v=>v.id===132)
  if(!leave)b.units.at(-1).hp=0
  v.luminous=shiny
  for(const [unit,i] of [[u,48],[v,49]]){
   unit.i=i
   Object.assign(b.tiles[i],{prop:'',kind:'grass',h:1,burn:0,cloud:0})
  }
  controlled(b,v)
  assert.ok(act(b,T,u.i))
  assert.equal(modelId(v),7)
  assert.deepEqual(v.types,['Water'])
  assert.equal(ballBonus(b,v,'Net Ball'),0)
  assert.ok(ballBonus(b,u,'Net Ball')>0)
  assert.ok(validSave({version:2,c,b,ctx,home:false}))
  controlled(b,u);v.hp=1;b.seed=0
  assert.ok(act(b,itemMove('Ultra Ball'),v.i))
  assert.deepEqual(b.captured,[v.uid])
  assert.equal(v.transformed,undefined)
  assert.equal(v.original,undefined)
  assert.equal(modelId(v),132)
  if(leave){
   controlled(b,u)
   assert.ok(leaveWild(c,b,ctx))
  }else{
   assert.equal(b.end,'win')
   assert.deepEqual(settle(c,b,ctx).names,[shiny?'✦ Ditto':'Ditto'])
  }
  const caught=c.box.at(-1)
  assert.equal(caught.id,132)
  assert.equal(caught.luminous,shiny)
  assert.equal(caught.met.ball,'Ultra Ball')
  assert.deepEqual(caught.iv,v.iv)
  assert.equal(caught.nature,v.nature)
  assert.deepEqual(caught.moves,['Transform'])
  assert.ok(c.caught.includes(132))
  assert.ok(validSave({version:2,c,b,ctx,home:false}))
 }
})

test('The trail scouting bonus uses the deployed owner’s Speed even while transformed',()=>{
 const trail=ids.find(id=>inHabitat(id,0)&&id!==101)
 for(const fast of [false,true]){
  const c=newCampaign(),{b,u,v}=field({team:[132],enemy:[101]})
  u.speed=fast?130:90;v.speed=fast?90:130
  assert.ok(act(b,T,v.i))
  assert.equal(u.speed,v.speed)
  resolveTrail(c,b,{region:0,enemy:[101],trail},[])
  assert.equal(c.clues[trail],fast?2:1)
 }
})

test('Older party, active and suspended Ditto sets migrate once. Existing timed copies finish without guessing a model',()=>{
 const c=newCampaign(123),old=['Transform','Vault','Fortify','Transpose']
 const mon=createMon(132,30)
 Object.assign(mon,{moves:old.slice(),legacy:['Drive'],nickname:'Jelly',luminous:true,held:'Dawn ribbon'})
 c.box.push(mon);c.caught.push(132);c.seen.push(132)
 const rules=setup('skirmish')
 rules.teams=[[132,6],[151,9]];rules.custom['0-0']=mon
 const d=saved(customBattle(rules),c)
 d.ctx={kind:'skirmish',rules:json(rules)}
 const {b,u,g}=field({team:[132,6,1],enemy:[151,9]})
 d.b.units[0].passive='Adapt';d.b.units[0].copy=0
 u.original={types:u.types,moves:old}
 u.passive='Adapt';u.copy=2;u.types=g.types.slice();u.moves=g.moves.slice()
 d.resume={b:json(b),ctx:{main:1,read:true}}
 assert.ok(validSave(d))
 const loaded=restoreSave(json(d))
 assert.ok(validSave(loaded))
 assert.deepEqual(restoreSave(json(loaded)),loaded)
 for(const m of [loaded.c.box.at(-1),loaded.b.units[0],loaded.ctx.rules.custom['0-0']]){
  assert.deepEqual(m.moves,['Transform'])
  assert.equal(m.legacy,undefined)
  assert.equal(m.nickname,'Jelly')
  assert.ok(m.luminous)
  assert.equal(m.held,'Dawn ribbon')
 }
 const actor=loaded.b.units[0]
 assert.equal(actor.passive,'Limber')
 assert.ok(transform(actor,loaded.b.units[1]))
 assert.equal(actor.copy,undefined)
 assert.ok(validSave(loaded))
 const resume=loaded.resume.b,legacy=resume.units[0]
 assert.deepEqual(legacy.moves,g.moves)
 assert.equal(legacy.copy,2)
 assert.equal(modelId(legacy),132)
 for(const n of [1,0]){
  controlled(resume,legacy)
  assert.ok(wait(resume,false))
  assert.equal(legacy.copy??0,n)
  assert.deepEqual(legacy.moves,n?g.moves:['Transform'])
 }
 assert.equal(legacy.passive,'Limber')
 assert.deepEqual(legacy.types,['Normal'])
 assert.equal(legacy.original,undefined)
 assert.ok(validSave(loaded))
})

test('A field disguise cannot grant locked meshes, corrupt a save or leak into the PC',()=>{
 const {b,u,g}=field({team:[132,6,7],enemy:[9]})
 assert.ok(act(b,T,g.i))
 const d=saved(b)
 assert.ok(validSave(d))
 for(const change of [
  m=>m.transformed=2511,m=>m.transformed=132,m=>m.transformed=151,m=>m.original=undefined,
  m=>m.original.speed=0,m=>m.original.mode='fly',m=>m.original.hp=100,m=>m.original.types=['Bug'],
  m=>m.original.moves=['Struggle'],m=>m.original.moves=['Transform','Transform'],
  m=>m.moves=['Struggle'],m=>m.copy=1,m=>m.passive='Limber',m=>m.transformed=undefined,
  m=>m.hp=0,m=>m.original.attack=-2,m=>m.original.spDefense=1.5,
 ]){
  const invalid=json(d)
  change(invalid.b.units[0])
  assert.equal(validSave(invalid),false,String(change))
  assert.equal(restoreSave(invalid),null,String(change))
 }
 assert.equal(modelId({...u,transformed:2511}),132)
 for(const transient of [{original:u.original},{transformed:6},{copy:1}]){
  const invalid=json(d)
  Object.assign(invalid.c.box[0],transient)
  assert.equal(restoreSave(invalid),null)
 }
})
