import {challengeTemplate} from './community-fixture.mjs'
import test from 'node:test'
import assert from 'node:assert/strict'
import {getBook,putBook,newBook,bookKey,mutate,viewProfile,validBook,looks,tiers,honorsFor,startAttempt,finishAttempt,wonBadges,recordClock} from '../src/community/records.js'
import {newChallenge,applyFormat,loaners,rental,legalPartner} from '../src/community/design.js'
import {cardId} from '../src/community/codec.js'
import {replay,summary,executeCommand,buildMatch,matchTurns} from '../src/community/match.js'
import {directory,canRoute,rememberCall,callInfo,synchronize,pendingMessage,reply,unread,currentInvitation,primarySender} from '../src/community/contacts.js'
import {cast,complete,catalogByKey} from '../src/story.js'
import {postgame,charmParty,fieldParty} from './kanto-fixtures.mjs'
import {fresh,viridian,clear,verify} from './kanto-path.mjs'
import {browserState} from './browser-state.mjs'
import {active} from '../src/combat.js'
import {playAction} from '../src/community/play.js'
import {lounge,records} from '../src/community/profile.js'
import {ids} from '../src/roster.js'
import {adviceFor} from '../src/kanto/advice.js'
const db=()=>{
 const data=new Map()
 return {getItem:k=>data.get(k)??null,setItem:(k,v)=>data.set(k,v)}
}
test('six incremental tiers, milestone recognition, styles, Unicode and featured team independent of defending lineup',()=>{
 const player=fresh(4),b=newBook(),store=db()
 player.trainer.name='Luïs 🌊 龍'
 const all=[player,postgame(),charmParty()]
 assert.equal(honorsFor(player).tier,0)
 assert.equal(honorsFor(all[1]).tier,2)
 assert.equal(honorsFor({...all[1],ending:null}).tier,1)
 const c=all[2]
 assert.equal(honorsFor(c).tier,3)
 c.tower=12;c.leagueRematches=1
 c.bond[c.commitment]=39
 assert.equal(honorsFor(c).tier,4)
 for(const org of ['Research','Rescue','League']){
  c.commitment=org;c.bond[org]=40
  assert.equal(tiers[honorsFor(c).tier],'Holographic')
  c.bond[org]=39
 }
 const before=structuredClone(c)
 const challenge=newChallenge(c)
 b.profile.featured=c.order.slice().reverse()
 b.seconds=3600+120
 const visible=viewProfile(c,b)
 assert.deepEqual(visible.featured,b.profile.featured.map(i=>c.box[i]))
 assert.equal(visible.hours,'1h 02m')
 assert.equal(visible.counts.shiny,c.box.filter(m=>m.luminous).length)
 assert.deepEqual(new Set(visible.achievements.map(v=>v.key)),new Set([...c.feats,'catalogue','habitat','family','legend']))
 for(const [key,values] of Object.entries(looks))for(const v of values){
  b.profile[key]=v
  assert.ok(putBook(c,b,store))
  assert.equal(getBook(c,store).profile[key],v)
 }
 assert.deepEqual(newChallenge(c),challenge)
 assert.deepEqual(c,before)
 assert.throws(()=>newChallenge(player),/opening lessons/)
 const ready=viridian(4);ready.trainer.name=player.trainer.name
 assert.equal(newChallenge(ready).author,player.trainer.name)
 assert.notEqual(bookKey(c),bookKey(player))
 assert.equal(bookKey(null),null)
})
test('local clock, invalid book and exhausted storage fall back without overwriting a newer record',()=>{
 const c=fieldParty(),b=newBook(),store=db()
 c.trainer.number=93015
 assert.equal(validBook(b),true)
 b.profile.show=['fake']
 assert.ok(!validBook(b))
 assert.throws(()=>putBook(c,b,store))
 store.setItem(bookKey(c),'damaged')
 assert.deepEqual(getBook(c,store),newBook())
 const full={getItem:store.getItem,setItem(){throw Error('full')}}
 const change=mutate(c,l=>l.seconds=40,full)
 assert.equal(change.stored,false)
 assert.equal(getBook(c,full).seconds,40)
 const other=newBook();other.seconds=65
 store.setItem(bookKey(c),JSON.stringify(other))
 assert.equal(getBook(c,full).seconds,65)
 recordClock(c,1);recordClock(c,60);recordClock(c,61);recordClock(c,-1)
 assert.equal(getBook(c).seconds,61)
})
test('Pokégear unlocks 14 live contacts and real invitations, no duplicate calls after reload, correct Oak advice',()=>{
 const store=db()
 for(const c of [fresh(),viridian(),postgame(),charmParty()]){
  const before=structuredClone(c)
  const list=directory(c),b=newBook()
  assert.equal(new Set(list).size,list.length)
  if(!c.done.length)assert.deepEqual(list,[0,1])
  if(c.caught.length===151)assert.equal(list.length,14)
  const start=synchronize(c,b,'All updates')
  assert.equal(start.length,unread(c,b))
  assert.equal(synchronize(c,b).length,0)
  for(let id=0;id<cast.length;id++){
   const info=rememberCall(c,b,id)
   if(!list.includes(id)){assert.equal(info,undefined);continue}
   assert.ok(info.text)
   assert.equal(info.name,cast[id][0])
   if(info.job){
    assert.ok(catalogByKey[info.job.key]);assert.ok(!complete(c,info.job.key))
    assert.equal(canRoute(c,info.job.place),true)
    const letters=b.messages.filter(m=>m.mission===info.job.key)
    assert.equal(letters.length,1)
    assert.equal(letters[0].id,primarySender(info.job))
   }
   const count=b.messages.length
   assert.deepEqual(rememberCall(c,b,id),info)
   assert.equal(b.messages.length,count)
  }
  assert.ok(putBook(c,b,store))
  const restored=getBook(c,store)
  assert.equal(synchronize(c,restored).length,0)
  assert.deepEqual(c,before)
 }
 const {b,c}=browserState()
 const actor=active(b)
 const ctx={b,actor,topic:'Tactics'}
 assert.equal(callInfo(c,0,ctx).text,adviceFor(c,'Tactics',ctx).text)
 const m=c.box[c.order[0]];m.condition=.5
 assert.match(callInfo(c,2).text,/needs care/)
 const end=charmParty()
 assert.match(callInfo(end,12).text,new RegExp(String(5000-end.box.length)))
 assert.match(callInfo(end,13).text,/friendship/)
 for(const org of ['Research','Rescue','League'])assert.ok(end.bond[org]>=0)
})
test('Pokégear route gates, acknowledgments, assignment acceptance, completion and replay safety',()=>{
 const c=fieldParty(2),b=newBook()
 synchronize(c,b)
 const welcome=b.messages[0]
 assert.equal(reply(c,b,welcome.key,true),false)
 assert.ok(reply(c,b,welcome.key))
 assert.equal(reply(c,b,welcome.key),false)
 const q=currentInvitation(c,1)
 assert.equal(q.key,'west')
 const v=b.messages.find(t=>t.id===1&&t.mission===q.key)
 assert.ok(v?.call)
 assert.ok(!canRoute(c,'unknown'))
 assert.ok(!canRoute(c,'ceruleanCave'))
 assert.ok(!canRoute(fresh(),'viridian'))
 for(const prop of ['league','puzzle']){
  const blocked={...c,[prop]:{}}
  assert.equal(canRoute(blocked,q.place),false)
  assert.ok(!pendingMessage(blocked,v))
  assert.equal(reply(blocked,b,v.key,true),false)
 }
 assert.ok(reply(c,b,v.key,true));assert.equal(c.focus,q.key)
 assert.equal(reply(c,b,v.key,true),false)
 verify(c)
 clear(c,q.key)
 assert.equal(pendingMessage(c,v),false)
 assert.notEqual(currentInvitation(c,1)?.key,q.key)
 assert.ok(!synchronize(c,b).find(m=>m.mission===q.key))
})
test('attempts, dates, win and loss, identity, edition, community Badge, best team and solution remain idempotent',()=>{
 const b=newBook(),c=fieldParty(4),before=structuredClone(c)
 const card=applyFormat(newChallenge(c),'Gym')
 const id=cardId(card)
 const chosen=loaners([150,150,25]);chosen[0].luminous=true
 const enter=(key,trial=false)=>startAttempt(b,card,{key,card,trial,chosen,tape:[]},'2026-11-02')
 assert.ok(enter('a'))
 assert.equal(enter('a'),false)
 assert.throws(()=>enter('b'))
 assert.equal(finishAttempt(b,card,'b',{outcome:'win'}),false)
 assert.equal(finishAttempt(b,card,'a',{outcome:'loss'}).award,false)
 const win={outcome:'win',turns:54,team:chosen}
 assert.ok(enter('b'))
 assert.deepEqual(finishAttempt(b,card,'b',win,'2026-11-03'),{personal:true,award:true})
 assert.equal(finishAttempt(b,card,'b',win),false)
 for(const turns of [64,12,19]){
  assert.ok(enter('r'+turns))
  assert.deepEqual(finishAttempt(b,card,'r'+turns,{...win,turns}),{award:false,personal:turns===12})
 }
 assert.equal(wonBadges(b).length,1)
 const rec=b.records[id]
 assert.deepEqual([rec.wins,rec.losses,rec.attempts,rec.best],[4,1,5,12])
 assert.equal(rec.earned,'2026-11-03')
 assert.deepEqual(rec.team.map(m=>m.id),[150,150,25]);assert.equal(rec.team[0].luminous,true)
 assert.deepEqual(b.profile.show,[id])
 const store=db()
 putBook(c,b,store)
 assert.deepEqual(getBook(c,store),b)
 for(let edition=2;edition<=6;edition++){
  card.revision=edition
  enter(String(edition))
  assert.equal(finishAttempt(b,card,String(edition),win).award,true)
 }
 assert.equal(b.profile.show.length,4);assert.equal(wonBadges(b).length,6)
 card.revision++
 enter('test',true)
 assert.equal(finishAttempt(b,card,'test',win).award,false)
 assert.deepEqual(b.solution,{id:cardId(card),tape:[]})
 assert.equal(wonBadges(b).length,6)
 assert.deepEqual(c,before)
})
test('Community results, personal bests and records count one win, loss, attempt, hit or turn correctly',async()=>{
 const owner=viridian(25),card=newChallenge(owner),book=newBook()
 owner.trainer.number=92736
 const app={club:{owner},modal:{querySelector:()=>null},dialog(page,title,content){this.html=content}}
 const team=[{id:25,luminous:false,hp:12}]
 for(const [attempt,outcome] of ['loss','win','win'].entries()){
  const key='match'+attempt,turns=attempt===1?1:2
  const r={outcome,turns,team,mvp:{...team[0],kos:attempt,damage:32},effective:attempt,combos:attempt}
  startAttempt(book,card,{key,tape:[]})
  const {personal}=finishAttempt(book,card,key,r)
  putBook(owner,book)
  app.club.recent={card,r,personal}
  await playAction(app,'outcome')
  if(attempt===1){
   assert.match(app.html,/New personal best · 1 turn</)
   assert.match(app.html,/1 knockout · 1 total turn</)
   assert.match(app.html,/1 super-effective hit · 1 coordinated hit</)
  }else{
   assert.ok(app.html.includes(attempt+' knockouts · 2 total turns<'))
   assert.ok(app.html.includes(attempt+' super-effective hits · '+attempt+' coordinated hits<'))
  }
  lounge(app)
  assert.ok(app.html.includes(['0 community wins<','1 community win<','2 community wins<'][attempt]))
  records(app,'all')
  assert.ok(app.html.includes(['0 wins · 1 loss</b><span>1 attempt<','1 win · 1 loss</b><span>2 attempts<','2 wins · 1 loss</b><span>3 attempts<'][attempt]))
  if(attempt)assert.match(app.html,/Best · 1 turn</)
 }
})
test('real match results, statistics, interrupted play and resumes agree for every format',()=>{
 for(const format of ['Duel','Gym','Puzzle','Scenario','Rental','Boss','Mirror']){
  const c=fieldParty(3),b=newBook(),store=db()
  const card=applyFormat(newChallenge(c),format)
  const chosen=card.allies||format==='Mirror'?null:loaners([25,150,151,150])
  const real=buildMatch(card,chosen)
  const state={key:'play',trial:false,card,chosen,tape:[]}
  startAttempt(b,card,state)
  for(let i=0;!real.end&&i<600;i++){
   state.tape.push(...executeCommand(real,[0]))
   if(i%6===0){
    putBook(c,b,store)
    const m=getBook(c,store).active,copy=replay(m.card,m.chosen,m.tape)
    assert.equal(matchTurns(real),matchTurns(copy))
    assert.deepEqual(summary(real),summary(copy))
   }
  }
  assert.ok(real.end)
  const score=summary(real)
  assert.equal(score.damage,real.report?.[0]?.damage??0)
  assert.equal(score.kos,real.report?.[0]?.kos??0)
  assert.equal(score.combos,real.report?.[0]?.assists??0)
  assert.ok(score.effective>=0&&score.mvp.id)
  assert.ok(finishAttempt(b,card,'play',score))
  assert.ok(validBook(b))
 }
})
test('all 151 partners can be given legal starting or max-level rental builds',()=>{
 for(const id of ids)for(const lv of [1,5,50,55])assert.ok(legalPartner(rental(id,lv)),id+' @ '+lv)
})

