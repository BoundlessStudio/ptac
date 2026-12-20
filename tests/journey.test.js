import {rocketTeam} from '../src/kanto/opponents.js'
import {trailSeed} from '../src/wild-odds.js'
import {clear,verify,champion,visit,helper,viridian,save,allContent} from './kanto-path.mjs'
import {fieldParty,postgame,huntParty} from './kanto-fixtures.mjs'
import {opening} from './kanto-guide.mjs'
import {landmarks,localPool,towns} from '../src/kanto/atlas.js'
import {missionAt,gyms,worldOpen,honor,standing,notoriety,unmet,pendingChoice} from '../src/kanto/progress.js'
import {catalogByKey,contextOf,complete} from '../src/story.js'
import {restoreSave} from '../src/saves.js'
import {partnerSources} from '../src/collection-ui.js'
import {missionContent} from '../src/ui.js'
import {test} from 'node:test'
import assert from 'node:assert/strict'
import * as C from '../src/campaign.js'
import {storyline,requests,habitat,choices,endings,ending,guilds,bosses,populations} from '../src/story.js'
import {board,battlefields,regions} from '../src/boards.js'
import {active,unit,battle,alive,footprint,objectives,act,where,validTarget,wait} from '../src/combat.js'
import {auto} from '../src/ai.js'
import {species,ids,derive,canEvolve,createMon,evolve,evolutionPlan,getLearn,costForLevel} from '../src/roster.js'
import {moves,items} from '../src/rules.js'
import {newRun,runBattle,prizeFor,customBattle,setup} from '../src/challenges.js'
import {recruitTower} from '../src/tower.js'
import {draftPair} from './tower-fixture.mjs'

