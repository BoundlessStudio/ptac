// Cross-check advice with the Pokémon and moves the player actually has.
import test from 'node:test'
import assert from 'node:assert/strict'
import {viridian,fresh,eight,champion,helper,clear,clearBattle,rocketRoute,verify,allContent,visit} from './kanto-path.mjs'
import {postgame,fieldSave} from './kanto-fixtures.mjs'
import {fieldCall} from '../src/kanto/milestones.js'
import {restoreSave} from '../src/saves.js'
import {field} from './combat-fixture.mjs'
import {callInfo,rememberCall} from '../src/community/contacts.js'
import {newBook} from '../src/community/records.js'
import {invitationLine} from '../src/community/conversation.js'
import {adviceFor} from '../src/kanto/advice.js'
import {liveCatchTip,outingTip} from '../src/kanto/catch-help.js'
import {enterLeague,leaveLeague,leagueContext,leagueLead} from '../src/kanto/league.js'
import {useMedicine} from '../src/kanto/care.js'
import {createMon,getLearn,ids,species} from '../src/roster.js'
import {moves,types} from '../src/rules.js'
import {habitatPlan,partnerSources} from '../src/kanto/sources.js'
import {trailTo} from '../src/kanto/travel.js'
import {acquisition} from '../src/collection-ui.js'
import {wildOpen} from '../src/kanto/populations.js'
import {teamNow} from '../src/community/team-call.js'
import {missionAt} from '../src/kanto/progress.js'
import {catalogByKey} from '../src/story.js'
import {effectiveness,active,validTarget,act,wait} from '../src/combat.js'
import {encounter} from '../src/campaign.js'
import {innateBlock} from '../src/conditions.js'
import {collectionLimit} from '../src/capacity.js'
import {helpContent} from '../src/ui.js'
import {pinTrail,trailSpeed} from '../src/trails.js'
import {readMoves} from '../src/move-reading.js'

const starters=[1,4,7,25],opts={check:false}
const bad=/\b(?:undefined|NaN|null|Sunbrook|Tamsin|Keepers|Saltglass|Worldheart|Redspire|River Lesson|Legends of the Wild|Crown|Commons)\b|\[object Object\]|[.]{2}(?![.])|\s(?:in Route \d+|in (?:Power Plant|Safari Zone)|on the Route|on Route the|in Sea Cottage|in Mt\. Moon|in the Pallet Town)\b|[ ]+[,.!?]|\s+1 Badges\b/i
const call=(c,id,b)=>callInfo(c,id,b?{b,actor:active(b)}:{})
const words=info=>[info.text,...info.questions.flat()].join(' ')
const follow=(c,id=0)=>call(c,id).questions.map(v=>v[1]).join(' ')
const track=(c,id)=>adviceFor(c,'Tracking',{id}).text

test('Each species gets a usable field guide in Viridian and after the Championship, including ability immunities',()=>{
 for(const first of starters)for(const c of [viridian(first),champion(viridian(first),opts)]){
  const before=structuredClone(c)
  for(const id of ids){
   const s=species[id]
   for(const topic of ['Tracking','Types','Evolution','Moves']){
    const {text}=adviceFor(c,topic,{id})
    assert.ok(text.length>10&&text.length<=550,text)
    assert.doesNotMatch(text,bad,text)
    if(topic==='Types'){
     const immune=types.filter(type=>!effectiveness({type,p:1},s))
     const part=text.split('. ').find(x=>x.includes('won’t hurt'))
     assert.equal(!!part,immune.length>0,text)
     for(const type of immune)assert.ok(part.includes(type),text)
     if(id===92)assert.match(text,/Normal, Fighting and Ground attacks won’t hurt Gastly/)
    }
    if(topic==='Evolution'&&!s.evolutions.length){
     assert.ok(text.includes(s.parent?'fully evolved':'doesn’t evolve'),text)
    }
    if(topic==='Tracking'&&[92,93,94].includes(id)&&(id===92||c.ending)){
     assert.match(text,/Ghost type. False Swipe won’t hit/)
     assert.doesNotMatch(text,/has False Swipe|teach .*False Swipe|can use False Swipe/)
    }
   }
  }
  assert.deepEqual(c,before)
 }
})

