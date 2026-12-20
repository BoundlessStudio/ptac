import test from 'node:test'
import assert from 'node:assert/strict'
import {leaderTopic} from '../src/community/leader-talk.js'
import {callInfo,contactRequests} from '../src/community/contacts.js'
import {gyms,gymTeam} from '../src/kanto/leaders.js'
import {missionAt,unmet} from '../src/kanto/progress.js'
import {catalogByKey} from '../src/story.js'
import {species} from '../src/roster.js'
import {moves} from '../src/rules.js'
import {effectiveness} from '../src/combat.js'
import {clear,viridian,eight,champion,verify,visit,helper} from './kanto-path.mjs'
import {guideFor} from '../src/traversal.js'
import {talkWith} from '../src/community/conversation.js'

function ask(c,n,job){
 const old=JSON.stringify([c,job])
 const pair=leaderTopic(c,n,job),[question,answer]=pair
 assert.ok(question.endsWith('?')&&question.length<=60,question)
 assert.ok(answer.length>40&&answer.length<=240,answer)
 assert.doesNotMatch(pair.join(' '),/undefined|null|\.{2}|[<>]/)
 assert.equal(JSON.stringify([c,job]),old)
 assert.deepEqual(leaderTopic(structuredClone(c),n,job),pair)
 return pair.join(' ')
}

test('Calls follow all 50 opening rosters, including mid-journey evolutions and the last Gym',()=>{
 let cases=0
 for(const g of gyms)for(const [count,team] of g.teams.entries()){
  const c=viridian(25)
  c.badges=gyms.map(k=>k.id).filter(n=>n!==g.id).slice(0,g.id===7?7:count)
  const job=missionAt(c,catalogByKey['gym'+g.id])
  assert.deepEqual(job.enemy,team)
  const advice=ask(c,g.id,job)
  const partner=g.id===6?(team.includes(37)?37:38):g.id===7?53:team.at(-1)
  assert.ok(team.includes(partner)&&advice.includes(species[partner].name),advice)
  if(![1,3].includes(g.id))assert.ok(advice.includes(species[partner].passive),advice)
  assert.doesNotMatch(advice,/Champion|rematch|Gengar/)
  cases++
 }
 assert.equal(cases,50)
 for(const id of [63,64,65])assert.equal(effectiveness(moves['Bug Bite'],species[id]),2)
 assert.equal(effectiveness(moves['Vine Whip'],species[130]),1)
 assert.equal(effectiveness(moves.Thunderbolt,species[130]),4)
})

test('All eight lessons, optional local jobs and signature TMs are accurate and retire completed work',()=>{
 const c=eight(viridian(25),{check:false,order:[5,4,1,0,3,6,2]})
 const objectives=['control','escort','guard','rescue','survive','duel','siege','duel']
 const cues=['contested round','35%','half damage','marked Poké Ball','five rounds','Insomnia','Ice barrier','Poison Point']
 const effects=['slow','push','chain','spDefenseDown','cloud','calmMind','burn','break']
 for(const g of gyms){
  const n=g.id,mentor=catalogByKey['mentor'+n],local=catalogByKey[mentor.assist]
  assert.equal(unmet(c,mentor),'')
  assert.equal(mentor.objective,objectives[n])
  assert.ok(ask(c,n,missionAt(c,mentor)).includes(cues[n]))
  assert.equal(missionAt(c,local).ally,undefined)
  clear(c,mentor.key,{check:false})
  const supported=missionAt(c,local)
  assert.equal(unmet(c,local),'')
  const neighborhood=ask(c,n)
  assert.ok(neighborhood.includes(local.title)&&neighborhood.includes(species[supported.ally].name),neighborhood)
  const call=callInfo(c,g.npc)
  assert.equal(call.questions.filter(pair=>pair.join(' ')===neighborhood).length,1)
  assert.equal(new Set(call.questions.map(([q])=>q)).size,call.questions.length)
  assert.ok(contactRequests(c,g.npc).some(q=>q.key===local.key))
  assert.ok(!ask({...c,league:{n:0}},n).includes(local.title))
  clear(c,local.key,{check:false})
  const practice=ask(c,n)
  assert.ok(!contactRequests(c,g.npc).some(q=>q.key===local.key))
  assert.ok(!callInfo(c,g.npc).questions.flat().join(' ').includes(local.title))
  assert.ok(call.questions.some(pair=>pair.join(' ')===neighborhood))
  assert.ok(!practice.includes(local.title)&&practice.includes(g.tm)&&practice.includes(g.badge+' Badge'),practice)
  assert.equal(moves[g.tm].effect,effects[n])
 }
 verify(c)
})

