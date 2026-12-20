import test from 'node:test'
import assert from 'node:assert/strict'
import {offerReturn} from '../src/kanto/oak.js'
import {catchTurn} from '../src/auto-catch.js'
import {opening} from './kanto-guide.mjs'
import {save,verify,visit} from './kanto-path.mjs'
import {prepareExpedition,encounter,expedition,firstOuting,revealExpedition,canRun,leaveWild} from '../src/campaign.js'
import {active,ballChoices,wait,unit} from '../src/combat.js'
import {plan,auto} from '../src/ai.js'
import {restoreSave} from '../src/saves.js'

const hunt=c=>{
 const q=prepareExpedition(c)
 revealExpedition(c,q)
 const ctx={expedition:expedition(c)}
 return {ctx,b:encounter(c,ctx)}
}
test('The first Viridian pack can react immediately, including after a suspended hunt is resumed',()=>{
 const {c}=opening(7,337,69)
 assert.ok(firstOuting(c))
 const {ctx,b}=hunt(c)
 assert.match(ctx.expedition.setup,/attack right away/)
 assert.equal(b.berryLure,undefined)
 assert.deepEqual(b.units.filter(v=>v.wild).map(v=>v.id),[83,32,19])
 const other=structuredClone(c)
 other.box.push(structuredClone(c.box[1]))
 const plain=hunt(other)
 assert.deepEqual(b.units,plain.b.units)
 assert.equal(plain.ctx.expedition.setup,ctx.expedition.setup)
 verify(other,plain.b,plain.ctx)
 const suspended=structuredClone(save(c,b,ctx))
 suspended.b.berryLure=true
 suspended.ctx.expedition.setup='Oak left berries here. Each wild Pokémon spends its first two turns eating.'
 assert.equal(restoreSave(suspended),null)
 const loaded=restoreSave(structuredClone(save(c,b,ctx)))
 assert.ok(loaded)
 assert.equal(loaded.b.berryLure,undefined)
 assert.equal(loaded.ctx.expedition.setup,ctx.expedition.setup)
 assert.deepEqual(loaded.b.units,b.units)
 for(const v of b.units.filter(v=>v.wild))
  assert.deepEqual(ballChoices(b,b.units[0],v),ballChoices(loaded.b,loaded.b.units[0],unit(loaded.b,v.uid)))
 for(const field of [b,loaded.b]){
  const seen=new Set()
  for(let i=0;i<25&&!field.end&&seen.size<3;i++){
   const u=active(field)
   if(!u.side){wait(field);continue}
   const a=plan(field)
   if(!seen.has(u.uid)){
    assert.equal(u.turns,1)
    assert.ok(a.m||a.i!==u.i,u.name+' had a free opening but did not respond')
    seen.add(u.uid)
   }
   auto(field,a)
   verify(c,field,ctx)
  }
  assert.equal(seen.size,3)
  assert.ok(!field.log.some(line=>line.includes('Oak’s berries')))
 }
 assert.deepEqual(b,loaded.b)
})
test('Finishing, running and leaving Viridian all end the opening aid. It cannot be added to an unrelated save.',()=>{
 const {c}=opening(4,48,19)
 assert.equal(firstOuting({...c,badges:[2]}),false)
 assert.equal(firstOuting({...c,box:[...c.box,c.box[0]]}),true)
 const {b,ctx}=hunt(c)
 for(let n=0;n<20&&!canRun(b,ctx);n++)auto(b)
 assert.ok(leaveWild(c,b,ctx))
 assert.equal(firstOuting(c),false)
 verify(c,b,ctx)
 const next=hunt(c)
 assert.equal(next.b.berryLure,undefined)
 assert.equal(restoreSave(save(c,{...next.b,berryLure:true},next.ctx)),null)
 const start=opening(1,29,69).c
 visit(start,'forest')
 const far=hunt(start)
 assert.equal(far.b.berryLure,undefined)
 assert.equal(restoreSave(save(start,{...far.b,berryLure:true},far.ctx)),null)
 verify(start,far.b,far.ctx)
})

test('An early Farfetch’d catch can come home, and Oak never recommends leaving a live tracked or shiny partner',()=>{
 const {c}=opening(1,356145744,19)
 const {b,ctx}=hunt(c)
 const app={b,c,ctx,settings:{autoCatch:'All Wild'},autoThrows:new Map()}
 assert.deepEqual(b.units.filter(u=>u.wild).map(v=>v.id),[83,32,21])
 assert.equal(offerReturn(c,b,ctx),false)
 for(let n=0;!offerReturn(c,b,ctx);n++){
  assert.ok(n<18&&!b.end)
  const action=catchTurn(app)
  assert.ok(!action?.pause)
  b.events=[]
  auto(b,action)
  if(action?.catchUid!=null&&b.events.some(e=>e.type==='capture'))app.autoThrows.set(action.catchUid,(app.autoThrows.get(action.catchUid)||0)+1)
 }
 const other=b.units.find(v=>v.wild&&v.hp)
 assert.ok(other)
 assert.equal(offerReturn(c,{...b,trailUid:other.uid},ctx),false)
 const luminous=structuredClone(b)
 luminous.units.find(v=>v.uid===other.uid).luminous=true
 assert.equal(offerReturn(c,luminous,ctx),false)
 assert.equal(offerReturn({...c,badges:[3]},b,ctx),false)
 assert.equal(offerReturn({...c,box:[...c.box,c.box[0]]},b,ctx),true)
 assert.equal(offerReturn({...c,expeditions:1,box:[...c.box,c.box[0]]},b,ctx),false)
 assert.equal(offerReturn(c,{...b,replacement:true},ctx),false)
 assert.equal(offerReturn(c,b,{}),false)
 verify(c,b,ctx)
 assert.ok(leaveWild(c,b,ctx))
 assert.equal(c.box[3].id,83)
 assert.equal(c.day,1)
 assert.equal(c.losses,0)
 assert.equal(offerReturn(c,b,ctx),false)
 verify(c,b,ctx)
})
