// Each move, battle supply and ball plays once in a field
// with each of the 151 species. Each pair of the other declared factors
// must also occur in a completed trial. Synthetic kits exercise Transform
// and interactions that cannot be reached in a single starting party.
import assert from 'node:assert/strict'
import {field} from './combat-fixture.mjs'
import {crossOptions,selection} from './battle-coverage.mjs'
import {invariant} from './battle-invariants.mjs'
import {ids,createMon,species} from '../src/roster.js'
import {moves,skies,gear,terrainRules,balls,battleSupplies,moveInWeather,statusText} from '../src/rules.js'
import {act,active,unit,itemMove,validTarget,where,actions,switchingMove} from '../src/combat.js'
import {preview,needsWarning} from '../src/planning.js'
import {battleStat,isStat,changeStat,statKeys,stageOf} from '../src/battle-stats.js'
import {resultMark} from '../src/field-cues.js'

const list=Object.keys(moves).concat(battleSupplies,balls)
const owners=Object.fromEntries(Object.keys(moves).map(k=>[k,ids.filter(id=>species[id].learn.includes(k))]))
const equipment=['',...Object.keys(gear)]
const terrain=Object.keys(terrainRules).filter(k=>k!=='void')
const matrix=crossOptions({
 command:list,species:ids,sky:skies,surface:terrain,height:[-2,-1,0,1,2],facing:[0,1,2,3],
 attackerGear:equipment,foeGear:equipment,
 attackerCondition:['',...Object.keys(statusText).filter(k=>!['sleep','flinch','guard','recharge'].includes(k))],
 foeCondition:['',...Object.keys(statusText)],turns:[1,2,3],
 foeHealth:['one','quarter','half','full'],actorHealth:['one','quarter','half','full'],
 cost:['exact','full'],slot:[0,1,2,3],level:[1,5,12,25,55],bond:[10,35,100],
 network:['none','water','marsh','ice'],dark:[true,false],difficulty:['Standard','Relaxed','Expert']
},0x4c544331)
assert.equal(matrix.size,216*151)
const count={charges:0,balls:0,changed:0,allies:0,immune:0,misses:0,knockouts:0,berries:0,rejections:0,obstructed:0,noSummon:0}
const health=(max,kind)=>({one:1,quarter:Math.ceil(max/4),half:Math.ceil(max/2),full:max})[kind]
const snapshot=b=>JSON.stringify(b)
function scenario(i,q){
 const m=moves[q.command]||itemMove(q.command)
 const id=owners[m.name]?.[i%owners[m.name].length]||25
 const mon=(id,held)=>({...createMon(id,q.level,i+19),held,bond:q.bond})
 const {b,u,g,observer,v,w}=field({
  team:[mon(id,q.attackerGear),mon(q.species,''),4,...(switchingMove(m)?[1]:[])],fieldLimit:switchingMove(m)?3:0,enemy:[mon(q.species,q.foeGear),35,19],
  weather:q.sky,wild:m.target==='wild'||m.name==='Fluffy Tail',seed:(Math.imul(i+9,0x61799b1)+719)>>>0,
  level:q.level,night:q.dark,difficulty:q.difficulty
 })
 // Keep the observer first in this isolated impact test. Sky Attack
 // and the other charges at extreme Speed have their own timing suite.
 u.speed=moveInWeather(m,q.sky).delay?36:76
 // Transform inherits the target's Speed. Take the observation before
 // even a fast copied form could act again. Charges retain their window.
 observer.at=moveInWeather(m,q.sky).delay||1
 u.hp=health(u.max,q.actorHealth)
 v.hp=health(v.max,q.foeHealth)
 g.hp=m.name==='Revive'?0:Math.ceil(g.max/2)
 g.energy=0;g.status={burn:1}
 if(!g.hp)g.status={}
 for(const [member,effect] of [[u,q.attackerCondition],[v,q.foeCondition]]){
  if(isStat(effect))changeStat(member,effect,q.turns)
  else if(effect)member.status[effect]=['alert','recharge'].includes(effect)?1:q.turns
 }
 v.dir=q.facing
 const target=where(b,v)
 target.kind=q.surface
 target.h=q.height>0?0:-q.height
 where(b,u).h=q.height>0?q.height:0
 if(q.network!=='none')for(const n of [38,50,48,47,60,59])b.tiles[n].kind=q.network
 if(m.item)b.bag[m.name]=2
 else{
  const deck=species[id].learn.filter(name=>name!==m.name).slice(0,3)
  const slot=Math.min(q.slot,deck.length)
  deck.splice(slot,0,m.name)
  u.moves=deck
  assert.equal(actions(u,b)[slot].name,m.name)
 }
 if(!m.item&&q.cost==='exact')u.energy=m.c
 const t=m.r===0?where(b,u):m.target==='ally'||m.target==='fallen'?where(b,g):m.target==='empty'?b.tiles[37]:target
 return {b,u,v,w,observer,t,m:moveInWeather(m,q.sky)}
}

