require('./launch.cjs')(async({page,snap,cmd,cell,wait,assert})=>{
 await page.evaluate(()=>{game.stage.view.zoom=1.36})
 const draw=async(el,name,pattern,camera=false)=>{
  await page.evaluate(({el,name,pattern,camera})=>{
   const s=game.stage
   game.testFX=s.castFX({uid:1,i:47,to:51,cells:pattern,name,element:el},camera?1700:280)
  },{el,name,pattern,camera})
  if(camera){
   await page.waitForTimeout(398);await snap('effect-'+el)
  }
  await page.evaluate(()=>game.testFX)
 }
 const base=await page.evaluate(()=>game.stage.gfx.info.memory.geometries)
 for(const [el,name] of [['Electric','Thunderbolt'],['Fire','Flamethrower'],['Water','Surf'],['Ice','Blizzard'],['Grass','Vine Wall'],['Rock','Rock Wall'],['Psychic','Hypnosis']]){
  await draw(el,name,[51,50,39,28,52],['Electric','Fire','Ice'].includes(el))
 }
 const before=await page.evaluate(()=>game.stage.gfx.info.memory.geometries)
 for(const el of ['Dragon','Fighting','Poison','Ghost','Steel','Ground','Fairy','Bug','Flying','Normal','Dark'])await draw(el,'Demo',[51])
 const after=await page.evaluate(()=>game.stage.gfx.info.memory.geometries)
 console.log('geometry count',base,before,after);assert.ok(after<=base+3)
 await page.evaluate(()=>game.stage.resetCamera())
 await page.waitForTimeout(650);await cell(49);await wait(()=>game.mode==='skills')
 await cmd('capture');await cmd('aim:Poké Ball');await cell(51)
 await page.evaluate(()=>{game.b.seed=1234;game.stage.view.zoom=1.52})
 await cmd('confirm');await wait(()=>game.stage.inCapture)
 assert.equal((await page.locator('.commands .acting').innerText()).trim(),'You threw a Poké Ball!')
 await page.waitForTimeout(752);await snap('throw')
 await wait(()=>!game.stage.inCapture&&!game.acting)
 const result=await page.evaluate(()=>({ball:game.b.bag['Poké Ball'],foe:game.b.units[6].hp,log:game.b.log,scale:game.stage.models.get(7)?.root.scale.x}))
 console.log(result)
 assert.equal(result.ball,9);assert.ok(result.foe>0);assert.equal(result.scale,1)
 assert.ok(result.log.some(m=>m.includes('broke free')))
 await cmd('settings')
 await page.locator('[data-opt=quality]').selectOption('Low')
 await page.waitForTimeout(590)
 assert.ok(await page.evaluate(()=>game.stage.gfx.getPixelRatio()<=.85&&!game.stage.gfx.shadowMap.enabled))
 await cmd('back');await snap('low')
},1500,920,null,false,'route')

