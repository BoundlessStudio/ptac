import test from 'node:test'
import assert from 'node:assert/strict'
import {personalTopic} from '../src/community/phone-stories.js'
import {fieldTalk} from '../src/community/field-talk.js'
import {newCampaign,skipLesson,encounter} from '../src/campaign.js'
import {fresh,champion,viridian,clear,visit,helper,verify,save,rocketRoute} from './kanto-path.mjs'
import {postgame} from './kanto-fixtures.mjs'
import {field} from './combat-fixture.mjs'
import {act,itemMove,medicinePlan,validTarget,where} from '../src/combat.js'
import {callInfo,currentInvitation,synchronize,requestJob,reply,rememberCall,invitationIndex} from '../src/community/contacts.js'
import {conditions} from '../src/conditions.js'
import {newBook,validBook} from '../src/community/records.js'
import {teamNow,joyCall} from '../src/community/team-call.js'
import {talkWith,invitationLine} from '../src/community/conversation.js'
import {caseReport,checkIn,nextTrip} from '../src/kanto/check-in.js'
import {adviceFor} from '../src/kanto/advice.js'
import {choosePartner} from '../src/trainer.js'
import {evolve,species} from '../src/roster.js'
import {restoreSave} from '../src/saves.js'
import {catalogByKey} from '../src/story.js'
import {register,registerEvolution} from '../src/kanto/rewards.js'
import {healAtCentre} from '../src/kanto/care.js'
import {enterLeague} from '../src/kanto/league.js'

const cheap={check:false}
const line=info=>[info.text,...info.questions.flat()].join(' ')
const contact=(c,id,options)=>line(callInfo(c,id,options))
const target=(b,v,k)=>validTarget(b,b.units[0],itemMove(k),where(b,v))

test('No lab placeholder is a caught partner. Pre-choice, chosen and skipped calls have different answers',()=>{
 for(const first of [1,4,7,25]){
  const c=newCampaign(43),book=newBook()
  assert.deepEqual(synchronize(c,book),[])
  assert.equal(book.messages.length,0)
  assert.match(contact(c,1),/Who are you picking/)
  assert.doesNotMatch(contact(c,0),/each have one|caught 1|my partner like|bulb|paw print|Pikachu/)
  assert.match(contact(c,0),/choose|pick/i)
  assert.ok(choosePartner(c,{first,name:'Hazel',number:13288}))
  assert.match(contact(c,0),/one partner/)
  assert.ok(contact(c,1).includes(species[first].name))
  const skipped=viridian(first)
  assert.doesNotMatch(contact(skipped,1),/Who are you picking|again since|another try/)
 }
})

test('Dex milestones use real counts on Journey, never on a specific topic or an active field, and history keeps old totals',()=>{
 const c=viridian(1),book=newBook()
 for(let n=1;n<=151;n++){
  register(c,n)
  const info=callInfo(c,0,{topic:'Journey'})
  if([25,50,100,151].includes(n)){
   assert.match(info.text,new RegExp(String(n)+' species|'+n+' different species'))
   assert.equal(rememberCall(c,book,0,{}).text,info.text)
   assert.doesNotMatch(callInfo(c,0,{topic:'Types'}).text,/records now cover|All 151 species/)
   assert.doesNotMatch(callInfo(c,0,{topic:'Journey',...field({team:[1]})}).text,/records now cover|All 151 species/)
   if(n===25)assert.match(line(info),/What would you study next.*Compare.*PC/)
  }else assert.doesNotMatch(info.text,/records now cover|All 151 species/)
 }
 assert.equal(book.messages.filter(m=>m.outgoing).length,4)
 assert.ok(book.messages.some(m=>m.outgoing&&m.text.includes('25 different species')))
 assert.ok(validBook(structuredClone(book)))
})

