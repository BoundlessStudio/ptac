import {wildOpen} from '../src/kanto/populations.js'
import test from 'node:test'
import assert from 'node:assert/strict'
import {adviceFor,topics} from '../src/kanto/advice.js'
import {catalogByKey,requests,storyline} from '../src/story.js'
import {fieldParty,postgame} from './kanto-fixtures.mjs'
import {allContent,clear,eight,helper,fresh,verify} from './kanto-path.mjs'
import {enterLeague} from '../src/kanto/league.js'
import {missionAt,goalOptions,standing,chapter,hometown} from '../src/kanto/progress.js'
import {access,gateFor} from '../src/kanto/travel.js'
import {ids,species} from '../src/roster.js'
import {landmarks} from '../src/kanto/atlas.js'
import {pinTrail,trailGoal} from '../src/trails.js'
import {expedition,prepareExpedition,revealExpedition} from '../src/campaign.js'

test('Oak answers every species and topic before the first Badge, at the Hall of Fame and after all requests, without changing the journey',()=>{
 let count=0
 for(const c of [fieldParty(483),postgame(),allContent(postgame(),{check:false})]){
  const before=structuredClone(c)
  for(const topic of Object.keys(topics))for(const id of ids){
   const answer=adviceFor(c,topic,{id})
   assert.doesNotMatch(answer.text,/undefined|NaN|\[object|Lv\. Infinity/)
   assert.ok(answer.text.length>30&&answer.text.length<365,answer.text)
   if(answer.place)assert.ok(landmarks[answer.place])
   if(answer.q)assert.ok(catalogByKey[answer.q.key])
   count++
  }
  assert.deepEqual(c,before)
 }
 assert.equal(count,3171)
})

test('Oak uses actual equipped attacks from fit partners and exact level, item and alternative evolutions',()=>{
 const c=fieldParty(48)
 const answer=(topic,id)=>adviceFor(c,topic,{id}).text
 assert.match(answer('Types',7),/Thunderbolt/)
 c.box[c.order[0]].condition=0
 assert.doesNotMatch(answer('Types',7),/Thunderbolt/)
 assert.match(answer('Types',7),/Vine Whip/)
 assert.match(answer('Moves',132),/Transform/)
 assert.match(answer('Evolution',64),/Linking Cord/)
 assert.match(answer('Evolution',1),/Ivysaur/)
 for(const stone of ['Fire Stone','Water Stone','Thunder Stone'])assert.ok(answer('Evolution',133).includes(stone))
 assert.match(answer('Evolution',3),/fully evolved/)
 // A PC partner at the right level must get the ready hint as well.
 const i=helper(c,63,10);c.order=c.order.filter(k=>k!==i)
 const target=species[63].evolutions[0]
 c.box[i].level=target[2]
 assert.match(answer('Evolution',63),/available now/)
 c.bag['Linking Cord']=1
 const k=helper(c,64)
 assert.match(answer('Evolution',64),/available now/)
 assert.ok(!c.box[k].held&&c.bag['Linking Cord']===1)
 for(const [weather,energy,match] of [['Rain',1,/Rain strengthens Water/],['Sun',5,/Solar Beam/],['Clear',0,/Waiting restores energy/]]){
  const ctx={b:{weather},actor:{id:7,name:'Luna',energy}}
  assert.match(adviceFor(c,'Tactics',ctx).text,match)
  assert.match(adviceFor(c,null,ctx).text,/Luna/)
 }
})

test('Oak’s tracking uses the committed lineup even after the last encounter slot was replaced by a clue',()=>{
 const c=fieldParty(47)
 const h=prepareExpedition(c)
 const replaced=h.enemy.at(-1)
 const desired=ids.find(id=>wildOpen(c,id)&&!h.enemy.includes(id)&&adviceFor(c,'Tracking',{id}).place===c.place)
 assert.ok(desired)
 c.clues={[desired]:trailGoal};assert.ok(pinTrail(c,desired))
 const next=expedition(c)
 assert.equal(next.enemy.at(-1),desired)
 revealExpedition(c,next)
 assert.ok(c.hunt.enemy.includes(replaced)&&!expedition(c).enemy.includes(replaced))
 assert.match(adviceFor(c,'Tracking').text,/already found/)
 assert.ok(pinTrail(c,replaced))
 const before=structuredClone(c)
 assert.doesNotMatch(adviceFor(c,'Tracking').text,/already found/)
 assert.deepEqual(c,before)
 verify(c)
})

test('Journey advice changes at the League, at a pinned Gym, in town and after all goals are complete',()=>{
 const c=fieldParty(83)
 assert.match(adviceFor(fresh()).text,/one partner/)
 assert.equal(chapter(fresh()),'Oak’s field lessons')
 c.focus='coach4';assert.equal(goalOptions(c)[0].key,'coach4')
 assert.equal(adviceFor(c).q.key,'coach4')
 clear(c,'coach4')
 assert.equal(adviceFor(c).q.key,'gym4')
 assert.equal(c.focus,'gym4')
 clear(c,'gym4');assert.equal(c.focus,undefined)
 assert.equal(chapter(c),'Kanto Gym circuit')
 const rank=adviceFor(c,'Research')
 assert.ok(rank.q&&/Research|Rescue/.test(rank.text))
 const q=eight(fieldParty(46),{check:false})
 assert.deepEqual([chapter(q),adviceFor(q).place],['Pokémon League','indigo'])
 assert.ok(enterLeague(q))
 assert.equal(goalOptions(q)[0].league,0)
 assert.match(adviceFor(q).text,/medicine from your Bag/)
 const done=allContent(postgame(),{check:false})
 assert.equal(chapter(done),'Champion')
 assert.equal(hometown(done),10)
 assert.equal(standing(done,'Research'),5)
 assert.equal(adviceFor(done).q,undefined)
 assert.match(adviceFor(done).text,/journal is complete/)
 assert.match(adviceFor(done,'Research').text,/cleared/)
})

test('Legendary advice respects the correct field move, first meeting, title gate and later recruitment',()=>{
 const c=fieldParty(35)
 assert.equal(gateFor(c,landmarks.seafoam).tech,'swim')
 assert.match(access(c,'plant'),/Surf/)
 assert.match(adviceFor(c,'Legendary',{id:145}).text,/Surf/)
 clear(c,'warden')
 assert.equal(gateFor(c,landmarks.seafoam).tech,'strength')
 assert.equal(gateFor(c,landmarks.plant),null)
 clear(c,'legend145a')
 const before=adviceFor(c,'Legendary',{id:145})
 assert.match(before.text,/respect/);assert.match(before.text,/Champion/)
 assert.equal(before.q,undefined)
 const d=postgame()
 clear(d,'warden');clear(d,'legend145a')
 assert.equal(adviceFor(d,'Legendary',{id:145}).q.key,'legend145b')
 clear(d,'legend145b')
 assert.match(adviceFor(d,'Legendary',{id:145}).text,/Caught/)
 assert.equal(adviceFor(d,'Legendary',{id:151}).q.key,'pallet0')
 assert.equal(adviceFor(d,'Legendary',{id:150}).q.key,'notebook')
 for(const key of ['pallet0','pallet1','pallet2','research','notebook'])clear(d,key)
 assert.equal(adviceFor(d,'Legendary',{id:151}).q.key,'trace')
 assert.equal(adviceFor(d,'Legendary',{id:150}).q.key,'casefile')
})

test('Every Rocket scene has distinct context for its own speaker and the mission dialogue stays immutable',()=>{
 const c=fieldParty(98)
 const all=[...storyline,...requests].filter(q=>q.rocket)
 const used=new Set()
 for(const q of all){
  const source=structuredClone(q)
  const initial=missionAt({...c,heat:0},q)
  assert.deepEqual(initial.talk,q.talk)
  for(const heat of [1,10]){
   const dialogue=missionAt({...c,heat},q).talk
   assert.equal(dialogue.length,q.talk.length+1,q.key)
   const [speaker,line]=dialogue[0]
   assert.equal(speaker,q.speaker)
   assert.ok(!used.has(line)&&line.length>25,q.key)
   used.add(line)
  }
  assert.deepEqual(q,source)
 }
})
