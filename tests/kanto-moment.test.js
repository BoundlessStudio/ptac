// Evaluate every authored mission from its real data, without replaying AI.
// Outcomes here are scripted. Objective handoffs below use game commands.
import test from 'node:test'
import assert from 'node:assert/strict'
import {journeySnapshots} from './quest-snapshots.mjs'
import {fresh,viridian,clearBattle,eight,visit,save} from './kanto-path.mjs'
import {encounter} from '../src/campaign.js'
import {active,wait,goalTitle,atSeal} from '../src/combat.js'
import {catalogByKey,complete} from '../src/story.js'
import {callInfo,primarySender,requestJob,contactRequests,reply,rememberCall,pendingMessage,directory,refreshMessages} from '../src/community/contacts.js'
import {validBook,newBook,getBook} from '../src/community/records.js'
import {adviceFor,topics} from '../src/kanto/advice.js'
import {fieldTask,battleStep,battleQuest} from '../src/kanto/battle-advice.js'
import {checkIn} from '../src/kanto/check-in.js'
import {fieldLines} from '../src/kanto/field-lines.js'
import {activeGuide,questGuide} from '../src/kanto/mission-guide.js'
import {journalScreens} from '../src/kanto/journal-ui.js'
import {replayLesson} from '../src/kanto/oak.js'
import {pendingChoice,unmet} from '../src/kanto/progress.js'
import {landmarks} from '../src/kanto/atlas.js'
import {travelPlan} from '../src/kanto/travel.js'
import {enterLeague,leagueContext,leaveLeague} from '../src/kanto/league.js'
import {species} from '../src/roster.js'
import {restoreSave} from '../src/saves.js'
import {bannerState} from '../src/objectives.js'
import {assertKanto} from './kanto-text.mjs'

const copy=structuredClone,rows=journeySnapshots(),byKey=Object.fromEntries(rows.map(row=>[row.key,row]))
const calls=info=>[info.text,...info.questions.flat()].join(' ')
const plain=s=>s.replace(/<[^>]+>/g,' ').replace(/\s+/g,' ').trim()
const invite=/\b(?:head to|come (?:to|see|give|test)|meet (?:me|us|your rival)|bring your team to|join me|want to try a friendly battle|try another gym|open (?:my invitation|local habitat)|race you there|before you arrive|when you get here|you should come|accept & track|ask me for a lead|go to the|practice field)\b/i
const checkText=(line,tag)=>{
 assert.ok(line&&!/undefined|null|NaN|\[object Object\]|Co\.\./.test(line),tag+' '+line)
 assertKanto(line,tag)
}
function journal(c,b,ctx,key){
 let rendered
 const app={c,b,ctx,home:false,page:'journal',jtab:'story',dialog(page,title,body){rendered=body}}
 if(key==='journal')journalScreens.journal.call(app)
 else journalScreens.viewMission.call(app,key)
 return plain(rendered)
}
const options=(b,ctx)=>({b,ctx,actor:active(b),topic:'Tactics'})
const fieldCalls=(c,b,ctx,tag)=>{
 const before=JSON.stringify([c,b,ctx])
 const opt=options(b,ctx),now=battleStep(b),seen=new Set()
 for(const id of directory(c)){
  const info=callInfo(c,id,opt)
  const where=tag+' · '+info.name,data=calls(info)
  assert.equal(info.place,undefined,where)
  assert.equal(info.job,undefined,where)
  assert.ok(info.questions.length>=2&&info.questions.length<=4,where)
  assert.ok(info.questions.some(([_,a])=>a===now),where+' · missing current task')
  assert.equal(new Set(info.questions.map(([q])=>q)).size,info.questions.length,where)
  assert.doesNotMatch(data,invite,where)
  checkText(data,where)
  seen.add(id)
 }
 for(const t of ['Journey',...Object.keys(topics)]){
  const text=adviceFor(c,t,opt).text
  checkText(text,tag+' · '+t)
  if(t==='Journey'&&!b.replacement)assert.ok(text.includes(now),tag+' '+text)
 }
 const q=battleQuest(b,ctx)
 if(q){
  const panel=journal(c,b,ctx,q.key)
  const goal=fieldTask(b).next.replace(/\.$/,'')
  assert.equal(panel.split(goal).length,2,tag+' '+panel)
  assert.ok(journal(c,b,ctx,'journal').includes(goal),tag)
 }
 assert.equal(JSON.stringify([c,b,ctx]),before,tag+' · guidance mutated state')
 return seen.size
}

