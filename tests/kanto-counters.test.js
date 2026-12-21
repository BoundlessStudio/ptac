import test from 'node:test'
import assert from 'node:assert/strict'
import {fieldParty,postgame,withParty} from './kanto-fixtures.mjs'
import {clear,verify,visit,viridian,eight} from './kanto-path.mjs'
import {catalogByKey,contextOf} from '../src/story.js'
import {encounter,register} from '../src/campaign.js'
import {createMon,getLearn} from '../src/roster.js'
import {counterOption,rematchTip} from '../src/matchup-ui.js'
import {locationsFor} from '../src/kanto/atlas.js'
import {partyCounter,oakResponse} from '../src/kanto/counters.js'
import {trailTo} from '../src/kanto/travel.js'

test('Each Gym offers a real, reachable species after a loss if the party has no type counter. No clues or RNG spent',()=>{
 for(let i=0;i<8;i++){
  const c=i===7?withParty(postgame(44),[20,18],55):fieldParty(42,[19,16],9)
  const rematch=i===7
  clear(c,(rematch?'mentor':'coach')+i)
  const q=catalogByKey[(rematch?'rematch':'gym')+i]
  visit(c,q.place)
  const b=encounter(c,contextOf(q))
  // Even a party with no ready partners in the PC should have a way forward.
  for(const m of c.box)m.condition=0
  const before=structuredClone(c)
  const option=counterOption(c,b)
  assert.ok(option?.id,q.title)
  const p=locationsFor(option.id).find(p=>p.name===option.where)
  assert.ok(p&&!trailTo(c,p.id).blocked)
  assert.ok(getLearn({id:option.id,level:5}).includes(option.move))
  assert.match(rematchTip(c,b),/Pokédex/)
  assert.deepEqual(c,before)
  c.order.push(c.box.length)
  c.box.push(createMon(option.id,5))
  assert.equal(counterOption(c,b),undefined)
  assert.equal(partyCounter(c,b,[]),undefined)
  b.gym=false
  assert.equal(counterOption(c,b),undefined)
 }
})
test('A new counter in storage is offered by exact index and checks incoming moves. Weaknesses matter as well as attack type',()=>{
 const c=fieldParty(481,[4,19,16],10)
 clear(c,'coach1')
 visit(c,'cerulean')
 const b=encounter(c,contextOf(catalogByKey.gym1))
 assert.equal(counterOption(c,b).id,100)
 const first=c.box.length
 c.box.push(createMon(125,10),createMon(125,10))
 register(c,125)
 c.box[first].condition=0
 const option=counterOption(c,b)
 assert.equal(option.index,first+1)
 assert.equal(option.m,c.box[first+1])
 assert.match(rematchTip(c,b),/PC · Electabuzz/)
 verify(c)
 c.box[first].condition=1
 assert.equal(counterOption(c,b).index,first)
 c.order.push(first)
 assert.equal(counterOption(c,b),undefined)
 assert.doesNotMatch(rematchTip(c,b),/findCounter/)
})
test('Nidoking can threaten Misty yet is exposed to her counterattack. No underleveled or exposed PC suggestion',()=>{
 const c=withParty(postgame(51),[34,31,6],55)
 clear(c,'mentor1')
 visit(c,'cerulean')
 const b=encounter(c,contextOf(catalogByKey.rematch1))
 for(const m of c.box)if(!c.order.includes(c.box.indexOf(m)))m.level=5
 c.box[c.order[0]].moves=['Thunder Punch','Dig','Tackle','Earthquake']
 const opt=counterOption(c,b)
 assert.equal(opt.risk,'Water')
 assert.equal(opt.id,100)
 assert.match(rematchTip(c,b),/Nidoking is weak to Water/)
 c.box.push(createMon(125,5))
 assert.equal(counterOption(c,b).id,100)
 c.box.push(createMon(125,55),createMon(125,54))
 assert.equal(counterOption(c,b).index,c.box.length-2)
})

