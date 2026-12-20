import test from 'node:test'
import assert from 'node:assert/strict'
import {viridian,clear,verify,save,visit,champion,helper,allContent} from './kanto-path.mjs'
import {postgame} from './kanto-fixtures.mjs'
import {adviceFor} from '../src/kanto/advice.js'
import {missionAt,investigation,goalOptions,rocketLeads,unmet} from '../src/kanto/progress.js'
import {catalogByKey} from '../src/story.js'
import {claimPartner} from '../src/campaign.js'
import {restoreSave} from '../src/saves.js'

const read=(c,key)=>missionAt(c,catalogByKey[key])
const reload=c=>restoreSave(JSON.parse(JSON.stringify(save(c)))).c

test('Giovanni recognizes the evidence the player actually brought, including an early Game Corner',()=>{
 const source=structuredClone(catalogByKey.scope)
 for(const last of ['bridge','fossils','harbor']){
  const c=viridian()
  for(const lead of ['fossils','bridge','harbor'])if(lead!==last)clear(c,lead)
  clear(c,'raid')
  const {q}=clear(c,'scope')
  assert.equal(q.talk.length,2)
  assert.equal(q.talk[1][1],q.details)
  assert.match(q.details,last==='fossils'?/list from a bridge.*map from the docks/:/fossils/)
  assert.doesNotMatch(q.details,last==='fossils'?/fossils/:/manifest/)
  const evidence=clear(c,last)
  if(last==='harbor')assert.match(evidence.q.closing,/labels match the deliveries/)
  if(last==='bridge')assert.match(evidence.q.closing,/paying the crew/)
  assert.equal(read(reload(c),'scope').details,q.details)
  assert.deepEqual(catalogByKey.scope,source)
 }
})

test('The rival on the river comments on the recruiter only in the right order',()=>{
 for(const first of [true,false]){
  const c=viridian()
  clear(c,'west')
  if(first)clear(c,'bridge')
  const {q}=clear(c,'riverside')
  assert.match(q.closing,first?/turned down/:/recruiter/)
  if(!first)clear(c,'bridge')
  assert.equal(read(reload(c),'riverside').closing,q.closing)
 }
})

test('Oak and Joy can give the two remaining starters in either order without promising a missing partner',()=>{
 for(const first of ['starterA','starterB']){
  const c=postgame()
  const other=first==='starterA'?'starterB':'starterA'
  const before=read(c,first)
  if(first==='starterB')assert.match(before.details,/at the lab/)
  const a=clear(c,first).q
  assert.doesNotMatch(a.closing,/all three/)
  assert.match(a.closing,first==='starterB'?/Pallet Town/:/Joy/)
  const b=clear(c,other).q
  assert.match(b.closing,/all three/)
  const loaded=reload(c)
  for(const q of [a,b]){
   assert.equal(read(loaded,q.key).closing,q.closing)
   assert.equal(read(loaded,q.key).details,q.details)
  }
 }
})

test('A Champion following Oak’s Mew clue can proceed immediately and the trap acknowledges Zapdos',()=>{
 const c=postgame()
 const warning=read(c,'intercept')
 assert.match(warning.details,/ground wire.*beside the beacon.*halve.*Ground type.*Thunder/)
 assert.equal(warning.talk.at(-1)[1],warning.details)
 for(const key of ['pallet0','pallet1','pallet2','research','warden','legend145a','legend145b'])clear(c,key,{check:false})
 verify(c)
 assert.match(read(c,'research').closing,/movement in the leaves/)
 const {q}=clear(c,'intercept')
 assert.match(q.details,/whole plant.*beacon.*halve.*Thunder/)
 assert.equal(q.talk.at(-1)[1],q.details)
 assert.match(read(reload(c),'intercept').closing,/you and Zapdos/i)
})


