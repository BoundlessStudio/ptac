import {test} from 'node:test'
import assert from 'node:assert/strict'
import {previewDatabase} from '../tools/save-link-preview.mjs'
import {saveLinkRequest} from '../server/save-links.js'
import {createTransfer,openTransfer,removeTransfer,linkToken,cleanCode} from '../src/save-transfer.js'
import {saveLinkPath,linkLifetime,maxRequest} from '../src/save-link-format.js'
import {saveSlots,slotKey} from '../src/save-slots.js'
import {slotEntry,storeTransfer,temporary} from '../src/save-files.js'
import {save,viridian} from './kanto-path.mjs'
import {browserState} from './browser-state.mjs'
import {fieldParty} from './kanto-fixtures.mjs'
import {encounter,expedition} from '../src/campaign.js'

const origin='https://transfer.example'
const journey=()=>JSON.parse(JSON.stringify(save(viridian(4,191))))
const wrong=code=>code==='000000'?'111111':'000000'
const tokenOf=sent=>linkToken(new URL(sent.link).hash)

function service(t){
 const db=previewDatabase(),calls=[]
 t.after(()=>db.close())
 const send=async(path,options)=>{
  const req=new Request(new URL(path,origin),options)
  const response=await saveLinkRequest(req,db)
  assert.equal(response.headers.get('cache-control'),'no-store')
  return response
 }
 const post=(action,data,headers={})=>send(saveLinkPath+action,{method:'POST',headers:{'Content-Type':'application/json',origin,...headers},body:JSON.stringify(data)})
 t.mock.method(globalThis,'fetch',async(path,options)=>{
  calls.push({path,options})
  return send(path,options)
 })
 const prev=Object.getOwnPropertyDescriptor(globalThis,'location')
 Object.defineProperty(globalThis,'location',{configurable:true,value:new URL(origin+'/?version=2.1#c=challenge')})
 t.after(()=>prev?Object.defineProperty(globalThis,'location',prev):delete globalThis.location)
 return {db,calls,post,send}
}

test('only an opaque ID is shared, only encrypted bytes and digests leave the browser',async t=>{
 const {db,calls,post}=service(t)
 const data=journey()
 data.c.trainer.name='Àlex & Rowan'
 const sent=await createTransfer(data)
 const token=tokenOf(sent)
 assert.equal(sent.link,origin+'/#save='+token)
 assert.match(sent.code,/^\d{6}$/)
 assert.equal(cleanCode(' 001-203 '),'001203')
 assert.equal(calls.length,1)
 const {path,options}=calls[0]
 assert.equal(path,saveLinkPath)
 assert.equal(options.referrerPolicy,'no-referrer')
 assert.equal(options.credentials,'omit')
 assert.equal(options.redirect,'error')
 const upload=JSON.parse(options.body)
 assert.deepEqual(Object.keys(upload).sort(),['id','payload','proof'])
 assert.ok(!options.body.includes(token)&&!options.body.includes(data.c.trainer.name))
 const record=db.prepare('SELECT * FROM save_links WHERE id=?').bind(upload.id).first()
 assert.equal(record.payload,upload.payload)
 assert.notEqual(record.verifier,upload.proof)
 assert.equal(record.expires,sent.expires)
 assert.ok(record.expires>Date.now()+linkLifetime-10000)
 assert.equal((await post('',upload)).status,503,'no overwrite')
 await assert.rejects(openTransfer(token,'12345'),/six-digit/)
 assert.equal(calls.length,1,'bad format rejected locally')
 const other=wrong(sent.code)
 await assert.rejects(openTransfer(token,other),/Incorrect code. 5 attempts left/)
 const opened=await openTransfer(token,sent.code.slice(0,3)+' '+sent.code.slice(3))
 assert.deepEqual(opened.save,data)
 assert.deepEqual(opened.access,sent.access)
 assert.equal(calls[2].path,saveLinkPath+'/open')
 assert.deepEqual(JSON.parse(calls[2].options.body),sent.access)
 await removeTransfer(sent.access)
 await assert.rejects(openTransfer(token,sent.code),/expired/)
 assert.equal(db.prepare('SELECT count(*) AS n FROM save_links').bind().first().n,0)
})

test('suspended battle is portable and an incorrect removal proof cannot revoke it',async t=>{
 const {post}=service(t)
 const data=JSON.parse(JSON.stringify(browserState()))
 const a=await createTransfer(data),b=await createTransfer(data)
 assert.notEqual(tokenOf(a),tokenOf(b))
 await post('/remove',{...a.access,proof:b.access.proof})
 const result=await openTransfer(tokenOf(a),a.code)
 assert.deepEqual(result.save.b.units,data.b.units)
 assert.deepEqual(result.save.c,data.c)
})

test('link transfers keep active item timers and the inventory on both sides of a suspended battle',async t=>{
 service(t)
 const c=fieldParty(483)
 c.box[0].held='Rocky Helmet'
 c.bag['Winged Boots']=2
 const ctx={expedition:expedition(c)},b=encounter(c,ctx)
 const ally=b.units.find(u=>!u.side&&!u.reserve),enemy=b.units.find(u=>u.side)
 ally.status={wingedBoots:3,sirenSong:1,fullHeal:1}
 enemy.status={slowSmoke:2,fluffyTail:1}
 const data=JSON.parse(JSON.stringify(save(c,b,ctx)))
 const sent=await createTransfer(data)
 const {save:copy}=await openTransfer(tokenOf(sent),sent.code)
 assert.deepEqual(copy.b.units,data.b.units)
 assert.deepEqual(copy.b.bag,data.b.bag)
 assert.deepEqual(copy.c.box,data.c.box)
 assert.deepEqual(copy.c.bag,data.c.bag)
})