test('Kanto content spans every tactical objective and battlefield and names a source for all 151 species',()=>{
 assert.equal(regions.length,8)
 assert.equal(new Set(gyms.map(g=>g.name)).size,8)
 assert.equal(storyline.length,44);assert.equal(requests.length,78)
 const fights=[...storyline,...requests]
 assert.deepEqual(new Set(fights.map(q=>q.objective)),new Set(Object.keys(objectives)))
 const maps=new Set([...fights,...Object.values(landmarks).filter(p=>localPool(p).length)].map(q=>q.map))
 assert.deepEqual(maps,new Set(battlefields.map(p=>p.id)))
 assert.equal(new Set(fights.filter(q=>q.edict).map(q=>q.edict)).size,10)
 for(const g of gyms)assert.equal(storyline.filter(q=>q.gym&&q.gymId===g.id).length,1)
 for(const r of regions)assert.ok(populations[r.id].every(k=>species[k]))
 const c=fieldParty(71)
 for(const id of ids){
  const {wild,from,jobs,first}=partnerSources(c,id)
  assert.ok(first||from||wild.length||jobs.length,species[id].name)
 }
 for(const q of fights){
  const ctx=contextOf(q),def=C.contract(c,ctx)
  const b=C.encounter(c,ctx)
  assert.equal(b.id,def.map)
  assert.equal(b.place,q.place)
  assert.ok(!missionContent(b).includes('undefined'),q.key)
  assert.ok(active(b).hp)
  assert.ok(b.units.every(u=>species[u.id]))
  assert.deepEqual(b.units.filter(u=>u.side).map(u=>u.id),def.enemy)
  if(q.edict){
   const v=unit(b,b.mark)
   assert.equal(v.id,bosses[q.edict][0]);assert.ok(v.boss)
   assert.equal(footprint(b,v).length,1)
  }
 }
})
test('Follow Oak’s live advice for both catches and the relay with all starters and settings, reloading at each step',()=>{
 for(const difficulty of ['Relaxed','Standard','Expert'])for(const starter of [1,4,7,25])for(const pick of [19,69]){
  const {stats,c}=opening(starter,483,pick,difficulty,true)
  assert.equal(stats.results.duel,'win')
  assert.ok(stats.swipes&&stats.throws>=2)
  assert.equal(stats.swaps,1)
  assert.deepEqual(c.order,[0,1,2]);assert.ok(worldOpen(c))
  assert.deepEqual(c.box.map(m=>m.id),[starter,16,pick])
  assert.equal(c.bag['Poké Ball'],10)
  assert.equal(c.losses,0)
 }
})
test('Catching a shiny companion preserves individual values and storage when the team is full',()=>{
 const c=huntParty()
 for(const id of [16,19])helper(c,id)
 const ctx={expedition:C.expedition(c)},b=C.encounter(c,ctx),v=unit(b,b.mark)
 v.luminous=true;v.iv=[3,1,2,1,0,3];b.captured=[b.mark];b.end='win'
 C.settle(c,b,ctx)
 assert.equal(c.order.length,6)
 assert.equal(c.box.length,7);assert.ok(c.box[6].luminous)
 assert.deepEqual(c.box[6].iv,v.iv);assert.ok(c.caught.includes(v.id))
 verify(c,b,ctx)
})
test('Early and late Mt. Moon choices, all Silph commitments and rival battles reach all three endings without replay payouts',()=>{
 const endingsSeen=new Set()
 for(const late of [false,true])for(const path of Object.keys(guilds))for(const group of Object.keys(guilds)){
  const c=fieldParty(254)
  for(const i of [2,5,0,3,4,6,1])for(const stem of ['coach','gym'])clear(c,stem+i,{check:false})
  assert.ok(unmet(c,catalogByKey.coach7))
  const arc=['west','riverside','ship','harbor','bridge','raid','scope','fuji','farewell','lift','employees','signal','takeover']
  arc.splice(late?9:0,0,'fossils')
  for(const key of arc){
   if(key===(late?'signal':'raid')){
    const base=catalogByKey[key],q=missionAt(c,base)
    assert.ok(q.branch)
    if(path==='Rescue')assert.equal(q.ally,35)
    if(path==='Research')assert.notEqual(q.map,base.map)
    if(path==='League')assert.equal(q.enemy.length,rocketTeam(c,base).length-1)
   }
   const {q,r}=clear(c,key,{check:false,hold:true})
   if(!choices[q.n])continue
   assert.equal(pendingChoice(c).key,key)
   assert.ok(!C.travel(c,'pallet'))
   const who=key==='fossils'?path:group
   const before=c.bond[who],loaded=restoreSave(JSON.parse(JSON.stringify(save(c))))
   assert.ok(loaded)
   assert.equal(pendingChoice(loaded.c).key,key)
   assert.ok(C.decide(c,q.n,who))
   assert.equal(c.bond[who],Math.min(who===c.commitment?40:39,before+2))
   assert.equal(C.decide(c,q.n,who),false)
   if(key==='takeover')assert.ok(r.extras.includes('Master Ball'))
   verify(c)
  }
  assert.equal(!!c.lateMoon,late)
  assert.equal(c.commitment,group)
  assert.equal(c.bag['Master Ball'],1)
  assert.equal(notoriety(c),4)
  clear(c,'coach7')
  const {q}=clear(c,'gym7')
  assert.equal(q.ally,({League:68,Research:65,Rescue:113})[group])
  for(const key of ['boulder','gate','summit'])clear(c,key,{check:false})
  visit(c,'indigo')
  champion(c,{check:false});verify(c)
  assert.equal(c.ending,group);assert.ok(endings[group]);endingsSeen.add(c.ending)
  assert.equal(c.badges.length,8)
  assert.equal(c.done.filter(i=>storyline[i].rival!=null).length,7)
 }
 assert.equal(endingsSeen.size,3)
})
test('All three specializations can complete all content. Town services and permanent rank limits survive a save',()=>{
 for(const group of Object.keys(guilds)){
  const c=fieldParty(77);helper(c,63)
  champion(c,{group,check:false})
  allContent(c,{group,check:false})
  verify(c)
  for(const org of Object.keys(guilds)){
   assert.equal(c.bond[org],org===group?40:39)
   assert.equal(standing(c,org),org===group?5:4)
  }
  assert.ok(towns.every(k=>honor(c,k)))
  assert.equal(c.order.length,6)
  assert.ok([1,4,7,106,107,133,137,138,140,142,144,145,146,150,151].every(id=>c.caught.includes(id)))
  assert.equal(c.box.filter(m=>m.id===133).length,4)
 }
})
test('Normal blackouts use spent supplies, retain collection, cost 10% and return to the last Center next morning',()=>{
 for(const hour of [0,6,7,18,23])for(const coins of [0,9,17,2301]){
  const c=huntParty(),k='Great Ball',v=c.bag[k]
  c.hour=hour;c.coins=coins;c.bond.Research=3
  const ctx={expedition:C.expedition(c)},b=C.encounter(c,ctx)
  assert.equal(b.bag[k],v+2)
  b.bag[k]-=3;b.units[0].hp=0;b.end='loss'
  const r=C.settle(c,b,ctx)
  assert.equal(r.blackout,Math.floor(coins*.1))
  assert.equal(c.coins,coins-r.blackout)
  assert.equal(c.day,2);assert.equal(c.hour,7);assert.equal(c.place,'viridian')
  assert.equal(c.bag[k],v-1);assert.equal(c.wins,0);assert.equal(c.losses,1)
  assert.equal(c.box.length,4);assert.ok(c.box.every(m=>m.condition==null))
  assert.equal(C.settle(c,b,ctx),r);assert.equal(c.day,2)
  verify(c,b,ctx)
 }
})
test('All evolution methods work and keep previous learned moves',()=>{
 const methods=new Set()
 for(const id of ids)for(const e of species[id].evolutions){
  const m=createMon(id,1),c=C.newCampaign()
  assert.equal(canEvolve(m,e,c),false)
  methods.add(e[1])
  m.level=55;m.bond=100;c.hour=21;c.badges=[0,1,2,3,4,5,6,7]
  if(e[1]==='Item'){assert.ok(items[e[2]]);c.bag[e[2]]=1}
  const before=getLearn(m),source=structuredClone(m),bag=structuredClone(c.bag)
  const plan=evolutionPlan(m,e,c)
  assert.ok(plan)
  assert.deepEqual(m,source)
  assert.deepEqual(c.bag,bag)
  assert.deepEqual(plan.moves,source.moves)
  const lead=species[e[0]].learn[0]
  assert.equal(evolve(m,e,c,4),false)
  for(const choice of [0,1,2,3]){
   const pick=evolutionPlan(m,e,c,choice)
   if(source.moves.includes(lead))assert.equal(pick,undefined)
   else {const expected=source.moves.slice();expected[choice]=lead;assert.deepEqual(pick.moves,expected)}
  }
  assert.deepEqual(c.bag,bag)
  assert.ok(evolve(m,e,c))
  assert.deepEqual(m,plan)
  assert.equal(m.id,e[0]);assert.equal(m.moves.length,source.moves.length)
  if(e[1]==='Item')assert.equal(c.bag[e[2]],0)
  assert.ok(before.every(k=>getLearn(m).includes(k)))
  assert.ok(!('role' in m)&&!('mastery' in m))
 }
 assert.deepEqual([...methods].sort(),['Item','Level'])
})
test('Expeditions are reproducible across reload and change with time',()=>{
 const c=C.newCampaign(22),seed=trailSeed(c)
 const orig=C.expedition(c,{rare:true})
 assert.deepEqual(orig,C.expedition(structuredClone(c),{rare:true}))
 assert.equal(C.roamer(c),orig.enemy[0])
 const wild=C.encounter(c,{expedition:orig})
 assert.ok(wild.units.filter(u=>u.side).every(u=>u.wild))
 C.advance(c,9)
 // Independent rolls may legitimately produce exactly the same wild group.
 assert.notEqual(trailSeed(c),seed);assert.ok(C.night(c))
 assert.deepEqual(C.expedition(c,{rare:true}),C.expedition(structuredClone(c),{rare:true}))
 const groups=new Set([orig.enemy.join()])
 for(let i=0;i<24;i++){groups.add(C.expedition(c,{rare:true}).enemy.join());C.advance(c,1)}
 assert.ok(groups.size>1)
 assert.equal(C.travel(c,'indigo'),false);assert.equal(c.region,0)
})
test('The Tower carries damage and inventory after a skipped offer. Tournament rewards settle once.',()=>{
 const c=postgame(),run=draftPair(c),b=runBattle(run)
 b.end='win';b.units[0].hp=0;b.bag.Revive=0
 let r=prizeFor(c,b,{run})
 assert.equal(r.next.squad[0].condition,0);assert.equal(r.next.pack.Revive,0)
 assert.throws(()=>runBattle(r.next))
 assert.ok(recruitTower(r.next,-1))
 assert.equal(runBattle(r.next).playerCount,1)
 let cup=newRun(c,'tournament',true)
 const before=c.coins
 while(cup){
  const arena=runBattle(cup);arena.end='win'
  const out=prizeFor(c,arena,{run:cup})
  assert.equal(prizeFor(c,arena,{run:cup}),out)
  cup=out.next
 }
 assert.equal(c.coins-before,200);assert.equal(c.arenas,1)
})
test('Sandbox actions and practice items do not deplete',()=>{
 const opts=setup('sandbox');opts.teams=[[25],[4]]
 const b=customBattle(opts),u=active(b)
 assert.ok(b.manual&&b.practice)
 u.moves[0]='Storm Call'
 assert.ok(act(b,moves['Storm Call'],u.i));assert.equal(u.energy,u.cap);assert.equal(b.weather,'Thunder')
})


test('Evolving into a Fire type removes a carried burn without curing unrelated effects or changing the preview source',()=>{
 for(const other of [true,false]){
  const c=fieldParty(),eevee=createMon(133,11,123)
  eevee.held='Fire Stone'
  eevee.fieldAilments=other?{burn:2,sleep:1}:{burn:2}
  const before=structuredClone(eevee),path=species[133].evolutions.find(([to])=>to===136)
  const preview=evolutionPlan(eevee,path,c)
  assert.deepEqual(eevee,before)
  assert.deepEqual(preview.fieldAilments,other?{sleep:1}:undefined)
  assert.equal(evolve(eevee,path,c),true)
  assert.deepEqual(eevee,preview)
 }
})
test('Restoring the final round of an already settled tournament cannot award cash or reputation twice',()=>{
 const c=postgame()
 let run=newRun(c,'tournament',true)
 for(;;){
  const b=runBattle(run)
  b.end='win'
  const old=structuredClone(b),next=prizeFor(c,b,{run}).next
  if(next){run=next;continue}
  const paid=structuredClone(c)
  assert.match(prizeFor(c,old,{run}).text,/closed/)
  assert.deepEqual(c,paid)
  break
 }
})