test('An equipped move, a free Reminder lesson, a borrowed move and no way to use it give distinct advice',()=>{
 for(const first of starters){
  const c=viridian(first),m=c.box[0]
  assert.ok(!m.moves.includes('False Swipe'))
  if(first===25){
   assert.doesNotMatch(track(c,16),/False Swipe|sleep/i)
   helper(c,4)
   c.order=[0]
   c.box[1].moves=['False Swipe']
   assert.doesNotMatch(track(c,16),/False Swipe/)
   c.order.push(1)
   assert.match(track(c,16),/Charmander has False Swipe ready/)
   c.box[1].condition=0
   assert.doesNotMatch(track(c,16),/False Swipe/)
  }else{
   assert.ok(getLearn(m).includes('False Swipe'))
   assert.match(track(c,16),/Move Reminder.*False Swipe.*free/)
   m.moves[0]='False Swipe'
   assert.match(track(c,16),/has False Swipe ready/)
   m.fieldAilments={sleep:2}
   assert.doesNotMatch(track(c,16),/False Swipe/)
  }
  c.bag={}
  assert.match(track(c,16),/out of balls/)
 }
 const c=viridian(25),m=createMon(12,35)
 m.moves=['Sleep Powder']
 for(const id of ids){
  const s=species[id]
  assert.equal(outingTip(c,s,[m]).includes('Sleep Powder'),!!effectiveness(moves['Sleep Powder'],s)&&!innateBlock(s,'sleep'),s.name)
 }
})

test('Catch advice is a safe, usable move right now or a real alternative. No borrowed bench moves, missed turns or hidden friendly fire',()=>{
 const c=viridian(25)
 let tries=0
 for(const id of ids){
  const {b,u,v}=field({team:[1],enemy:[id],level:20,wild:true,bag:{'Poké Ball':2}})
  u.moves=['Sleep Powder','False Swipe']
  const before=structuredClone(b),text=adviceFor(c,'Tracking',{id,b,actor:u}).text
  assert.deepEqual(b,before)
  const chosen=u.moves.find(k=>text.includes('can use '+k)||text.includes('can try '+k))
  if(!chosen)continue
  const row=readMoves(b,v.uid,false).rows.find(r=>r.m.name===chosen)
  assert.ok(row&&!row.risk&&!row.hit.ko&&!row.blocked&&row.m.c<=u.energy,text)
  assert.ok(validTarget(b,u,row.m,b.tiles[row.aim]))
  assert.ok(act(b,row.m,row.aim))
  assert.ok(v.hp>0)
  assert.ok(chosen==='Sleep Powder'?v.status.sleep||b.log.some(line=>/sleep|asleep/i.test(line)):v.hp<before.units[1].hp, text)
  tries++
 }
 assert.ok(tries>130)
 const setup=()=>field({team:[1,7,25],enemy:[92],wild:true,fieldLimit:2,bag:{'Poké Ball':2}})
 const {b,u,v}=setup()
 u.moves=['False Swipe','Sleep Powder']
 const tip=()=>liveCatchTip(b,u,v.id)
 assert.match(tip(),/won’t hit.*try Sleep Powder/)
 for(const change of [()=>u.energy=0,()=>v.i=87,()=>v.held='Lum Berry',()=>u.status.recharge=1,()=>b.replacement=2,
  ()=>b.bag={},()=>b.catchLimit=0,()=>v.status.sleep=2,()=>v.status.poison=1,()=>v.hp=1,()=>v.status.protect=1]){
  const old=structuredClone(b)
  change()
  assert.doesNotMatch(tip(),/can try|can use/,change.toString())
  Object.assign(b,old)
  Object.assign(u,old.units[0])
  Object.assign(v,old.units[3])
  b.units[0]=u;b.units[3]=v
 }
})

