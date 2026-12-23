// Cross-check the words a player sees against the same attack on the field.
// No snapshots of whole paragraphs. A description can be edited without
// changing the independent numbers and outcomes it promises.
import test from 'node:test'
import assert from 'node:assert/strict'
import {field,plainFight} from './combat-fixture.mjs'
import {act,actions,area,forecast,where,range,validTarget,projectStart,projectImpact,exposure,waitGain,actionRestriction} from '../src/combat.js'
import {battleStat} from '../src/battle-stats.js'
import {moves,gear,typeItems,fieldGear,moveInfo} from '../src/rules.js'
import {abilityOf,passives} from '../src/abilities.js'
import {createMon,derive,getLearn,species} from '../src/roster.js'
import {guideText} from '../src/battle-moves.js'
import {moveNote,reviewMoves} from '../src/move-guide.js'
import {explain} from '../src/terms.js'
import {inactiveGear,stone} from '../src/bag.js'
import {helpContent} from '../src/ui.js'
import {conditionDetails} from '../src/status-ui.js'
import {switchFixture} from './switch-repro.mjs'
import {reviewSwitch} from '../src/switch.js'

const text=html=>html.replace(/<span class="term"[^>]*>([^<]+)<\/span>/g,'$1').replace(/<[^>]+>/g,' ').replace(/&amp;/g,'&').replace(/\s+/g,' ').trim()
const ledger=(b,u,m)=>text(guideText(b,u,m))
const malformed=/undefined|NaN|null\b|\$\{|\[object Object\]|\.\.| \.|!!|\?\.|[ \t]{2,}/
const checked=(s,id)=>{
 assert.ok(s.trim().length>=4,id)
 assert.doesNotMatch(s,malformed,id+' · '+s)
}
const hit=(b,u,v,m)=>{
 const hp=v.hp,expect=forecast(b,u,m,v)
 assert.ok(act(b,m,v.i),m.name)
 assert.equal(hp-v.hp,expect.power,m.name)
 return expect
}

test('Every move, in a real learner’s battle and move comparison, states its present cost, category, reach, exceptions and timing',()=>{
 const learners=new Map()
 for(let i=1;i<=151;i++)for(const k of getLearn(createMon(i,55)))if(!learners.has(k))learners.set(k,i)
 assert.equal(Object.keys(moves).length,192)
 for(const [k,m] of Object.entries(moves)){
  const id=learners.get(k)
  assert.ok(id,k)
  const mon=createMon(id,55)
  mon.moves=[k]
  const {b,u}=field({team:[mon,7,4],level:55})
  const move=actions(u,b).find(x=>x.name===k)
  assert.ok(move,k)
  const before=structuredClone(b)
  const desc=moveInfo(move),read=ledger(b,u,move)
  checked(read,k)
  checked(desc,k)
  assert.ok(read.includes(move.c+' EP'),k)
  assert.ok(read.includes(desc)&&desc.includes(m.category),k)
  const n=range(b,u,move)
  assert.ok(read.includes(k==='Haze'?'Entire field':m.r?n+' tile'+(n===1?'':'s'):'Self'),k)
  const timing=m.delay?'Hits in '+m.delay+' ticks':m.recharge?'Recharge':'Instant'
  assert.ok(read.includes(timing),k)
  assert.equal(read.includes('skip next turn'),!!m.recharge,k)
  assert.equal(read.split('Stages stack from').length,/(until switched or reset|Clear .*stat stages|Clear the target’s boosts)/.test(desc)?2:1,k+' · '+read)
  assert.equal(/\b\d+ power/.test(desc),m.p>0&&k!=='Seismic Toss',k)
  if(m.p>0&&k!=='Seismic Toss')assert.ok(desc.includes(m.p+' power'),k)
  if(m.type==='Electric')assert.equal(/connected water/i.test(desc),m.p>0,k)
  if(m.shape!=='single'&&m.target==='tile')assert.ok(desc.includes('friendly fire'),k)
  if(m.afterHit)assert.ok(desc.includes('On hit · user'),k)
  if(m.p>0&&m.type==='Poison'&&k!=='Clear Smog')assert.match(read,/poison cloud/i,k)
  if(m.p>0&&m.type==='Ice')assert.match(read,/freeze water/i,k)
  const replacement=getLearn(mon).find(x=>x!==k)
  if(replacement){
   const old=structuredClone(mon)
   const review=text(reviewMoves(mon,replacement,0))
   assert.ok(review.includes(desc),k+' · '+review)
   assert.deepEqual(mon,old)
  }
  assert.deepEqual(b,before)
 }
})

test('Seismic Toss shows level damage in the guide, touch glossary and comparison. Stats, Black Belt, Expert Belt and Muscle Band do not change it',()=>{
 const m=moves['Seismic Toss']
 for(const level of [5,24,55])for(const held of ['Black Belt','Expert Belt','Muscle Band'])for(const type of ['Rock','Fairy','Ghost']){
  const {b,u,v}=plainFight({level,team:[68,7,4]})
  Object.assign(u,{held,moves:[m.name],types:['Fighting'],stages:{attack:6}})
  Object.assign(v,{types:[type],stages:{defense:-6}})
  const guide=ledger(b,u,m)
  assert.ok(guide.includes('Fixed damage · Lv. '+level))
  assert.ok(guide.includes(level+' HP'))
  assert.match(guide,/Ghost/)
  assert.doesNotMatch(guide,/Same type|Belt \+|vs Defense|Attack and Defense|\d+ power/)
  const mon=createMon(68,level)
  mon.moves=['Seismic Toss'];mon.held=held
  const card=reviewMoves(mon,'Protect',0)
  assert.match(card,/Fixed HP · uses level/)
  assert.doesNotMatch(card,/class="in-use"|Belt \+|Same type|vs Defense|Uses Attack and Defense/)
  assert.match(explain(moveInfo(m),m),/data-tip="Seismic Toss uses your level/)
  if(held==='Muscle Band')assert.match(inactiveGear(mon),/Seismic Toss/)
  assert.equal(hit(b,u,v,m).power,type==='Ghost'?0:level)
 }
})

test('Volt Switch can hit the user and allies before the reserve takes over. Dry banks isolate a teammate. Status moves never conduct',()=>{
 for(const water of [[],[47,49],[47,48,49]]){
  const {b,u,v,g}=plainFight({team:[25,19,7,4],fieldLimit:2,level:24})
  const reserve=b.units[2],m=moves['Volt Switch'],start=u.i
  u.moves=[m.name]
  for(const i of water)b.tiles[i].kind='water'
  const wet=water.length===3
  const guide=ledger(b,u,m)
  assert.match(guide,/switch if a reserve is ready/i)
  assert.match(guide,/connected water can hit allies/i)
  assert.match(guide,/teammates and you/)
  assert.doesNotMatch(ledger(b,u,moves['Thunder Wave']),/connected water/)
  for(const k of Object.values(moves).filter(x=>x.type==='Electric')){
   const inWater=area(b,u,k,where(b,v)).includes(where(b,g))
   assert.equal(inWater,wet&&k.p>0,k.name)
  }
  const expected=[u,v,g].map(a=>a.hp-(wet||a===v?forecast(b,u,m,a).power:0))
  assert.ok(act(b,m,v.i,reserve.uid))
  assert.deepEqual([u.hp,v.hp,g.hp],expected)
  assert.ok(u.reserve&&!reserve.reserve)
  assert.equal(reserve.i,start)
  assert.equal(reserve.hp,reserve.max)
 }
})

test('Expert Belt boosts the final damage of a super effective hit by 15% and never raises neutral, resisted or immune damage',()=>{
 assert.match(gear['Expert Belt'][0],/Super effective.*15% more damage/)
 for(const type of ['Water','Dragon','Normal','Ground']){
  const {b,u,v}=plainFight()
  const m=moves['Thunder Shock']
  u.moves=[m.name]
  v.types=[type]
  const plain=forecast(b,u,m,v)
  u.held='Expert Belt'
  const result=hit(b,u,v,m)
  assert.equal(!!result.gearBoost,type==='Water',type)
  if(type==='Water'){
   assert.ok(result.mult>1)
   assert.ok(Math.abs(result.power-plain.power*1.15)<=1)
  }else assert.equal(result.power,plain.power,type)
 }
})

test('All 18 elemental items give the advertised bonus on an actual hit. Hard Stone is held, never spent like an evolution stone',()=>{
 assert.equal(Object.keys(typeItems).length,18)
 assert.ok(stone('Moon Stone')&&stone('Linking Cord')&&!stone('Hard Stone'))
 for(const [item,type] of Object.entries(typeItems)){
  const {b,u,v}=plainFight()
  v.types=['Psychic']
  const m=Object.values(moves).find(x=>x.p>0&&x.type===type&&x.name!=='Seismic Toss'&&!x.delay&&!x.recharge&&validTarget(b,u,x,where(b,v)))
  assert.ok(m,item)
  assert.equal(stone(item),false,item)
  assert.ok(gear[item][0].includes(type+' attacks deal 15% more damage'),item)
  u.moves=[m.name]
  const plain=forecast(b,u,m,v)
  u.held=item
  assert.ok(ledger(b,u,m).includes(item+' +15%'),item)
  const result=hit(b,u,v,m)
  assert.equal(result.gearBoost,true,item)
  assert.ok(Math.abs(result.power-plain.power*1.15)<=1,item)
 }
})

test('47 ability entries match all 151 actual partners. Immune move reactions heal, charge, raise a stat or leave the target alone exactly as promised',()=>{
 const found=new Set()
 for(let i=1;i<=151;i++){
  const k=abilityOf[i]
  const {u}=field({team:[i,7,4]})
  assert.equal(species[i].passive,k)
  assert.equal(u.passive,k)
  found.add(k)
  checked(passives[k],k)
  assert.ok(passives[k].length<140,k)
 }
 assert.equal(found.size,47)
 assert.deepEqual(found,new Set(Object.keys(passives)))
 for(const [k,move,healing,word] of [
  ['Dry Skin','Water Gun',true,/Water moves heal ¼/],
  ['Water Absorb','Water Gun',true,/restore ¼/],
  ['Volt Absorb','Thunder Shock',true,/restore ¼/],
  ['Flash Fire','Ember',false,/50% until you switch/],
  ['Lightning Rod','Thunder Shock',false,/one Sp. Atk stage/],
  ['Levitate','Mud Shot',false,/Immune to Ground.*grounded/]
 ]){
  assert.match(passives[k],word)
  const {b,u,v}=plainFight()
  v.hp=80;v.passive=k;u.moves=[move]
  const m=moves[move]
  const expected=forecast(b,u,m,v)
  assert.equal(expected.reason,k,k)
  assert.equal(expected.power,0)
  assert.ok(act(b,m,v.i))
  assert.equal(v.hp,healing?80+v.max/4:80,k)
  assert.equal(!!v.flash,k==='Flash Fire')
  assert.equal(v.stages?.spAttack??0,k==='Lightning Rod'?1:0)
  if(k==='Levitate'){
   v.status.grounded=2
   assert.ok(forecast(b,u,m,v).power>0)
  }
 }
})

test('Held item glossary covers each campaign item and Tower loan. Stat bonuses match actual loadouts and evolution eligibility',()=>{
 assert.equal(Object.keys(gear).length,47)
 assert.equal(Object.keys(fieldGear).filter(k=>!stone(k)).length,41)
 for(const [k,[words]] of Object.entries(fieldGear)){
  checked(words,k)
  assert.ok(words.length<150,k)
 }
 for(let id=1;id<=151;id++){
  const mon=createMon(id,25),stats=derive(mon)
  for(const [held,stat,bonus] of [['Muscle Band','attack',10],['Wise Glasses','spAttack',10],['Choice Scarf','speed',50],['Eviolite','defense',50],['Eviolite','spDefense',50]]){
   const applied=held!=='Eviolite'||species[id].evolutions.length>0
   const result=derive({...mon,held})
   assert.ok(gear[held][0].includes('+'+bonus+'%'),held)
   assert.equal(result[stat],applied?Math.round(stats[stat]*(1+bonus/100)):stats[stat],held+id)
   assert.equal(result.steps,stats.steps,held)
  }
 }
 const mon=createMon(25,35)
 assert.match(gear['Assault Vest'][0],/Sp. Def \+50%.*only damaging.*status/)
 for(const moves of [['Thunderbolt'],['Thunderbolt','Thunder Wave']]){
  const held='Assault Vest',expected=moves.length===1
  const result=derive({...mon,held,moves})
  assert.equal(result.spDefense,Math.round(derive(mon).spDefense*(expected?1.5:1)))
  assert.equal(!!inactiveGear({...mon,held,moves}),!expected)
 }
})

test('Healing moves give their level bonus or fraction. Synthesis, Dry Skin and both directions of damage respect Utility Umbrella',()=>{
 for(const level of [5,25,55])for(const [k,amount] of [['Life Dew',13],['Recover',20],['Soft-Boiled',22]]){
  const {b,u}=plainFight({level})
  u.hp=12;u.moves=[k]
  const m=moves[k]
  const words=ledger(b,u,m)
  assert.ok(words.includes('Heal '+amount+' HP + your level'))
  assert.ok(words.includes('up to '+(level+amount)+' HP'))
  assert.equal(hit(b,u,u,m).power,-(level+amount))
 }
 assert.match(gear['Utility Umbrella'][0],/damage you deal or take.*Dry Skin and Synthesis/)
 for(const [weather,n] of [['Clear',160],['Sun',213],['Rain',80],['Thunder',80],['Snow',80],['Sandstorm',80]])for(const held of ['','Utility Umbrella']){
  const {b,u,v}=plainFight({weather})
  u.held=held;u.hp=80;u.moves=['Synthesis']
  const blocked=held&&['Sun','Rain'].includes(weather)
  const words=ledger(b,u,moves.Synthesis)
  assert.match(words,/½.*⅔.*¼.*Utility Umbrella/)
  assert.equal(hit(b,u,u,moves.Synthesis).power,blocked?160*-1:-n,weather)
  if(!['Sun','Rain'].includes(weather))continue
  u.passive='Dry Skin';u.hp=120;u.held=held
  assert.equal(projectStart(b,u).hp,held?120:weather==='Rain'?160:80)
  u.passive='Run Away'
  for(const [attacker,target] of [[u,v],[v,u]])for(const skill of ['Ember','Water Gun']){
   const m=moves[skill]
   const p=forecast(b,attacker,m,target)
   assert.equal(p.weather===1,!!held,skill+' · '+weather)
   if(held&&attacker===u)assert.doesNotMatch(ledger(b,u,m),/Sun [−+]|Rain [−+]/)
  }
 }
})

test('Pressure, Leftovers, contact abilities and weather Speed read correctly at turn boundaries',()=>{
 const {b,u,v}=plainFight()
 u.hp=70;u.energy=1;u.held='Leftovers'
 assert.match(gear.Leftovers[0],/1\/16.*start/)
 assert.equal(projectStart(b,u).hp,70+u.max/16)
 assert.match(passives.Pressure,/beside.*1 less EP/)
 const before=projectStart(b,u).energy
 assert.equal(waitGain(b,u),2)
 v.passive='Pressure'
 assert.equal(waitGain(b,u),1)
 assert.equal(projectStart(b,u).energy,before-1)
 for(const [k,sky] of [['Chlorophyll','Sun'],['Swift Swim','Rain']]){
  u.passive=k
  assert.match(passives[k],/35%/)
  assert.equal(battleStat(u,'speed',{weather:sky}),Math.round(u.speed*1.35))
  assert.equal(battleStat(u,'speed',{weather:'Clear'}),u.speed)
 }
 for(const [ability,state] of [['Static','paralysis'],['Poison Point','poison'],['Flame Body','burn'],['Cursed Body','disabled']]){
  for(const skill of ['Tackle','Ember']){
   const {b,u,v}=plainFight()
   v.passive=ability;u.moves=[skill]
   assert.match(passives[ability],/physical/)
   assert.ok(act(b,moves[skill],v.i))
   assert.equal(b.log.filter(line=>line.includes(ability)).length,Number(skill==='Tackle'))
   if(state==='disabled')assert.equal(!!actionRestriction(b,u,moves[skill]),skill==='Tackle')
   else assert.equal(u.status[state]||0,skill==='Tackle'?2:0)
  }
 }
})

test('Wing Attack records who poisoned the attacker before pushing Nidoqueen away',()=>{
 const {b,u,v,y}=field({team:[18,55,62],enemy:[31,51,53]})
 u.name='Nugget';u.moves=['Wing Attack'];y.i=70
 const before=structuredClone(b),m=moves['Wing Attack']
 assert.ok(projectImpact(b,u,m,where(b,v)))
 assert.deepEqual(b,before)
 assert.ok(act(b,m,v.i))
 assert.equal(v.i,50)
 assert.equal(u.status.poison,2)
 assert.equal(b.log[0],'Nidoqueen’s Poison Point poisoned Nugget for 2 turns.')
 assert.match(b.log[1],/Nidoqueen lost .* HP/)
})

test('Contact history skips prevented or unchanged effects and identifies offensive Poison Touch',()=>{
 for(const setup of [{held:'Lum Berry'},{passive:'Shield Dust'},{decoy:1},{types:['Poison']},{status:{toxic:3}},{status:{poison:4}}]){
  const {b,u,v}=plainFight()
  Object.assign(u,setup,{moves:['Tackle']})
  v.passive='Poison Point'
  assert.ok(act(b,moves.Tackle,v.i))
  assert.ok(!b.log.some(line=>line.includes('Poison Point')))
  if(setup.held)assert.match(b.log.join(' '),/Lum Berry · Prevented poison/)
 }
 for(const ability of ['Poison Point','Cursed Body']){
  const {b,u,v,w}=plainFight()
  u.moves=['Bulldoze'];w.i=59
  v.passive=w.passive=ability
  assert.ok(act(b,moves.Bulldoze,u.i))
  assert.ok(v.hp<v.max&&w.hp<w.max)
  assert.equal(b.log.filter(line=>line.includes(ability)).length,1)
 }
 const {b,u,v}=plainFight()
 u.passive='Poison Touch';u.moves=['Tackle']
 assert.ok(act(b,moves.Tackle,v.i))
 assert.equal(b.log[0],u.name+'’s Poison Touch poisoned '+v.name+' for 2 turns.')
})

test('Protection, status berries, floor hazards and healing gear match the labels under real damage',()=>{
 for(const item of ['Heavy-Duty Boots','Magic Guard','Levitate','']){
  const {b,u}=plainFight()
  const t=where(b,u)
  t.burn=2;t.cloud=3
  if(passives[item])u.passive=item
  else u.held=item
  if(item)assert.match(passives[item]||gear[item][0],/hazards|lava/)
  const view=exposure(b,u)
  assert.equal(!!view.scorch,!item)
  assert.equal(view.poison,!item)
 }
 for(const held of ['Shell Bell','Big Root','Metronome','']){
  const {b,u,v}=plainFight()
  const m=moves['Mega Drain']
  u.held=held;u.moves=[m.name];u.hp=10
  const {power}=hit(b,u,v,m)
  const heal=Math.ceil(power/2)
  assert.equal(u.hp,10+heal+(held==='Shell Bell'?Math.ceil(power/8):held==='Big Root'?Math.ceil(heal*.3):0),held)
  if(held==='Metronome'){
   assert.match(gear[held][0],/20%.*40%/)
   for(const count of [1,2,3]){
    u.repeat.count=count
    const next=forecast(b,u,m,v)
    assert.ok(Math.abs(next.power-power*(1+.2*Math.min(count,2)))<=1)
   }
  }
 }
 for(const [held,key] of [['Lum Berry','Thunder Wave'],['Focus Sash','Tackle'],['Sitrus Berry','Tackle'],['Leppa Berry','Tackle']]){
  const {b,u,v}=plainFight()
  const m=moves[key]
  u.moves=[key]
  assert.match(fieldGear[held][0],/Single use/)
  if(held==='Leppa Berry'){u.energy=m.c;u.held=held}
  else v.held=held
  if(held==='Focus Sash')v.hp=v.max=6
  if(held==='Sitrus Berry')v.hp=165
  const hp=v.hp,power=forecast(b,u,m,v).power
  assert.ok(act(b,m,v.i))
  if(held==='Lum Berry')assert.ok(!v.status.paralysis)
  if(held==='Focus Sash')assert.equal(v.hp,1)
  if(held==='Sitrus Berry')assert.equal(v.hp,hp-power+v.max/4)
  if(held==='Leppa Berry')assert.equal(u.energy,3)
  assert.ok(!v.held&&!u.held,held)
 }
})

test('Battle help separates controls from rules, explains protection and resets once per partner',()=>{
 assert.match(explain('adjacent'),/Diagonal tiles don’t count/)
 assert.match(explain('friendship'),/35.*10%.*Fixed damage stays the same/)
 const help=helpContent({key:k=>k}),guide=text(help)
 for(const term of [/drag to pan and pinch to zoom/i,/guests battle with you/i,/escort.*35%/i,/tile beside a blue beacon to halve/i,/won’t hit Ghost types/,/electric attacks can travel through connected water/i])assert.match(guide,term)
 assert.equal(help.match(/<h3>/g).length,help.match(/<h3><svg/g)?.length)
 const info=text(conditionDetails({status:{},stages:{attack:1,defense:-2}}))
 assert.match(info,/Attack \+1/)
 assert.match(info,/Defense −2/)
 assert.equal(info.split('Stages stack').length,2)
 assert.match(info,/Healing keeps them.*Baton Pass.*Haze resets everyone.*Clear Smog resets one.*direct hit/)
})
test('Replacement and ordinary switch forecasts distinguish a full-health Rest block from low EP',()=>{
 for(const forced of [true,false])for(const kind of ['ready','empty','blocked']){
  const {b}=switchFixture({ours:kind==='blocked'?'support':kind,forced}),v=b.units.find(m=>m.reserve&&!m.side)
  if(kind==='blocked')v.moves=['Rest']
  const before=structuredClone(b)
  let words
  reviewSwitch({b,page:forced?'replace':'switch',dialog:(id,title,html)=>{words=text(html)}},v.uid)
  assert.ok(words)
  assert.equal(words.includes('Low energy.'),kind==='empty')
  assert.equal(words.includes('Check Moves'),kind==='blocked')
  assert.deepEqual(b,before)
 }
})
