// First unscripted hunt, identical saved start for every Auto Catch setting.
// Record pauses as decisions. Never silently resume or count them as wins.
import assert from 'node:assert/strict'
import {offerReturn} from '../src/kanto/oak.js'
import {opening} from './kanto-guide.mjs'
import {encounter,prepareExpedition,expedition,revealExpedition,settle,leaveWild} from '../src/campaign.js'
import {auto} from '../src/ai.js'
import {catchModes,catchTurn} from '../src/auto-catch.js'
import {verify,viridian} from './kanto-path.mjs'
const n=+(process.argv[2]||25)
assert.ok(Number.isInteger(n)&&n>0)
const results={}
const field=(mode,c)=>{
 const q=prepareExpedition(c)
 revealExpedition(c,q)
 const ctx={expedition:expedition(c)},b=encounter(c,ctx)
 const app={b,c,ctx,settings:{autoCatch:mode},autoThrows:new Map()}
 const key=JSON.stringify(b.units.filter(v=>v.side).map(v=>[v.id,v.level,v.iv,v.luminous,v.nature]))
 const tally=results[mode]??={battles:0,win:0,loss:0,paused:0,offers:0,avoidable:0,caught:0,left:0,throws:0}
 tally.battles++
 let offered=false
 for(let i=0;!b.end;i++){
  assert.ok(i<300)
  // If Oak can intervene, prove that Run is legal and the catch is kept.
  // Continue the original fight to measure the cost of ignoring the advice.
  if(!offered&&offerReturn(c,b,ctx)){
   const [team,field,context]=structuredClone([c,b,ctx])
   assert.ok(leaveWild(team,field,context))
   assert.equal(team.box.length,c.box.length+b.captured.length)
   assert.equal(c.coins,team.coins)
   verify(team,field,context)
   offered=true
   tally.offers++
  }
  const choice=catchTurn(app)
  if(choice?.pause){
   tally.paused++
   verify(c,b,ctx)
   return key
  }
  b.events=[]
  auto(b,choice)
  if(choice?.catchUid!=null&&b.events.some(e=>e.type==='capture')){
   app.autoThrows.set(choice.catchUid,(app.autoThrows.get(choice.catchUid)||0)+1)
   tally.throws++
  }
 }
 tally[b.end]++
 assert.ok(b.round<48)
 const previous=c.box.length
 settle(c,b,ctx)
 verify(c)
 if(b.end==='win'){
  assert.equal(c.box.length,previous+b.captured.length)
  tally.caught+=b.captured.length
 }else{
  assert.equal(c.box.length,previous)
  tally.left+=b.captured.length
  if(offered)tally.avoidable++
 }
 return key
}
const skip=process.argv.includes('--skip')
for(const first of [1,4,7,25])for(const pick of skip?[0]:[19,69])for(let i=1;i<=n;i++){
 const c=skip?viridian(first,i*1747):opening(first,i*1747,pick).c
 const groups=catchModes.map(mode=>field(mode,structuredClone(c)))
 assert.equal(new Set(groups).size,1)
}
for(const row of Object.values(results))assert.equal(row.battles,row.win+row.loss+row.paused)
console.table(results)
