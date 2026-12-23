import {test} from 'node:test'
import assert from 'node:assert/strict'
import {journeySnapshots} from './quest-snapshots.mjs'
import {clear,helper,save,verify,viridian,visit} from './kanto-path.mjs'
import {restoreSave} from '../src/saves.js'
import {encounter} from '../src/campaign.js'
import {cast,catalogByKey,complete,passes} from '../src/story.js'
import {species} from '../src/roster.js'
import {taskRules,taskText} from '../src/task-rules.js'
import {goalTitle,goalHelp,wait,atSeal} from '../src/combat.js'
import {missionContent} from '../src/ui.js'
import {bannerState,progressText,travelPartner} from '../src/objectives.js'
import {helperNote,questGuide,questReward,questHeading,questTitle,reportChips} from '../src/kanto/mission-guide.js'
import {journalScreens} from '../src/kanto/journal-ui.js'
import {briefLine} from '../src/kanto/wild-words.js'
import {gyms,missionAt,unmet,leadProgress,rocketLeads,nextStep,notoriety,notorietyNames,honors} from '../src/kanto/progress.js'
import {shapes} from '../src/kanto/legend-stamps.js'
import {landmarks} from '../src/kanto/atlas.js'
import {closingLine} from '../src/kanto/plot.js'
import {teachers,fieldExamples,canTraverse,guideFor,travelHint} from '../src/traversal.js'
import {discoveries,discoveryLock,discoveryReward} from '../src/kanto/discoveries.js'
import {access,travelPlan} from '../src/kanto/travel.js'
import {discoveryAction} from '../src/kanto/discovery-ui.js'
import {mapPriority} from '../src/kanto/world-ui.js'
import {giftId} from '../src/kanto/rewards.js'
const clean=html=>html.replace(/<[^>]*>/g,' ').replace(/&amp;/g,'&').replace(/\s+/g,' ').trim()
const bad=/\b(?:undefined|NaN|null|Sunbrook|Tamsin|Keepers|Saltglass|Worldheart|Redspire|River Lesson|Legends of the Wild|Crown|Commons)\b|\[object Object\]|[.]{2}(?![.])|\s(?:in Route \d+|in (?:Power Plant|Safari Zone)|on the Route|on Route the|in Sea Cottage|in Mt\. Moon|in the Pallet Town)\b|[ ]+[,.!?]|\s+1 Badges\b/i
const rows=journeySnapshots()
const byKey=Object.fromEntries(rows.map(row=>[row.key,row]))
const view=(c,key)=>{
 const ui={home:true,c,page:'journal',jtab:'requests',dialog(page,title,body,options){
  this.result={page,title,body,options,text:clean(body)}
 }}
 journalScreens.viewMission.call(ui,key)
 return ui.result
}
const resume=(c,b,ctx)=>restoreSave(JSON.parse(JSON.stringify(save(c,b,ctx))))
test('All 122 entries, 13 objective types and three Silph branches resolve to the actual battle, not a generic quest template',()=>{
 assert.equal(rows.length,122)
 assert.equal(new Set(rows.map(row=>row.q.objective)).size,13)
 for(const [id,group,pick] of [[25,'Research',19],[1,'Rescue',69],[4,'League',19],[7,'Research',69]]){
  const trip=id===25?rows:journeySnapshots(id,group,pick)
  const found=new Set()
  for(const {key,q,remote,here,scene,ctx,after,r} of trip){
   assert.ok(!found.has(key));found.add(key)
   const {action,tip,loss}=taskRules(q)
   const rule=taskText(taskRules(q))
   const b=encounter(here,ctx)
   assert.equal(b.objective,q.objective)
   assert.ok(action&&goalHelp(b).includes(rule),key+' · '+goalHelp(b)+' / '+rule)
   assert.equal(taskText(taskRules(scene)),rule,key)
   const briefing=clean(questGuide(here,q,true))
   for(const text of [action,tip,loss])assert.ok(briefing.includes(text),key+' '+text)
   if(remote){
    const before=structuredClone(remote)
    const {body,options,text}=view(remote,key)
    assert.deepEqual(remote,before)
    assert.match(body,/class="task-guide"/)
    assert.ok(text.includes(questHeading(here,q)),key+' '+text)
    assert.ok(questTitle(here,q).length>2,key)
    assert.equal(briefing.split(action).length,2,key+' states its goal once')
    for(const line of [action,tip,loss,cast[q.speaker][0]])assert.ok(text.includes(line),key+' '+line)
    assert.ok(options.label.startsWith(landmarks[q.place].name))
    for(const ctrl of ['focusMission:'+key,'locate:'+q.place])assert.ok(options.foot.includes(ctrl))
    assert.doesNotMatch(text,bad,key)
    if(q.local)assert.ok(text.includes(honors[q.local]))
    if(q.partner)assert.ok(text.includes(species[giftId(here,q)].name+' can join'))
    if(q.pick)assert.ok(text.includes(q.key==='fossilLab'?'Helix or Dome Fossil':'Hitmonlee or Hitmonchan'))
    if(q.gift)assert.ok(text.includes(q.gift))
    if(q.tech)assert.ok(text.includes('Learn '+passes[q.tech]))
    for(const extra of r.extras){
     if(/^(Research|Rescue|League) \+\d+|^Great Ball$|^TM · /.test(extra))assert.ok(text.includes(extra),key+' '+text+' / '+extra)
    }
   }
   assert.equal(questReward(after,q),'')
   const review=view(after,key)
   assert.ok(!review.body.includes('task-guide'))
   const [speaker,line]=closingLine(missionAt(after,catalogByKey[key]))
   assert.ok(review.text.includes(cast[speaker][0])&&review.text.includes(line),key+' '+review.text)
   if(q.tutorial==='catch2')assert.ok(action.includes(species[pick].name))
   assert.doesNotMatch([q.details,q.setup,q.closing,briefing,review.text].join(' '),bad)
  }
  assert.equal(found.size,122)
 }
})

