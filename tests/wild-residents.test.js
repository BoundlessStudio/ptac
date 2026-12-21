// Use the release table as the expectation. Neither localPool() nor a
// generated expedition is allowed to decide which pairs get exercised.
import assert from 'node:assert/strict'
import test from 'node:test'
import {places,landmarks,localPool,locationsFor} from '../src/kanto/atlas.js'
import {availablePool,wildOpen,wildRequirement,wildTier} from '../src/kanto/populations.js'
import {habitatRoster} from '../src/kanto/world-ui.js'
import {trackable,trackingHere,pinTrail} from '../src/trails.js'
import {expedition,prepareExpedition,revealExpedition,opponentsFor,encounter,roamer,climate,night} from '../src/campaign.js'
import {species} from '../src/roster.js'
import {fieldParty,charmParty} from './kanto-fixtures.mjs'
import {save,visit} from './kanto-path.mjs'
import {restoreSave} from '../src/saves.js'
import {ids,dex} from './contract/reference.mjs'
import {stops,homes,wildIds,pairs,tiers,rare,caps,unlocked,group,individuals,keyFor,weather} from './wild-reference.mjs'

const base=fieldParty(47)
const phases=Array.from({length:10},(_,n)=>n)
const state=(p,phase)=>({...base,place:p.id,region:p.region,ending:phase===9,
 badges:Array.from({length:Math.min(8,phase)},(_,i)=>i)})
// Separate species eligibility from location access. The travel tests cover
// the route conditions (teachers, guides, honors and puzzles) independently.
const possible=(p,phase)=>p.id==='cave'?phase===9:['r23','victory'].includes(p.id)?phase>=8:true
test('The 2.1 atlas has exactly 634 ordinary wild pairs and 27 species with no random habitat',()=>{
 assert.deepEqual(places.map(p=>p.id).sort(),stops.map(p=>p.id).sort())
 for(const id of ids){
  const expected=stops.filter(p=>p.residents.includes(id)).map(p=>p.id)
  assert.deepEqual(locationsFor(id).map(p=>p.id).sort(),expected.sort(),'locations '+id)
  assert.equal(trackable(id),!!expected.length,'trackable '+id)
  assert.equal(wildTier(id),tiers[id],'tier '+id)
  assert.equal(species[id].rarity===2,rare.has(id),'rarity '+id)
  const c={...base}
  assert.equal(pinTrail(c,id),!!expected.length,'pin '+id)
  assert.equal(c.trail,expected.length?id:undefined)
 }
 assert.deepEqual(ids.filter(id=>!wildIds.includes(id)),
  [1,2,3,4,5,6,7,8,9,40,106,107,133,134,135,136,137,138,139,140,141,142,144,145,146,150,151])
})
for(const p of stops)test('Wild atlas · '+p.id+' · all species at every Badge count and Champion',()=>{
 const point=landmarks[p.id]
 assert.deepEqual([point.region,point.map,point.gate||''],[p.region,p.map,p.gate])
 assert.deepEqual(localPool(point),p.residents,p.id+' resident order')
 for(const phase of phases){
  const c=state(p,phase),available=unlocked(p,phase)
  assert.deepEqual(availablePool(c,point),available,'pool at stage '+phase)
  const rows=habitatRoster(c,point)
  assert.deepEqual(rows.map(r=>r.id),p.residents)
  for(const id of ids){
   const n=tiers[id],allowed=n<=phase
   assert.equal(wildOpen(c,id),allowed,'badge gate '+id+' at '+phase)
   assert.equal(trackingHere(c,id,p.region,p.id),available.includes(id),'tracking '+id+' at '+phase)
   const requirement=allowed?'':n===9?'Become Champion':n+' Badge'+(n===1?'':'s')
   assert.equal(wildRequirement(c,id),requirement,'requirement '+id)
   if(!p.residents.includes(id))continue
   assert.equal(rows.find(r=>r.id===id).lock,requirement,'visible lock '+id)
   if(!possible(p,phase))continue
   const pinned=expedition({...c,trail:id,clues:{[id]:2}})
   assert.equal(pinned.trail,allowed?id:undefined,'pin gate '+id+' at '+phase)
   assert.equal(pinned.enemy.includes(id),allowed,'clues may not bypass a lock '+id+' at '+phase)
  }
  if(!p.residents.length){
   assert.equal(expedition(c),undefined)
   assert.equal(prepareExpedition(c),undefined)
   assert.equal(c.hunt,undefined)
  }
 }
})