test('The rival invites the current starter only when it can battle. A full, down or out-of-balls team gets a legal next step',()=>{
 const c=viridian(25)
 assert.match(callInfo(c,1).text,/Bring your Pikachu/)
 c.bag={}
 assert.doesNotMatch(contact(c,1),/catch another partner/)
 assert.match(contact(c,1),/Poké Mart|Poké Balls/)
 helper(c,16)
 // An incomplete roster cannot turn a different lead into the lab partner.
 const partial={...c,box:[c.box[1]],order:[0]}
 assert.doesNotMatch(talkWith(partial,1,currentInvitation(c,1)),/Bring your/)
 c.order=[1]
 assert.doesNotMatch(callInfo(c,1).text,/Bring your Pikachu/)
 assert.match(contact(c,1),/bringing Pikachu from your PC/)
 c.order=[0,1]
 c.box[0].condition=0
 assert.doesNotMatch(callInfo(c,1).text,/Bring your Pikachu/)
 assert.match(contact(c,1),/Pidgey.*last one standing/)
 c.box[1].condition=0
 const before=structuredClone(c)
 assert.match(contact(c,1),/take a break.*Center/)
 assert.doesNotMatch(contact(c,1),/catch another|Bring your|keep.*reserve/i)
 assert.match(callInfo(c,2).text,/Pikachu fainted.*Center.*here/)
 assert.doesNotMatch(callInfo(c,2).text,/Come by Viridian City/)
 assert.equal(adviceFor(c,'Evolution').species,25)
 assert.deepEqual(c,before)
 assert.equal(healAtCentre(c),2)
 assert.match(callInfo(c,2).text,/healthy/)
 verify(c)
})

test('Joy offers Revive for both field and ball recovery and respects missing supplies and a blocked switch',()=>{
 const c=viridian(7)
 const {b,u,g,observer,v}=field({team:[7,16,19],enemy:[1],fieldLimit:2,bag:{Revive:1}})
 const info=()=>contact(c,2,{b})
 g.hp=0
 const before=structuredClone(b)
 assert.equal(medicinePlan(b,g.uid,'Revive').landing,g.i)
 assert.ok(target(b,g,'Revive'))
 assert.match(info(),/1 Revive left.*Revive will bring it back/)
 assert.deepEqual(b,before)
 const tile=g.i
 for(const i of [0,u.i,v.i]){
  g.i=i
  assert.ok(!target(b,g,'Revive'))
  assert.equal(medicinePlan(b,g.uid,'Revive').landing,null)
  assert.match(info(),/1 Revive left.*Revive will bring it back/)
 }
 g.i=tile
 b.replacement=g.uid
 assert.doesNotMatch(info(),/switch in|1 Revive left|Revive will bring/)
 delete b.replacement
 b.bag.Revive=0
 assert.match(info(),/no Revive left/)
 b.bag.Revive=1
 assert.ok(act(b,itemMove('Revive'),tile))
 assert.equal(g.hp,Math.ceil(g.max/2))
 const f=field({team:[7,16,19],enemy:[1],fieldLimit:2,bag:{Revive:1}})
 f.observer.hp=0
 assert.ok(f.observer.reserve&&medicinePlan(f.b,f.observer.uid,'Revive'))
 assert.match(contact(c,2,f),/Rattata fainted.*1 Revive left/)
 assert.equal(observer.hp,observer.max)
})

