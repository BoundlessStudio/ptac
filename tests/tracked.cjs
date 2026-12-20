require('./launch.cjs')(async({cmd,page,assert,ready,wait,snap})=>{
 const {huntParty}=await import('./kanto-fixtures.mjs')
 const {save}=await import('./kanto-path.mjs')
 const c=huntParty(8)
 c.trail=10;c.clues={10:2}
 await page.evaluate(d=>game.load(d),save(c))
 await wait(()=>game.page==='world')
 assert.equal(await page.locator('.k-wild b').textContent(),'Tracks of Metapod')
 assert.equal(await page.locator('.k-wild small').textContent(),'In this group')
 await cmd('explore')
 assert.deepEqual(await page.locator('.wild-intro b').allTextContents(),['Metapod','Weedle','Caterpie'])
 await cmd('deploy');await ready()
 const uid=await page.evaluate(async()=>{
  // Isolate the final encounter and place it within reach of both Catch and an attack.
  const b=game.b,q=b.units.find(v=>v.uid===b.trailUid)
  for(const v of b.units)if(v.side&&v!==q)v.hp=0
  b.cur=1;b.seed=1972
  const player=b.units[0]
  player.at=b.time;player.i=47;q.i=49;q.hp=1
  for(const i of [47,48,49])Object.assign(b.tiles[i],{kind:'road',h:1,prop:''})
  await game.stage.sync();game.begin()
  return q.uid
 })
 await page.reload();await ready()
 assert.equal(await page.evaluate(()=>game.b.trailUid),uid)
 assert.match(await page.locator('#tags').innerText(),/Tracked/i)
 await cmd('auto');await wait(()=>game.page==='autoTrail')
 await cmd('close')
 assert.equal(await page.evaluate(()=>game.auto),false)
 await cmd('skills');await cmd('aim:Thunderbolt');await cmd('aimAt:'+uid)
 await wait(()=>game.projection?.trailRisk)
 await snap('tracked')
 assert.match(await page.locator('#float').innerText(),/knock out Caterpie/)
 await page.evaluate(()=>document.activeElement.blur())
 await page.keyboard.press('Enter')
 assert.equal(await page.evaluate(()=>game.acting),false)
 assert.equal(await page.evaluate(()=>document.activeElement.dataset.act),'confirm')
 await cmd('back');await cmd('capture');await cmd('aim:Poké Ball');await cmd('aimAt:'+uid)
 const catchUI=await page.locator('#float').innerText()
 assert.match(catchUI,/Tracked · Catch chance/)
 assert.match(catchUI,/New Pokédex entry · Will join your party/)
 assert.match(catchUI,/Throw · 83%/)
 await cmd('confirm');await wait(()=>game.page==='result')
 assert.match(await page.locator('.new-partner').innerText(),/Caterpie/)
 assert.equal(await page.evaluate(()=>game.c.box.at(-1).met.ball),'Poké Ball')
 await cmd('review');await wait(()=>game.page==='world')
 await page.reload();await ready()
 assert.ok(await page.evaluate(()=>!game.c.trail&&game.c.caught.includes(10)&&game.c.box.some(v=>v.id===10)))
 console.log('Found the tracked species, reloaded it, declined Auto, checked the knockout warning and caught it.')
},1500,920,require('./seeded.cjs')(483))