test('releasing a PC duplicate keeps featured partners and leaves independent defenders intact',async()=>{
 const {afterRelease,featuredIndices}=await import('../src/community/records.js')
 const {releaseDuplicate}=await import('../src/storage.js')
 const {createMon}=await import('../src/roster.js')
 const c=viridian(1,121),store=db(),b=newBook()
 c.box.push(createMon(10,5),createMon(25,5),createMon(10,5),createMon(10,5))
 const first=c.box.length-4
 b.profile.featured=[first+1,first,0,first+2]
 b.draft=newChallenge(c)
 b.draft.team=loaners([10,25,10])
 putBook(c,b,store)
 assert.equal(releaseDuplicate(c,0,c.box[0]),false)
 assert.deepEqual(getBook(c,store).profile.featured,b.profile.featured)
 assert.equal(releaseDuplicate(c,first,c.box[first]),true)
 assert.equal(afterRelease(c,first,store),true)
 const updated=getBook(c,store)
 assert.deepEqual(updated.profile.featured,[first,0,first+1])
 assert.deepEqual(viewProfile(c,updated).featured.map(v=>v.id),[25,1,10])
 assert.deepEqual(updated.draft,b.draft)
 updated.profile.featured=[first+1]
 putBook(c,updated,store)
 assert.equal(releaseDuplicate(c,first+1,c.box[first+1]),true)
 afterRelease(c,first+1,store)
 const final=getBook(c,store)
 assert.deepEqual(final.profile.featured,[])
 assert.deepEqual(featuredIndices(c,final.profile),c.order)
 assert.equal(afterRelease(c,first,store),true)
 assert.deepEqual(final,getBook(c,store))
})