test('A story clue can never replace the task. The Grunt gives the order and Jenny closes the file',()=>{
 for(const key of ['pewter0','fossilLab','vermilion0','celadon0']){
  const {remote}=byKey[key]
  assert.match(view(remote,key).text,/Defeat all of the other Trainer’s Pokémon/)
 }
 const raid=byKey.ambush
 assert.match(view(raid.remote,'ambush').text,/Rocket Grunt.*Cover the exits!.*one Pokémon standing for five/)
 assert.match(view(raid.remote,'ambush').text,/To the other Grunts.*Team Rocket plans to trap you between two trucks\./)
 assert.match(view(raid.after,'ambush').text,/Officer Jenny/)
 assert.doesNotMatch(view(raid.after,'ambush').text,/To the other Grunts|trap you between two trucks/)
 assert.match(view(byKey.cerulean0.remote,'cerulean0').text,/three rounds.*on or beside the flag.*won’t count/)
 assert.doesNotMatch(byKey.cerulean0.scene.details,/before.*color/)
 for(const key of ['pallet1','viridian0','cinnabar1','escapees']){
  const {remote}=byKey[key]
  assert.doesNotMatch(view(remote,key).text,/until dark|at dusk|before (night|dark|it closes)|hurry|only at night/i)
 }
})

test('All ten rescue markers release the right Pokémon when the turn ends. Recovery resumes on the right side of the handoff',()=>{
 const names={fossils:35,warden:147,pewter1:27,vermilion1:98,celadon1:52,cinnabar1:37,mentor3:43,eevee1:133,eevee3:133,escapees:132}
 assert.deepEqual(rows.filter(row=>row.q.objective==='rescue').map(row=>row.key).sort(),Object.keys(names).sort())
 for(const [key,id] of Object.entries(names)){
  const {here,ctx}=byKey[key],b=encounter(here,ctx),name=species[id].name
  assert.equal(goalTitle(b),'Free '+name)
  assert.match(goalHelp(b),/End a turn on or beside the marked Poké Ball.*blue flag.*gold route.*35%.*You lose if/)
  const u=b.units[0]
  b.cur=u.uid
  u.i=b.goal
  assert.ok(atSeal(b,u))
  assert.ok(!resume(here,b,ctx).b.rescue.uid)
  assert.ok(wait(b))
  const state=resume(here,b,ctx).b
  assert.equal(travelPartner(state).id,id)
  assert.equal(goalTitle(state),'Protect '+name+' until it reaches the blue flag')
  assert.ok(clean(missionContent(state)).includes(name+' is free!'))
  assert.doesNotMatch(goalHelp(state),/marked Poké Ball/)
 }
 for(const {q} of rows.filter(r=>r.q.objective==='escort')){
  assert.match(goalHelp(q),/blue flag.*gold route/)
  assert.doesNotMatch(goalHelp(q),/free .*Poké Ball|marked Poké Ball/)
 }
})

