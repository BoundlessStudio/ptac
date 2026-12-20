// Three different claims, checked separately. These are slot, matchup and
// arithmetic checks. Whole turns and full battles run in other scripts.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {ids,species,createMon,getLearn,derive} from '../src/roster.js'
import {evolved} from './evolution-fixture.mjs'
import {moves,types,skies,affinity,moveInWeather} from '../src/rules.js'
import {actions,affordable,forecast,speedDelay,range,movementBudget} from '../src/combat.js'
import {battleStat} from '../src/battle-stats.js'
import {plainFight} from './combat-fixture.mjs'

const {chart,roster}=JSON.parse(readFileSync(new URL('./reference-roster.json',import.meta.url)))
const weather={
 Clear:{},Rain:{Fire:.7,Water:1.25},Sun:{Fire:1.25,Water:.7},Snow:{Ice:1.25},
 Thunder:{Electric:1.3},Sandstorm:{Ground:1.2,Rock:1.2}
}
assert.deepEqual(skies.slice().sort(),Object.keys(weather).sort())
assert.deepEqual(types.slice().sort(),Object.keys(chart).sort())
assert.equal(ids.length,151)
const match=(type,def)=>def.reduce((p,t)=>p*chart[type][t],1)
let typeCount=0
for(const type of types)for(const a of types)for(const b of [null,...types]){
 if(a===b)continue
 const def=b?[a,b]:[a]
 assert.equal(affinity(type,def),match(type,def),type+' → '+def)
 typeCount++
}
assert.equal(typeCount,18*18*18)
console.log(typeCount,'type checks including both orders of every dual typing')

const decks=Object.fromEntries(ids.map(id=>[id,getLearn(evolved(id))]))
assert.equal(Object.values(decks).flat().length,3107)
assert.deepEqual(decks[132],['Transform'])
function permutations(list){
 return list.length?list.flatMap(n=>permutations(list.filter(i=>i!==n)).map(rest=>[n,...rest])):[[]]
}
function allDecks(){
 const orders=permutations([0,1,2,3])
 assert.equal(new Set(orders.map(order=>order.join())).size,24)
 let sets=0,nativeSets=0,examined=0,expected=0,energyChecks=0
 const clear={weather:'Clear'},sun={weather:'Sun'}
 const next={moves:[],energy:0,status:{},hp:60,max:100}
 for(const id of ids){
  const mon=evolved(id),names=getLearn(mon),n=names.length
  const own=species[id].learn
  assert.deepEqual(names.slice(0,own.length),own)
  const available=names.map(k=>moves[k])
  assert.equal(n,new Set(names).size)
  assert.ok(available.every(m=>m.c>=1&&m.c<=derive(mon).cap))
  for(const action of available)for(let energy=0;energy<=10;energy++){
   next.energy=energy
   assert.equal(affordable(next,action),energy>=action.c)
   energyChecks++
  }
  expected+=n*(n-1)*(n-2)*(n-3)/24
  const slots=next.moves
  for(let a=0;a<n-3;a++)for(let b=a+1;b<n-2;b++)for(let c=b+1;c<n-1;c++)for(let d=c+1;d<n;d++){
   const indices=[a,b,c,d]
   if(d<own.length)nativeSets++
   sets++
   for(const order of orders){
    slots[0]=names[indices[order[0]]];slots[1]=names[indices[order[1]]]
    slots[2]=names[indices[order[2]]];slots[3]=names[indices[order[3]]]
    // Alternate normal/sun resolution. Every move-weather pairing is
    // checked separately in matchups, including all Solar Beam exceptions.
    const field=examined%2?clear:sun
    const kit=actions(next,field)
    if(kit.length!==4)assert.fail(species[id].name+' did not return four actions')
    for(let i=0;i<4;i++){
     const want=available[indices[order[i]]],got=kit[i]
     if(got!==want&&!(field===sun&&want.name==='Solar Beam'&&got.name===want.name&&!got.delay&&got.c===want.c)){
      assert.fail(species[id].name+' · '+slots.join('/')+' · slot '+i)
     }
    }
    examined++
   }
  }
 }
 assert.equal(sets,expected);assert.equal(nativeSets,1486772);assert.equal(sets,1761448)
 assert.equal(examined,sets*24)
 assert.equal(energyChecks,3107*11)
 console.log(nativeSets,'native sets +',sets-nativeSets,'inherited sets ·',sets,'four-move sets ·',examined,'slot permutations ·',energyChecks,'EP boundaries')
}

