// The same field fact can be read from a Challenge Card, the map, the
// objective sheet and the turn order. Check those against real actions.
import {challengeTemplate} from './community-fixture.mjs'
import test from 'node:test'
import assert from 'node:assert/strict'
import {plainFight} from './combat-fixture.mjs'
import {viridian,eight,visit,clear,save} from './kanto-path.mjs'
import {restoreSave} from '../src/saves.js'
import {catalogByKey} from '../src/story.js'
import {missionAt} from '../src/kanto/progress.js'
import {landmarks} from '../src/kanto/atlas.js'
import {placeDetail} from '../src/kanto/world-ui.js'
import {missionContent,helpContent} from '../src/ui.js'
import {terrainRules,weatherRules,moves} from '../src/rules.js'
import {act,wait,changeWeather,weatherPower,attackFrom,terrainCost,range,where,tooLate,validTarget,goalTitle,goalHelp,stormHit} from '../src/combat.js'
import {roundLimit,finalTick,battleRounds} from '../src/objectives.js'
import {fieldOrder} from '../src/orders.js'
import {loaners,resetGoal} from '../src/community/design.js'
import {buildMatch,summary} from '../src/community/match.js'
import {objectiveDetail} from '../src/community/builder.js'
import {goalText,ruleText} from '../src/community/cards.js'
import {at} from '../src/boards.js'

const options={check:false,group:'League'}
function example(objective,limit){
 const card=challengeTemplate()
 card.objective=objective;card.limit=limit;card.format='Scenario'
 card.allies=loaners([150,6,25]);card.team=loaners([129,19,16])
 resetGoal(card)
 return {card,b:buildMatch(card)}
}
test('Every custom escape deadline agrees from the builder and card to the battle sheet, last action, clock and result',()=>{
 for(let n=1;n<=5;n++){
  const {card,b}=example('escape',n)
  const until='end of round '+(n===5?'five':n)
  assert.equal(roundLimit(b),n)
  assert.equal(roundLimit(card),n)
  assert.equal(goalText(card),'Reach the exit by round '+n)
  assert.equal(goalTitle(b),goalText(card))
  assert.ok(ruleText(card).includes(n+(n===1?' round  ·':' rounds  ·')))
  for(const words of [goalHelp(b),missionContent(b),objectiveDetail(card)]){
   assert.ok(words.includes(until),words)
   if(n<5)assert.doesNotMatch(words,/round five|round 5|round 6/)
  }
  assert.equal(finalTick(b),b.nextRound+(n-1)*105)
  const deadline=finalTick(b)
  const m=moves['Sky Attack']
  assert.ok(tooLate({...b,time:deadline-m.delay},m))
  assert.ok(!tooLate({...b,time:deadline-m.delay-1},m))
  const {b:near,u}=plainFight({team:[25],enemy:[7],objective:'escape',community:b.community})
  near.round=n;near.nextRound=4
  u.i=at(near,2,2).i
  near.goal=at(near,9,2).i
  assert.match(fieldOrder(near).find(e=>e.finalRound).conditions[0],/exit/)
  assert.ok(wait(near))
  assert.equal(near.end,'loss')
  assert.equal(battleRounds(near),n)
  assert.equal(summary(near).round,n)
  assert.equal(near.time,4)
 }
})
test('Defenders hold for five rounds. Short duels and long battles show the real last turn with no invented nightfall',()=>{
 for(const objective of ['block','survive','guard']){
  const {card,b}=example(objective,19)
  assert.equal(roundLimit(b),5)
  assert.match(ruleText(card),/5 rounds/)
  assert.match(missionContent(b),/Round 1 of 5/)
 }
 const {card}=example('defeat',2)
 assert.doesNotMatch([goalText(card),objectiveDetail(card)].join(' '),/captur|catch/i)
 for(const limit of [1,2,12,48]){
  const {b,u,v}=plainFight({team:[54],enemy:[1]})
  if(limit!==48)b.community={limit,stats:{}}
  b.round=limit;b.nextRound=3
  u.moves=['Solar Beam','Water Gun']
  assert.equal(finalTick(b),3)
  assert.match(fieldOrder(b).at(-1).conditions[0],/Last chance/)
  assert.equal(tooLate(b,moves['Solar Beam']),true)
  assert.equal(validTarget(b,u,moves['Solar Beam'],where(b,v)),false)
  changeWeather(b,'Sun')
  assert.equal(tooLate(b,moves['Solar Beam']),false)
  assert.ok(validTarget(b,u,moves['Solar Beam'],where(b,v)))
  assert.ok(wait(b))
  assert.equal(b.end,'loss')
  assert.equal(battleRounds(b),limit)
  assert.match(b.reason,limit===48?/48 rounds/:/ran out of rounds/)
  assert.doesNotMatch(b.reason,/Night/)
 }
 assert.match(helpContent({key:k=>k}),/48 rounds.*Challenge Cards.*charged move/)
})

