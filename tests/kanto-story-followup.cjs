// Revisit characters, doors and teams after the underlying quest state changes.
// Route checks intentionally go through the local panel on phones.
require('./kanto-story-driver.cjs')(async ui=>{
 const {page,assert,hit,action,tap,put,at,read,wait,reload,journal,view,renders,resize,devices,seed,clear,visit,state}=ui
 const {postgame}=await import('./kanto-fixtures.mjs')
 const {eight}=await import('./kanto-path.mjs')
 const {catalogByKey,contextOf}=await import('../src/story.js')
 const {contract,encounter}=await import('../src/campaign.js')
 const {enterLeague,leagueContext}=await import('../src/kanto/league.js')
 const {discoveries,claimDiscovery}=await import('../src/kanto/discoveries.js')
 const options={check:false}
 const stairs=async(key,c)=>{
  const ctx=key==='league'?leagueContext(c):contextOf(catalogByKey[key])
  const q=contract(c,ctx),b=encounter(c,ctx)
  await put(c,b,{...ctx,intro:true})
  await at('scene')
  const speaker=page.locator('.speech h2')
  const expected=key==='gym4'?'Koga':'Lorelei'
  const move=key==='gym4'?'Clear Smog':'Haze'
  assert.ok(q.details.includes(move))
  assert.ok(b.units.some(v=>v.side&&v.moves.includes(move)))
  assert.equal(await speaker.innerText(),expected)
  assert.equal(await page.evaluate(()=>game.b.desc),b.desc)
  await renders('field-'+expected)
  await hit('enterBattle');await wait(()=>game.ready&&!game.page&&!game.acting)
  assert.ok(await page.evaluate(k=>game.b.units.some(v=>v.side&&v.moves.includes(k)),move))
 }
 const c=seed()
 const badge=i=>{clear(c,'coach'+i,options);clear(c,'gym'+i,options)}
 // The same Journal card should describe the team the player will face,
 // even when another Gym was visited between scouting and the battle.
 const report=async(key,pattern,yes,name)=>{
  await put(c)
  const text=await journal(key)
  if(yes)assert.match(text,pattern)
  else assert.doesNotMatch(text,pattern)
  assert.ok(text.includes(contract(c,contextOf(catalogByKey[key])).details))
  await view(name)
 }
 await put(c)
 const locked=await journal('gym2')
 assert.match(locked,/Finish.*Vermilion Gym training/)
 assert.doesNotMatch(locked,/Low Sweep/)
 clear(c,'coach2',options)
 clear(c,'coach4',options)
 visit(c,'viridian')
 await report('gym2',/Low Sweep/,false,'surge-early')
 await report('gym4',/Clear Smog/,false,'koga-early')
 badge(0);badge(1);badge(3);badge(5)
 await report('gym2',/Low Sweep/,true,'surge-late')
 await report('gym4',/Weezing knows Clear Smog/,true,'koga-late')
 await renders('weezing-forecast')
 visit(c,'fuchsia')
 await stairs('gym4',c)
 const top=eight(seed(),options)
 assert.ok(enterLeague(top))
 await stairs('league',top)

 const home=seed()
 for(const i of [2,0,4,5,3,1,6])for(const k of ['coach','gym'])clear(home,k+i,options)
 visit(home,'pallet')
 await put(home);await hit('discoveries')
 assert.match(await page.locator('.post-letter').innerText(),/Seven.*Cinnabar Island/)
 await renders('mom-seventh')
 await hit('discovery:porch')
 assert.match(await read('discovery'),/Vermilion City/)
 await view('mom-first')
 await hit('collectFind:porch')
 await reload('world')
 assert.equal((await state()).discoveries.filter(k=>k==='porch').length,1)

 const road=seed()
 for(const k of ['bridge','harbor','raid','scope','fuji'])clear(road,k,options)
 assert.equal(road.badges.length,0)
 visit(road,'r12')
 await put(road);await hit('dex');await hit('entry:143');await hit('oakMon')
 await at('oak');await hit('oak:Tracking')
 const answer=await page.locator('.oak-speech').innerText()
 assert.match(answer,/Poké Flute.*Route 12.*catch Snorlax.*6 Badges/)
 await renders('snorlax-before')
 await hit('oakReturn');await at('dexEntry')
 for(const opened of [false,true]){
  if(opened)clear(road,'flute',options)
  for(const id of ['r12','r16']){
   visit(road,id)
   for(const size of devices){
    await resize(size)
    await put(road)
    if(await action('hubLocation').isVisible())await hit('hubLocation')
    const fold=page.locator('.k-fold[data-hub="paths"]:visible')
    if(!await fold.evaluate(el=>el.open))await tap(fold.locator('summary'))
    const note=fold.locator('.k-detail')
    await note.scrollIntoViewIfNeeded()
    if(opened){
     assert.match(await note.innerText(),id==='r12'?/pier is clear.*Lavender Town/:/Cycling Road is open.*Route 17/)
     assert.doesNotMatch(await note.innerText(),/sleep|block|Snorlax/i)
    }else assert.match(await note.innerText(),/sleeping/i)
    await view(id+(opened?'-open':'-blocked'))
   }
  }
 }
 const cave=postgame()
 clear(cave,'beacon',options)
 for(const k of ['amber','records','notes']){
  visit(cave,discoveries[k].place)
  assert.ok(claimDiscovery(cave,k))
 }
 visit(cave,'cave')
 await put(cave);await hit('discoveries');await hit('discovery:log')
 assert.match(await read('discovery'),/cavern echo/)
 assert.ok(!await action('collectFind:log').count())
 await view('recording-locked')
 ;(cave.observations??=[]).push('echo')
 await put(cave);await hit('discoveries');await hit('discovery:echo');await hit('collectFind:echo')
 await reload('world')
 await hit('discoveries');await hit('discovery:log')
 assert.match(await read('discovery'),/recording of Mewtwo inside the case/)
 await renders('recording-unlocked')
 await hit('collectFind:log')
 await reload('world')
 assert.equal((await state()).discoveries.filter(k=>k==='log').length,1)
 // Erika’s TM has a chance of dropping Sp. Def. Test the actual answer on
 // the phone as well as the combat forecast, including its stored transcript.
 const erika=seed(4,802)
 for(const key of ['coach3','gym3','mentor3',catalogByKey.mentor3.assist])clear(erika,key,options)
 const {moves}=await import('../src/rules.js')
 for(const size of devices){
  await resize(size)
  await put(erika)
  await hit('club:enter:gear');await hit('club:gear:people');await hit('club:call:7')
  await at('club-call')
  const details=page.locator('.cl-questions details',{hasText:'What should follow Energy Ball?'})
  await tap(details.locator('summary'))
  const answer=details.locator('p')
  await answer.scrollIntoViewIfNeeded()
  const expected=await answer.innerText()
  assert.ok(expected.includes(moves['Energy Ball'].stageChance+'% chance to lower Special Defense'))
  assert.match(expected,/If you see the drop/)
  const record=(await ui.book()).messages.find(m=>m.outgoing&&m.id===7)
  assert.ok(record.questions.some(([,a])=>a===expected))
  await view('erika-tm')
 }
 // A solved location must not ask returning players to solve it again.
 visit(home,'viridian')
 visit(road,'tower')
 const champion=postgame()
 visit(champion,'indigo')
 for(const [i,size] of devices.entries()){
  await resize(size)
  for(const [trip,pattern] of [[home,/Jenny’s investigation/],[road,/Cubone are safe/],[champion,/defend your title/]]){
   await put(trip)
   if(i===1)await reload('world')
   if(await action('hubLocation').isVisible())await hit('hubLocation')
   const fold=page.locator('.k-fold[data-hub="paths"]:visible')
   if(!await fold.evaluate(el=>el.open))await tap(fold.locator('summary'))
   const note=fold.locator('.k-detail')
   await note.scrollIntoViewIfNeeded()
   assert.match(await note.innerText(),pattern)
   await view('return-'+trip.place,{scrollDetail:true})
   const objective=page.locator('.k-priority:visible').first()
   if(await objective.count())await objective.scrollIntoViewIfNeeded()
   await view('recenter-'+trip.place,{capture:false})
  }
  await hit('journal');await at('journal');await hit('gyms');await at('gyms')
  assert.match(await page.locator('.k-gym-note').innerText(),/Welcome back, Champion/)
  await view('return-leaders')
 }
 console.log('Verified early and late Gym advice, two reset users, homecoming, both Route 12 and Route 16 shortcuts, and the cave recording across reloads')
})
