import {visit} from './kanto-path.mjs'
import {saveTag} from '../src/saves.js'
import {fieldParty as newCampaign} from './kanto-fixtures.mjs'
// Play complete skirmishes, including decisions at real replacement prompts.
// The regular suite crosses every map and objective. --full also crosses
// every sky, difficulty and campaign deployment size for each map/goal.
import assert from 'node:assert/strict'
import {crossOptions,selection,random,shuffled} from './battle-coverage.mjs'
import {battleRun} from './battle-runner.mjs'
import {playerDecisions} from './player-decisions.mjs'
import {optionCount,setupForIndex,actualId,optionId} from './skirmish-options.mjs'
import {battlefields} from '../src/boards.js'
import {encounter} from '../src/campaign.js'
import {createMon,species,ids,getLearn} from '../src/roster.js'
import {objectives} from '../src/combat.js'
import {setup,difficulties,customBattle} from '../src/challenges.js'
import {skies,gear,moves,coverageMove,altersStats} from '../src/rules.js'
import {storyline,bosses} from '../src/story.js'

// Retain seeds that exposed stalling, poor target choice or pathfinding
// issues in the complete sweep. Run them on every routine combat check.
const regressions=process.argv.includes('--regressions')
const replayCases=[921,1595,2625,2885,6315,7846,7860,8288,9384,9949,10287,10657,11568,12512,12816,13294,13522,14515,14554,15128,15518,16306,17344]
const settingsReplays=process.argv.includes('--settings-regressions')
const trickySettings=[
 10821, // A lone Gastly spent every recovered EP putting the banner defender to sleep.
 33011, // Repeated 1 HP pushes kept Lickitung walking to the same tile.
 87004,99204, // Rest loops around a beacon.
 91449, // Sentries shoving a lone intruder away from the exit in snow.
 119893,120276, // Contested flag with stacked speed reductions.
 199018, // Golem and Machop trade a one-tile push and walk in snow.
 204375, // Onix and Electrode both waited on a contested banner.
 220212, // Electrode and Cubone passed each other in a sunlit duel.
 259058, // Ivysaur and Vileplume could repeat Mega Drain for 48 rounds.
 289271, // Cloyster kept pushing Nidorino away from its next attack.
 339215, // Snorlax and Venomoth circled a sentry at Route 10 Pass.
 401649, // Golem waited on the Fuchsia Gym flag through repeated Confuse Rays.
 404565, // Golbat spent 48 rounds pushing Jigglypuff through snow for one HP at a time.
 430244, // Voltorb could only deal one HP at a time after three uses of Amnesia.
 439935, // Two special attackers could not finish a guarding Lickitung on Route 20.
 458961, // A timid Psyduck never stopped fleeing a slowed Gloom in practice.
 459785, // A boss copied a healing opponent that double resisted every copied hit.
 482304, // Vaporeon and Seadra cycled Haze and Agility on Route 3 Ridge.
 538241, // Chansey has the only hit on Vaporeon before Water Absorb locks the banner.
 7892,11488,15032,21246,27338,29507,29737,34309,43455,45731,48226,49412,52937,53362,55134,56045,56471,56712,58072,62592,71507,71952,72915,
 85171,85901,91097,91182,91259,96808,97578,111243,132429,133579,144933,145589,146105,146531,154399,160777,167245,174152,
 188287,191251,200472,208459,211705,215990,220312,225279,233734,235194,241179,242262,242533,244047,245272,245912,249535,251512,254727,255439,256248,
 268081,269722,273352,285352,286014,286787,294635,296575,308712,318989,322512,330902,333861,347259,348860,355232,361018,361305,372340,373976,
 374712,392539,392948,393528,394249,399887,403743,411272,418056,420275,426384,427658,442903,485631,520330,531043
]
const allSettings=settingsReplays||process.argv.includes('--settings')
const full=allSettings||regressions||process.argv.includes('--full'),diagnose=process.argv.includes('--diagnose')
const maps=battlefields.map(m=>m.id),goals=Object.keys(objectives)
const domains={map:maps,objective:goals,weather:skies,difficulty:difficulties,cap:[2,3],
 kit:['starter','coverage','stats','mixed'],night:[false,true],team:[3,4,5,6],enemy:[3,4,5,6],
 replacement:['auto','first','last','quickest'],equipment:['none','berry','varied']}