// A flat front hit, full HP, default abilities, no other players, held
// bonuses or training. The expected chart and stats come from CSV data.
// Implement the campaign arithmetic independently of combat helpers.
function matchups(){
 checkForecasts(24,Object.fromEntries(ids.map(id=>[id,species[id].learn])),2982,1952)
 checkForecasts(55,decks,3107,2050)
}
function checkForecasts(level,lists,all,damaging){
 const {b,u,v}=plainFight()
 b.units=[u,v]
 const base=ids.map(id=>{
  const s=species[id],data=roster[id-1]
  assert.deepEqual(s.types,data.types,s.name)
  assert.deepEqual(s.base,data.base,s.name)
  const stats=derive(createMon(id,level,id*223))
  return {...stats,id,types:data.types,passive:s.passive,hp:stats.max}
 })
 let results=0,damage=0,immunities=0
 for(const sky of skies)for(const user of base){
  b.weather=sky
  Object.assign(u,user,{level,turns:1})
  for(const k of lists[u.id]){
   const m=moveInWeather(moves[k],sky)
   assert.equal(m.delay,k==='Solar Beam'&&sky==='Sun'?0:moves[k].delay)
   assert.equal(range(b,u,m),Math.min(m.r,u.passive==='Keen Eye'?99:sky==='Snow'?4:sky==='Sandstorm'?3:10))
   for(const other of base){
    Object.assign(v,other)
    const hit=forecast(b,u,m,v)
    results++
    if(m.p<=0){
     // Only check base impact here. Status immunity, positioning and actual
     // conditions on a legal recipient are checked by battle-actions.
     if(hit.power!==0||![0,1].includes(hit.mult))assert.fail(k+' on full health')
     continue
    }
    damage++
    const immune=v.passive==='Levitate'&&m.type==='Ground'||['Volt Absorb','Lightning Rod'].includes(v.passive)&&m.type==='Electric'||
      ['Water Absorb','Dry Skin'].includes(v.passive)&&m.type==='Water'||v.passive==='Flash Fire'&&m.type==='Fire'
    const fixed=k==='Seismic Toss'
    const type=immune?0:match(m.type,v.types)
    const mult=fixed&&type?1:type
    if(!mult)immunities++
    const sp=m.category==='Special'
    const a=sp?user.spAttack:user.attack,d=sp?other.spDefense:other.defense
    const same=user.types.includes(m.type),skyPower=weather[sky][m.type]??1
    // Fixed-point reference. A binary floating point 265.49999999999994
    // and 265.5 must agree on the same half-HP tie.
    let numerator=m.p*(1000+level*21)+a*460-d*500,denominator=1000
    if(same){numerator*=118;denominator*=100}
    if(user.passive==='Technician'&&m.p<=15){numerator*=13;denominator*=10}
    if(user.passive==='Iron Fist'&&k.endsWith(' Punch')){numerator*=6;denominator*=5}
    if(user.passive==='Tinted Lens'&&mult<1){numerator*=3;denominator*=2}
    if(other.passive==='Thick Fat'&&['Fire','Ice'].includes(m.type)||other.passive==='Multiscale')denominator*=2
    if(other.passive==='Dry Skin'&&m.type==='Fire'){numerator*=5;denominator*=4}
    if(other.passive==='Filter'&&mult>1){numerator*=3;denominator*=4}
    if(skyPower!==1){numerator*=Math.round(skyPower*100);denominator*=100}
    if(sky==='Sandstorm'&&other.passive==='Sand Veil'){numerator*=8;denominator*=10}
    if(!sp&&other.passive==='Intimidate'&&!['Inner Focus','Own Tempo'].includes(user.passive)){numerator*=87;denominator*=100}
    assert.ok(Number.isSafeInteger(numerator))
    const amount=Math.round(numerator*mult/denominator)
    let expected=mult?k==='Seismic Toss'?level:Math.max(1,amount):0
    if(m.name==='False Swipe'||other.passive==='Sturdy')expected=Math.min(expected,other.hp-1)
    const wrongStats=fixed?[hit.offense,hit.defense,hit.same,hit.weather,hit.angle,hit.high,hit.friendship,hit.gearBoost].some(x=>x!=null):
     hit.offense!==a||hit.defense!==d||hit.same!==same||hit.weather!==skyPower
    if(hit.power!==expected||hit.mult!==mult||mult&&wrongStats){
     assert.fail(JSON.stringify({sky,attacker:user.id,move:k,defender:other.id,expected,mult,a,d,same,skyPower,hit}))
    }
   }
  }
 }
 assert.equal(results,all*151*6);assert.equal(damage,damaging*151*6)
 assert.ok(immunities>0)
 console.log('Lv.',level,results,'species-move-opponent-weather forecasts ·',damage,'damaging rows ·',immunities,'immunities')
}

