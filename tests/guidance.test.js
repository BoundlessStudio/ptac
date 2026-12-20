import {fieldParty} from './kanto-fixtures.mjs'
import {battle} from '../src/combat.js'
import {party} from '../src/campaign.js'
import test from 'node:test'
import assert from 'node:assert/strict'
import {encounter,newCampaign} from '../src/campaign.js'
import {active,act,move,movement,unit,travelerGuard,beaconGuard,forecast,rescueApproach} from '../src/combat.js'
import {at,dist} from '../src/boards.js'
import {auto,plan} from '../src/ai.js'
import {moves} from '../src/rules.js'
import {preview,needsWarning} from '../src/planning.js'
import {customBattle,riverSetup} from '../src/challenges.js'
import {riverSteps,riverInsight} from '../src/lesson.js'
import {readMoves,comparisonLine,betterHit,recommendation,strongest,typeReading,supportArea} from '../src/move-reading.js'
import {protectiveLinks,roleOf,resultMark,arrangeResults} from '../src/field-cues.js'
import {stepReading} from '../src/step-guide.js'
import {battlefield} from './field-fixture.mjs'

function story(main){
 const c=fieldParty(483)
 const [objective,enemy,traveler,ally]=[
  ['defeat',[19,16,133]],['escort',[10,13,21,43],113],['guard',[23,27,56,52],undefined,58]
 ][main]
 return battle({team:party(c),objective,enemy,map:main,traveler,ally,weather:main===2?'Rain':'Clear',level:4+main,fieldLimit:2,wild:main===0,seed:483})
}
function step(b,i){
 const path=movement(b,active(b)).get(i)
 assert.ok(path)
 return stepReading(b,b.tiles[i],path)
}

test('The four move readings match what the player can aim. Switching the subject or previewing a stronger move spends nothing',()=>{
 const b=story(0),u=active(b)
 const from=structuredClone(b)
 const reading=readMoves(b)
 assert.equal(reading.rows.length,4)
 assert.equal(reading.v.name,'Eevee')
 assert.equal(reading.best.m.name,'Thunderbolt')
 assert.ok(reading.rows.some(r=>r.walk))
 const quick=reading.rows.find(e=>e.m.name==='Quick Attack')
 const better=betterHit(b,quick.m,quick.impact,reading.v.uid)
 assert.equal(better.aim,reading.best.aim)
 assert.equal(better.hit.delta,reading.best.hit.delta)
 assert.equal(betterHit(b,better.m,better.impact,reading.v.uid),undefined)
 for(const foe of reading.rivals){
  const options=readMoves(b,foe.uid)
  assert.equal(options.v.uid,foe.uid)
  for(const row of options.rows.filter(e=>e.hit)){
   const check=preview(b,u,row.m,b.tiles[row.aim],null,foe.uid)
   assert.deepEqual(row.hit,check.rows.find(r=>r.uid===foe.uid))
   assert.equal(row.risk,needsWarning(check))
  }
 }
 assert.deepEqual(b,from)
 assert.ok(act(b,better.m,better.aim))
 assert.equal(unit(b,reading.v.uid).hp,better.hit.hp)
})

test('Offensive type advice accounts for resistance, immunities and energy. Support moves do not display false type advantages',()=>{
 const {b,a,v,w}=battlefield({enemy:[1,27]})
 a.moves=['Thunderbolt','Thunder Wave','Quick Attack','Harden']
 let read=readMoves(b,v.uid)
 assert.match(comparisonLine(read,0),/Resisted ×0.5/)
 assert.doesNotMatch(comparisonLine(read,3),/Neutral|Immune|Super effective|Resisted/)
 read=readMoves(b,w.uid)
 assert.match(comparisonLine(read,0),/Immune/)
 assert.match(comparisonLine(read,1),/Immune/)
 assert.equal(typeReading(moves.Thunderbolt,2),'Super effective ×2')
 assert.equal(typeReading(moves['Thunder Wave'],1,{immune:true}),'Immune')
 a.energy=0
 read=readMoves(b,v.uid)
 assert.ok(read.rows[0].blocked)
 assert.equal(read.best,undefined)
})