test('An early rival loss can lead to a reachable type counter, including when the starter is in the PC',()=>{
 for(const [first,id,move] of [[1,95,'Rock Throw'],[4,100,'Thunderbolt'],[7,21,'Peck'],[25,95,'Rock Smash']]){
  const c=withParty(viridian(first),first===25?[19,19]:[19,20],8)
  visit(c,'r22')
  const b=encounter(c,contextOf(catalogByKey.west))
  if(first===25){
   // A healthy Pikachu in storage already answers Pidgey.
   assert.equal(counterOption(c,b)?.index,0)
   c.box[0].condition=0
  }
  const option=counterOption(c,b)
  assert.equal(option?.id,id)
  assert.equal(option.move,move)
  assert.ok(locationsFor(id).some(p=>p.id===option.place))
  assert.ok(!trailTo(c,option.place).blocked)
  assert.ok(getLearn({id,level:5}).includes(move))
  assert.match(rematchTip(c,b),/findCounter/)
  for(const change of [{mode:'Request'},{place:'r1'},{objective:'boss'}]){
   assert.equal(counterOption(c,{...b,...change}),undefined)
  }
  const index=c.box.length
  c.box.push(createMon(id,8))
  register(c,id)
  assert.equal(counterOption(c,b)?.index,index)
  c.order.push(index)
  assert.equal(counterOption(c,b),undefined)
  verify(c)
 }
})

test('Victory Road reads the rival’s reserve, not just the leads, for all four starters',()=>{
 for(const [first,team,foe,count,target,place,move] of [
  [1,[38,103,3,71,71,45],'Charizard',5,100,'r5','Thunderbolt'],
  [4,[38,59,78,126,4,5],'Blastoise',6,100,'r5','Thunderbolt'],
  [7,[7,8,9,54,60,55],'Venusaur',6,37,'celadon','Ember'],
  [25,[7,8,9,54,60,55],'Jolteon',6,88,'r14','Mud Shot']
 ]){
  const c=withParty(viridian(first,123),team,46)
  const b=encounter(c,contextOf(catalogByKey.summit))
  const before=structuredClone([c,b])
  const option=counterOption(c,b)
  assert.ok(option?.foe,'Missing a reachable counter for '+foe+' on Victory Road')
  assert.equal(option.foe.name,foe)
  assert.ok(option.foe.index>=b.fieldLimit)
  assert.equal(option.exposed,count)
  assert.equal(option.id,target)
  assert.equal(option.place,place)
  assert.equal(option.move,move)
  assert.ok(locationsFor(target).some(p=>p.id===place))
  assert.ok(!trailTo(c,place).blocked)
  assert.ok(getLearn({id:target,level:5}).includes(move))
  const advice=rematchTip(c,b)
  assert.ok(advice.includes(foe+' can hit '+count+' of your 6'))
  assert.ok(advice.includes('Keep it in reserve for '+foe))
  assert.match(advice,target===100?/Voltorb on Route 5/:target===88?/Grimer on Route 14/:/Vulpix in Celadon City/)
  assert.deepEqual([c,b],before)
  for(const change of [{mode:'League'},{mode:'Practice'},{id:0},{place:'r23'},{objective:'boss'},{fieldLimit:6}]){
   assert.equal(counterOption(c,{...b,...change}),undefined)
  }
 }
})