test('The rival knows the actual pair. A memory needs a real battle, and a saved call keeps its original answer',()=>{
 for(const [first,opp] of [[1,4],[4,7],[7,1],[25,133]]){
  const c=fresh(first)
  const start=call(c,1)
  assert.ok(start.text.includes(species[first].name)&&start.text.includes(species[opp].name))
  assert.doesNotMatch(words(start),/Who are you picking|see who you pick/)
  assert.match(words(start),/three different pockets/)
  const lab=encounter(structuredClone(c),{main:0})
  const [lead,rival]=[0,1].map(side=>lab.units.find(u=>u.side===side))
  assert.deepEqual([lead.id,rival.id],[first,opp])
  for(const info of [start,call(c,1,lab)]){
   assert.doesNotMatch(words(info),/Bring .*practice field|Want to try a friendly battle/)
   const plan=info.questions.find(([q])=>q==='What’s your plan?')?.[1]
   assert.ok(plan?.includes(lead.name+'’s '+lead.moves[0]))
   assert.ok(plan.includes(rival.name+' use '+rival.moves[0]))
  }
  for(const loss of [false,true]){
   const d=structuredClone(c)
   clear(d,'duel',{loss})
   assert.match(call(d,1).text,/match in Pallet/)
  }
  const skipped=viridian(first),book=newBook()
  const before=rememberCall(skipped,book,1)
  assert.doesNotMatch(words(before),/another try|rematch|again in Pallet/)
  const transcript=JSON.parse(JSON.stringify(book)).messages.find(m=>m.outgoing)
  assert.equal(transcript.text,before.text)
  clear(skipped,'west')
  assert.notEqual(rememberCall(skipped,book,1).text,before.text)
  assert.deepEqual(book.messages.find(m=>m.key===transcript.key),transcript)
 }
})

test('Joy and the rival distinguish a fainted team from an empty party, a sleeping Pokémon and healthy backups in the PC',()=>{
 const c=viridian(25)
 assert.match(follow(c,1),/catch another partner/)
 for(const id of [16,19,1,4,7])helper(c,id)
 for(const n of c.order.slice(1))c.box[n].condition=0
 assert.equal(c.order.length,6)
 assert.match(follow(c,1),/Pikachu.*last one standing.*Pokémon Center/)
 assert.doesNotMatch(words(call(c,1))+' '+words(call(c,2)),/catch another partner|healthy reserve|switch in/)
 assert.match(follow(c,2),/sleeping Pokémon.*knockout.*Revive/)
 assert.equal(useMedicine(c.box[1],c.bag,'Potion'),false)
 for(const m of c.box)m.condition=1
 const p=c.box[1]
 p.condition=.4
 p.fieldAilments={sleep:2}
 assert.match(follow(c,2),/Potion only restores HP.*Full Restore/)
 assert.ok(useMedicine(p,c.bag,'Potion'))
 assert.equal(p.fieldAilments.sleep,2)
 p.condition=1
 assert.doesNotMatch(call(c,2).text,/whole party is healthy/)
 assert.ok(useMedicine(p,c.bag,'Full Restore'))
 assert.match(call(c,2).text,/whole party is healthy/)
 c.order=[0]
 assert.match(follow(c,1),/bringing Pidgey from your PC/)
})

test('Joy reads the League team, its actual stock and the active field. The separate world party survives a loss or withdrawal',()=>{
 for(const defending of [false,true]){
  const c=defending?champion(viridian(25),opts):eight(viridian(25),opts)
  helper(c,16,42);helper(c,7,43);helper(c,4,44)
  c.bag['Full Restore']=3
  assert.ok(enterLeague(c))
  assert.ok(leagueLead(c,1))
  const {pack,squad}=c.league
  squad[0].condition=.15
  pack.Potion=0;pack['Full Restore']=2
  verify(c)
  for(const n of [2,1,0]){
   pack['Full Restore']=n
   const answer=call(c,2)
   assert.equal(answer.place,undefined)
   assert.match(answer.text,defending?/Pidgey.*League bag/:/Pidgey.*[Yy]our Bag/)
   assert.match(answer.text,[/no Potion or Full Restore/,/1 Full Restore left/,/2 Full Restores left/][n])
   assert.doesNotMatch(words(answer),/whole party is healthy|Center|Pikachu needs/)
   const detail=answer.questions.find(([q])=>q.includes('attention'))[1]
   assert.match(detail,/Pidgey has \d+ of \d+ HP/)
   assert.doesNotMatch(detail,/left in your (League bag|Bag)/)
   assert.match(detail,n?/bring it back to full HP/:/preview/)
   assert.equal(new Set(answer.questions.map(pair=>pair[1])).size,answer.questions.length)
  }
  pack.Revive=1;squad[0].condition=0
  assert.match(call(c,2).text,/Pidgey fainted.*1 Revive left/)
  assert.match(words(call(c,2)),/Revive will bring it back with \d+ HP/)
  squad[0].condition=1;pack.Potion=4
  const b=encounter(c,leagueContext(c))
  const actor=b.units.find(v=>!v.side&&!v.reserve)
  b.cur=actor.uid
  actor.hp-=8
  b.bag.Potion=1
  assert.match(call(c,2,b).text,defending?/1 Potion left in your League bag/:/1 Potion left in your Bag/)
  b.cur=b.units.find(v=>v.side).uid
  assert.doesNotMatch(call(c,2,b).text,/You have|whole party is healthy/)
  assert.match(call(c,2).text,/whole party is healthy/)
  if(defending)assert.ok(leaveLeague(c))
  else clearBattle(c,leagueContext(c),{loss:true})
  assert.doesNotMatch(words(call(c,2)),/League bag/)
  verify(c)
 }
})

