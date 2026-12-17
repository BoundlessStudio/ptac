// Each of 257 moves, four medicines and eight balls plays once in a field
// with each of the 151 species. Each pair of the other declared factors
// must also occur in a completed trial. Synthetic kits exercise Transform
// and interactions that cannot be reached in a single starting party.
import assert from 'node:assert/strict'
import {field} from './combat-fixture.mjs'
import {crossOptions,selection} from './battle-coverage.mjs'
import {invariant} from './battle-invariants.mjs'
import {ids,createMon,species} from '../src/roster.js'
import {moves,skies,gear,terrainRules,balls,moveInWeather,statusText} from '../src/rules.js'
import {act,active,unit,itemMove,medicines,validTarget,where,actions} from '../src/combat.js'
import {preview,needsWarning} from '../src/planning.js'
import {battleStat} from '../src/battle-stats.js'
import {resultMark} from '../src/field-cues.js'

const list=Object.keys(moves).concat(medicines,balls)
const owners=Object.fromEntries(Object.keys(moves).map(k=>[k,ids.filter(id=>species[id].learn.includes(k))]))
const equipment=['',...Object.keys(gear)]
const terrain=Object.keys(terrainRules).filter(k=>k!=='void')
const matrix=crossOptions({
 command:list,species:ids,sky:skies,surface:terrain,height:[-2,-1,0,1,2],facing:[0,1,2,3],
 attackerGear:equipment,foeGear:equipment,
 attackerCondition:['',...Object.keys(statusText).filter(k=>!['sleep','stun','guard','recharge'].includes(k))],
 foeCondition:['',...Object.keys(statusText)],turns:[1,2,3],
 foeHealth:['one','quarter','half','full'],actorHealth:['one','quarter','half','full'],
 cost:['exact','full'],slot:[0,1,2,3],level:[1,5,12,25,55],bond:[10,35,100],
 network:['none','water','marsh','ice'],dark:[true,false],difficulty:['Standard','Relaxed','Expert']
},0x4c544331)
assert.equal(matrix.size,269*151)
const count={charges:0,balls:0,changed:0,allies:0,immune:0,misses:0,knockouts:0,berries:0,rejections:0,anchored:0,summons:0}
const health=(max,kind)=>({one:1,quarter:Math.ceil(max/4),half:Math.ceil(max/2),full:max})[kind]
const snapshot=b=>JSON.stringify(b)
function scenario(i,q){
 const m=moves[q.command]||itemMove(q.command)
 const id=owners[m.name]?.[i%owners[m.name].length]||25
 const mon=(id,held)=>({...createMon(id,q.level,i+19),held,bond:q.bond})
 const {b,u,g,observer,v}=field({
  team:[mon(id,q.attackerGear),mon(q.species,''),4],enemy:[mon(q.species,q.foeGear),35,19],
  weather:q.sky,wild:m.target==='wild',seed:(Math.imul(i+9,0x61799b1)+719)>>>0,
  level:q.level,night:q.dark,difficulty:q.difficulty
 })
 u.speed=76
 u.hp=health(u.max,q.actorHealth)
 v.hp=health(v.max,q.foeHealth)
 g.hp=m.name==='Revive'?0:Math.ceil(g.max/2)
 g.energy=0;g.status={burn:1}
 if(!g.hp)g.status={}
 if(q.attackerCondition)u.status[q.attackerCondition]=q.attackerCondition==='alert'?1:q.turns
 if(q.foeCondition)v.status[q.foeCondition]=['alert','recharge'].includes(q.foeCondition)?1:q.turns
 v.dir=q.facing
 const target=where(b,v)
 target.kind=q.surface
 target.h=q.height>0?0:-q.height
 where(b,u).h=q.height>0?q.height:0
 if(q.network!=='none')for(const n of [38,50,48,47,60,59])b.tiles[n].kind=q.network
 if(m.item)b.bag[m.name]=2
 else{
  const deck=species[id].learn.filter(name=>name!==m.name).slice(0,3)
  const slot=id===132?0:q.slot
  deck.splice(slot,0,m.name)
  u.moves=deck
  assert.equal(actions(u,b)[slot].name,m.name)
 }
 if(!m.item&&q.cost==='exact')u.energy=m.c
 const t=m.r===0?where(b,u):m.target==='ally'||m.target==='fallen'?where(b,g):m.target==='empty'?b.tiles[37]:target
 return {b,u,v,observer,t,m:moveInWeather(m,q.sky)}
}

