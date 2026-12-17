const fs=require('node:fs')
require('./launch.cjs')(async({page,assert,wait,snap})=>{
 fs.mkdirSync('.work/moves',{recursive:true})
 const el=key=>page.locator('[data-act="'+key+'"]:visible').last()
 const tap=key=>el(key).tap()
 const get=()=>page.evaluate(()=>JSON.stringify(game.b))
 const fit=async()=>{
  const bad=await page.evaluate(()=>[...document.querySelectorAll('.skill-choice,.skill-info,.skill-choice .move-row,.move-ledger,.move-ledger dl,.move-ledger header,.dialog-body,.dialog,.foot')].filter(x=>x.scrollWidth>x.clientWidth+1).map(x=>[x.className,x.scrollWidth,x.clientWidth]))
  assert.deepEqual(bad,[])
 }
 const testMoves=['Ember','Thunderbolt','Quick Attack','Tailwind']
 await page.evaluate(moves=>{
  game.b.units.find(v=>v.uid===game.b.cur).moves=moves
 },testMoves)
 const original=await get()
 await tap('skills')
 const facts=[/7% of max HP/i,/two other enemies/i,/nearest free tile/i,/Speed by 35%/i]
 assert.equal(await page.locator('.palette .skill-info').count(),4)
 for(const [width,height] of [[412,892],[320,568],[390,844],[820,1180],[844,390],[568,320]]){
  await page.setViewportSize({width,height});await page.waitForTimeout(115)
  await fit()
  if(width===412||width===320)await snap('moves/menu-'+width)
  for(const [i,name] of testMoves.entries()){
   await tap('moveGuide:'+i)
   await wait(()=>game.page==='moveGuide')
   const description=await page.locator('.move-ledger').innerText()
   assert.match(description,facts[i])
   assert.match(description,/EP/)
   await fit()
   if(width===412||width===320&&i===1)await snap('moves/facts-'+width+'-'+i)
   if(width===390){
    await tap('guideAim:'+i);await wait(name=>game.mode==='aim'&&game.skill?.name===name,name)
    await tap('back');await wait(()=>game.mode==='skills')
   }else await tap('close')
   // Tapping the center or a term inside the primary button must aim.
   if(width===412){
    const term=el('aim:'+name).locator('.term').last()
    const r=await term.boundingBox()
    await page.touchscreen.tap(r.x+r.width/2,r.y+r.height/2)
   }else await tap('aim:'+name)
   await wait(name=>game.mode==='aim'&&game.skill?.name===name,name)
   assert.equal(await page.locator('.term-tip:visible').count(),0)
   const tip=page.locator('.aim-panel .term').last()
   await tip.tap();await page.locator('.term-tip:visible').waitFor()
   await tap('back');await wait(()=>game.mode==='skills')
   assert.equal(await get(),original)
  }
 }
 await page.evaluate(()=>{game.b.units.find(v=>v.uid===game.b.cur).energy=0;game.paint()})
 assert.ok(await el('aim:Ember').isDisabled())
 await tap('moveGuide:0')
 assert.equal(await el('guideAim:0').count(),0)
 assert.match(await page.locator('.move-ledger').innerText(),/Needs 1 EP/)
 console.log('Touch aim and separate definitions for Burn, Arc, Leap and Speed. Six sizes, disabled moves, no state changes.')
},412,892,undefined,true)