test('Joy only offers live, legal switches. No stale reserve hint after a knockout or recharge',()=>{
 const c=viridian(7)
 const {b,u,g,v,observer}=field({team:[7,4,1],enemy:[133],fieldLimit:2})
 assert.equal(teamNow(c,{b}).reserve,observer)
 assert.match(words(call(c,2,b)),/switch in Bulbasaur/)
 for(const change of [()=>observer.hp=0,()=>u.status.recharge=1,()=>b.cur=v.uid,()=>b.replacement=g.uid]){
  change()
  assert.doesNotMatch(words(call(c,2,b)),/switch in Bulbasaur/)
  b.cur=u.uid;delete u.status.recharge;observer.hp=observer.max;delete b.replacement
 }
})

test('The eighth Badge changes the directions one step at a time, even with Brock last. Surge explains time rather than range',()=>{
 const c=viridian(25)
 for(const n of [6,5,4,3,2,1,0])for(const k of ['coach','gym'])clear(c,k+n,opts)
 for(const key of [...rocketRoute,'coach7','gym7'])clear(c,key,opts)
 for(const [key,re] of [['boulder',/Strength.*Fuchsia City/],['gate',/Route 23.*Hiker.*Victory Road/],['summit',/rival on Victory Road/]]){
  const text=follow(c)
  assert.match(text,re)
  assert.doesNotMatch(text,/five battles at Indigo/)
  clear(c,key,opts)
 }
 assert.match(follow(c),/five battles at Indigo/)
 const letter=invitationLine(c,missionAt(c,catalogByKey.mentor2),6)
 assert.match(letter,/Speed.*act sooner.*movement range stays the same/)
 assert.match(invitationLine(c,missionAt(c,catalogByKey.gym2),6),/Speed.*turn/)
 assert.doesNotMatch(letter,/how much ground/)
})

test('Oak changes his recording advice at eight Badges and counts real wins through the League and title defense',()=>{
 for(const defense of [false,true]){
  const c=defense?champion(viridian(7),opts):eight(viridian(4),opts)
  const record=()=>call(c,0).questions.find(([q])=>q.includes('record'))[1]
  assert.doesNotMatch(record(),/next Badge|more Badges/)
  assert.match(record(),defense?/Show missing only/:/become Champion/)
  assert.ok(enterLeague(c))
  for(let n=0;n<5;n++){
   const oak=call(c,0)
   const prep=oak.questions.find(([q])=>q.includes('get ready'))[1]
   assert.doesNotMatch(words(oak),/next Badge|more Badges|won 0 of/)
   assert.match(prep,n===0?/Five battles ahead/:n===4?/one battle left/:new RegExp('won '+n+' of 5'))
   assert.match(words(oak),/After the League, open a Pokémon’s Pokédex entry/)
   clearBattle(c,leagueContext(c),opts)
   verify(c)
  }
  assert.ok(!c.league)
  assert.match(record(),/Show missing only/)
 }
})

