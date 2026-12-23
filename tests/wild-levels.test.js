import test from 'node:test'
import assert from 'node:assert/strict'
import {fixedLevels} from './wild-reference.mjs'
import {fieldParty,habitats,huntParty,postgame,withParty} from './kanto-fixtures.mjs'
import {visit,save,verify,clear} from './kanto-path.mjs'
import {regions} from '../src/boards.js'
import {landmarks} from '../src/kanto/atlas.js'
import {fixedRange,habitatLevels,regionLevelLabel,wildLevelLabel} from '../src/kanto/populations.js'
import {advance,canRun,encounter,expedition,leaveWild,opponentsFor,prepareExpedition,revealExpedition,settle} from '../src/campaign.js'
import {catalogByKey,contextOf} from '../src/story.js'
import {restoreSave,validSave} from '../src/saves.js'
import {getLearn} from '../src/roster.js'
import {joined} from '../src/rewards.js'
import {act,itemMove,move} from '../src/combat.js'
import {auto} from '../src/ai.js'

const levels=c=>opponentsFor(c,{expedition:expedition(c)}).map(v=>v.level)
function start(c){
 revealExpedition(c,prepareExpedition(c))
 const ctx={expedition:expedition(c)},b=encounter(c,ctx)
 verify(c,b,ctx)
 return {c,b,ctx}
}
const reload=data=>restoreSave(JSON.parse(JSON.stringify(data)))

test('All 53 habitat previews agree with the actual rolls, including every endpoint and each mixed region',()=>{
 assert.equal(habitats.filter(fixedRange).length,32)
 assert.equal(habitats.filter(p=>!fixedRange(p)).length,21)
 assert.deepEqual(regions.map(r=>regionLevelLabel(habitats.filter(p=>p.region===r.id))),[
  '14 fixed · 1 scaled','2 fixed · 11 scaled','Fixed levels','2 fixed · 5 scaled',
  '1 fixed · 1 scaled','Fixed levels','2 fixed · 2 scaled','2 fixed · 1 scaled'
 ])
 for(const p of habitats){
  const c=huntParty(1,p.id,true)
  for(const [level,scaled] of [[5,[42,45]],[50,[48,51]],[60,[54,55]]]){
   for(const i of c.order)c.box[i].level=level
   const range=fixedLevels[p.id]??scaled,seen=new Set()
   assert.deepEqual(habitatLevels(c,p),range,p.id)
   assert.equal(wildLevelLabel(c,p),(fixedLevels[p.id]?'Fixed':'Scaled')+' Lv. '+range.join('–'))
   for(let seed=1;seed<=96;seed++){
    c.seed=seed
    for(const n of levels(c))seen.add(n)
   }
   assert.deepEqual([...seen].sort((a,b)=>a-b),Array.from({length:range[1]-range[0]+1},(_,i)=>range[0]+i),p.id+' · '+level)
   assert.equal(c.hunt,undefined,'Previews cannot book a group')
  }
 }
})

test('West of Viridian the original rounded party average and Badge limits apply. Gym opponents still follow Badges alone',()=>{
 const c=fieldParty(86)
 visit(c,'r22')
 assert.deepEqual(habitatLevels(c,landmarks.r22),[3,6])
 const gym=contextOf(catalogByKey.gym4),team=()=>opponentsFor(c,gym).map(v=>v.level)
 assert.deepEqual(team(),[8,9])
 for(const id of [0,1,2,3])for(const k of ['coach','gym'])clear(c,k+id)
 visit(c,'r22')
 const change=team=>team.forEach((n,i)=>c.box[c.order[i]].level=n)
 change([14,16,27,29])
 assert.equal(prepareExpedition(c).level,21)
 assert.deepEqual(habitatLevels(c,landmarks.r22),[20,23])
 const booked=levels(c)
 change([5,5,5,5])
 assert.deepEqual(levels(c),booked)
 assert.deepEqual(habitatLevels(c,landmarks.r22),[20,23])
 advance(c,1)
 assert.deepEqual(habitatLevels(c,landmarks.r22),[17,20])
 const lower=team()
 assert.deepEqual(lower,[28,28,28,29])
 change([30,30,30,30])
 assert.deepEqual(team(),lower)
 assert.deepEqual(habitatLevels(c,landmarks.r22),[28,30])
 assert.deepEqual(habitatLevels(c,landmarks.r1),[2,5])
})