function arithmetic(){
 // 3 choices for each of five stats on each side, crossed with all
 // combinations of Guard, Reflect, Light Screen and Helping Hand, for both categories.
 const choices=['attack','defense','spAttack','spDefense','speed']
 const states=[]
 for(let i=0;i<3**5;i++){
  const stages={},scaled=[]
  choices.forEach((key,j)=>{
   const n=Math.floor(i/3**j)%3
   if(n)stages[key]=n===1?-1:1
   const rate=[1,2/3,1.5][n]
   scaled.push(j===4?95*rate:Math.round([36,30,42,24][j]*rate))
  })
  states.push({stages,scaled})
 }
 const {b,u,v}=plainFight()
 b.units=[u,v]
 let checks=0
 for(const {stages,scaled} of states){
  u.stages=stages;u.status={}
  for(const [i,k] of ['attack','defense','spAttack','spDefense','speed'].entries())assert.equal(battleStat(u,k,b),Math.round(scaled[i]))
  assert.equal(speedDelay(b,u),Math.max(37,Math.round(9500/scaled[4])))
  assert.equal(speedDelay(b,u,true),Math.max(37,Math.round(6600/scaled[4])))
  assert.equal(movementBudget(u),u.steps)
  u.status.snare=2
  assert.equal(movementBudget(u),1)
  for(const target of states)for(let mask=0;mask<16;mask++){
   u.status.help=mask&1
   v.stages=target.stages;v.status={guard:mask&2,reflect:mask&4,screen:mask&8}
   const base=1.18*(mask&1?1.5:1)*(mask&2?.5:1)
   for(const [m,a,d] of [[moves.Tackle,scaled[0],target.scaled[1]],[moves.Swift,scaled[2],target.scaled[3]]]){
    const hit=forecast(b,u,m,v)
    const mod=base*(mask&(m.category==='Physical'?4:8)?.5:1)
    const want=Math.max(1,Math.round((m.p*1315+a*460-d*500)*mod/1000))
    if(hit.power!==want||hit.offense!==a||hit.defense!==d)assert.fail(JSON.stringify({stages,target,mask,move:m.name,want,hit}))
    checks++
   }
  }
 }
 assert.equal(checks,3**10*16*2)
 console.log(checks,'physical and special damage calculations across all 59,049 pairs of −1/0/+1 stage states')
}
const selection=process.argv.slice(2)
for(const fn of [matchups,arithmetic,allDecks])if(!selection.length||selection.includes(fn.name))fn()
if(selection.some(s=>!['matchups','arithmetic','allDecks'].includes(s)))throw Error('Unknown catalogue check')
