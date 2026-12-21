// Test invitation and conversation state against actual story choices.
// The fixture settles objectives; kanto-sweep plays the encounters.
import test from 'node:test'
import assert from 'node:assert/strict'
import {newBook,getBook,putBook,validBook} from '../src/community/records.js'
import {towns} from '../src/kanto/atlas.js'
import {enterLeague,leaveLeague} from '../src/kanto/league.js'
import {directory,canRoute,invitationPaused,callInfo,currentInvitation,invitationIndex,primarySender,pendingMessage,reply,
 rememberCall,synchronize,refreshMessages,unread,unreadMessages,markRead,accepted} from '../src/community/contacts.js'
import {invitationLine} from '../src/community/conversation.js'
import {complete,storyline,requests,catalogByKey} from '../src/story.js'
import {closingLine} from '../src/kanto/plot.js'
import {fieldLines} from '../src/kanto/field-lines.js'
import {investigation,missionAt,unmet,leagueEncounter} from '../src/kanto/progress.js'
import {gyms} from '../src/kanto/leaders.js'
import {travel,encounter} from '../src/campaign.js'
import {species} from '../src/roster.js'
import {mapPriority} from '../src/kanto/world-ui.js'
import {save,fresh,viridian,clear,visit,verify,rocketRoute,champion,eight} from './kanto-path.mjs'
import {restoreSave} from '../src/saves.js'
import {fieldParty} from './kanto-fixtures.mjs'