test('A marked catch gets a safe False Swipe tip even if a different move hits harder. Other opponents still show damage tips',()=>{
 const {b,a,v,w}=battlefield({team:[4,16],enemy:[16,19],objective:'capture'})
 a.moves=['False Swipe','Flame Charge','Flamethrower','Tackle']
 w.i=at(b,2,3).i
 v.i=at(b,3,2).i
 const read=readMoves(b)
 const swipe=read.rows[0]
 assert.equal(read.v,v)
 assert.equal(read.best,swipe)
 assert.ok(read.rows.some(e=>e.hit?.delta<swipe.hit.delta&&!e.risk))
 assert.match(comparisonLine(read,0),/For catching/)
 assert.ok(!betterHit(b,swipe.m,swipe.impact,v.uid))
 const secondary=readMoves(b,w.uid)
 assert.equal(secondary.v,w)
 assert.equal(recommendation(secondary.rows,secondary.best),'Most damage')
 v.hp=1
 assert.equal(readMoves(b).best,undefined)
 a.moves=['Tackle']
 assert.equal(readMoves(b).best,undefined)
 v.i=at(b,6,2).i
 assert.equal(readMoves(b).v,v)
})

test('A water chain flags the ally even when a different target is selected. Stronger but hazardous and capture-risk hits are excluded',()=>{
 const {b,a,g,v}=battlefield({team:[25,7],enemy:[8,27]})
 a.moves=['Thunderbolt','Thunder','Swift','Quick Attack']
 g.i=at(b,5,1).i
 for(const i of [v.i,g.i])b.tiles[i].kind='water'
 const read=readMoves(b,v.uid)
 const bolt=read.rows[0]
 assert.ok(bolt.risk)
 assert.ok(bolt.impact.risks.includes(g.uid))
 const hit=bolt.impact.rows.find(r=>r.uid===g.uid)
 assert.equal(resultMark(hit).kind,'risk')
 assert.match(resultMark(hit).label,/Friendly fire/)
 assert.match(comparisonLine(read,0),/Friendly fire/)
 assert.equal(read.best.m.name,'Quick Attack')
 assert.equal(recommendation(read.rows,read.best),'Best safe hit')
 assert.ok(!betterHit(b,read.best.m,read.best.impact,v.uid))
 v.luminous=v.wild=true;v.hp=1
 const risky=readMoves(b,v.uid)
 assert.ok(risky.rows.some(e=>e.impact?.shinyRisk?.includes(v.uid)))
 assert.equal(risky.best,undefined)
 assert.equal(strongest(risky.rows.filter(e=>e.hit)),undefined)
})

test('A blue tile shows height, incoming threats and wet penalties for this partner. Suggested damage is the actual result after walking',()=>{
 const b=story(0),u=active(b),from=structuredClone(b)
 const info=step(b,49)
 assert.match(info.notes.join(' '),/Tile cost 2.*\+15% Electric damage/)
 assert.equal(info.route.cost,3)
 assert.equal(info.route.budget,u.steps)
 assert.ok(info.tactical.includes('Low ground −7%'))
 assert.deepEqual(info.threats,['Pidgey','Eevee'])
 assert.deepEqual(b,from)
 assert.ok(move(b,49))
 const {strike}=info,foe=unit(b,strike.uid),hp=foe.hp
 assert.equal(u.i,49)
 assert.ok(act(b,moves[strike.move],strike.aim))
 assert.equal(hp-foe.hp,strike.damage)
})

test('The high ground readout explains the extra tile of reach and matches the hit after walking',()=>{
 const {b,a,v,w}=battlefield()
 v.i=at(b,8,2).i;w.i=at(b,9,4).i
 a.jump=3
 // Use a single-target move here. An arc can reach this foe even from level ground.
 a.moves=['Ember','Quick Attack','Tackle','Harden']
 const t=at(b,3,2)
 assert.equal(step(b,t.i).strike,undefined)
 t.h=3
 const info=step(b,t.i)
 assert.ok(info.tactical.includes('High ground +14%'))
 assert.ok(info.tactical.includes('Range +1'))
 assert.ok(move(b,t.i))
 const hp=v.hp
 assert.ok(act(b,moves[info.strike.move],info.strike.aim))
 assert.equal(hp-v.hp,info.strike.damage)
})