test('The final Gym, Jenny and Oak agree at every step, even if the last lead is saved for the service lift',()=>{
 for(const postpone of [undefined,...rocketLeads]){
  let c=viridian()
  for(let i=0;i<7;i++)for(const prefix of ['coach','gym'])clear(c,prefix+i,{check:false})
  const next=k=>{
   const entry=investigation(c)
   const choice=entry.next[0]||entry.missing[0]
   assert.equal(choice?.key,k)
   assert.equal(goalOptions(c)[0].key,k)
   const talk=adviceFor(c)
   assert.equal(talk.q.key,k)
   assert.ok(talk.text.includes(entry.text))
   assert.ok(!entry.text.includes('Giovanni')||k==='takeover')
  }
  const close=key=>{clear(c,key,{check:false});c=reload(c)}
  next('fossils')
  for(const k of rocketLeads)if(k!==postpone){
   const report=investigation(c)
   assert.ok(report.missing.includes(catalogByKey[k]))
   close(k)
   if(report.found===0)next(investigation(c).missing[0].key)
  }
  for(const key of ['raid','scope','fuji','west','riverside','ship','farewell',...postpone?[postpone]:[],'lift','employees','signal','takeover']){
   next(key);close(key)
  }
  assert.match(investigation(c).text,/final Badge/)
  assert.equal(goalOptions(c)[0].key,'coach7')
  assert.equal(c.log.filter(t=>t.includes('missing Leader')).length,1)
  for(const key of ['coach7','gym7','boulder','gate','summit'])close(key)
  assert.match(investigation(c).text,/League/)
  visit(c,'indigo')
  champion(c,{check:false})
  const remaining=investigation(c)
  assert.equal(remaining.next.length,4)
  for(const q of remaining.next)if(q.key!=='intercept')close(q.key)
  assert.deepEqual(investigation(c).next.map(q=>q.key),['intercept'])
  assert.match(unmet(c,catalogByKey.intercept),/Unlock Surf/)
  assert.doesNotMatch(investigation(c).text,/closed/)
  close('warden')
  assert.match(unmet(c,catalogByKey.intercept),/Find a partner/)
  helper(c,54)
  close('intercept')
  assert.match(investigation(c).text,/closed/)
 }
})
test('Silph’s key points to the seven Badge requirement if the investigation ends early',()=>{
 const c=viridian()
 for(const key of ['west','riverside','ship','bridge','harbor','fossils','raid','scope','fuji','farewell','lift','employees','signal','takeover'])clear(c,key,{check:false})
 const result=investigation(c)
 assert.equal(result.found,3)
 assert.equal(result.next.length,2)
 assert.match(result.text,/seven/)
 assert.ok(result.solved)
})

test('A damaged save cannot reopen an old decision, put a reward before its prerequisites or change the Rocket branch',()=>{
 const reject=(c,change)=>{
  const x=structuredClone(c);change(x)
  assert.equal(restoreSave(save(x)),null,String(change))
 }
 const moveFirst=(array,key)=>array.unshift(...array.splice(array.indexOf(catalogByKey[key].n),1))
 const pending=viridian(7)
 for(const key of ['bridge','harbor','raid','scope'])clear(pending,key)
 clear(pending,'fossils',{hold:true})
 verify(pending)
 reject(pending,c=>{c.lateMoon=true})
 reject(pending,c=>{c.place=c.lastCenter='pallet';c.region=0})
 const late=viridian()
 for(const key of ['harbor','bridge','raid','fossils'])clear(late,key)
 reject(late,c=>delete c.lateMoon)
 reject(late,c=>moveFirst(c.done,'raid'))
 const c=allContent(postgame(),{check:false})
 verify(c)
 for(const key of ['spar','fossilLab']){
  const d=structuredClone(c)
  visit(d,catalogByKey[key].place)
  reject(d,x=>delete x.picks[key])
 }
 for(const key of ['fossils','takeover'])reject(c,x=>delete x.flags[catalogByKey[key].n])
 reject(c,x=>x.badges.reverse())
 reject(c,x=>x.tms.reverse())
 reject(c,x=>moveFirst(x.done,'takeover'))
 reject(c,x=>moveFirst(x.side,'legend145b'))
 reject(c,x=>x.visited.splice(x.visited.indexOf('moon'),1))
 reject(c,x=>{x.lateMoon=true})
 for(const id of ['cave','victory','indigo'])reject(viridian(),x=>x.visited.push(id))
})

test('Genuine unclaimed picks remain resumable in either order, immediately before or after the Championship',()=>{
 for(const first of ['spar','fossilLab'])for(const after of [true,false]){
  let c=after?postgame():viridian()
  if(!after)clear(c,'fossils')
  for(const key of [first,first==='spar'?'fossilLab':'spar']){
   const {b,ctx}=clear(c,key,{hold:true})
   assert.ok(restoreSave(JSON.parse(JSON.stringify(save(c,b,ctx)))))
   const resumed=reload(c)
   const q=catalogByKey[key]
   assert.equal(resumed.picks[key],undefined)
   const picked=q.pick.at(-1)
   assert.ok(claimPartner(resumed,key,picked))
   const claimed=reload(resumed)
   assert.equal(claimed.picks[key],picked)
   assert.equal(claimPartner(claimed,key,picked),false)
   c=claimed
  }
 }
})
