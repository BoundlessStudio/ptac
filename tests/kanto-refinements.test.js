import test from 'node:test'
import assert from 'node:assert/strict'
import {fresh,viridian,save,verify,visit,clear,eight,helper} from './kanto-path.mjs'
import {contextOf,catalogByKey} from '../src/story.js'
import {pendingChoice,unmet} from '../src/kanto/progress.js'
import {trailTo} from '../src/kanto/travel.js'
import {landmarks,localPool} from '../src/kanto/atlas.js'
import {price,heal,encounter,expedition,settle,leaveWild,claimPartner} from '../src/campaign.js'
import {adviceFor} from '../src/kanto/advice.js'
import {restoreSave} from '../src/saves.js'
import {forSale,trade,sellPrice} from '../src/mart.js'
import {items,balls} from '../src/rules.js'
import {active,unit,itemMove,act,validTarget,captureOdds,catchGuide,ballChoices,switchPlan,reserves} from '../src/combat.js'
import {auto} from '../src/ai.js'
import {follow} from './kanto-guide.mjs'

test('Both fossil and Dojo choices use the current Badge tier, including after a reload and when the alternative is requested',()=>{
 for(let n=0;n<=8;n++){
  const c=viridian()
  if(n===8)eight(c,{check:false})
  else{
   for(let i=0;i<n;i++)for(const s of ['coach','gym'])clear(c,s+i,{check:false})
   clear(c,'fossils',{check:false})
  }
  for(const s of ['pewter0','pewter1','pewter2'])clear(c,s,{check:false})
  for(const [a,z] of [['fossilLab','fossilB'],['spar','spar2']])for(const id of catalogByKey[a].pick){
   const trial=structuredClone(c)
   const {q}=clear(trial,a,{hold:true})
   const d=restoreSave(JSON.parse(JSON.stringify(save(trial)))).c
   const target=n===8?50:5+n*5
   assert.equal(q.level,target)
   assert.equal(pendingChoice(d).key,a)
   assert.equal(claimPartner(d,a,id),true)
   assert.equal(claimPartner(d,a,id),false)
   const chosen=d.box.at(-1)
   assert.deepEqual([chosen.id,chosen.level,chosen.met.level],[id,target,target])
   if(z==='spar2'&&n<3){assert.match(unmet(d,catalogByKey[z]),/3 Badges/);continue}
   clear(d,z)
   const next=d.box.at(-1)
   assert.equal(next.id,q.pick.find(k=>k!==id))
   assert.equal(next.level,target)
   assert.equal(next.met.level,target)
   verify(d)
  }
 }
})
test('Resting repeatedly cannot mint cash. A penniless solo trainer can still recover from a blackout and catch a Pokémon',()=>{
 for(const id of [1,4,7,25]){
  const c=viridian(id)
  for(const k of balls)if(c.bag[k])assert.ok(trade(c,k,false,c.bag[k]))
  const cash=c.coins
  for(let j=0;j<10;j++){
   assert.ok(heal(c))
   assert.equal(trade(c,'Poké Ball',false,1),undefined)
   assert.equal(c.coins,cash)
   assert.equal(expedition(c).emergency,undefined)
  }
  c.coins=0
  const trip=()=>{
   const ctx={expedition:expedition(c)},b=encounter(c,ctx)
   assert.equal(ctx.expedition.emergency,3)
   assert.equal(b.bag['Poké Ball'],3)
   verify(c,b,ctx)
   return {ctx,b}
  }
  const {ctx,b}=trip(),start=c.day
  b.end='loss';b.units.find(v=>!v.side).hp=0
  const lost=settle(c,b,ctx)
  assert.equal(lost.blackout,0)
  assert.equal(c.day,start+1)
  assert.equal(c.hour,7)
  assert.equal(c.box[0].condition,undefined)
  assert.equal(c.bag['Poké Ball'],0)
  verify(c,b,ctx)
  const retry=trip()
  retry.b.bag['Poké Ball']--
  retry.b.cur=retry.b.units.find(v=>!v.side).uid
  assert.ok(leaveWild(c,retry.b,retry.ctx))
  assert.equal(c.bag['Poké Ball'],0)
  assert.equal(trade(c,'Poké Ball',false,1),undefined)
  const last=trip()
  last.b.end='win';settle(c,last.b,last.ctx)
  assert.equal(c.bag['Poké Ball'],0)
  assert.ok(c.coins>=price(c,'Poké Ball'))
  assert.equal(expedition(c).emergency,undefined)
  c.coins=0;c.bag['Great Ball']=1
  assert.equal(expedition(c).emergency,undefined)
  c.bag['Great Ball']=0;c.bond.Research=3
  assert.equal(expedition(c).emergency,undefined)
  assert.equal(expedition(c).supplies,2)
 }
})
test('Celadon improves every price even after Viridian and all normal group discounts. Resale with bonuses always loses money',()=>{
 const c=viridian()
 for(const name of ['viridian0','viridian1','viridian2','celadon0','celadon1'])clear(c,name)
 const stock=Object.keys(items).filter(forSale)
 assert.equal(stock.length,69)
 const before=stock.map(k=>price(c,k))
 clear(c,'celadon2')
 assert.equal(c.badges.length,0)
 for(const [i,k] of stock.entries()){
  assert.ok(price(c,k)<before[i],k)
  assert.equal(price(c,k),Math.ceil(items[k][1]*70/100),k)
  assert.ok(price(c,k)*10>sellPrice(k)*10+(balls.includes(k)?sellPrice('Premier Ball'):0))
 }
 verify(c)
})
test('The meadow spawns one chosen Pokémon. In older paired saves, even a Master Ball cannot catch the other one',()=>{
 for(const pick of [19,69])for(const starter of [1,4,7,25]){
  const c=fresh(starter,43)
  clear(c,'duel');clear(c,'catch');c.grassPick=pick
  const ctx=contextOf(catalogByKey.catch2),b=encounter(c,ctx)
  assert.deepEqual(b.units.filter(v=>v.wild).map(v=>v.id),[pick])
  assert.match(b.desc,pick===19?/Rattata/:/Bellsprout/)
  verify(c,b,ctx)
  // Recreate the second, unmarked visitor stored in beta saves. Keep
  // its unique id and original tile through save and resume.
  const twin=encounter({...c,grassPick:pick===19?69:19},ctx)
  const visitor=unit(twin,twin.mark)
  Object.assign(visitor,{uid:++b.serial,index:1,i:18,den:18})
  b.units.push(visitor)
  const loaded=restoreSave(structuredClone(save(c,b,ctx)))
  assert.ok(loaded)
  while(active(b).side)auto(b)
  const u=active(b),chosen=unit(b,b.mark),other=b.units.find(v=>v.wild&&v!==chosen)
  assert.equal(chosen.id,pick)
  const m=itemMove('Master Ball')
  b.bag[m.name]=1
  const original=other.i
  other.i=u.i+1
  assert.equal(captureOdds(b,u,other,m),0)
  assert.equal(catchGuide(b,u,other,m),undefined)
  assert.deepEqual(ballChoices(b,u,other),[])
  assert.ok(!validTarget(b,u,m,b.tiles[other.i]))
  const before=structuredClone(b)
  assert.equal(act(b,m,other.i),false)
  assert.deepEqual(b,before)
  other.i=original
  const invalid=structuredClone(b)
  invalid.captured.push(other.uid)
  assert.equal(restoreSave(save(c,invalid,ctx)),null)
  delete b.bag[m.name]
  for(let j=0;j<65&&!b.end;j++)follow(b)
  assert.equal(b.end,'win')
  assert.deepEqual(b.captured,[chosen.uid])
  settle(c,b,ctx)
  assert.deepEqual(c.box.map(m=>m.id),[starter,16,pick])
  verify(c,b,ctx)
 }
})
test('Oak recommends a recall only on the player’s turn with a legal switch, a conscious reserve and no movement, charge or recharge',()=>{
 const c=viridian()
 for(const id of [16,19])helper(c,id)
 const b=encounter(c,{expedition:expedition(c)})
 const actor=b.units.find(u=>!u.side&&!u.reserve)
 b.cur=actor.uid
 actor.energy=0
 const sub=reserves(b,actor)[0]
 assert.equal(switchPlan(b,actor,sub)?.reason,'')
 const advise=()=>adviceFor(c,'Tactics',{b,actor}).text
 assert.match(advise(),/Recall /)
 for(const [o,k,value] of [[actor,'moved',true],[actor.status,'recharge',1],[b,'casts',[{uid:actor.uid}]],[b,'end','loss'],[b,'cur',sub.uid],[sub,'hp',0],[sub,'reserve',false]]){
  const old=o[k];o[k]=value
  assert.doesNotMatch(advise(),/Recall /,k)
  o[k]=old
 }
})
test('Hidden Grove is a permanent two-way shortcut after Cut, including after a reload',()=>{
 const c=viridian()
 for(const key of ['west','riverside','ship'])clear(c,key)
 visit(c,'celadon')
 assert.ok(trailTo(c,'r3').steps.length>2)
 visit(c,'grove',true)
 visit(c,'r3',true)
 const d=restoreSave(save(c)).c
 assert.deepEqual(trailTo(d,'celadon').steps,['grove','celadon'])
 visit(d,'celadon')
 assert.deepEqual(trailTo(d,'r3').steps,['grove','r3'])
 assert.equal(d.opened.filter(k=>k==='grove').length,1)
})
test('Every species named in the design’s habitat examples is a native of its promised location',()=>{
 const expected={r1:[16,19,69],forest:[10,13,25],moon:[41,74,35,46],diglett:[50,51],rock:[95,66,74],tower:[92,93,104],safari:[128,113,115,123,127],plant:[81,100,125],seafoam:[86,90,124],mansion:[109,88,126],victory:[67,95,42]}
 for(const [stop,ids] of Object.entries(expected))for(const id of ids)assert.ok(localPool(landmarks[stop]).includes(id),stop+' #'+id)
})
