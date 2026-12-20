// Use the same Pokédex pins, prepared hunts and turns that Oak reads in play.
// No clicks, rolls, or inventory changes should come from asking a question.
import test from 'node:test'
import assert from 'node:assert/strict'
import {field} from './combat-fixture.mjs'
import {fieldParty,postgame} from './kanto-fixtures.mjs'
import {viridian,clear,clearBattle,helper,eight,visit,save,verify} from './kanto-path.mjs'
import {adviceFor} from '../src/kanto/advice.js'
import {liveCatchTip} from '../src/kanto/catch-help.js'
import {fieldNote} from '../src/kanto/wild-words.js'
import {pinTrail,syncBattleTrail} from '../src/trails.js'
import {encounter,expedition,prepareExpedition,revealExpedition} from '../src/campaign.js'
import {actions,active,act,validTarget,itemMove,startDamage} from '../src/combat.js'
import {readMoves} from '../src/move-reading.js'
import {collectionLimit} from '../src/capacity.js'
import {restoreSave} from '../src/saves.js'
import {species} from '../src/roster.js'
import {beginStudy,claimStudy} from '../src/kanto/family-study.js'

const track=(c,b,id)=>adviceFor(c,'Tracking',{b,id})
const story={check:false}

test('A real second-slot pin, retargeting, the explicit Pokédex subject and the suspended hunt agree',()=>{
 const c=fieldParty(47)
 c.expeditions=1
 const q=prepareExpedition(c),[first,target]=q.enemy
 assert.ok(target&&first!==target)
 assert.ok(pinTrail(c,target))
 revealExpedition(c,expedition(c))
 const ctx={expedition:expedition(c)},b=encounter(c,ctx)
 assert.notEqual(b.mark,b.trailUid)
 const before=structuredClone({c,b,ctx})
 for(const data of [{c,b,ctx},restoreSave(JSON.parse(JSON.stringify(save(c,b,ctx))))]){
  const {b,c}=data
  const entry=track(c,b)
  assert.equal(entry.species,target)
  assert.equal(entry.text,liveCatchTip(b,active(b),target))
  assert.equal(track(c,b,first).species,first)
  assert.equal(track(c,b,first).text,liveCatchTip(b,active(b),first))
 }
 assert.deepEqual({c,b,ctx},before)
 assert.ok(pinTrail(c,first))
 syncBattleTrail(c,b,ctx.expedition)
 assert.equal(track(c,b).species,first)
 assert.ok(pinTrail(c,first))
 syncBattleTrail(c,b,ctx.expedition)
 assert.equal(track(c,b).species,first)
})

test('Catch advice names the actual target even with duplicate species or an unrelated first opponent',()=>{
 const c=viridian(25),{b,u,v,w}=field({team:[25],enemy:[92,19,19],wild:true,mode:'Expedition'})
 c.trail=w.id
 w.hp=1
 const answer=()=>track(c,b)
 assert.match(answer().text,/Rattata.*1 HP/)
 assert.equal(answer().species,w.id)
 b.trailUid=b.units.at(-1).uid
 b.units.at(-1).status.sleep=2
 assert.match(answer().text,/Rattata.*asleep/)
 assert.match(track(c,b,v.id).text,/Ghost/)
 b.objective='capture';b.tutorial='catch2';b.mark=v.uid
 assert.equal(answer().species,v.id)
 assert.match(track(c,b,w.id).text,/marked Pokémon/)
 assert.equal(liveCatchTip(b,u,7),undefined)
})

test('A caught or fainted tracked Pokémon is never suggested for another throw',()=>{
 for(const success of [true,false]){
  const {b,u,v,w}=field({team:[25],enemy:[19,92],wild:true,mode:'Expedition',bag:{'Master Ball':1}})
  const c=viridian(25)
  c.trail=v.id;b.trailUid=v.uid
  if(success){
   assert.ok(act(b,itemMove('Master Ball'),v.i))
   assert.ok(b.captured.includes(v.uid))
  }else v.hp=0
  assert.ok(w.hp&&!b.end)
  assert.match(track(c,b).text,success?/caught Rattata/i:/Rattata fainted/i)
  assert.doesNotMatch(track(c,b).text,/throw|False Swipe|can’t catch|isn’t a wild/)
  assert.equal(track(c,b,w.id).species,w.id)
  assert.equal(track(c,b).text,fieldNote(b,c))
 }
})

test('Oak distinguishes storage, balls, turn restrictions, map and out-of-range advice',()=>{
 const c=viridian(1),{b,u,v}=field({team:[1],enemy:[16],wild:true})
 const tip=()=>track(c,b).text
 assert.equal(track(c,b).species,v.id)
 c.box=Array(collectionLimit).fill(c.box[0])
 assert.match(track(c,undefined,v.id).text,/PC Storage is full/)
 b.catchLimit=0
 assert.match(tip(),/no room/)
 delete b.catchLimit
 b.bag={}
 assert.match(tip(),/out of balls/)
 b.bag={'Premier Ball':1}
 v.hp=1
 assert.ok(validTarget(b,u,itemMove('Premier Ball'),b.tiles[v.i]))
 assert.match(tip(),/throw a ball now/i)
 v.i=0
 assert.ok(!validTarget(b,u,itemMove('Premier Ball'),b.tiles[v.i]))
 assert.match(tip(),/Move into throwing range/)
 u.moved=true
 assert.match(tip(),/out of range.*next turn/i)
 assert.doesNotMatch(tip(),/Move into|throw a ball now/)
 u.moved=false;v.i=49;v.hp=v.max;u.status.recharge=1
 assert.match(tip(),/turn order/)
 delete u.status.recharge
 b.lesson=1
 assert.equal(readMoves(b,v.uid,false),undefined)
 assert.doesNotMatch(tip(),/can use|can try|throw a ball now/)
})