test('All 122 authored quests · current objective and contacts through deployment, battle, failure, return, victory and claim',()=>{
 const totals={quests:0,fields:0,contacts:0,defeats:0,pending:0}
 const objectives=new Set()
 for(const {key,here:c,ctx,scene,after} of rows){
  const b=encounter(c,ctx),q=catalogByKey[key]
  assert.equal(battleQuest(b,ctx)?.key,key)
  assert.equal(b.place,scene.place,key)
  assert.equal(b.objective,scene.objective,key)
  checkText(plain(questGuide(c,scene,true)),key)
  const live=fieldTask(b)
  assert.equal(live.title,goalTitle(b),key)
  assert.ok(activeGuide(b).includes('data-live-goal="'+b.objective+'"'),key)
  totals.contacts+=fieldCalls(c,b,ctx,key)
  totals.quests++;totals.fields++
  objectives.add(b.objective)
  const failed=copy(c),lost=clearBattle(failed,ctx,{check:false,loss:true})
  assert.equal(lost.b.end,'loss')
  const call=callInfo(failed,1,{b:lost.b})
  assert.match(call.text,/battle is over/)
  assert.equal(call.job,undefined)
  if(!q.tutorial||q.side){
   assert.ok(!complete(failed,q))
   assert.ok(!unmet(failed,q),key+' '+unmet(failed,q))
   const oak=callInfo(failed,0)
   assert.match(calls(oak),/bounce back/)
   totals.defeats++
  }
  const won=copy(c),{b:finished}=clearBattle(won,ctx,{check:false})
  assert.ok(complete(won,q))
  assert.match(callInfo(won,1,{b:finished}).text,/You won/)
  if(pendingChoice(won)){
   totals.pending++
   for(const id of directory(won)){
    const held=callInfo(won,id)
    assert.ok(!held.job&&!held.place)
    assert.match(held.text,/Choose a partner|Finish your decision/)
   }
  }
  assert.ok(complete(after,q))
  assert.ok(!pendingChoice(after))
  for(const id of directory(after)){
   assert.ok(!contactRequests(after,id).some(v=>v.key===key),key+' · closed')
  }
  assert.notEqual(adviceFor(after,'Journey').q?.key,key)
 }
 assert.equal(totals.quests,122)
 assert.equal(objectives.size,13)
 assert.ok(totals.pending>0)
 console.log('Field dialogue',totals)
})

test('All contacts see the current stage of every rescue, including after reload. Original correspondence stays historical',()=>{
 for(const {key,here:c,ctx} of rows.filter(row=>row.scene.objective==='rescue')){
  const b=encounter(c,ctx),book=newBook()
  const u=b.units.find(v=>!v.side&&!v.reserve&&!v.npc),id=b.rescue.id
  const before=rememberCall(c,book,3,options(b,ctx))
  assert.ok(calls(before).includes('free '+species[id].name))
  const message=copy(book.messages.at(-1))
  b.cur=u.uid;u.i=b.goal
  assert.ok(atSeal(b,u))
  assert.ok(wait(b))
  const restored=restoreSave(JSON.parse(JSON.stringify(save(c,b,ctx))))
  assert.ok(restored?.b.rescue.uid)
  const now=restored.b
  fieldCalls(c,now,ctx,key+' · freed')
  for(const actor of directory(c)){
   const text=calls(callInfo(c,actor,options(now,ctx)))
   assert.doesNotMatch(text,/marked Poké Ball|free (?!healing)|trapped|still in the Poké Ball|scratching|rescue the/i,key)
   assert.ok(text.includes('Protect '+species[id].name+' until it reaches the blue flag.'),key)
  }
  assert.doesNotMatch(journal(c,now,ctx,'journal'),new RegExp('Free '+species[id].name+' until|Free '+species[id].name+' and guide'),key)
  const current=rememberCall(c,book,3,options(now,ctx))
  assert.notEqual(current.text,before.text)
  assert.deepEqual(book.messages.find(m=>m.key===message.key),message)
  assert.ok(validBook(book))
 }
})

