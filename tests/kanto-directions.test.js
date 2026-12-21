// Compare what the map, Journal, Oak and phone actually offer against the
// campaign rules. clear() settles a victory. The separate sweep plays fights.
import assert from 'node:assert/strict'
import test from 'node:test'
import {viridian,helper,save,verify,visit,rocketRoute,clear,clearBattle} from './kanto-path.mjs'
import {postgame} from './kanto-fixtures.mjs'
import {cast,catalogByKey,storyline,requests,complete} from '../src/story.js'
import {restoreSave} from '../src/saves.js'
import {species} from '../src/roster.js'
import {guideFor,canTraverse,helperPlaces} from '../src/traversal.js'
import {availablePool} from '../src/kanto/populations.js'
import {landmarks,gymPlaces,adjacent} from '../src/kanto/atlas.js'
import {callInfo,rememberCall,synchronize,pendingMessage} from '../src/community/contacts.js'
import {newBook} from '../src/community/records.js'
import {travelPlan,access,roadOpen,leagueHint} from '../src/kanto/travel.js'
import {investigation,rocketLeads,currentStep,nextStep,gymHint,missionAt,unmet} from '../src/kanto/progress.js'
import {adviceFor} from '../src/kanto/advice.js'
import {journalScreens} from '../src/kanto/journal-ui.js'
import {mapPriority,missionLink,placeDetail,roadNotice} from '../src/kanto/world-ui.js'
import {pinInfo} from '../src/kanto/map.js'
import {followGym,gymBoard} from '../src/kanto/gym-ui.js'
import {enterLeague,leagueContext} from '../src/kanto/league.js'
const opts={check:false}
const reload=c=>restoreSave(JSON.parse(JSON.stringify(save(c)))).c
const journal=(c,home=true)=>({...journalScreens,c,home,page:'journal',jtab:'story',
 dialog(page,title,body,opts){this.page=page;this.output=[title,body,opts.foot].join(' ')},
 world(place){this.mapped=place},brief(ctx){this.briefing=ctx}})