test('Hold one round, contest one, hold two. All eleven flags preserve earned progress, including on a saved field',()=>{
 const flags=rows.filter(r=>r.q.objective==='control')
 assert.equal(flags.length,11)
 for(const {key,here,ctx} of flags){
  let b=encounter(here,ctx)
  const home=b.units.find(v=>v.side).i
  const beside=bannerState(b).zone.find(t=>t.i!==b.goal).i
  assert.ok(bannerState(b).zone.every(t=>Math.abs(t.x-b.tiles[b.goal].x)+Math.abs(t.z-b.tiles[b.goal].z)<=1))
  for(const [contested,total] of [[false,1],[true,1],[false,2],[false,3]]){
   const u=b.units[0],foe=b.units.find(v=>v.side)
   u.i=b.goal
   foe.i=contested?beside:home
   // Isolate scoring at a real round boundary without asking the AI
   // to cooperate by standing still for four rounds.
   for(const m of b.units)if(!m.reserve)m.at=b.time+25
   b.cur=u.uid;u.at=b.time;b.nextRound=b.time+1
   assert.ok(missionContent(b).includes(contested?'Contested':'Holding'),key)
   assert.ok(wait(b))
   assert.equal(b.progress,total,key)
   assert.equal(progressText(b),total+'/3')
   if(total<3){
    assert.ok(!b.end);b=resume(here,b,ctx).b
    assert.ok(missionContent(b).includes(total+' of 3 rounds secured'))
   }else assert.equal(b.end,'win')
  }
 }
})

test('Guard, siege, gate, escape, survival and stealth have distinct markers, time limits and consequences',()=>{
 const objects={employees:'evacuation point',beacon:'survey lamp',viridian1:'medicine locker',saffron1:'generator',
  starterB:'outdoor ward',intercept:'emergency power supply'}
 for(const {key,here,ctx,q} of rows){
  const b=encounter(here,ctx)
  const guide=goalHelp(b)
  switch(q.objective){
  case 'guard':
   if(objects[key])assert.ok(guide.includes(objects[key]),key)
   assert.match(guide,/blue beacon.*five rounds.*shield.*halve.*own attacks.*runs out of HP/)
   b.round=4;b.goalHP-=10
   assert.equal(progressText(b),b.goalHP+' HP · 3/5')
   assert.ok(missionContent(b).includes(b.goalHP+' / '+b.goalMax+' HP · 3 / 5 rounds complete'))
   break
  case 'siege':
   assert.match(guide,/red beacon/)
   if(q.barrier){
    assert.ok(guide.includes(q.barrier))
    assert.match(guide,/super effective/)
   }
   break
  case 'block': assert.match(guide,/blue gate.*five rounds.*one opponent/i);break
  case 'survive': assert.match(guide,/one Pokémon standing for five full rounds/);break
  case 'escape': assert.match(guide,/one Pokémon.*exit flag.*end of round five.*collapses/);break
  case 'sneak': assert.match(guide,/before the third alarm.*striped square.*three squares/);break
  }
 }
})

test('Snorlax can be caught or defeated. When the Bag is empty or storage is full the recommended task is still possible',()=>{
 const {remote,here,ctx,q}=byKey.flute
 const plan=briefLine(here,q)
 assert.match(plan,/Route 12.*Poké Flute will wake it when the battle starts/)
 assert.ok(view(remote,'flute').text.includes(plan))
 const live=encounter(here,ctx)
 for(const state of [here,undefined]){
  const text=clean(missionContent(live,null,state))
  assert.match(text,/Poké Flute woke Snorlax.*Clearing the pier also opens Cycling Road/)
  assert.doesNotMatch(text,/sleeping Snorlax|is asleep|will wake/)
 }
 assert.match(view(remote,'flute').text,/Catch Snorlax or defeat it to clear the road.*Bring Poké Balls.*shortcuts/)
 for(const full of [true,false]){
  const c=structuredClone(here)
  if(full)c.box.length=5000
  else c.bag={}
  const text=clean(questGuide(c,q))
  assert.match(text,/Defeat Snorlax to clear the road/)
  assert.match(text,full?/PC Storage is full/:/No Poké Balls left/)
  const b=encounter(full?here:c,ctx)
  if(full)b.catchLimit=0
  const detail=clean(missionContent(b))
  assert.match(detail,full?/PC full/:/No Poké Balls/)
  assert.doesNotMatch(detail,/catch (it |Snorlax )?or defeat|defeat or catch/i)
  const before=structuredClone(remote)
  if(full)while(before.box.length<5000)before.box.push(before.box[0])
  else before.bag={}
  const letter=view(before,'flute').text
  assert.match(letter,/Poké Flute will wake it.*Defeat Snorlax to clear the road/)
  assert.doesNotMatch(letter,/Catch (it |Snorlax )?or defeat|Bring Poké Balls/i)
  assert.match(detail,/Defeat Snorlax/)
 }
})

