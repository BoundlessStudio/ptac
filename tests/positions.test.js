import assert from 'node:assert/strict'
import test from 'node:test'
import {canCompare,planPositions,comparePositions,noPositions,reachableEnemies} from '../src/positions.js'
import {active,unit,actions,move,itemMove,validTarget,footprint,act,wait} from '../src/combat.js'
import {preview,needsWarning,threatMap,aimObstacle,targetPoints} from '../src/planning.js'
import {positionHUD,threatHUD,aimHUD} from '../src/tactical-ui.js'
import {positionControls} from '../src/position-controls.js'
import {readMoves} from '../src/move-reading.js'
import {resultMark} from '../src/field-cues.js'
import {stageApplies} from '../src/battle-stats.js'
import {stepReading} from '../src/step-guide.js'
import {encounter} from '../src/campaign.js'
import {catalogByKey,contextOf} from '../src/story.js'
import {fresh,clear} from './kanto-path.mjs'
import {moves,balls} from '../src/rules.js'
import {at} from '../src/boards.js'
import {battlefield} from './field-fixture.mjs'

function checkPlan(b,m,passenger=null){
 const before=structuredClone(b)
 const plan=planPositions(b,m,passenger)
 assert.ok(plan?.tiles.size,m.name+' has no options')
 const key=plan.picks.at(-1)
 const target=key?comparePositions(plan,key.uid):comparePositions(plan,null,[...plan.tiles.keys()].at(-1))
 assert.ok(target?.featured.length,m.name+' has no projections')
 assert.ok(target.featured.length<=3)
 for(const c of target.featured){
  const f=structuredClone(b),u=active(f)
  if(c.i!==u.i)assert.ok(move(f,c.i))
  assert.equal(u.i,c.i)
  assert.ok(validTarget(f,u,m,f.tiles[c.aim]),m.name)
  assert.deepEqual(c.impact,preview(f,u,m,f.tiles[c.aim],passenger),m.name+' at '+c.i)
  if(key&&m.effect==='wish')assert.equal(c.impact.wish.i,key.i)
  else if(key)assert.ok(c.impact.rows.some(r=>r.uid===key.uid),m.name+' missed '+key.name)
  assert.ok(c.threats.every(id=>unit(f,id).side!==u.side))
  assert.equal(c.threats.length,new Set(c.threats).size)
 }
 assert.deepEqual(before,b,'a comparison must never change the battle')
 return {target,plan}
}