function follow(c,key){
 const app=journal(c)
 app.journalAction('focusMission',[key])
 assert.equal(c.focus,key)
 assert.equal(app.mapped,currentStep(c)?.place||c.place)
 return app.mapped
}
function checkNext(c,key){
 const step=currentStep(c),priority=mapPriority(c)
 assert.equal(step.q?.key,key)
 assert.ok(!unmet(c,step.q),key)
 assert.equal(adviceFor(c).q.key,key)
 const goal=catalogByKey[key],p=goal.place
 assert.ok(travelPlan(c,p).to||c.place===p,key+' '+c.place)
 assert.equal(priority.action,p===c.place?'mission:'+key:'pin:'+p)
 if(c.focus)assert.ok(pinInfo(c,landmarks[p],c.place,{mapRequests:false}).marked,key)
 const book=journal(c)
 book.journal('story')
 assert.match(book.output,new RegExp('mission:'+key+'"'))
 const at=reload(c)
 assert.equal(currentStep(at).q.key,key)
 assert.deepEqual(mapPriority(at),priority)
}
test('A pinned second Zapdos meeting sends the player to a teacher, helper, first encounter and League in order',()=>{
 for(const starter of [1,4,7,25]){
  let c=viridian(starter)
  c.destination='pewter'
  const q=catalogByKey.legend145b
  assert.equal(follow(c,q.key),'safari')
  assert.ok(!c.destination)
  assert.ok(!pinInfo(c,landmarks.plant,c.place).marked)
  assert.match(access(c,'plant'),/Surf/)
  checkNext(c,'warden')
  clear(c,'warden')
  c=reload(c)
  if(starter!==7){
   assert.equal(currentStep(c).helper,'swim')
   assert.equal(adviceFor(c).place,'cerulean')
   assert.deepEqual(mapPriority(c),mapPriority(reload(c)))
   assert.equal(mapPriority(c).action,'pin:cerulean')
   visit(c,'cerulean')
   assert.equal(mapPriority(c).action,'explore')
   assert.match(mapPriority(c).line,/Psyduck/)
   const j=journal(c);j.journal('story')
   assert.match(j.output,/Find a partner for Surf/)
   const i=helper(c,54)
   c.order=[0]
   assert.equal(guideFor(c,'swim'),c.box[i])
  }
  checkNext(c,'legend145a')
  visit(c,'plant')
  checkNext(c,'legend145a')
  clear(c,'legend145a')
  assert.equal(mapPriority(c).action,'gyms')
  assert.equal(adviceFor(c).gyms,true)
  const g={c,page:'gyms',world(place){this.place=place}}
  followGym(g,5)
  assert.equal(g.place,'saffron')
  assert.equal(c.focus,q.key)
  visit(c,g.place);delete c.destination
  checkNext(c,'coach5');clear(c,'coach5')
  checkNext(c,'gym5');clear(c,'gym5')
  assert.equal(reload(c).focus,q.key)
 }
 for(const [key,town] of Object.entries(helperPlaces)){
  assert.ok(availablePool(viridian(),landmarks[town]).some(id=>canTraverse({id},key)),key)
 }
})
test('All lead orders point to the actual missing report. The farewell in History stays true after the key opens Silph.',()=>{
 for(const a of rocketLeads)for(const b of rocketLeads){
  if(a===b)continue
  const last=rocketLeads.find(k=>k!==a&&k!==b)
  for(const badges of [0,7]){
   const c=viridian(25),book=newBook()
   gyms(c,Array.from({length:badges},(_,i)=>i))
   for(const key of [a,b,'raid','scope','fuji','west','riverside','ship','farewell'])clear(c,key,opts)
   const where=landmarks[catalogByKey[last].place]
   const memory=missionAt(c,catalogByKey.farewell).closing
   assert.ok(memory.includes(where.name))
   assert.doesNotMatch(memory,/meet you there/)
   assert.equal(follow(c,'lift'),where.id)
   checkNext(c,last)
   assert.equal(investigation(c).missing[0].key,last)
   assert.equal(callInfo(c,1).place,where.id)
   const rival=rememberCall(c,book,1)
   assert.ok(rival.text.includes(where.name))
   synchronize(c,book)
   assert.ok(!book.messages.some(m=>m.mission==='lift'))
   const j=journal(c);j.viewMission('lift')
   assert.match(j.output,new RegExp('mission:'+last+'"'))
   clear(c,last)
   assert.equal(c.focus,'lift')
   assert.equal(missionAt(reload(c),catalogByKey.farewell).closing,memory)
   checkNext(c,'lift')
   synchronize(c,book)
   assert.equal(book.messages.filter(m=>m.mission==='lift'&&pendingMessage(c,m)).length,1)
   assert.equal(callInfo(c,1).job.key,'lift')
   visit(c,'silph')
   checkNext(c,'lift')
   clear(c,'lift')
   assert.ok(!c.focus)
  }
 }
})
function gyms(c,order){
 for(const i of order)for(const part of ['coach','gym'])clear(c,part+i,opts)
}
test('The seventh available Gym is named, then the League route follows the actual Badge, Strength and summit checks',()=>{
 for(let left=0;left<7;left++){
  const c=viridian(25)
  assert.match(access(c,'indigo'),/eight Badges/)
  const order=[3,5,0,2,4,6,1].filter(i=>i!==left)
  gyms(c,order)
  assert.equal(gymHint(c),'The last open Gym is '+(gymPlaces[left]==='cinnabar'?'on ':'in ')+landmarks[gymPlaces[left]].name+'.')
  assert.ok(adviceFor(c).text.includes(gymHint(c)))
  assert.doesNotMatch(adviceFor(c).text,/first seven/)
  gyms(c,[left])
  for(const key of [...rocketRoute,'coach7','gym7'])clear(c,key,opts)
  assert.match(access(c,'indigo'),/Strength/)
  assert.match(callInfo(c,1).text,/Strength/)
  checkNext(c,'boulder')
  clear(c,'boulder')
  assert.match(access(c,'indigo'),/Route 23.*Hiker/)
  assert.match(callInfo(c,1).text,/Hiker/)
  checkNext(c,'gate')
  visit(c,'r23')
  assert.match(leagueHint(c),/^Challenge the Hiker/)
  assert.doesNotMatch(adviceFor(c).text,/Route 23/)
  clear(c,'gate')
  checkNext(c,'summit')
  assert.match(access(c,'indigo'),/rival on Victory Road/)
  assert.equal(callInfo(c,1).place,'victory')
  clear(c,'summit')
  assert.equal(leagueHint(c),'')
  assert.equal(access(c,'indigo'),'')
  assert.equal(callInfo(c,1).place,'indigo')
  assert.equal(mapPriority(c).action,'locate:indigo')
  visit(c,'indigo')
  assert.equal(mapPriority(c).action,'leagueDesk')
  assert.ok(enterLeague(c))
  clearBattle(c,leagueContext(c),{loss:true})
  assert.equal(mapPriority(c).action,'leagueDesk')
  assert.equal(adviceFor(c).place,'indigo')
 }
 const past=postgame()
 assert.equal(leagueHint(past),'')
 visit(past,'indigo')
 assert.ok(enterLeague(past))
 assert.match(callInfo(past,1).text,/title/)
})

