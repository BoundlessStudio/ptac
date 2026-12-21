import {habitats,huntParty,postgame} from './kanto-fixtures.mjs'
import {save as fileFor,visit,clear} from './kanto-path.mjs'
import {localPool} from '../src/kanto/atlas.js'
import {contextOf} from '../src/story.js'
import {missionSeed} from '../src/campaign.js'
import {mixSeed} from '../src/wild-odds.js'
import test from 'node:test'
import assert from 'node:assert/strict'
import {newCampaign,encounter,expedition,openField,roamer,travel,advance,settle,healAtCentre,register} from '../src/campaign.js'
import {act,battle,captureOdds,catchGuide,forecast,itemMove,unit,where} from '../src/combat.js'
import {createMon,ids,species,wildMon} from '../src/roster.js'
import {populations,requests,storyline} from '../src/story.js'
import {sanctuaries} from '../src/collection.js'
import {natures,rng} from '../src/rules.js'
import {rareSlotChance,shinyDenominator,rollShiny} from '../src/wild-odds.js'
import {restoreSave,validSave} from '../src/saves.js'

const copy=d=>JSON.parse(JSON.stringify(d))
const group=b=>b.units.filter(v=>v.wild)
const marked=b=>unit(b,b.mark)
const encounterAt=(c,q=expedition(c))=>encounter(c,{expedition:q})

test('Each new trainer starts with fresh entropy. Explicit seeds, including zero, can replay a campaign',t=>{
 const values=[0,4294967295,123,0x80000000]
 t.mock.method(globalThis.crypto,'getRandomValues',arr=>arr.fill(values.shift()))
 for(const n of [...values]){
  const c=newCampaign()
  assert.equal(c.seed,n)
  assert.deepEqual(c,newCampaign(n))
  assert.deepEqual(openField(c),openField(newCampaign(n)))
 }
 assert.equal(values.length,0)
 assert.notEqual(openField(newCampaign(0)).seed,openField(newCampaign(1)).seed)
})

test('Every eligible Pokémon gets one draw and only the Charm grants a second draw',()=>{
 assert.equal(shinyDenominator(19),512)
 assert.equal(shinyDenominator(133),512,'Rare species alone do not get a boost')
 assert.equal(shinyDenominator(19,true),256)
 assert.equal(shinyDenominator(19,false,true),64)
 assert.equal(shinyDenominator(19,true,true),64)
 for(const id of [144,145,146,150,151])assert.equal(shinyDenominator(id,true,true),4096)
 for(const d of [512,256,64,4096]){
  const threshold=1/d
  let ordinary=0,bonus=0
  const miss=()=>{ordinary++;return threshold}
  const hit=()=>{bonus++;return threshold-1/4294967296}
  assert.equal(rollShiny(d,miss),false)
  assert.equal(ordinary,1)
  assert.equal(rollShiny(d,miss,hit),true)
  assert.deepEqual([ordinary,bonus],[2,1])
  assert.equal(rollShiny(d,hit),true)
  assert.equal(rollShiny(d,()=>0,miss),true)
  assert.equal(ordinary,3)
 }
})

test('Rare trails boost the leader only. An explicitly featured event species gets its own rate',()=>{
 for(const [seed,extra] of [[594,{rare:true}],[11,{eventSpecies:48}]]){
  const c=huntParty(seed),q=expedition(c)
  assert.equal(q.rare,false);assert.ok(!('shiny' in q))
  const a=encounterAt(c,q),b=encounterAt(c,{...q,...extra})
  assert.ok(!marked(a).luminous&&marked(b).luminous)
  assert.equal(a.seed,b.seed)
  assert.deepEqual(group(b),group(a).map((m,i)=>i?m:{...m,luminous:true}))
  if(extra.eventSpecies){
   const file=fileFor(c,b,{expedition:{...q,...extra}})
   assert.ok(validSave(file))
   file.ctx.expedition.eventSpecies=133
   assert.equal(validSave(file),false)
  }
 }
 const c=huntParty(87),q=expedition(c)
 const base=encounterAt(c,q),charmed=encounterAt({...c,caught:ids,seen:ids},q)
 assert.ok(group(base).every(v=>!v.luminous))
 assert.ok(group(charmed).some(v=>v.uid!==charmed.mark&&v.luminous))
 assert.equal(charmed.seed,base.seed)
 assert.deepEqual(group(charmed).map(v=>({...v,luminous:false})),group(base))
})

