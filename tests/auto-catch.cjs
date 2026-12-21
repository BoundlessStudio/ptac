require('./launch.cjs')(async({cmd,page,assert,ready,wait})=>{
 await cmd('menu');await cmd('settings')
 const select=page.locator('select[data-opt="autoCatch"]')
 assert.equal(await select.inputValue(),'Tracked & Shiny')
 assert.deepEqual(await select.locator('option').allTextContents(),['Off','Tracked & Shiny','Unregistered','All Wild'])
 for(const mode of ['Off','All Wild','Unregistered']){
  await select.selectOption(mode)
  assert.equal(await page.evaluate(()=>JSON.parse(localStorage.getItem('pwt-options')).autoCatch),mode)
 }
 await page.reload();await ready()
 assert.equal(await page.evaluate(()=>game.settings.autoCatch),'Unregistered')
 await cmd('menu');await cmd('retire');await cmd('leave');await wait(()=>game.page==='world')
 await cmd('explore');await cmd('deploy');await wait(()=>game.player()&&!game.page)
 const uid=await page.evaluate(()=>{
  const v=game.b.units.filter(v=>v.wild)[1]
  v.hp=1
  game.b.trailUid=v.uid
  return v.uid
 })
 const bag=await page.evaluate(()=>{const bag=game.b.bag;game.b.bag={};return bag})
 await cmd('auto');await cmd('approveAuto')
 await wait(()=>!game.auto&&game.player()&&document.querySelector('#toast').innerText.includes('No Poké Balls'))
 await wait(()=>!document.querySelector('#toast').classList.contains('on'))
 const watch=page.locator('#hud .obj.catch-watch')
 assert.match(await watch.innerText(),/Auto paused.*No Poké Balls/s)
 assert.match(await page.evaluate(()=>game.b.log[0]),/Auto paused.*No Poké Balls/)
 await watch.tap()
 assert.match(await page.locator('.catch-detail').first().innerText(),/Auto paused.*No Poké Balls/)
 await cmd('close')
 await page.evaluate(stock=>{game.b.bag=stock},bag)
 await cmd('auto');await wait(()=>game.page==='autoTrail')
 assert.match(await page.locator('#modal').innerText(),/Auto Catch will try for/)
 await cmd('approveAuto')
 await wait(id=>game.b.captured.includes(id),uid)
 assert.equal(await page.evaluate(()=>game.autoPause),null)
 assert.equal(await page.evaluate(id=>game.autoThrows.get(id),uid),1)
 console.log('Auto Catch settings, reload, tracked throw and capture passed.')
},390,844,require('./seeded.cjs')(483),true)