const matrix=crossOptions(domains,0x553373)
const size=allSettings?optionCount:full?maps.length*goals.length*skies.length*difficulties.length*2:matrix.size
assert.equal(size,allSettings?539136:full?22464:624)
const branches=process.argv.includes('--decisions')?playerDecisions():null
if(branches)assert.ok(!full,'Use --decisions with the 624-battle suite')
const command='node tests/battle-stress.mjs '+(branches?'--decisions ':allSettings?'--settings ':full?'--full ':'')
const trace=process.argv.includes('--trace')
const seen=[new Set(),new Set()],equipped=new Set()
const {play,report,used,history}=battleRun({trace,full,inspect:branches?.inspect})
const seedFor=i=>(Math.imul(i+7,0x9e3779b1)+(allSettings?0x3a4d8723:0x775904))>>>0
function settings(i){
 if(!full)return matrix.get(i)
 // Each consecutive block of 624 covers the complete map × objective grid.
 const roll=random(seedFor(i)),q={}
 if(allSettings){
  const settings=setupForIndex(i)
  for(const [k,values] of Object.entries(domains))if(!(k in settings))settings[k]=values[roll(values.length)]
  return settings
 }
 for(const [j,[k,values]] of Object.entries(domains).entries()){
  q[k]=values[j<5?i%values.length:roll(values.length)]
  if(j<5)i=Math.floor(i/values.length)
 }
 return q
}

function roster(id,opts,roll,side){
 const m=createMon(id,opts.level,roll(100000))
 m.bond=roll(101)
 m.skills=Array.from({length:Math.min(4,Math.floor(m.level/4))},(_,i)=>i*2+roll(2))
 const pool=opts.equipment==='berry'?['Sitrus Berry','Lum Berry','Leppa Berry']:Object.keys(gear)
 if(opts.equipment!=='none')m.held=pool[roll(pool.length)]
 if(opts.kit!=='starter'){
  const known=getLearn(m),order=shuffled(known.length,roll).map(i=>known[i])
  const bag=new Set()
  const pick=condition=>{
   const name=order.find(k=>!bag.has(k)&&condition(moves[k]))
   if(name&&bag.size<4)bag.add(name)
  }
  pick(a=>a.p>0&&a.c===1)
  if(opts.kit==='stats')pick(altersStats)
  if(opts.kit!=='mixed')pick(a=>coverageMove(species[id],a))
  pick(a=>a.p>0&&!a.delay)
  for(const k of order)if(bag.size<4)bag.add(k)
  m.moves=[...bag]
 }
 assert.ok(m.moves.length===Math.min(4,getLearn(m).length)&&m.moves.every(k=>getLearn(m).includes(k)))
 m.moves.forEach(k=>equipped.add(k))
 seen[side].add(id)
 return m
}

function stateFor(i,q){
 const seed=seedFor(i),roll=random(seed),c=newCampaign(seed)
 const rules=setup('skirmish',q.difficulty,q.map)
 const level=q.level??(q.cap===2?10:22)
 Object.assign(rules,{seed,level,objective:q.objective,weather:q.weather,night:q.night,wild:q.wild??(q.objective==='capture')})
 rules.teams=[q.team,q.enemy].map((n,side)=>{
  const group=shuffled(ids.length,roll).slice(0,n).map(i=>i+1)
  if(side&&q.objective==='boss'){
   const leader=Object.values(bosses)[roll(Object.keys(bosses).length)][0]
   if(group.includes(leader))group.splice(group.indexOf(leader),1)
   group.unshift(leader);group.length=n
  }
  group.forEach((id,j)=>rules.custom[side+'-'+j]=roster(id,{...q,level},roll,side))
  return group
 })
 const b=customBattle(rules)
 assert.equal(b.fieldLimit,q.cap);assert.equal(b.id,q.map);assert.equal(b.weather,q.weather)
 assert.equal(b.objective,q.objective);assert.equal(b.difficulty,q.difficulty)
 return {...saveTag,c,b,ctx:{kind:'skirmish',rules},home:false}
}