test('A legal Ether can clear sleep on the field. A status cure alone does not give back HP or work in the overworld',()=>{
 const c=viridian(25)
 c.box[0].fieldAilments={sleep:2}
 c.bag={Ether:1}
 assert.doesNotMatch(contact(c,2),/Ether/)
 for(const reserve of [false,true]){
  const f=field({team:[25,16,19],enemy:[1],fieldLimit:2,bag:{Ether:1}})
  const {b}=f,p=reserve?f.observer:f.g
  p.status.sleep=2;p.energy=0;p.hp--
  const hp=p.hp
  const info=()=>contact(c,2,f)
  const before=structuredClone(b)
  assert.match(info(),/1 Ether left.*Ether.*clear/)
  assert.doesNotMatch(info(),/needs a Full Restore|back to full HP/)
  assert.deepEqual(b,before)
  b.bag.Ether=0
  assert.doesNotMatch(info(),/1 Ether left|Ether clears/)
  b.bag.Ether=1
  if(reserve){
   const plan=medicinePlan(b,p.uid,'Ether')
   assert.ok(plan)
   assert.ok(plan.cleared.includes('sleep'))
  }else{
   assert.ok(target(b,p,'Ether'))
   assert.ok(act(b,itemMove('Ether'),p.i))
   assert.ok(!p.status.sleep)
   assert.equal(p.hp,hp)
   assert.equal(p.energy,5)
  }
 }
})

test('Joy and the rival never borrow the healthy world party or a Center when no League partner is fit',()=>{
 const c=postgame(43)
 visit(c,'indigo')
 assert.ok(enterLeague(c))
 for(const m of c.league.squad)m.condition=0
 c.league.pack={Revive:1}
 assert.match(contact(c,1),/take a break.*League bag/)
 assert.match(contact(c,2),/fainted.*1 Revive left.*League bag/)
 assert.doesNotMatch(contact(c,2),/whole party is healthy|to a Center/)
 assert.equal(adviceFor(c,'Evolution').species,c.league.squad[0].id)
 const bench=viridian(25)
 bench.box[0].condition=0
 bench.puzzle={place:'grove'}
 const party=teamNow(bench)
 assert.equal(joyCall(bench,party),'Pikachu fainted. '+party.remedy)
})

test('Officer Jenny distinguishes the river stop and the Zapdos rescue before and after recruitment',()=>{
 const c=viridian(1)
 for(const key of ['fossils','bridge','raid','scope','fuji','west'])clear(c,key,cheap)
 visit(c,'cerulean')
 assert.match(caseReport(c),/in Cerulean City.*rival by the river/)
 assert.ok(contact(c,3).includes(caseReport(c)))
 const p=postgame(83),book=newBook()
 clear(p,'warden',cheap)
 clear(p,'legend145a',cheap)
 const old=requestJob(p,book,3,'intercept')
 assert.ok(old)
 const letter=structuredClone(book.messages[old.index])
 clear(p,'legend145b',cheap)
 const updated=newBook()
 const {index}=requestJob(p,updated,3,'intercept')
 assert.match(updated.messages[index].text,/trap.*safe for you and Zapdos/)
 assert.match(rememberCall(p,book,3,{from:letter.key}).text,/Zapdos is safe/)
 assert.deepEqual(book.messages[old.index],letter)
 assert.equal(requestJob(p,book,3,'intercept').index,old.index)
 clear(p,'intercept',cheap)
 assert.ok(!requestJob(p,book,3,'intercept'))
 assert.match(rememberCall(p,book,3,{from:letter.key}).text,/finished/)
})

test('Rescue commitment, the last ordinary request and a closed board keep Joy’s sender, text and one actionable letter',()=>{
 const c=viridian(7),book=newBook()
 for(const n of [0,1,2,3])for(const k of ['coach','gym'])clear(c,k+n,cheap)
 for(const key of rocketRoute)clear(c,key,{...cheap,group:'Rescue'})
 const info=callInfo(c,2)
 assert.equal(info.job.key,'silphTest')
 assert.match(info.text,/Chansey.*kit/)
 const {index}=requestJob(c,book,2,'silphTest'),m=book.messages[index]
 assert.ok(reply(c,book,m.key))
 assert.ok(reply(c,book,m.key,true))
 const r=restoreSave(JSON.parse(JSON.stringify(save(c)))).c
 const transcript=rememberCall(r,book,2,{from:m.key})
 assert.equal(transcript.job.key,'silphTest')
 assert.equal(transcript.text,info.job.details)
 assert.equal(invitationIndex(book,'silphTest',r),index)
 clear(r,'silphTest',cheap)
 assert.ok(!requestJob(r,book,2,'silphTest'))
 assert.ok(!reply(r,book,m.key,true))
 visit(r,'pallet')
 const calls=new Set()
 for(let j=callInfo(r,2).job;j;j=callInfo(r,2).job){
  assert.ok(!calls.has(j.key),j.key)
  calls.add(j.key)
  clear(r,j.key,cheap)
 }
 visit(r,'r1')
 assert.equal(callInfo(r,2).job,undefined)
 assert.match(callInfo(r,2).text,/tired team to a Center/)
})

