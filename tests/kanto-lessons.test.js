import test from 'node:test'
import assert from 'node:assert/strict'
import {fresh,clear,save,viridian,verify,visit} from './kanto-path.mjs'
import {follow} from './kanto-guide.mjs'
import {replayLesson,recommendation,noteAction,renderGuidance,lessonResult} from '../src/kanto/oak.js'
import {validSave,restoreSave} from '../src/saves.js'
import {catalogByKey,contextOf} from '../src/story.js'
import {encounter,settle} from '../src/campaign.js'
import {active,unit,actions,movement,goalHelp,goalTitle,where,act,move,validTarget,switchPokemon,itemMove,undo,wait} from '../src/combat.js'
import {planPositions} from '../src/positions.js'
import {readMoves} from '../src/move-reading.js'
import {preview} from '../src/planning.js'
import {followThrough} from '../src/teamwork.js'
import {moves} from '../src/rules.js'

test('All five replay battles save independently of campaign progress and inventory, even with the wrong original team size',()=>{
 for(const starter of [1,4,7,25]){
  const c=viridian(starter,62)
  c.bag={};c.box[0].condition=.25
  const source=structuredClone(c)
  for(const key of ['duel','catch','catch2','relay','forest']){
   const {b,ctx}=replayLesson(c,key)
   assert.equal(ctx.replay,true)
   assert.equal(b.tutorial,key)
   verify(c,b,ctx)
   assert.ok(!validSave(save(c,{...b,id:(b.id+1)%40},ctx)))
   assert.ok(!validSave(save(c,{...b,place:'plains'},ctx)))
   assert.ok(!validSave(save(c,{...b,tutorial:'other'},ctx)))
   assert.ok(!validSave(save(c,b,{...ctx,replay:1})))
   assert.ok(!validSave(save(c,b,{...ctx,fromForest:'true'})))
   if(key!=='forest')assert.ok(!validSave(save(c,{...b,pairDrill:true},ctx)))
   const path=[]
   for(let i=0;i<100&&!b.end;i++){
    follow(b,path)
    verify(c,b,ctx)
   }
   assert.ok(b.end,key)
   settle(c,b,ctx)
   assert.deepEqual(c,source,key)
  }
 }
})

test('Oak’s Forest demonstration is based on a real stat drop, a physical attack and a live preview. Reload keeps the opening.',()=>{
 for(const first of [1,4,7,25]){
  const c=viridian(first,221+first)
  visit(c,'forest')
  const {b,ctx}=replayLesson(c,'forest')
  ctx.fromForest=true
  const path=[]
  assert.match(goalTitle(b),/Tail Whip/)
  assert.match(goalHelp(b),/physical/)
  const rat=active(b),target=unit(b,b.mark)
  assert.equal(rat.id,19)
  assert.equal(target.id,13)
  assert.equal(b.tiles[target.i].kind,'grass')
  assert.ok(!b.tiles[target.i].prop)
  assert.equal(recommendation({b,mode:'move'}).title,'Set up Pidgey')
  const start=preview(b,rat,moves['Tail Whip'],where(b,target))
  assert.equal(start.follow?.move,'Quick Attack')
  assert.equal(start.follow?.bonus,'defenseDown')
  follow(b,path)
  assert.equal(target.stages.defense,-1)
  assert.ok(!b.end)
  const d=restoreSave(JSON.parse(JSON.stringify(save(c,b,ctx))))
  const bird=active(d.b),suggestion=followThrough(d.b,bird)
  assert.equal(bird.id,16)
  assert.equal(suggestion.move,'Quick Attack')
  const plan=where(d.b,unit(d.b,target.uid))
  const noDrop=structuredClone(d.b)
  delete unit(noDrop,b.mark).stages
  assert.ok(!followThrough(noDrop,active(noDrop)))
  const normal=preview(noDrop,active(noDrop),moves['Quick Attack'],noDrop.tiles[plan.i])
  const expected=-normal.rows.find(row=>row.uid===b.mark).delta
  assert.ok(suggestion.damage>expected)
  assert.ok(act(noDrop,moves['Quick Attack'],plan.i))
  assert.ok(!noDrop.pairHit&&!noDrop.end)
  const special=structuredClone(d.b)
  active(special).moves[0]='Gust'
  assert.ok(where(d.b,bird).h>where(d.b,target).h)
  const lower=structuredClone(d.b)
  active(lower).i=25
  assert.match(recommendation({b:lower,mode:'move',paths:new Map()}).text,/physical/)
  assert.ok(act(special,moves.Gust,plan.i))
  assert.ok(!special.pairHit&&!special.end)
  follow(d.b,path)
  assert.equal(d.b.end,'win')
  assert.equal(d.b.actions,2)
  assert.equal(d.b.pairHit,true)
  assert.equal(d.b.reason,'Coordinated attack landed')
  verify(c,d.b,ctx)
  assert.equal(c.side.length,0)
  const live=contextOf(catalogByKey.forestClinic)
  const challenge=encounter(c,live)
  assert.equal(challenge.pairDrill,undefined)
  assert.ok(!validSave(save(c,{...challenge,pairDrill:true},live)))
  assert.ok(!validSave(save(c,{...challenge,pairHit:true},live)))
  assert.ok(!validSave(save(c,challenge,{...live,fromForest:true})))
  verify(c,challenge,live)
 }
})

