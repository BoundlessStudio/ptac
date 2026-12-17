require('./launch.cjs')(async({page,snap,wait,cmd,ready,assert})=>{
 const is=key=>wait(k=>game.page===k,key)
 const clear=async()=>{await page.evaluate(()=>{game.b.reason='Cleared';game.b.end='win';game.begin()});await is('result');await cmd('review')}
 await cmd('menu');await cmd('retire');await cmd('leave');await is('world')
 await snap('atlas');await cmd('brief:main:0');await snap('brief')
 await cmd('deploy');await ready();await clear()
 await snap('prologue');await cmd('nextLine');await cmd('world');await is('world')
 await page.reload();await ready();await is('world')
 await cmd('quests');await snap('quests');await cmd('world')
 await cmd('centre');await cmd('rest');await cmd('confirmRest')
 await cmd('journal');await cmd('journal:factions');await cmd('world')
 for(let n=1;n<5;n++){
  if(n===4){await cmd('region:1');await cmd('travel:1:1');if(await page.evaluate(()=>game.page==='brief'))await cmd('world')}
  await cmd('brief:main:'+n);await is('brief')
  if(n===3)await snap('gym')
  await cmd('deploy');await ready();await is('scene')
  if(n===1){
   await snap('orchard')
   assert.ok(await page.locator('#hud').isHidden())
   await page.keyboard.press('Enter')
   await wait(()=>game.script.step===1)
   await page.waitForTimeout(850);await snap('orchard2')
  }
  await cmd('enterBattle');await is('')
  assert.ok(await page.locator('#hud').isVisible())
  assert.equal(await page.evaluate(()=>game.stage.shot),null)
  await clear()
  if(n===2){await snap('decision');await cmd('decide:2:Commons');await cmd('world')}
  await is('world')
 }
 assert.equal(await page.evaluate(()=>game.c.done.length),5)
 assert.equal(await page.evaluate(()=>game.c.badges.length),1)
 assert.equal(await page.evaluate(()=>game.c.bond.Commons),2)
 await snap('strand')
 console.log('OK • stories, travel and reload')
})