test('Every lead order updates the required reports, actual place names, next marker and saved goal',()=>{
 for(const a of rocketLeads)for(const d of rocketLeads.filter(k=>a!==k)){
  const c=viridian(25),left=rocketLeads.find(k=>![a,d].includes(k))
  for(const [i,key] of [a,d,left].entries()){
   assert.ok(leadProgress(c,true).includes(i+'/3'))
   if(i<2)assert.match(unmet(c,catalogByKey.raid),new RegExp(i+'/2 leads'))
   for(const goal of ['lift','raid']){
    const note=view(c,goal)
    if(i<2||goal==='lift'){
     assert.equal(note.body.match(/class="cleared"/g)?.length||0,i)
     for(const lead of rocketLeads){
      assert.equal(note.body.includes('data-act="mission:'+lead+':mission:'+goal+':journal:requests"'),!complete(c,lead))
     }
     assert.match(note.text,/Mt. Moon.*Nugget Bridge.*Vermilion City/)
     assert.ok(note.text.includes(leadProgress(c,goal==='lift')))
    }
   }
   if(i===2){
    for(const k of ['west','riverside','ship','raid','scope','fuji','farewell'])clear(c,k,{check:false})
    c.focus='lift'
    const saved=resume(c).c
    assert.equal(nextStep(saved,catalogByKey.lift).q.key,key)
    assert.equal(mapPriority(saved).action,'pin:'+catalogByKey[key].place)
    assert.ok(view(saved,'lift').body.includes('data-act="mission:'+key+'"'))
   }
   clear(c,key,{check:false})
   assert.equal(c.focus||'',i===2?'lift':'')
   assert.equal(reportChips(c).match(/class="cleared"/g).length,i+1)
  }
  assert.equal(unmet(c,catalogByKey.lift),'')
  assert.equal(mapPriority(c).action,'pin:silph')
 }
})
test('the investigation opens the chosen lead, returns to the original Journal tab and pins the actual mission',()=>{
 for(const key of rocketLeads){
  const c=viridian(25),q=catalogByKey[key],start=structuredClone(c)
  const ui={...journalScreens,home:true,c,page:'journal',jtab:'requests',
   dialog(page,title,body,{back,foot}){Object.assign(this,{page,title,body,back,foot})},
   world(place){this.location=place}}
  const use=action=>{
   const [cmd,...args]=action.split(':')
   ui.journalAction(cmd,args)
  }
  use('mission:raid')
  const lead=ui.body.match(new RegExp('data-act="(mission:'+key+':[^"]+)"'))[1]
  use(lead)
  assert.equal(ui.title,missionAt(c,q).title)
  assert.ok(ui.foot.includes('data-act="focusMission:'+key+'"'))
  use(ui.back)
  assert.equal(ui.title,catalogByKey.raid.title)
  assert.equal(ui.back,'journal:requests')
  assert.deepEqual(c,start)
  use(lead);use('focusMission:'+key)
  const saved=resume(c).c
  assert.equal(saved.focus,key)
  assert.equal(ui.location,q.place)
  assert.equal(mapPriority(saved).action,'pin:'+q.place)
  assert.equal(unmet(saved,catalogByKey.raid),unmet(start,catalogByKey.raid))
 }
})
test('Team Rocket sees real disruptions. An unavailable challenge links to an available investigation, with no secret revealed',()=>{
 for(const key of ['ambush','executive']){
  const c=viridian(25)
  for(const job of ['fossils','bridge','harbor','raid','scope','fuji']){
   const q=catalogByKey[key]
   if(notoriety(c)>=q.notoriety)break
   const {text,body}=view(c,key)
   assert.ok(text.includes(notorietyNames[notoriety(c)])&&text.includes(notorietyNames[q.notoriety]))
   assert.match(text,/Stop more Team Rocket operations/)
   const next=nextStep(c,q).q
   assert.ok(next.rocket)
   assert.equal(unmet(c,next),'')
   assert.ok(body.includes('mission:'+next.key))
   assert.ok(c.place===next.place||!travelPlan(c,next.place).blocked)
   clear(c,job,{check:false})
  }
 }
})