test('the first throw lists three previews, lets you pick the fourth tile and explains Pidgey’s peaceful lesson',()=>{
 const c=fresh(25,43)
 clear(c,'duel')
 const b=encounter(c,contextOf(catalogByKey.catch))
 const before=structuredClone(b),bird=unit(b,b.mark),m=itemMove('Poké Ball')
 const p=planPositions(b,m)
 p.options=comparePositions(p,b.mark)
 const {featured,byCell}=p.options
 assert.equal(byCell.size,4)
 assert.equal(featured.length,3)
 const other=[...byCell.values()].find(q=>!featured.includes(q))
 for(const choice of [featured[0],other]){
  p.selected=choice
  const html=positionHUD({b,positions:p})
  assert.match(html,/3 of 4 positions/)
  assert.match(html,/Tap any blue tile/)
  assert.equal(html.match(/data-act="position:/g).length,3)
  assert.ok(html.includes('data-act="position:'+choice.i+'" class="position-choice chosen"'))
  assert.match(html,/22% · 0 foes can hit you without moving/)
  assert.match(html,/Pidgey won’t attack in this lesson/)
  assert.deepEqual(stepReading(b,b.tiles[choice.i],choice.position.path).threatUids,[])
 }
 const coverage=threatMap(b,bird)
 assert.equal(coverage.size,0)
 assert.match(threatHUD({b,scout:b.mark,coverage}),/Pidgey won’t attack in this lesson/)
 assert.deepEqual(b,before)
 // Same moves, same terrain, outside the lesson. The wild bird can fight.
 const wild={...b,tutorial:null}
 assert.ok(threatMap(wild,bird,false).has(other.i))
 const plan=planPositions(wild,m)
 plan.options=comparePositions(plan,b.mark)
 plan.selected=plan.options.byCell.get(other.i)
 const html=positionHUD({b:wild,positions:plan})
 assert.match(html,/1 foe can hit you without moving/)
 assert.match(html,/Pidgey can hit you without moving/)
 assert.doesNotMatch(html,/won’t attack/)
})

test('Moves and Compare agree on the intended foe, including walking, explicit choices and an unreachable target',()=>{
 const {b,a,v,w}=battlefield({team:[52,25],enemy:[43,37],options:{wild:true}})
 a.moves=['Snarl','Bite','Feint','Scratch']
 v.i=at(b,7,4).i;w.i=at(b,6,2).i
 b.trailUid=w.uid;b.bag={'Poké Ball':1}
 const start=structuredClone(b),app={...positionControls,b,skill:moves.Snarl,redraw(){}}
 const read=readMoves(b)
 assert.equal(read.v,w)
 assert.ok(read.rows[0].walk)
 assert.ok(app.compare(null,true,read.v.uid))
 assert.equal(app.positions.picks[0],v)
 assert.equal(app.positions.options.uid,w.uid)
 assert.ok(app.compare(null,true,readMoves(b,v.uid).v.uid))
 assert.equal(app.positions.options.uid,v.uid)
 app.skill=moves.Feint
 assert.equal(noPositions(b,app.skill,targetPoints(b,a,app.skill),readMoves(b,v.uid)),false)
 assert.ok(app.compare(null,true,v.uid))
 assert.equal(app.positions.selected,undefined)
 assert.match(positionHUD(app),/No position reaches Oddish/)
 assert.doesNotMatch(positionHUD(app),/data-act="takePosition"/)
 app.compareTarget(w.uid)
 assert.equal(app.positions.options.uid,w.uid)
 app.skill=itemMove('Poké Ball')
 assert.ok(app.compare(null,true))
 assert.equal(app.positions.options.uid,w.uid)
 assert.ok(app.compare(b.tiles[v.i],true))
 assert.equal(app.positions.options.uid,v.uid)
 assert.deepEqual(b,start)
})

test('Quick Attack compares the landing after the hit and warns again before confirming',()=>{
 const {b,a,v}=battlefield({team:[26,38],enemy:[143]})
 v.i=at(b,7,2).i;v.moves=['Tackle'];a.moves=['Quick Attack']
 const m=moves['Quick Attack'],before=structuredClone(b)
 const plan=planPositions(b,m)
 plan.options=comparePositions(plan,v.uid)
 const c=plan.selected=plan.options.byCell.get(at(b,3,2).i)
 const {field:f,actor:u}=c.position
 assert.deepEqual(reachableEnemies(f,u),[],'The walk itself is safe')
 assert.deepEqual(c.threats,[v.uid])
 const landing=at(b,6,2).i
 assert.deepEqual(c.impact.landing,{i:landing,threats:[v.uid]})
 const app={b:f,skill:m,target:v.i,optionsInRange:[],points:new Map()}
 for(const html of [positionHUD({b,positions:plan}),aimHUD(app,f.tiles[v.i],c.impact)]){
  assert.match(html,/Land at 7, 3 · Snorlax can hit you without moving/)
  assert.doesNotMatch(html,/No foe can hit you/)
 }
 assert.deepEqual(b,before)
 const live=structuredClone(b)
 assert.ok(move(live,c.i)&&act(live,m,c.aim))
 assert.equal(unit(live,a.uid).i,landing)
 assert.deepEqual(reachableEnemies(live,unit(live,a.uid)),c.threats)
 v.hp=1
 const knockout=comparePositions(planPositions(b,m),v.uid).byCell.get(c.i)
 assert.ok(knockout.row.ko)
 assert.deepEqual(knockout.threats,[],'A defeated foe cannot hit the landing')
})

test('A damaging ring compares other ways to hit the foe before risking a partner',()=>{
 const {b,a,g,v}=battlefield({team:[143,26],enemy:[24]})
 a.i=at(b,3,2).i;g.i=at(b,4,2).i;g.hp=5;v.i=at(b,3,1).i
 a.moves=['Bulldoze','Snarl']
 const before=structuredClone(b)
 const app={...positionControls,b,skill:moves.Bulldoze,redraw(){}}
 for(const subject of [readMoves(b).v.uid,null]){
  assert.ok(app.compare(b.tiles[a.i],true,subject))
  const {selected,options}=app.positions
  assert.equal(options.uid,v.uid)
  assert.equal(selected.i,at(b,2,1).i)
  assert.ok(selected.row.delta<0&&!needsWarning(selected.impact))
  assert.ok(options.byCell.get(a.i).impact.rows.some(row=>row.uid===g.uid&&row.ko&&row.friendly))
 }
 app.skill=moves.Snarl
 const tile=at(b,2,2)
 assert.ok(app.compare(tile,true))
 assert.equal(app.positions.options.tile,tile.i)
 assert.ok([...app.positions.options.byCell.values()].every(c=>c.aim===tile.i))
 assert.deepEqual(b,before)
})

test('an empty Trailblaze search explains the limit while walkable, area and empty tile moves still offer Compare',()=>{
 const {b,a,v,w}=battlefield({team:[25,52],enemy:[118,120]})
 a.moves=['Trailblaze','Thunder Wave','Thunderbolt','Teleport']
 v.i=at(b,8,3).i;w.i=at(b,8,5).i
 const start=structuredClone(b),read=readMoves(b)
 for(const name of a.moves){
  const m=moves[name],points=targetPoints(b,a,m)
  assert.equal(points.size,0)
  const none=noPositions(b,m,points,read)
  assert.equal(none,name==='Trailblaze')
  assert.equal(noPositions(b,m,points),none)
  const html=aimHUD({b,skill:m,optionsInRange:[],points,noPositions:none},null,null)
  assert.equal(html.includes('data-act="compare"'),!none)
  assert.equal(html.includes('No target in reach, even after walking'),none)
 }
 assert.deepEqual(b,start)
})

test('a tile move with no portraits explains the actual obstacle',()=>{
 const {b,a}=battlefield({team:[52,25],enemy:[43,37]})
 const m=moves.Snarl,app={b,skill:m,optionsInRange:[]}
 const far=at(b,6,2),near=at(b,5,2)
 assert.match(aimHUD(app,null,null),/Choose a tile · Range 3/)
 assert.doesNotMatch(aimHUD(app,null,null),/or portrait/)
 assert.match(aimHUD(app,far,null),/Too far · 4 tiles away · Range 3/)
 at(b,4,2).prop='wall'
 assert.equal(aimObstacle(b,a,m,near),'Terrain blocks your view')
})

test('Confusion, recoil and their combined loss match the actual HP events on the field and both previews',()=>{
 for(const [name,mode] of [['Iron Tail'],['Steel Wing'],['Submission'],['Submission','normal'],['Submission','faint'],['Submission','guard']]){
  const {b,a,v}=battlefield({team:[name==='Steel Wing'?16:25,52],enemy:[64,122]})
  const m=moves[name]
  a.moves=[name];a.held=''
  v.i=at(b,3,2).i
  if(mode!=='normal')a.status.confusion=1
  if(mode==='guard')a.passive='Magic Guard'
  if(mode==='faint')a.hp=3
  if(name==='Steel Wing')while(!stageApplies(b,a,a,m))b.seed++
  const initial=structuredClone(b),positions=planPositions(b,m)
  positions.options=comparePositions(positions,v.uid)
  positions.selected=positions.options.byCell.get(a.i)
  const t=b.tiles[v.i],p=preview(b,a,m,t),row=p.rows.find(r=>r.uid===a.uid)
  const app={b,positions,skill:m,target:v.i,points:targetPoints(b,a,m),optionsInRange:[v]}
  const panels=[positionHUD(app),aimHUD(app,t,p)]
  assert.deepEqual(b,initial)
  assert.ok(act(b,m,t.i))
  const paid=b.events.filter(e=>e.type==='hp'&&e.uid===a.uid&&e.amount>0).map(({source,amount})=>({source,amount}))
  assert.deepEqual(row?.selfDamage||[],paid)
  assert.equal(needsWarning(p),mode==='faint')
  assert.equal(!!row?.recoil,paid.some(e=>e.source==='Recoil'))
  if(mode==='guard'){assert.deepEqual(paid,[]);continue}
  const mark=resultMark(row)
  assert.equal(row.hp,a.hp)
  assert.equal(row.friendly,false)
  const sources=mode==='normal'?['Recoil']:name==='Submission'&&!mode?['Confusion','Recoil']:['Confusion']
  assert.deepEqual(paid.map(e=>e.source),sources)
  // Submission's general move description still explains its recoil even
  // if the user would faint from confusion before paying that cost.
  const losses=panels.map(html=>html.split('data-hit="'+a.uid+'"')[1].split('</div>')[0])
  for(const source of ['Confusion','Recoil']){
   assert.equal(mark.label.includes(source),sources.includes(source))
   for(const loss of losses)assert.equal(loss.includes(source),sources.includes(source))
  }
  if(mode==='faint')for(const html of panels)assert.match(html,/Confusion will knock out Pikachu/)
  if(name==='Steel Wing')assert.equal(row.stats[0].stage,1)
  if(paid.length>1)for(const e of paid)for(const html of panels)assert.ok(html.includes(e.source+' −'+e.amount+' HP'))
 }
})

test('Snarl warns before picking a position, naming only teammates the move would hit',()=>{
 for(const scenario of ['single','KO','multiple']){
  const team=scenario==='multiple'?[37,16,4]:[37,16]
  const {b,a,g}=battlefield({team,enemy:[64,122]})
  const v=b.units[team.length]
  a.moves=['Snarl'];g.name='Sky & Pip';g.i=at(b,4,2).i
  if(scenario==='multiple')b.units[2].i=at(b,5,3).i
  if(scenario==='KO')g.hp=1
  const before=structuredClone(b),p=planPositions(b,moves.Snarl)
  p.options=comparePositions(p,v.uid);p.selected=p.options.featured[0]
  const cards=positionHUD({b,positions:p}).match(/<button [^>]*data-act="position:\d+"[\s\S]*?<\/button>/g)
  assert.equal(cards.length,3)
  for(const safe of cards.slice(0,2))assert.doesNotMatch(safe,/position-ally|Friendly fire|Ally at risk/)
  const risk=cards[2]
  assert.match(risk,/aria-label="Stay at 3, 3 · −\d+ HP · Front · Friendly fire · Sky &amp; Pip [^"]+ · 1 foe can hit you without moving"/)
  assert.match(risk,/class="position-ally"/)
  assert.deepEqual(b,before)
  act(b,moves.Snarl,p.options.byCell.get(a.i).aim)
  assert.ok(v.hp<before.units[team.length].hp)
  assert.ok(g.hp<before.units[1].hp)
  assert.ok(risk.includes('Sky &amp; Pip −'+(before.units[1].hp-g.hp)+' HP'+(g.hp?'':' KO')))
  if(scenario==='KO')assert.match(risk,/Ally KO/)
  if(scenario==='multiple'){
   assert.ok(risk.includes('Charmander −'+(before.units[2].hp-b.units[2].hp)+' HP'))
   assert.match(risk,/2 allies at risk/)
  }
 }
})

test('Thunder shows an extra foe only on positions that damage it, with the named target still first',()=>{
 for(const id of [87,50]){
  const {b,a,v,w}=battlefield({team:[26,143],enemy:[131,id]})
  a.moves=['Thunder'];w.i=at(b,5,id===87?5:3).i
  const before=structuredClone(b),p=planPositions(b,moves.Thunder)
  p.options=comparePositions(p,v.uid);p.selected=p.options.featured[0]
  const cards=positionHUD({b,positions:p}).match(/<button [^>]*data-act="position:\d+"[\s\S]*?<\/button>/g)
  assert.equal(cards.length,3)
  assert.deepEqual(b,before)
  for(const card of cards.slice(1))assert.doesNotMatch(card,/position-extra|Also hits/)
  if(id===50){
   assert.ok(p.selected.impact.rows.some(r=>r.uid===w.uid&&r.immune))
   assert.doesNotMatch(cards[0],/position-extra|Also hits/)
   continue
  }
  const old=[v.hp,w.hp]
  assert.ok(move(b,p.selected.i))
  assert.ok(act(b,moves.Thunder,p.selected.aim))
  assert.ok(cards[0].includes('−'+(old[0]-v.hp)+' HP<b class="position-extra">+1 foe</b>'))
  assert.ok(cards[0].includes('Also hits Dewgong −'+(old[1]-w.hp)+' HP'))
  assert.match(cards[0],/aria-label="[^"]*Also hits Dewgong [^"]*can hit you without moving"/)
 }
})

test('extra opponents and friendly fire are separate on the same position',()=>{
 const {b,a,g,v,w}=battlefield({team:[26,143],enemy:[131,87]})
 a.moves=['Thunder'];w.i=at(b,5,3).i;g.i=at(b,4,2).i
 const p=planPositions(b,moves.Thunder)
 p.options=comparePositions(p,v.uid);p.selected=p.options.byCell.get(a.i)
 const stay=positionHUD({b,positions:p}).match(/<button [^>]*data-act="position:\d+"[\s\S]*?<\/button>/g)
  .find(card=>card.includes('aria-pressed="true"'))
 assert.match(stay,/aria-label="[^"]*Also hits Dewgong −\d+ HP · Friendly fire · Snorlax −\d+ HP · 2 foes can hit you/)
 assert.match(stay,/class="position-extra">\+1 foe<\/b>[\s\S]*class="position-ally"/)
})

test('friendly fire badges ignore recoil and immune teammates on conductive water',()=>{
 for(const [move,id] of [['Thunderbolt',50],['Submission',4]]){
  const {b,a,g,v}=battlefield({team:[25,id],enemy:[64,122]})
  a.moves=[move];g.i=at(b,4,2).i
  b.tiles[g.i].kind=b.tiles[v.i].kind='water'
  const p=planPositions(b,moves[move])
  p.options=comparePositions(p,v.uid);p.selected=p.options.featured[0]
  assert.ok(p.selected.impact.rows.some(r=>id===50?r.uid===g.uid&&r.immune:r.uid===a.uid&&r.recoil))
  assert.doesNotMatch(positionHUD({b,positions:p}),/position-ally|Friendly fire/)
 }
})

test('plan → walk → real aim agrees for every comparable skill, including ally, ring, area and contact moves',()=>{
 let checked=0
 for(const m of Object.values(moves)){
  const {b,a,g}=battlefield()
  a.moves=[m.name,'Tackle'];a.energy=a.cap=9;a.steps=3
  g.hp-=17;g.i=at(b,2,3).i
  if(!canCompare(b,a,m)){assert.ok(!m.r&&m.shape!=='ring',m.name);continue}
  assert.ok(actions(a).includes(m))
  checkPlan(b,m)
  checked++
 }
 console.log('Compared',checked,'of',Object.keys(moves).length,'skills. The others target the caster’s own tile.')
 assert.ok(checked===Object.values(moves).filter(m=>m.r||m.shape==='ring').length)
})

test('a selected Ferry passenger must still be adjacent from the new position',()=>{
 const {b,a,g,v}=battlefield({team:[131,4,25],enemy:[20]})
 g.i=at(b,2,3).i;v.i=at(b,3,2).i
 a.moves=['Ferry'];a.energy=6
 assert.notEqual(g.uid,v.uid)
 const {plan,target}=checkPlan(b,moves.Ferry,v.uid)
 for(const c of target.byCell.values()){
  assert.ok(c.impact.rows.some(r=>r.uid===v.uid&&r.landing!=null))
  assert.ok(!c.impact.rows.some(r=>r.uid===g.uid))
 }
 assert.equal(plan.passenger,v.uid)
})
test('captures only forecast odds and items, a revival and Onix use legal landing cells',()=>{
 const {b,a,g,v}=battlefield({team:[95,4],enemy:[20]})
 assert.equal(footprint(b,a).length,1)
 g.i=at(b,1,2).i;g.hp-=27
 v.wild=true
 for(const item of ['Potion','Revive',balls[0]]){
  b.bag[item]=2
  if(item==='Revive')g.hp=0
  const {target}=checkPlan(b,itemMove(item))
  if(item===balls[0])assert.ok(target.featured.every(c=>c.row.chance!=null&&c.row.ko==null))
 }
 a.moves=['Tackle'];checkPlan(b,moves.Tackle)
})
test('exclude lethal terrain and a final alarm, and keep encounter rolls and undo untouched',()=>{
 const {b,a,v}=battlefield({objective:'sneak'})
 a.moves=['Thunder Shock'];a.hp=1;b.progress=2
 a.i=at(b,3,1).i;v.i=at(b,5,3).i
 Object.assign(v,{dir:2})
 const watched=at(b,3,3),fire=at(b,2,1)
 fire.burn=2
 const plan=planPositions(b,moves['Thunder Shock'])
 for(const origins of plan.tiles.values()){
  assert.ok(!origins.has(fire.i)&&!origins.has(watched.i))
 }
 assert.equal(b.progress,2);assert.equal(a.hp,1);assert.ok(!a.undo)
 assert.ok(move(b,at(b,3,0).i))
 assert.equal(canCompare(b,a,moves['Thunder Shock']),false)
})
test('an instant flinch silences a sentry before the alarm, while a charge or wait leaves the user exposed',()=>{
 for(const name of ['Bite','Thunder Wave','Sky Attack','wait']){
  const {b,a,v}=battlefield({team:[25],enemy:[20],objective:'sneak'})
  const foe=b.units[1]
  foe.i=at(b,3,2).i;foe.dir=2
  a.moves=[name];a.energy=6;b.progress=2
  if(name==='wait')wait(b,false)
  else{
   const p=preview(b,a,moves[name],b.tiles[foe.i])
   assert.equal(needsWarning(p),name!=='Bite')
   assert.ok(act(b,moves[name],foe.i))
  }
  if(name==='Bite'){assert.ok(!b.end);assert.equal(b.progress,2)}
  else assert.equal(b.end,'loss')
 }
})
