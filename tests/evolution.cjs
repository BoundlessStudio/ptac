require('./launch.cjs')(async({cmd,page,assert,wait,ready,snap})=>{
 await cmd('menu');await cmd('retire');await cmd('leave');await wait(()=>game.page==='world')
 await cmd('shop');await cmd('shop:Stones');await cmd('buy:Thunder Stone');await cmd('world')
 const party=()=>page.evaluate(()=>JSON.parse(JSON.stringify({m:game.c.box[3],stone:game.c.bag['Thunder Stone']})))
 const first=await party()
 await cmd('team');await cmd('detail:3');await cmd('evolve:0')
 await wait(()=>game.page==='evolutionPreview')
 assert.deepEqual(await party(),first)
 const select=page.locator('[data-opt="Evolution move"]')
 assert.equal(await select.inputValue(),'-1')
 assert.match(await page.locator('.evo-preview').innerText(),/Trailblaze/)
 assert.equal(await page.locator('.evo-stats>div').count(),9)
 await snap('evolution-compare')
 for(const [width,height] of [[1080,810],[810,1080],[1080,710],[390,844],[320,640],[844,390],[568,320]]){
  await page.setViewportSize({width,height})
  await page.waitForTimeout(150)
  if(width===390)await snap('evolution-compare-mobile')
  const fit=await page.evaluate(()=>{
   const btn=document.querySelector('[data-act="evolveYes:0"]'),body=document.querySelector('.dialog-body')
   const cost=document.getElementById(btn.getAttribute('aria-describedby'))
   if(!cost?.closest('.foot')||!cost.innerText.includes('Evolution is permanent. It uses one Thunder Stone from your bag.'))return false
   const visible=el=>{
    const r=el.getBoundingClientRect()
    return r.top>=0&&r.bottom<=innerHeight&&el.scrollWidth<=el.clientWidth+1&&el.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2))
   }
   for(const top of [0,body.scrollHeight]){
    body.scrollTop=top
    if(!visible(btn)||!visible(cost)||body.scrollWidth>body.clientWidth+1)return false
   }
   return body.clientHeight>0&&body.querySelector('.evo-details').getBoundingClientRect().bottom<=body.getBoundingClientRect().bottom+1
  })
  assert.ok(fit,'Evolution on '+width+'×'+height)
 }
 await select.selectOption('2')
 assert.match(await page.locator('.outgoing-move').innerText(),/Quick Attack/)
 await page.keyboard.press('Escape');await wait(()=>game.page==='profile')
 assert.deepEqual(await party(),first)
 await page.setViewportSize({width:1200,height:800})
 await cmd('evolve:0')
 assert.equal(await select.inputValue(),'-1')
 await select.selectOption('2')
 assert.match(await page.locator('.outgoing-move').innerText(),/Quick Attack/)
 await page.evaluate(()=>{game.settings.sound=true;game.settings.music=0;game.audio.toggle()})
 await cmd('evolveYes:0')
 await wait(()=>game.audio.signal?.id==='evolve'&&game.audio.signal.end>0)
 assert.equal(await page.evaluate(()=>game.audio.player.song),null)
 await wait(()=>game.page==='evolution'&&game.viewer?.actor)
 assert.equal(await page.locator('.dialog-head h2').innerText(),'Pikachu evolved into Raichu!')
 const next=await party()
 assert.equal(next.m.id,26);assert.equal(next.stone,first.stone-1)
 const moves=[...first.m.moves];moves[2]='Trailblaze'
 assert.deepEqual(next.m.moves,moves)
 await cmd('profile:bio')
 await page.reload();await ready()
 assert.deepEqual(await party(),next)
 console.log('Evolution preview, permanent cost, mobile layout, cancel, selected move slot and reload passed.')
})