test('Calls distinguish the effect, the odds and the lesson from a player’s actual moves',()=>{
 const c=eight(viridian(25),{check:false})
 const pool=callInfo(c,5)
 assert.match(pool.questions.flat().join(' '),/both banks/)
 assert.match(talkWith(c,5),/Electric attack.*connected water.*own partners/)
 for(const n of [0,2,3,4,5]){
  clear(c,'mentor'+n,{check:false})
  clear(c,catalogByKey['mentor'+n].assist,{check:false})
  const result=callInfo(c,4+n)
  const response=result.questions.find(([label])=>label==='What did we practice?')?.[1]
  assert.ok(response)
  assert.doesNotMatch(response,/through a Speed change|We counted the turns|We watched the empty|two partners could hold/)
  if(n===0)assert.match(result.text,/Even Onix.*one square/)
  if(n===3){
   const tm=moves[gyms[n].tm]
   const answer=result.questions.find(([q])=>q.includes(tm.name))[1]
   assert.equal(tm.effect,'spDefenseDown')
   assert.ok(answer.includes(tm.stageChance+'% chance to lower Special Defense'))
   assert.match(answer,/If you see the drop.*Special attack.*switches out/)
  }
 }
 verify(c)
})

test('Bill teaches Teleport and does not gate storage assistance for a technique already earned',()=>{
 const c=viridian(25)
 for(const k of ['west','riverside','ship'])clear(c,k,{check:false})
 helper(c,19);c.order=[0]
 visit(c,'bill')
 assert.equal(guideFor(c,'cut').id,19)
 assert.equal(guideFor(c,'phase'),undefined)
 const call=callInfo(c,12)
 assert.match(call.text,/Teleport at Sea Cottage.*already call/)
 assert.match(call.questions[0][1],/Yes!.*as soon as.*learn Teleport/)
 helper(c,63);c.order=[0]
 assert.equal(guideFor(c,'phase'),undefined)
 clear(c,'network',{check:false})
 assert.equal(guideFor(c,'phase').id,63)
 assert.doesNotMatch(callInfo(c,12).text,/I’m testing/)
 verify(c)
})

test('Rematch advice uses real team members and switches to a personal debrief only after victory',()=>{
 const c=champion(viridian(1),{check:false})
 const replies=new Set()
 for(const g of gyms){
  const n=g.id,mentor=catalogByKey['mentor'+n],rematch=catalogByKey['rematch'+n]
  const opening=ask({badges:[]},n)
  clear(c,mentor.assist,{check:false})
  const lesson=ask(c,n,missionAt(c,mentor))
  clear(c,mentor.key,{check:false})
  const tip=ask(c,n)
  assert.ok(!tip.includes(catalogByKey[mentor.assist].title))
  assert.equal(unmet(c,rematch),'')
  const job=missionAt(c,rematch)
  assert.deepEqual(job.enemy,gymTeam(g,8,true))
  const invitation=ask(c,n,job)
  assert.doesNotMatch(invitation,/Gengar/)
  assert.ok(job.enemy.some(id=>invitation.includes(species[id].name)),invitation)
  clear(c,rematch.key,{check:false})
  const memory=ask(c,n)
  const featured=[142,131,135,103,94,121,6,115][n]
  assert.ok(job.enemy.includes(featured)&&memory.includes(species[featured].name),memory)
  assert.equal(ask(c,n,job),memory)
  for(const text of [opening,lesson,tip,invitation,memory])replies.add(text)
 }
 assert.equal(replies.size,40)
 verify(c)
})
