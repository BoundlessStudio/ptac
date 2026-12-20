import {clear,helper,visit} from './kanto-path.mjs'
// A reproducible balance check using actual generated opponents and throws.
// Only positioning and throw conditions are staged. Never change a battle seed.
import assert from 'node:assert/strict'
import {expedition,encounter,roamer,travel} from '../src/campaign.js'
import {act,unit,catchGuide,captureOdds,forecast,itemMove} from '../src/combat.js'
import {localPool} from '../src/kanto/atlas.js'
import {habitats,postgame} from './kanto-fixtures.mjs'
import {species,ids} from '../src/roster.js'
import {balls,natures} from '../src/rules.js'

const runs=100000
let state=0xef30622b
// Independent input generator, so neither the game RNG nor a real save
// is needed to replay the sample.
function draw(){
 state^=state<<13;state^=state>>>17;state^=state<<5
 return (state>>>0)/4294967296
}
const int=n=>Math.floor(draw()*n)
const pct=x=>(100*x).toFixed(3)+'%'
function check(name,seen,expected,variance){
 if(variance===0){
  assert.ok(expected>0,name+' needs at least one guaranteed throw')
  assert.equal(seen,expected)
  return
 }
 const z=(seen-expected)/Math.sqrt(variance)
 assert.ok(Math.abs(z)<5,`${name} had ${seen} hits, expected ${expected}, z = ${z}`)
}
const rate=(name,seen,count,p)=>check(name,seen,count*p,count*p*(1-p))
// Use the full level cap to exercise all four random level bands.
const c=postgame(1)
function next(){
 c.seed=int(4294967296)
 c.day=1+int(100)
 c.hour=int(24)
 c.expeditions=int(1200)
}
const areas=[]
for(const place of habitats){
 const {region,id,name}=place,list=localPool(place)
 c.region=region;c.place=id
 const seen=new Set()
 let trails=0,rare=0
 for(let i=0;i<runs;i++){
  next()
  const q=expedition(c)
  if(q.rare){trails++;assert.equal(q.enemy[0],roamer(c))}
  if(q.enemy.some(id=>species[id].rarity===2))rare++
  assert.equal(q.enemy.length,new Set(q.enemy).size)
  for(const id of q.enemy)seen.add(id)
 }
 assert.equal(list.length,new Set(list).size)
 assert.deepEqual(seen,new Set(list))
 rate(name+' rare trails',trails,runs,.1)
 rate(name+' rare species',rare,runs,.1+.9*(.09+.03*region))
 areas.push({area:name,samples:runs,rareTrail:pct(trails/runs),hasRareSpecies:pct(rare/runs)})
}
console.table(areas)
// Visible encounters replace the old automatic region ambush. On a
// cleared road, both walking and flying leave the decision to the player.
const road=postgame(1)
helper(road,16);clear(road,'post');visit(road,'viridian')
for(const how of ['walk','fly'])for(let i=0;i<200;i++){
 const to=i%2?'viridian':'pallet'
 assert.ok(travel(road,to,how))
 assert.equal(road.place,to)
 assert.equal(road.expeditions,0)
 assert.equal(road.hunt,undefined)
 const q=expedition(road)
 assert.deepEqual(expedition(road),q)
}
console.log('400 return trips · 0 forced encounters')