test('Objective counters, barriers, danger, cures, escape and marked targets use the actual tiles and battle stage',()=>{
 for(const {here:c,ctx,key} of rows){
  const b=encounter(c,ctx)
  const step=()=>calls(callInfo(c,0,options(b,ctx)))
  if(b.objective==='control'){
   const foe=b.units.find(u=>u.side&&!u.reserve),friend=b.units.find(u=>!u.side&&!u.reserve)
   friend.i=b.goal;foe.i=bannerState(b).zone.find(t=>t.i!==b.goal).i;b.progress=2
   assert.match(step(),/Contested · 2\/3 rounds.*Get the opponents away/)
   foe.reserve=true
   assert.match(step(),/Holding · 2\/3 rounds.*Keep a partner/)
  }else if(b.objective==='siege'&&b.barrier){
   assert.match(step(),/Break the .* barrier/)
   b.goalHP=1
   assert.match(step(),/Barrier down · 1 HP.*Destroy the red beacon/)
   assert.doesNotMatch(step(),/Break the .* barrier/)
  }else if(['guard','survive','block'].includes(b.objective)){
   b.round=5
   assert.match(step(),/4\/5 rounds complete/)
   if(b.objective==='guard'){b.goalHP=17;assert.match(step(),/17 HP/)}
  }else if(b.objective==='escape'){
   b.round=4
   assert.match(step(),/Round 4 of 5/)
  }else if(b.objective==='sneak'){
   b.progress=2;assert.match(step(),/2\/3 alarms/)
  }else if(b.objective==='capture'){
   const target=b.units.find(u=>u.uid===b.mark)
   target.hp=1
   assert.match(step(),/1 HP/)
   assert.doesNotMatch(step(),/Lower its HP|use False Swipe/i)
  }else if(b.objective==='boss'){
   const mark=b.units.find(u=>u.uid===b.mark)
   mark.hp=Math.ceil(mark.max/3)
   assert.ok(step().includes(mark.name+' · '+mark.hp+'/'+mark.max+' HP'),key)
  }
 }
})

test('Oak does not send a player back to claim a finished partner or repeat the last request',()=>{
 const c=rows.at(-1).after
 for(const id of [1,4,7,106,107,137,138,140,142]){
  const answer=adviceFor(c,'Tracking',{id})
  assert.match(answer.text,/already earned/)
  assert.ok(answer.text.includes(species[id].name))
  assert.equal(answer.q,undefined)
 }
 assert.match(adviceFor(c,'Research').text,/cleared the available jobs/)
 const ready=viridian(25)
 for(const rank of [0,39,40]){
  ready.bond.Research=rank
  ready.bond.Rescue=rank
  const info=adviceFor(ready,'Research')
  assert.ok(info.q&&!unmet(ready,info.q))
  assert.ok(info.text.includes(info.q.title))
 }
})
test('Directions and sender stay current before unlock, on accepting a letter, on the road, on arrival and after victory',()=>{
 let available=0,travel=0,here=0,locked=0
 for(const {key,scene:q,remote,here:local,after} of rows){
  if(!remote)continue
  const id=primarySender(q)
  const early=viridian(25)
  if(unmet(early,catalogByKey[key])){
   for(const v of directory(early))assert.ok(!contactRequests(early,v).some(m=>m.key===key),key+' · too soon')
   locked++
  }
  if(!directory(remote).includes(id)||!contactRequests(remote,id).some(job=>job.key===key))continue
  const c=copy(remote),book=newBook(),req=requestJob(c,book,id,key)
  const m=book.messages[req.index],letter=copy(m),opt={from:m.key}
  assert.equal(checkIn(c,q),landmarks[q.place].name)
  assert.equal(m.id,id,key)
  assert.equal(m.place,q.place,key)
  assert.equal(rememberCall(c,book,id,opt).job.key,key)
  available++
  assert.ok(reply(c,book,m.key,true))
  assert.ok(!reply(c,book,m.key,true))
  assert.equal(c.focus,key)
  c.destination=q.place
  const trip=travelPlan(c,q.place)
  assert.ok(trip.to,key)
  assert.ok(checkIn(c,q).includes(landmarks[q.place].name),key)
  assert.ok(checkIn(c,q).includes(landmarks[trip.to].name),key)
  assert.equal(adviceFor(c,'Journey').place,q.place,key)
  const history=JSON.parse(JSON.stringify(book))
  assert.equal(rememberCall(c,history,id,opt).job?.key,key)
  assert.ok(validBook(history))
  travel++
  const arrived=copy(local)
  arrived.focus=q.key
  const onSite=rememberCall(arrived,history,id,opt)
  assert.equal(onSite.job?.key,q.key)
  assert.match(checkIn(arrived,q),/^You’re here/)
  assert.doesNotMatch(onSite.text,/come to (?:Pewter|Cinnabar|Fuchsia|Saffron)|bring .* to Route 22|when you get here|race you there|Meet us on Route 22/i,key)
  assert.equal(history.messages[req.index].text,letter.text,key)
  assert.ok(pendingMessage(arrived,m))
  assert.ok(!pendingMessage(after,m))
  const closed=rememberCall(after,history,id,opt)
  assert.ok(!closed.job&&!closed.place)
  assert.match(closed.text,/finished/)
  assert.ok(!reply(after,history,m.key,true))
  assert.equal(history.messages[req.index].text,letter.text)
  assert.ok(validBook(history))
  here++
 }
 assert.ok(available>=85)
 assert.equal(available,here)
 console.log('Linked invitations',{locked,available,travel,here})
})

