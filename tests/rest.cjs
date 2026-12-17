require('./launch.cjs')(async({cmd,page,wait,ready,snap,assert})=>{
 const at=key=>wait(k=>game.page===k,key)
 const read=()=>page.evaluate(()=>JSON.stringify(game.c))
 const stamp=()=>page.evaluate(()=>[game.c.day,game.c.hour,game.c.log.filter(s=>s.includes('Rested in')).length])
 const open=async()=>{
  await cmd('rest');await at('restCheck')
  assert.equal(await page.evaluate(()=>document.activeElement.dataset.act),'cancelRest')
 }
 const fit=async()=>{
  assert.deepEqual(await page.locator('.rest-dialog,.rest-summary,.rest-dialog .foot,.rest-dialog .dialog-body').evaluateAll(els=>els.filter(el=>el.scrollWidth>el.clientWidth+1).map(el=>el.className)),[])
  assert.ok(await page.locator('.rest-dialog .foot button').evaluateAll(els=>els.length===2&&els.every(el=>{
   const r=el.getBoundingClientRect()
   return r.width>45&&r.height>=32&&r.bottom<=innerHeight+1&&r.top>=0&&el.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2))
  })))
 }
 await cmd('menu');await cmd('retire');await cmd('leave');await at('world')
 const first=await read()
 const rest=page.locator('.rest-map')
 assert.match(await rest.innerText(),/End day/)
 await snap('growth/end-day-map')
 // Every click reopens at the same clock. Enter on the default button cancels.
 for(let n=0;n<5;n++){
  await open()
  assert.match(await page.locator('.rest-summary').innerText(),/Day 1 · 09:00[\s\S]+Day 2 · 07:00/)
  if(n===0){
   await page.waitForFunction(()=>!document.querySelector('[data-act="confirmRest"]').disabled)
   await snap('growth/end-day')
   await page.keyboard.press('Enter')
  }else if(n===1)await page.keyboard.press('Escape')
  else if(n===2)await cmd('cancelRest')
  else if(n===3)await page.keyboard.press('Space')
  else await page.locator('.rest-dialog header button').click()
  await at('world')
  assert.equal(await read(),first)
 }
 // Even two rapid activations on different buttons do not confirm the rest.
 const ignored=await page.evaluate(()=>{
  document.querySelector('.rest-map').click()
  const button=document.querySelector('[data-act="confirmRest"]')
  button.click();button.click()
  return button.disabled&&game.page==='restCheck'
 })
 assert.ok(ignored)
 assert.equal(await read(),first)
 await page.reload();await ready();await at('world')
 assert.equal(await read(),first)
 for(const [width,height] of [[320,625],[390,844],[844,390],[768,1024],[1366,768]]){
  await page.setViewportSize({width,height})
  await page.waitForTimeout(130)
  await rest.dblclick({delay:18})
  const modal=await page.evaluate(()=>game.page)
  assert.ok(['restCheck','world'].includes(modal),modal)
  assert.equal(await read(),first)
  if(modal==='world')await open()
  await fit()
  if(width===390||width===844){
   await page.waitForFunction(()=>!document.querySelector('[data-act="confirmRest"]').disabled)
   await snap('growth/rest-'+width)
  }
  await cmd('cancelRest');await at('world')
  assert.equal(await read(),first)
 }
 await open()
 await page.waitForFunction(()=>!document.querySelector('[data-act="confirmRest"]').disabled)
 await page.evaluate(()=>{
  const confirm=document.querySelector('[data-act="confirmRest"]')
  confirm.click();confirm.click()
 })
 await at('world')
 assert.deepEqual(await stamp(),[2,7,1])
 await open()
 assert.match(await page.locator('.rest-dialog').innerText(),/full day \(24 hours\)/)
 await cmd('cancelRest')
 await page.reload();await ready();await at('world')
 assert.deepEqual(await stamp(),[2,7,1])
 await cmd('centre');await cmd('rest:dusk');await at('restCheck')
 assert.match(await page.locator('.rest-dialog').innerText(),/Day 2 · 19:00/)
 await page.keyboard.press('Escape');await at('centre')
 assert.deepEqual(await stamp(),[2,7,1])
 await cmd('rest:dusk');await cmd('confirmRest');await at('world')
 assert.deepEqual(await stamp(),[2,19,2])
 await cmd('centre');await cmd('rest:dusk')
 assert.match(await page.locator('.rest-dialog').innerText(),/End day 2\?/)
 await cmd('cancelRest');await at('centre')
 await cmd('rest');await cmd('confirmRest');await at('world')
 assert.deepEqual(await stamp(),[3,7,3])
 // Check pre-dawn wording in a disposable profile.
 await page.evaluate(()=>{game.c.hour=3;game.world()})
 assert.match(await rest.innerText(),/Rest to 07:00/)
 await open()
 assert.match(await page.locator('.rest-dialog h2').innerText(),/Rest until 07:00/)
 assert.match(await page.locator('.rest-dialog').innerText(),/Day 3 · 07:00/)
 await cmd('confirmRest')
 assert.deepEqual(await stamp(),[3,7,4])
 console.log('End day confirmation passed at five sizes. Enter, Space, Cancel, Escape, Back, rapid taps and reload preserved time. Confirm advanced exactly once. Dawn, dusk and full-day rests matched the preview.')
})