test('Seven field techniques have the correct teacher, destination and real helper, including one in the PC with no battle slot',()=>{
 assert.deepEqual(Object.values(passes).sort(),['Cut','Dig','Flash','Fly','Strength','Surf','Teleport'])
 for(const [k,move] of Object.entries(passes)){
  const c=viridian(25)
  helper(c,132)
  c.order=[1]
  c.box[0]=structuredClone(c.box[1])
  const job=catalogByKey[teachers[k]]
  assert.equal(job.tech,k)
  const note=clean(helperNote(c,k,true))
  const example=species[fieldExamples[k]]
  assert.ok(canTraverse(example,k))
  for(const phrase of [example.name,landmarks[job.place].name,job.title,'No battle move slot needed'])assert.ok(note.includes(phrase),note)
  assert.ok(travelHint(c,k).includes(move)&&travelHint(c,k).includes(job.title))
  c.techniques.push(k)
  assert.ok(!guideFor(c,k))
  assert.ok(!clean(helperNote(c,k,true)).includes(job.title))
  helper(c,example.id);c.order=[1]
  const helperMon=c.box.at(-1)
  helperMon.moves=helperMon.moves.filter(name=>name!==move)
  assert.equal(guideFor(c,k),helperMon)
  assert.ok(clean(helperNote(c,k)).includes(example.name+' (PC) can help with '+move))
  c.order=[1,c.box.length-1]
  assert.ok(!clean(helperNote(c,k,true)).includes('(PC)'))
 }
 const c=viridian(25)
 assert.match(access(c,'seafoam'),/Surf.*warden’s crossing.*Safari Zone/)
})

test('All 26 discoveries distinguish an earned note, claim, earlier stop, puzzle, hour or hunt. Only a catch can return early',()=>{
 assert.equal(Object.keys(discoveries).length,26)
 const detail=(c,key)=>{
  let result
  discoveryAction({home:true,c,dialog(id,title,body,opts){result={id,title,body:clean(body),...opts}}},'discovery',key)
  return result
 }
 for(const [key,d] of Object.entries(discoveries)){
  const c=structuredClone(rows.at(-1).after)
  visit(c,d.place)
  const snapshot=structuredClone(c)
  const panel=detail(c,key)
  assert.equal(panel.title,d.title)
  assert.equal(panel.label,landmarks[d.place].name)
  assert.ok(panel.body.includes(discoveryReward(key)))
  assert.doesNotMatch(panel.body+' '+d.story,bad)
  assert.deepEqual(c,snapshot)
  if(d.requires){
   assert.ok(panel.body.includes(discoveries[d.requires].title))
   assert.ok(!panel.foot.includes('data-act="explore"'))
   c.discoveries=[d.requires]
  }
  if(key==='log'){
   assert.match(detail(c,key).body,/cavern echo/)
   c.discoveries.push('echo')
  }
  if(d.night){
   for(const [hour,allowed] of [[5,true],[6,false],[17,false],[18,true]]){
    c.hour=hour
    assert.equal(!discoveryLock(c,key),allowed)
    if(!allowed)assert.match(detail(c,key).body,/18:00.*06:00/)
   }
  }
  if(d.goal){
   const needed=detail(c,key)
   assert.match(needed.foot,/data-act="explore"/)
   if(['relay','chime','echo'].includes(key))assert.match(needed.body,/Win the expedition/)
   else assert.match(needed.body,/using Run to return safely/)
   assert.match(needed.body,/come back here and choose Collect/)
   c.observations=[key]
   assert.match(detail(c,key).body,/earned this field note/)
  }
  const ready=detail(c,key)
  assert.ok(ready.foot.includes('data-act="'+(key==='shaft'?'mine':'collectFind:'+key)+'"'),ready.foot)
  c.discoveries??=[]
  c.discoveries.push(key)
  const done=detail(c,key)
  assert.match(done.body,/Collected/)
  assert.doesNotMatch(done.foot,/collectFind:|>Collect</)
 }
})
test('Locked legendary reports use five distinct anonymous portraits. The second victory acknowledges the first encounter',()=>{
 const c=viridian(25)
 assert.equal(new Set(Object.values(shapes)).size,5)
 for(const {key,scene,after} of rows.filter(row=>row.q.edict)){
  const id=scene.enemy[0],name=species[id].name
  const blocked=unmet(c,catalogByKey[key])
  if(blocked){
   const {text,body}=view(c,key)
   assert.ok(body.includes(shapes[id]))
   assert.ok(!text.includes(name),text)
   assert.doesNotMatch(text,/waving goodbye|remember when/i)
  }
  if(!scene.trial.previous){
   const copy=structuredClone(after)
   assert.ok(complete(copy,key)&&copy.seen.includes(id))
   const later=rows.find(r=>r.key!==key&&r.q.edict&&r.q.enemy[0]===id)
   if(unmet(copy,later.q))assert.match(view(copy,later.key).text,/respect.*trust/)
  }
 }
})

