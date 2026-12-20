// The turn underneath a dialog must never become a keyboard target.
require('./launch.cjs')(async({page,cmd,assert,wait})=>{
 const press=key=>page.keyboard.press(key)
 const phase=key=>wait(k=>game.page===k,key)
 const focused=()=>page.evaluate(()=>document.activeElement.dataset.act||document.activeElement.id)
 const inside=()=>page.evaluate(()=>!!document.activeElement.closest('#modal [role=dialog]'))
 const battle=()=>page.evaluate(()=>JSON.stringify([game.b.time,game.b.round,game.b.cur,game.b.log,game.c]))
 // Each tab list contributes one tab stop. Arrow keys move between tabs.
 const controls=page.locator('#modal button:enabled:visible:not([tabindex="-1"])')
 async function cycle(){
  assert.ok(await inside())
  // Includes menus, confirmations, Pokégear, Oak and Journal. The game
  // must neither close nor remount a dialog when its surroundings are hit.
  const current=await page.locator('#modal [role=dialog]').elementHandle()
  const {x,y}=await require('./dialog-backdrop.cjs')(page)
  await page.mouse.click(x,y)
  assert.ok(await current.evaluate(node=>node.isConnected),'dialog changed after backdrop click')
  assert.ok(await inside(),'keyboard focus lost after backdrop click')
  await current.dispose()
  const first=controls.first(),last=controls.last()
  await first.focus()
  await press('Shift+Tab')
  assert.ok(await last.evaluate(e=>e===document.activeElement),'Reverse Tab escaped the dialog at '+await focused())
  await press('Tab')
  assert.ok(await first.evaluate(e=>e===document.activeElement),'Tab escaped the dialog at '+await focused())
  await page.locator('#stage').evaluate(el=>el.focus())
  assert.ok(await inside())
  await page.locator('#hud [data-act=wait]').first().evaluateAll(els=>els[0]?.focus())
  assert.ok(await inside())
 }
 for(const [width,height] of [[1440,900],[390,844],[844,390]]){
  await page.setViewportSize({width,height})
  await page.waitForTimeout(200)
  const before=await battle()
  if(width===1440){
   // A right-button press starts a captured board gesture. Opening a
   // menu before release must cancel it, even over an empty cell.
   const point=await page.evaluate(()=>{
    for(const t of game.b.tiles){
     const p=game.stage.point(t,.04)
     if(document.elementFromPoint(p.x,p.y)===game.canvas&&!game.b.units.some(u=>!u.reserve&&u.i===t.i))return {x:p.x,y:p.y}
    }
   })
   assert.ok(point)
   await page.mouse.move(point.x,point.y)
   await page.mouse.down({button:'right'})
   await press('Escape');await phase('menu')
   await page.mouse.up({button:'right'})
   assert.equal(await page.evaluate(()=>game.page),'menu')
  }else{await cmd('menu');await phase('menu')}
  await cycle()
  await cmd('settings');await phase('settings')
  await cycle()
  await press('Escape');await phase('menu')
  await cmd('retire');await phase('confirm')
  await cycle()
  await press('Escape');await phase('menu')
  await press('Escape');await phase('')
  assert.equal(await battle(),before)
  // Park the mouse off the keyword tooltips, which consume Escape first.
  await page.mouse.move(1,1)
  const stage=page.locator('#stage')
  await stage.focus()
  assert.equal(await focused(),'stage')
  const skills=page.locator('#hud button[data-act=skills]:visible').last()
  await skills.focus()
  await press('Shift+Tab')
  await press('Tab')
  assert.equal(await focused(),'skills')
  await press('Space')
  await wait(()=>game.mode==='skills'&&!game.acting)
  assert.equal(await battle(),before)
  await press('Escape')
  await phase('')
  await wait(()=>game.mode==='move')
 }
 await cmd('menu');await cmd('retire');await cmd('leave');await phase('world')
 // Oak now lives in Pokégear. Exercise both keyboard transitions and
 // the same Escape route used by the map, then check the world tab order.
 const gear=page.locator('.k-world [data-act="club:enter:gear"]:visible')
 await gear.focus()
 await press('Enter');await phase('club-gear')
 await cycle()
 await page.locator('#modal [data-act="club:oak"]:visible').last().focus()
 await press('Space');await phase('oak')
 await cycle()
 await press('Escape');await phase('world')
 await gear.focus()
 assert.equal(await focused(),'club:enter:gear')
 for(let i=0;i<5;i++){
  await press('Tab')
  assert.notEqual(await focused(),'stage')
 }
 await cmd('journal')
 // Summary elements and inputs are part of the natural dialog order.
 await page.locator('.dialog summary').first().focus()
 await press('Enter')
 assert.ok(await inside())
 await cycle()
 await press('Escape')
 await phase('world')
 await cmd('destinations')
 await page.locator('#atlasFind').fill('Vermilion')
 await press('Tab')
 assert.ok(await inside())
 await press('Escape')
 await phase('world')
 console.log('Keyboard focus stays in menus and confirmations. Space opens Moves, Escape restores controls and no turn is spent in three layouts.')
})
