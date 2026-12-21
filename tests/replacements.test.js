import assert from 'node:assert/strict'
import test from 'node:test'
import {lineup} from './pokeball-fixture.mjs'
import {validSave,restoreSave} from '../src/saves.js'
import {battle,alive,active,move,act,undo,switchPokemon,unit,wait,withReplacementChoice,replacements,sendReplacement,projectReplacement} from '../src/combat.js'
import {auto as playTurn} from '../src/ai.js'
import {autoReplacement} from '../src/auto-replacement.js'
import {at} from '../src/boards.js'
import {moves} from '../src/rules.js'
import {switchOutlook} from '../src/planning.js'
const hold=b=>withReplacementChoice(b,()=>wait(b,false))
const send=(b,uid)=>withReplacementChoice(b,()=>sendReplacement(b,uid))
const front=b=>alive(b).filter(v=>!v.side&&!v.npc).map(v=>v.uid)
const state=b=>JSON.parse(JSON.stringify({...b,events:[]}))

function threatenedEntry(rival=false){
 const b=battle({team:rival?[26,55,143,62,18,38]:[55,38,143,62,18,26],enemy:[rival?65:94],fieldLimit:3,level:50,wild:false})
 for(const t of b.tiles)Object.assign(t,{kind:'grass',prop:'',h:1})
 const [down,ally,tank,frog,bird,backup,foe]=b.units
 b.time=0;b.cur=foe.uid;b.replacement=down.uid
 down.hp=0;down.i=at(b,4,3).i
 ally.at=tank.at=100
 foe.i=at(b,3,1).i;foe.at=28;foe.moves=rival?['Psychic','Psybeam']:['Shadow Ball','Thunderbolt']
 if(!rival)foe.held='Expert Belt'
 frog.hp=rival?120:112;bird.hp=rival?13:132
 if(!rival)backup.hp=140
 return {b,ally,frog,bird,backup,foe}
}

test('Auto avoids a knockout before its first turn against Gengar and Alakazam, including a walk into a stronger attack',()=>{
 for(const rival of [false,true]){
  const {b,frog,bird,backup,foe}=threatenedEntry(rival)
  const before=structuredClone(b),pick=autoReplacement(b)
  assert.deepEqual(b,before)
  assert.equal(pick.uid,backup.uid)
  assert.ok(pick.ticks>foe.at)
  for(const candidate of rival?[frog]:[frog,bird]){
   const old=structuredClone(b)
   assert.ok(send(old,candidate.uid))
   assert.equal(active(old).uid,foe.uid)
   withReplacementChoice(old,()=>playTurn(old))
   assert.equal(unit(old,candidate.uid).hp,0)
  }
  assert.ok(send(b,pick.uid))
  withReplacementChoice(b,()=>playTurn(b))
  assert.ok(backup.hp>0)
  assert.equal(active(b).uid,backup.uid)
  assert.equal(b.time,pick.ticks)
 }
})

test('Auto keeps party order for nonlethal hits, an earlier friendly turn, ties, unusable moves and no safe alternative',()=>{
 for(const arrange of [
  ({frog})=>{frog.hp=frog.max},
  ({ally})=>{ally.at=12},
  ({b,foe})=>{foe.at=replacements(b)[0].ticks},
  ({foe})=>{foe.status.flinch=1},
  ({foe})=>{foe.energy=0},
  ({foe})=>{foe.moves=['Solar Beam'];foe.at=43},
  ({foe})=>{foe.i=86;foe.steps=0},
  ({backup})=>{backup.hp=1},
 ]){
  const setup=threatenedEntry()
  arrange(setup)
  assert.equal(autoReplacement(setup.b).uid,setup.frog.uid,String(arrange))
 }
})

test('Auto respects an announced charge at the actual landing tile and never changes manual options',()=>{
 const {b}=lineup({follow:true})
 hold(b)
 const choices=replacements(b)
 unit(b,choices[0].uid).hp=1
 assert.ok(switchOutlook(b,choices[0].uid).impacts[0].ko)
 assert.deepEqual(autoReplacement(b),choices[1])
 assert.deepEqual(replacements(b),choices)
 assert.ok(send(b,choices[0].uid))
 assert.equal(unit(b,choices[0].uid).hp,0)
})

test('a foe has to survive the walk into range to threaten a new partner',()=>{
 const {b,foe,frog,backup}=threatenedEntry(true)
 Object.assign(foe,{passive:'Synchronize',hp:1,i:at(b,9,3).i,moves:['Psybeam'],steps:4})
 frog.hp=100
 assert.equal(autoReplacement(b).uid,backup.uid)
 for(const t of b.tiles)if(t.i!==foe.i&&t.i!==b.units[0].i)t.burn=2
 assert.equal(autoReplacement(b).uid,frog.uid)
})