test('a stale forfeit confirmation cannot end another challenge or discard progress made in a different tab',async()=>{
 const {currentAttempt,forfeitAttempt}=await import('../src/community/records.js')
 const c=challengeTemplate(),b=newBook(),id=cardId(c)
 startAttempt(b,c,{key:'old',trial:false,tape:[0,0]},'2026-12-16')
 const consent=structuredClone(b.active)
 assert.ok(currentAttempt(b.active,consent))
 assert.ok(currentAttempt(b.active,{...consent,tape:[0,0,1,22],cursor:2}))
 assert.ok(!currentAttempt(b.active,{...consent,conflict:true}))
 assert.ok(!currentAttempt(b.active,{...consent,tape:[1,22]}))
 b.active.tape.push(0)
 assert.equal(forfeitAttempt(b,consent),false)
 assert.equal(b.records[id].losses,0)
 assert.equal(forfeitAttempt(b,structuredClone(b.active),'2026-12-17'),true)
 assert.equal(b.records[id].last,'2026-12-17')
 assert.equal(b.records[id].losses,1)
 startAttempt(b,c,{key:'new',trial:false,tape:[0,0]})
 const before=structuredClone(b)
 assert.equal(forfeitAttempt(b,consent),false)
 assert.deepEqual(b,before)
 assert.equal(forfeitAttempt(b,b.active),true)
 assert.equal(forfeitAttempt(b,consent),false)
 assert.equal(b.records[id].losses,2)
 startAttempt(b,c,{key:'trial',trial:true,tape:[]})
 assert.equal(forfeitAttempt(b,b.active),true)
 assert.equal(b.records[id].losses,2)
 assert.equal(b.active,undefined)
})