test('Opening Moves first in Pallet directs all four starters to Walk, then the actual next action',()=>{
 for(const starter of [1,4,7,25]){
  const c=fresh(starter,43),ctx=contextOf(catalogByKey.duel),b=encounter(c,ctx)
  if(active(b).side)follow(b)
  const u=active(b),v=b.units.find(m=>m.side),moves=actions(u,b)
  assert.equal(u.id,starter)
  assert.deepEqual(moves.map(m=>m.name),[starter===25?'Iron Tail':'Tackle'])
  assert.ok(!validTarget(b,u,moves[0],where(b,v)))
  const tip=recommendation({b,mode:'skills',paths:new Map()})
  assert.equal(tip.cmd,'move')
  assert.ok(tip.title.includes(moves[0].name))
  assert.match(tip.text,/Walk.*gold footprints/)
  assert.ok(tip.text.includes(v.name))
  const step=recommendation({b,mode:'move',paths:movement(b,u)})
  assert.ok(step.walk&&move(b,step.cell))
  const next=recommendation({b,mode:'skills'})
  if(validTarget(b,u,moves[0],where(b,v)))assert.equal(next.cmd,'aim:'+moves[0].name)
  else{
   assert.equal(next.cmd,'wait')
   assert.match(next.text,/End Turn/)
  }
  verify(c,b,ctx)
 }
})

test('Oak recommends Compare positions for reachable throws and stops suggesting it once the trainer has walked',()=>{
 for(const starter of [1,4,7,25]){
  const c=fresh(starter,43)
  clear(c,'duel')
  const b=encounter(c,contextOf(catalogByKey.catch))
  if(active(b).side)follow(b)
  const u=active(b),v=unit(b,b.mark),skill=itemMove('Poké Ball')
  const app={b,mode:'aim',skill}
  assert.ok(!validTarget(b,u,skill,where(b,v)))
  const options=planPositions(b,skill).byUnit.get(v.uid)
  assert.ok(options.size)
  const tip=recommendation(app)
  assert.equal(tip.cmd,'compare')
  assert.match(tip.text,/Compare positions/)
  const far=[...movement(b,u).keys()].find(i=>!options.has(i))
  assert.ok(move(b,far))
  assert.ok(!validTarget(b,u,skill,where(b,v)))
  const retry=recommendation(app)
  assert.equal(retry.cmd,'back')
  assert.match(retry.text,/Undo/)
  assert.doesNotMatch(retry.text,/Compare positions|Walk/)
 }
})

test('Pikachu’s lesson distinguishes a status preview, damage, and the final Throw button',()=>{
 const c=fresh(25,43)
 clear(c,'duel')
 const b=encounter(c,contextOf(catalogByKey.catch))
 if(active(b).side)follow(b)
 const u=active(b),v=unit(b,b.mark),skill=itemMove('Poké Ball')
 const step=recommendation({b,mode:'move',paths:movement(b,u)})
 assert.ok(move(b,step.cell))
 const aim=name=>{
  const skill=actions(u,b).find(m=>m.name===name)
  const projection=preview(b,u,skill,where(b,v))
  return recommendation({b,mode:'aim',skill,target:v.i,projection})
 }
 const status=aim('Thunder Wave')
 assert.equal(status.cmd,'confirm')
 assert.match(status.title+' '+status.text,/PAR.*paralysis.*catch/i)
 assert.doesNotMatch(status.text,/HP/)
 assert.match(aim('Thunderbolt').text,/HP/)
 b.bag['Poké Ball']=1
 const projection=preview(b,u,skill,where(b,v))
 assert.ok(projection?.rows[0].chance)
 const tip=recommendation({b,mode:'aim',skill,target:v.i,projection})
 assert.equal(tip.cmd,'confirm')
 assert.match(tip.text,/Throw/)
 assert.doesNotMatch(tip.text,/Confirm|try again/)
})