test('Directions recompute for an unpinned trip, a blocked destination and a completed stop without changing the saved pin',()=>{
 const c=viridian(1)
 c.destination='pewter'
 const other=nextTrip(c)
 assert.match(other.text,/Pewter City.*Route 2/)
 assert.doesNotMatch(other.text,/following/)
 c.focus='coach0'
 assert.match(nextTrip(c).text,/following.*Pewter/)
 assert.match(checkIn(c,catalogByKey.coach0),/Next stop/)
 c.destination='indigo'
 assert.equal(nextTrip(c),undefined)
 assert.equal(adviceFor(c).q.key,'coach0')
 assert.equal(c.focus,'coach0')
})

test('Rival directions without an invitation still know when the player is at the river or on deck',()=>{
 const c=viridian(4)
 clear(c,'west',cheap)
 for(const [key,place,road,arrival] of [
  ['riverside','cerulean',/river.*Cerulean City/i,/here.*river/i],
  ['ship','anne',/S\.S\. Anne.*deck/i,/aboard.*deck/i]
 ]){
  const info=callInfo(c,1)
  assert.equal(info.job.key,key)
  assert.equal(info.place,place)
  assert.match(talkWith(c,1),road)
  visit(c,place)
  const here=restoreSave(JSON.parse(JSON.stringify(save(c)))).c
  assert.match(talkWith(here,1),arrival)
  assert.doesNotMatch(talkWith(here,1)+' '+contact(here,1),/come by|come to|travel to|race you/i)
  assert.equal(checkIn(here,info.job),'You’re here · '+(place==='anne'?'S.S. Anne':'Cerulean City'))
  clear(c,key,cheap)
  assert.doesNotMatch(talkWith(c,1),arrival)
 }
})

