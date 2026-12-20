require('./kanto-story-driver.cjs')(async ui=>{
 const {page,wait,assert,hit,at,put,read,reload,view,renders,resize,devices,seed,clear,rocketRoute,state,journal}=ui
 const {catalogByKey,contextOf,cast}=await import('../src/story.js')
 const {fresh,clearBattle,eight,allContent}=await import('./kanto-path.mjs')
 const {postgame}=await import('./kanto-fixtures.mjs')
 const {encounter}=await import('../src/campaign.js')
 const {closingLine}=await import('../src/kanto/plot.js')
 const {missionAt}=await import('../src/kanto/progress.js')
 const {enterLeague,leagueContext}=await import('../src/kanto/league.js')
 const photo=async (sel,id)=>{
  const box=page.locator(sel)
  assert.equal((await box.locator('h2,h3').first().textContent()).trim(),cast[id][0])
  const pic=box.locator('img').first()
  await pic.scrollIntoViewIfNeeded()
  const found=await pic.evaluate(async el=>{await el.decode();return [el.naturalWidth,el.naturalHeight]})
  assert.ok(found.every(n=>n>0))
 }
 for(const id of [1,4,7,25]){
  const c=fresh(id,88)
  const ctx={main:0,intro:true},b=encounter(c,ctx)
  await put(c,b,ctx);await at('scene')
  await photo('.speech',1)
  await hit('nextLine');await photo('.speech',0)
  const msg=await read('scene')
  if(id===25){
   assert.match(msg,/Iron Tail with Pikachu.*Eevee will use Tackle/)
   assert.doesNotMatch(msg,/both use Tackle/)
   await renders('oak-pikachu')
   await reload('scene')
   assert.match(await read('scene'),/Iron Tail/)
  }else assert.match(msg,/both use Tackle/)
  await hit('enterBattle')
  await wait(()=>!game.page&&!game.acting&&game.player())
  assert.deepEqual(await page.evaluate(()=>game.b.units.map(u=>u.moves)),b.units.map(u=>u.moves))
  if(id===25)await view('pallet-duel')
 }
 console.log('All four starters entered the field with the moves Oak taught.')
 const c=seed(25,93)
 for(const key of rocketRoute){
  const watch=['fossils','takeover'].includes(key)
  const {b,ctx}=clear(c,key,{hold:watch,check:false})
  if(!watch)continue
  const [id,line]=closingLine(missionAt(c,catalogByKey[key]))
  await put(c,b,ctx)
  await at('result');await hit('review');await at('choice')
  await photo('.region-title',id)
  assert.equal((await read('choice')).split(line).length,2)
  await renders('handoff-'+key)
  await reload('result')
  await hit('review')
  assert.equal((await read('choice')).split(line).length,2)
  await hit('chooseGroup:Rescue')
  await at('choiceReview')
  await hit('choice');await at('choice')
  assert.equal((await state()).bag['Master Ball']||0,key==='takeover'?1:0)
  const {decide}=await import('../src/campaign.js')
  assert.ok(decide(c,ctx.main,'Rescue'))
 }
 console.log('Jenny and Bill handoffs visible once on choice, reload and return from confirmation.')
 const complete=allContent(postgame(),{check:false})
 for(const [i,key] of ['ambush','bridge','raid','executive','signal','takeover'].entries()){
  await resize(devices[i%devices.length])
  await put(complete)
  const q=catalogByKey[key],[id,line]=closingLine(missionAt(complete,q))
  const body=await journal(key,q.side?'requests':'story')
  assert.ok(body.includes(line))
  assert.equal(id,key==='takeover'?12:3)
  await photo('.region-title',id)
  if(key==='ambush')await renders('ambush-journal')
  else await view('journal-'+key)
 }
 console.log('Six Journal handoffs checked, including names, portraits and closing text.')
 const league=eight(seed(25,94),{check:false})
 for(const rematch of [false,true]){
  assert.ok(enterLeague(league))
  for(let i=0;i<5;i++){
   const ctx=leagueContext(league)
   const {b,q}=clearBattle(league,ctx)
   await resize(devices[(i+Number(rematch))%devices.length])
   await put(league,b,ctx)
   const msg=await read('result')
   assert.equal(msg.split(q.closing).length,2)
   assert.doesNotMatch(msg,/first battle in Pallet|Oak’s yard/i)
   await photo('.league-farewell',q.speaker)
   const key='league-'+(rematch?'defense-':'first-')+i
   if(i===4){
    await renders(key)
    await reload('result')
    assert.equal((await read('result')).split(q.closing).length,2)
    if(!rematch){await hit('review');await at('ending');await view('epilogue')}
   }else await view(key)
  }
 }
 console.log('Five League farewells and five title-defense farewells checked through conclusion and reload.')
})
