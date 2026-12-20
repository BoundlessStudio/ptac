import test from 'node:test'
import assert from 'node:assert/strict'
import {viridian,save,clear,visit,verify,helper} from './kanto-path.mjs'
import {postgame} from './kanto-fixtures.mjs'
import {reachFloor} from './tower-fixture.mjs'
import {claimTower,roomForPrize} from '../src/tower.js'
import {freeSpaces,collectionLimit,boxFull,blockedCatch} from '../src/capacity.js'
import {recruit} from '../src/kanto/rewards.js'
import {createMon} from '../src/roster.js'
import {expedition,encounter,claimPartner,need,settle,leaveWild,returnPlan,contract,register} from '../src/campaign.js'
import {active,act,ballChoices,catchGuide,captureOdds,itemMove,validTarget} from '../src/combat.js'
import {catchTurn} from '../src/auto-catch.js'
import {encodeSave,validSave,restoreSave,maxSaveBytes} from '../src/saves.js'
import {contextOf,catalogByKey} from '../src/story.js'

function fill(c,n){
 register(c,16)
 const partner={...createMon(16,5),nickname:'Pidgey ♥',met:{day:c.day,place:'viridian',map:1,level:5,ball:'Poké Ball'}}
 while(c.box.length<n)c.box.push(structuredClone(partner))
 return c
}
function outing(c){
 const ctx={expedition:expedition(c)},b=encounter(c,ctx)
 b.cur=b.units.find(v=>!v.side&&!v.reserve).uid
 return {ctx,b}
}
function caught(b){
 const v=b.units.find(v=>v.wild&&v.hp)
 Object.assign(v,{hp:0,left:true,captured:true,caughtIn:'Poké Ball'})
 b.captured.push(v.uid)
 return v
}
function full(c,b,ctx){
 assert.ok(blockedCatch(b))
 const v=b.units.find(v=>v.wild&&v.hp),m=itemMove('Master Ball'),u=active(b)
 assert.equal(u.side,0)
 b.bag['Master Ball']=1
 assert.deepEqual(ballChoices(b,u,v),[])
 assert.equal(captureOdds(b,u,v,m),0)
 assert.equal(catchGuide(b,u,v,m),undefined)
 assert.ok(!validTarget(b,u,m,b.tiles[v.i]))
 assert.match(catchTurn({c,b,ctx,settings:{autoCatch:'All Wild'}}).pause,/full/)
 const before=structuredClone(b)
 assert.equal(act(b,m,v.i),false)
 assert.deepEqual(b,before)
}
test('A full PC with capture records exports, loads and resumes. One extra partner cannot become a backup',()=>{
 const c=fill(viridian(),collectionLimit)
 const {b,ctx}=outing(c)
 assert.equal(freeSpaces(c),0)
 full(c,b,ctx)
 const d=save(c,b,ctx),old=JSON.stringify(d,null,1)
 assert.ok(Buffer.byteLength(old)>2000000)
 const encoded=encodeSave(d)
 assert.ok(encoded&&Buffer.byteLength(encoded)<=maxSaveBytes)
 for(const raw of [old,encoded]){
  const read=restoreSave(JSON.parse(raw))
  assert.equal(read.c.box.length,5000)
  assert.equal(read.b.catchLimit,0)
  assert.deepEqual(read.c.box.at(-1),c.box.at(-1))
  full(read.c,read.b,read.ctx)
 }
 assert.equal(recruit(c,createMon(4,5)),undefined)
 assert.equal(c.box.length,5000)
 c.box.push(c.box.at(-1))
 assert.equal(encodeSave(d),undefined)
 assert.equal(restoreSave(d),null)
 const bad={...save(viridian()),bad:1n}
 assert.equal(encodeSave(bad),undefined)
 assert.equal(encodeSave({...save(viridian()),bad:'é'.repeat(maxSaveBytes/2)}),undefined)
})
test('The last spaces are reserved as each wild partner is caught. Victory and Run grant exactly those catches',()=>{
 for(const run of [true,false])for(const spaces of [1,2]){
  const c=viridian(1,43)
  helper(c,4)
  while(expedition(c).enemy.length<3)c.seed++
  fill(c,collectionLimit-spaces)
  const {b,ctx}=outing(c)
  assert.equal(b.catchLimit,spaces)
  const arrivals=[]
  for(let i=0;i<spaces;i++){
   assert.equal(blockedCatch(b),false)
   arrivals.push(caught(b).id)
   if(i===0)verify(c,b,ctx)
  }
  full(c,b,ctx)
  const extra=structuredClone(b)
  caught(extra)
  assert.equal(validSave(save(c,extra,ctx)),false)
  assert.equal(leaveWild(c,extra,ctx),false)
  extra.end='win'
  assert.equal(settle(c,extra,ctx).arrivals.length,0)
  assert.equal(c.box.length,5000-spaces)
  assert.ok(returnPlan(c,b,ctx))
  if(run)assert.ok(leaveWild(c,b,ctx))
  else{b.end='win';settle(c,b,ctx)}
  assert.deepEqual(c.box.slice(-spaces).map(m=>m.id),arrivals)
  assert.equal(c.box.length,5000)
  assert.equal(leaveWild(c,b,ctx),false)
  assert.equal(settle(c,b,ctx),b.reward)
  verify(c,b,ctx)
 }
})
test('A full box blocks partner missions up front. A delayed choice is safe to retry after freeing a slot',()=>{
 const c=fill(viridian(),5000)
 visit(c,'dojo')
 const q=catalogByKey.spar,selected=q.pick[0]
 assert.equal(need(c,contract(c,contextOf(q))),boxFull)
 assert.equal(need(c,catalogByKey.amber),boxFull)
 assert.equal(need(c,{trial:{previous:'storm'}}),boxFull)
 c.box.pop()
 clear(c,'spar',{hold:true,check:false})
 fill(c,5000)
 assert.equal(claimPartner(c,'spar',selected),false)
 assert.equal(c.picks.spar,undefined)
 c.box.pop()
 assert.ok(claimPartner(c,'spar',selected))
 assert.equal(c.box.length,5000)
 assert.equal(claimPartner(c,'spar',selected),false)
 verify(c)
})
test('A Tower prize cannot strand a suspended catch or a one-time gift. Cash remains available',()=>{
 for(const kind of ['catch','gift','clear']){
  const c=postgame(66)
  if(kind==='gift')visit(c,'dojo')
  fill(c,4999)
  const resume=kind==='gift'?{ctx:contextOf(catalogByKey.spar)}:outing(c)
  if(kind==='gift')resume.b=encounter(c,resume.ctx)
  if(kind==='catch')caught(resume.b)
  assert.equal(roomForPrize(c,resume),kind==='clear')
  const r=reachFloor(c,12)
  if(kind==='clear'){
   assert.ok(claimTower(c,r,2,resume))
   assert.equal(resume.b.catchLimit,0)
  }else{
   assert.equal(claimTower(c,r,2,resume),undefined)
   assert.ok(claimTower(c,r,-1,resume))
   assert.equal(c.box.length,4999)
  }
  verify(c,resume.b,resume.ctx)
 }
})