const shiny={normal:[0,0],rare:[0,0],standard:[0,0],leader:[0,0],charm:[0,0]}
function tally(name,hit){
 const pair=shiny[name];pair[0]+=+hit;pair[1]++
}
const stats=Object.fromEntries(natures.map(n=>[n,0]))
const iv=Array.from({length:6},()=>[0,0,0,0])
const bucket=()=>({count:0,forecast:0,hits:0,variance:0})
const levels=Array.from({length:4},bucket),ballStats=Object.fromEntries(balls.map(n=>[n,bucket()]))
let total=0,observed=0,groups=0,three=0
const charmed={...c,caught:ids,seen:ids}
for(let i=0;i<runs;i++){
 next();const place=habitats[int(habitats.length)]
 c.region=place.region;c.place=place.id
 const q=expedition(c,{level:10}),ctx={expedition:q}
 const b=encounter(c,ctx),group=b.units.filter(v=>v.wild)
 const shinyGroup=group.some(v=>v.luminous)
 Object.assign(charmed,{place:c.place,region:c.region,day:c.day,hour:c.hour,seed:c.seed,expeditions:c.expeditions})
 const bonus=encounter(charmed,ctx)
 assert.equal(bonus.seed,b.seed)
 tally('charm',bonus.units.some(v=>v.wild&&v.luminous))
 for(const [j,v] of group.entries()){
  tally(j===0&&q.rare?'leader':'standard',v.luminous)
  if(v.luminous)assert.ok(unit(bonus,v.uid).luminous)
  stats[v.nature]++;v.iv.forEach((n,k)=>iv[k][n]++)
  total++
 }
 tally(q.rare?'rare':'normal',shinyGroup)
 groups+=+shinyGroup
 three+=+(group.length===3)
 const u=b.units[0],v=group[0],level=v.level-9
 const name=balls[int(balls.length)],m=itemMove(name)
 // Exercise 4 HP bands, status, time of day, every ball, held items
 // and different rounds. Leave the encounter's actual weather in place.
 b.cur=u.uid;u.i=47;v.i=49
 for(const t of b.tiles)if(t.i>=47&&t.i<=50||t.i>=58&&t.i<=61)Object.assign(t,{kind:'road',h:1,prop:''})
 b.bag[name]=1;b.round=1+int(7)
 u.held=draw()<.15?'Catching Charm':''
 v.hp=[1,Math.ceil(v.max/3),Math.ceil(v.max/2),v.max][int(4)]
 v.status=draw()<.25?{sleep:1}:{}
 const before=b.seed,p=captureOdds(b,u,v,m)
 assert.equal(catchGuide(b,u,v,m).chance,p)
 assert.equal(forecast(b,u,m,v).chance,p)
 assert.equal(b.seed,before)
 assert.ok(act(b,m,v.i),`Throw ${i} at ${v.name}`)
 const hit=b.captured.includes(v.uid),prob=p/100
 assert.equal(b.events.find(e=>e.type==='capture')?.success,hit)
 assert.equal(b.bag[name],0)
 for(const row of [levels[level],ballStats[name]]){
  row.count++;row.forecast+=prob;row.hits+=+hit;row.variance+=prob*(1-prob)
 }
 observed+=+hit
}
rate('group size',three,runs,.5)
for(const [n,count] of Object.entries(stats))rate('nature '+n,count,total,1/natures.length)
for(const [j,values] of iv.entries())values.forEach((v,k)=>rate('IV '+j+' value '+k,v,total,.25))
const miss=1-1/512,leadMiss=1-1/256
const groupMiss=rolls=>.5*(miss**rolls+miss**(2*rolls))
const expected={normal:1-miss*groupMiss(1),rare:1-leadMiss*groupMiss(1),leader:1-leadMiss,standard:1-miss,
 charm:1-(.9*miss**2+.1*leadMiss**2)*groupMiss(2)}
console.table(Object.entries(shiny).map(([kind,[hits,trials]])=>{
 rate(kind+' shiny',hits,trials,expected[kind])
 return {kind,hits,trials,observed:pct(hits/trials),expected:pct(expected[kind])}
}))
function results(label,row){
 check(label,row.hits,row.forecast,row.variance)
 return {label,throws:row.count,displayed:pct(row.forecast/row.count),caught:pct(row.hits/row.count)}
}
console.table([...levels.map((row,k)=>results('Lv. '+(9+k),row)),...balls.map(name=>results(name,ballStats[name]))])
const forecastTotal=levels.reduce((n,b)=>n+b.forecast,0)
console.log('Shiny groups',groups,'of',runs,'· Pokémon checked',total,'· throws',runs,'· predicted',pct(forecastTotal/runs),'· caught',pct(observed/runs))