test('Pass the baton keeps Switch first even in Moves, then suggests Undo after a stray step',()=>{
 const c=fresh(25,43)
 for(const k of ['duel','catch','catch2'])clear(c,k)
 const ctx=contextOf(catalogByKey.relay),b=encounter(c,ctx)
 const tip=()=>recommendation({b,mode:'skills',matchRead:readMoves(b)})
 assert.equal(tip().cmd,'switch')
 assert.ok(move(b,48))
 assert.equal(tip().cmd,'move')
 assert.match(tip().text,/Undo.*Switch/)
 const view=readMoves(b)
 assert.equal(view.best.m.name,'Thunderbolt')
 assert.equal(view.best.direct,false)
 assert.ok(!view.best.risk&&view.best.hit.delta<0)
 assert.ok(undo(b))
 assert.equal(tip().cmd,'switch')
 assert.ok(switchPokemon(b,3))
 // Recall Pidgey for Pikachu, then walk to a spot where only a splash can reach.
 assert.ok(switchPokemon(b,1))
 for(let i=0;i<6&&active(b).side;i++)follow(b)
 assert.ok(wait(b))
 assert.equal(active(b).id,25)
 assert.ok(move(b,23))
 const next=tip(),{best,v}=readMoves(b)
 assert.equal(best.direct,false)
 assert.equal(next.cmd,'aim:Thunderbolt')
 assert.ok(next.text.includes(v.name))
 assert.ok(act(b,best.m,best.aim))
 assert.equal(b.end,'win')
 assert.equal(b.relayHit,true)
 verify(c,b,ctx)
})

test('Guidance reacts to missed targets, nearby allies, choosing Guard and switching after a step',()=>{
 const c=viridian()
 const {b}=replayLesson(c,'catch')
 if(active(b).side)follow(b)
 const u=active(b),foe=unit(b,b.mark)
 assert.equal(u.side,0)
 foe.i=u.i+1
 const app={b,mode:'aim',points:new Map([[foe.uid,1]]),skill:moves['False Swipe'],target:u.i,projection:{cells:[u.i]}}
 assert.equal(recommendation(app).cmd,'aimAt:'+foe.uid)
 app.projection={cells:[foe.i],risks:[u.uid]}
 assert.equal(recommendation(app).cmd,'back')
 app.projection={cells:[foe.i],objectiveRisk:true}
 assert.equal(recommendation(app).cmd,'back')
 assert.equal(recommendation({b,mode:'guard'}).title,'Choose a facing')
 assert.equal(recommendation({b,mode:'items'}),undefined)
 const relay=replayLesson(c,'relay').b
 const u2=active(relay)
 u2.moved=true
 assert.notEqual(recommendation({b:relay,mode:'move'}).cmd,'switch')
 u2.undo=[u2.i,u2.dir,u2.hp,{...u2.status},[...relay.log]]
 assert.equal(recommendation({b:relay,mode:'move'}).cmd,'move')
 const link=replayLesson(c,'forest').b
 const user=active(link)
 const remote=structuredClone(link)
 unit(remote,remote.mark).i=42
 assert.equal(recommendation({b:remote,mode:'move',paths:new Map()}).cmd,'wait')
 user.moves=['Quick Attack']
 assert.match(recommendation({b:link,mode:'move'}).text,/Defense/)
 noteAction(link,user,[{type:'cast',uid:user.uid}])
 assert.equal(recommendation({b:link,mode:'move'}).title,'Within reach')
})

