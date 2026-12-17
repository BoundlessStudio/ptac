// Every damaging move crosses both HP thresholds for all ten guardian
// encounters. Compare a real impact with the projection, with and without
// an open reinforcement slot. A type immunity must leave the phase intact.
import assert from 'node:assert/strict'
import {field} from './combat-fixture.mjs'
import {invariant} from './battle-invariants.mjs'
import {selection} from './battle-coverage.mjs'
import {skies,moves,moveInWeather} from '../src/rules.js'
import {ids,species} from '../src/roster.js'
import {bosses} from '../src/story.js'
import {active,act,where,unit,effectiveness,validTarget} from '../src/combat.js'
import {preview} from '../src/planning.js'

const phases={
 frost:['Snow','Snow'],tide:['Rain','Snow'],current:['Thunder','Thunder'],storm:['Thunder','Thunder'],
 flare:['Sun','Sun'],ash:['Sandstorm','Sandstorm'],seed:['Clear','Sun'],echo:['Rain','Rain'],
 quake:['Sandstorm','Sandstorm'],mirror:['Thunder','Sun']
}
assert.deepEqual(new Set(Object.keys(phases)),new Set(Object.keys(bosses)))
const tests=[]
for(const raw of Object.values(moves).filter(m=>m.p>0)){
 const owner=ids.find(id=>species[id].learn.includes(raw.name))
 assert.ok(owner,raw.name)
 for(const key of Object.keys(phases))for(const stage of [1,2])for(const sky of skies)for(const full of [false,true]){
  tests.push({move:raw.name,owner,key,stage,sky,full})
 }
}
assert.equal(tests.length,46560)
const totals={cases:0,changed:0,immune:0,delayed:0,summoned:0,full:0,terrain:0}
const completed=new Set()
function run(i,{move,owner,key,stage,sky,full}){
 const [boss,,,,aid]=bosses[key],m=moveInWeather(moves[move],sky)
 const {b,u,v,observer}=field({
  team:[owner,25,4],enemy:full?[boss,68,9]:[boss],weather:sky,level:32,seed:760003+i,
  objective:'boss',edict:key,fieldLimit:3
 })
 assert.ok(v.boss)
 v.phase=stage
 const boundary=Math.floor(v.max*(stage===1?.66:.33))
 v.hp=boundary+1
 // The observer acts after any pending impact but before another attack.
 for(const a of b.units)if(a!==v)a.hp=a.max=600
 observer.at=(m.delay||0)+1
 u.speed=78
 u.energy=u.cap=10
 u.moves=[move,...species[owner].learn.filter(k=>k!==move).slice(0,3)]
 if(key==='current')for(const t of b.tiles)if(t.z%2===0)t.h=0
 if(key==='tide'&&stage===2&&sky!=='Snow')for(const t of b.tiles)if(t.z===4)t.kind='water'
 const aim=!m.r?where(b,u):m.target==='empty'?b.tiles[60]:where(b,v)
 assert.ok(validTarget(b,u,m,aim))
 const immune=!effectiveness(m,v)
 const before=JSON.stringify(b)
 const p=preview(b,u,m,aim)
 assert.ok(p)
 assert.equal(JSON.stringify(b),before,'projection mutated the field')
 const hit=p.rows.find(r=>r.uid===v.uid)
 assert.ok(hit,'guardian missing from preview')
 assert.equal(hit.delta,immune?0:-1,'guardian threshold')
 assert.equal(hit.phase,immune?0:stage+1)
 const original=JSON.parse(before)
 assert.ok(act(b,m,aim.i))
 invariant(b)
 assert.equal(active(b),observer)
 assert.equal(b.casts.length,0)
 assert.equal(v.hp,hit.hp)
 assert.equal(v.phase,stage+Number(!immune))
 const weather=immune?sky:phases[key][stage-1]
 assert.equal(b.weather,weather,'phase weather')
 assert.equal(p.weather??sky,weather,'forecast weather')
 assert.equal(b.night,!immune&&key==='echo')
 assert.equal(p.arrivals.length,Number(!immune&&!full))
 assert.equal(b.units.length,original.units.length+p.arrivals.length)
 for(const a of p.arrivals){
  const joined=unit(b,a.uid)
  assert.ok(joined.npc&&joined.side===v.side&&joined.hp>0&&!joined.reserve)
  assert.equal(joined.id,aid)
  assert.equal(joined.i,a.i)
  assert.equal(a.id,aid)
 }
 if(p.follow)assert.ok(unit(original,p.follow.uid),'cannot promise an action by a new arrival')
 for(const a of original.units){
  const landed=unit(b,a.uid),row=p.rows.find(r=>r.uid===a.uid)
  assert.equal(landed.hp,row?.hp??a.hp,'HP '+a.name)
  assert.equal(landed.i,row?.landing??a.i,'landing '+a.name)
 }
 const areas=new Set(Object.values(p.changes).flat())
 for(const t of b.tiles){
  const old=original.tiles[t.i]
  if(t.h!==old.h||t.kind!==old.kind||t.prop!==old.prop||!!t.burn!==!!old.burn||!!t.cloud!==!!old.cloud)
   assert.ok(areas.has(t.i),'unreported terrain at '+t.i)
 }
 if(areas.size)totals.terrain++
 if(m.delay)totals.delayed++
 if(immune)totals.immune++
 else{
  totals.changed++
  totals[full?'full':'summoned']++
  completed.add([key,stage,sky,full].join('/'))
 }
 totals.cases++
}
const trials=selection(tests.length)
let failures=0
for(const i of trials)try{run(i,tests[i])}catch(error){
 if(failures++<10)console.error('node tests/battle-phases.mjs --case='+i,JSON.stringify(tests[i]),error.stack)
 if(!process.argv.includes('--diagnose'))throw error
}
console.log('Guardian impacts',totals)
assert.equal(failures,0,'guardian cases failed')
assert.equal(totals.cases,trials.length)
if(trials.length===tests.length){
 assert.equal(completed.size,Object.keys(bosses).length*2*skies.length*2)
 assert.equal(totals.immune+totals.changed,tests.length)
 assert.equal(totals.summoned,totals.full)
 for(const [key,value] of Object.entries(totals))assert.ok(value>0,key)
}