function run(i,q){
 const initial=scenario(i,q)
 const {b,u,v,observer,m}=initial
 let {t}=initial
 if(!validTarget(b,u,m,t)){
  // Clear scales stops forced movement. Exercise the actual rejection,
  // then complete the move on a legal second recipient in the same field.
  if(q.command==='Transform')assert.equal(q.species,132)
  else{
   assert.equal(q.species,149)
   assert.ok(['Air lift','Transpose'].includes(q.command))
  }
  const blocked=snapshot(b)
  assert.equal(preview(b,u,m,t),undefined)
  assert.equal(act(b,m,t.i),false)
  assert.equal(snapshot(b),blocked)
  if(q.command!=='Transform')count.anchored++
  if(m.name==='Air lift')observer.i=59
  t=where(b,m.name==='Air lift'?observer:b.units[4])
 }
 assert.ok(validTarget(b,u,m,t),'alternate aim must be legal')
 const state=snapshot(b)
 // Check both invalid choices and a legal commit in the same scenario.
 if(m.item)b.bag[m.name]=0
 else u.energy=m.c-1
 const poor=snapshot(b)
 assert.equal(act(b,m,t.i),false,'empty bag or insufficient EP')
 assert.equal(snapshot(b),poor,'rejected action mutated the field')
 if(m.item)b.bag[m.name]=2
 else u.energy=q.cost==='exact'?m.c:u.cap
 assert.equal(act(b,m,-1),false,'out of bounds')
 assert.equal(snapshot(b),state,'invalid aim mutated the field')
 count.rejections+=2
 const p=preview(b,u,m,t)
 assert.ok(p)
 assert.equal(snapshot(b),state,'preview mutated the field')
 if(p.delay)count.charges++
 for(const r of p.rows){
  const mark=resultMark(r,!!p.delay,unit(b,r.uid).side!==u.side)
  assert.equal(mark.kind==='risk',p.risks.includes(r.uid))
  assert.doesNotMatch(mark.label,/undefined|NaN|attackUp|attackDown|defenseUp|defenseDown/i)
  if(r.friendly){count.allies++;assert.ok(needsWarning(p))}
  if(r.immune)count.immune++
  if(r.ko)count.knockouts++
 }
 const previous=JSON.parse(state)
 assert.ok(act(b,m,t.i),'legal commit rejected')
 invariant(b)
 if(!b.end)assert.equal(active(b).uid,observer.uid,'inspect after impact without another actor intervening')
 else assert.equal(b.end,'win','only a full enemy KO can end this field')
 if(m.effect==='summon'){
  assert.equal(b.units.length,previous.units.length+1)
  const wisp=b.units.at(-1)
  assert.ok(wisp.wisp&&wisp.at===60&&wisp.turns===0)
  assert.equal(p.arrivals[0].uid,wisp.uid)
  count.summons++
 }
 assert.equal(b.casts.length,0,'late cast')
 assert.equal(b.actions,1)
 if(m.item)assert.equal(b.bag[m.name],1)
 if(m.target==='wild'){
  const next=(Math.imul(previous.seed,1664525)+1013904223)>>>0
  const success=next/4294967296*100<p.rows[0].chance
  assert.equal(b.seed,next)
  assert.equal(!!v.captured,success)
  assert.equal(b.captured.includes(v.uid),success)
  assert.equal(b.events.find(e=>e.type==='capture').success,success)
  count.balls++
  if(!success)count.misses++
  return
 }
 assert.deepEqual(b.events.filter(e=>e.type==='berry'),p.berries||[],'berry receipts')
 count.berries+=p.berries?.length||0
 if(p.turn.ticks)assert.equal(u.at,p.turn.skip??p.turn.ticks,'turn delay')
 assert.equal(b.weather,p.weather||q.sky,'sky')
 for(const a of previous.units){
  const after=unit(b,a.uid)
  if(after===observer&&m.name!=='Air lift')continue
  const row=p.rows.find(r=>r.uid===a.uid)
  assert.equal(after.hp,row?.hp??a.hp,'HP for '+a.uid)
  assert.equal(after.i,row?.landing??a.i,'landing for '+a.uid)
  const spent=p.berries?.find(e=>e.uid===a.uid)
  assert.equal(after.held,spent?'':a.held,'equipment '+a.uid)
  if(after!==u)assert.equal(after.energy,a.energy+(row?.energy||0),'EP '+a.uid)
  else if(p.turn.ep!=null)assert.equal(after.energy,p.turn.ep+(p.delay&&row?.energy||0),'caster EP')
  for(const key of Object.keys(after.status)){
   if(!a.status[key])assert.ok(row?.added.includes(key),'unreported '+key+' on '+a.uid)
  }
  for(const key of Object.keys(a.status)){
   if(!after.status[key]&&!(after===u&&a.status[key]===1))assert.ok(row?.removed.includes(key),'unreported clear '+key+' on '+a.uid)
  }
  for(const stat of row?.stats||[]){
   assert.equal(stat.before,battleStat(a,stat.key,previous),'stat before '+stat.key)
   assert.equal(stat.value,battleStat(after,stat.key,b),'stat after '+stat.key)
   if(stat.token)assert.equal(after.status[stat.token],stat.turns,'turns '+stat.token)
   count.changed++
  }
 }
 for(const q of b.tiles){
  const old=previous.tiles[q.i]
  if(q.h!==old.h||q.kind!==old.kind||q.prop!==old.prop||!!q.burn!==!!old.burn||!!q.cloud!==!!old.cloud)
   assert.ok(Object.values(p.changes).some(indices=>indices.includes(q.i)),'unreported terrain '+q.i)
 }
}

const trials=selection(matrix.size)
let failures=0
for(const index of trials){
 const q=matrix.get(index)
 try{run(index,q);matrix.pass(index)}
 catch(e){
  if(!process.argv.includes('--diagnose')||failures<25)console.error('node tests/battle-actions.mjs --case='+index,q,e.stack)
  if(!process.argv.includes('--diagnose'))throw e
  failures++
 }
}
if(failures)throw Error(failures+' failed actions')
if(trials.length===matrix.size){
 console.log('Verified action matrix',matrix.verify())
 assert.equal(count.balls,balls.length*151)
 assert.equal(count.rejections,2*matrix.size)
 assert.equal(count.anchored,2)
 assert.equal(count.summons,302)
 for(const [key,n] of Object.entries(count))assert.ok(n>0,key+' never exercised')
}
console.log('Actions passed',trials.length,count)
