// Two Expert routes from the all-orders sweep diverge after Misty.
// Real fights and the actual loss screen decide whom to track.
require('./launch.cjs')(async({page,wait,assert,snap})=>{
 const {playJourney}=await import('./kanto-player.mjs')
 const {save,verify}=await import('./kanto-path.mjs')
 const {counterOption}=await import('../src/matchup-ui.js')
 const {getLearn}=await import('../src/roster.js')
 let firstTwo
 function journey(remaining,stages,checkpoint,manualAttack){
  const losses=[],order=[0,1,...remaining]
  let run,silphTurn
  const start=checkpoint?7:firstTwo?3:1
  checkpoint??=firstTwo
  for(let n=start;n<=7;n++){
   run=playJourney({id:1,pick:69,profile:'trained',difficulty:'Expert',route:'Research',path:'Research',
    seed:900738903,order,fieldTips:true,compact:true,leagueStudy:true,manualAttack,
    onBattle({c,b,ctx,stats,actions}){
     if(stats.key==='takeover'&&!stats.attempt)silphTurn=actions[7]
     if(ctx.league!=null&&b.end==='loss'){
      verify(c,b,ctx)
      losses.push(structuredClone(save(c,b,ctx)))
     }
    },checkpoint,stopAfter:n===7?undefined:n})
   if(n<7)checkpoint=JSON.stringify(save(run.c))
   if(n===2)firstTwo=checkpoint
  }
  assert.deepEqual(run.c.badges,[...order,7])
  assert.equal(run.c.ending,'Research')
  assert.ok(run.c.hall)
  assert.deepEqual(losses.map(row=>row.ctx.league),stages)
  assert.ok(run.log.battles.slice(-5).every((row,i)=>row.league===i&&row.won))
  return {...run,losses,checkpoint,silphTurn}
 }
 const indigoOrder=[2,3,5,4,6],forestOrder=[4,3,6,2,5]
 // Both paths start in Pallet and share only the first two Badges.
 const indigo=journey(indigoOrder,[3,...Array(12).fill(4)]),moon=journey(forestOrder,[4,3,4])
 // At Silph, Auto takes out Nidoking before it can hit the next partner.
 // From the same six-Badge save, manually choose Nidoqueen as before.
 const saved=JSON.stringify(require('./fixtures/wild-levels/silph-six.json'))
 const original=journey(forestOrder,[3,4,2,...Array(8).fill(4)],saved)
 const alternate=journey(forestOrder,[4,4,3,...Array(7).fill(4)],saved,
  {key:'takeover',attempt:0,turn:7,actor:122,i:61,move:'Confusion',target:50})
 assert.deepEqual(original.silphTurn,[101,1,39,47,'Confusion',36])
 assert.deepEqual(alternate.silphTurn,[101,1,39,61,'Confusion',50])
 // The new catches and Silph lineup change the teams that reach the League.
 // These earned v48 files stop after Silph, before Badge 8. Replay all
 // remaining battles, counter hunts and League attempts on today's rules.
 const replay=(order,stages)=>{
  const state=require('./fixtures/update48/01'+order.join('')+'-silph.json')
  verify(state.c)
  assert.deepEqual(state.c.badges,[0,1,...order])
  assert.equal(state.c.place,'silph')
  assert.ok(state.home&&!state.c.hall&&!state.c.league)
  return journey(order,stages,JSON.stringify(state))
 }
 const run=replay(indigoOrder,[3,4,3,4]),{losses}=run
 const forest=replay(forestOrder,[4,3,4,4,4])
 const {restoreSave}=await import('../src/saves.js')
 const earlier=key=>restoreSave(require('./fixtures/update41/'+key+'.json'))
 assert.equal(forest.losses[1].ctx.league,3)
 assert.equal(losses[1].ctx.league,4)
 const late=counterOption(losses[1].c,losses[1].b)
 assert.deepEqual([late.id,late.place,late.move],[12,'forest','Electroweb'])
 const defeat=earlier('indigo-2'),plan=counterOption(defeat.c,defeat.b)
 assert.equal(defeat.ctx.league,3)
 assert.equal(plan.id,125)
 assert.equal(plan.place,'plant')
 assert.equal(plan.move,'Thunder')
 // The first Lance loss on the v48 team still recommends that legal attack.
 const initial=counterOption(forest.losses[1].c,forest.losses[1].b)
 assert.deepEqual([initial.id,initial.place,initial.move],[125,'plant','Thunder'])
 const tap=name=>page.locator('[data-act="'+name+'"]:visible').last().tap()
 const open=async state=>{
  await page.evaluate(data=>game.load(data),state)
  await wait(()=>game.page==='result')
  assert.deepEqual(await page.evaluate(()=>game.c),state.c)
 }
 const match=()=>page.locator('.retry-party').innerText()
 const fitted=async()=>{
  const overflow=await page.locator('.retry-party,.retry-actions,.dialog,.dialog-body').evaluateAll(es=>es.filter(el=>el.scrollWidth>el.clientWidth+1).map(el=>el.className))
  assert.deepEqual(overflow,[])
 }
 const checkCounter=async(defeat,id,place,move,label)=>{
  const plan=counterOption(defeat.c,defeat.b)
  assert.deepEqual([plan.id,plan.place,plan.move],[id,place,move])
  await open(defeat)
  await fitted()
  const tip=await match()
  assert.ok(tip.includes(label+' can learn '+move),tip)
  await tap('findCounter')
  await wait(id=>game.page==='dexEntry'&&game.entryId===id,id)
  await tap('result');await wait(()=>game.page==='result')
  assert.deepEqual(await page.evaluate(()=>game.c),defeat.c)
 }
 await checkCounter(moon.losses[1],25,'meadow','Thunder','Pikachu (Route 1 meadow)')
 await checkCounter(alternate.losses[0],39,'moon','Energy Ball','Jigglypuff (Mt. Moon)')
 for(const [path,id,place,move,label,hunts,final] of [
  [indigo,103,'r14','Solar Beam','Exeggutor (Route 14)',2,103],
  [moon,39,'moon','Energy Ball','Jigglypuff (Mt. Moon)',2,40],
  [run,125,'plant','Thunder','Electabuzz (Power Plant)',3,125],
  [forest,53,'r7','Skitter Smack','Persian (Route 7)',2,53],
  [alternate,131,'vermilion','Blizzard','Lapras (Vermilion City)',2,131]
 ]){
  const searches=[{id,place,hunts,caught:true}],study=[[id,place,move]]
  // These two parties also follow the next recommendation in the Safari Zone.
  if(path===indigo||path===alternate){
   searches.push({id:127,place:'safari',hunts:2,caught:true})
   study.push([127,'safari','X-Scissor'])
   assert.ok(path.c.hall.team.some(m=>m.id===127))
  }
  if(path===indigo)study.push([47,'PC','X-Scissor'])
  assert.deepEqual(path.log.leagueSearches,searches)
  assert.deepEqual(path.log.leagueStudy.map(p=>[p.id,p.from,p.move]),study)
  assert.ok(path.c.hall.team.some(m=>m.id===final&&getLearn(m).includes(move)))
  await checkCounter(path.losses[2],id,place,move,label)
 }
 const champion=forest.losses[3]
 assert.equal(champion.ctx.league,4)
 const bug=counterOption(champion.c,champion.b)
 assert.deepEqual([bug.id,bug.place,bug.move],[12,'forest','Bug Buzz'])
 assert.ok(indigo.c.hall.team.some(m=>m.id===47&&getLearn(m).includes('X-Scissor')))
 assert.ok(original.log.leagueStudy.some(v=>v.id===127&&v.from==='safari'&&v.move==='X-Scissor'))
 assert.ok(original.c.hall.team.some(m=>m.id===127))
 for(const [state,targets] of [[champion,['Alakazam']],[earlier('forest-2'),['Exeggutor','Alakazam']],[losses[1],['Exeggutor']]]){
  await open(state)
  await fitted()
  const message=await match()
  for(const name of ['Butterfree','Bug Buzz','Gyarados','Electroweb',...targets])assert.ok(message.includes(name),message)
 }
 await open(forest.losses[1])
 assert.match(await match(),/Electabuzz \(Power Plant\) can learn Thunder/)
 // This team's Magneton is underleveled. Its stored Magnemite has
 // Thunder equipped and is strong enough to answer Gyarados.
 const stored=earlier('indigo-4')
 const pcTip=counterOption(stored.c,stored.b)
 assert.equal(pcTip.m.id,81)
 assert.ok(!stored.c.order.includes(pcTip.index)&&stored.c.box[pcTip.index].moves.includes('Thunder'))
 await open(stored)
 assert.match(await match(),/Magnemite in your PC knows Thunder/)
 assert.ok((await match()).includes('Gyarados'))
 await open(defeat)
 for(const [width,height] of [[1440,900],[390,844],[844,390],[320,568],[568,320]]){
  await page.setViewportSize({width,height})
  await page.waitForTimeout(130)
  await fitted()
  const message=await match()
  assert.match(message,/Electabuzz \(Power Plant\) can learn Thunder/)
  for(const name of ['Gyarados','Aerodactyl'])assert.ok(message.includes(name))
  await page.locator('[data-act=findCounter]').scrollIntoViewIfNeeded()
  if([390,844].includes(width))await snap('kanto/league-advice-'+width)
  await tap('findCounter')
  await wait(()=>game.page==='dexEntry')
  assert.match(await page.locator('.dialog').innerText(),/Electabuzz/)
  await tap('result');await wait(()=>game.page==='result')
  assert.deepEqual(await page.evaluate(()=>game.c),defeat.c)
 }
 // A second copy of the run already has the counter in storage. The
 // same control should open the correct PC record instead of a trail.
 const pc=structuredClone(defeat)
 const existing=structuredClone(require('./fixtures/update41/indigo-4.json').c.box.find(m=>m.id===plan.id))
 assert.ok(existing.moves.includes(plan.move)&&getLearn(existing).includes(plan.move))
 existing.nickname='Dynamo'
 pc.c.box.push(existing)
 for(const k of ['seen','caught'])if(!pc.c[k].includes(existing.id))pc.c[k].push(existing.id)
 verify(pc.c,pc.b,pc.ctx)
 await open(pc)
 assert.match(await match(),/Dynamo/)
 await tap('findCounter');await wait(()=>game.page==='profile')
 assert.match(await page.locator('.dialog').innerText(),/Dynamo/)
 assert.deepEqual(await page.evaluate(()=>game.c),pc.c)
 console.log('Expert routes won with Exeggutor and Wigglytuff. Earlier saves won with Electabuzz, Persian, Pinsir and Lapras. Current and historical advice, real defeats, legal trails, PC alternatives, five layouts and cancellation passed.')
},1440,900,undefined,true)