test('The same defeat goal explains different rules for Tower recruitment, trainers and a wild expedition',()=>{
 const battle={objective:'defeat'}
 assert.match(taskText(taskRules({...battle,wild:false,mode:'Battle Tower'})),/opposing team.*invite one.*Legendary Pokémon stay/)
 assert.match(taskText(taskRules({...battle,wild:false,mode:'Practice'})),/other Trainer.*cannot be captured/)
 assert.match(taskText(taskRules({...battle,wild:true})),/Catch or defeat every wild Pokémon/)
})

test('The Journal lists the next place or Gym a victory opens. The rival cannot promise Silph access without all three reports',()=>{
 const next={west:'riverside',riverside:'ship',fossils:'fossilLab',farewell:'lift',lift:'employees',gate:'summit'}
 const rows=journeySnapshots()
 let coaches=0,doors=0
 for(const {q,here,after} of rows){
  const word=questReward(here,q)
  assert.doesNotMatch(word,/\. ·|undefined|NaN/)
  if(q.coach!=null){
   const g=gyms[q.coach]
   assert.ok(word.includes(g.name+' for the '+g.badge+' Badge'))
   assert.ok(unmet(here,catalogByKey['gym'+q.coach]))
   assert.equal(unmet(after,catalogByKey['gym'+q.coach]),'')
   coaches++
  }
  if(q.key==='summit'){
   assert.match(word,/League at Indigo Plateau/)
   assert.equal(access(after,'indigo'),'')
  }
  if(!next[q.key])continue
  const dest=catalogByKey[next[q.key]]
  assert.ok(unmet(here,dest))
  assert.equal(unmet(after,dest),'')
  assert.ok(word.includes(landmarks[dest.place].name),q.key+' '+word)
  if(q.key==='farewell'){
   assert.doesNotMatch(word,/once Jenny/)
   for(const missing of rocketLeads){
    const branched={...here,done:here.done.filter(n=>n!==catalogByKey[missing].n)}
    assert.match(questReward(branched,q),/once Jenny has all three reports/)
   }
  }
  doors++
 }
 assert.equal(coaches,8)
 assert.equal(doors,6)
})

test('Barrier hints list every effective type in a single, readable series. No repeated orders in the Forest lesson',()=>{
 const phrases={Fire:'Water, Ground or Rock',Ice:'Fire, Fighting, Rock or Steel',Rock:'Water, Grass, Fighting, Ground or Steel',Electric:'Ground',Water:'Electric or Grass'}
 for(const {q,here,ctx} of rows.filter(r=>r.q.barrier)){
  const advice=phrases[q.barrier]+' moves are super effective.'
  const b=encounter(here,ctx)
  for(const s of [clean(questGuide(here,q)),clean(missionContent(b))])assert.ok(s.includes(advice),q.key+' · '+s)
 }
 const {here,q}=rows.find(r=>r.q.tutorial==='forest')
 const text=clean(questGuide(here,q))
 assert.match(text,/Defeat all of the other Trainer’s Pokémon/)
 assert.doesNotMatch(text,/Defeat the opposing trainer/i)
 const start=viridian(25)
 assert.match(leadProgress(start,true),/Check Mt\. Moon, Nugget Bridge and Vermilion City/)
})