function checkMember(v,want,key){
 for(const field of ['id','level','iv','nature','luminous'])assert.deepEqual(v[field],want[field],key+' '+field)
 assert.ok(new Set(v.moves).size===v.moves.length&&v.moves.length>0&&v.moves.length<=4,key+' move count')
 for(const name of v.moves)assert.ok(dex[v.id].native.get(name)<=v.level,key+' illegal move '+name)
}
function draw(c,p,phase,audit){
 const key=p.id+' stage '+phase+' hour '+c.hour+' seed '+c.seed
 const plan=group(c,p,phase,audit.branches),q=expedition(c)
 assert.ok(q,key+' no outing')
 for(const k of ['place','map','region','weather','rare','level','enemy'])assert.deepEqual(q[k],plan[k],key+' '+k)
 assert.equal(roamer(c),plan.wanderer,key+' wandering lead')
 assert.equal(new Set(q.enemy).size,q.enemy.length,key+' duplicates')
 assert.equal(c.hunt,undefined,key+' read-only preview booked a hunt')
 const party=individuals(c,plan),ctx={expedition:q},lineup=opponentsFor(c,ctx)
 assert.equal(lineup.length,party.length)
 let newPair=false
 for(const [i,member] of party.entries()){
  checkMember(lineup[i],member,key)
  audit.pairs.add(p.id+'/'+member.id)
  if(!audit.found.has(member.id))newPair=true
  audit.found.add(member.id)
  audit.palette.add(member.luminous)
 }
 audit.draws++
 audit.sizes.add(party.length)
 audit.trails.add(q.rare)
 if(!newPair)return
 // See the first real occurrence of each resident through to deployment.
 // No forced rare flag, clue substitution or manually built enemy lineup.
 assert.deepEqual(prepareExpedition(c),q,key+' booking')
 assert.equal(c.hunt.key,Number(keyFor(c)))
 revealExpedition(c,q)
 const locked=expedition(c)
 assert.ok(locked.locked)
 assert.deepEqual(locked.enemy,plan.enemy)
 const b=encounter(c,{expedition:locked})
 assert.deepEqual([b.mode,b.id,b.weather,b.night],['Expedition',p.map,plan.weather,c.hour>=18||c.hour<6],key+' field')
 const live=b.units.filter(v=>v.side===1)
 assert.equal(live.length,party.length)
 for(const [i,v] of live.entries()){
  assert.ok(v.wild&&v.deployed&&!v.reserve,key+' inactive encounter')
  checkMember(v,party[i],key)
 }
}
test('Natural rolls cover every unlocked resident at each progression step, hour, party size and rarity branch',()=>{
 const audit={draws:0,pairs:new Set(),palette:new Set(),branches:new Set(),sizes:new Set(),trails:new Set()}
 let n=0,eligible=0
 for(const phase of phases)for(const p of homes){
  if(!possible(p,phase))continue
  const seed=state(p,phase),allowed=unlocked(p,phase)
  audit.found=new Set()
  const tryOne=(hour,solo)=>{
   const index=n++
   const level=[1,5,13,27,41,54][index%6]
   const box=seed.box.map((m,j)=>({...m,level:Math.min(caps[seed.badges.length],level+j)}))
   const c={...seed,box,day:1+index%13,hour,seed:(index*109301+139)>>>0,expeditions:Math.floor(index/19),
    caught:index%3===0?ids:base.caught,order:solo?[0]:seed.order}
   draw(c,p,phase,audit)
  }
  for(let hour=0;hour<24;hour++)for(const solo of [false,true])tryOne(hour,solo)
  // Keep searching deterministically for less common residents. A missing
  // species cannot disappear from the loop just because it never rolled.
  for(let j=0;j<2048&&audit.found.size<allowed.length;j++)tryOne(j%24,false)
  assert.deepEqual([...audit.found].sort((a,b)=>a-b),allowed.toSorted((a,b)=>a-b),p.id+' natural arrivals at '+phase)
  eligible+=allowed.length
 }
 assert.deepEqual(audit.pairs,new Set(pairs))
 assert.deepEqual(audit.palette,new Set([true,false]))
 assert.deepEqual(audit.sizes,new Set([2,3]))
 assert.deepEqual(audit.trails,new Set([true,false]))
 assert.deepEqual(audit.branches,new Set(['ordinary','unseen','night','exhausted','harbor 72','harbor 98','harbor 90','harbor 116']))
 assert.equal(eligible,5228)
 assert.ok(audit.draws>=24240)
 console.log(audit.draws+' natural outings, '+eligible+' resident and progression combinations deployed')
})

