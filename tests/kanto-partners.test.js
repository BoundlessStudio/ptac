import {rematchTip} from '../src/matchup-ui.js'
import assert from 'node:assert/strict'
import test from 'node:test'
import {postgame,fieldParty} from './kanto-fixtures.mjs'
import {save,verify,visit,viridian,clear,helper,eight} from './kanto-path.mjs'
import {advance,register} from '../src/campaign.js'
import {catalogByKey} from '../src/story.js'
import {machines} from '../src/kanto/field-data.js'
import {tmEligible,tmFor,teachTM,service} from '../src/kanto/care.js'
import {standing,gyms,unmet,capFor,goalOptions,leagueNext} from '../src/kanto/progress.js'
import {adviceFor} from '../src/kanto/advice.js'
import {enterLeague} from '../src/kanto/league.js'
import {guideFor} from '../src/traversal.js'
import {species,ids,createMon,getLearn,evolve} from '../src/roster.js'
import {restoreSave} from '../src/saves.js'

test('All 151 species × eight Gym TMs respect earned machines, compatibility, known moves and the four-slot limit',()=>{
 const champ=postgame(),earned=gyms.map(g=>g.tm)
 assert.deepEqual(Object.keys(machines).sort(),earned.toSorted())
 assert.deepEqual(champ.tms.toSorted(),earned.toSorted())
 for(const tm of earned){
  let count=0
  for(const id of ids){
   const m=createMon(id,5)
   const four=m.moves.slice(),known=getLearn(m)
   const compatible=species[id].learn.includes(tm)||machines[tm].includes(id)
   const expected=compatible&&!known.includes(tm)
   const c={box:[m],tms:[]}
   assert.equal(tmFor(id,tm),compatible)
   assert.equal(teachTM(c,0,tm),false)
   c.tms=earned
   assert.equal(tmEligible(c,m,tm),expected)
   assert.equal(teachTM(c,0,tm),expected,tm+' · '+species[id].name)
   assert.equal(teachTM(c,0,tm),false)
   assert.deepEqual(getLearn(m),expected?[...known,tm]:known)
   assert.deepEqual(m.moves,four)
   assert.ok(four.length<=4&&new Set(four).size===four.length)
   count+=Number(expected)
  }
  assert.ok(count>0,tm)
 }
})

test('A reusable TM survives equipping, evolution, PC storage and a full round trip without changing the trophy list',()=>{
 const c=postgame(),tm='Energy Ball',tms=c.tms.slice()
 const slot=helper(c,1),second=helper(c,1)
 for(const i of [slot,second]){
  assert.ok(teachTM(c,i,tm))
  assert.equal(teachTM(c,i,tm),false)
  c.box[i].moves[1]=tm
 }
 assert.equal(teachTM(c,-1,tm),false)
 assert.equal(teachTM(c,slot,'Tackle'),false)
 const m=c.box[slot]
 m.level=16
 assert.ok(evolve(m,species[1].evolutions[0],c))
 register(c,m.id)
 c.order=c.order.filter(i=>i!==slot)
 const restored=restoreSave(JSON.parse(JSON.stringify(save(c)))).c
 assert.equal(restored.box[slot].id,2)
 assert.equal(getLearn(restored.box[slot]).filter(k=>k===tm).length,1)
 assert.equal(restored.box[slot].moves[1],tm)
 assert.equal(restored.box[second].moves[1],tm)
 assert.deepEqual(restored.tms,tms)
 visit(c,'indigo')
 const index=helper(c,1)
 assert.ok(enterLeague(c))
 assert.equal(teachTM(c,index,tm),false)
 assert.equal(service(c,index),false)
 verify(c)
})

test('Local benefits require all three jobs. Friendship is party-wide, lab training is once daily for one active party slot.',()=>{
 const c=fieldParty(153),pc=helper(c,19)
 c.order=c.order.filter(i=>i!==pc)
 assert.equal(service(c,0),false)
 for(const id of ['lavender','cinnabar']){
  visit(c,id)
  for(const i of [0,1,2]){
   assert.equal(service(c,0),false)
   clear(c,id+i)
  }
  if(id==='lavender'){
   c.box[0].bond=98
   const before=c.box.map(m=>m.bond)
   assert.ok(service(c))
   assert.deepEqual(c.box.map(m=>m.bond),before.map((v,i)=>i===pc?v:Math.min(100,v+8)))
   assert.equal(c.fujiDay,c.day)
  }else{
   c.box[0].level=capFor(c)
   assert.equal(service(c,0),false)
   assert.equal(service(c,pc),false)
   const m=c.box[1]
   m.level=6;m.xp=22
   const before=c.box.map(m=>m.level)
   assert.ok(service(c,1))
   assert.equal(m.xp,22)
   assert.deepEqual(c.box.map(m=>m.level),before.map((n,i)=>n+(i===1?1:0)))
   assert.equal(c.labDay,c.day)
  }
  assert.equal(service(c,2),false)
  const copy=restoreSave(JSON.parse(JSON.stringify(save(c)))).c
  assert.equal(service(copy,1),false)
  advance(copy,24)
  assert.ok(service(copy,1))
  assert.equal(service(copy,1),false)
  verify(copy)
 }
})

test('Locked destinations stay out of the ready list. Pinned tasks point to their field teacher first, then use a compatible PC partner.',()=>{
 const c=viridian(),q=catalogByKey.legend145a
 c.focus=q.key
 assert.match(unmet(c,q),/Surf/)
 assert.equal(goalOptions(c)[0].key,'warden')
 assert.equal(adviceFor(c).q.key,'warden')
 clear(c,'warden')
 assert.match(unmet(c,q),/partner for Surf/)
 assert.ok(!goalOptions(c).includes(q))
 const i=helper(c,54)
 c.order=[0]
 assert.equal(guideFor(c,'swim'),c.box[i])
 assert.equal(unmet(c,q),'')
 assert.equal(goalOptions(c)[0],q)
 verify(c)
 assert.match(unmet(c,catalogByKey.legend144a),/Strength/)
 assert.match(unmet(c,catalogByKey.legend146a),/eight Badges/)
 assert.equal(leagueNext(c),false)
 const atLeague=eight(fieldParty(299),{check:false})
 assert.equal(leagueNext(atLeague),true)
 assert.ok(enterLeague(atLeague))
 assert.equal(leagueNext(atLeague),false)
 assert.equal(leagueNext(postgame()),false)
})

test('Oak explains the rank-four cap before the Silph decision and the selected rank afterward',()=>{
 const c=fieldParty(291)
 for(const org of ['Research','Rescue'])c.bond[org]=39
 assert.equal(standing(c,'Research'),4)
 assert.match(adviceFor(c,'Research').text,/Silph Co/)
 const after=postgame()
 Object.assign(after.bond,{Research:40,Rescue:39})
 assert.match(adviceFor(after,'Research').text,/highest available/)
})

test('Post-loss advice distinguishes a changed trail and a five-match League reset from a trainer rematch',()=>{
 const c=fieldParty(721)
 for(const caught of [[],[4]]){
  const advice=rematchTip(c,{mode:'Expedition',captured:caught})
  assert.match(advice,/next expedition/)
  assert.match(advice,caught.length?/next group/:/trail has changed/)
  if(caught.length)assert.match(advice,/pause Auto.*Run.*one hour.*no EXP/)
  assert.match(advice,/regroup/)
  assert.doesNotMatch(advice,/rematch/)
 }
 const tip=rematchTip(postgame(),{mode:'League'})
 assert.match(tip,/Lorelei/)
 assert.doesNotMatch(tip,/rematch/)
})