test('HUD coach announces a new instruction just once, marks the right command and clears it when the turn ends',t=>{
 const c=viridian(),b=replayLesson(c,'duel').b,u=active(b)
 let box,creates=0
 const lit=new Set()
 const root={querySelectorAll:()=>[...lit].map(x=>({classList:{remove:()=>lit.delete(x)}})),
  querySelector:q=>q==='.oak-coach'?box:{classList:{add:()=>lit.add(q)}},
  append:el=>{box=el}}
 t.after(()=>{delete globalThis.document;delete globalThis.CSS})
 globalThis.CSS={escape:s=>s}
 globalThis.document={createElement(tag){
  assert.equal(tag,'aside')
  creates++
  const el={dataset:{},setAttribute:(k,v)=>el[k]=v,remove:()=>{box=undefined},
   querySelector:()=>({insertAdjacentHTML:(at,html)=>{el.innerHTML+=html}})}
  return el
 }}
 const app={b,player:()=>true,mode:'skills',hud:root,float:{querySelectorAll:()=>[],querySelector:()=>null},paths:movement(b,u)}
 assert.equal(renderGuidance({b:{}}),undefined)
 renderGuidance(app)
 assert.equal(box['aria-live'],'polite')
 assert.match(box.innerHTML,/oak-quick/)
 assert.equal(box.dataset.cue,'move')
 assert.ok(lit.has('[data-act="move"]'))
 renderGuidance(app);assert.equal(creates,1)
 app.mode='move'
 const id=renderGuidance(app)
 assert.equal(box.dataset.cell,id)
 assert.ok(box.innerHTML.includes('data-act="oakWalk:'+id+'"'))
 assert.ok(box.innerHTML.includes('aria-label="Move '+u.name+' to the gold footprints"'))
 assert.equal(creates,2)
 app.mode='aim';app.skill=actions(u,b)[0]
 renderGuidance(app);assert.equal(box.className,'oak-coach preview')
 app.acting=true;renderGuidance(app);assert.equal(box,undefined)
 app.acting=false;app.mode='items';renderGuidance(app);assert.equal(box,undefined)
})

test('Oak distinguishes doing the task, another tactic, a skip and a replay. A win alone cannot certify a skill',()=>{
 const c=viridian(1,43)
 assert.equal(lessonResult({end:'win'}),undefined)
 for(const key of ['duel','catch','catch2','relay','forest']){
  const {b,ctx}=replayLesson(c,key)
  assert.equal(lessonResult(b),undefined)
  for(let n=0;!b.end&&n<80;n++)follow(b)
  assert.equal(b.end,'win',key)
  const proof=lessonResult(b)
  assert.equal(proof.shown,true,key)
  const d=restoreSave(JSON.parse(JSON.stringify(save(c,b,ctx))))
  assert.deepEqual(lessonResult(d.b),proof)
  b.coach={quiet:true}
  assert.equal(lessonResult(b),undefined)
  b.coach={}
  const unearned=lessonResult(b)
  assert.ok(!unearned.shown&&unearned.message.length>24)
  assert.ok(!validSave(save(c,{...b,coach:{placed:1}},ctx)))
  if(key==='duel'){
   b.coach.confirmed=true
   assert.match(lessonResult(b).message,/approach/)
   b.coach.placed=b.coach.otherStep=true
   assert.match(lessonResult(b).message,/route worked/)
  }else if(key.startsWith('catch')){
   b.coach.caught=true
   assert.match(lessonResult(b).message,/without a weakening move/)
  }
 }
})
test('Coach notices an alternate step and the actual throw. A missed throw, Auto and an undone step never certify a manual goal',()=>{
 const c=viridian(7,43)
 const {b}=replayLesson(c,'duel')
 if(active(b).side)follow(b)
 const u=active(b),v=unit(b,b.mark)
 u.i=v.i-1;u.moved=true
 const step={type:'walk',uid:u.uid,path:[u.i+1,u.i]}
 const hit=[{type:'cast',uid:u.uid},{type:'hp',uid:v.uid,amount:5}]
 noteAction(b,u,[step],{from:u.i,step:0})
 assert.ok(b.coach.otherStep)
 assert.match(recommendation({b,mode:'skills'}).text,/route works/)
 b.coach.climbed=true
 assert.match(recommendation({b,mode:'skills'}).text,/climbed/)
 noteAction(b,u,hit,{auto:true,positioned:true,previewed:true})
 assert.ok(!b.coach.confirmed&&!b.coach.placed)
 noteAction(b,u,hit,{positioned:false,previewed:true})
 assert.ok(b.coach.confirmed&&!b.coach.placed)
 const wild=replayLesson(c,'catch').b
 if(active(wild).side)follow(wild)
 const a=active(wild),target=unit(wild,wild.mark)
 const ball=success=>({type:'capture',target:target.uid,uid:a.uid,success})
 noteAction(wild,a,[ball(false)])
 assert.ok(wild.coach.thrown&&!wild.coach.caught)
 noteAction(wild,a,[ball(true)])
 assert.ok(!wild.coach.thrown&&wild.coach.caught)
})
