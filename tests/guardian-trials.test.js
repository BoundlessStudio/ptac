import {test} from 'node:test'
import assert from 'node:assert/strict'
import {guardians,guardianProgress,sanctuaries,completeDex} from '../src/collection.js'
import {contract,encounter,settle,need,missionSeed} from '../src/campaign.js'
import {ids,species} from '../src/roster.js'
import {contextOf as ctxFor,bosses,guardianPhases} from '../src/story.js'
import {save,clear,visit,helper,eight,verify} from './kanto-path.mjs'
import {postgame,fieldParty} from './kanto-fixtures.mjs'
import {unmet} from '../src/kanto/progress.js'
import {rewardLines} from '../src/kanto/rewards.js'
import {rng} from '../src/rules.js'
import {mixSeed,shinyDenominator} from '../src/wild-odds.js'
import {act,unit,where,goalTitle,forecast} from '../src/combat.js'
import {captureHint,inspectContent,missionContent} from '../src/ui.js'
import {victoryDetail} from '../src/objectives.js'
import {moves} from '../src/rules.js'
import {preview,targetPoints} from '../src/planning.js'
import {aimHUD} from '../src/tactical-ui.js'
import {validSave,restoreSave} from '../src/saves.js'
import {field} from './combat-fixture.mjs'