function bannerReplay(seed){
 const c=newCampaign(seed,[26,6,9,3,18,134],9),q=storyline.find(q=>q.key==='boulder'),ctx={main:q.n}
 visit(c,q.place)
 play({...saveTag,c,b:encounter(c,ctx),ctx,home:false},'auto')
}
const shard=process.argv.find(s=>s.startsWith('--shard='))
const parts=shard?.match(/^--shard=(\d+)\/(\d+)$/)
const rank=Number(parts?.[1]??1),workers=Number(parts?.[2]??1)
if(shard)assert.ok(allSettings&&parts&&rank>0&&rank<=workers&&workers<=optionCount)
let trials=settingsReplays?trickySettings:regressions?replayCases:selection(size).filter(i=>i%workers===rank-1)
// Run a changed objective first without filtering out unrelated setups or
// changing any shard, case ID, roster, replacement policy or seed.
const first=process.argv.find(s=>s.startsWith('--first='))
if(first){
 const objective=first.slice(8)
 assert.ok(allSettings&&Object.hasOwn(objectives,objective),'Choose a known Skirmish objective')
 const front=[],rest=[]
 for(const id of trials)(setupForIndex(id).objective===objective?front:rest).push(id)
 assert.equal(front.length+rest.length,trials.length)
 trials=front.concat(rest)
}
assert.ok(trials.length,'No cases selected')
const applied=allSettings?new Uint8Array(optionCount):null
assert.equal(new Set(trials).size,trials.length)
const failures=[],completed=new Set(),outcomes={}
const identity=({map,objective,weather,difficulty,cap})=>JSON.stringify([map,objective,weather,difficulty,cap])
for(const index of trials){
 const q=settings(index)
 try{
  const d=stateFor(index,q)
  const code=allSettings?actualId(d.b,d.ctx.rules):null
  play(d,q.replacement)
  if(allSettings){
   assert.equal(code,optionId(q))
   assert.equal(applied[code],0,'Repeated setting '+code)
   applied[code]=1
   const row=outcomes[q.objective]??={win:0,loss:0,maxRound:0}
   row[d.b.end]++
   row.maxRound=Math.max(row.maxRound,d.b.round)
  }else if(!full)matrix.pass(index)
  else{
   const key=identity(q)
   assert.ok(!completed.has(key),'duplicate full battle '+key)
   completed.add(key)
  }
 }catch(e){
  console.error(command+'--case='+index,JSON.stringify(q),e.message,JSON.stringify(history))
  if(!diagnose)throw e
  failures.push(index)
 }
 if(allSettings){
  const done=report.battles+failures.length
  if(done%1000===0){
   if(process.send)process.send({progress:done,failures:failures.length,turns:report.turns})
   else console.log('Completed',done,'of',trials.length,'settings,',failures.length,'failed')
  }
 }else if((index+1)%260===0)console.log('Played',index+1,'of',size,'battles,',report.turns,'turns,',failures.length,'failures')
}
if(allSettings){
 assert.equal(report.battles+failures.length,trials.length)
 if(process.send)process.send({report,outcomes,failures,settings:Buffer.from(applied).toString('base64'),used:[...used],equipped:[...equipped],seen:seen.map(s=>[...s])})
 else if(trials.length===size)assert.ok(!applied.includes(0),'Missing setting')
}else if(trials.length===size){
 console.log('Roster use',seen[0].size,seen[1].size,'equipped',equipped.size,'used',used.size)
 if(!failures.length){
  assert.equal(report.battles,size)
  assert.deepEqual(seen[0],new Set(ids));assert.deepEqual(seen[1],new Set(ids))
  for(const key of ['wins','losses','throws','switches','prompts','charges','reloaded'])assert.ok(report[key]>0,key)
  if(!full)console.log('Verified skirmishes',matrix.verify())
  else{
   // Enumerate the product independently of the case number decoder.
   for(const map of maps)for(const objective of goals)for(const weather of skies)
    for(const difficulty of difficulties)for(const cap of [2,3]){
     const key=identity({map,objective,weather,difficulty,cap})
     assert.ok(completed.has(key),'missing battle '+key)
    }
   console.log('Verified full battlefield combinations',completed.size)
  }
  for(const seed of [1727062939,38])bannerReplay(seed)
 }
}
if(!failures.length&&settingsReplays)assert.equal(report.battles,trickySettings.length)
if(!failures.length&&regressions)assert.equal(report.battles,replayCases.length)
if(!process.send)console.log('Simulation results',report)
branches?.summary(!failures.length&&trials.length===size)
if(failures.length&&process.send)process.exitCode=1
else assert.deepEqual(failures,[],'failed cases')