test('The rival remembers the lab, follows the original partner through evolution and storage, and sees the actual Route 22 field',()=>{
 for(const starter of [1,4,7,25]){
  const c=viridian(starter),book=newBook(),m=c.box[0]
  helper(c,16);helper(c,19)
  synchronize(c,book)
  const letter=structuredClone(book.messages.find(v=>v.mission==='west'))
  const original=rememberCall(c,book,1)
  const early=structuredClone(book.messages.find(v=>v.outgoing))
  assert.ok(original.questions[0][1].includes('your '+species[starter].name))
  m.nickname='Flash'
  assert.ok(callInfo(c,1).text.includes('Bring Flash the '+species[starter].name))
  for(const n of [1,5,3,0])for(const prefix of ['coach','gym'])clear(c,prefix+n)
  const path=species[m.id].evolutions[0]
  if(path[1]==='Item')c.bag[path[2]]=1
  else m.level=Math.max(m.level,path[2])
  assert.ok(evolve(m,path,c))
  registerEvolution(c,m.id)
  const form=species[m.id].name
  delete m.nickname
  const live=rememberCall(c,book,1,{from:letter.key})
  const ace=species[live.job.enemy.at(-1)].name
  assert.ok(live.questions[0][1].includes(ace)&&live.questions[0][1].includes('your '+form))
  assert.ok(live.questions.at(-1)[1].includes(form))
  assert.deepEqual(book.messages.find(v=>v.key===early.key),early)
  assert.deepEqual(book.messages.find(v=>v.key===letter.key),letter)
  assert.ok(validBook(structuredClone(book)))
  m.nickname='Flash'
  c.order=[1,2]
  const boxed=callInfo(c,1).questions[0][1]
  assert.ok(boxed.includes('Flash the '+form))
  assert.doesNotMatch(boxed,/Bring|can do/)
  c.order=[1,0,2]
  const ready=callInfo(c,1)
  assert.ok(ready.questions[0][1].includes('Flash the '+form))
  assert.match(ready.questions.at(-1)[1],/Pidgey/)
  c.order=[0,1,2]
  visit(c,'r22',true)
  const at=callInfo(c,1)
  assert.ok(at.text.includes(ace)&&at.questions[0][1].includes('Flash the '+form))
  const ctx={main:at.job.n},b=encounter(c,ctx)
  verify(c,b,ctx)
  const now=()=>callInfo(c,1,{b,ctx}).text
  assert.ok(now().includes('Flash')&&now().includes('my '+ace))
  b.units.at(-1).hp=0
  assert.ok(!now().includes(ace))
  for(const u of b.units)if(!u.side)u.hp=0
  assert.match(now(),/watching the turn order/)
 }
})
test('On Route 22 the rival notices you, and only mentions a Badge you have earned',()=>{
 for(const first of [1,4,7,25])for(const won of [false,true]){
  const c=viridian(first)
  if(won)for(const k of ['coach0','gym0'])clear(c,k,cheap)
  visit(c,'r22')
  const job=currentInvitation(c,1),lead=species[job.enemy.at(-1)].name
  const letter=invitationLine(c,job,1),call=callInfo(c,1)
  assert.equal(job.key,'west')
  assert.ok(letter.includes(lead+' spotted you on Route 22'))
  assert.equal(letter.includes('Boulder Badge'),won)
  assert.ok(call.text.startsWith(lead+' and I picked'))
  assert.match(call.text,/Our first match/)
 }
})

test('One last report on site, Tower flowers, the service key and the Rescue callback follow the actual case',()=>{
 const c=viridian(7)
 for(const k of ['west','riverside','ship','bridge','harbor','raid','scope','fuji'])clear(c,k,cheap)
 assert.match(talkWith(c,1),/flowers.*Pokémon Tower/)
 clear(c,'farewell',cheap)
 assert.equal(callInfo(c,1).place,'moon')
 visit(c,'moon')
 assert.match(caseReport(c),/moonstones.*last report.*Silph Co\./)
 assert.match(callInfo(c,1).text,/right place.*here/)
 assert.equal(callInfo(c,1).job,undefined)
 clear(c,'fossils',cheap)
 assert.match(talkWith(c,1),/service key/)
 assert.equal(callInfo(c,1).job.key,'lift')
 for(const k of ['lift','employees','signal','takeover'])clear(c,k,{...cheap,group:'Rescue'})
 assert.match(contact(c,3),/chose Rescue at Silph Co\./)
})

test('A played first match is remembered at Indigo. A second title win and Fuji’s Eevee answers use their own milestones',()=>{
 const c=fresh(25)
 clear(c,'duel',cheap)
 for(const k of ['catch','catch2','relay'])assert.ok(skipLesson(c,k))
 clear(c,'west',{...cheap,loss:true})
 champion(c,cheap)
 assert.match(contact(c,1),/first match against your Pikachu/)
 assert.match(contact(c,1),/lost my first Gym match/)
 assert.doesNotMatch(callInfo(c,1).text,/more than once/)
 champion(c,cheap)
 assert.match(callInfo(c,1).text,/title fight more than once/)
 for(const k of ['eevee0','eevee1','eevee2'])clear(c,k,cheap)
 const fuji=callInfo(c,13)
 assert.match(fuji.text,/patiently.*Eevee/)
 assert.match(line(fuji),/patch of sunlight/)
 verify(c)
})

