// Victory is already settled before the player makes training or evolution
// decisions. Cancelling, returning to the report or reloading cannot pay it twice.
const fs=require('node:fs')
require('./launch.cjs')(async({page,cmd,snap,assert,wait,ready})=>{
 fs.mkdirSync('.work/trainer',{recursive:true})
 const is=k=>wait(key=>game.page===key,k)
 const state=()=>page.evaluate(()=>game.c)
 const back=()=>page.keyboard.press('Escape')
 await page.evaluate(()=>{
  game.c.box[0].held='Thunder Stone'
  game.c.box[0].nickname='Zippy'
  game.c.box[0].favorite=true
  game.b.bag['Thunder Stone']=game.c.bag['Thunder Stone']=2
  for(const m of game.c.box){m.level=7;m.xp=12}
  game.b.reason='Test victory';game.b.end='win';game.begin()
 })
 await is('result')
 const settled=await state()
 assert.equal(settled.done.length,1)
 assert.equal(settled.box[0].level,8)
 const fit=async key=>{
  for(const [width,height] of [[1310,815],[670,550],[568,320],[390,844],[320,580]]){
   await page.setViewportSize({width,height});await page.waitForTimeout(100)
   const bad=await page.evaluate(()=>[...document.querySelectorAll('.dialog,.dialog-body,.foot,.xp-row,.reward-options,.new-moves,.tree,.tree button,.evo-note,.evo-stats')]
    .filter(el=>el.clientWidth&&el.scrollWidth>el.clientWidth+1).map(el=>[el.className,el.clientWidth,el.scrollWidth]))
   if(bad.length||width===1310||width===390)await snap('trainer/'+key+'-'+width)
   assert.deepEqual(bad,[],JSON.stringify({key,width,bad}))
  }
 }
 await fit('postbattle')
 await cmd('newEvolution:0:0');await is('evolutionPreview')
 await fit('postpreview')
 assert.match(await page.locator('.evo-note').innerText(),/held Thunder Stone/)
 await back();await is('result')
 assert.deepEqual(await state(),settled)
 await cmd('newTraining:0');await is('rewardTraining')
 await fit('poststats')
 await cmd('learn:0')
 assert.deepEqual((await state()).box[0].skills,[0])
 await cmd('resetTalents')
 assert.deepEqual(await state(),settled)
 await cmd('learn:1');await cmd('learn:2')
 await cmd('result');await is('result')
 const trained=await state()
 assert.equal(await page.locator('[data-act="newTraining:0"]').count(),0)
 assert.deepEqual(trained.box[0].skills,[1,2])
 await page.setViewportSize({width:1400,height:830})
 await cmd('newEvolution:0:0')
 await cmd('evolveYes:0')
 await wait(()=>game.page==='evolution'&&game.viewer?.actor)
 await snap('trainer/evolution-start')
 await page.waitForTimeout(550);await snap('trainer/evolution-release')
 await page.waitForTimeout(1320);await snap('trainer/evolution-ready')
 const grown=await state(),m=grown.box[0]
 assert.equal(m.id,26)
 assert.equal(m.nickname,'Zippy')
 assert.equal(m.favorite,true)
 assert.equal(m.held,'')
 assert.equal(grown.bag['Thunder Stone'],2)
 assert.deepEqual(m.skills,[1,2])
 assert.deepEqual(m.moves,settled.box[0].moves)
 assert.ok(grown.caught.includes(26))
 assert.equal(grown.coins,settled.coins)
 await cmd('result')
 assert.equal(await page.locator('[data-act="newEvolution:0:0"]').count(),0)
 await page.reload();await ready();await is('result')
 assert.deepEqual(await state(),grown)
 await cmd('review');await cmd('world')
 await is('world')
 await page.locator('[data-act="trainer"]:visible').last().click()
 assert.match(await page.locator('.identity-partner').innerText(),/Zippy · Raichu/)
 await cmd('trainerPartner')
 await page.locator('.mon-stats .term').filter({hasText:'Friendship'}).hover()
 assert.match(await page.locator('.term-tip').innerText(),/10% more move damage/)
 console.log('Victory training, reset, evolution preview/cancel, held stone priority, four moves, identity and single payment across reload passed.')
})

