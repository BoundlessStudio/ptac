// Incoming letters, live calls and revisiting a lesson each need their own voice.
// Make the comparisons on the same campaign state and without rolling a hunt.
import test from 'node:test'
import assert from 'node:assert/strict'
import {callInfo,currentInvitation,primarySender,rememberCall,synchronize,unread} from '../src/community/contacts.js'
import {newBook,validBook} from '../src/community/records.js'
import {invitationLine,talkWith,questions} from '../src/community/conversation.js'
import {gyms} from '../src/kanto/leaders.js'
import {missionAt} from '../src/kanto/progress.js'
import {catalogByKey,storyline,requests} from '../src/story.js'
import {availablePool} from '../src/kanto/populations.js'
import {landmarks,localPool} from '../src/kanto/atlas.js'
import {species} from '../src/roster.js'
import {fresh,viridian,helper,visit,clear,rocketRoute} from './kanto-path.mjs'
import {postgame} from './kanto-fixtures.mjs'

test('Oak remembers an actual first catch and reserves collection congratulations for milestones',()=>{
 for(const starter of [1,4,7,25]){
  const c=viridian(starter,43)
  for(const player of [fresh(starter,43),c])assert.doesNotMatch(talkWith(player,0),/Pidgey/)
  helper(c,16)
  assert.match(talkWith(c,0),/first Pidgey/)
 }
 const c=postgame(43)
 for(const n of [25,26,50,99,100,150,151]){
  c.caught=Array.from({length:n},(_,i)=>i+1)
  const before=structuredClone(c)
  const notes=callInfo(c,0).text
  if(n===151)assert.match(notes,/All 151 species/)
  else if([25,50,100].includes(n))assert.ok(notes.includes(n+' different species'))
  else assert.doesNotMatch(notes,/Your records now cover|All 151 species/)
  assert.deepEqual(c,before)
 }
})