test('A lost Route 22 match must not prompt a claim that the rematch is their first',()=>{
 const c=viridian(25)
 visit(c,'r22')
 clearBattle(c,{main:catalogByKey.west.n},{loss:true})
 for(const place of [c.place,'r22']){
  if(place!==c.place)visit(c,place)
  const info=callInfo(c,1)
  assert.equal(info.job.key,'west')
  assert.doesNotMatch(calls(info)+fieldLines(info.job,c).flat().join(' '),/first match|last time we stood|first battle/i)
 }
})
test('The four opening pairs use live moves even on replay. No false directions after a swap or a knockout',()=>{
 for(const first of [1,4,7,25]){
  const starter=fresh(first)
  const b=encounter(starter,{main:0})
  const [me,them]=b.units
  const testLine=(c,b,ctx)=>{
   const info=callInfo(c,1,options(b,ctx)),[a,z]=b.units
   assert.match(info.text,new RegExp(a.name+' against '+z.name))
   const plan=info.questions.find(([q])=>q==='What’s your plan?')[1]
   assert.ok(plan.includes(a.name+'’s '+a.moves[0])&&plan.includes(z.name+' use '+z.moves[0]))
   assert.doesNotMatch(calls(info),invite)
  }
  testLine(starter,b,{main:0})
  me.moves=['Tackle'];them.moves=['Quick Attack']
  testLine(starter,b,{main:0})
  const c=viridian(first)
  for(const key of ['duel','catch','catch2','relay','forest']){
   const {b,ctx}=replayLesson(c,key)
   assert.ok(ctx.replay)
   if(key==='duel')testLine(c,b,ctx)
   if(key==='relay'){
    assert.match(battleStep(b),/Switch before moving/)
    b.coach={swapped:true}
    assert.match(battleStep(b),/Land a hit/)
    assert.doesNotMatch(battleStep(b),/Switch before/)
   }
   if(key==='forest'){
    const ally=b.units.find(u=>!u.side&&u.id===16),foe=b.units.find(u=>u.uid===b.mark)
    ally.assist={move:'Tail Whip',targets:[foe.uid]}
    foe.stages={defense:-1}
    assert.match(battleStep(b),/Try a physical attack/)
    foe.stages={}
    assert.doesNotMatch(battleStep(b),/while its Defense is down/)
   }
   fieldCalls(c,b,ctx,first+' · replay '+key)
  }
 }
 const {here:c,ctx}=byKey.gym4,battle=encounter(c,ctx)
 const lead=battle.units.find(v=>!v.side&&!v.reserve)
 lead.hp=0;battle.replacement=lead.uid
 assert.match(battleStep(battle),/Choose a healthy Pokémon/)
 assert.match(callInfo(c,0,options(battle,ctx)).text,/healthy partner/)
})

test('Contacts through all five League fights, title defense, withdrawal and loss. Paused mail and puzzles never send players away',()=>{
 const c=eight(viridian(25),{check:false})
 visit(c,'bill')
 visit(c,'indigo')
 for(const defending of [false,true]){
  assert.ok(enterLeague(c))
  for(let n=0;n<5;n++){
   const ctx=leagueContext(c),b=encounter(c,ctx),rival=callInfo(c,1)
   assert.equal(!!c.league.rematch,defending)
   for(const id of directory(c)){
    const info=callInfo(c,id)
    assert.ok(!info.place&&!info.job)
    assert.doesNotMatch(calls(info),/start a tournament|come test|go to a Pokémon Center|we’ll meet you|Call Rescue|Open Local habitat/i)
   }
   if(n===4){
    assert.doesNotMatch(rival.text,/I’ll wait|make it through/i)
    assert.match(rival.text,defending?/keep your title/:/one match left/)
    assert.match(callInfo(c,1,options(b,ctx)).text,defending?/got the title/:/made it/)
   }
   fieldCalls(c,b,ctx,'League '+n)
   const failed=copy(c)
   clearBattle(failed,ctx,{check:false,loss:true})
   assert.ok(!failed.league)
   assert.doesNotMatch(callInfo(failed,0).text,/your League bag/)
   const withdrawn=copy(c)
   assert.ok(leaveLeague(withdrawn))
   assert.ok(!withdrawn.league)
   assert.doesNotMatch(callInfo(withdrawn,0).text,/your League bag/)
   clearBattle(c,ctx,{check:false})
  }
  assert.ok(!c.league)
 }
 const paused=viridian(4)
 paused.puzzle={id:'grove'}
 assert.match(adviceFor(paused,'Journey').text,/puzzle/)
 for(const id of directory(paused)){
  const info=callInfo(paused,id)
  assert.match(info.text,/puzzle/)
  assert.equal(info.place,undefined)
 }
 const initial=viridian(7)
 const before=getBook(initial)
 assert.equal(refreshMessages(initial,'normal',false),0)
 assert.deepEqual(getBook(initial),before)
})
