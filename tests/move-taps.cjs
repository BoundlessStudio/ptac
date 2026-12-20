const checkStats=require('./kanto-stat-check.cjs')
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
 const facts=[/7% of max HP/i,/two other enemies/i,/nearest free tile/i,/Speed \+1 · until switched or reset[\s\S]+Stages stack from −6 to \+6[\s\S]+Healing keeps them/i]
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
 await tap('close');await tap('back')
 await page.setViewportSize({width:390,height:844})
 await tap('menu');await tap('retire');await tap('leave');await tap('partyHome')
 await tap('detail:0');await tap('profile:moves')
 const originalMoves=await page.evaluate(()=>game.c.box[0].moves)
 for(const [width,height] of [[390,844],[844,390]]){
  await page.setViewportSize({width,height})
  await el('moveSlot:0').locator('.term').first().tap()
  const selection=page.locator('button[data-act^="teach:"]').last()
  await selection.locator('.term').first().tap()
  await wait(()=>game.page==='moveCompare')
  assert.equal(await page.locator('.term-tip:visible').count(),0)
  assert.ok(await el('confirmTeach').isEnabled())
  await checkStats(page,0,true)
  await page.locator('.move-facts .term').first().tap()
  assert.ok(await page.locator('.term-tip:visible').count())
  const cancel=page.locator('.foot [data-act="moveSlot:0"]')
  await cancel.tap()
  await el('profile:moves').tap()
  assert.deepEqual(await page.evaluate(()=>game.c.box[0].moves),originalMoves)
 }
 console.log('Party moves preview on a tap over any word. Comparisons keep touch definitions and respect Cancel.')
 console.log('Touch aim and separate definitions for Burn, Arc, Leap and Speed. Six sizes, disabled moves, no state changes.')
},412,892,undefined,true)

