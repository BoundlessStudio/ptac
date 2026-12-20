// Two Expert routes from the all-orders sweep diverge after Misty.
// Real fights and the actual loss screen decide whom to track.
require('./launch.cjs')(async({page,wait,assert,snap})=>{
 const {playJourney}=await import('./kanto-player.mjs')
 const {save,verify}=await import('./kanto-path.mjs')
 const {counterOption}=await import('../src/matchup-ui.js')
 const {getLearn}=await import('../src/roster.js')
 let firstTwo
 function journey(remaining){
  const losses=[],order=[0,1,...remaining]
  let checkpoint=firstTwo,run
  for(let n=checkpoint?3:1;n<=7;n++){
   run=playJourney({id:1,pick:69,profile:'trained',difficulty:'Expert',route:'Research',path:'Research',
    seed:900738903,order,fieldTips:true,compact:true,leagueStudy:true,
    onBattle({c,b,ctx}){
     if(ctx.league!=null&&b.end==='loss'){
      verify(c,b,ctx)
      losses.push(structuredClone(save(c,b,ctx)))
     }
    },checkpoint,stopAfter:n===7?undefined:n})
   checkpoint=JSON.stringify(save(run.c))
   if(n===2)firstTwo=checkpoint
  }
  assert.deepEqual(run.c.badges,[...order,7])
  assert.ok(run.c.hall&&losses.filter(row=>row.ctx.league===4).length>=2)
  assert.ok(run.log.battles.slice(-5).every((row,i)=>row.league===i&&row.won))
  return {...run,losses}
 }
 // Exercise both paths on current combat, then load actual Update 41
 // results from these routes to keep the original encounters covered.
 const run=journey([2,3,5,4,6]),{losses}=run
 const forest=journey([4,3,6,2,5])
 const {restoreSave}=await import('../src/saves.js')
 const earlier=key=>restoreSave(require('./fixtures/update41/'+key+'.json'))
 assert.equal(losses[0].ctx.league,3)
 assert.equal(losses[2].ctx.league,4)
 const late=counterOption(losses[2].c,losses[2].b)
 assert.deepEqual([late.id,late.place,late.move],[12,'forest','Electroweb'])
 assert.ok(run.log.leagueStudy.some(v=>v.id===late.id&&v.from===late.place&&v.move===late.move))
 assert.ok(run.c.hall.team.some(m=>m.id===12&&['Bug Buzz','Electroweb'].every(k=>m.moves.includes(k)&&getLearn(m).includes(k))))
 const defeat=earlier('indigo-2'),plan=counterOption(defeat.c,defeat.b)
 assert.equal(defeat.ctx.league,3)
 assert.equal(plan.id,125)
 assert.equal(plan.place,'plant')
 assert.equal(plan.move,'Thunder')
 // The current first Lance loss still recommends that legal attack.
 const initial=counterOption(losses[0].c,losses[0].b)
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
 const champion=forest.losses[2]
 assert.equal(champion.ctx.league,4)
 const bug=counterOption(champion.c,champion.b)
 assert.deepEqual([bug.id,bug.place,bug.move],[12,'forest','Bug Buzz'])
 assert.ok(forest.log.leagueSearches.some(v=>v.id===bug.id&&v.place===bug.place&&v.caught))
 assert.ok(forest.log.leagueStudy.some(v=>v.id===25&&v.from==='PC'&&v.move==='Thunderbolt'))
 assert.ok(forest.c.hall.team.some(m=>m.id===26))
 for(const state of [champion,earlier('forest-2'),losses[2]]){
  await open(state)
  await fitted()
  const message=await match()
  for(const name of ['Butterfree','Bug Buzz','Gyarados','Electroweb'])assert.ok(message.includes(name),message)
  if(state!==losses[2])for(const name of ['Exeggutor','Alakazam'])assert.ok(message.includes(name),message)
 }
 await open(losses[0])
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
 console.log('Expert 0123546 and 0143625 reached the title with Butterfree and Raichu. Updated and Update 41 advice for Electabuzz, Butterfree and Magnemite checked. Real defeats, legal trails, PC alternatives, five layouts and cancellation passed.')
},1440,900,undefined,true)