test('Movement previews account for flying, damage immunity, lost HP, held items and fatal terrain without mutating the battle',()=>{
 const {b,a}=battlefield()
 const t=at(b,3,2)
 t.kind='water';a.held='Utility Umbrella';a.hp-=10;a.status.burn=1
 const before=structuredClone(b)
 let info=step(b,t.i)
 assert.ok(info.notes.includes('Clears burn'))
 assert.equal(info.route.change,0)
 assert.deepEqual(b,before)
 a.types=['Ground']
 assert.doesNotMatch(step(b,t.i).notes.join(' '),/Electric damage/)
 a.mode='fly'
 info=step(b,t.i)
 assert.equal(info.route.cost,1)
 assert.deepEqual(info.notes,[])
 assert.equal(info.route.change,0)
 a.mode='walk';a.hp=1;t.kind='lava'
 info=step(b,t.i)
 assert.ok(info.route.fatal)
 assert.equal(info.strike,undefined)
 assert.equal(a.hp,1)
})

test('Guard links use the real escort and beacon protectors. Leaving only warns about losing the last protector',()=>{
 const b=story(1),u=active(b),guest=b.units.find(v=>v.escort)
 assert.equal(roleOf(guest).title,'Escort')
 assert.equal(roleOf(u),undefined)
 assert.equal(roleOf({...guest,side:1}),undefined)
 assert.equal(roleOf({...guest,escort:false}).title,'Guest')
 const approach=step(b,46)
 assert.match(approach.route.escort,/Shields Chansey −35%/)
 const future=protectiveLinks(b,u,b.tiles[46])
 assert.equal(future[0].target,guest.uid)
 assert.equal(travelerGuard(b),undefined)
 assert.ok(move(b,46))
 assert.equal(travelerGuard(b).uid,u.uid)
 assert.deepEqual(protectiveLinks(b),future)
 u.moved=false
 assert.equal(step(b,47).route.escort,'Exposes Chansey')
 const ally=b.units.find(v=>!v.side&&!v.npc&&!v.reserve&&v!==u)
 ally.i=guest.i+b.w
 assert.equal(step(b,47).route.escort,undefined)
 assert.equal(protectiveLinks(b,u,b.tiles[47]).find(l=>l.target===guest.uid).uid,ally.uid)
 const defense=story(2)
 assert.equal(roleOf(defense.units.find(v=>v.npc&&!v.side)).title,'Guest')
 assert.equal(beaconGuard(defense).uid,active(defense).uid)
 assert.equal(protectiveLinks(defense).find(q=>q.target==='beacon').bonus,'−50%')
 assert.equal(step(defense,33).route.shelter,'open')
 assert.equal(protectiveLinks(defense,active(defense),defense.tiles[33]).some(l=>l.target==='beacon'),false)
})

test('Friend Guard visibly connects to adjacent teammates and reduces move damage by 20%',()=>{
 const {b,a,g,v}=battlefield()
 g.passive='Friend Guard';g.i=a.i+1
 const m=moves.Swift
 const links=()=>protectiveLinks(b).filter(l=>l.target===a.uid)
 assert.equal(links()[0].bonus,'−20%')
 const protectedHP=forecast(b,v,m,a).power
 g.i++
 assert.equal(links().length,0)
 const openHP=forecast(b,v,m,a).power
 assert.ok(openHP>protectedHP&&Math.abs(.8*openHP-protectedHP)<=1)
})