test('concurrent guesses are bounded, expiry is enforced on read, and stale rows are reaped',async t=>{
 const {db,post}=service(t)
 const sent=await createTransfer(journey()),other=await createTransfer(journey())
 const attempts=await Promise.all(Array.from({length:12},()=>post('/open',{id:sent.access.id,proof:other.access.proof})))
 assert.equal(attempts.filter(x=>x.status===403).length,5)
 assert.equal(attempts.filter(x=>x.status===410).length,7)
 for(const r of attempts)assert.ok(!('payload' in await r.json()))
 await assert.rejects(openTransfer(tokenOf(sent),sent.code),/ran out/)
 const expired=await createTransfer(journey())
 db.prepare('UPDATE save_links SET expires=0').bind().run()
 await assert.rejects(openTransfer(tokenOf(expired),expired.code),/expired/)
 await createTransfer(journey())
 assert.equal(db.prepare('SELECT count(*) AS n FROM save_links').bind().first().n,1)
})

test('invalid uploads, oversized requests, unexpected origins and URL parameters are refused',async t=>{
 const {send,post,db}=service(t)
 assert.equal((await send(saveLinkPath,{})).status,405)
 assert.equal((await post('/open?code=123456',{})).status,404)
 assert.equal((await post('/list',{})).status,404)
 assert.equal((await post('',{},{origin:'https://elsewhere.example'})).status,403)
 assert.equal((await post('',{},{'Sec-Fetch-Site':'cross-site'})).status,403)
 assert.equal((await post('',{},{'Content-Type':'text/plain'})).status,415)
 assert.equal((await post('/open',{id:'anything',proof:'123456'})).status,400)
 assert.equal((await post('',{payload:'A'.repeat(maxRequest)})).status,413)
 assert.equal((await post('/open',{},{'Content-Length':'400'})).status,413)
 assert.equal((await post('',{id:'a'.repeat(43)+'=',proof:'a'.repeat(43)+'=',payload:'untrusted'})).status,400)
 assert.equal(db.prepare('SELECT count(*) AS n FROM save_links').bind().first().n,0)
 await assert.rejects(createTransfer({version:0}),/verified/)
 for(const hash of ['#c=abc','#save=x','#save='+'Y'.repeat(44),'#save='+'A'.repeat(43)+'?code=123456'])assert.equal(linkToken(hash),undefined)
})

test('links cannot be opened after ciphertext damage and the upload budget is bounded',async t=>{
 const now=Date.now()
 t.mock.method(Date,'now',()=>now)
 const {db}=service(t)
 const sent=await createTransfer(journey())
 db.prepare('UPDATE save_links SET payload=?').bind('A'.repeat(64)).run()
 await assert.rejects(openTransfer(tokenOf(sent),sent.code),/couldn’t be verified/)
 db.prepare('UPDATE save_link_uploads SET uploads=24').bind().run()
 await assert.rejects(createTransfer(journey()),/Too many/)
 Date.now.mock.mockImplementation(()=>now+15*60*1000)
 await createTransfer(journey())
 assert.equal(db.prepare('SELECT count(*) AS n FROM save_link_uploads').bind().first().n,1)
})

test('ten persistent slots, no implicit destination, no stale replacement or temporary shadow on failure',t=>{
 const previous=Object.getOwnPropertyDescriptor(globalThis,'localStorage'),data=new Map()
 t.after(()=>{
  if(previous)Object.defineProperty(globalThis,'localStorage',previous)
  else delete globalThis.localStorage
 })
 let full=false
 Object.defineProperty(globalThis,'localStorage',{configurable:true,value:{
  getItem:k=>data.get(k)??null,setItem(k,v){if(full)throw Error('Quota');data.set(k,v)}
 }})
 assert.deepEqual(saveSlots,[1,2,3,4,5,6,7,8,9,10])
 const incoming=journey()
 for(const slot of [undefined,0,-1,11,'10'])assert.throws(()=>storeTransfer({slot},incoming),/destination/)
 for(const slot of saveSlots)storeTransfer(slotEntry(slot),incoming)
 assert.equal(data.get('ptac-kanto-3-slot'),'10')
 const stamp=slotEntry(10)
 data.set(slotKey(10),'damaged but preserved')
 assert.throws(()=>storeTransfer(stamp,incoming),/changed/)
 assert.throws(()=>storeTransfer(slotEntry(10),{...incoming,version:2}),/verify/)
 const before=new Map(data)
 full=true
 assert.throws(()=>storeTransfer(slotEntry(10),incoming),/storage/)
 assert.deepEqual(data,before)
 assert.ok(!temporary.has(slotKey(10)))
 full=false
 const result=storeTransfer(slotEntry(10),incoming)
 assert.equal(data.get(slotKey(10)),result.value)
 assert.equal(slotEntry(10).data.c.trainer.name,incoming.c.trainer.name)
 for(const i of saveSlots.slice(0,-1))assert.equal(data.get(slotKey(i)),before.get(slotKey(i)))
})