test('No Badge hint bypasses the actual route. A reachable habitat wins over a cave, crossing or road the player has yet to unlock',()=>{
 const c=viridian(25)
 for(const [id,pattern] of [[57,/Route 23.*8 Badges.*Mankey at Lv. 28/],[65,/after you become Champion.*Linking Cord/],[82,/Power Plant.*4 Badges.*Surf/],[26,/5 Badges.*Surf.*Safari Zone.*Thunder Stone/],[55,/Seafoam Islands.*4 Badges.*Surf/]]){
  assert.match(track(c,id),pattern)
 }
 for(const id of [57,68,78,112])assert.match(acquisition({c,home:true},id),/Wild encounters · 8 Badges/)
 assert.match(acquisition({c,home:true},65),/Wild encounters · Become Champion/)
 for(let badges=0;badges<=9;badges++){
  const p=badges===9?champion(viridian(25),opts):badges===8?eight(viridian(25),opts):c
  const original=structuredClone(p)
  for(const id of ids){
   const {wild,special}=partnerSources(p,id)
   const best=habitatPlan(p,id)
   if(!wild.length){assert.equal(best,null);continue}
   const legal=wild.filter(h=>!trailTo(p,h.id).blocked)
   if(legal.length)assert.ok(legal.includes(best.place),species[id].name+' · '+badges)
   const open=wildOpen(p,id)&&!!legal.length
   assert.equal(!best.access&&!best.when,open,species[id].name+' · '+badges)
   if(!special){
    const q=adviceFor(p,'Tracking',{id})
    assert.equal(q.place,best.place.id)
    assert.equal([q.intro,...q.notes.map(n=>n[2])].join(' '),q.text)
    if(q.teacher)assert.ok(!p.techniques.includes(catalogByKey[q.teacher].tech))
    if(best.access)assert.ok(q.text.includes(best.access),q.text)
    if(best.when)assert.ok(q.text.includes(best.when),q.text)
    if(!open)assert.doesNotMatch(q.text,/has False Swipe ready|already found one|Check the damage preview/)
   }
  }
  assert.deepEqual(p,original)
  if(badges<7)for(const stage of ['coach','gym'])clear(c,stage+badges,opts)
 }
 const p=viridian(25)
 helper(p,54)
 p.order=[0]
 p.techniques.push('swim')
 assert.doesNotMatch(track(p,26),/Unlock Surf/)
 assert.match(track(p,26),/5 Badges/)
 assert.match(track(p,55),/Strength/)
})

test('A closed path is not a completed Journal. Oak can also distinguish learning an attack from equipping it',()=>{
 const c=allContent(postgame(),opts)
 assert.match(adviceFor(c).text,/field journal is complete/)
 assert.match(adviceFor(c,'Legendary').text,/All five legendary Pokémon trust you/)
 c.side=c.side.filter(n=>n!==catalogByKey.intercept.n)
 c.place='viridian'
 c.techniques=c.techniques.filter(k=>k!=='swim')
 assert.equal(adviceFor(c).place,'plant')
 assert.match(adviceFor(c).text,/Power Plant.*Unlock Surf.*Safari Zone/)
 const p=viridian(1)
 p.box[0].moves=['Growl']
 const read=adviceFor(p,'Moves',{id:1}).text
 assert.match(read,/moves you have equipped can’t deal direct damage/)
 assert.ok(getLearn(p.box[0]).some(key=>moves[key].p>0&&read.includes('teach '+key+' for free')))
})

