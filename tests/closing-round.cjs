const fs=require('node:fs')
require('./launch.cjs')(async({page,cmd,wait,snap,assert})=>{
 const {battlefield}=await import('./field-fixture.mjs')
 fs.mkdirSync('.work/closing',{recursive:true})
 const state=()=>page.evaluate(()=>JSON.stringify(game.c))
 const sizes=async group=>{
  for(const [width,height] of [[1440,900],[390,844],[320,568],[844,390]]){
   await page.setViewportSize({width,height});await page.waitForTimeout(150)
   const bad=await page.evaluate(()=>[...document.querySelectorAll('.weak-lead,.weak-lead span,.brief-team,.dialog-body,.match-row,.match-hit,.foot,.obj,.field-order,.switch-forecast,.palette,.move-text')].filter(el=>el.clientWidth&&el.scrollWidth>el.clientWidth+2).map(el=>[el.className,el.clientWidth,el.scrollWidth]))
   assert.deepEqual(bad,[],group+' '+width+JSON.stringify(bad))
   if([390,1440].includes(width))await snap('closing/'+group+'-'+width)
  }
  await page.setViewportSize({width:1440,height:900})
 }
 await page.evaluate(()=>{
  game.c.done=[0,1]
  game.c.box[0].nickname='Bolt'
  game.settings.reduced=true
  game.world();game.brief({main:2},'world')
 })
 const before=await state()
 const link=page.locator('.weak-lead')
 assert.match(await link.innerText(),/Both leads.*Sandshrew.*Ground.*Squirtle.*Water Gun/s)
 await link.scrollIntoViewIfNeeded()
 await sizes('hint')
 await cmd('matchups:1')
 assert.match(await page.locator('.match-opponent').innerText(),/Sandshrew/)
 await cmd('orderPick:0');await cmd('orderPick:2')
 await cmd('orderSave');await wait(()=>game.page==='brief')
 const expected=JSON.parse(before);expected.order=[2,1,0,3]
 assert.deepEqual(JSON.parse(await state()),expected)
 assert.equal(await link.count(),0)
 await cmd('deploy');await cmd('enterBattle')
 await wait(()=>!game.acting&&game.ready&&game.player())
 await wait(()=>document.querySelector('.unit-hp.shielding'))
 await sizes('board')
 await cmd('objective')
 assert.match(await page.locator('.brief').innerText(),/shield/i)
 await cmd('close')
 const {b,a,g,v,w}=battlefield({team:[25,7,1],enemy:[27],objective:'guard',options:{fieldLimit:2}})
 b.time=514;b.round=5;b.nextRound=525;b.wave=null
 a.moves=['Sky Attack','Quick Attack','Solar Beam','Thunder Shock']
 a.at=b.time;g.at=525;w.at=526;a.energy=a.cap
 await page.evaluate(async b=>{await game.start(b,{kind:'sandbox'})},b)
 await cmd('skills')
 const panel=page.locator('[data-act="aim:Sky Attack"]')
 assert.ok(await panel.isDisabled())
 assert.match(await panel.innerText(),/Too late.*11 ticks left/)
 await sizes('late')
 await cmd('orders')
 const list=await page.locator('.queue-view').innerText()
 assert.match(list,/End of round 5/)
 assert.doesNotMatch(list,/Round 6/)
 await cmd('close')
 await cmd('switch');await cmd('switchPick:'+v.uid)
 assert.match(await page.locator('.switch-forecast').innerText(),/won’t have a turn/)
 await cmd('switch');await cmd('close')
 await page.evaluate(()=>game.toast('Old battle caption',6000,true))
 await cmd('wait')
 await wait(()=>game.page==='result')
 assert.match(await page.locator('.result').innerText(),/Beacon protected.*HP · 5 rounds/)
 assert.equal(await page.locator('#toast').evaluate(e=>getComputedStyle(e).opacity),'0')
 await page.evaluate(()=>game.toast('Save warning',3000))
 assert.ok(await page.locator('#toast.on').isVisible())
 console.log('Rain matchup, direct lead swap, shield markers, final charge, switch, results and battle caption verified.')
})

