// A fixed tape of actual commands and outcomes in the current combat rules.
// Preserve action-v40.json as evidence for the incompatible 2.1 engine.
// Replaying the commands avoids asserting that a smarter AI must make
// the old mistakes. Compare the entire simulation after every command.
import {createHash} from 'node:crypto'
import {readFileSync,writeFileSync} from 'node:fs'
import {resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
import {strict as assert} from 'node:assert'
const record=process.argv.includes('--record')
const source=record?process.argv[process.argv.indexOf('--record')+1]:'.'
const load=path=>import(pathToFileURL(resolve(source,path)))
const {wildCase}=await load('tests/kanto-wild-fixtures.mjs')
const {habitats}=await load('tests/kanto-fixtures.mjs')
const {strictAction}=await load('tests/battle-runner.mjs')
const {plan}=await load('src/ai.js')
const {catchTurn,recordCatchTurn}=await load('src/auto-catch.js')
const {active,actions,itemMove,where}=await load('src/combat.js')
// The level-up revision changed starting moves in 282 fights. Recreate
// the former loadouts for the original commands, then check today's AI
// commands against a separate recording with live loadouts.
const earlier=process.argv.includes('--before-unlocks')
// Keep both old command streams untouched. Of 6,826 old commands, 6,459 are
// replayed verbatim. Stages and capture bonuses can change the next actor
// or target. Preserve the exact prefix up to that point, with a reviewed continuation
// and state digest for those fights. A third recording uses the current planner.
const previous=earlier||process.argv.includes('--before-stages')
const tag=earlier?'combat':previous?'progress':'stages'
const tape='tests/action-'+tag+'.json'
const revisions=previous?JSON.parse(readFileSync('tests/action-stage-deltas.json','utf8')):{}
if(previous)assert.ok(!record,'The two earlier recordings are fixed')
if(tag==='progress')assert.equal(createHash('sha256').update(readFileSync(tape)).digest('hex'),
 '773cee06a3551d4710018893fa713da768b67891b5a93a208e867033c2a9ae0c')
const first=earlier&&JSON.parse(readFileSync('tests/action-first-kits.json','utf8'))
if(earlier){
 assert.equal(createHash('sha256').update(readFileSync('tests/action-first-kits.json')).digest('hex'),
  'd1bc8d74a426310f2927407148a9c727be538c6cc6eef6c7ea9ae3c63bcf1fb7')
 assert.equal(createHash('sha256').update(readFileSync(tape)).digest('hex'),
  'e022d2bc2d55825fc2ec7af3c0e5773182b7597ed0709368f19dfd8175ed5717')
 assert.equal(Object.keys(first.parties).length,habitats.length*6)
}
const {saveTag}=await load('src/saves.js')
assert.deepEqual(saveTag,{version:4,journey:'kanto-3'})
const {eventLines,impactSignals}=await load('src/field-feedback.js')
const {attackMotion,hitMotion,breakFree,restingPose,statusAccents,glance,stepPose}=await load('src/action-motion.js')
const reactions={walk:0,hp:0,cast:0,capture:0,posture:0}
function display(b){
 const before=JSON.stringify(b)
 for(const ev of b.events){
  eventLines(ev)
  const u=b.units.find(v=>v.uid===ev.uid)
  if(ev.type in reactions)reactions[ev.type]++
  if(ev.type==='hp'){
   eventLines(impactSignals(ev).hit)
   hitMotion(ev,!!(u?.turns%2))
  }
  if(ev.type==='walk'&&u)stepPose(b,u,ev)
  if(ev.type==='cast')attackMotion({actions:{melee:true,cast:true,idle:true},model:u?.transformed||u?.id},ev)
  if(ev.type==='capture'&&!ev.success)breakFree(ev)
 }
 for(const u of b.units){
  const charging=b.casts.some(c=>c.uid===u.uid)
  restingPose(u,charging)
  statusAccents(u,charging)
  glance(u,b.weather,u.turns)
 }
 assert.ok(JSON.stringify(b)===before,'Rendering a turn changed simulation state or events')
}
const rows=record?[]:JSON.parse(readFileSync(tape,'utf8'))
const clean=(k,v)=>k==='log'||k==='events'||k==='notice'?undefined:v
function pack(a){
 const code=[a.i,a.m?.name,a.target,a.passenger,a.switch,a.dir,a.intent,a.ward]
 while(code.at(-1)==null&&code.length)code.pop()
 return code.map(x=>x??null)
}
function unpack(b,[i,name,target,passenger,recall,dir,intent,ward]){
 const u=active(b)
 const m=name?(actions(u,b).find(m=>m.name===name)||itemMove(name)):undefined
 if(name)assert.equal(m?.name,name)
 return {i,m,target:target??undefined,passenger:passenger??undefined,switch:recall,dir:dir??undefined,intent,ward}
}
const totals={battles:0,turns:0,success:0,failed:0,shiny:0,tracked:0,berries:0,switches:0,delay:0,recharge:0}
const seen=new Set()
function replay(info,steps=[],result=''){
 const [place,seed,full,difficulty,seek]=info
 // These tapes predate fixed habitat ranges. Preserve the original encounter
 // level so initiative and move unlocks match the recorded actors. Full teams
 // were level 50, while three late areas used a postgame party for short teams.
 const level=full?49:['cave','r23','victory'].includes(place)?50:4
 const {b,c,ctx}=wildCase(place,seed,!!full,'play',undefined,['Relaxed','Standard','Expert'][difficulty],{track:!!seek,level})
 // Match the recorded starting bag before the Mt. Moon lantern quest.
 if(!record&&place==='moon'){
  assert.equal(ctx.expedition.duskLoan,1)
  assert.equal(b.bag['Dusk Ball'],1)
  delete b.bag['Dusk Ball']
 }
 if(earlier){
  const keys=first.parties[place+'-'+seed]
  assert.equal(keys.length,b.units.length)
  for(const [n,key] of keys.entries()){
   const [id,...moves]=first.sets[key]
   assert.equal(id,b.units[n].id)
   assert.ok(moves.length&&moves.length<=4)
   b.units[n].moves=moves
  }
 }
 // Include ordinary users of the three berries and Charizard’s
 // recognizable recharge attack. No species receives an extra slot.
 if(seed===337||seed===17){
  for(const u of b.units.filter(u=>!u.side)){
   u.held=['Sitrus Berry','Lum Berry','Leppa Berry'][u.index%3]
   if(u.id===6&&!u.moves.includes('Blast Burn'))u.moves[0]='Blast Burn'
  }
 }
 const sha=createHash('sha256')
 // Three recorded Reserve hunts predate the full-HP survey hint. Require the
 // new text on every step, then compare against the unedited recording with
 // its original briefing. Never change the actual battle or ignore any field.
 const survey=!record&&place==='reserve'&&seek
 const found=seed===1023?'You found Pikachu! ':'You found Weedle! '
 const state=()=>{
  if(survey)assert.equal(b.desc,found+'Try a Net Ball while it still has all its HP.')
  const frame=survey?{...b,desc:found+'Weaken it, then use Catch before clearing the field.'}:b
  sha.update(JSON.stringify(frame,clean)).update('\n')
 }
 const app={b,c,ctx,settings:{autoCatch:'All Wild'},autoThrows:new Map(),autoSetups:new Map()}
 if(seek){
  const target=b.units.find(v=>v.uid===b.trailUid)
  if(target){
   totals.tracked++
   if(seed%3===0)target.luminous=true
  }
 }
 totals.battles++
 state()
 for(let n=0;!b.end;n++){
  assert.ok(n<330,info.join(' ')+' stalled')
  const u=active(b)
  assert.ok(where(b,u))
  b.events=[]
  let a
  if(record){
   const hunt=seek&&!u.side&&catchTurn(app)
   a=hunt&&!hunt.pause?hunt:plan(b)
   steps.push(pack(a))
  }else{
   assert.ok(steps[n],info.join(' ')+' extra activation')
   a=unpack(b,steps[n])
  }
  seen.add(u.id)
  if(a.switch)totals.switches++
  if(a.m?.delay)totals.delay++
  if(a.m?.recharge)totals.recharge++
  strictAction(b,a)
  if(record)recordCatchTurn(app,a)
  if(!record)display(b)
  for(const ev of b.events){
   if(ev.type==='berry')totals.berries++
   if(ev.type!=='capture')continue
   if(ev.success)totals.success++
   else totals.failed++
   if(b.units.find(v=>v.uid===ev.target)?.luminous)totals.shiny++
  }
  totals.turns++
  state()
  if(!record&&b.end)assert.equal(n+1,steps.length,info.join(' ')+' early ending')
 }
 const hash=sha.digest('hex')
 if(record)rows.push([info,steps,hash])
 else assert.equal(hash,result,'mechanical change in '+info.join(' '))
}
if(record){
 const {execFileSync}=await import('node:child_process')
 const build=execFileSync(process.execPath,['--input-type=module','-e',"import {journeyBuild}from './tests/kanto-build-id.mjs';console.log(journeyBuild().id)"],{cwd:source,encoding:'utf8'}).trim()
 assert.ok(process.argv.includes('--build='+build),'Pass --build='+build+' to deliberately record a reviewed build')
 console.log('Recorded build',build)
 for(const p of habitats)for(let i=0;i<6;i++){
  replay([p.id,[17,337,43,369,104,1023][i],i%2,i%3,Number(i===2||i===3||i===5)])
 }
 writeFileSync(tape,'[\n'+rows.map(row=>JSON.stringify(row)).join(',\n')+'\n]\n')
}else{
 // At Reserve seed 369 the new Net Ball bonus catches Weedle on throw one.
 // Keep the two recorded commands through that throw. The next command
 // targeted the now-empty tile. Check the full state of each continuation.
 const reserve=earlier?[
  'ac0bca154b30ca1a16643825790b9a6f8a2720e6accbc6a1678b2db5307d49d1',2,
  [[48,null,null,null,null,0],[26,'Great Ball',31],[16,'Absorb',26],[29,null,null,null,null,2],
   [37,'Great Ball',29],[48,'Great Ball',29],[18,'Water Gun',16],[5,'Absorb',18],[3,'Fly',5],
   [48,'Great Ball',5],[18,'Great Ball',5]]
 ]:[
  'add28b0b0ffafc00c07ca27b55f899c0950676fccf8e0b6a07848760efcc97f0',2,
  [[70,'Great Ball',63],[48,'Great Ball',63],[16,'Leech Seed',48],[59,'Earthquake',70],
   [37,'Fly',59],[38,'Razor Leaf',59],[44,'Great Ball',59],[27,'Hypnosis',38],[16,'Fly',27],
   [22,'Great Ball',27],[8,'Great Ball',27]]
 ]
 let fixed=0,continued=0,unchanged=0
 for(const [info,steps,digest] of rows){
  const earlyCatch=info[0]==='reserve'&&info[1]===369
  if(earlyCatch)assert.deepEqual(steps.slice(1,3),[[47,'Net Ball',51],[70,'Net Ball',51]])
  const patch=earlyCatch?reserve:revisions[tag+'-'+info[0]+'-'+info[1]]
  if(!patch)unchanged++
  const [hash,prefix=steps.length,tail=[]]=patch||[digest]
  assert.ok(prefix>0&&prefix<=steps.length)
  if(tail.length||prefix!==steps.length)continued++
  fixed+=prefix
  replay(info,steps.slice(0,prefix).concat(tail),hash)
 }
 if(previous)assert.deepEqual({fixed,continued,unchanged},earlier?
  {fixed:3216,continued:36,unchanged:139}:{fixed:3243,continued:34,unchanged:133})
}
console.log('Combat parity',tag,habitats.length,'habitats',seen.size,'species',totals)
if(!record){
 console.log('Motion and condition cues',reactions)
 for(const [k,n] of Object.entries(reactions))assert.ok(n>0,k)
}
assert.equal(totals.battles,habitats.length*6)
for(const [key,n]of Object.entries(totals))assert.ok(n>0,key)