test('Victory Road prefers the right PC partner, skips fainted and underleveled copies and respects the equipped moves',()=>{
 const c=withParty(viridian(1,391),[38,103,3,71,71,45],46)
 const b=encounter(c,contextOf(catalogByKey.summit))
 const first=c.box.length
 c.box.push(createMon(125,46),createMon(125,5),createMon(125,46),createMon(125,46))
 c.box[first].condition=0
 c.box[first+2].moves=['Low Sweep','Metal Sound','Quick Attack','Thunder Wave']
 const pick=counterOption(c,b)
 assert.equal(pick.index,first+3)
 assert.equal(pick.m,c.box[first+3])
 assert.ok(pick.m.moves.includes(pick.move))
 assert.match(rematchTip(c,b),/PC · Electabuzz/)
 c.order[1]=pick.index
 assert.equal(partyCounter(c,b,[pick.foe]),undefined)
 assert.equal(counterOption(c,b)?.foe.name,'Arcanine')
 assert.match(rematchTip(c,b),/Psyduck in Cerulean City/)
 const original=c.order[2]
 c.order[2]=c.box.length
 c.box.push(createMon(55,46))
 assert.doesNotMatch(rematchTip(c,b),/findCounter/)
 c.order[2]=original
 c.box.pop()
 // Magnemite has a super-effective attack but is weak to Fire.
 const unsafe=createMon(81,46)
 assert.ok(unsafe.moves.includes('Thunder')||unsafe.moves.includes('Thunderbolt'))
 c.box.push(unsafe)
 const reserve=[pick.foe]
 c.order[1]=first+2
 c.box[pick.index].condition=0
 assert.equal(partyCounter(c,b,reserve).id,100)
 // Do not assume that a Fire-type necessarily has a Fire move ready.
 const harmless={...pick.foe,moves:['Growl','Tailwind','Dragon Dance','Swords Dance']}
 assert.equal(partyCounter(c,b,[harmless]),undefined)
 assert.equal(partyCounter(c,b,[]),undefined)
 // Do not send a trainer out to find a duplicate of a partner they
 // already carry. Three level-five partners still need training.
 const loaded=withParty(viridian(),[3,71,45],46)
 for(const id of [100,54,37]){
  loaded.order.push(loaded.box.length)
  loaded.box.push(createMon(id,5))
 }
 assert.equal(partyCounter(loaded,b,reserve),undefined)
 assert.doesNotMatch(rematchTip(loaded,b),/findCounter/)
 c.order=c.order.slice(2,3)
 assert.equal(partyCounter(c,b,reserve),undefined)
})

import {compareTypes} from '../src/matchups.js'
import {enterLeague,leagueContext,leaveLeague} from '../src/kanto/league.js'
import {availablePool} from '../src/kanto/populations.js'

test('Indigo losses recommend a partner who can hit a named opponent safely on the next entry',()=>{
 const c=withParty(postgame(143),[3,18,71,62,53,89],55)
 visit(c,'indigo')
 for(const [i,m] of c.box.entries())if(!c.order.includes(i))m.condition=0
 for(let n=0;n<5;n++){
  assert.ok(enterLeague(c))
  c.league.n=n
  const b=encounter(c,leagueContext(c))
  assert.equal(counterOption(c,b),undefined,'Locked run')
  assert.ok(leaveLeague(c))
  const before=structuredClone(c),tip=counterOption(c,b)
  assert.ok(tip?.id,b.label)
  const target=locationsFor(tip.id).find(p=>p.id===tip.place)
  assert.ok(target&&availablePool(c,target).includes(tip.id))
  assert.ok(!trailTo(c,tip.place).blocked)
  const level=Math.max(...b.units.filter(u=>u.side).map(u=>u.level))-6
  for(const {foe,move} of tip.hits){
   assert.ok(getLearn({id:tip.id,level}).includes(move))
   const pair=compareTypes({id:tip.id,moves:[move]},foe)
   assert.ok(pair.out.mult>1&&!(pair.back?.mult>1))
  }
  const text=rematchTip(c,b)
  assert.ok(text.includes(tip.where)&&text.includes(tip.move)&&text.includes(tip.hits[0].foe.name))
  assert.deepEqual(c,before)
 }
})
test('League guidance distinguishes duplicate PC entries and keeps full coverage and unusable partners out',()=>{
 const c=withParty(postgame(911),[3,71],55)
 visit(c,'indigo')
 for(const [i,m] of c.box.entries())if(!c.order.includes(i))m.condition=0
 const b={mode:'League',place:'indigo'},foe=createMon(6,55)
 foe.moves=['Flamethrower','Fly']
 const m=createMon(101,55),first=c.box.length
 c.box.push({...m,condition:0},{...m,level:5},{...m,moves:['Growl']},m,structuredClone(m))
 const option=partyCounter(c,b,[foe])
 assert.equal(option.index,first+3)
 assert.equal(option.m,m)
 assert.ok(m.moves.includes(option.move))
 assert.equal(partyCounter(c,b,[]),undefined)
 c.order=[first+3,first+4]
 assert.equal(partyCounter(c,b,[foe]),undefined)
 assert.doesNotMatch(rematchTip(c,b),/findCounter/)
})