test('Status risks use the engine’s damage, respect Magic Guard and a full-HP Net Ball assignment',()=>{
 const c=postgame(43)
 for(const status of ['burn','poison','toxic','bind','seed']){
  const {b,u,v}=field({team:[1],enemy:[19],wild:true,mode:'Expedition'})
  v.status[status]=2
  assert.ok(startDamage(b,v)>0)
  assert.match(liveCatchTip(b,u,v.id),/Rattata could lose more HP.*throw a ball now/)
  v.passive='Magic Guard'
  assert.equal(startDamage(b,v),0)
  assert.doesNotMatch(liveCatchTip(b,u,v.id),/lose more HP/)
 }
 const {b,u,v}=field({team:[1],enemy:[115],wild:true,mode:'Expedition',bag:{'Net Ball':1}})
 b.place='reserve';b.trailUid=v.uid;c.trail=v.id;u.moves=['False Swipe']
 assert.match(fieldNote(b,c),/Net Ball/)
 assert.match(track(c,b).text,/Net Ball.*all its HP/)
 assert.doesNotMatch(track(c,b).text,/False Swipe|weaken/i)
 v.hp--
 assert.match(track(c,b).text,/False Swipe/)
 v.hp=v.max
 c.observations=['quiet']
 assert.match(track(c,b).text,/False Swipe/)
})

test('Oak follows research through the fourth Eevee, League entry, two habitats and the actual claim',()=>{
 const c=viridian(7)
 for(let i=0;i<3;i++)for(const prefix of ['coach','gym'])clear(c,prefix+i,story)
 for(let i=0;i<4;i++){
  assert.equal(track(c,null,133).q.key,'eevee'+i)
  clear(c,'eevee'+i,story)
 }
 const last=track(c,null,133)
 assert.doesNotMatch(last.text,/Complete the League and the four/)
 assert.match(last.text,/four.*(done|complete|finished)|finished.*four/i)
 assert.ok(last.gyms)
 const d=eight(viridian(7),story)
 for(let i=0;i<4;i++)clear(d,'eevee'+i,story)
 assert.equal(track(d,null,133).place,'indigo')
 assert.equal(adviceFor(d,'Legendary',{id:150}).q.key,'notebook')
 clear(d,'notebook',story)
 assert.equal(adviceFor(d,'Legendary',{id:150}).place,'indigo')
 const p=postgame(78)
 for(let i=0;i<4;i++)clear(p,'eevee'+i,story)
 assert.match(track(p,null,133).text,/repeatable study here in Pallet Town.*two wild habitats/)
 visit(p,'viridian')
 assert.match(track(p,null,133).text,/repeatable study in Pallet Town.*two wild habitats/)
 visit(p,'pallet')
 const report=place=>{
  visit(p,place)
  const q=prepareExpedition(p)
  revealExpedition(p,q)
  clearBattle(p,{expedition:expedition(p)})
 }
 assert.ok(beginStudy(p))
 assert.match(track(p,null,133).text,/two (different )?habitats/i)
 report('r1')
 assert.match(track(p,null,133).text,/one more.*habitat/i)
 report('r1')
 assert.match(track(p,null,133).text,/one more.*habitat/i)
 report('forest')
 assert.match(track(p,null,133).text,/Return to Pallet Town/)
 visit(p,'pallet')
 assert.match(track(p,null,133).text,/Pallet Town.*(collect|claim|meet)|(?:collect|claim|meet).*Pallet Town/i)
 assert.doesNotMatch(track(p,null,133).text,/two wild habitats/)
 assert.match(track({...p,box:Array(collectionLimit).fill(p.box[0])},null,133).text,/PC Storage/)
 verify(p)
 assert.ok(claimStudy(p))
 assert.equal(p.box.at(-1).id,133)
 assert.ok(!claimStudy(p))
 assert.match(track(p,null,133).text,/two wild habitats/)
})

test('A field helper suggested by Oak actually gets the player past the lock',()=>{
 const c=viridian(1)
 clear(c,'warden',story)
 const stop=adviceFor(c,'Legendary',{id:145})
 assert.equal(stop.place,'cerulean')
 assert.match(stop.text,/Find a partner for Surf.*Psyduck/)
 const i=helper(c,54)
 c.order=c.order.filter(x=>x!==i)
 const ok=adviceFor(c,'Legendary',{id:145})
 assert.equal(ok.q.place,'plant')
 assert.doesNotMatch(ok.text,/Find a partner|Unlock Surf/)
})

test('Struggle is identified as a temporary attack with recoil, including when no other attack is usable',()=>{
 const {b,u,v}=field({team:[25],enemy:[16]})
 u.moves=['Thunderbolt'];u.disabled={name:'Thunderbolt',turns:1}
 const before=u.hp,c=viridian(25),info=adviceFor(c,'Moves',{b})
 const move=actions(u,b)[0]
 assert.equal(move.effect,'struggle')
 assert.equal(info.preview.move,move.name)
 assert.match(info.text,/Struggle.*recoil/)
 assert.ok(act(b,move,info.preview.aim))
 assert.ok(u.hp<before&&v.hp<v.max)
 assert.deepEqual(u.moves,['Thunderbolt'])
 assert.equal(species[25].name,'Pikachu')
})
