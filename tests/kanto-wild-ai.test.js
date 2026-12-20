import {createMon,getLearn,species} from '../src/roster.js'
import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {reports,wildCase,runWild} from './kanto-wild-fixtures.mjs'
import {board} from '../src/boards.js'
import {active,alive,unit,wait} from '../src/combat.js'
import {plan} from '../src/ai.js'
import {strictAction} from './battle-runner.mjs'
import {save} from './kanto-path.mjs'
import {restoreSave} from '../src/saves.js'

const difficulties=['Relaxed','Standard','Expert']
// Pre-fix checkpoints retain the exact terrain, loadouts, HP and positions
// from the beta. Only update retired slots and Abilities in these test
// fixtures. No pre-reset game file can be imported into the new campaign.
const cases=JSON.parse(readFileSync(new URL('./kanto-wild-checkpoints.json',import.meta.url)))
function checkpoint(key,difficulty='Standard'){
 const {id,patch,changes}=structuredClone(cases[key])
 const b={...board(id),...patch,difficulty}
 for(const t of changes)b.tiles[t.i]=t
 for(const u of b.units){
  const p=createMon(u.id,u.level),allowed=getLearn(p),ready=u.moves.filter(k=>allowed.includes(k))
  const extra=[...new Set([...p.moves,...allowed])].filter(k=>!ready.includes(k))
  u.moves=u.moves.map(k=>allowed.includes(k)?k:extra.shift()).filter(Boolean)
  u.passive=species[u.id].passive
 }
 return b
}

for(const difficulty of difficulties){
 test(difficulty+' · empty aim on Route 17 hits both targets with Wing Attack and spares Lickitung',()=>{
  for(const special of ['ordinary','tracked','shiny']){
   const b=checkpoint('spearow',difficulty),ally=unit(b,5)
   if(special==='tracked')b.trailUid=ally.uid
   if(special==='shiny')ally.luminous=true
   const before=structuredClone(b)
   const a=plan(b)
   assert.deepEqual(b,before)
   assert.equal(a.m.name,'Wing Attack')
   assert.equal(a.i,7)
   assert.equal(a.target,51)
   assert.equal(alive(b).some(v=>v.i===51),false)
   strictAction(b,a)
   assert.deepEqual([2,3,5].map(id=>unit(before,id).hp-unit(b,id).hp),[48,35,0])
  }
 })
 test(difficulty+' · Rock Tunnel, protect the wounded Cubone and take the safe knockout',()=>{
  const b=checkpoint('zubat',difficulty)
  const a=plan(b)
  if(difficulty==='Relaxed')assert.equal(a.m.name,'Absorb')
  strictAction(b,a)
  assert.equal(unit(b,2).hp,0)
  assert.equal(unit(b,6).hp,21)
 })
 test(difficulty+' · Cubone still takes the win at low health without a fictional drain ability',()=>{
  const b=checkpoint('cubone',difficulty),u=active(b),a=plan(b)
  assert.equal(u.hp,18)
  assert.ok(['Iron Tail','Smack Down'].includes(a.m?.name),'Take a winning hit with the current moves')
  // In the original three remaining slots, Iron Tail is still decisive.
  const exact=structuredClone(b)
  active(exact).moves=['Iron Tail','Growl','Bonemerang']
  const finish=plan(exact)
  assert.equal(finish.m?.name,'Iron Tail')
  strictAction(exact,finish)
  assert.equal(exact.end,'loss')
  strictAction(b,a)
  assert.equal(b.end,'loss')
  assert.equal(u.hp,18)
  assert.equal(u.passive,'Lightning Rod')
  assert.ok(!b.log.some(s=>s.includes('Last light')))
 })
}
test('Ranged hits and low HP do not pin Machamp, Weedle or Psyduck on their original tiles',()=>{
 for(const key of ['machamp','weedle','psyduck']){
  const b=checkpoint(key),actor=active(b),moves=[]
  for(let n=0;n<50&&!b.end&&actor.hp&&moves.length<6;n++){
   const u=active(b)
   if(!u.side){wait(b);continue}
   const a=plan(b)
   if(u===actor)moves.push({stationary:a.i===u.i,attack:a.m?.p>0,retreat:a.intent==='retreat'})
   strictAction(b,a)
  }
  assert.ok(!moves[0].stationary,key)
  assert.ok(moves.some(m=>m.attack)||b.end||!actor.hp,key+' failed to re-engage '+JSON.stringify(moves))
  assert.ok(!moves.some((m,i)=>m.retreat&&moves[i+1]?.retreat))
 }
})
test('Ten field reports · real turns, real decisions after reloading and independent action legality',()=>{
 for(const report of reports){
  const h=wildCase(...report),label=report.join(' ')
  const trace=runWild(h,{check:true,detour:true})
  assert.ok(h.b.end,label)
  assert.ok(trace.length>1)
  assert.ok(!trace.some(x=>x.detour!=null),label)
  const id=({fuchsia:114,rock:74,victory:68,r23:68,forest:13,r20:54})[report[0]]
  if(id&&report[1]!==369){
   const turns=trace.filter(x=>x.id===id)
   assert.ok(turns.slice(0,2).some(x=>x.from!==x.to),label)
   assert.ok(turns.slice(0,4).some(x=>x.hits?.length),label)
   if(id===13)assert.equal(turns[0].reason,'retreat')
  }
 }
})
test('The small behavior record survives save/resume, refuses bad bounds and tolerates a first turn without behavior history',()=>{
 const {b,c,ctx}=wildCase('fuchsia',43)
 for(let i=0;i<12&&!active(b).side;i++)wait(b)
 const v=active(b)
 strictAction(b,plan(b))
 const suspended=save(c,b,ctx),copy=restoreSave(structuredClone(suspended))
 assert.deepEqual(unit(copy.b,v.uid).wildTurn,v.wildTurn)
 for(const invalid of [{hp:0},{from:88},{quiet:4},{fled:0},{caught:7},{built:'yes'}]){
  const value=structuredClone(suspended)
  Object.assign(unit(value.b,v.uid).wildTurn,invalid)
  assert.equal(restoreSave(value),null)
 }
 delete v.wildTurn
 assert.ok(restoreSave(suspended))
})

test('Wild fights no longer add generic helpers. A sleeping opponent keeps the lost activation',()=>{
 const h=wildCase('r4',331,false,'guard',undefined,'Expert')
 const ids=h.b.units.map(v=>v.uid)
 runWild(h,{check:true,each(b,u,a){
  assert.deepEqual(b.units.map(v=>v.uid),ids)
  assert.ok(!b.units.some(v=>v.wisp))
  for(const v of alive(b))if(!v.side&&v.status.sleep&&v.hp===v.max&&a.m?.p>0)assert.notEqual(a.target,v.i)
 }})
 assert.ok(h.b.end)
})