const copy=value=>JSON.parse(JSON.stringify(value))
let prepared
function endgame(seed=483){
 if(!prepared){
  const c=postgame()
  for(const key of ['warden','notebook','casefile','pallet0','pallet1','pallet2','research','trace'])clear(c,key,{check:false})
  for(const id of [95,18])helper(c,id,35)
  verify(c)
  prepared=c
 }
 return {...structuredClone(prepared),seed}
}
function resolve(c,q,result='win'){
 visit(c,q.place)
 const ctx=ctxFor(q)
 assert.equal(need(c,q),'')
 const b=encounter(c,ctx)
 const state=save(c,b,ctx)
 assert.ok(validSave(state))
 assert.equal(unit(b,b.mark).id,q.enemy[0])
 assert.equal(unit(b,b.mark).luminous,false)
 b.end=result
 const r=settle(c,b,ctx)
 assert.ok(validSave(state))
 const prior=copy(c)
 assert.equal(settle(c,b,ctx),r)
 assert.deepEqual(copy(c),prior)
 const saved=restoreSave(copy(state))
 assert.ok(saved)
 settle(saved.c,saved.b,saved.ctx)
 assert.deepEqual(copy(saved.c),prior)
 return {r,b,saved}
}
test('Moltres previews show the phase limit only when it really cuts a hit short',()=>{
 for(const [skill,ep] of [['Bubble',1],['Hydro Pump',3]])for(const capped of [true,false]){
  const {b,u,v,observer}=field({team:[55,18,62],enemy:[146,78],objective:'boss',edict:'flare',weather:'Rain',level:47})
  observer.at=1
  u.moves=['Bubble','Hydro Pump'];u.spAttack=96
  v.max=577;v.hp=577
  const m=moves[skill],t=where(b,v),full=forecast(b,u,m,v).power
  assert.equal(m.c,ep)
  assert.ok(full>64&&full<=197)
  v.hp=380+(capped?64:full)
  const p=preview(b,u,m,t),row=p.rows.find(r=>r.uid===v.uid)
  const html=aimHUD({b,skill:m,target:v.i,points:targetPoints(b,u,m),optionsInRange:[v]},t,p)
  assert.equal(html.includes('Phase 2 hit limit'),capped)
  assert.equal(row.delta,capped?-64:-full)
  assert.ok(act(b,m,t.i))
  assert.equal(v.hp,380)
  assert.equal(v.phase,2)
 }
})
test('Earning Moltres’s respect and Senior Researcher awards five Ultra Balls and lists them once',()=>{
 const c=eight(fieldParty(172),{check:false})
 clear(c,'warden')
 c.bond.Research=13
 const before=c.bag['Ultra Ball']||0
 const {r,saved}=resolve(c,sanctuaries(146)[0])
 assert.equal(c.bond.Research,15)
 assert.equal(c.bag['Ultra Ball']-before,5)
 assert.equal(saved.c.bag['Ultra Ball']-before,5)
 const lines=rewardLines(r.extras.filter(line=>line!=='Charcoal'))
 assert.deepEqual(lines,['Research +2','Senior Researcher','Ultra Ball ×5'])
})
for(const id of guardians){
 const [first,last]=sanctuaries(id)
 const title=species[id].name+' · '+first.title+' then '+last.title
 test('Respect first and trust after the League · '+title,()=>{
  const c=endgame()
  const before=guardianProgress(c,id),owned=c.box.length
  assert.equal(before.wins,0)
  const n=c.bag[before.gift]||0
  const loss=resolve(c,first,'loss')
  assert.equal(guardianProgress(c,id).wins,0)
  assert.ok(!c.caught.includes(id)&&!loss.r.guardian)
  assert.equal(c.bag[before.gift]||0,n)
  const a=resolve(c,first)
  assert.equal(a.b.firstEdict,undefined)
  assert.equal(goalTitle(a.b),'Earn '+species[id].name+'’s respect')
  assert.ok(a.b.log.includes(first.title+' · '+goalTitle(a.b)+'.'))
  assert.match(victoryDetail(a.b),/respect/)
  for(const [b,pattern] of [[a.b,/both encounters/],[loss.b,/both encounters/]]){
   const profile=inspectContent(b,unit(b,b.mark)),mission=missionContent(b)
   assert.match(captureHint(b),pattern)
   assert.match(profile,/Legendary Pokémon/)
   assert.ok(profile.includes(captureHint(b))&&mission.includes(captureHint(b)))
   assert.match(mission,/Legendary encounter/)
   assert.doesNotMatch(profile+mission,/Trained|Trainer battle/)
  }
  assert.equal(a.r.respect,species[id].name)
  assert.equal(a.r.guardian,undefined)
  assert.ok(a.r.extras.includes(before.gift)&&a.r.text.includes(last.title))
  assert.equal(c.bag[before.gift],n+1)
  assert.ok(c.seen.includes(id)&&!c.caught.includes(id))
  assert.equal(c.box.length,owned)
  assert.equal(guardianProgress(c,id).wins,1)
  assert.equal(a.r.arrivals.length,0)
  const afterFirst=copy(c)
  // A duplicate settlement or replay of the same site cannot buy trust.
  assert.equal(unmet(c,first),'Complete')
  const stale=copy(a.b)
  delete stale.reward
  assert.equal(settle(c,stale,ctxFor(first)).coins,0)
  assert.deepEqual(copy(c),afterFirst)
  const mid=a.saved.c
  const next=contract(mid,ctxFor(last))
  assert.equal(next.trial.previous,first.edict)
  assert.ok(next.level>first.level)
  assert.equal(next.level,54)
  assert.equal(resolve(mid,last,'loss').r.arrivals.length,0)
  assert.equal(guardianProgress(mid,id).wins,1)
  visit(mid,last.place)
  const joinedDay=mid.day
  const z=resolve(mid,last)
  assert.equal(z.b.firstEdict,first.edict)
  assert.equal(z.b.edict,last.edict)
  assert.equal(goalTitle(z.b),'Earn '+species[id].name+'’s trust')
  assert.ok(z.b.log.includes(last.title+' · '+goalTitle(z.b)+'.'))
  assert.match(victoryDetail(z.b),/trust/)
  assert.match(captureHint(z.b),/will join you without a Poké Ball/)
  assert.ok(inspectContent(z.b,unit(z.b,z.b.mark)).includes(captureHint(z.b)))
  assert.ok(missionContent(z.b).includes(captureHint(z.b)))
  assert.deepEqual(guardianPhases(z.b),guardianPhases(next))
  assert.match(z.b.desc,/⅔ HP · .* returns .*⅓ HP · /)
  assert.equal(guardianProgress(mid,id).wins,2)
  assert.ok(mid.seen.includes(id)&&mid.caught.includes(id))
  assert.equal(z.r.guardian,species[id].name)
  assert.equal(mid.box.length,owned+1)
  assert.equal(mid.order.length,6)
  assert.deepEqual(z.r.arrivals,[{index:owned,first:true}])
  const m=mid.box.at(-1)
  assert.equal(m.id,id)
  assert.equal(m.level,next.level)
  assert.deepEqual(m.met,{guardian:true,place:last.place,map:last.map,day:joinedDay,level:next.level,ball:''})
  assert.equal(m.nature,unit(z.b,z.b.mark).nature)
  assert.deepEqual(m.iv,unit(z.b,z.b.mark).iv)
  const final=copy(mid)
  const duplicate=copy(z.b)
  delete duplicate.reward
  assert.equal(settle(mid,duplicate,ctxFor(last)).arrivals.length,0)
  assert.deepEqual(copy(mid),final)
  assert.equal(mid.box.filter(m=>m.id===id).length,1)
 })
 test('Recruitment is locked until both milestones · '+title,()=>{
  const c=eight(fieldParty(172),{check:false})
  if(id<150){
   clear(c,'warden')
   assert.equal(unmet(c,first),'')
   const a=resolve(c,first)
   assert.equal(a.r.respect,species[id].name)
   assert.ok(a.r.text.includes('After the League'))
  }else assert.match(unmet(c,first),/Champion/)
  assert.match(unmet(c,last),/Champion/)
  const post=endgame()
  assert.ok(unmet(post,last).includes(first.title))
  // Even a forged result cannot skip the first battle.
  visit(post,last.place)
  const ctx=ctxFor(last),b=encounter(post,ctx)
  assert.ok(!validSave(save(post,b,ctx)))
  const before=copy(post)
  b.end='win'
  assert.equal(settle(post,b,ctx).arrivals.length,0)
  assert.deepEqual(copy(post),before)
  const imported=save(post)
  imported.c.caught.push(id)
  assert.equal(restoreSave(imported),null)
 })
 test('A shiny roll belongs to the new recruit alone · '+title,()=>{
  const c=endgame()
  resolve(c,first)
  const ctx=ctxFor(last)
  assert.equal(shinyDenominator(id),4096)
  visit(c,last.place)
  for(c.seed=1;c.seed<100000;c.seed++){
   const key=missionSeed(c,ctx,last)
   if(rng(mixSeed(key^0x27d4eb2f))()<1/4096)break
  }
  assert.ok(c.seed<100000)
  const {b,saved}=resolve(c,last)
  assert.equal(unit(b,b.mark).luminous,false)
  assert.equal(c.box.at(-1).luminous,true)
  assert.equal(saved.c.box.at(-1).luminous,true)
  assert.equal(saved.c.box.filter(m=>m.id===id).length,1)
 })
 test('Trial uses the previous arena at ⅔ HP and the local finale at ⅓ HP · '+title,()=>{
  for(const phase of [1,2]){
   const {b,u,v,observer}=field({enemy:[id],objective:'boss',edict:last.edict,fieldLimit:3})
   b.firstEdict=first.edict
   v.phase=phase
   v.hp=Math.floor(v.max*(phase===1?.66:.33))+1
   u.moves[0]='Tackle'
   observer.at=1
   const target=where(b,v)
   const before=copy(b),p=preview(b,u,moves.Tackle,target)
   assert.deepEqual(copy(b),before)
   assert.ok(act(b,moves.Tackle,target.i))
   const rule=bosses[phase===1?first.edict:last.edict]
   assert.ok(b.events.some(e=>e.phase===phase+1&&e.name===rule[1]))
   assert.equal(v.phase,phase+1)
   const hit=p.rows.find(r=>r.uid===v.uid)
   assert.equal(hit.phase,v.phase)
   assert.equal(hit.phaseCapped,true)
   assert.equal(p.weather??before.weather,b.weather)
   assert.equal(p.arrivals[0]?.id,rule[4])
   assert.equal(b.units.at(-1).id,rule[4])
   assert.ok(b.log.some(row=>row===b.units.at(-1).name+' came to help '+v.name+'!'))
   assert.ok(b.log.includes('Phase '+(phase+1)+' · '+guardianPhases(b)[phase-1].split(' HP · ')[1]))
  }
 })
 test('Mid-battle history and briefing refresh without changing the encounter · '+title,()=>{
  const c=endgame()
  for(const q of [first,last]){
   visit(c,q.place)
   const ctx=ctxFor(q),b=encounter(c,ctx)
   const messages=guardianPhases(b)
   for(const line of messages)assert.ok(b.desc.includes(line))
   const d=copy(save(c,b,ctx)),before=copy(d)
   d.b.desc=q.details+' The lake freezes in rings.'
   d.b.log.unshift('Phase 3 · Old summary','Phase 2 · Old summary')
   d.b.log[d.b.log.length-1]=q.title+' · Earn the legendary Pokémon’s trust.'
   const got=restoreSave(d)
   assert.ok(got)
   const rows=messages.map((msg,i)=>'Phase '+(i+2)+' · '+msg.split(' HP · ')[1])
   before.b.log.unshift(...rows.reverse())
   assert.deepEqual(got,before)
   assert.deepEqual(restoreSave(copy(got)),got)
   resolve(c,q)
  }
 })
}

