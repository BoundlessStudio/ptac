// Follow the same four journeys as kanto-copy. Separate options that can
// actually be opened on the map from conditional text during a lesson.
import assert from 'node:assert/strict'
import {journeySnapshots} from './quest-snapshots.mjs'
import {assertKanto} from './kanto-text.mjs'
import {newBook} from '../src/community/records.js'
import {worldOpen,pendingChoice} from '../src/kanto/progress.js'
import {callInfo,directory,contactRequests,requestJob,primarySender,rememberCall,reply,followReferral,trackingJob,trackAgain} from '../src/community/contacts.js'
import {verify} from './kanto-path.mjs'
import {encounter} from '../src/campaign.js'
const key=(id,[q,text])=>JSON.stringify([id,q,text])
const routes=[
 [25,'Research',19,[0,1,2,3,4,5,6]], [4,'Rescue',69,[6,5,4,3,2,1,0]],
 [1,'League',19,[5,0,4,3,6,2,1]], [7,'Research',69,[2,4,1,6,5,0,3]]
]
export function optionCases(){
 const intro=new Map(),pairs=new Map(),questionKeys=new Set(),calls=[],invites=new Map(),jobs=new Set(),speakers=new Set(),referrals=new Map()
 let points=0
 function inspect(c,path,ctx){
  const ready=worldOpen(c)&&!pendingChoice(c)&&!c.league&&!c.puzzle
  points++
  for(const id of directory(c)){
   const info=callInfo(c,id),add=[]
   for(const qa of info.questions){
    const k=key(id,qa)
    if(!pairs.has(k))pairs.set(k,false)
    if(ctx&&!worldOpen(c)&&!intro.has(k))intro.set(k,{c,id,check:[qa],path,ctx})
    if(ready&&!pairs.get(k)){
     pairs.set(k,true)
     add.push(qa)
    }
    questionKeys.add(JSON.stringify([id,qa[0]]))
   }
   if(add.length){
    calls.push({c,id,questions:info.questions,check:add,path})
    speakers.add(id)
   }
   for(const q of contactRequests(c,id)){
    assert.ok(ready)
    const owner=primarySender(q),from=directory(c).includes(owner),tag=q.key+'-'+owner
    const map=from?invites:referrals
    if(!map.has(tag))map.set(tag,{c,id,owner,q,path})
    if(from)jobs.add(q.key)
   }
  }
 }
 for(const config of routes){
  for(const row of journeySnapshots(...config))for(const view of ['remote','here','after']){
   if(row[view])inspect(row[view],config[0]+' '+row.key+' '+view,view==='here'?row.ctx:null)
  }
 }
 const missing=[...pairs].filter(([,s])=>!s).map(([k])=>JSON.parse(k))
 const coverage={points,contacts:speakers.size,calls:calls.length,pairs:pairs.size,questions:questionKeys.size,
  onMap:pairs.size-missing.length,invitations:jobs.size,senderVariants:invites.size,referrals:referrals.size}
 assert.equal(points,1448)
 assert.equal(speakers.size,14)
 assert.ok(pairs.size>=352)
 assert.ok(jobs.size>=91)
 for(const row of [...calls,...invites.values(),...referrals.values()])verify(row.c)
 for(const {c,id,owner,q,path} of invites.values()){
  const b=newBook(),{index}=requestJob(c,b,id,q.key)
  const m=b.messages[index]
  assert.equal(m.id,owner,path)
  assert.equal(m.mission,q.key)
  const call=rememberCall(c,b,owner,{from:m.key})
  assert.equal(call.job.key,q.key,path)
  assertKanto(call.text,path)
  for(const thanks of [true,false]){
   const copy=structuredClone(c),book=JSON.parse(JSON.stringify(b))
   if(thanks){
    assert.ok(reply(copy,book,m.key,false),path)
    assert.deepEqual(copy,c)
    assert.ok(!reply(copy,book,m.key,false))
   }
   assert.ok(reply(copy,book,m.key,true))
   assert.ok(trackingJob(copy,q.key))
   assert.ok(!reply(copy,book,m.key,true))
   assert.ok(!reply(copy,book,m.key,false))
   delete copy.focus
   assert.ok(trackAgain(copy,book,m.key))
   assert.ok(!trackAgain(copy,book,m.key))
   verify(copy)
  }
 }
 for(const {c,id,q} of referrals.values()){
  const b=newBook(),r=requestJob(c,b,id,q.key)
  assert.ok(r.referral&&!b.messages.length)
  const copy=structuredClone(c)
  delete copy.focus
  assert.ok(followReferral(copy,id,q.key))
  assert.ok(!followReferral(copy,id,q.key))
  assert.ok(trackingJob(copy,q.key))
  verify(copy)
 }
 const lessons=missing.map(qa=>{
  const row=intro.get(JSON.stringify(qa))
  assert.ok(row,JSON.stringify(qa))
  const c=structuredClone(row.c),ctx={...row.ctx,read:true}
  const b=encounter(c,ctx)
  verify(c,b,ctx)
  return {...row,c,b,ctx}
 })
 console.log('Contact choices',coverage)
 return {lessons,calls,invites:[...invites.values()],referrals:[...referrals.values()],missing,coverage}
}
