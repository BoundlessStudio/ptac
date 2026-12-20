import assert from 'node:assert/strict'
import test from 'node:test'
import {viridian,visit,clear,rocketRoute,verify} from './kanto-path.mjs'
import {postgame} from './kanto-fixtures.mjs'
import {newBook,validBook} from '../src/community/records.js'
import {callModes,callFrequency,callHint} from '../src/community/call-frequency.js'
import {synchronize,unreadMessages,unread,markRead,reply,pendingMessage,rememberCall} from '../src/community/contacts.js'

const names=xs=>xs.map(m=>m.mission||m.key)
const persist=book=>{
 const b=JSON.parse(JSON.stringify(book))
 assert.ok(validBook(b))
 return b
}
const choices=['Important','Balanced','All updates']
test('Balanced is the default. Frequency changes only future deliveries, including on earlier saves',()=>{
 assert.deepEqual(callModes,choices)
 assert.equal(new Set(choices.map(callHint)).size,3)
 for(const mode of choices)assert.match(callHint(mode),/Pokégear → History.*Earlier alerts stay/)
 assert.equal(callHint('bogus'),callHint('Balanced'))
 for(const value of [undefined,null,{},4,'all','Often',true])assert.equal(callFrequency(value),'Balanced')
 for(const k of choices)assert.equal(callFrequency(k),k)
 for(const starter of [1,4,7,25]){
  const c=viridian(starter,43),initial=structuredClone(c)
  for(const mode of [undefined,...choices]){
   const b=newBook()
   assert.deepEqual(names(synchronize(c,b,mode)),['hello','center','west'])
   const alerts=mode==='Important'?[]:mode==='All updates'?['hello','center','west']:['west']
   assert.deepEqual(names(unreadMessages(c,b)),alerts)
   // A previous book has no cadence metadata.
   if(mode==='All updates')for(const v of b.messages)delete v.announcedAt
   const prior=persist(b)
   for(const next of choices){
    assert.deepEqual(synchronize(c,b,next),[])
    assert.deepEqual(b,prior)
    assert.deepEqual(names(unreadMessages(c,b)),alerts)
   }
   // Walk the original zero-Badge route with all three delivery
   // preferences. Every stop can change the job a caller recommends.
   const trip=structuredClone(c)
   for(const stop of 'pallet r1 viridian forest pewter moon cerulean r24 vermilion celadon fuchsia saffron cinnabar'.split(' ')){
    visit(trip,stop)
    assert.deepEqual(synchronize(trip,b,mode),[])
    assert.deepEqual(names(unreadMessages(trip,b)),alerts)
    assert.deepEqual(b,prior)
   }
   const keys=new Set(unreadMessages(c,b).map(m=>m.key))
   assert.equal(markRead(c,b,keys),keys.size)
   assert.equal(markRead(c,b,keys),0)
   const saved=persist(b)
   assert.deepEqual(synchronize(c,saved,'All updates'),[])
   assert.equal(unread(c,saved),0)
  }
  assert.deepEqual(c,initial)
 }
})
test('The same earned story invitations stay in History in every mode. Route chatter cannot refill the Inbox.',()=>{
 const c=viridian(25,43)
 const books=choices.map(newBook),alerts=choices.map(()=>[])
 for(const k of ['',...rocketRoute,'coach1','gym1']){
  if(k)clear(c,k)
  const before=structuredClone(c)
  for(const [i,mode]of choices.entries()){
   const b=books[i],newMail=synchronize(c,b,mode)
   const fresh=newMail.filter(v=>!v.read)
   if(mode!=='All updates')assert.ok(fresh.length<=1)
   assert.ok(newMail.every(v=>!v.read||!v.call))
   for(const v of fresh)assert.ok(pendingMessage(c,v))
   alerts[i].push(...names(fresh))
   assert.deepEqual(synchronize(c,persist(b),mode),[])
  }
  assert.deepEqual(c,before)
 }
 const [quiet,balanced,all]=alerts
 assert.deepEqual(quiet,['raid','employees','takeover'])
 for(const key of ['west','ship','farewell','gym1',...quiet])assert.ok(balanced.includes(key),key)
 for(const key of ['hello','center','riverside','lift','fuji'])assert.ok(!balanced.includes(key)&&all.includes(key),key)
 assert.ok(quiet.length<balanced.length&&balanced.length<all.length)
 const contents=b=>b.messages.map(({key,mission,id,text,subject,place})=>({key,mission,id,text,subject,place}))
 for(const b of books){
  assert.deepEqual(contents(b),contents(books[2]))
  assert.equal(new Set(b.messages.map(m=>m.key)).size,b.messages.length)
 }
 for(const place of ['pallet','viridian','cerulean','vermilion','pewter']){
  visit(c,place)
  for(const b of books)for(const mode of choices)assert.deepEqual(synchronize(c,b,mode),[])
 }
})
test('Important keeps regular invitations actionable, keeps later callers quiet and never bypasses availability',()=>{
 const c=viridian(25,43),b=newBook()
 synchronize(c,b,'Important')
 const west=b.messages.find(v=>v.mission==='west')
 assert.ok(west.read&&!west.call)
 assert.ok(reply(c,b,west.key,false))
 assert.ok(reply(c,b,west.key,true))
 assert.equal(c.focus,'west')
 assert.equal(reply(c,b,west.key,true),false)
 clear(c,'west')
 const locked={...c,puzzle:{}}
 assert.deepEqual(synchronize(locked,b,'All updates'),[])
 assert.equal(reply(c,b,west.key,true),false)
 assert.equal(unread(c,b),0)
 const [next]=synchronize(c,b,'Important')
 assert.equal(next.mission,'riverside')
 assert.equal(next.read,true)
 const info=rememberCall(c,b,1)
 assert.equal(info.job.key,'riverside')
 assert.equal(b.messages.filter(m=>m.mission==='riverside'&&!m.outgoing).length,1)
 assert.deepEqual(synchronize(c,persist(b),'All updates'),[])
 assert.equal(unread(c,b),0)
 assert.ok(reply(c,b,next.key,true))
 assert.equal(c.focus,'riverside')
 verify(c)
})
test('Balanced prioritizes an earned local Leader call and respects a real gap between rival calls',()=>{
 const c=viridian(4,43),b=newBook()
 clear(c,'coach1')
 synchronize(c,b)
 assert.deepEqual(names(unreadMessages(c,b)),['gym1'])
 assert.ok(b.messages.find(m=>m.mission==='west').read)
 const after=viridian(4,43),mail=newBook()
 synchronize(after,mail)
 clear(after,'coach1')
 clear(after,'gym1')
 clear(after,'west')
 const next=synchronize(after,mail)
 assert.equal(next.find(v=>v.mission==='riverside').read,false)
})
test('Important includes the Championship and completed Pokédex. Ordinary collection milestones stay quiet',()=>{
 const c=postgame(43),b=newBook()
 synchronize(c,b,'Important')
 assert.deepEqual(names(unreadMessages(c,b)),['champion'])
 c.caught=Array.from({length:100},(_,i)=>i+1)
 synchronize(c,b,'Important')
 assert.deepEqual(names(unreadMessages(c,b)),['champion'])
 c.caught=Array.from({length:151},(_,i)=>i+1)
 synchronize(c,b,'Important')
 assert.deepEqual(names(unreadMessages(c,b)),['champion','dex-151'])
 assert.deepEqual(synchronize(c,persist(b),'All updates'),[])
})