test('The five guardians roll their palette only on recruitment and retain their nature and IVs on reload',()=>{
 const prepared=postgame()
 for(const key of ['warden','notebook','casefile','pallet0','pallet1','pallet2','research','trace'])clear(prepared,key)
 for(const id of [144,145,146,150,151]){
  const [earlier,q]=sanctuaries(id),c=structuredClone(prepared),ctx=contextOf(q)
  clear(c,earlier.key)
  visit(c,q.place)
  for(c.seed=0;c.seed<100000;c.seed++)if(rng(mixSeed(missionSeed(c,ctx,q)^0x27d4eb2f))()<1/4096)break
  const b=encounter(c,ctx),v=marked(b)
  assert.ok(v.boss&&!v.wild&&b.firstEdict===earlier.edict)
  assert.ok(b.units.every(m=>!m.luminous))
  assert.equal(v.id,q.enemy[0])
  const retry=encounter({...c,caught:[...c.caught,v.id]},ctx)
  assert.equal(marked(retry).luminous,false,'A previously recruited guardian is not collectible again')
  b.end='win';b.reason='Guardian defeated'
  const reward=settle(c,b,ctx)
  assert.equal(reward.guardian,v.name)
  assert.equal(v.luminous,false)
  const save=restoreSave(copy(fileFor(c,b,ctx)))
  assert.ok(save)
  const caught=save.c.box.at(-1)
  assert.ok(caught.luminous&&caught.met.guardian)
  assert.equal(caught.id,v.id)
  assert.equal(caught.nature,v.nature)
  assert.deepEqual(caught.iv,v.iv)
  const before=copy(save.c)
  settle(save.c,save.b,save.ctx)
  assert.deepEqual(save.c,before)
 }
})

test('A wild nature can have every possible six-IV combination exactly once',()=>{
 const distinct=new Set(),count=4096*natures.length
 for(let i=0;i<count;i++){
  const m=wildMon(25,5,i/count)
  assert.equal(m.iv.length,6)
  assert.ok(natures.includes(m.nature)&&m.iv.every(n=>Number.isInteger(n)&&n>=0&&n<=3))
  distinct.add(m.nature+m.iv.join(''))
 }
 assert.equal(distinct.size,count)
})

test('Time of day and missing entries affect species within a rarity band. Tracking still guarantees the target',()=>{
 for(const p of habitats){
  const c=huntParty(24680,p.id,true),list=localPool(p),region=p.region
  const locals=list.filter(id=>species[id].rarity===2)
  const wanderers=new Set()
  for(let t=0;t<locals.length;t++){
   c.day=1+Math.floor(t/6);c.hour=(t%6)*4
   wanderers.add(roamer(c))
  }
  assert.deepEqual(wanderers,new Set(locals))
  for(const count of [2,3])assert.ok(Math.abs(1-(1-rareSlotChance(region,count))**count-(.09+.03*region))<1e-10)
  for(let i=0;i<128;i++){
   advance(c,2)
   const first=expedition(c),complete=expedition({...c,caught:ids,hour:3})
   const tiers=q=>q.enemy.map(id=>species[id].rarity===2)
   assert.deepEqual(tiers(first),tiers(complete))
   assert.equal(first.rare,complete.rare)
   const id=locals.find(n=>!first.enemy.includes(n))||locals[0]
   const target=expedition({...c,trail:id,clues:{[id]:2}})
   assert.ok(target.enemy.includes(id))
   assert.equal(target.enemy.length,first.enemy.length)
   if(first.rare)assert.equal(target.enemy[0],roamer(c))
  }
 }
})

test('Walking onto a rare trail and reopening the expedition show the same rare visitor',()=>{
 const c=huntParty(1234,'viridian')
 const result=new Set()
 for(let i=0;i<80;i++){
  const where=i%2?'viridian':'r1'
  assert.ok(travel(c,where))
  const q=expedition(c),ambush=q.rare
  assert.equal(c.place,where)
  result.add(ambush)
  if(ambush)assert.equal(q.enemy[0],roamer(c))
  healAtCentre(c)
  assert.deepEqual(expedition(c),q)
 }
 assert.equal(result.size,2)
 c.box.push(createMon(16))
 assert.equal(travel(c,'pallet','fly'),false,'A bird alone does not grant flight')
})