// Match the team that entered the Championship on the Firefox Expert run.
// Three bugs tied for first on types alone. A weak Nip was winning by
// habitat order even with Thunder and Abyss available at the Power Plant.
test('League advice compares real attack power for a type gap, shows both targets and distinguishes PC builds',()=>{
 const c=withParty(eight(fieldParty(67),{check:false}),[119,70,90,18,3,130],53)
 visit(c,'indigo')
 // Use the same six legal starting sets from the public Pokédex.
 for(const index of c.order)assert.ok(c.box[index].moves.every(k=>getLearn(c.box[index]).includes(k)))
 c.box.forEach((m,i)=>{if(!c.order.includes(i))m.condition=0})
 assert.ok(enterLeague(c))
 c.league.n=4
 const b=encounter(c,leagueContext(c),'Expert')
 assert.ok(leaveLeague(c))
 const land=counterOption(c,b)
 assert.equal(land.id,81)
 assert.equal(land.move,'Thunder')
 assert.deepEqual(land.hits.map(h=>h.foe.id),[130,18])
 assert.match(rematchTip(c,b),/Thunder.+Gyarados.+Pidgeot/)
 // Without Surf there is no way into the Power Plant. Help the
 // warden first, then compare the same six with the larger pool.
 clear(c,'warden',{check:false})
 visit(c,'indigo')
 const before=structuredClone(c)
 const option=counterOption(c,b)
 assert.equal(option.id,82)
 assert.equal(option.place,'plant')
 assert.equal(option.move,'Thunder')
 assert.deepEqual(option.hits.map(h=>h.foe.id),[130,18])
 assert.match(rematchTip(c,b),/Thunder.+Gyarados.+Pidgeot/)
 assert.deepEqual(c,before)
 const mon=createMon(82,51)
 mon.moves=['Thunder','Flash Cannon']
 const first=c.box.length
 c.box.push(mon,{...mon,level:55,held:'Wise Glasses'})
 assert.equal(counterOption(c,b).index,first+1)
 c.box[first+1].condition=0
 assert.equal(counterOption(c,b).index,first)
})