const words=s=>s.toLowerCase().replace(/[^\p{L}\d]+/gu,' ').trim().split(' ')
const head=s=>words(s).slice(0,5).join(' ')
const clean=s=>{
 assert.ok(typeof s==='string'&&s.trim().length>0&&s.length<=300,s)
 assert.doesNotMatch(s,/undefined|null|\[object |\.{2}|Join me in |the gates close|Keeper|Sunbrook/i)
}
const state=(c,q)=>missionAt(c,catalogByKey[q])
const opts={check:false}
test('Eight leaders have distinct voices at each story beat and never read their invitations down the phone',()=>{
 const c=viridian(25,43),beginnings=new Set(),lines=new Set()
 const check=(s,other)=>{
  clean(s)
  assert.ok(!lines.has(s),s)
  lines.add(s)
  assert.ok(!beginnings.has(head(s)),head(s))
  beginnings.add(head(s))
  if(other){
   clean(other)
   assert.ok(!s.includes(other)&&!other.includes(s),s)
  }
 }
 for(const g of gyms){
  const id=g.npc,n=g.id
  if(n===7)for(const k of rocketRoute)clear(c,k,opts)
  clear(c,'coach'+n,opts)
  const before=callInfo(c,id)
  assert.ok(before.text.includes(g.badge))
  check(before.text,invitationLine(c,before.job,id))
  clear(c,'gym'+n,opts)
  const lesson=callInfo(c,id)
  check(lesson.text,invitationLine(c,lesson.job,id))
  clear(c,'mentor'+n,opts)
  const repeated=callInfo(c,id)
  check(repeated.text)
  const recall=repeated.questions.find(([s])=>s.includes('practice'))[1]
  clean(recall)
  assert.notEqual(recall,lesson.text)
  assert.notEqual(recall,lesson.job.details)
  assert.notEqual(recall,invitationLine(c,lesson.job,id))
  const q=state(c,'rematch'+n)
  const letter=invitationLine(c,q,id),rematch=talkWith(c,id,q)
  check(rematch,letter)
  assert.ok(!letter.includes(q.details))
  assert.ok(!rematch.includes(questions({...c,ending:'Rescue'},id,q).at(-1)[1]))
 }
 assert.equal(lines.size,32)
})
test('Every Rocket case gives Jenny a fresh observation. Joy only discusses the stairwell when relevant',()=>{
 const c=viridian(7,77)
 const lines=new Set()
 for(const item of [...storyline,...requests]){
  if(primarySender(item)!==3)continue
  const q=missionAt(c,item),before=structuredClone(c)
  const a=invitationLine(c,q,3),b=talkWith(c,3,q)
  clean(a);clean(b)
  assert.ok(!b.includes(a)&&!a.includes(b),item.key)
  assert.ok(!lines.has(head(b)),b)
  lines.add(head(b))
  assert.deepEqual(c,before)
 }
 assert.equal(lines.size,12)
 for(const k of rocketRoute){
  clear(c,k,opts)
  if(k==='employees'){
   assert.match(callInfo(c,2).text,/staff/)
   assert.match(callInfo(c,3).text,/console/)
   assert.ok(!callInfo(c,3).text.includes('The staff are clear'))
   break
  }
 }
 visit(c,'pewter')
 const job=currentInvitation(c,2)
 assert.equal(job.key,'pewter1')
 assert.match(callInfo(c,2).text,/Sandshrew/)
 assert.doesNotMatch(callInfo(c,2).text,/stairwell|staff|Chansey/)
})
test('Local rescue and field answers match the actual stop. Reopening one does not generate messages or spend resources',()=>{
 for(const starter of [1,4,7,25]){
  const c=viridian(starter),book=newBook(),unique=new Set()
  synchronize(c,book,'All updates')
  for(const town of ['viridian','pallet','pewter','cerulean','vermilion','lavender','celadon','fuchsia','saffron','cinnabar']){
   visit(c,town)
   const before=structuredClone(c)
   const info=rememberCall(c,book,2)
   assert.equal(info.job.place,town)
   clean(info.text)
   assert.ok(!info.text.includes(invitationLine(c,info.job,2)))
   unique.add(info.text)
   const count=book.messages.length
   assert.deepEqual(rememberCall(c,book,2),info)
   assert.equal(book.messages.length,count)
   assert.equal(synchronize(c,book).length,0)
   assert.equal(unread(c,book),3)
   assert.deepEqual(c,before)
  }
  assert.equal(unique.size,10)
  assert.ok(validBook(book))
 }
})
test('Oak can discuss the local species pool, seen partners, locks and completion without claiming a sighting',()=>{
 const c=viridian(1)
 visit(c,'r4')
 const place=landmarks[c.place],pool=localPool(place),open=availablePool(c,place)
 const hear=()=>{
  const before=structuredClone(c)
  const info=callInfo(c,0)
  assert.ok(info.text.startsWith('Hello, Rin!'))
  const line=info.questions.find(([q])=>q.includes('find here'))[1]
  clean(line)
  assert.deepEqual(c,before)
  return line
 }
 assert.ok(open.length>1&&open.length<pool.length)
 assert.ok(hear().includes(String(open.length)))
 c.seen.push(open[0])
 assert.ok(hear().includes(species[open[0]].name))
 c.caught.push(...open.slice(0,-1))
 assert.match(hear(),/one catch/)
 c.caught.push(open.at(-1))
 assert.match(hear(),/locks/)
 c.caught.push(...pool.filter(id=>!open.includes(id)))
 assert.match(hear(),/every resident of Route 4/)
 const b=newBook()
 c.losses=1
 rememberCall(c,b,0)
 assert.equal(b.messages.at(-1).questions.length,4)
 assert.ok(validBook(b))
})

test('Rival follow-ups remember the partner in the next match and tell a different story on each call',()=>{
 for(const starter of [1,4,7,25]){
  const c=viridian(starter),book=newBook(),prior=new Map()
  for(const step of [...rocketRoute,...gyms.flatMap(({id})=>['coach'+id,'gym'+id]),'boulder','gate','summit']){
   const next=currentInvitation(c,1)
   if(next?.key===step){
    const before=structuredClone(c),call=rememberCall(c,book,1)
    const [title,answer]=call.questions[0]
    clean(title);clean(answer)
    assert.ok(answer.includes(species[next.enemy.at(-1)].name),answer)
    assert.ok(!prior.has(title)&&![...prior.values()].includes(answer))
    assert.notEqual(answer,call.text)
    assert.equal(book.messages.at(-1).questions[0][1],answer)
    assert.deepEqual(c,before)
    prior.set(title,answer)
   }
   clear(c,step,opts)
  }
  assert.equal(prior.size,6)
  assert.equal(validBook(JSON.parse(JSON.stringify(book))),true)
  assert.deepEqual(book.messages.filter(m=>m.outgoing).map(m=>m.questions[0][1]),[...prior.values()])
 }
})
test('Each leader has four distinct answers as their student challenges the coach, earns a Badge and practices',()=>{
 const c=viridian(25)
 for(const g of gyms){
  const n=g.id
  if(n===7)for(const k of rocketRoute)clear(c,k,opts)
  const answers=new Set()
  for(const stage of ['coach','gym','mentor',null]){
   const [title,text]=questions(c,g.npc,currentInvitation(c,g.npc))[0]
   clean(title);clean(text)
   assert.ok(!answers.has(text),g.name+' '+stage+' '+text)
   if(n===1){
    assert.ok((text.match(/Watch/g)||[]).length<=1)
    if(stage==='mentor')assert.match(title,/both banks/)
   }
   answers.add(text)
   if(stage)clear(c,stage+n,opts)
  }
 }
})