test('Oak checks Smack Down on the current target, including after saving. When it wears off, Ground immunity returns',()=>{
 for(const id of [92,93,6,16,41]){
  const {b,u,v}=field({team:[74],enemy:[id],level:55})
  u.moves=['Smack Down','Earthquake']
  v.status.guard=1
  const {c}=fieldSave(b)
  const tip=()=>adviceFor(c,'Types',{b,actor:u})
  const untouched=tip()
  assert.match(untouched.text,/Ground(?: and Ghost)? attacks won’t hurt/)
  assert.equal(effectiveness(moves.Earthquake,v),0)
  assert.ok(act(b,moves['Smack Down'],v.i))
  wait(b)
  assert.equal(active(b),u)
  assert.equal(v.status.grounded,1)
  assert.ok(effectiveness(moves.Earthquake,v)>0)
  const before=structuredClone(b),during=tip(),saved=restoreSave(JSON.parse(JSON.stringify(fieldSave(b))))
  assert.deepEqual(b,before)
  assert.match(during.text,/Smack Down, Ground attacks can hit/)
  assert.doesNotMatch(during.text,/Ground(?: and Ghost)? attacks won’t hurt/)
  assert.match(adviceFor(c,'Types',{b,id}).text,/Ground attacks can hit/)
  assert.equal(adviceFor(saved.c,'Types',{b:saved.b,actor:active(saved.b)}).text,during.text)
  const hit=saved.b.units.find(w=>w.uid===v.uid),hp=hit.hp
  if(id===92)assert.equal(during.preview.move,'Earthquake')
  assert.ok(act(saved.b,moves[during.preview.move],during.preview.aim))
  assert.equal(hp-hit.hp,during.preview.damage)
  wait(b);wait(b)
  assert.ok(!v.status.grounded)
  assert.equal(effectiveness(moves.Earthquake,v),0)
  assert.match(tip().text,/Ground(?: and Ghost)? attacks won’t hurt/)
 }
 const c=viridian(25)
 const solo=adviceFor(c,'Evolution',{id:132}).text
 assert.match(solo,/only move is Transform/)
 assert.doesNotMatch(solo,/adjust.*moves/)
})
test('Field care is recommended only when a Rescue call is usable. The owner and the location change the directions',()=>{
 for(const group of ['Rescue','League','Research']){
  const c=eight(viridian(25),{check:false,group})
  visit(c,'bill')
  const bill=callInfo(c,12).text
  assert.match(bill,{Research:/Research receiver.*one expedition/,Rescue:/Rescue line.*Field services/,League:/League.*Silph invitational/}[group])
  visit(c,'forest')
  assert.ok(!call(c,2).rescue)
  c.box[c.order[0]].condition=.32
  const first=call(c,2)
  assert.equal(first.rescue,group==='Rescue')
  assert.equal(first.text.includes('Call Rescue'),group==='Rescue')
  if(group==='Rescue'){
   assert.ok(fieldCall(c))
   assert.equal(call(c,2).rescue,false)
   c.box[c.order[0]].condition=.32
   assert.equal(call(c,2).rescue,false)
   assert.doesNotMatch(call(c,2).text,/Call Rescue/)
   assert.equal(fieldCall(c),false)
   c.day++
   assert.equal(call(c,2).rescue,true)
   visit(c,'viridian')
   assert.equal(call(c,2).rescue,false)
   assert.match(call(c,2).text,/Viridian City/)
  }
 }
})

test('Oak keeps unnamed encounters a mystery. Bill counts available spaces. Trail instructions match the remaining work',()=>{
 const start=viridian(25)
 const general=adviceFor(start,'Legendary')
 assert.match(general.text,/an unusual Pokémon/)
 assert.doesNotMatch(general.text,/Articuno|Moltres|Zapdos|Mew/)
 assert.match(adviceFor(start,'Legendary',{id:144}).text,/Articuno/)
 const c=eight(viridian(25),{...opts,group:'Research'})
 visit(c,'bill')
 const full={...c,box:Array(collectionLimit).fill(c.box[0])}
 assert.match(call(full,12).text,/PC is full.*Make room/)
 full.box.pop()
 assert.match(call(full,12).text,/room for 1 more Pokémon/)
 const ordinary=new RegExp('at least '+trailSpeed+' Speed.*Party stat')
 for(const [journey,phrase] of [[start,ordinary],[c,/Silph receiver finds both clues/]]){
  visit(journey,'r1')
  assert.ok(pinTrail(journey,16))
  assert.match(helpContent({c:journey,key:k=>k}),phrase)
  assert.match(track(journey,16),phrase)
  journey.clues={16:1}
  assert.match(track(journey,16),/One clue left/)
  assert.doesNotMatch(track(journey,16),phrase)
  journey.clues[16]=2
  assert.match(track(journey,16),/guarantee a sighting/)
 }
})