test('Misty’s seventh Badge challenge needs a safe answer to each lead. One partner with two favorable matchups leaves a gap',()=>{
 const c=fieldParty(42,[76,80,20,108,9,51],40)
 for(const gym of [5,0,3,4,2,6])for(const prefix of ['coach','gym'])clear(c,prefix+gym,{check:false})
 clear(c,'coach1')
 const b=encounter(c,contextOf(catalogByKey.gym1),'Expert')
 const party=c.order.map(i=>c.box[i])
 const sets=[
  ['Thunder Punch','Rock Smash','Mud Shot','Earthquake'],['Rest','Rock Smash','Mud Shot','Future Sight'],
  ['Pursuit','Quick Attack','Rock Smash','Tail Whip'],['Rock Smash','Helping Hand','Quick Attack','Lick'],
  ['Water Gun','Dark Pulse','Life Dew','Aura Sphere'],['Night Slash','Dig','Brick Break','Rock Slide']
 ]
 for(const [i,m] of party.entries())m.moves=sets[i]
 const foes=b.units.filter(u=>u.side)
 assert.deepEqual(foes.slice(0,b.fieldLimit).map(v=>v.id),[55,62,87])
 const loss={...b,end:'loss',report:[{},{last:{user:foes[0].uid,target:b.units[0].uid,hp:35,move:'Water Pulse'}}]}
 assert.match(oakResponse(c,loss),/Each opposing lead can hit Golem for 4× damage/)
 const lead=withParty(structuredClone(c),[80,76],40)
 const slowbro=lead.box[lead.order[0]]
 slowbro.moves=['Water Pulse','Rest','Tackle','Psybeam']
 assert.match(oakResponse(lead,loss),/Keep Slowbro up front/)
 lead.order.reverse()
 assert.match(oakResponse(lead,loss),/Keep Slowbro up front/)
 assert.match(oakResponse(lead,{...loss,fieldLimit:1}),/Try leading with Slowbro/)
 lead.order.reverse()
 slowbro.nickname='Lake'
 const single={...loss,fieldLimit:1}
 assert.match(oakResponse(lead,single),/Keep Lake up front.+Their lead can hit Golem/)
 lead.order.pop()
 assert.doesNotMatch(oakResponse(lead,loss),/4×/)
 const before=structuredClone(c)
 const hint=counterOption(c,b)
 assert.equal(hint.id,100)
 assert.equal(hint.move,'Thunderbolt')
 assert.deepEqual(c,before)
 // A PC choice should fix the gap. Avoid repeating the two matchups
 // already won by Slowbro. A PC ally may have a different move for each.
 const index=c.box.length
 const ally=createMon(125,40)
 ally.moves=['Thunder Punch','Light Screen','Thunderbolt','Swift']
 c.box.push(ally)
 assert.equal(counterOption(c,b)?.index,index)
 c.order[0]=index
 assert.equal(counterOption(c,b),undefined)
})

test('Returning to Route 22 late, every starter, difficulty and reachable Badge tier gets advice based on actual opposing leads',()=>{
 for(const first of [1,4,7,25]){
  const c=withParty(viridian(first),[19,19],8)
  // The eighth Badge requires winning this battle first.
  for(let n=0;n<=7;n++){
   if(n)for(const prefix of ['coach','gym'])clear(c,prefix+(n-1))
   visit(c,'r22')
   c.box[0].condition=0
   for(const difficulty of ['Relaxed','Standard','Expert']){
    const b=encounter(c,contextOf(catalogByKey.west),difficulty)
    const before=structuredClone([c,b])
    const leads=b.units.filter(v=>v.side&&v.index<b.fieldLimit)
    const option=counterOption(c,b)
    assert.ok(option?.id,[first,n,difficulty].join('/'))
    const {id,place,move}=option
    assert.ok(locationsFor(id).some(p=>p.id===place)&&!trailTo(c,place).blocked)
    assert.ok(getLearn({id,level:5}).includes(move))
    const pairs=leads.map(v=>compareTypes({id,level:5,moves:[move]},v))
    assert.ok(pairs.some(p=>p.out?.mult>1))
    assert.ok(!pairs.some(p=>p.back?.mult>1))
    assert.match(rematchTip(c,b),/findCounter/)
    assert.deepEqual([c,b],before)
   }
  }
 }
})

test('A Ground move is useful against Jolteon only on a partner that can handle its actual coverage',()=>{
 const c=withParty(viridian(25,123),[7,8,9,54,60,55],46)
 const b=encounter(c,contextOf(catalogByKey.summit))
 const foe=b.units.find(v=>v.id===135&&v.side)
 assert.ok(foe.moves.includes('Trailblaze'))
 const ground=createMon(50,46)
 c.box.push(ground)
 assert.equal(compareTypes(ground,foe).back.mult,2)
 const pick=counterOption(c,b)
 assert.equal(pick.id,88)
 assert.equal(pick.foe.name,'Jolteon')
 assert.ok(compareTypes({id:88,moves:[pick.move]},foe).back.mult<=1)
 foe.moves=['Thunder Shock','Thunderbolt','Quick Attack']
 assert.equal(counterOption(c,b).m,ground)
})

