import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {staticFiles} from '../tools/server.mjs'
import {openCard} from '../src/community/match.js'
import {pngLink} from '../src/community/png.js'
import {fresh,clear,save,viridian} from './kanto-path.mjs'
import {skipLesson,skipToViridian} from '../src/campaign.js'
import {restoreSave} from '../src/saves.js'
import {replayLesson} from '../src/kanto/oak.js'
import {communityOpen,lessonCount,playerName} from '../src/community/access.js'
import {bookKey,newBook,getBook,putBook,viewProfile} from '../src/community/records.js'
import {newChallenge,companion} from '../src/community/design.js'
import {decodeCard,encodeCard} from '../src/community/codec.js'
import {startCommunity,prepareMatch} from '../src/community/play.js'
import {handleClub} from '../src/community/wire.js'

const lessons=['duel','catch','catch2','relay']
const reload=c=>restoreSave(JSON.parse(JSON.stringify(save(c)))).c

test('four starters × every play/skip combination unlocks on Relay, before the city tour, with no Badge',()=>{
 for(const starter of [1,4,7,25])for(let mask=0;mask<16;mask++){
  let c=fresh(starter)
  for(const [i,key] of lessons.entries()){
   assert.equal(lessonCount(c),i)
   assert.equal(communityOpen(c),false,'Community locked with '+i+' of 4 lessons complete')
   assert.throws(()=>newChallenge(c),/Finish or skip/)
   if(mask>>i&1)assert.ok(skipLesson(c,key))
   else clear(c,key,{check:false})
   c=reload(c)
  }
  c.cityStep=0
  c=reload(c)
  assert.equal(lessonCount(c),4)
  assert.equal(c.place,'viridian')
  assert.equal(c.badges.length,0)
  assert.ok(communityOpen(c))
  const before=structuredClone(c)
  const card=newChallenge(c,2)
  assert.equal(card.author,c.trainer.name)
  assert.equal(card.portrait,2)
  assert.deepEqual(card.team,c.order.map(i=>companion(c.box[i])))
  assert.deepEqual(decodeCard(encodeCard(card)).card.team,card.team)
  assert.deepEqual(c,before)
 }
})

test('Skipping remaining lessons is the normal skip sequence and preserves the trainer and prior catches',()=>{
 for(let n=0;n<4;n++){
  const c=fresh(25)
  for(const key of lessons.slice(0,n))clear(c,key)
  const expected=structuredClone(c)
  for(const key of lessons.slice(n))assert.ok(skipLesson(expected,key))
  expected.cityStep=5
  assert.equal(communityOpen(c),false)
  assert.ok(skipToViridian(c))
  assert.deepEqual(c,expected)
  assert.ok(communityOpen(reload(c)))
  assert.equal(skipToViridian(c),false)
  assert.deepEqual(c,expected)
 }
})

test('both player guides point to the playable Riverbend PNG and a complete winning replay',()=>{
 const sample='preview/community/Riverbend-Gym.png'
 assert.deepEqual([...staticFiles()].filter(f=>f.startsWith('preview/')),[sample])
 assert.ok(!staticFiles(undefined,{offline:true}).has(sample))
 const png=readFileSync(new URL('../'+sample,import.meta.url))
 const link=pngLink(new Uint8Array(png)),{card,tape}=openCard(link)
 assert.equal(card.name,'Riverbend Gym')
 assert.ok(tape.length)
 for(const file of ['README.md','REVIEW.md']){
  const guide=readFileSync(new URL('../'+file,import.meta.url),'utf8')
  assert.equal(guide.match(/\[(?:Try )?Riverbend Gym(?: online)?\]\(([^)]+)\)/)?.[1],link,file+' must use the PNG’s challenge link')
 }
})

test('a failed lesson and practice cannot unlock a different journey',()=>{
 const c=fresh(25)
 for(const key of lessons.slice(0,3))clear(c,key)
 clear(c,'relay',{loss:true})
 assert.equal(communityOpen(reload(c)),false)
 assert.equal(lessonCount(c),3)
 assert.ok(skipLesson(c,'relay'))
 for(const k of lessons){
  assert.ok(replayLesson(c,k).ctx.replay)
  assert.equal(communityOpen(c),true)
 }
 const next=fresh(25)
 next.trainer.number++
 assert.equal(communityOpen(next),false)
 assert.equal(communityOpen({...next,done:[3]}),false)
 assert.equal(communityOpen({...c,order:[]}),false,'Community requires a partner')
 assert.equal(communityOpen({...c,trainer:null}),false,'Community requires a trainer')
 assert.notEqual(bookKey(c),bookKey(next))
})

test('no anonymous storage, no adoption of an old guest draft, and no access to play without a trainer',async()=>{
 const old={...newBook(),seconds:900,draft:newChallenge(viridian())}
 const data=new Map([['ptac-community-2-guest',JSON.stringify(old)]])
 const db={getItem:k=>{assert.ok(k&&!k.includes('guest'));return data.get(k)},setItem:(k,v)=>data.set(k,v)}
 for(const c of [null,undefined,{}, {trainer:{name:'Alex',number:0,first:1}}]){
  assert.equal(bookKey(c),null)
  assert.deepEqual(getBook(c,db),newBook())
  assert.equal(putBook(c,old,db),false)
  assert.throws(()=>newChallenge(c),/opening lessons/)
 }
 for(const owner of [null,fresh()]){
  const app={club:{owner,open:{card:old.draft}}}
  assert.throws(()=>prepareMatch(app,true),/opening lessons/)
  for(const resume of [true,false])await assert.rejects(startCommunity(app,resume),/opening lessons/)
 }
 assert.equal(data.size,1)
 const c=fresh(7),key=bookKey(c)
 assert.equal(key,'ptac-community-2-56781-7')
 const book=getBook(c,db)
 assert.equal(book.seconds,0)
 assert.equal(book.draft,undefined)
 book.seconds=38
 book.profile.portrait=2
 assert.ok(putBook(c,book,db))
 for(const k of lessons)skipLesson(c,k)
 assert.equal(bookKey(c),key)
 assert.deepEqual(getBook(reload(c),db),book)
 c.trainer.name=''
 assert.equal(playerName(c),'Trainer 56781')
 const card=newChallenge(c,book.profile.portrait)
 assert.equal(decodeCard(encodeCard(card)).card.author,playerName(c))
 assert.deepEqual(viewProfile(c,book).featured,c.order.map(i=>c.box[i]))
 assert.deepEqual(JSON.parse(data.get('ptac-community-2-guest')),old)
})

test('opening Pokégear or changing saves cannot reopen another trainer’s League, creation or match commands',async()=>{
 const c=fresh(1)
 for(const owner of [c,viridian(7)]){
  const club={directGear:true,owner,path:bookKey(owner),recent:{},open:{card:newChallenge(viridian())}}
  const app={page:'club-gear',c,club,dialog(){assert.fail('League action escaped the gate')},toast:assert.fail}
  const before=structuredClone(club)
  for(const k of ['home','import','profile','records','new','draft','test','start','resume','prepare','scan','outcome','share','again']){
   await handleClub(app,[k])
   assert.equal(app.page,'club-gear')
  }
  assert.deepEqual(club,before)
 }
})