function run(i,q){
 const initial=scenario(i,q)
 const {b,u,v,w,observer,m}=initial
 let {t}=initial
 if(!validTarget(b,u,m,t)){
  // Reject the actual blocked action before setting up a legal commit.
  const blocked=snapshot(b)
  assert.equal(preview(b,u,m,t),undefined)
  assert.equal(act(b,m,t.i),false)
  assert.equal(snapshot(b),blocked)
  count.obstructed++
  if(m.effect==='copy'){assert.equal(q.species,132);t=where(b,w)}
  else if(m.effect==='rest'){
   if(['Insomnia','Vital Spirit'].includes(u.passive))u.passive='Run Away'
   if(u.hp===u.max)u.hp--
  }
  else if(m.effect==='substitute')u.hp=u.max
  else if(m.effect==='swap'&&v.status.ingrain)t=where(b,w)
  else if(m.name==='Winged Boots'){u.held='';delete u.status.wingedBoots}
  else if(m.name==='Siren Song')delete u.status.sirenSong
  else if(m.name==='Fluffy Tail'){delete v.status.fluffyTail;delete v.status.protect}
  else if(u.status.ingrain||u.status.bind||u.status.fluffyTail){delete u.status.ingrain;delete u.status.bind;delete u.status.fluffyTail}
  else assert.fail('unexpected rejection '+q.command)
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
 assert.equal(b.units.length,previous.units.length)
 assert.ok(!b.units.some(v=>v.wisp))
 count.noSummon++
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
 if(p.turn.ticks&&!p.turn.pivot)assert.equal(u.at,p.turn.skip??p.turn.ticks,'turn delay')
 assert.equal(b.weather,p.weather||q.sky,'sky')
 for(const a of previous.units){
  const after=unit(b,a.uid)
  if(a.reserve&&after.uid===p.turn.pivot?.uid){
   const entry=p.turn.pivot
   assert.equal(after.i,entry.at)
   assert.equal(after.at,entry.delay)
   assert.equal(after.hp,entry.hp)
   assert.equal(after.energy,entry.energy)
   assert.ok(!after.reserve)
   continue
  }
  if(after===observer&&m.name!=='Air lift')continue
  const row=p.rows.find(r=>r.uid===a.uid)
  assert.equal(after.hp,row?.hp??a.hp,'HP for '+a.uid)
  const arrival=b.events.find(e=>e.type==='arrive'&&e.uid===a.uid)
  // A knockout can trigger a separate deployment after impact. A
  // pivot may even be recalled into its fainted partner's slot.
  if(arrival&&m.name!=='Revive'){
   assert.ok(switchingMove(m)&&a.side===u.side&&(a.reserve||a.uid===u.uid&&p.turn.pivot))
   assert.ok(p.rows.some(r=>r.ko&&unit(b,r.uid).side===a.side&&unit(b,r.uid).replaced))
  }
  assert.equal(after.i,(m.name!=='Revive'?arrival?.i:null)??row?.landing??a.i,'landing for '+a.uid)
  const spent=p.berries?.find(e=>(e.takenFrom??e.uid)===a.uid)
  assert.equal(after.held,spent||row?.stopped==='Focus Sash'?'':a.held,'equipment '+a.uid)
  if(after!==u)assert.equal(after.energy,a.energy+(row?.energy||0),'EP '+a.uid)
  else if(p.turn.ep!=null)assert.equal(after.energy,p.turn.ep+(p.delay&&row?.energy||0),'caster EP')
  for(const key of Object.keys(after.status)){
   if(!a.status[key])assert.ok(row?.added.includes(key),'unreported '+key+' on '+a.uid)
  }
  for(const key of Object.keys(a.status)){
   if(!after.status[key]&&!(after===u&&a.status[key]===1))assert.ok(row?.removed.includes(key),'unreported clear '+key+' on '+a.uid)
  }
  if(after.hp&&!after.reserve&&!b.end)for(const k of statKeys){
   if(stageOf(a,k)!==stageOf(after,k))assert.ok(row?.stats?.some(s=>s.key===k),'unreported stage '+k+' on '+a.uid)
  }
  for(const stat of row?.stats||[]){
   assert.equal(stat.before,battleStat(a,stat.key,previous),'stat before '+stat.key)
   // The caster pays its current Speed delay before the last tick of
   // paralysis clears. The next Speed is displayed separately.
   const recovered=stat.key==='speed'&&after===u&&!m.delay&&a.status.paralysis===1&&!after.status.paralysis
   const atImpact=recovered?{...after,status:{...after.status,paralysis:1}}:after
   assert.equal(stat.value,battleStat(atImpact,stat.key,b),'stat at impact '+stat.key)
   assert.equal(stat.recovered,recovered?battleStat(after,stat.key,b):undefined,'stat after '+stat.key)
   assert.equal(stat.prior,stageOf(a,stat.key),'previous stage '+stat.key)
   assert.equal(stat.stage,stageOf(after,stat.key),'new stage '+stat.key)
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
 assert.equal(count.noSummon,matrix.size)
 for(const [key,n] of Object.entries(count))assert.ok(n>0,key+' never exercised')
}
console.log('Actions passed',trials.length,count)