test('A replay of the Pikachu team matchup • Pidgeot resists Trailblaze but Jolteon still has Thunderbolt',()=>{
 const c=withParty(viridian(25,123),[61,18,51,20,25],46)
 const b=encounter(c,contextOf(catalogByKey.summit))
 const foe=b.units.find(v=>v.side&&v.id===135)
 assert.ok(foe.index>=b.fieldLimit)
 assert.ok(['Trailblaze','Thunderbolt'].every(k=>foe.moves.includes(k)))
 b.report=[{},{last:{user:foe.uid,target:b.units[0].uid,move:'Trailblaze',hp:39}}]
 b.end='loss'
 const before=structuredClone([b,c])
 const text=oakResponse(c,b)
 assert.match(text,/Jolteon used Trailblaze for 39 HP. Pidgeot resists it./)
 assert.match(text,/Thunderbolt/)
 assert.doesNotMatch(text,/leading|up front/)
 assert.deepEqual([b,c],before)
 // Even a safe resistance to an opponent in reserve is a reason to keep
 // the answer ready. That opponent cannot take the opening turn.
 foe.moves=['Quick Attack','Trailblaze']
 assert.match(oakResponse(c,b),/Pidgeot.+Jolteon/)
 assert.doesNotMatch(oakResponse(c,b),/leading|up front|Thunderbolt/)
 const switchIn=createMon(88,46)
 assert.ok(switchIn.moves.includes('Mud Shot'))
 c.order.push(c.box.length)
 c.box.push(switchIn)
 foe.moves=['Quick Attack','Trailblaze','Thunderbolt']
 assert.match(oakResponse(c,b),/Grimer.+Mud Shot/)
 switchIn.condition=0
 assert.doesNotMatch(oakResponse(c,b),/Grimer/)
})

test('A lead recommendation must also be safe against the other opposing leads',()=>{
 const c=withParty(viridian(25),[61,18,51,20,25],12)
 const b=encounter(c,contextOf(catalogByKey.west))
 const [bird,rival]=b.units.filter(v=>v.side)
 bird.moves=['Quick Attack','Steel Wing']
 rival.moves=['Trailblaze','Quick Attack']
 b.report=[{},{best:{user:rival.uid,target:b.units[0].uid,move:'Trailblaze',hp:23}}]
 b.end='loss'
 assert.equal(b.fieldLimit,2)
 assert.match(oakResponse(c,b),/Keep Pidgeot up front/)
 const bench={...c,order:[c.order[0],c.order[2],c.order[1],...c.order.slice(3)]}
 assert.match(oakResponse(bench,b),/Try leading with Pidgeot/)
 bird.moves=['Rock Throw','Quick Attack']
 assert.match(oakResponse(c,b),/Rock Throw/)
 assert.doesNotMatch(oakResponse(c,b),/leading|up front/)
})

test('Across 151 attackers and 151 defenders, no lead instruction exposes a partner to an equipped super effective hit',()=>{
 let pairs=0,danger=0,leads=0
 const partners=Array.from({length:151},(_,i)=>createMon(i+1,46))
 for(const attacker of partners){
  const foe={...attacker,uid:1,index:0,name:'Foe',side:1}
  const b={units:[foe],fieldLimit:2,end:'loss'}
  for(const partner of partners){
   const c={order:[0],box:[partner]}
   const pair=compareTypes(partner,foe)
   if(!pair.back)continue
   b.report=[{},{last:{user:foe.uid,move:pair.back.move.name,hp:10}}]
   const advice=oakResponse(c,b)
   assert.ok(advice.includes(pair.back.move.name))
   if(pair.back.mult>1){
    danger++
    assert.doesNotMatch(advice,/leading|up front/)
   }
   if(advice.includes('up front'))leads++
   pairs++
  }
 }
 assert.ok(pairs>20000&&danger>2000&&leads>500,JSON.stringify({pairs,danger,leads}))
})