test('Older duplicate letters from two secondary contacts preserve both accounts without sending another call',()=>{
 const c=viridian(4),b=newBook()
 const {index}=requestJob(c,b,2,'viridian1')
 const a=b.messages[index]
 a.id=3
 b.messages.push({...a,id:0,key:'old-viridian1',text:'A note from the lab.',read:true})
 for(let i=0;i<2;i++){
  synchronize(c,b)
  const copies=b.messages.filter(m=>m.mission==='viridian1')
  assert.equal(copies.length,1)
  assert.equal(copies[0].read,true)
  assert.deepEqual(copies[0].also.map(m=>[m.id,m.text]),[[0,'A note from the lab.']])
  assert.equal(copies[0].id,3)
  assert.ok(validBook(b))
 }
})

test('Calling from the field without a topic, a missing target or an empty enemy wave never invents an opponent',()=>{
 const c=viridian(1)
 const {b,v}=field({team:[1,16],enemy:[19],objective:'capture'})
 assert.equal(callInfo(c,0,{b}).text,adviceFor(c,'Tactics',{b}).text)
 delete b.mark
 assert.match(callInfo(c,1,{b}).text,/rooting for you/)
 b.objective='survive'
 v.hp=0
 assert.match(callInfo(c,1,{b}).text,/turn order/)
 assert.match(fieldTalk(c,13,{ready:[]},{b}).text,/Take care/)
})

test('A forced replacement pauses Bill’s ordinary switch advice. A short-handed rival checks the live kit',()=>{
 const c=viridian(25)
 visit(c,'bill')
 const {b,u}=field({team:[25,16,19],enemy:[1],fieldLimit:2})
 assert.match(personalTopic(c,12,teamNow(c,{b}))[1],/after the battle/)
 u.hp=0;b.replacement=u.uid
 assert.match(contact(c,12,{b}),/healthy reserve to take the empty spot/)
 assert.match(adviceFor(c,'Journey',{b}).text,/healthy partner/)
 assert.match(contact(c,1,{b}),/Only two left on their feet\?/)
 assert.doesNotMatch(contact(c,1,{b}),/Pokémon Center|catch another/)
})

test('Joy names multiple conditions, and never recommends switching into the very partner she says is injured',()=>{
 const c=viridian(25)
 const {b,u,observer,g}=field({team:[25,16,19],enemy:[1],fieldLimit:2})
 b.bag={'Full Restore':1}
 u.status={sleep:2,poison:2}
 assert.match(contact(c,2,{b}),/Pikachu is asleep and poisoned.*Full Restore clears Sleep and Poison\./)
 u.status={};b.bag={}
 u.hp=1
 assert.match(contact(c,2,{b}),/switch to Rattata now/)
 u.hp=u.max
 for(const other of [observer,g]){
  other.hp=1
  const text=contact(c,2,{b})
  assert.ok(text.includes(other.name+' has 1 of '))
  assert.doesNotMatch(text,/switch to Rattata now/)
  other.hp=other.max
 }
})

test('Joy names every curable condition in plain language, including a teammate with full HP',()=>{
 const symptoms={
  burn:'burned',poison:'poisoned',snare:'one step',sleep:'asleep',paralysis:'paralyzed',flinch:'flinching',
  seed:'Leech Seed',bind:'trapped',toxic:'badly poisoned',confusion:'confused',pursuit:'Pursuit',grounded:'grounded'
 }
 const c=viridian(25),{b,g}=field({team:[25,7],enemy:[1],bag:{Ether:1}})
 for(const key of conditions){
  g.status={[key]:2}
  const answer=callInfo(c,2,{b})
  assert.ok(answer.text.includes('Squirtle is ')&&answer.text.includes(symptoms[key]),key+' '+answer.text)
  assert.match(line(answer),/Ether clears/)
  assert.doesNotMatch(line(answer),/undefined|null|whole party is healthy/)
 }
 g.status={}
 assert.match(callInfo(c,2,{b}).text,/whole party is healthy/)
})