test('Two clues replace only the last slot for all 634 local searches. Revealing the field freezes that individual through reload',()=>{
 const checked=new Set(),marked=new Set(),sizes=new Set(),palette=new Set()
 const route=charmParty(317)
 for(const p of homes){
  visit(route,p.id)
  for(const target of p.residents){
   const key=p.id+'/'+target
   const c=structuredClone(route)
   let expected
   // Pick an ordinary seed for which this target is absent. Forcing a
   // replacement on a group that already contains it would test nothing.
   for(let j=0;j<256;j++){
    c.seed=target*1531+j
    expected=group(c,p,9)
    if(!expected.enemy.includes(target))break
   }
   assert.ok(!expected.enemy.includes(target),key+' missing witness')
   const original=expected.enemy
   assert.ok(pinTrail(c,target))
   c.clues={[target]:1}
   assert.deepEqual(prepareExpedition(c).enemy,original,key+' one clue')
   c.clues[target]=2
   const enemy=[...original.slice(0,-1),target],replaced=original.at(-1)
   const party=individuals(c,{...expected,enemy,replaced,charm:true})
   const q=prepareExpedition(c)
   assert.deepEqual([q.enemy,q.trail,q.replaced],[enemy,target,replaced],key+' second clue')
   assert.deepEqual(c.hunt.enemy,original,key+' natural group mutated')
   const lineup=opponentsFor(c,{expedition:q})
   for(const [i,v] of lineup.entries())checkMember(v,party[i],key+' before reveal')
   revealExpedition(c,q)
   assert.deepEqual([c.hunt.revealed,c.hunt.charm],[target,true],key+' reveal')
   // Ask for the displaced member again, even though its trail is complete.
   c.clues[replaced]=2
   assert.ok(pinTrail(c,replaced))
   const loaded=restoreSave(JSON.parse(JSON.stringify(save(c))))
   assert.ok(loaded,key+' could not restore')
   const active=expedition(loaded.c)
   assert.deepEqual([active.locked,active.trail,active.replaced,active.enemy],[true,replaced,replaced,enemy],key+' reroll')
   assert.deepEqual(opponentsFor(loaded.c,{expedition:active}),lineup,key+' changed on reload')
   const ctx={expedition:active},b=encounter(loaded.c,ctx)
   const live=b.units.filter(v=>v.wild)
   assert.equal(live.length,enemy.length)
   for(const [i,v] of live.entries())checkMember(v,party[i],key+' on board')
   assert.equal(b.trailUid,undefined,key+' warning on absent species')
   const resumed=restoreSave(JSON.parse(JSON.stringify(save(loaded.c,b,ctx))))
   assert.ok(resumed,key+' suspended group')
   assert.deepEqual(resumed.ctx.expedition.enemy,enemy,key+' suspension changed group')
   checked.add(key)
   marked.add(expected.rare)
   sizes.add(enemy.length)
   palette.add(party.at(-1).luminous)
  }
 }
 assert.deepEqual(checked,new Set(pairs))
 assert.deepEqual(marked,new Set([false,true]))
 assert.deepEqual(sizes,new Set([2,3]))
 assert.deepEqual(palette,new Set([true,false]))
})

test('A full 24-day climate cycle at every stop distinguishes the sea lanes, four-hour visitors and nightfall',()=>{
 // The regional pattern repeats after eight days and the rotating sky
 // after six. Check their combined period at every hour, including the
 // hour before and after the clock switches.
 let clocks=0,visitors=0
 for(const p of stops){
  const c=state(p,9),special=p.residents.filter(id=>rare.has(id))
  const skies=new Set()
  for(let day=1;day<=24;day++)for(let hour=0;hour<24;hour++){
   Object.assign(c,{day,hour})
   const expected=weather(p,day,hour),key=p.id+' day '+day+' at '+hour
   assert.equal(climate(c),expected,key+' sky')
   assert.equal(night(c),hour<6||hour>=18,key+' darkness')
   skies.add(expected)
   clocks++
   if(!special.length)continue
   const next=(day*6+Math.floor(hour/4)+p.region)%special.length
   assert.equal(roamer(c),special[next],key+' visitor')
   visitors++
  }
  if(['r19','r20'].includes(p.id))assert.deepEqual(skies,new Set(['Clear','Rain','Sun','Thunder']),p.id)
 }
 assert.equal(clocks,33984)
 assert.equal(visitors,30528)
})