test('Every river hint accompanies an actual preview. Displayed HP changes, wet and type bonuses are resolved by the original five actions',()=>{
 const b=customBattle(riverSetup())
 for(const [i,[id,name,t]] of riverSteps.entries()){
  b.lesson=i
  assert.equal(active(b).id,id)
  const p=preview(b,active(b),moves[name],b.tiles[t])
  const explain=riverInsight(b,p)
  assert.ok(explain.length)
  const duck=p.rows.find(r=>unit(b,r.uid).id===55)
  if(i<2){
   assert.ok(explain.includes(-duck.delta+' HP'))
   assert.ok(explain.includes('×'+duck.mult))
   assert.equal(resultMark(duck).text,'−'+(-duck.delta))
   if(i===1)assert.ok(duck.notes.includes('Wet +15%'))
  }
  assert.ok(act(b,moves[name],t))
  for(const r of p.rows)assert.equal(unit(b,r.uid).hp,r.hp)
 }
})

test('Crowded results stay inside the screen and avoid other labels and the turn-order strip',()=>{
 const labels=[187,201,212,179].map((x,i)=>({x,y:263+8*i,width:22,height:7,half:15,floor:310}))
 const strip={left:0,top:0,right:390,bottom:179}
 const group=labels.map((anchor,id)=>({anchor:{...anchor,id},size:{width:60,height:21}}))
 const boxes=[],occupied=group.map(q=>q.anchor)
 for(const p of arrangeResults(group,occupied,[strip],390,844)){
  assert.ok(p.x>=30&&p.x<=360&&p.y-p.height>strip.bottom)
  for(const other of boxes)assert.ok(Math.abs(other.x-p.x)>=60||Math.abs(other.y-p.y)>=21)
  boxes.push(p)
 }
 assert.equal(boxes.length,labels.length)
})

test('Area preview distinguishes damaging landing moves, hostile effects and help',()=>{
 assert.equal(supportArea(moves.Dig),false)
 assert.equal(supportArea(moves.Ferry),true)
 assert.equal(supportArea(moves['Vine Wall']),true)
 assert.equal(supportArea(moves['Sleep Powder']),false)
 assert.equal(supportArea(moves['Sunny Day']),true)
 assert.equal(resultMark({added:['flinch']},false,true).kind,'hit')
 assert.equal(resultMark({added:['haste']},false,false).kind,'help')
 assert.equal(resultMark({delta:-20},true).icon,'Clock')
 assert.equal(resultMark({delta:13}).text,'+13')
 assert.equal(resultMark({chance:45}).text,'45%')
})

test('After a rescue battle clears, the gold path and auto battle take a bridge even if the first walk gets no closer',()=>{
 const {b,a}=battlefield({team:[25],enemy:[9],objective:'rescue',options:{traveler:27}})
 b.weather='Snow'
 a.steps=4
 a.i=at(b,3,3).i
 b.goal=b.rescue.seal=at(b,8,3).i
 for(const t of b.tiles)if(t.x===4&&t.z>=3)t.kind='void'
 assert.equal(rescueApproach(b,a),null)
 for(const v of b.units)if(v.side)v.hp=0
 const from=structuredClone(b),route=rescueApproach(b,a)
 const distance=i=>dist(b.tiles[i],b.tiles[b.goal])
 assert.ok([...movement(b,a).keys()].every(i=>distance(i)>=distance(a.i)))
 assert.equal(route.i,at(b,4,2).i)
 assert.deepEqual(route.path,movement(b,a).get(route.i))
 assert.equal(plan(b).i,route.i)
 assert.deepEqual(b,from)
 for(let n=0;n<25&&!b.end;n++)auto(b)
 assert.ok(b.rescue.uid)
 assert.equal(b.end,'win')
})


test('The preview uses the actual movement allowance, including Run Away and snare',()=>{
 const {b,a}=battlefield()
 const t=at(b,3,2)
 a.passive='Run Away'
 a.hp=Math.floor(a.max/3)
 assert.equal(step(b,t.i).route.budget,a.steps+2)
 a.status.snare=1
 assert.equal(step(b,t.i).route.budget,1)
 assert.equal(movement(b,a).has(at(b,4,2).i),false)
})