test('Campaign catch rolls are independent of the four level offsets and survive reloads and previews',()=>{
 const c=huntParty(0)
 const buckets=Array.from({length:4},()=>new Set())
 for(let i=0;i<128;i++){
  const q=expedition(c,{level:8}),b=encounterAt(c,q),v=marked(b)
  buckets[v.level-7].add(Math.floor(rng(b.seed)()*4))
  advance(c,2)
 }
 for(const bin of buckets)assert.equal(bin.size,4)
 const game=huntParty(483)
 const ctx={expedition:expedition(game)},b=encounter(game,ctx)
 const file=fileFor(game,b,ctx)
 const target=marked(b)
 target.i=b.units[0].i+1;target.hp=1
 Object.assign(b.tiles[target.i],{prop:'',kind:'grass',h:b.tiles[b.units[0].i].h})
 const saved=copy(file)
 const throwBall=({b})=>{
  const u=unit(b,1),v=marked(b),m=itemMove('Ultra Ball')
  const seed=b.seed,estimate=captureOdds(b,u,v,m)
  assert.equal(forecast(b,u,m,v).chance,estimate)
  assert.equal(catchGuide(b,u,v,m).chance,estimate)
  assert.equal(b.seed,seed)
  assert.ok(act(b,m,v.i))
  return [v.captured,b.seed,b.bag[m.name]]
 }
 assert.deepEqual(throwBall(file),throwBall(restoreSave(copy(saved))))
 assert.ok(file.b.captured.length)
})

test('Species with the same rarity can have different odds. Kanto odds and shiny partners persist while older battles are rejected',()=>{
 const c=huntParty(401),ctx={expedition:expedition(c)},b=encounter(c,ctx)
 const v=marked(b),u=b.units[0],m=itemMove('Poké Ball')
 assert.ok(v.luminous)
 c.box.push(createMon(10,9,15,true));register(c,10)
 const save=fileFor(c,b,ctx)
 const old=copy(save)
 delete old.b.catchEdition
 old.ctx.expedition.shiny=true
 assert.equal(restoreSave(copy(old)),null)
 const loaded=restoreSave(copy(save))
 assert.deepEqual(loaded,save)
 assert.ok(marked(loaded.b).luminous&&loaded.c.box.at(-1).luminous)
 const corrupt=copy(save);corrupt.b.catchEdition=2
 assert.ok(!validSave(corrupt))
 for(const field of [b,loaded.b]){
  field.weather='Clear'
  Object.assign(where(field,marked(field)),{kind:'grass',burn:0,cloud:0})
 }
 const chance=(battle,id)=>captureOdds(battle,u,{...v,id,luminous:false},m)
 assert.equal(species[10].rarity,species[25].rarity)
 assert.deepEqual([10,25].map(id=>chance(loaded.b,id)),[22,16])
 assert.deepEqual([10,25].map(id=>chance(b,id)),[22,16])
 assert.equal(encounterAt(loaded.c).catchEdition,1)
})


test('A numeric wild opponent uses the same shiny threshold. A configured palette is never rerolled',()=>{
 const make=(enemy,seed,wild=true)=>marked(battle({team:[createMon(25)],enemy:[enemy],seed,wild}))
 // After the stat draw, seed 8 falls between 1/512 and the former 1.3%.
 assert.equal(make(10,8).luminous,false)
 assert.equal(make(10,19).luminous,true)
 assert.equal(make(144,19).luminous,false)
 assert.equal(make(10,19,false).luminous,false)
 assert.equal(make(createMon(10,5,10,true),8).luminous,true)
 assert.equal(make(createMon(10),19).luminous,false)
})

test('The 5% floor and 99% ceiling apply after all bonuses, including the one status bonus',()=>{
 const b=battle({team:[25],enemy:[133],wild:true,map:0,seed:483,weather:'Clear'}),v=marked(b),u=b.units[0]
 Object.assign(where(b,v),{kind:'grass',burn:0,cloud:0})
 const normal=itemMove('Poké Ball'),quick=itemMove('Quick Ball')
 assert.equal(captureOdds(b,u,v,normal),5)
 const g=catchGuide(b,u,v,quick)
 assert.equal(g.base,5)
 assert.equal(g.chance,36)
 assert.equal(g.species,22*species[133].catchRate/255)
 assert.equal(g.points,g.species+32)
 v.stages={speed:-1}
 assert.equal(captureOdds(b,u,v,quick),52)
 v.stages.speed=-6
 assert.equal(captureOdds(b,u,v,quick),52)
 v.status.sleep=1
 assert.equal(captureOdds(b,u,v,quick),52)
 v.hp=1;u.held='Catching Charm';b.weather='Rain'
 assert.equal(captureOdds(b,u,v,quick),99)
})


