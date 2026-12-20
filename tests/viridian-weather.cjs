// Try the offer after a real blackout, then repeat with a compatible PC partner.
require('./launch.cjs')(async({page,wait,assert,snap})=>{
 const {sandRun}=await import('./viridian-weather.mjs')
 const {prepareExpedition}=await import('../src/campaign.js')
 const {loss,stored}=sandRun()
 for(const [width,height] of [[1366,768],[320,568],[844,390]]){
  await page.setViewportSize({width,height})
  for(const entry of [loss,stored]){
   const pc=entry===stored
   // PC opens via the local map, which prepares that day's hunt once.
   // Cover both a new draw and an existing group, with no reroll or payment.
   if(pc&&width<1000)prepareExpedition(entry.c)
   const expected=structuredClone(entry.c)
   if(pc)prepareExpedition(expected)
   await page.evaluate(data=>game.load(data),entry)
   await wait(()=>game.page==='result')
   const tip=page.locator('.retry-party')
   await tip.scrollIntoViewIfNeeded()
   assert.match(await tip.innerText(),pc?/Bring Nimbus from your PC.+Hydro Pump/:/Track Poliwrath in Cerulean City.+Hydro Pump/)
   assert.match(await tip.innerText(),/Solar Beam needs a turn to charge in sand/)
   assert.deepEqual(await page.locator('.retry-party,.retry-actions,.dialog,.dialog-body').evaluateAll(es=>es.filter(e=>e.scrollWidth>e.clientWidth+1).map(e=>e.className)),[])
   const find=tip.locator('[data-act=findCounter]')
   await find.scrollIntoViewIfNeeded()
   await page.waitForTimeout(110)
   await snap('kanto/viridian-weather-'+(pc?'pc-':'wild-')+width)
   if(width>=1000)await find.press('Enter')
   else await find.tap()
   if(pc){
    await wait(()=>game.page==='profile')
    assert.match(await page.locator('.dialog').innerText(),/Nimbus/)
   }else{
    await wait(()=>game.page==='dexEntry'&&game.entryId===62)
    await page.locator('[data-act=result]:visible').tap()
    await wait(()=>game.page==='result')
    assert.match(await tip.innerText(),/Hydro Pump/)
   }
   assert.deepEqual(await page.evaluate(()=>game.c),expected)
  }
 }
 console.log('Viridian retry from the Cerulean trail and PC. Earned loss, keyboard, touch, three layouts, reserve identity and expedition preservation passed.')
},1366,768,undefined,true)
