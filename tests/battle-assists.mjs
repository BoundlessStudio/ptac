// One teammate sets up an attack, then the other takes its actual turn.
// Verify the net HP change against the offered amount, including displacement,
// healing, phase caps and reactive damage. No direct-power shortcut.
import assert from 'node:assert/strict'
import {plainFight} from './combat-fixture.mjs'
import {selection} from './battle-coverage.mjs'
import {invariant} from './battle-invariants.mjs'
import {act,active,where,validTarget,unit,affected} from '../src/combat.js'
import {preview,needsWarning} from '../src/planning.js'
import {moves,moveInWeather,skies} from '../src/rules.js'
import {followThrough} from '../src/teamwork.js'
import {statExample} from '../src/stat-preview.js'

const trials=[]
const attacks=Object.values(moves).filter(m=>m.p>0)
const conditions=['plain','fall','lava','berry','guardian','shiny','marked','poison','water','contact','beacon','hazard']
for(const sky of skies)for(const m of attacks)for(const setup of ['Helping Hand','Tail Whip','Metal Sound']){
 for(const mode of conditions)trials.push({sky,m,setup,mode})
}
assert.equal(trials.length,28944)
const totals={attempted:0,offered:0,withdrawn:0,blocked:0,examples:0,risks:0,immune:0}
const offers={}
function exercise({sky,m:base,setup,mode}){
 const {b,u,g,v,observer,w,y}=plainFight({fieldLimit:3,weather:sky})
 const first=moves[setup],m=moveInWeather(base,sky)
 u.moves=[setup,'Harden','Growth','Amnesia']
 g.moves=[m.name,'Harden','Growth','Amnesia']
 u.i=48;g.i=38;g.at=1;g.speed=72;v.i=49;v.dir=3
 observer.i=77;w.i=0;y.i=10
 const t=where(b,v),dest=b.tiles[60]
 if(mode==='fall'){t.h=3;dest.h=0}
 if(mode==='lava'||mode==='marked')dest.kind='lava'
 if(mode==='berry'){v.held='Sitrus Berry';v.hp=175}
 if(mode==='guardian'){v.boss=true;v.phase=1;b.edict='tide';v.hp=Math.floor(v.max*.66)+1}
 if(mode==='shiny'){v.wild=true;v.hp=10;v.luminous=true}
 if(mode==='marked'){b.objective='capture';v.wild=true;b.mark=v.uid;v.hp=51}
 if(mode==='poison'){b.trailUid=v.uid;v.wild=true;v.status.poison=2;v.hp=48}
 if(mode==='water')for(const k of [48,49,59,60])b.tiles[k].kind='water'
 if(mode==='contact')v.passive='Poison Point'
 if(mode==='beacon'){b.goalSide=0;b.goal=60;b.goalHP=100;b.goalMax=100}
 if(mode==='hazard')for(const k of [50,60])b.tiles[k].kind='lava'
 const initial=JSON.stringify(b)
 const start=setup==='Helping Hand'?where(b,g):t
 const p=preview(b,u,first,start)
 assert.ok(p)
 const row=p.rows.find(q=>q.uid===v.uid)
 const sample=row?.stats&&statExample(b,row,p.follow)
 assert.equal(JSON.stringify(b),initial)
 assert.ok(act(b,first,start.i))
 assert.equal(active(b),g)
 const before=JSON.stringify(b)
 const offer=followThrough(b,g)
 assert.equal(JSON.stringify(b),before)
 assert.deepEqual(offer,p.follow??undefined,'offer changed on handoff')
 const aim=m.r?t:where(b,g)
 if(m.delay||m.recharge||m.target==='empty'||!validTarget(b,g,m,aim)){
  assert.equal(offer,undefined)
  totals.blocked++
  return
 }
 const check=preview(b,g,m,aim)
 assert.ok(check)
 const outcome=check.rows.find(r=>r.uid===v.uid)
 const wrong=setup!=='Helping Hand'&&m.category!==(setup==='Tail Whip'?'Physical':'Special')
 if(outcome?.immune)totals.immune++
 const unsafe=needsWarning(check)||check.rows.some(r=>r.uid===g.uid&&r.delta<0)
 if(unsafe)totals.risks++
 const friendly=affected(b,g,m,aim).some(q=>q.side===g.side)
 if(wrong||!outcome||outcome.delta>=0||unsafe||friendly)assert.equal(offer,undefined,'unhelpful or dangerous suggestion')
 else if(setup==='Helping Hand')assert.ok(offer,'a safe single attack was overlooked')
 else{
  const baseline=JSON.parse(before)
  assert.deepEqual(unit(baseline,v.uid).stages,setup==='Tail Whip'?{defense:-1}:{spDefense:-2})
  delete unit(baseline,v.uid).stages
  const unchanged=preview(baseline,unit(baseline,g.uid),m,baseline.tiles[aim.i]).rows.find(r=>r.uid===v.uid)
  assert.equal(!!offer,outcome.delta<unchanged.delta,'setup must actually improve damage')
  if(sample?.linked){
   assert.equal(sample.old,-unchanged.delta)
   assert.equal(sample.now,-outcome.delta)
   totals.examples++
  }
 }
 if(!offer){totals.withdrawn++;return}
 assert.equal(offer.i,aim.i)
 assert.equal(offer.move,m.name)
 if(mode==='shiny'){
  assert.equal(m.name,'False Swipe')
  assert.equal(outcome.hp,1)
 }
 assert.deepEqual(offer.targets,[v.uid])
 assert.equal(offer.damage,-outcome.delta)
 const hp=v.hp
 assert.ok(act(b,m,offer.i))
 invariant(b)
 assert.equal(hp-v.hp,offer.damage)
 assert.equal(v.i,outcome.landing??t.i)
 assert.ok(!g.assist)
 assert.equal(active(b),observer)
 totals.offered++
 offers[mode]=(offers[mode]||0)+1
}
const chosen=selection(trials.length),groups={}
let failures=0
for(const index of chosen){
 const q=trials[index]
 try{exercise(q);totals.attempted++}
 catch(e){
  const reason=e.message.split('\n')[0]
  groups[reason]=(groups[reason]||0)+1
  if(failures++<12)console.error('node tests/battle-assists.mjs --case='+index,q.setup,q.m.name,q.mode,q.sky,e.stack)
  if(!process.argv.includes('--diagnose'))throw e
 }
}
console.log('Partner outcomes',totals,offers,groups)
assert.equal(failures,0,'partner failures')
assert.equal(totals.attempted,chosen.length)
assert.equal(totals.attempted,totals.offered+totals.withdrawn+totals.blocked)
if(chosen.length===trials.length){
 for(const [k,n] of Object.entries(totals))assert.ok(n>0,k)
 assert.equal(offers.shiny,skies.length)
 assert.ok(!offers.poison)
 assert.ok(offers.fall&&offers.lava&&offers.marked&&offers.berry)
}