test('Every locked assignment has a playable next step with no premature dialogue, portraits or reveals',()=>{
 const scripts=[...storyline,...requests]
 assert.equal(scripts.length,122)
 for(const starter of [1,4,7,25]){
  const c=viridian(starter)
  const notes=new Set()
  for(const q of scripts){
   if(complete(c,q))continue
   const source=JSON.stringify(c)
   const step=nextStep(c,q)
   assert.ok(step,q.key)
   if(step.q)assert.ok(!unmet(c,step.q),q.key)
   if(step.place&&step.place!==c.place)assert.ok(travelPlan(c,step.place).to,q.key+' '+step.place)
   const j=journal(c)
   j.viewMission(q.key)
   const str=missionLink(c,q,true)+(j.output||'')
   assert.doesNotMatch(str,/Silph Co\.\.|undefined|Victory Road before.*Badge|Mew’s last trail/)
   if(unmet(c,q)){
    assert.ok(!str.includes(missionAt(c,q).details),q.key)
    assert.doesNotMatch(str,/Giovanni|Mew(two)?\b|Gengar|waving goodbye|service key|wearing a suit/)
    assert.ok(str.includes(cast[0][0]),q.key)
    notes.add(q.key)
   }
   assert.equal(JSON.stringify(c),source)
  }
  for(const k of ['legend151b','legend150a','rematch4','scope','takeover','signal','gym7'])assert.ok(notes.has(k))
  assert.doesNotMatch(placeDetail(c,landmarks.garden),/Mew/)
  for(const k of ['fossils','bridge','raid'])clear(c,k,opts)
  const reveal=journal(c,false)
  reveal.viewMission('scope')
  assert.match(reveal.output,/Giovanni/)
  assert.doesNotMatch(reveal.output,/Viridian Gym/)
  assert.match(missionAt(c,catalogByKey.raid).closing,/emergency power/)
  assert.match(investigation(c).text,/emergency power/)
 }
})
test('Snorlax is a real early catch. Both shortcuts, descriptions and phone advice change together even at zero Badges.',()=>{
 const c=viridian(25),s=143
 const edges=['r12','r16'].map(id=>[id,adjacent(id).find(r=>r.gate==='flute')])
 for(const [id,r] of edges){
  assert.ok(roadNotice(c,r)&&!roadOpen(c,r))
  assert.match(placeDetail(c,landmarks[id]),/sleeping/i)
 }
 assert.equal(adviceFor(c,'Tracking',{id:s}).q.key,'fossils')
 for(const k of ['bridge','harbor','raid','scope','fuji'])clear(c,k,opts)
 const info=adviceFor(c,'Tracking',{id:s})
 assert.equal(info.q.key,'flute')
 assert.match(info.text,/Poké Flute.*Route 12.*catch Snorlax.*6 Badges/)
 assert.match(adviceFor({...c,bag:{}},'Tracking',{id:s}).text,/Get Poké Balls at a Poké Mart before trying to catch Snorlax/)
 assert.match(adviceFor({...c,box:Array(5000).fill(c.box[0])},'Tracking',{id:s}).text,/Make room in PC Storage before trying to catch Snorlax/)
 assert.equal(c.badges.length,0)
 for(const [id,r] of edges){
  visit(c,id)
  assert.ok(travelPlan(c,r.to).steps.length>1)
  assert.match(roadNotice(c,r),/Route 12/)
 }
 const {q}=clear(c,'flute')
 assert.ok(q.wild&&q.enemy.includes(s))
 const after=reload(c)
 for(const [id,r] of edges){
  visit(after,id)
  assert.deepEqual(travelPlan(after,r.to).steps,[r.to])
  assert.ok(roadOpen(after,r))
  assert.equal(roadNotice(after,r),'')
  assert.doesNotMatch(placeDetail(after,landmarks[id]),/sleeping|block|Snorlax/i)
  assert.ok(placeDetail(after,landmarks[id]).includes(landmarks[r.to].name))
 }
 const wild=adviceFor(after,'Tracking',{id:s})
 assert.match(wild.text,/6 Badges/);assert.ok(!wild.q)
 for(let id=1;id<=151;id++){
  const tip=adviceFor(after,'Tracking',{id})
  assert.ok(tip.text,species[id].name)
  assert.doesNotMatch(tip.text,/undefined|Silph Co\.\.|require Become Champion|at Become Champion/)
 }
 assert.match(adviceFor(after,'Tracking',{id:149}).text,/after you become Champion/)
})
test('A pinned mission survives every intermediate stop through the League, then returns the player to the promised rematch',()=>{
 const c=viridian(1),pin='legend145b'
 follow(c,pin)
 const reached=new Set()
 for(let i=0;i<80&&!complete(c,pin);i++){
  const step=currentStep(c)
  assert.ok(step)
  assert.equal(c.focus,pin)
  assert.ok(!step.q||!unmet(c,step.q),step.q?.key)
  if(step.gyms){
   const gym=[4,2,3,1,5,6,0].find(i=>!c.badges.includes(i))
   visit(c,gymPlaces[gym])
  }else if(step.league){
   visit(c,'indigo')
   assert.ok(enterLeague(c))
   for(let round=0;round<5;round++)clearBattle(c,leagueContext(c),opts)
  }else if(step.helper){
   visit(c,step.place)
   const id=availablePool(c,landmarks[step.place]).find(id=>canTraverse({id},step.helper))
   helper(c,id);c.order=[0]
  }else{
   assert.ok(!reached.has(step.q.key),step.q.key)
   reached.add(step.q.key)
   clear(c,step.q.key,opts)
  }
  verify(c)
 }
 assert.ok(complete(c,pin)&&!c.focus&&c.ending&&c.caught.includes(145))
 for(const k of [...rocketRoute,'warden','boulder','gate','summit','legend145a','legend145b'])assert.ok(reached.has(k),k)
})