const starters=[1,4,7,25],rivals=['west','riverside','ship','farewell','lift','summit']
const invalid=/Join me in |Review the objective|I remember your|lead[s]? since Pallet|told me to watch|in Route \d|Co\.\.|badge gates|gates close|eighth gate|Commons|Keepers|Sunbrook|Tamsin|undefined|null|\[object /i
const load=c=>restoreSave(JSON.parse(JSON.stringify(save(c)))).c
const mission=(c,key)=>missionAt(c,catalogByKey[key])
const message=(b,key)=>b.messages[invitationIndex(b,key)]
const stated=(s,where)=>{assert.ok(s&&s.length<600,where);assert.doesNotMatch(s,invalid,where)}
const opts={check:false}
function disk(){
 const data=new Map()
 return {getItem:k=>data.get(k)??null,setItem:(k,v)=>data.set(k,v),removeItem:k=>data.delete(k)}
}
function persist(c,b){
 const db=disk()
 assert.ok(validBook(b))
 assert.ok(putBook(c,b,db))
 const read=getBook(c,db)
 assert.deepEqual(read,JSON.parse(JSON.stringify(b)))
 return read
}
function throughLift(starter=25){
 const c=viridian(starter,43)
 for(const key of rocketRoute){
  clear(c,key,opts)
  if(key==='lift')break
 }
 verify(c)
 return c
}

test('All four starters · Joy owns the one stairwell invitation. Jenny can reach it without sending a second copy',()=>{
 for(const starter of starters){
  const c=throughLift(starter),before=structuredClone(c),b=newBook()
  synchronize(c,b)
  const v=message(b,'employees')
  assert.equal(v.id,2);assert.match(v.text,/Chansey.*employees.*Silph Co\..*stairwell/)
  for(const id of [3,2,3,2]){
   const info=rememberCall(c,b,id)
   assert.equal(info.job.key,'employees')
   assert.equal(message(b,info.job.key),v)
   assert.match(info.text,id===2?/Chansey/:/Joy’s invitation/)
  }
  assert.equal(new Set(b.messages.filter(m=>m.outgoing).map(m=>m.text)).size,2)
  assert.equal(b.messages.filter(m=>m.mission==='employees').length,1)
  assert.equal(unreadMessages(c,b).filter(m=>m.mission==='employees').length,1)
  assert.deepEqual(synchronize(c,persist(c,b)),[])
  assert.deepEqual(c,before)
 }
})
test('Old saved duplicates coalesce by assignment, including reversed order, thanks, acceptance, closed mail and read state',()=>{
 const base=throughLift()
 for(const order of [[2,3],[3,2]])for(const response of ['new','read','thanked','accepted'])for(const closed of [false,true]){
  const c=structuredClone(base),b=newBook()
  synchronize(c,b)
  const src=message(b,'employees')
  b.messages=b.messages.filter(v=>v!==src)
  const copies=order.map(id=>({...src,id,day:id,text:'Saved text from '+id,key:'invite-'+id+'-employees'}))
  if(response!=='new')copies[0].read=true
  if(response==='thanked')copies[0].reply='Thanks for the update!'
  if(response==='accepted'){copies[0].reply='I’ll follow that assignment.';copies[1].reply='Thanks for the update!'}
  b.messages.push(...copies)
  if(closed)clear(c,'employees',opts)
  const book=persist(c,b)
  synchronize(c,book)
  const v=message(book,'employees')
  assert.equal(book.messages.filter(m=>m.mission==='employees').length,1)
  assert.equal(v.text,'Saved text from 2')
  assert.equal(v.also.length,1);assert.equal(v.also[0].text,'Saved text from 3')
  assert.equal(v.read,response!=='new')
  assert.equal(accepted(v),response==='accepted')
  assert.equal(unreadMessages(c,book).includes(v),response==='new'&&!closed)
  assert.equal(reply(c,book,v.key,true),response!=='accepted'&&!closed)
  assert.equal(reply(c,book,v.key,true),false)
  assert.deepEqual(synchronize(c,persist(c,book)),[])
 }
})
test('A thank you leaves tracking available. Only explicit tracking replaces the interrupted journey',()=>{
 for(const old of [false,true]){
  const c=viridian(25,43),b=newBook()
  assert.ok(travel(c,'pewter'));assert.equal(c.place,'r2')
  // world-ui.go remembers the rest of a multi-leg trip after travel().
  c.destination='pewter';verify(c)
  synchronize(c,b)
  const v=message(b,'west'),before=structuredClone(c)
  assert.equal(pendingMessage(c,v),true)
  assert.ok(reply(c,b,v.key));assert.equal(reply(c,b,v.key),false)
  if(old)delete v.thanked
  assert.ok(!accepted(v))
  rememberCall(c,b,1)
  markRead(c,b,new Set(unreadMessages(c,b).map(m=>m.key)))
  assert.deepEqual(c,before)
  assert.match(mapPriority(c).line,/Pewter City/)
  const book=persist(c,b),player=load(c)
  assert.ok(reply(player,book,v.key,true))
  assert.equal(player.focus,'west');assert.ok(!('destination'in player))
  assert.match(mapPriority(load(player)).line,/Route 22/)
  assert.equal(reply(player,book,v.key,true),false)
  const tracked=message(persist(player,book),'west')
  assert.equal(tracked.reply,'You’re on! See you on Route 22!')
  assert.ok(tracked.read&&tracked.thanked&&accepted(tracked))
  clear(player,'west')
  assert.ok(!pendingMessage(player,tracked))
  assert.equal(reply(player,book,v.key),false)
 }
})
test('No travel spam · thirteen stops, a repeated contact, menu refresh and reloading never deliver local requests',()=>{
 for(const starter of starters){
  const c=viridian(starter,43),b=newBook()
  assert.equal(synchronize(c,b,'All updates').length,3)
  const start=structuredClone(b)
  for(const place of 'pallet r1 viridian forest pewter moon cerulean r24 vermilion celadon fuchsia saffron cinnabar'.split(' ')){
   visit(c,place)
   assert.equal(c.badges.length,0)
   assert.deepEqual(synchronize(c,b),[])
   assert.deepEqual(synchronize(load(c),persist(c,b)),[])
   assert.deepEqual(b,start)
  }
  assert.equal(unread(c,b),3)
  assert.equal(b.messages.filter(m=>m.mission).length,1)
  const before=structuredClone(c)
  for(const id of directory(c)){
   const info=rememberCall(c,b,id)
   assert.ok(info?.questions?.length)
   if(info.job){
    const v=message(b,info.job.key)
    assert.ok(v);assert.ok(pendingMessage(c,v))
    assert.equal(v.id,primarySender(info.job))
    if(v.mission!=='west')assert.ok(v.read)
   }
  }
  assert.equal(unread(c,b),3)
  assert.deepEqual(c,before)
 }
})
test('Route 22 dialogue responds to the actual rival and Badge count. Its archived result survives later wins',()=>{
 for(const starter of starters)for(const order of [[0,1,2,3,4,5,6],[6,2,4,3,1,5,0]]){
  const initial=viridian(starter),b=newBook()
  const seen=new Set()
  synchronize(initial,b)
  const west=structuredClone(message(b,'west'))
  for(let n=0;n<=7;n++){
   const c=structuredClone(initial),job=currentInvitation(c,1)
   assert.equal(job.key,'west')
   const partner=species[job.enemy.at(-1)].name
   const incoming=invitationLine(c,job,1),phone=callInfo(c,1).text
   for(const text of [incoming,phone,fieldLines(job,c)[0][1]]){
    stated(text,starter+' / '+n);assert.ok(text.includes(partner),text+' / '+partner)
   }
   seen.add(job.details)
   if(n===7)assert.match(job.details,/Seven Badges/)
   if(n===0)assert.match(job.details,/eight Badges/)
   assert.doesNotMatch(investigation(c).text,invalid)
   assert.deepEqual(synchronize(c,b).filter(m=>m.mission==='west'),[])
   assert.deepEqual(message(b,'west'),west)
   clear(c,'west',opts)
   if(n<7)for(const k of ['coach','gym']){clear(c,k+order[n],opts);clear(initial,k+order[n],opts)}
   const historic=mission(load(c),'west')
   assert.equal(historic.details,job.details)
   assert.equal(historic.closing,job.closing)
  }
  assert.equal(seen.size,8)
 }
})
test('Rival arc, evidence and League · no spoilers from future missions, missions stay legal and each call has its own voice',()=>{
 for(const starter of starters){
  const c=viridian(starter),b=newBook(),incoming=new Set(),outgoing=new Set()
  const first=mission(fresh(starter),'duel')
  assert.equal(first.rival,0)
  for(const key of [...rocketRoute,...[0,1,2,3,4,5,6,7].flatMap(i=>['coach'+i,'gym'+i]),'boulder','gate','summit']){
   const before=structuredClone(c)
   synchronize(c,b,'All updates')
   const info=rememberCall(c,b,1)
   if(rivals.includes(key)){
    assert.equal(info.job.key,key)
    const v=message(b,key)
    assert.ok(v&&v.call)
    for(const text of [v.text,info.text])stated(text,key)
    incoming.add(v.text);outgoing.add(info.text)
    assert.notEqual(info.text,v.text)
    assert.equal(complete(c,key),false)
   }
   for(const m of unreadMessages(c,b)){
    if(!m.mission)continue
    assert.equal(unmet(c,catalogByKey[m.mission]),'')
    assert.ok(canRoute(c,m.place))
   }
   assert.deepEqual(c,before)
   const q=clear(c,key,{...opts,group:'League',path:'Rescue'}).q
   if(q.rocket){
    assert.doesNotMatch(q.closing,invalid)
    if(['bridge','raid','signal','ambush','executive'].includes(key))assert.equal(closingLine(q)[0],3)
   }
  }
  assert.equal(incoming.size,6);assert.equal(outgoing.size,6)
  for(const rematch of [false,true]){
   const state={...c,league:{n:4,rematch}},job=leagueEncounter(state)
   const line=fieldLines(job,state)[0][1]
   assert.ok(line.includes(species[job.enemy.at(-1)].name))
   assert.match(line,rematch?/challenge you/:/Pallet/)
  }
  assert.ok(validBook(b));assert.ok(persist(c,b))
 }
})
test('Every eligible contact request has a written invitation. No empty buttons, recycled template or invented speaker',()=>{
 const c=viridian(25),ids=new Set(),texts=new Set()
 for(const q of [...storyline,...requests]){
  const id=primarySender(q)
  if(q.tutorial&&q.key!=='forestClinic'||id>13||q.key==='duel')continue
  const job=missionAt(c,q),line=invitationLine(c,job,id)
  stated(line,q.key)
  assert.ok(!texts.has(line),'same message '+q.key)
  assert.equal(id,q.key==='employees'?2:q.rocket?3:q.speaker)
  ids.add(id);texts.add(line)
 }
 assert.equal(ids.size,14)
 assert.ok(texts.size>=75,texts.size)
 for(const q of [...storyline,...requests]){
  const job=missionAt(c,q)
  for(const [who,line]of [...fieldLines(job,c),closingLine(job)]){
   assert.ok(Number.isInteger(who)&&who>=0&&who<=23)
   stated(line,q.key)
  }
 }
})

test('Local rescue callbacks have the right voice, change with the job and never rewrite earlier lessons',()=>{
 const c=viridian(7)
 const all=new Set()
 for(const town of towns){
  const initial=structuredClone(c)
  const line=(x,k)=>fieldLines(mission(x,town+k),x).at(-1)[1]
  const first=line(c,0),practice=line(c,2)
  clear(initial,town+0,opts);clear(initial,town+1,opts)
  assert.equal(line(initial,0),first)
  clear(c,town+1,opts)
  const field=line(c,0),trainer=line(c,2)
  for(const text of [field,trainer]){
   stated(text,town);assert.ok(text.length<=140,text)
   assert.notEqual(text,first);assert.notEqual(text,practice)
   assert.ok(!all.has(text));all.add(text)
  }
  clear(c,town+0,opts);clear(c,town+2,opts)
  assert.equal(line(c,0),field);assert.equal(line(c,2),trainer)
 }
 verify(c)
 assert.equal(all.size,20)
})
test('Eight Leader arcs · first challenge, Badge, mentorship, rematch and its aftermath have distinct answers and recorded history',()=>{
 for(const order of [[0,1,2,3,4,5,6],[6,5,4,3,2,1,0]]){
  const c=viridian(25),b=newBook()
  const history=new Map()
  const phase=(n,key)=>{
   const info=rememberCall(c,b,4+n)
   assert.equal(info.job?.key,key)
   for(const word of [info.text,...info.questions.flat()])stated(word,key)
   if(!history.has(n))history.set(n,new Set())
   const lines=history.get(n)
   assert.ok(!lines.has(info.text),info.text);lines.add(info.text)
   const letter=b.messages.findLast(v=>v.outgoing&&v.id===4+n)
   const count=b.messages.length
   assert.deepEqual(rememberCall(c,b,4+n),info)
   assert.equal(b.messages.length,count)
   assert.deepEqual(letter.questions,info.questions)
   if(key){
    const job=info.job,v=message(b,key)
    assert.equal(v.id,n+4)
    assert.ok(pendingMessage(c,v))
    if(key.startsWith('rematch')){
     const line=fieldLines(job,c).at(-1)[1]
     assert.notEqual(line,job.setup);assert.notEqual(line,job.details)
     assert.ok(info.questions.some(([q])=>q.includes('rematch')))
    }
   }
  }
  for(const n of [...order,7]){
   if(n===7)for(const key of rocketRoute)clear(c,key,opts)
   assert.ok(!callInfo(c,n+4))
   clear(c,'coach'+n,opts);synchronize(c,b)
   phase(n,'gym'+n);assert.ok(message(b,'gym'+n).call)
   const previous=c.badges.at(-1)
   if(previous!=null&&n!==7){
    const text=fieldLines(mission(c,'gym'+n),c).at(-1)[1]
    const prior=gyms[previous]
    assert.ok(text.includes(prior.name),text)
   }
   clear(c,'gym'+n,opts)
   phase(n,'mentor'+n)
   const paused=callInfo({...c,puzzle:{}},n+4)
   assert.equal(paused.job,undefined);assert.ok(paused.text.includes(gyms[n].badge))
   clear(c,'mentor'+n,opts)
   phase(n,undefined)
  }
  for(const key of ['boulder','gate','summit'])clear(c,key,opts)
  visit(c,'indigo')
  const before=structuredClone(b.messages)
  champion(c,opts)
  for(const n of [...order,7]){
   phase(n,'rematch'+n)
   clear(c,'rematch'+n,opts)
   phase(n,undefined)
   assert.equal(history.get(n).size,5)
  }
  const res=persist(c,b)
  assert.deepEqual(res.messages.slice(0,before.length),JSON.parse(JSON.stringify(before)))
  verify(c)
 }
})
test('Jenny reports only collected evidence, Joy and Fuji remember the right patient, Bill names the actual Silph choice',()=>{
 for(const [i,group]of ['Research','Rescue','League'].entries()){
  const c=viridian(starters[i]),b=newBook()
  const leads=['fossils','bridge','harbor'],terms=['crate at Mt. Moon','delivery list','fruit crates in Vermilion City']
  const evidence=()=>rememberCall(c,b,3).questions[0][1]
  for(let n=0;n<=3;n++){
   const line=evidence()
   for(let j=0;j<3;j++)assert.equal(line.includes(terms[j]),complete(c,leads[j]))
   if(n>=2)assert.match(line,/ and the (?:recruiter|fruit)/)
   if(n<3)clear(c,leads[(i+n)%3],{...opts,path:group})
  }
  clear(c,'viridian1',opts)
  assert.match(rememberCall(c,b,2).text,/medicine/)
  for(const key of rocketRoute)if(!complete(c,key))clear(c,key,{...opts,group})
  assert.match(rememberCall(c,b,2).text,/staff/)
  const fuji=rememberCall(c,b,13)
  clear(c,'lavender1',opts)
  assert.notEqual(rememberCall(c,b,13).text,fuji.text)
  visit(c,'bill')
  assert.ok(rememberCall(c,b,12).text.includes(group))
  assert.equal(c.commitment,group)
  verify(c);persist(c,b)
 }
})
test('No stray invitations in puzzles, choices and League runs. Keep outgoing answers stable through healing, setbacks and return travel',()=>{
 const c=viridian(4),b=newBook()
 synchronize(c,b)
 const v=message(b,'west')
 assert.equal(invitationPaused(c,v),false)
 const hurt=c.box[c.order[0]]
 hurt.condition=.5
 const first=rememberCall(c,b,2)
 const saved=structuredClone(b.messages.at(-1))
 assert.match(first.text,/needs care/)
 hurt.condition=1
 const fresh=rememberCall(c,b,2)
 assert.match(fresh.text,/whole party is healthy/)
 const before=b.messages.length
 hurt.condition=.5
 assert.deepEqual(rememberCall(c,b,2),first)
 assert.equal(before,b.messages.length)
 for(const blocked of [{...c,puzzle:{}},{...c,league:{n:0}}]){
  assert.ok(invitationPaused(blocked,v));assert.ok(!pendingMessage(blocked,v))
  assert.equal(reply(blocked,b,v.key,true),false)
  for(const id of directory(blocked))assert.equal(currentInvitation(blocked,id),undefined)
 }
 clear(c,'west',{...opts,loss:true})
 assert.equal(c.losses,1)
 assert.ok([0,1,2].every(id=>rememberCall(c,b,id).questions.some(([t])=>/lose again|bounce back|rough match/.test(t))))
 clear(c,'fossils',{...opts,hold:true})
 assert.ok(invitationPaused(c,v));assert.equal(reply(c,b,v.key,true),false)
 assert.deepEqual(persist(c,b).messages.find(m=>m.key===saved.key),saved)
 const league=eight(viridian(),opts)
 for(const state of [league,champion(structuredClone(league),opts)]){
  const mail=newBook()
  assert.ok(enterLeague(state))
  const before=structuredClone(state)
  assert.match(rememberCall(state,mail,1).text,state.ending?/your title/:/Elite Four/)
  synchronize(state,mail)
  assert.ok(!mail.messages.some(m=>m.mission))
  assert.deepEqual(state,before)
  assert.ok(leaveLeague(state))
 }
})
test('Invalid archived topics, extra letters and reply flags cannot become live contact data',()=>{
 const c=throughLift(),b=newBook()
 synchronize(c,b);rememberCall(c,b,3)
 for(const fields of [{questions:[['x']]},{questions:[['x',12]]},{questions:42},{questions:Array(5).fill(['x','y'])},
  {also:[{}]},{also:'Jenny'},{also:[{...b.messages[0],id:81}]},{thanked:1},{accepted:'sure'}]){
  const record=structuredClone(b)
  Object.assign(record.messages[0],fields)
  assert.ok(!validBook(record))
 }
 assert.equal(validBook(b),true)
})

test('Bill explains his receiver before and after the trial. Two inbox refreshes save a legacy merge once, without new deliveries',()=>{
 const c=viridian(4),history=newBook()
 visit(c,'bill')
 const first=rememberCall(c,history,12)
 assert.match(first.text,/testing a receiver for Teleport at Sea Cottage/)
 assert.match(first.questions[0][1],/test my receiver right here at Sea Cottage to learn Teleport/)
 assert.doesNotMatch(first.questions[0][1],/Come test/)
 const away=structuredClone(c)
 visit(away,'viridian')
 assert.match(callInfo(away,12).questions[0][1],/Come test my receiver at Sea Cottage to learn Teleport/)
 clear(c,'network',opts)
 assert.match(rememberCall(c,history,12).text,/receiver we tested/)
 assert.equal(rememberCall(c,history,12).questions[0][1].includes('four'),true)
 const storage=Object.getOwnPropertyDescriptor(globalThis,'localStorage')
 try{
  const db=disk(),old=db.setItem
  let count=0
  db.setItem=(...args)=>{count++;old(...args)}
  Object.defineProperty(globalThis,'localStorage',{configurable:true,value:db})
  const p=throughLift(),b=newBook()
  synchronize(p,b)
  const original=message(b,'employees')
  b.messages.unshift({...original,id:3,key:'invite-3-employees',read:true,reply:'Thanks for the update!'})
  putBook(p,b)
  const unreadBefore=unread(p,b)
  assert.equal(refreshMessages(p),unreadBefore-1)
  assert.equal(count,2)
  const next=getBook(p)
  assert.ok(message(next,'employees').thanked)
  assert.deepEqual(synchronize(p,next),[])
  assert.equal(refreshMessages(p),unreadBefore-1)
  assert.equal(count,2)
  assert.deepEqual(getBook(p),next)
 }finally{
  if(storage)Object.defineProperty(globalThis,'localStorage',storage)
  else delete globalThis.localStorage
 }
})