test('A guardian can finish the Pokédex, with only the second victory awarding the last entry',()=>{
 const c=endgame(350),id=151
 c.order=[0,1,2,3]
 for(const guardian of guardians.slice(0,-1)){
  for(const q of sanctuaries(guardian))resolve(c,q)
 }
 c.order=[0,1,2,3]
 c.caught=ids.filter(i=>i!==id);c.seen=c.caught.slice()
 const [one,two]=sanctuaries(id)
 const a=resolve(c,one)
 assert.equal(completeDex(c),false)
 assert.equal(a.r.respect,'Mew')
 for(const m of c.box)m.level=55
 assert.equal(contract(c,ctxFor(two)).level,54)
 const {r}=resolve(c,two)
 assert.equal(completeDex(c),true)
 assert.equal(r.arrivals[0].first,true)
 assert.equal(c.box[c.order.at(-1)].id,id)
 assert.equal(c.order.length,5)
})
test('Only paired sanctuary fields accept returning guardian effects',()=>{
 const c=endgame(),[first,last]=sanctuaries(144)
 resolve(c,first)
 const ctx=ctxFor(last),b=encounter(c,ctx)
 for(const firstEdict of ['missing','seed','storm','echo',null,undefined]){
  assert.ok(!validSave(save(c,{...b,firstEdict},ctx)))
 }
 const paired=save(c,b,ctx)
 assert.ok(validSave(paired))
 assert.ok(!validSave({...paired,ctx:ctxFor(first)}))
 assert.ok(!validSave({...paired,b:{...paired.b,practice:true}}))
 const initial=copy(c)
 const practice=field({enemy:[151],objective:'boss',edict:'echo',practice:true}).b
 practice.end='win'
 assert.equal(settle(c,practice,{kind:'sandbox'}).arrivals.length,0)
 assert.deepEqual(copy(c),initial)
})
