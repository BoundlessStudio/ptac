const fs=require('node:fs')
// A repeatable Viridian outing with Pidgey in the third slot. Use the public controls.
require('./launch.cjs')(async({page,cmd,wait,ready,assert,snap,cell})=>{
 fs.mkdirSync('.work/trainer',{recursive:true})
 const is=name=>wait(k=>game.page===k,name)
 const state=()=>page.evaluate(()=>JSON.stringify({c:game.c,b:game.b}))
 const fit=async group=>{
  for(const [w,h] of [[1500,920],[1366,768],[1024,768],[768,1024],[844,390],[568,320],[390,844],[320,568]]){
   await page.setViewportSize({width:w,height:h});await page.waitForTimeout(135)
   const problems=await page.evaluate(()=>{
    const errors=[]
    const grab=el=>{const r=el.getBoundingClientRect();return el.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2))}
    for(const el of document.querySelectorAll('.field-order,.dialog,.dialog-body,.foot,.wild-return,.wild-catches,.new-partner,.dialog-head')){
     if(!el.offsetWidth)continue
     if(el.scrollWidth>el.clientWidth+1)errors.push([el.className,el.clientWidth,el.scrollWidth])
    }
    for(const e of document.querySelectorAll(game.page?'.foot button':'.field-order,.obj,.turn-label')){
     if(e.offsetWidth&&!grab(e))errors.push('overlap '+e.dataset.act)
    }
    return errors
   })
   if(problems.length||[1500,390,568].includes(w))await snap('trainer/'+group+'-'+w)
   assert.deepEqual(problems,[],group+w+' '+JSON.stringify(problems))
  }
  await page.setViewportSize({width:1500,height:920})
 }
 assert.equal(await page.locator('[data-act="runWild"]').count(),0)
 await cmd('menu');await cmd('retire');await cmd('leave');await is('world')
 await cmd('explore');await is('brief');await cmd('deploy');await wait(()=>game.player()&&!game.page)
 const start=JSON.parse(await state())
 await cmd('runWild');await is('runWild')
 assert.match(await page.locator('.wild-return').innerText(),/haven’t caught/)
 await page.keyboard.press('Enter');await wait(()=>!game.page)
 assert.deepEqual(JSON.parse(await state()),start)
 // The new opening formation leaves Pidgey outside throwing range.
 // Move across the actual board and confirm a legal R5 throw.
 const {active,validTarget,itemMove,unit,where}=await import('../src/combat.js')
 const b=start.b
 assert.equal(unit(b,7).id,16)
 assert.ok(!validTarget(b,active(b),itemMove('Ultra Ball'),where(b,unit(b,7))))
 assert.ok(validTarget(b,active(b),itemMove('Ultra Ball'),where(b,unit(b,7)),b.tiles[60]))
 await cell(60);await wait(()=>game.mode==='skills'&&!game.acting)
 await cmd('capture');await cmd('aim:Ultra Ball');await cmd('aimAt:7')
 assert.match(await page.locator('.aim-panel').innerText(),/victory or Run/)
 await cmd('confirm')
 await is('firstReturn')
 assert.match(await page.locator('.dialog-body').innerText(),/bring Pidgey home now with Run/)
 await cmd('back');await is('')
 await wait(()=>game.player()&&!game.acting&&game.b.captured.length===1)
 assert.match(await page.locator('.escape-wild').innerText(),/Run · Keep 1/i)
 await fit('run-hud')
 await page.reload();await ready()
 assert.match(await page.locator('.escape-wild').innerText(),/Run · Keep 1/i)
 const before=await state()
 await cmd('menu');await cmd('retire')
 assert.match(await page.locator('.dialog-body').innerText(),/lose all catches/)
 await page.keyboard.press('Escape');await is('menu')
 await cmd('runWild');await is('runWild')
 await page.keyboard.press('Escape');await is('menu');await cmd('close')
 assert.equal(await state(),before)
 await cmd('runWild');await is('runWild')
 assert.match(await page.locator('.wild-return').innerText(),/Pidgey/)
 assert.match(await page.locator('.wild-return').innerText(),/1 × Ultra Ball/)
 await fit('run-review')
 await cmd('confirmRun');await is('result')
 const after=JSON.parse(await state())
 assert.equal(after.b.end,'escaped')
 assert.equal(after.c.bag['Ultra Ball'],0)
 assert.equal(after.c.coins,start.c.coins)
 assert.equal(after.c.order.length,5)
 assert.equal(after.c.box[4].id,16)
 assert.equal(after.c.box[4].met.ball,'Ultra Ball')
 assert.equal(after.c.expeditions,1)
 assert.equal(after.c.hour,start.c.hour+1)
 assert.equal(after.c.wins+after.c.losses,0)
 assert.equal(await page.locator('[data-act="retry"]').count(),0)
 await fit('run-result')
 await cmd('newDex:4');await is('dexEntry');await page.keyboard.press('Escape');await is('result')
 await cmd('newName:4');await page.fill('#nickname','Wing');await cmd('catchName:4')
 await is('result');await page.reload();await ready();await is('result')
 const restored=JSON.parse(await state())
 after.c.box[4].nickname='Wing'
 assert.deepEqual(restored.c,after.c)
 await cmd('world');await is('world');await page.reload();await ready();await is('world')
 const {prepareExpedition}=await import('../src/campaign.js')
 const next=prepareExpedition(after.c)
 await require('./kanto-open-group.cjs')(page,'explore')
 assert.deepEqual(await page.locator('[data-act="explore"] b').textContent(),(next.rare?'Rare trail · ':'Tracks of ')+(await import('../src/roster.js')).species[next.enemy[0]].name)
 assert.deepEqual(JSON.parse(await state()).c,after.c)
 console.log('Real expedition caught Pidgey, checked both ways out, returned, named it, and restored two correct saves. Eight layouts clear.')
},1500,920,null,false,67)