test('A Level 5 team can train on Route 1 after the League while Route 22 and Cerulean Cave stay difficult',()=>{
 const c=withParty(postgame(3),[1,4,7],5)
 visit(c,'r22')
 assert.ok(levels(c).every(n=>n>=42&&n<=45))
 visit(c,'cave')
 assert.ok(levels(c).every(n=>n>=50&&n<=55))
 const fresh=withParty(postgame(3),[1,4,7],5)
 visit(fresh,'r1')
 const {b,ctx}=start(fresh)
 assert.ok(b.units.filter(v=>v.wild).every(v=>v.level>=2&&v.level<=5))
 for(let i=0;i<150&&!b.end;i++)auto(b)
 assert.equal(b.end,'win')
 const reward=settle(fresh,b,ctx)
 assert.ok(reward.growth.some(g=>g.from===5&&g.xp>0))
 verify(fresh,b,ctx)
})

test('Unconfirmed bookings migrate in both directions without rerolling the species or the map',()=>{
 for(const place of ['cave','victory']){
  const c=withParty(huntParty(43,place,true),[1,4,7],50)
  const current=prepareExpedition(c)
  if(place==='cave'){delete c.hunt.wildRange;c.hunt.level=49}
  else Object.assign(c.hunt,{level:49,wildRange:[46,52]})
  const restored=reload(save(c)).c,before=structuredClone(restored.hunt)
  assert.deepEqual(expedition(restored),current)
  assert.deepEqual(restored.hunt,before)
  assert.deepEqual(prepareExpedition(restored),current)
  assert.deepEqual(restored.hunt.enemy,before.enemy)
  assert.deepEqual(restored.hunt.wildRange,fixedLevels[place])
  verify(restored)
 }
})

test('Confirmed hunts retain their own levels across reload and retry, including both kinds of older save',()=>{
 for(const place of ['r1','victory','cave','safari']){
  const c=withParty(huntParty(43,place,true),[1,4,7],50)
  if(place==='r1')revealExpedition(c,expedition(c,{level:49}))
  if(place==='victory')revealExpedition(c,{...expedition(c),level:49,wildRange:[46,52]})
  const {b,ctx}=start(c),wild=b.units.filter(v=>v.wild).map(v=>v.level)
  assert.deepEqual(wild,levels(c))
  const resumed=reload(save(c,b,ctx))
  assert.deepEqual(resumed.b.units.filter(v=>v.wild).map(v=>v.level),wild)
  const restored=reload(save(c)).c
  for(const i of restored.order)restored.box[i].level=5
  assert.deepEqual(prepareExpedition(restored),ctx.expedition)
  assert.deepEqual(levels(restored),wild)
  advance(restored,1)
  assert.deepEqual(prepareExpedition(restored).wildRange,fixedLevels[place])
  assert.ok(levels(restored).every(n=>fixedLevels[place]?n>=fixedLevels[place][0]&&n<=fixedLevels[place][1]:n>=42&&n<=45))
 }
})

test('Saved bounds must be valid, ordered and consistent with the expedition level',()=>{
 const {c,b,ctx}=start(huntParty(91,'r1'))
 for(const range of [null,'2–5',[2],[2,4,5],[0,5],[2,56],[5,2],[2.5,5],[4,5]]){
  const snapshot=structuredClone(save(c,b,ctx))
  snapshot.ctx.expedition.wildRange=range
  assert.equal(validSave(snapshot),false)
  const map=structuredClone(save(c))
  map.c.hunt.wildRange=range
  assert.equal(validSave(map),false)
 }
})

test('Winning and running keep the true met level, while a strong Route 8 catch joins with legal moves at the Badge limit',()=>{
 const c=fieldParty(1,[25,4,7,1],10)
 c.bag['Master Ball']=1
 visit(c,'r8')
 const {b,ctx}=start(c)
 const foe=b.units.find(v=>v.wild&&v.id===96)
 assert.equal(foe.level,19)
 assert.ok(foe.moves.includes('Trailblaze'))
 assert.ok(move(b,13))
 assert.ok(act(b,itemMove('Master Ball'),foe.i))
 assert.deepEqual(b.captured,[foe.uid])
 for(let i=0;i<32&&!canRun(b,ctx)&&!b.end;i++)auto(b)
 assert.ok(canRun(b,ctx))
 for(const run of [true,false]){
  const d=reload(save(c,b,ctx))
  if(run)assert.ok(leaveWild(d.c,d.b,d.ctx))
  else{
   for(let i=0;i<150&&!d.b.end;i++)auto(d.b)
   assert.equal(d.b.end,'win')
   settle(d.c,d.b,d.ctx)
  }
  const m=d.c.box.at(-1)
  assert.deepEqual([m.id,m.level,m.met.level,m.met.place,m.met.ball],[96,10,19,'r8','Master Ball'])
  assert.match(joined(d.c,d.b.reward),/Caught at Lv\. 19 · Joined at your Badge limit/)
  assert.ok(m.moves.length===4&&m.moves.every(k=>getLearn(m).includes(k)))
  assert.ok(!m.moves.includes('Trailblaze'))
  verify(d.c,d.b,d.ctx)
 }
})
