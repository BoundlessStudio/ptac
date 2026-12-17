// Repeatable sweep of the map, pin, opponent generator and save boundaries.
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {newCampaign,prepareExpedition,expedition,revealExpedition,encounter,opponentsFor,canRun,leaveWild,healAtCentre} from '../src/campaign.js'
import {auto} from '../src/ai.js'
import {expeditionHints,trackable,progress,resolveTrail} from '../src/trails.js'
import {rareTrail,mixSeed,shinyRates} from '../src/wild-odds.js'
import {validSave,restoreSave} from '../src/saves.js'
import {ids,species} from '../src/roster.js'
import {populations} from '../src/story.js'

const targets=ids.filter(trackable)
const counts={plans:0,local:0,away:0,guaranteed:0,restored:0}
const maps=new Set(),pairs=new Set()
let trial=0
for(const [region,pool] of populations.entries())for(let hour=0;hour<24;hour++)
 for(const solo of [false,true])for(const rare of [false,true]){
  const source=newCampaign(mixSeed(++trial))
  Object.assign(source,{region,hour,day:trial+1,expeditions:trial})
  source.badges=Array.from({length:region},(_,i)=>i)
  if(solo)source.order=[0]
  if((hour+region)%2){source.caught=ids.slice();source.seen=ids.slice()}
  for(const m of source.box)m.level=1+trial%55
  while(rareTrail(source)!==rare)source.seed=(source.seed+1)>>>0
  const original=prepareExpedition(source)
  maps.add(original.map)
  assert.equal(original.rare,rare)
  for(const id of targets)for(const clues of [0,1,2]){
   const c={...source,trail:id,clues:{[id]:clues}}
   const q=expedition(c),hint=expeditionHints(c,q)
   counts.plans++
   assert.equal(original.map,q.map)
   assert.equal(q.enemy.length,original.enemy.length)
   assert.equal(q.enemy[0],original.enemy[0])
   assert.equal(hint.tracks,(rare?'Rare trail · ':'Tracks of ')+species[q.enemy[0]].name)
   if(!pool.includes(id)){
    assert.equal(hint.pin,'Find habitat')
    assert.deepEqual(q,original)
    counts.away++
    continue
   }
   pairs.add(region+':'+id)
   counts.local++
   const found=q.enemy.includes(id)
   assert.equal(hint.pin,found?'In this group':clues+' / 2 clues')
   if(clues===2){assert.ok(found);counts.guaranteed++}
   else assert.deepEqual(q.enemy,original.enemy)
   assert.equal(new Set(q.enemy).size,q.enemy.length)
   const before=opponentsFor(c,{expedition:q})
   revealExpedition(c,q)
   const ctx={expedition:expedition(c)},b=encounter(c,ctx)
   const actual=b.units.filter(v=>v.wild&&v.deployed&&!v.reserve)
   assert.equal(actual.length,before.length)
   for(const [i,v] of actual.entries()){
    assert.equal(v.uid===b.trailUid,v.id===id)
    for(const k of ['id','level','nature','luminous','iv','moves'])assert.deepEqual(v[k],before[i][k])
   }
   if(clues===2&&(hour===1||hour===22)){
    const file={version:2,c,b,ctx,home:false}
    assert.ok(validSave(file))
    const restored=restoreSave(JSON.parse(JSON.stringify(file)))
    assert.equal(restored.b.trailUid,b.trailUid)
    assert.deepEqual(expedition(restored.c),ctx.expedition)
    counts.restored++
   }
   resolveTrail(c,b,q,[])
   assert.equal(progress(c),found?2:Math.min(clues+1,2))
  }
 }
assert.deepEqual(counts,{plans:336384,local:54432,away:281952,guaranteed:18144,restored:1512})
assert.equal(maps.size,40)
assert.equal(pairs.size,189)
console.log('Tracking and deployment',counts,{maps:maps.size,pairs:pairs.size})

