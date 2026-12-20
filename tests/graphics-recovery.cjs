const fs=require('node:fs')
const sharp=require('sharp')
const folder='.work/kanto/graphics'
fs.mkdirSync(folder,{recursive:true})
require('./launch.cjs')(async({page,assert,cmd,wait,ready})=>{
 const {validSave}=await import('../src/saves.js')
 const graphicsErrors=[]
 page.on('console',m=>{
  if(/WebGL.*(?:INVALID_|error|does not belong)/i.test(m.text()))graphicsErrors.push(m.text())
 })
 const paused=page.locator('dialog.graphics-pause')
 const backup=paused.getByText('Export current game')
 const reload=paused.locator('button').last()
 const state=()=>page.evaluate(()=>JSON.stringify([game.b,game.c,game.mode,game.page,game.target,game.skill?.name]))
 const photo=async id=>{
  const image=await page.screenshot({path:folder+'/'+id+'.png'})
  return sharp(image).resize(90,90,{fit:'fill'}).removeAlpha().raw().toBuffer()
 }
 const lose=async()=>{
  await page.evaluate(()=>{
   const ext=game.stage.gfx.getContext().getExtension('WEBGL_lose_context')
   if(!ext)throw Error('No WebGL suspension support')
   window.interruption=ext
   ext.loseContext()
  })
  await paused.waitFor()
  assert.equal(await page.evaluate(()=>game.stage.lost&&game.suspended&&game.stage.gfx.getContext().isContextLost()),true)
 }
 const restore=async()=>{
  await page.evaluate(()=>window.interruption.restoreContext())
  await paused.waitFor({state:'detached'})
  await wait(()=>!game.suspended&&!game.stage.lost&&game.stage.gfx.info.render.calls>0)
  await page.waitForTimeout(520)
 }
 for(const action of ['skills','aim:Thunderbolt','aimAt:7'])await cmd(action)
 for(const [quality,width,height] of [['High',390,844],['Balanced',844,390],['Low',320,568]]){
  await page.setViewportSize({width,height})
  await page.evaluate(q=>{game.settings.quality=q;game.stage.resize()},quality)
  await wait(([w,h])=>game.stage.w===w&&game.stage.h===h,[width,height])
  await page.waitForTimeout(780)
  const before=await state(),a=await photo(quality+'-before')
  const confirm=page.locator('[data-act=confirm]:visible')
  const rect=await confirm.boundingBox()
  await lose()
  await page.mouse.click(2,2)
  await page.touchscreen.tap(2,2)
  assert.ok(await paused.isVisible(),'the native recovery dialog stays until graphics return')
  await page.keyboard.press('Escape');await page.keyboard.press('Enter')
  await page.touchscreen.tap(rect.x+rect.width*.5,rect.y+rect.height*.5)
  assert.ok(await paused.isVisible())
  assert.equal(await state()===before,true,'a hidden confirmation cannot spend the turn')
  // A foreground event should not unblock the game while graphics are down.
  await page.evaluate(()=>dispatchEvent(new PageTransitionEvent('pageshow',{persisted:true})))
  assert.equal(await page.evaluate(()=>game.suspended),true)
  if(quality!=='Low'){
   await backup.waitFor()
   const download=page.waitForEvent('download')
   await backup.tap()
   const d=JSON.parse(fs.readFileSync(await (await download).path()))
   assert.ok(validSave(d))
   assert.deepEqual(d.b,JSON.parse(before)[0])
   await reload.tap()
   assert.equal(await reload.innerText(),'Confirm reload')
   const box=await paused.boundingBox()
   assert.ok(box.x>=0&&box.y>=0&&box.x+box.width<=width+1&&box.y+box.height<=height+1)
   await photo(quality+'-paused')
  }
  await restore()
  assert.equal(await state()===before,true)
  assert.ok(await confirm.isVisible())
  const b=await photo(quality+'-after')
  const diff=a.reduce((n,v,i)=>n+Math.abs(v-b[i]),0)/a.length
  assert.ok(diff<16,quality+' rendered image drift '+diff)
  console.log(quality,width,height,'WebGL restored · same turn, forecast and target · average channel difference',diff.toFixed(2))
 }
 // Resizing and later discarding the old terrain both release resources.
 // Neither can keep callbacks that try to free pre-restoration objects.
 const old=await state()
 await page.evaluate(()=>{game.stage.rebuild(true);game.stage.clearUnits();return game.stage.sync()})
 await page.waitForTimeout(400)
 assert.equal(await state()===old,true)
 assert.deepEqual(graphicsErrors.slice(0,3),[])
 // Exercise the last-resort option with a real reload. It must not fire
 // before the trainer confirms a second time.
 const saved=JSON.parse(await state())[0]
 await lose()
 await reload.tap()
 assert.equal(await reload.innerText(),'Confirm reload')
 await Promise.all([page.waitForEvent('load',{timeout:30000}),reload.tap()])
 await ready()
 await wait(()=>game.player()&&!game.acting)
 assert.deepEqual(await page.evaluate(()=>game.b),saved)
 console.log('Manual fallback restored the same suspended battle.')
 await page.setViewportSize({width:390,height:844})
 await page.evaluate(()=>game.entry(25,'moves'))
 await wait(()=>game.viewer?.id===25&&game.viewer.actor&&game.viewer.gfx.info.render.calls>0)
 await page.evaluate(()=>{
  window.detailLoss=game.viewer.gfx.getContext().getExtension('WEBGL_lose_context')
  window.detailLoss.loseContext()
 })
 await wait(()=>game.viewer.lost)
 assert.equal(await paused.count(),0)
 await page.evaluate(()=>window.detailLoss.restoreContext())
 await wait(()=>!game.viewer.lost&&game.viewer.actor&&game.viewer.gfx.info.render.calls>0)
 await page.evaluate(()=>game.entry(7,'moves'))
 await wait(()=>game.viewer?.id===7&&game.viewer.actor&&game.viewer.gfx.info.render.calls>0)
 await page.waitForTimeout(320)
 assert.deepEqual(await page.evaluate(()=>game.b),saved)
 assert.deepEqual(graphicsErrors.slice(0,3),[])
 console.log('Rebuilt the battlefield, restored a separate Pokédex context and changed species without stale graphics handles.')
},390,844,require('./seeded.cjs')(483),true,'route')
