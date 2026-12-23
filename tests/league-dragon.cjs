// Itineraries 62 and 120. Reproduce the advice on the actual result screen instead
// of injecting a new party, the encounter or a winning save.
require('./launch.cjs')(async({page,wait,assert,snap})=>{
 const {playJourney}=await import('./kanto-player.mjs')
 const {save,verify}=await import('./kanto-path.mjs')
 const {counterOption}=await import('../src/matchup-ui.js')
 const {pinTrail}=await import('../src/trails.js')
 const {createMon,getLearn,species:dex,evolve}=await import('../src/roster.js')
 const {recallMove}=await import('../src/move-reminder.js')
 const {availablePool}=await import('../src/kanto/populations.js')
 const {landmarks}=await import('../src/kanto/atlas.js')
 const {trailTo}=await import('../src/kanto/travel.js')
 require('node:fs').mkdirSync('.work/kanto',{recursive:true})
 const {restoreSave}=await import('../src/saves.js')
 const earlier=key=>restoreSave(require('./fixtures/update41/'+key+'.json'))
 // Both previous recommendations remain viable choices. Check their
 // retention explicitly even if the current planner selects another type.
 for(const [id,target,move='Thunder'] of [[147,148],[25,26],[98,99,'Whirlpool']]){
  const m=recallMove(createMon(id,50),0,move)
  assert.ok(evolve(m,dex[id].evolutions[0],{bag:{'Thunder Stone':1}}))
  assert.equal(m.id,target)
  assert.ok(m.moves.includes(move)&&getLearn(m).includes(move))
 }
 const standard={id:1,pick:19,profile:'trained',difficulty:'Standard',route:'Research',path:'Rescue',
  seed:4121395450,late:true,order:[6,2,5,1,4,0,3]}
 for(const {sample,stages,species,place,move,hunts,label,tag} of [
  {sample:{...standard,directOpening:true},stages:[4,4,4,4,4],species:12,place:'forest',move:'Bug Buzz',hunts:5,
    label:'Butterfree (Viridian Forest) can learn Bug Buzz',tag:'champion-butterfree'},
  {sample:standard,stages:[4,4,4],species:114,place:'pallet',move:'Solar Beam',hunts:3,
    label:'Tangela (Pallet Town) can learn Solar Beam',tag:'champion-tangela'},
  {sample:{id:1,pick:69,profile:'natural',difficulty:'Expert',route:'League',path:'Research',
    seed:2862222191,late:true,order:[1,0,6,5,4,3,2]},stages:[2,3,3,...Array(10).fill(4)],species:125,place:'plant',move:'Thunder',hunts:4,
    label:'Electabuzz (Power Plant) can learn Thunder',tag:'lance-electabuzz'}
 ]){
  const losses=[],opening=[]
  const {c,log}=playJourney({...sample,fieldTips:true,compact:true,leagueStudy:true,
   onBattle({c,ctx,b,stats}){
    if(ctx.expedition&&!c.badges.length)opening.push(...stats.setups)
    if(ctx.league!=null&&!stats.won){
     verify(c,b,ctx)
     losses.push(structuredClone(save(c,b,ctx)))
    }
   }})
  // The retry planner acts after the third League loss, even if the
  // player made it past Lance on a subsequent run.
  assert.deepEqual(losses.map(s=>s.ctx.league),stages)
  assert.deepEqual(c.badges,[...sample.order,7])
  assert.equal(c.ending,sample.route)
  assert.equal(opening.length>0,!sample.directOpening)
  const searches=[{id:species,place,hunts,caught:true}],study=[[species,place,move]]
  if(sample.difficulty==='Expert'){
   searches.push({id:12,place:'forest',hunts:2,caught:true},{id:127,place:'safari',hunts:2,caught:true})
   study.push([12,'forest','Bug Buzz'],[127,'safari','X-Scissor'])
   assert.ok(c.hall.team.some(m=>m.id===127&&m.moves.includes('X-Scissor')))
  }
  assert.deepEqual(log.leagueSearches,searches)
  assert.deepEqual(log.leagueStudy.map(p=>[p.id,p.from,p.move]),study)
  // Only the fixed habitats require reserve training. The Safari Zone
  // can still produce a partner ready for the League on the first catch.
  for(const {id,place} of searches.filter(s=>s.place!=='safari')){
   const recruit=c.box.find(m=>m.id===id&&m.met?.place===place)
   const [lo,hi]=place==='plant'?[34,40]:place==='pallet'?[2,4]:[3,6]
   assert.ok(recruit.met.level>=lo&&recruit.met.level<=hi&&recruit.level>=47)
   assert.ok(log.battles.some(b=>b.key==='hunt'&&b.label.includes('Route 22')&&b.party.at(-1)[0]===id))
  }
  if(species!==114)assert.ok(c.hall.team.some(m=>m.id===12&&['Bug Buzz','Electroweb'].every(k=>m.moves.includes(k)&&getLearn(m).includes(k))))
  const equipped=species===114?'Seed Bomb':move
  assert.ok(c.hall.team.some(m=>m.id===species&&m.moves.includes(equipped)&&getLearn(m).includes(move)))
  assert.ok(log.battles.slice(-5).every((row,i)=>row.league===i&&row.won))
  const cases=[[losses[2],species,place,move,label,tag]]
  // Keep the original advice checks on real defeats earned before the
  // habitat split, alongside the recommendations from the new journeys.
  const prior=key=>restoreSave(require('./fixtures/wild-levels/'+key+'.json'))
  if(sample.difficulty==='Expert')cases.push(
   [prior('agatha-lapras'),131,'vermilion','Blizzard','Lapras (Vermilion City) can learn Blizzard','agatha-lapras'],
   [losses[7],12,'forest','Bug Buzz','Butterfree (Viridian Forest) can learn Bug Buzz','expert-butterfree'],
   [earlier('dragon2-0'),131,'vermilion','Thunderbolt','Lapras (Vermilion City) can learn Thunderbolt','lance-lapras'],
   [earlier('dragon2-2'),120,'cerulean','Hydro Pump','Staryu (Cerulean City) can learn Hydro Pump','champion-staryu'])
  else if(sample.directOpening)cases.push([earlier('dragon1-2'),125,'plant','Thunder','Electabuzz (Power Plant) can learn Thunder','champion-electabuzz'])
  else cases.push([prior('champion-krabby'),98,'bill','Whirlpool','Krabby (Sea Cottage) can learn Whirlpool','champion-krabby'])
  for(const [defeat,species,place,move,label,tag] of cases){
   const plan=counterOption(defeat.c,defeat.b)
   assert.deepEqual([plan.id,plan.place,plan.move],[species,place,move])
   assert.ok(!defeat.c.box.some(m=>m.id===species))
   assert.ok(availablePool(defeat.c,landmarks[place]).includes(species))
   assert.ok(!trailTo(defeat.c,place).blocked)
   assert.ok(getLearn({id:species,level:Math.max(...defeat.b.units.map(u=>u.level))-6}).includes(move))
   const tracked=structuredClone(defeat.c)
   if(tracked.trail!==species)assert.ok(pinTrail(tracked,species))
   const action=name=>page.locator('[data-act="'+name+'"]:visible').last()
   const open=async()=>{
    await page.evaluate(data=>game.load(data),defeat)
    await wait(()=>game.page==='result')
    assert.deepEqual(await page.evaluate(()=>game.c),defeat.c)
   }
   for(const [w,h] of [[1366,768],[390,844],[844,390],[320,568],[568,320]]){
    await page.setViewportSize({width:w,height:h})
    await open()
    await action('findCounter').scrollIntoViewIfNeeded()
    const text=await page.locator('.retry-party').innerText()
    assert.ok(text.includes(label),text)
    assert.deepEqual(await page.locator('.retry-party,.retry-actions,.dialog,.dialog-body').evaluateAll(es=>es.filter(e=>e.scrollWidth>e.clientWidth+1).map(e=>e.className)),[])
    if(w===390||w===1366)await snap('kanto/'+tag+'-'+w)
    if(w>=1000)await action('findCounter').press('Enter')
    else await action('findCounter').tap()
    await wait(id=>game.page==='dexEntry'&&game.entryId===id,species)
    assert.deepEqual(await page.evaluate(()=>game.c),defeat.c)
    const pin=action('pinTrail:'+species)
    assert.equal(await pin.getAttribute('aria-pressed'),String(defeat.c.trail===species))
    if(defeat.c.trail!==species)await pin.tap()
    await wait(id=>game.c.trail===id,species)
    assert.equal(await action('pinTrail:'+species).getAttribute('aria-pressed'),'true')
    await action('result').tap()
    await wait(()=>game.page==='result')
    assert.deepEqual(await page.evaluate(()=>game.c),tracked)
   }
   console.log(sample.difficulty,sample.order.join(''),label,'· 5 layouts · plan and state verified')
  }
 }
},1366,768,undefined,true)