// Recreate the four-to-one edit and the final-slot swap from the audit.
// An occasional real shiny on both sides is legal. The original result
// must never be copied, and the substitution must retain the normal rate.
const n=100000,old=newCampaign(0),stats={rare:0,edits:0,priorShiny:0,both:0,sub:0,charm:0}
// Captured from Update 30’s encounter() before the changes. Compare every
// untouched natural slot, including both palettes, in a reproducible order.
// Moves have their own checks and tracked substitutions get a fresh stream.
const baseline=createHash('sha256'),natural={total:0,shiny:0,charm:0}
for(let i=0;i<n;i++){
 const region=Math.floor(i/12500)
 const c={...old,region,day:1+i%92,hour:i%24,seed:mixSeed(0xb10fbab1^i),expeditions:i%749}
 const q=prepareExpedition(c),base=opponentsFor(c,{expedition:q})
 const colors=opponentsFor({...c,caught:ids},{expedition:q}).map(v=>v.luminous)
 const traits=base.map(v=>[v.id,v.level,v.nature,v.iv,v.luminous])
 baseline.update(JSON.stringify([q.map,q.rare,q.enemy,traits,colors])+'\n')
 natural.total+=base.length
 natural.shiny+=base.filter(v=>v.luminous).length
 natural.charm+=colors.filter(Boolean).length
 stats.rare+=+q.rare
 c.order=[0]
 assert.deepEqual(prepareExpedition(c),q)
 const id=populations[region].find(k=>!q.enemy.includes(k))
 c.trail=id
 assert.deepEqual(expedition(c).enemy,q.enemy)
 delete c.trail
 assert.deepEqual(expedition(c),q)
 stats.edits++
 c.trail=id;c.clues={[id]:2}
 const substituted=expedition(c),ctx={expedition:substituted}
 const other=opponentsFor(c,ctx),v=other.at(-1)
 const plus=opponentsFor({...c,caught:ids},ctx).at(-1)
 assert.equal(v.id,id)
 assert.ok(!v.luminous||plus.luminous)
 assert.deepEqual({...plus,luminous:v.luminous},v)
 assert.deepEqual(other.slice(0,-1),base.slice(0,-1))
 if(base.at(-1).luminous){stats.priorShiny++;stats.both+=+v.luminous}
 stats.sub+=+v.luminous;stats.charm+=+plus.luminous
 revealExpedition(c,substituted)
 delete c.trail
 assert.deepEqual(opponentsFor(c,{expedition:expedition(c)}),other)
}
const p=1/shinyRates.wild
for(const [count,expected] of [[stats.sub,p],[stats.charm,1-(1-p)**2]]){
 assert.ok(Math.abs(count-n*expected)<5*Math.sqrt(n*expected*(1-expected)))
}
assert.equal(stats.priorShiny,172)
assert.equal(stats.rare,9959)
assert.ok(stats.both<5)
assert.deepEqual(natural,{total:250219,shiny:498,charm:1008})
assert.equal(baseline.digest('hex'),'39a6a6bbb3215b28b91042c7f59698357d44399eb6b6b2176a1e041dd18e055d','Update 30 natural encounter rolls changed')
console.log('Exact Update 30 natural encounters',natural)
console.log('Stable party edits and independent substitutions',stats)

// Repeated Runs are legal. Each spends an hour, keeps a completed trail
// and produces a new seed. Visiting the Centre between hunts costs no time.
let campaign={...newCampaign(446),trail:69,clues:{69:2}}
const times=new Set(),start=24*campaign.day+campaign.hour
for(let i=0;i<500;i++){
 const q=prepareExpedition(campaign)
 revealExpedition(campaign,q)
 times.add(campaign.hunt.key)
 const ctx={expedition:expedition(campaign)},b=encounter(campaign,ctx)
 assert.ok(b.units.some(v=>v.id===69&&v.uid===b.trailUid&&v.wild))
 for(let ticks=0;ticks<12&&!canRun(b,ctx)&&!b.end;ticks++)auto(b)
 assert.ok(canRun(b,ctx))
 assert.ok(leaveWild(campaign,b,ctx))
 assert.equal(campaign.hunt,undefined)
 assert.equal(campaign.expeditions,i+1)
 assert.equal(campaign.trail,69)
 assert.equal(progress(campaign),2)
 healAtCentre(campaign)
 assert.equal(campaign.day*24+campaign.hour,start+i+1)
 const save=restoreSave(JSON.parse(JSON.stringify({version:2,c:campaign,home:true})))
 assert.ok(save)
 campaign=save.c
}
assert.equal(times.size,500)
console.log('500 consecutive Runs and reloads · 500 distinct hunts, 500 hours, 500 guaranteed Bellsprout sightings')
