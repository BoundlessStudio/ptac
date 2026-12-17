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

test('Content thresholds, twelve jobs, all capture locations and ten guardian scenarios',()=>{
 assert.equal(regions.length,8)
 assert.equal(new Set(regions.map(r=>r.leader)).size,8)
 assert.ok(storyline.length>=30);assert.ok(requests.length>=50)
 const fights=[...storyline,...requests]
 assert.equal(new Set(fights.map(q=>q.objective)).size,Object.keys(objectives).length)
 assert.ok(ids.every(i=>habitat(i).length>0))
 assert.equal(new Set(fights.map(q=>q.map)).size,40)
 for(const r of regions){
  assert.equal(storyline.filter(q=>q.gym&&q.region===r.id).length,1)
  assert.ok(populations[r.id].every(k=>species[k]))
 }
 assert.equal(new Set(fights.filter(q=>q.edict).map(q=>q.edict)).size,10)
 const c=C.newCampaign()
 for(const k of ['main','side'])for(const q of k==='main'?storyline:requests){
  const b=C.encounter(c,{[k]:q.n})
  assert.equal(b.region,q.region)
  assert.ok(active(b).hp)
  assert.ok(b.units.every(u=>species[u.id]))
  assert.equal(b.units.filter(u=>u.side).length,q.enemy.length)
  if(q.edict){
   const v=unit(b,b.mark)
   assert.equal(v.id,bosses[q.edict][0]);assert.ok(v.boss)
   assert.equal(footprint(b,v).length,1)
  }
 }
})
test('Run an actual opening to victory for each AI setting and reload without duplicate rewards',()=>{
 for(const difficulty of ['Relaxed','Standard','Expert']){
  const c=C.newCampaign(),b=C.openField(c,difficulty)
  assert.equal(active(b).id,25)
  for(let i=0;i<200&&!b.end;i++){auto(b);b.events.splice(0)}
  assert.equal(b.end,'win')
  const r=C.settle(c,b,{main:0})
  const restore=JSON.parse(JSON.stringify({c,b}))
  assert.deepEqual(C.settle(restore.c,restore.b,{main:0}),r)
  assert.equal(c.wins,1)
  assert.deepEqual(c.done,[0])
  assert.equal(c.box[0].level,6)
  assert.equal(c.coins,restore.c.coins)
 }
})
test('Catching a shiny companion preserves individual values and storage when the team is full',()=>{
 const c=C.newCampaign()
 for(const id of [16,19])c.order.push(c.box.push(createMon(id))-1)
 const b=C.openField(c),v=unit(b,b.mark)
 v.luminous=true;v.iv=[3,1,2];b.captured=[b.mark];b.end='win'
 C.settle(c,b,{main:0})
 assert.equal(c.order.length,6)
 assert.equal(c.box.length,7);assert.ok(c.box[6].luminous)
 assert.deepEqual(c.box[6].iv,v.iv);assert.ok(c.caught.includes(v.id))
})
test('Eight decisions affect later encounters, open every region and produce three different endings',()=>{
 const endingsSeen=new Set()
 for(const guild of Object.keys(guilds)){
  const c=C.newCampaign()
  for(const [n,q] of storyline.entries()){
   const next=C.chapterFor(c)
   assert.equal(next.n,n)
   assert.ok(q.region<=C.lastRegion(c))
   if(q.region!==c.region)C.travel(c,q.region)
   if([4,8,12,16,20,24,28,31].includes(n))assert.ok(next.branch&&next.ally)
   const b=C.encounter(c,{main:n})
   b.end='win'
   C.settle(c,b,{main:n})
   if(choices[n]){assert.ok(C.decide(c,n,guild));assert.ok(!C.decide(c,n,guild))}
  }
  assert.equal(c.badges.length,8);assert.equal(c.done.length,32)
  assert.ok(c.seen.includes(150)&&!c.caught.includes(150));assert.equal(c.ending,guild)
  const other={side:requests.find(q=>q.edict==='quake').n}
  const final=C.encounter(c,other);final.end='win'
  assert.equal(C.settle(c,final,other).guardian,'Mewtwo')
  assert.ok(c.caught.includes(150));assert.equal(c.ending,guild)
  assert.ok(endings[guild]);endingsSeen.add(c.ending)
 }
 assert.equal(endingsSeen.size,3)
})
test('Loss refunds inventory. Loaned Great Balls cannot be farmed. Rest clears fatigue.',()=>{
 const c=C.newCampaign(),k='Great Ball',v=c.bag[k]
 const b=C.encounter(c,{side:0})
 assert.ok(b.bag[k]>v)
 b.bag[k]=0;b.end='loss'
 C.settle(c,b,{side:0})
 assert.equal(c.bag[k],v);assert.equal(c.wins,0);assert.equal(c.side.length,0)
 const same=C.encounter(c,{side:0});same.end='win';same.units[0].hp=1
 C.settle(c,same,{side:0})
 assert.equal(c.bag[k],v+1)
 assert.ok(c.box[0].condition<1)
 C.heal(c);assert.equal(c.hour,7)
 assert.ok(c.box.every(m=>m.condition===undefined))
})
test('All evolution methods work and keep previous learned moves',()=>{
 const methods=new Set()
 for(const id of ids)for(const e of species[id].evolutions){
  const m=createMon(id,1),c=C.newCampaign()
  assert.equal(canEvolve(m,e,c),false)
  methods.add(e[1])
  m.level=50;m.bond=100;c.hour=21;c.badges=[0,1,2,3,4,5,6,7]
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
   else assert.deepEqual(pick.moves,source.moves.map((k,i)=>i===choice?lead:k))
  }
  assert.deepEqual(c.bag,bag)
  assert.ok(evolve(m,e,c))
  assert.deepEqual(m,plan)
  assert.equal(m.id,e[0]);assert.ok(m.moves.length===4)
  if(e[1]==='Item')assert.equal(c.bag[e[2]],0)
  assert.ok(before.every(k=>getLearn(m).includes(k)))
  assert.ok(!('role' in m)&&!('mastery' in m))
 }
 assert.deepEqual([...methods].sort(),['Badge','Bond','Item','Level','Time'])
})
test('Expeditions are reproducible across reload and change with time',()=>{
 const c=C.newCampaign()
 const orig=C.expedition(c,{rare:true})
 assert.deepEqual(orig,C.expedition(structuredClone(c),{rare:true}))
 assert.equal(C.roamer(c),orig.enemy[0])
 const wild=C.encounter(c,{expedition:orig})
 assert.ok(wild.units.filter(u=>u.side).every(u=>u.wild))
 C.advance(c,9)
 assert.notDeepEqual(C.expedition(c,{rare:true}),orig);assert.ok(C.night(c))
 assert.equal(C.travel(c,6),undefined);assert.equal(c.region,0)
})
test('The Tower carries damage and inventory after a skipped offer. Tournament rewards settle once.',()=>{
 const c=C.newCampaign(),run=draftPair(c),b=runBattle(run)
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

