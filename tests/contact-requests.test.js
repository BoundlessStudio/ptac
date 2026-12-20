import test from 'node:test'
import assert from 'node:assert/strict'
import {viridian,verify,save,clear,fresh,visit,rocketRoute,champion} from './kanto-path.mjs'
import {withParty} from './kanto-fixtures.mjs'
import {restoreSave} from '../src/saves.js'
import {catalogByKey,complete} from '../src/story.js'
import {unmet} from '../src/kanto/progress.js'
import {goalTitle} from '../src/combat.js'
import {callInfo,contactRequests,requestJob,primarySender,directory,canRoute,followReferral,trackingJob,trackAgain,reply,unread,rememberCall,synchronize} from '../src/community/contacts.js'
import {newBook,validBook} from '../src/community/records.js'
import {personalTopic,confirmationLine,deskLine} from '../src/community/phone-stories.js'
import {leaderTopic} from '../src/community/leader-talk.js'
const opts={check:false}
const copy=x=>JSON.parse(JSON.stringify(x))
const keys=(c,id)=>contactRequests(c,id).map(q=>q.key)
const written=s=>{assert.ok(typeof s==='string'&&s.trim().length>0&&s.length<390,s);assert.doesNotMatch(s,/undefined|null|\[object |\.{2}|Sunbrook|[Gg]ates close/)}
function review(c){
 const book=newBook(),initial=structuredClone(c),found=new Set()
 synchronize(c,book)
 const n=unread(c,book)
 for(const id of directory(c)){
  const info=rememberCall(c,book,id)
  assert.ok(info.questions.length>=2&&info.questions.length<=4,info.name+' topics')
  for(const [title,answer] of info.questions){written(title);written(answer)}
  const choices=contactRequests(c,id)
  if(choices.length)written(deskLine(id,choices))
  if(info.job)assert.ok(choices.some(q=>q.key===info.job.key))
  assert.equal(new Set(choices.map(q=>q.key)).size,choices.length)
  for(const q of choices){
   const key=q.key
   found.add(key)
   assert.ok(!unmet(c,q)&&!complete(c,q)&&canRoute(c,q.place),key)
   written(goalTitle(q))
   const prior=book.messages.length
   const item=requestJob(c,book,id,key)
   assert.equal(item.q.key,key)
   if(item.referral){
    assert.ok(!directory(c).includes(primarySender(q)))
    assert.equal(book.messages.length,prior)
   }else{
    const v=book.messages[item.index]
    assert.equal(v.id,primarySender(q))
    assert.equal(v.mission,key)
    written(v.text)
    written(confirmationLine(v.id,key))
    const saved=copy(book)
    assert.equal(requestJob(c,book,id,key).index,item.index)
    assert.deepEqual(copy(book),saved)
    assert.ok(!followReferral(c,id,key))
   }
  }
 }
 assert.deepEqual(c,initial,'Asking about work must not alter the adventure')
 assert.equal(unread(c,book),n)
 assert.ok(validBook(copy(book)))
 return found
}

test('All starters get real Research, Rescue, trainer practice and Rocket choices. Finished, locked and stale work stays hidden.',()=>{
 for(const starter of [1,4,7,25]){
  const locked=fresh(starter)
  for(const id of [0,1,2,3,5,11,13,14,-1,NaN])assert.deepEqual(contactRequests(locked,id),[])
  const c=viridian(starter,43)
  const found=review(c)
  for(const key of ['viridian0','viridian1','viridian2','harbor','bridge','fossils','west','spar'])assert.ok(found.has(key),key)
  for(const key of ['takeover','scope','employees','gym7','advanced','legend150b'])assert.ok(!found.has(key),key)
  const b=newBook()
  const prior=structuredClone(b)
  assert.equal(requestJob(c,b,13,'flute'),undefined)
  assert.equal(requestJob(c,b,3,'gym7'),undefined)
  assert.equal(requestJob(c,b,1,'constructor'),undefined)
  assert.deepEqual(b,prior)
  clear(c,'viridian2',opts)
  assert.ok(!keys(c,1).includes('viridian2'))
  assert.ok(!followReferral(c,1,'viridian2'))
  for(const lock of [{puzzle:{}},{league:{n:0}}]){
   const blocked={...c,...lock}
   assert.deepEqual(contactRequests(blocked,2),[])
   assert.ok(!requestJob(blocked,b,2,'viridian1'))
  }
  clear(c,'fossils',{...opts,hold:true})
  assert.deepEqual(contactRequests(c,2),[])
  assert.deepEqual(b,prior)
 }
})

test('A callback uses the selected live invitation without accepting it, changing a route or repeating the call',()=>{
 const c=viridian(25,43),b=newBook()
 synchronize(c,b,'Important')
 const letter=b.messages[requestJob(c,b,2,'cinnabar1').index]
 const opt={from:letter.key}
 const usual=callInfo(c,2)
 assert.equal(usual.job.key,'viridian1')
 const before=copy(c),call=rememberCall(c,b,2,opt)
 assert.equal(call.place,'cinnabar')
 assert.equal(call.job.key,'cinnabar1')
 assert.match(call.text,/Vulpix/)
 assert.match(call.questions.find(([q])=>q==='How can I help?')[1],/Out of the vents.+Cinnabar Island/)
 assert.deepEqual(copy(c),before)
 assert.deepEqual(callInfo(c,2),usual)
 assert.equal(b.messages.some(m=>m.mission==='viridian1'),false)
 const saved=copy(b)
 assert.ok(validBook(saved))
 assert.deepEqual(rememberCall(c,saved,2,opt),call)
 assert.deepEqual(saved,copy(b))
 assert.deepEqual(rememberCall(c,saved,2,{from:'missing'}),usual)
 assert.equal(rememberCall(c,saved,3,opt).job.key,callInfo(c,3).job.key)
 assert.equal(rememberCall(c,saved,2,{...opt,b:{}}).job.key,usual.job.key)
 assert.equal(unread(c,saved),0)
 clear(c,'viridian1',opts)
 c.focus='west';c.destination='pewter'
 const detour=copy(c)
 const remote=rememberCall(c,saved,2,opt)
 assert.match(remote.text,/Vulpix/)
 assert.doesNotMatch(remote.text,/medicine/)
 assert.deepEqual(copy(c),detour)
 const hurt=copy(c)
 hurt.box[hurt.order[0]].condition=.4
 const care=rememberCall(hurt,saved,2,opt)
 assert.ok(care.care&&care.place==='viridian')
 assert.match(care.text,/needs care.*Vulpix/)
 assert.equal(care.job.key,'cinnabar1')
 assert.deepEqual(saved.messages.find(m=>m.key===letter.key),letter)
 clear(c,'cinnabar1',opts)
 const expired=rememberCall(c,saved,2,opt)
 assert.equal(expired.job,undefined)
 assert.match(expired.text,/finished .Out of the vents.+Journal/)
 assert.notEqual(expired.job?.key,'cinnabar1')
 assert.doesNotMatch(expired.text,/Vulpix/)
 assert.equal(saved.messages.filter(m=>m.mission==='cinnabar1').length,1)
 assert.ok(validBook(copy(saved)))
})
test('Research and Rocket callbacks follow the chosen assignment, including a saved referral',()=>{
 const c=viridian(1),b=newBook()
 clear(c,'coach1',opts)
 for(const [asked,id,key,text] of [[5,0,'cerulean0',/water from the falls.*flag for three rounds/],[0,0,'cinnabar0',/sensor/],[3,3,'harbor',/fruit labels/]]){
  const item=requestJob(c,b,asked,key)
  const from=b.messages[item.index].key
  const stored=copy(b),later=restoreSave(copy(save(c))).c
  const info=rememberCall(later,stored,id,{from})
  assert.equal(info.job.key,key)
  assert.equal(info.place,item.q.place)
  assert.match(info.text,text)
  assert.equal(stored.messages.filter(m=>m.mission===key).length,1)
  assert.deepEqual(copy(later),copy(c))
 }
})

test('Misty offers three local leads alongside her own match. Referral, thanks, tracking and replay remain separate.',()=>{
 const c=viridian(25),b=newBook()
 clear(c,'coach1',opts)
 const jobs=keys(c,5)
 assert.deepEqual(new Set(jobs),new Set(['gym1','cerulean0','cerulean1','cerulean2']))
 c.destination='pewter'
 const note=requestJob(c,b,5,'cerulean1')
 assert.equal(b.messages[note.index].id,2)
 assert.equal(requestJob(c,b,2,'cerulean1').index,note.index)
 assert.equal(unread(c,b),0)
 assert.ok(reply(c,b,b.messages[note.index].key,false))
 assert.equal(c.destination,'pewter')
 assert.ok(reply(c,b,b.messages[note.index].key,true))
 assert.equal(c.destination,undefined)
 assert.equal(c.focus,'cerulean1')
 assert.ok(!reply(c,b,b.messages[note.index].key,true))
 c.destination='pewter'
 const before=copy(c)
 assert.ok(requestJob(c,b,5,'cerulean2').referral)
 assert.equal(b.messages.length,1)
 assert.deepEqual(copy(c),before)
 assert.ok(followReferral(c,5,'cerulean2'))
 delete before.destination
 assert.deepEqual(copy(c),{...before,focus:'cerulean2'})
 assert.ok(!followReferral(c,5,'cerulean2'))
 const later=restoreSave(copy(save(c))).c
 assert.equal(later.focus,'cerulean2')
 clear(later,'cerulean2',opts)
 assert.ok(!followReferral(later,5,'cerulean2'))
 assert.ok(!requestJob(later,b,5,'cerulean2'))
 assert.equal(keys(later,5).length,3)
 verify(later)
})

test('A detour pauses the tracking label on local referrals and accepted invitations. Only an explicit follow reroutes it.',()=>{
 const c=viridian(25)
 clear(c,'coach1',opts)
 const b=newBook()
 const request=requestJob(c,b,2,'cerulean1'),m=b.messages[request.index]
 assert.ok(reply(c,b,m.key,true))
 for(const [key,follow] of [['cerulean1',()=>trackAgain(c,b,m.key)],['cerulean2',()=>followReferral(c,5,'cerulean2')]]){
  if(c.focus!==key)assert.ok(follow())
  assert.ok(trackingJob(c,key))
  c.destination=catalogByKey[key].place
  assert.ok(trackingJob(c,key))
  assert.ok(!follow())
  c.destination='pewter'
  assert.ok(!trackingJob(c,key))
  assert.ok(requestJob(c,b,5,key))
  assert.equal(c.destination,'pewter')
  assert.ok(follow())
  assert.equal(c.destination,undefined)
  assert.ok(trackingJob(c,key))
  assert.ok(!follow())
 }
})
test('An open invitation always resolves to its real sender through story changes, rematches, new referrals and postgame',()=>{
 const c=viridian(7)
 for(const key of rocketRoute){
  clear(c,key,opts)
  if(key==='lift'){
   const book=newBook()
   assert.equal(requestJob(c,book,3,'employees').index,requestJob(c,book,2,'employees').index)
   assert.equal(book.messages.length,1)
   assert.ok(callInfo(c,2).questions.every(pair=>!pair[1].includes('Silph Co..')))
  }
 }
 visit(c,'bill')
 review(c)
 for(const key of ['network','coach0','gym0','mentor0'])clear(c,key,opts)
 for(const id of [0,1,2,3,4,12,13])assert.ok(directory(c).includes(id))
 review(c)
 const end=champion(viridian(1,783),opts)
 const ready=review(end)
 assert.ok(ready.has('advanced'))
 for(let i=0;i<8;i++){
  if(!keys(end,4+i).includes('rematch'+i))clear(end,'mentor'+i,opts)
  assert.ok(keys(end,4+i).includes('rematch'+i))
  clear(end,'rematch'+i,opts)
  assert.ok(!keys(end,4+i).includes('rematch'+i))
 }
 review(end)
})

test('Request lists carry a distinct voice for all contacts and keep the two stairwell referrals consistent',()=>{
 const intros=Array.from({length:14},(_,id)=>deskLine(id,[{rival:true}]))
 assert.equal(new Set(intros).size,14)
 for(const line of intros)written(line)
 assert.notEqual(deskLine(1,[{local:'viridian'}]),intros[1])
 assert.match(deskLine(2,[{key:'employees'}]),/staff at Silph/)
 assert.match(deskLine(3,[{key:'employees'}]),/Joy.*stairwell/)
})
test('Resume an accepted lead from History without repeating a reply, granting progress, or reviving a closed job',()=>{
 const c=viridian(4),b=newBook()
 const m=b.messages[requestJob(c,b,2,'cerulean1').index]
 assert.ok(!trackAgain(c,b,m.key))
 assert.ok(reply(c,b,m.key,true))
 assert.ok(!trackAgain(c,b,m.key))
 c.destination='pewter'
 assert.ok(trackAgain(c,b,m.key))
 assert.ok(!c.destination)
 c.focus='west';c.destination='pewter'
 const prior=structuredClone(c),book=structuredClone(b)
 assert.ok(!trackAgain(c,b,'missing'))
 assert.ok(!trackAgain({...c,puzzle:{}},b,m.key))
 assert.ok(!trackAgain(c,{messages:[{...m,outgoing:true}]},m.key))
 assert.deepEqual(c,prior)
 assert.ok(trackAgain(c,b,m.key))
 delete prior.destination
 assert.deepEqual(c,{...prior,focus:'cerulean1'})
 assert.deepEqual(b,book)
 clear(c,'cerulean1',opts)
 assert.ok(!trackAgain(c,b,m.key))
 assert.deepEqual(b,book)
})
test('Partner questions and responses use current data, stay offline and preserve old transcripts across team changes',()=>{
 const notes=new Set()
 for(const starter of [1,4,7,25]){
  const c=viridian(starter)
  const lab=personalTopic(c,0)
  notes.add(lab[1]);written(lab[1])
  const b=newBook()
  const lead=c.box[c.order[0]]
  lead.nickname='Rocket'
  lead.condition=0
  const first=rememberCall(c,b,2)
  assert.match(first.questions.flat().join(' '),/Rocket needs a Revive/)
  const old=copy(b)
  lead.condition=1;lead.fieldAilments={poison:2}
  const sick=rememberCall(c,b,2)
  assert.match(sick.questions.flat().join(' '),/Full Restore/)
  delete lead.fieldAilments
  const healthy=rememberCall(c,b,2)
  assert.notEqual(sick.text,healthy.text)
  assert.deepEqual(copy(b).messages.slice(0,old.messages.length),old.messages)
  assert.ok(validBook(copy(b)))
  withParty(c,[133,starter,16],8)
  assert.match(personalTopic(c,0)[1],/Thunder/)
  c.caught.push(134)
  assert.doesNotMatch(personalTopic(c,0)[1],/Thunder and Fire/)
  const before=structuredClone(c)
  for(const id of [0,1,2,3,12,13])for(const line of personalTopic(c,id))written(line)
  for(const line of leaderTopic(c,1,catalogByKey.gym1))written(line)
  assert.deepEqual(c,before)
 }
 assert.equal(notes.size,4)
})

test('Silph routes each commitment through the actual speaker, including saved callbacks and Lance’s explicit referrals',()=>{
 for(const [group,owner,topic] of [['Research',0,/aerial/],['Rescue',2,/Chansey/],['League',23,/rain/]]){
  const c=viridian(25),book=newBook()
  visit(c,'bill')
  for(const k of ['coach0','gym0','coach1','gym1','coach2','gym2',...rocketRoute])clear(c,k,{...opts,group})
  for(const id of directory(c))assert.equal(requestJob(c,book,id,'silphTest'),undefined)
  clear(c,'coach3',opts);clear(c,'gym3',opts)
  visit(c,'viridian')
  c.destination='pewter';c.focus='coach4'
  synchronize(c,book)
  const prior=copy(c),item=requestJob(c,book,12,'silphTest')
  assert.deepEqual(copy(c),prior)
  assert.equal(item.q.speaker,owner)
  assert.equal(item.q.talk[0][0],owner)
  assert.match(item.q.details,topic)
  assert.equal(keys(c,0).includes('silphTest'),group==='Research')
  assert.equal(keys(c,2).includes('silphTest'),group==='Rescue')
  const later=restoreSave(copy(save(c))).c,stored=copy(book)
  if(group==='League'){
   assert.ok(item.referral)
   assert.ok(requestJob(later,stored,1,'silphTest').referral)
   assert.ok(!stored.messages.some(m=>m.mission==='silphTest'))
   assert.ok(followReferral(later,12,'silphTest'))
   assert.ok(!followReferral(later,1,'silphTest'))
  }else{
   const letter=stored.messages[item.index],from=letter.key,base=copy(later)
   assert.equal(letter.id,owner);assert.equal(letter.text,item.q.line)
   assert.doesNotMatch(letter.text,/safety controls/)
   assert.equal(requestJob(later,stored,owner,'silphTest').index,item.index)
   const call=rememberCall(later,stored,owner,{from})
   assert.equal(call.job.key,'silphTest');assert.equal(call.text,item.q.details)
   assert.equal(call.place,'silph');assert.equal(call.job.objective,item.q.objective)
   assert.deepEqual(copy(later),base)
   const saved=copy(stored)
   assert.deepEqual(rememberCall(later,stored,owner,{from}),call)
   assert.deepEqual(copy(stored),saved)
   assert.ok(reply(later,stored,from,false))
   assert.ok(reply(later,stored,from,true))
   assert.ok(!reply(later,stored,from,true))
   assert.equal(rememberCall(later,stored,owner,{from}).job.key,'silphTest')
   const paused=rememberCall({...later,puzzle:{}},stored,owner,{from})
   assert.ok(!paused.job);assert.match(paused.text,/back on the map/)
  }
  assert.equal(later.focus,'silphTest');assert.ok(!later.destination)
  visit(later,'silph',true)
  clear(later,'silphTest')
  assert.ok(validBook(copy(stored)))
  const initial=copy(stored.messages.filter(x=>!x.outgoing))
  assert.ok(!requestJob(later,stored,12,'silphTest'))
  if(!item.referral){
   const v=stored.messages[item.index],expired=rememberCall(later,stored,owner,{from:v.key})
   assert.ok(!expired.job);assert.equal(expired.place,undefined)
   assert.ok(expired.text.includes(item.q.title))
   assert.deepEqual(copy(stored.messages.filter(x=>!x.outgoing)),initial)
  }
  synchronize(later,stored)
  assert.equal(stored.messages.filter(x=>x.mission==='silphTest').length,Number(group!=='League'))
 }
})

test('Saves forked before Silph share a Trainer Card, never their Silph assignment, response or tracking',async()=>{
 const {pendingMessage,invitationIndex,invitationPaused}=await import('../src/community/contacts.js')
 const {bookKey}=await import('../src/community/records.js')
 const {signals}=await import('../src/kanto/silph.js')
 const before=viridian(25,137)
 visit(before,'bill')
 for(const k of ['coach0','gym0','coach1','gym1','coach2','gym2','coach3','gym3',...rocketRoute.slice(0,-1)])clear(before,k,opts)
 const saves=Object.keys(signals).map(group=>{
  const c=copy(before)
  clear(c,'takeover',{...opts,group})
  visit(c,'viridian')
  assert.equal(bookKey(c),bookKey(before))
  return c
 })
 for(const order of [[0,1,2],[1,2,0],[2,0,1]]){
  let book=newBook()
  const previous=new Map()
  for(const i of [...order,...order.slice().reverse()]){
   const c=copy(saves[i]),branch=signals[c.commitment],owner=branch.speaker
   synchronize(c,book)
   const item=requestJob(c,book,12,'silphTest')
   assert.equal(item.q.speaker,owner)
   const current=book.messages.filter(m=>m.mission==='silphTest'&&pendingMessage(c,m))
   if(i===2){
    assert.ok(item.referral)
    assert.equal(current.length,0)
   }else{
    assert.equal(current.length,1)
    const [letter]=current
    assert.equal(invitationIndex(book,'silphTest',c),item.index)
    assert.equal(letter.text,branch.line)
    assert.equal(rememberCall(c,book,owner,{from:letter.key}).text,branch.details)
    if(previous.has(i)){
     assert.deepEqual(letter,previous.get(i))
     assert.ok(trackAgain(c,book,letter.key))
    }else{
     // A letter from Update 41 used this unqualified key.
     if(!previous.size)letter.key='invite-silphTest'
     assert.ok(reply(c,book,letter.key,true))
     previous.set(i,copy(letter))
    }
   }
   for(const [index,old] of previous){
    if(index===i)continue
    assert.equal(pendingMessage(c,old),false)
    assert.equal(invitationPaused({...c,puzzle:{}},old),false)
    assert.equal(trackAgain(c,book,old.key),false)
    assert.equal(reply(c,book,old.key,true),false)
    const archived=rememberCall(c,book,old.id,{from:old.key})
    assert.ok(!archived.job);assert.match(archived.text,/no longer active/)
   }
   assert.equal(book.messages.filter(m=>m.mission==='silphTest').length,previous.size)
   assert.ok(validBook(book))
   book=copy(book)
  }
 }
})
