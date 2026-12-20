import assert from 'node:assert/strict'
import test from 'node:test'
import {viridian,fresh,save,verify,clear,visit} from './kanto-path.mjs'
import {follow} from './kanto-guide.mjs'
import {prepareExpedition,revealExpedition,expedition,encounter,fieldLoan,leaveWild,canRun,settle,missedCatch,contract} from '../src/campaign.js'
import {active,wait,unit,alive,validTarget,itemMove,move,act,where,movement,feeding} from '../src/combat.js'
import {starters} from '../src/trainer.js'
import {plan,auto} from '../src/ai.js'
import {restoreSave} from '../src/saves.js'
import {catalogByKey,contextOf} from '../src/story.js'
import {replayLesson} from '../src/kanto/oak.js'
import {partnerSources} from '../src/kanto/sources.js'
import {species} from '../src/roster.js'

const guided=b=>{
 for(let n=0;n<80&&!b.end;n++)follow(b)
 assert.equal(b.end,'win')
 assert.deepEqual(b.captured,[b.mark])
}
function hunt(c){
 revealExpedition(c,prepareExpedition(c))
 const ctx={expedition:expedition(c)}
 return {c,ctx,b:encounter(c,ctx)}
}
for(const starter of starters){
 test(species[starter].name+' · Pidgey pecks visibly. A hit or missed throw ends its distraction',()=>{
  const c=fresh(starter,43)
  clear(c,'duel')
  const ctx=contextOf(catalogByKey.catch),b=encounter(c,ctx),bird=unit(b,b.mark)
  assert.equal(bird.id,16)
  assert.ok(feeding(b,bird))
  const miss=structuredClone(b)
  miss.bag['Poké Ball']--
  assert.ok(!feeding(miss,unit(miss,miss.mark)))
  let moved=false,berry=false,hit=false,reacted=false
  for(let n=0;n<60&&!b.end;n++){
   const wild=active(b).side,from=bird.i
   follow(b)
   if(bird.hp&&bird.hp<bird.max)hit=true
   if(!wild)continue
   if(from!==bird.i)moved=true
   if(b.events.some(e=>e.type==='forage')){
    berry=true
    assert.equal(bird.hp,bird.max)
    assert.ok(b.log.some(text=>text.includes('berries')))
   }
   if(hit){
    assert.ok(!feeding(b,bird))
    assert.ok(b.events.some(e=>e.type==='instinct'))
    reacted=true
   }
  }
  assert.equal(b.end,'win')
  assert.ok(moved&&berry&&hit&&reacted,JSON.stringify({moved,berry,hit,reacted}))
  verify(c,b,ctx)
 })
 for(const pick of [19,69])test(species[starter].name+' · follow only '+species[pick].name+', allow counterplay and recover the skipped lesson',()=>{
  const c=fresh(starter,43)
  clear(c,'duel');clear(c,'catch');c.grassPick=pick
  const ctx=contextOf(catalogByKey.catch2)
  const b=encounter(c,ctx),v=unit(b,b.mark)
  assert.deepEqual(b.units.filter(w=>w.wild).map(w=>w.id),[pick])
  assert.ok(!feeding(b,v))
  const before=structuredClone(c)
  const hits=[]
  let moved=false
  // A learner who waits to see what the wild Pokémon does can still
  // follow the same highlighted actions afterwards.
  for(let n=0;n<16&&!b.end;n++){
   b.events=[]
   if(!active(b).side){wait(b);continue}
   const a=plan(b)
   if(a.i!==v.i)moved=true
   if(a.m){
    assert.equal(a.m.name,pick===19?'Tackle':'Vine Whip')
    hits.push(v.turns)
   }
   auto(b,a)
   assert.ok(b.units.every(w=>w.side||w.hp>=w.max*.28))
   verify(c,b,ctx)
  }
  assert.ok(moved&&hits.length>0)
  assert.ok(hits.every((turn,j)=>turn>1&&(!j||turn>=hits[j-1]+3)))
  assert.deepEqual(c,before)
  const resumed=restoreSave(structuredClone(save(c,b,ctx)))
  guided(b);guided(resumed.b)
  assert.deepEqual(resumed.b,b)
  settle(c,b,ctx)
  verify(c)
  assert.deepEqual(c.box.map(m=>m.id),[starter,16,pick])
  assert.equal(c.meadowPick,pick)
  const other=pick===19?69:19
  assert.ok(partnerSources(c,other).wild.length)
  const skipped=viridian(starter,43)
  for(const id of [16,pick]){
   const q=missedCatch(skipped),trip={main:q.n,routeCatch:id}
   const fight=encounter(skipped,trip)
   assert.deepEqual(fight.units.filter(w=>w.wild).map(w=>w.id),[id])
   assert.ok(contract(skipped,trip).talk[0][1].includes(species[id].name))
   verify(skipped,fight,trip)
   guided(fight);settle(skipped,fight,trip)
   verify(skipped,fight,trip)
  }
  assert.equal(skipped.meadowPick,pick)
  const saved=structuredClone(skipped)
  const replay=replayLesson(skipped,'catch2')
  assert.deepEqual(replay.b.units.filter(w=>w.wild).map(w=>w.id),[pick])
  guided(replay.b);settle(skipped,replay.b,replay.ctx)
  assert.deepEqual(skipped,saved)
 })
}
test('Viridian covers solo throws after both skips, then returns the loan without altering the group or PC',()=>{
 for(const starter of starters){
  const c=viridian(starter,43);c.bag['Master Ball']=1
  const planned=expedition(c)
  const {ctx,b}=hunt(c)
  assert.ok(fieldLoan(c,ctx))
  assert.equal(b.units[1].name,'Oak’s Pidgey')
  assert.deepEqual(b.units.filter(v=>v.side).map(v=>v.id),planned.enemy)
  assert.deepEqual(c.box.map(m=>m.id),[starter])
  const ball=itemMove('Master Ball')
  for(let n=0;n<20&&!b.end;n++){
   verify(c,b,ctx)
   const v=active(b)
   if(v.side){auto(b);continue}
   if(b.captured.length&&canRun(b,ctx)){assert.ok(leaveWild(c,b,ctx));break}
   const t=alive(b).find(t=>t.side)
   const at=[v.i,...movement(b,v).keys()].find(i=>validTarget(b,v,ball,where(b,t),b.tiles[i]))
   if(at==null){wait(b);continue}
   if(at!==v.i)assert.ok(move(b,at))
   assert.ok(act(b,ball,t.i))
  }
  assert.equal(b.end,'escaped')
  assert.deepEqual(c.box.map(m=>m.id),[starter,83])
  assert.equal(fieldLoan(c,ctx),false)
  assert.equal(c.bag['Master Ball'],0)
  verify(c,b,ctx)
  assert.equal(hunt(c).b.units.filter(m=>!m.side).length,2)
 }
})
test('No loan rewards for winning, blacking out or leaving. Help ends outside Viridian or with a Badge',()=>{
 for(const outcome of ['win','loss']){
  const {c,b,ctx}=hunt(viridian(25,43))
  b.end=outcome
  const r=settle(c,b,ctx)
  assert.deepEqual(c.box.map(m=>m.id),[25])
  assert.ok(r.growth.every(g=>g.index===0))
  assert.equal(c.caught.includes(16),false)
  assert.equal(c.losses,Number(outcome==='loss'))
  verify(c,b,ctx)
  assert.ok(fieldLoan(c,ctx))
  assert.equal(fieldLoan({...c,badges:[0]},ctx),false)
  visit(c,'forest')
  assert.equal(fieldLoan(c,ctx),false)
  assert.equal(hunt(c).b.units.filter(v=>!v.side).length,1)
 }
})
