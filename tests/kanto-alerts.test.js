import test from 'node:test'
import assert from 'node:assert/strict'
import {validBook,newBook,getBook,putBook} from '../src/community/records.js'
import {markRead,mailLabel,unreadMessages,unread,synchronize,reply} from '../src/community/contacts.js'
import {partyCare,partnerAlert} from '../src/kanto/alerts.js'
import {healAtCentre,party,useMedicine} from '../src/kanto/care.js'
import {fieldParty} from './kanto-fixtures.mjs'
import {clear,save,verify} from './kanto-path.mjs'
import {restoreSave} from '../src/saves.js'

function store(){
 const db=new Map()
 return {setItem:(k,v)=>db.set(k,v),getItem:k=>db.get(k)??null,removeItem:k=>db.delete(k)}
}
test('Inbox count names the destination. Marking the displayed messages read preserves invitations, calls, replies, history and progress',()=>{
 const c=fieldParty(12),b=newBook(),db=store()
 synchronize(c,b,'All updates')
 assert.equal(mailLabel(1),'1 unread Pokégear message · Open Inbox')
 assert.equal(mailLabel(2),'2 unread Pokégear messages · Open Inbox')
 assert.ok(unread(c,b)>1)
 const first=b.messages[0]
 assert.ok(reply(c,b,first.key))
 const shown=new Set(unreadMessages(c,b).map(m=>m.key)),n=unread(c,b)
 const before=structuredClone(c),expected=structuredClone(b)
 for(const m of expected.messages)if(shown.has(m.key))m.read=true
 assert.equal(markRead(c,b,shown),n)
 assert.equal(markRead(c,b,shown),0)
 assert.equal(unread(c,b),0)
 assert.deepEqual(b,expected)
 assert.deepEqual(c,before)
 assert.ok(validBook(b))
 assert.ok(putBook(c,b,db))
 const after=getBook(c,db)
 assert.deepEqual(after,JSON.parse(JSON.stringify(expected)))
 assert.equal(synchronize(c,after).length,0)
 assert.equal(unread(c,after),0)
 const invite=after.messages.find(t=>t.id===1&&t.mission==='west')
 assert.ok(invite.read&&!invite.reply)
 assert.ok(reply(c,after,invite.key,true))
 assert.equal(c.focus,'west')
 verify(c)
})

test('Closed, temporarily blocked, new and unseen messages are never swept into an old Mark all read request',()=>{
 const c=fieldParty(23),b=newBook()
 synchronize(c,b,'All updates')
 const shown=new Set(unreadMessages(c,b).map(m=>m.key))
 const old=b.messages.find(m=>m.mission==='west')
 assert.ok(shown.has(old.key))
 const blocked={...c,league:{}}
 assert.ok(!unreadMessages(blocked,b).includes(old))
 markRead(blocked,b,shown)
 assert.ok(!old.read)
 assert.ok(unreadMessages(c,b).includes(old))
 clear(c,'west')
 const added=synchronize(c,b,'All updates')
 assert.ok(added.length>0)
 assert.ok(!unreadMessages(c,b).includes(old))
 markRead(c,b,shown)
 assert.equal(reply(c,b,old.key,true),false)
 assert.ok(!old.read&&!old.reply)
 assert.ok(added.every(m=>!m.read))
 assert.equal(unread(c,b),added.length)
 assert.equal(synchronize(c,b).length,0)
 const fresh=new Set(unreadMessages(c,b).map(m=>m.key))
 assert.equal(markRead(c,b,fresh),added.length)
 assert.equal(unread(c,b),0)
 assert.equal(new Set(b.messages.map(m=>m.key)).size,b.messages.length)
})

test('Party care uses actual party order, condition names and usable cures. Recovery removes the marks, storage stays separate',()=>{
 const c=fieldParty(43,[25,16,19,7,16,4])
 assert.equal(partyCare(c),'')
 const [a,b,d,e,f,g]=party(c)
 a.fieldAilments={poison:2}
 b.fieldAilments={burn:1}
 d.fieldAilments={sleep:2}
 e.fieldAilments={paralysis:1}
 f.fieldAilments={burn:2,poison:1,paralysis:1,sleep:1}
 f.nickname='Second bird'
 g.condition=0;g.fieldAilments={paralysis:1}
 verify(c)
 const before=structuredClone(c)
 assert.deepEqual(party(c).map(partnerAlert).map(a=>a.mark.match(/<b>([A-Z]+)<\/b>/)?.[1]),['PSN','BRN','SLP','PAR','BRN','KO'])
 const care=partyCare(c)
 assert.match(care,/5 · Second bird · Burn · 2 turns, Poison · 1 turn, .*Sleep/)
 assert.match(care,/6 · Charmander · Fainted, /)
 assert.match(care,/Pokémon Center.*Full Restore.*Revive/)
 assert.equal(partnerAlert({...f,nickname:'<img>'},0).mark.includes('<img>'),false)
 assert.deepEqual(c,before)
 assert.equal(partyCare(restoreSave(save(c)).c),care)
 assert.ok(!useMedicine(g,c.bag,'Full Restore'))
 assert.ok(useMedicine(g,c.bag,'Revive'))
 assert.ok(!partnerAlert(g,5))
 assert.doesNotMatch(partyCare(c),/Revive/)
 assert.ok(useMedicine(f,c.bag,'Full Restore'))
 assert.doesNotMatch(partyCare(c),/Second bird/)
 const last=c.order.pop()
 g.fieldAilments={sleep:2}
 assert.ok(!partyCare(c).includes('Charmander'))
 assert.ok(healAtCentre(c))
 c.order.push(last)
 assert.equal(partyCare(c),'')
 assert.equal(healAtCentre(c),0)
 verify(c)
})