test('Knockout pauses before the next charge. A substitute pays only send-out time and resumes once',()=>{
 const d=lineup({follow:true}),{b}=d
 assert.ok(validSave(d))
 const target=b.units[0].i
 hold(b)
 assert.equal(b.replacement,1)
 assert.equal(b.time,14)
 assert.equal(b.actions,1)
 assert.deepEqual(front(b),[2])
 assert.equal(b.casts[0].at,22)
 assert.ok(validSave(d))
 const before=structuredClone(b)
 const p=replacements(b)
 assert.deepEqual(p.map(o=>o.uid),[3,4,5,6])
 assert.ok(p.every(o=>o.i===target))
 const id=4,o=p.find(t=>t.uid===id),out=switchOutlook(b,id)
 assert.equal(out.impacts[0].name,'Solar Beam')
 assert.equal(out.impacts[0].tick,8)
 const f=projectReplacement(b,id)
 assert.deepEqual(front(f),[2,4])
 assert.equal(unit(f,id).i,target)
 assert.equal(unit(f,id).at,14+o.ticks)
 for(const invalid of [1,2,7,-1,undefined,'4'])assert.equal(sendReplacement(b,invalid),false)
 for(const result of [act(b,moves.Thunderbolt,36),move(b,28),wait(b),switchPokemon(b,id)])assert.ok(!result)
 assert.ok(!undo(b))
 assert.deepEqual(b,before)
 const copy=restoreSave(JSON.parse(JSON.stringify(d)))
 assert.ok(copy)
 assert.ok(send(b,id))
 assert.ok(send(copy.b,id))
 assert.deepEqual(state(copy.b),state(b))
 assert.equal(b.replacement,undefined)
 assert.deepEqual(front(b),[2,4])
 assert.equal(unit(b,id).hp,unit(before,id).hp-out.impacts[0].damage)
 assert.deepEqual(b.bag,before.bag)
 assert.equal(b.actions,1)
 assert.equal(b.casts.length,0)
 assert.ok(!sendReplacement(b,3))
 assert.ok(validSave(d))
})
test('Selecting the next in party order gives the same outcome as automatic entry',()=>{
 for(const limit of [2,3])for(const two of [false,true]){
  const {b}=lineup({two,limit}),auto=structuredClone(b)
  wait(auto,false);hold(b)
  assert.ok(b.replacement)
  let count=0
  while(b.replacement){assert.ok(++count<=2);send(b,replacements(b)[0].uid)}
  assert.deepEqual(state(b),state(auto))
  assert.deepEqual(b.events,auto.events)
 }
})
test('Two fainted leads can be replaced independently at the same tick, even with an empty board',()=>{
 const d=lineup({two:true}),{b}=d
 hold(b)
 assert.equal(front(b).length,0)
 assert.equal(b.end,undefined)
 assert.ok(validSave(d))
 assert.ok(send(b,6))
 assert.equal(b.replacement,2)
 assert.deepEqual(front(b),[6])
 assert.equal(b.time,14)
 assert.ok(validSave(d))
 const saved=structuredClone(b)
 assert.equal(send(b,6),false)
 assert.deepEqual(b,saved)
 assert.ok(send(b,3))
 assert.deepEqual(front(b),[3,6])
 assert.equal(b.replacement,undefined)
 assert.equal(b.actions,1)
 assert.ok(validSave(d))
})
test('One available reserve enters without asking. The last knockout still ends the battle',()=>{
 const {b}=lineup({two:true,size:3})
 hold(b)
 assert.deepEqual(front(b),[3])
 assert.equal(b.replacement,undefined)
 const {b:alone}=lineup({size:2,two:true})
 hold(alone)
 assert.equal(alone.end,'loss')
 assert.ok(!alone.replacement)
})
test('A fatal walk and a turn-start knockout both resume at the correct turn',()=>{
 for(const route of ['walk','poison']){
  const d=lineup(),{b}=d
  b.casts=[]
  if(route==='walk'){
   const t=at(b,4,4);t.burn=2
   assert.ok(withReplacementChoice(b,()=>move(b,t.i)))
   assert.equal(b.time,0)
   assert.ok(!active(b).undo)
   assert.equal(b.replacement,1)
   assert.ok(replacements(b).every(o=>o.i!==t.i))
  }else{
   b.units[1].hp=1;b.units[1].status.poison=1
   hold(b)
   assert.equal(b.time,37)
   assert.equal(b.replacement,2)
  }
  assert.ok(validSave(d))
  assert.ok(send(b,5))
  assert.ok(active(b).hp>0)
  assert.ok(!b.replacement)
  assert.ok(validSave(d))
 }
})
test('A fabricated replacement, illegal side or missing alternatives cannot be loaded',()=>{
 const d=lineup()
 for(const replacement of [1,2,4,99,{},false,null,'1'])assert.ok(!validSave({...d,b:{...d.b,replacement}}))
 hold(d.b)
 assert.ok(validSave(d))
 const states=[{replacement:2},{replacement:7},{end:'loss'},{fieldLimit:0}]
 for(const extra of states)assert.ok(!validSave({...d,b:{...d.b,...extra}}))
 d.b.units[0].replaced=true
 assert.ok(!validSave(d))
})

test('Both sides faint on one hit and need the same dry tile. Choosing the first reserve matches Auto after a reload',()=>{
 const d=lineup({rivalBench:true}),{b}=d
 const [lead]=b.units,[,opponent,rival]=b.units.filter(v=>v.side)
 opponent.i=at(b,3,3).i
 opponent.hp=1
 b.tiles[lead.i].burn=2
 const auto=structuredClone(b)
 assert.ok(wait(auto,false))
 assert.ok(hold(b))
 assert.equal(lead.hp,0)
 assert.equal(opponent.hp,0)
 assert.equal(b.replacement,lead.uid)
 const restored=restoreSave(JSON.parse(JSON.stringify(d)))
 assert.ok(restored)
 const first=replacements(restored.b)[0]
 assert.ok(first)
 const outlook=switchOutlook(restored.b,first.uid)
 assert.ok(send(restored.b,first.uid))
 assert.equal(unit(restored.b,first.uid).i,outlook.i)
 assert.equal(unit(restored.b,first.uid).i,unit(auto,first.uid).i)
 assert.notEqual(unit(restored.b,first.uid).i,unit(restored.b,rival.uid).i)
 assert.deepEqual(state(restored.b),state(auto))
 assert.ok(validSave(restored))
})

