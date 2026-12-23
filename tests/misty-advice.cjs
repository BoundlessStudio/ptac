// Six Badges before Misty made a fragile, apparently strong Electric attack
// outrank a safer lead. Play the actual path and check Oak's advice on loss.
require('./launch.cjs')(async({page,wait,assert,snap})=>{
 const {playJourney}=await import('./kanto-player.mjs')
 const {save,verify,visit}=await import('./kanto-path.mjs')
 const {battleHint,compareTypes,setOrder}=await import('../src/matchups.js')
 const {encounter,settle}=await import('../src/campaign.js')
 const {getLearn}=await import('../src/roster.js')
 const {auto}=await import('../src/ai.js')
 const {restoreSave}=await import('../src/saves.js')
 const {counterOption}=await import('../src/matchup-ui.js')
 const starts=[]
 // This six-Badge party was earned before the habitat change. Replay the
 // seventh Gym, the Route 5 hunt, reserve training and League on today's rules.
 const checkpoint=JSON.stringify(require('./fixtures/wild-levels/misty-six.json'))
 const onBattle=({c,b,q,ctx,stats})=>{
  if(q.key!=='gym1')return
  verify(c,b,ctx)
  starts.push({backup:structuredClone(save(c,b,ctx)),stats})
 }
 const run=playJourney({id:7,pick:19,profile:'trained',difficulty:'Expert',path:'Rescue',route:'Research',late:true,
  seed:2864178183,order:[5,0,3,4,2,6,1],fieldTips:true,compact:true,onBattle,checkpoint})
 assert.ok(run.c.hall&&starts.at(-1).stats.won)
 assert.deepEqual(starts.map(v=>v.stats.won),[false,false,false,true])
 assert.ok(starts.at(-1).stats.party.some(([id])=>id===101))
 assert.ok(run.log.scouted.some(v=>v.key==='gym1'&&v.goal===100&&v.source==='r5'))
 assert.ok(run.log.battles.some(b=>b.key==='hunt'&&b.label.includes('Route 22')&&b.party.at(-1)[0]===100))
 // Both the Electric and Grass counters are real, but vulnerable. Ninetales
 // can use Solar Beam here. Its own Energy Ball unlock comes at Lv. 42.
 const current=starts[0].backup
 const actual=current.b.units.filter(v=>v.side)
 const fire=current.c.box.find(m=>m.id===38)
 // Revised stat effects change experience earned en route by one level.
 assert.equal(fire.level,39)
 assert.ok(!getLearn({...fire,level:40}).includes('Energy Ball'))
 assert.ok(fire.moves.includes('Solar Beam')&&getLearn(fire).includes('Solar Beam'))
 assert.ok(!getLearn(fire).includes('Energy Ball')&&getLearn({...fire,level:42}).includes('Energy Ball'))
 for(const foe of actual.slice(0,current.b.fieldLimit)){
  const {out,back}=compareTypes(fire,foe)
  assert.equal(out.move.name,'Solar Beam')
  assert.equal(out.mult,2)
  assert.equal(back.mult,2)
 }
 const best=battleHint(current.c,actual,current.b.fieldLimit).best
 assert.equal(best.m.id,80)
 assert.equal(best.move.name,'Psychic')
 assert.equal(counterOption(current.c,current.b).id,100)
 await page.evaluate(data=>game.load(data),current)
 await wait(()=>game.page==='result')
 assert.match(await page.locator('.retry-oak').innerText(),/Gyarados used Bind.+Dugtrio can answer Gyarados.+super effective Rock Slide.+Watch out for Hydro Pump/)
 assert.match(await page.locator('.retry-party').innerText(),/Voltorb on Route 5.+Thunderbolt/)
 assert.deepEqual(await page.evaluate(()=>game.c),current.c)
 // Replay the pre-stage Expert results too. This checks both the old
 // counters and the new stage format without fixing an outcome in combat.
 const published=restoreSave(require('./fixtures/update41/misty-0.json'))
 await page.evaluate(data=>game.load(data),published)
 await wait(()=>game.page==='result'&&game.b.report[1].last.move==='Rock Smash')
 assert.match(await page.locator('.retry-oak').innerText(),/Poliwrath used Rock Smash.+Slowbro resists it.+super effective Psychic/)
 assert.match(await page.locator('.retry-party').innerText(),/Voltorb on Route 5.+Thunderbolt/)
 assert.deepEqual(await page.evaluate(()=>game.c),published.c)
 // The two archived versions predate the campaign reset.
 for(const old of ['36','40'])assert.equal(restoreSave(require('./kanto-misty-v'+old+'.json')),null)
 // Retry from the same earned blackout with two different leads. Keep
 // the original Water Gun resistance and Water Pulse counter scenarios.
 async function retry(first,second,last,advice){
  const {c,ctx}=structuredClone(starts[1].backup)
  const front=[first,second].map(id=>c.order.find(i=>c.box[i].id===id))
  assert.ok(setOrder(c,[...front,...c.order.filter(i=>!front.includes(i))]))
  visit(c,'cerulean')
  const b=encounter(c,ctx,'Expert')
  const leads=b.units.filter(v=>!v.side&&v.deployed).map(v=>v.id)
  assert.deepEqual(leads.slice(0,2),[first,second])
  for(let n=0;n<500&&!b.end;n++){auto(b);b.events=[]}
  assert.equal(b.end,'loss')
  assert.equal(b.report[1].last.move,last)
  settle(c,b,ctx)
  verify(c,b,ctx)
  await page.evaluate(data=>game.load(data),save(c,b,ctx))
  await wait(move=>game.page==='result'&&game.b.report[1].last.move===move,last)
  assert.match(await page.locator('.retry-oak').innerText(),advice)
  assert.deepEqual(await page.evaluate(()=>game.c),c)
 }
 // Slowbro is already the second lead in this three-on-three fight.
 // A reserve would need promoting, but asking to lead again is misleading.
 await retry(28,80,'Water Gun',/Golduck used Water Gun.+Slowbro resists it.+Keep Slowbro up front/)
 await retry(80,9,'Water Pulse',/Starmie used Water Pulse.+Blastoise resists it.+super effective Dark Pulse/)
 const {misty}=await import('./retry-fixture.mjs')
 const defeat=misty()
 verify(defeat.c,defeat.b,defeat.ctx)
 const {c,b}=defeat,foes=b.units.filter(u=>u.side)
 const golem=c.box.find(m=>m.id===76)
 for(const foe of foes){
  const {out,back}=compareTypes(golem,foe)
  assert.equal(out.move.name,'Thunder Punch')
  assert.equal(back.mult,4)
 }
 assert.equal(battleHint(c,foes,b.fieldLimit).best.m.id,80)
 const plan=counterOption(c,b)
 assert.equal(plan.id,100)
 assert.equal(plan.place,'r5')
 assert.equal(plan.move,'Thunderbolt')
 // Exercise both the actual Gyarados loss and the separate Golem fixture
 // on every layout. Each warning must survive the Pokédex round trip.
 for(const [backup,last,advice] of [
  [starts[1].backup,'Psybeam',/Starmie used Psybeam.+Slowbro resists it.+Keep Slowbro ready for Starmie/],
  [restoreSave(require('./fixtures/update41/misty-1.json')),'Dragon Breath',/Gyarados used Dragon Breath.+Golem can answer Gyarados.+Thunder Punch.+Watch out for Hydro Pump.+Golem for 4× damage/],
  [defeat,'Bubble',/Seadra used Bubble.+Slowbro resists it.+Keep Slowbro ready for Seadra.+Golem for 4× damage/]
 ]){
  assert.equal(backup.b.report[1].last.move,last)
  await page.evaluate(data=>game.load(data),backup)
  await wait(move=>game.page==='result'&&game.b.report[1].last.move===move,last)
  for(const [width,height] of [[1360,814],[390,844],[844,390],[320,568],[568,320]]){
   await page.setViewportSize({width,height})
   const oak=page.locator('.retry-oak'),tip=page.locator('.retry-party')
   await oak.scrollIntoViewIfNeeded()
   assert.match(await oak.innerText(),advice)
   assert.match(await tip.innerText(),/Voltorb on Route 5.+Thunderbolt/)
   const spills=await page.locator('.retry-oak,.retry-party,.retry-actions,.dialog').evaluateAll(ns=>ns.filter(n=>n.scrollWidth>n.clientWidth+1).map(n=>n.className))
   assert.deepEqual(spills,[])
   if([390,1360].includes(width))await snap('kanto/misty-retry-'+(backup===defeat?'seadra-':last==='Dragon Breath'?'v41-':'')+width)
   await page.locator('[data-act=findCounter]:visible').tap()
   await wait(()=>game.page==='dexEntry')
   assert.match(await page.locator('.dialog').innerText(),/Voltorb/)
   await page.locator('[data-act=result]:visible').tap()
   await wait(()=>game.page==='result')
   assert.match(await oak.innerText(),advice)
   assert.deepEqual(await page.evaluate(()=>game.c),backup.c)
  }
 }
 console.log('Expert 5034261 won on attempt 4. Both the current and Golem Cerulean teams found Voltorb on Route 5. The warning, type advice and Pokédex survived five layouts.')
},1360,814,undefined,true)