test('The objective and weather sheet reflects cleared roads, rescued locals and the current Badge check, even after a save',()=>{
 const c=eight(viridian(25),options)
 const {b}=plainFight()
 const check=(state,id,line)=>{
  b.place=id
  const copy=placeDetail(state,landmarks[id])
  assert.match(copy,line)
  assert.ok(missionContent(b,null,state).includes(copy),copy)
 }
 check(c,'r12',/sleeping Snorlax/);check(c,'r16',/Cycling Road.*sleeping Snorlax.*pier on Route 12/)
 clear(c,'flute',options)
 visit(c,'viridian')
 const after=restoreSave(save(c)).c
 for(const state of [c,after]){
  check(state,'r12',/pier is clear/)
  check(state,'r16',/Cycling Road is open/)
  check(state,'viridian',/Earth Badge/)
  check(state,'r24',/delivery list/)
  check(state,'tower',/Mr. Fuji and Cubone are safe/)
  check(state,'moon',/Clefairy is safe/)
 }
})

test('Lance explains the Water bonus. Rain never shortens sight or range. Snow and sand caps apply before downhill reach',()=>{
 const c=eight(viridian(7),options)
 const story=missionAt(c,catalogByKey.silphTest)
 assert.equal(story.weather,'Rain')
 assert.match(story.closing,/Water moves stronger/)
 assert.doesNotMatch(story.closing,/visibil|range|sight/i)
 assert.equal(weatherPower(story.weather,'Water'),1.25)
 const {b,u}=plainFight({team:[1],enemy:[7]})
 const m=moves['Solar Beam'],src=at(b,1,1)
 u.i=src.i
 assert.ok(m.r>4)
 for(const [sky,r] of [['Rain',m.r],['Snow',4],['Sandstorm',3]]){
  changeWeather(b,sky)
  if(sky!=='Rain')assert.match(weatherRules[sky],new RegExp('limit '+r+'.*height.*Keen Eye'))
  assert.equal(range(b,u,m),r)
  const aim=at(b,src.x+r+1,src.z)
  src.h=aim.h+1
  assert.ok(!attackFrom(b,u,m,aim))
  src.h++
  assert.ok(attackFrom(b,u,m,aim))
  const keen={...u,passive:'Keen Eye'}
  assert.equal(range(b,keen,m),m.r)
 }
 assert.match(terrainRules.stone,/two levels higher.*one extra tile/)
})

test('A single fire can destroy a wood crossing. Rain saves the bridge, and marsh ice melts back to marsh',()=>{
 for(const wet of [false,true]){
  const {b,u,v}=plainFight({team:[4],enemy:[50]})
  const t=where(b,v)
  t.kind='wood'
  u.moves=['Ember']
  assert.ok(act(b,moves.Ember,t.i))
  assert.equal(t.burn,3)
  if(wet)changeWeather(b,'Rain')
  for(let i=0;i<30&&b.round<4;i++)assert.ok(wait(b))
  assert.equal(b.round,4)
  assert.equal(t.kind,wet?'wood':'water')
 }
 assert.match(terrainRules.wood,/flames burn out.*water.*Rain/)
 const {b,u,v}=plainFight({team:[4],enemy:[50]})
 const t=where(b,v)
 t.kind='marsh'
 assert.equal(terrainCost(b,u,t),2)
 changeWeather(b,'Snow')
 assert.equal(t.kind,'ice')
 changeWeather(b,'Rain')
 u.moves=['Ember']
 assert.ok(act(b,moves.Ember,t.i))
 assert.equal(t.kind,'marsh')
 assert.equal(terrainCost(b,u,{kind:'sand'}),2)
 assert.equal(terrainCost(b,u,{kind:'road'}),1)
 assert.match(weatherRules.Rain,/sand/)
 assert.match(terrainRules.sand,/Rain/)
 assert.match(terrainRules.ice,/Fire attacks melt/)
})
test('Lightning describes both kinds of immunity and names Magic Guard on impact',()=>{
 const {b,u}=plainFight({team:[35],enemy:[19]})
 changeWeather(b,'Thunder')
 b.lightning=u.i;b.nextRound=5
 const hp=u.hp
 assert.equal(stormHit(u),12)
 assert.equal(stormHit({...u,types:['Ground']}),0)
 u.passive='Magic Guard'
 assert.equal(stormHit(u),0)
 assert.match(weatherRules.Thunder,/12 HP.*Ground types and Magic Guard.*Lightning Rod.*Volt Absorb/)
 assert.ok(wait(b))
 assert.equal(u.hp,hp)
 assert.equal(b.events.find(e=>e.kind==='block').reason,'Magic Guard')
})