test('Kanto remembers the work at a location, even after a detour or a reload',()=>{
 const c=viridian(25)
 const detail=(id,pattern,state=c)=>{
  const before=structuredClone(state)
  assert.match(placeDetail(state,landmarks[id]),pattern,id)
  assert.match(placeDetail(reload(state),landmarks[id]),pattern,id+' after saving')
  assert.deepEqual(state,before)
 }
 for(const id of ['viridian','moon','r24','tower','dojo','indigo','rock','grove','seafoam','victory','garden']){
  assert.equal(placeDetail(c,landmarks[id]),landmarks[id].detail)
 }
 for(const [i,second] of [false,true].entries()){
  const d=structuredClone(c)
  clear(d,'spar',{...opts,second})
  const first=species[catalogByKey.spar.pick[i]].name
  const next=species[catalogByKey.spar.pick[1-i]].name
  detail('dojo',new RegExp(first+' joined.*three Badges.*'+next),d)
  for(const id of [5,0,6])for(const part of ['coach','gym'])clear(d,part+id,opts)
  detail('dojo',new RegExp(first+' joined.*other discipline.*'+next),d)
  clear(d,'spar2',opts)
  detail('dojo',/Hitmonlee and Hitmonchan have joined/,d)
 }
 for(const i of [0,6,3,2,5,4,1]){
  clear(c,'coach'+i,opts);clear(c,'gym'+i,opts)
  const left=7-c.badges.length
  detail('viridian',!left?/shut.*Jenny/:left===1?/One Gym remains/:new RegExp(left+' Gyms remain'))
 }
 for(const key of rocketRoute){
  clear(c,key,opts)
  if(key==='fossils')detail('moon',/Clefairy is safe.*Route 4/)
  if(key==='bridge')detail('r24',/Jenny.*delivery list.*Bill/)
  if(key==='scope')detail('tower',/Scope.*Cubone.*Mr. Fuji/)
  if(key==='fuji')detail('tower',/Mr. Fuji and Cubone are safe/)
 }
 detail('viridian',/Gym is open/)
 for(const key of ['coach7','gym7','boulder','gate','summit'])clear(c,key,opts)
 detail('viridian',/Earth Badge.*Route 22/)
 detail('victory',/boulder is out of the way/)
 detail('indigo',/Five battles stand/)
 assert.match(gymBoard(c),/after the League/)
 const d=postgame()
 detail('indigo',/defend your title/,d)
 for(const key of ['beacon','warden'])clear(d,key,opts)
 for(const [place,pattern] of [['rock',/tunnel is lit.*Route 10/],['grove',/path you cut.*Route 3/],['seafoam',/boulders are in place.*Surf/]]){
  visit(d,place)
  assert.ok(d.opened.includes(place))
  detail(place,pattern,d)
 }
 assert.match(gymBoard(d),/Welcome back, Champion/)
 for(const k of ['pallet0','pallet1','pallet2','research','trace'])clear(d,k,opts)
 detail('garden',/spotted Mew/,d)
 clear(d,'legend151a',opts)
 detail('garden',/Mew is back/,d)
 clear(d,'legend151b',opts)
 detail('garden',/Mew joined/,d)
 for(const i of [1,0,6,7,3,2,4,5])for(const k of ['mentor','rematch'])clear(d,k+i,opts)
 assert.match(gymBoard(reload(d)),/won all eight rematches/)
})
