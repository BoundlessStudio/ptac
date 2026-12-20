import {fieldParty} from './kanto-fixtures.mjs'
import test from 'node:test'
import assert from 'node:assert/strict'
import {createMon,ids,species,getLearn,evolve,derive} from '../src/roster.js'
import {newCampaign} from '../src/campaign.js'
import {effectiveness} from '../src/combat.js'
import {moves,skies} from '../src/rules.js'
import {storyline,requests,catalogByKey} from '../src/story.js'
import {recallTip,teamTips,recallMove,initialSlot,applyLineup} from '../src/move-reminder.js'

test('Every move suggestion is known, affordable from full EP, super effective and optional',()=>{
 let total=0
 for(const {level,enemy,weather} of [...storyline,...requests]){
  const foes=enemy.map(id=>createMon(id,level))
  for(const id of ids){
   const m=createMon(id,level),learned=getLearn(m)
   const tip=recallTip(m,foes,weather||skies[id%6])
   if(!tip)continue
   total++
   const {move,hits}=tip
   assert.ok(learned.includes(move.name))
   assert.ok(!m.moves.includes(move.name)&&move.p>0&&move.c<=derive(m).cap)
   assert.ok(hits.length>0&&hits.every(v=>foes.includes(v)&&effectiveness(move,species[v.id])>1))
   const slot=initialSlot(m,move,foes),next=recallMove(m,slot,move.name)
   assert.equal(next.moves.length,4)
   assert.equal(next.moves[slot],move.name)
   assert.equal(new Set(next.moves).size,4)
   assert.deepEqual(m.moves,species[id].learn.slice(0,4))
  }
 }
 assert.ok(total>1000)
})
test('An evolved Eevee can recover a Water attack for the Fire Gym while keeping the rest of its four',()=>{
 const c=fieldParty(),m=createMon(133,25)
 c.bag['Water Stone']=1
 assert.ok(evolve(m,species[133].evolutions[0],c))
 c.box.push(m);c.order.push(4)
 const foes=catalogByKey.gym6.enemy.map(id=>createMon(id,22))
 const before=structuredClone(c)
 const t=teamTips(c,foes,'Sun').find(o=>o.index===4)
 assert.ok(t)
 assert.equal(t.move.type,'Water')
 assert.equal(t.hits.length,foes.length)
 assert.deepEqual(c,before)
 assert.equal(recallMove(m,4,t.move.name),undefined)
 assert.equal(recallMove(m,0,m.moves[0]),undefined)
 assert.equal(recallMove(m,0,'unknown'),undefined)
 const next=recallMove(m,2,t.move.name)
 const draft=new Map([[4,next]])
 const d={order:[4,0,1,2,3],draft}
 assert.ok(!applyLineup(c,{...d,order:[4,1,1,2,3]}))
 assert.deepEqual(c,before)
 draft.set(0,{...c.box[0],moves:Array(4).fill('Tackle')})
 assert.ok(!applyLineup(c,d))
 assert.deepEqual(c,before)
 draft.delete(0)
 assert.ok(applyLineup(c,d))
 assert.deepEqual(c.order,d.order)
 assert.deepEqual(c.box[4],next)
 assert.notEqual(c.box[4].moves,next.moves)
 assert.deepEqual(c.bag,before.bag)
 assert.equal(c.coins,before.coins)
 assert.equal(getLearn(m).includes(before.box[4].moves[2]),true)
 assert.ok(m.moves.every(k=>moves[k]))
})


test('First Gym tips protect a cheaper, longer-range Fire option but still add physical Flying coverage',()=>{
 const m=createMon(4,7),team=[81,100].map(id=>createMon(id,6))
 assert.ok(m.moves.includes('Ember')&&getLearn(m).includes('Flame Burst'))
 const before=structuredClone(m)
 assert.equal(recallTip(m,team),undefined)
 const replacement=recallMove(m,m.moves.indexOf('Tackle'),'Flame Burst')
 assert.ok(replacement.moves.includes('Flame Burst')&&replacement.moves.includes('Ember'))
 assert.deepEqual(m,before)
 const p=createMon(16,4)
 assert.ok(p.moves.includes('Gust'))
 assert.equal(recallTip(p,[41,48].map(id=>createMon(id,6))).move.name,'Fly')
})

test('A briefing upgrade keeps a cheap attack and a second type for the next opponent',()=>{
 const m=createMon(38,40),next=moves['Fire Blast']
 const foes=[createMon(114,35)]
 m.moves=['Ember','Sunny Day','Confuse Ray','Dark Pulse']
 const slot=initialSlot(m,next,foes)
 assert.equal(slot,2)
 const safer=recallMove(m,slot,next.name)
 assert.deepEqual(safer.moves,['Ember','Sunny Day','Fire Blast','Dark Pulse'])
 const vulpix=species[37]
 assert.equal(effectiveness(next,vulpix),0)
 assert.ok(safer.moves.some(k=>moves[k].p>0&&effectiveness(moves[k],vulpix)))
 // The slot is a suggestion. A deliberate player choice must still work.
 assert.equal(recallMove(m,3,next.name).moves[3],next.name)
})
