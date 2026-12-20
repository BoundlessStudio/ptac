const checkStats=require('./kanto-stat-check.cjs')
async function opening(){
 const {withParty}=await import('./kanto-fixtures.mjs')
 const {viridian,clear,save,verify}=await import('./kanto-path.mjs')
 const {healAtCentre}=await import('../src/campaign.js')
 const c=withParty(viridian(7,501),[7,16,69],7)
 clear(c,'coach2')
 healAtCentre(c)
 c.cityStep=5
 verify(c)
 return save(c)
}
require('./launch.cjs')(async({page,cmd,wait,snap,assert,ready})=>{
 const at=k=>wait(name=>game.page===name,k)
 const team=()=>page.evaluate(()=>structuredClone(game.c.box))
 const el=k=>page.locator('[data-act="'+k+'"]:visible').last()
 await at('world')
 const before=await team()
 const coins=await page.evaluate(()=>game.c.coins)
 await cmd('mission:gym2');await at('brief')
 assert.match(await page.locator('.dialog-body').innerText(),/free Move Reminder.*Squirtle Mud Shot.*three tiles/)
 await cmd('matchups');await cmd('reminders')
 const tip=el('comparePlan:0')
 assert.match(await tip.innerText(),/Mud Shot/)
 await tip.tap();await at('remindCompare')
 assert.ok((await checkStats(page,0,true)).includes('spAttack'))
 await cmd('stageMove');await at('matchups')
 assert.deepEqual(await team(),before)
 await cmd('orderSave');await at('brief')
 assert.match(await page.locator('.dialog-body').innerText(),/Squirtle has Mud Shot/)
 assert.equal(await page.evaluate(()=>game.c.coins),coins)
 const chosen=await team()
 assert.ok(chosen[0].moves.includes('Mud Shot'))
 assert.deepEqual(chosen.slice(1),before.slice(1))
 await cmd('deploy');await cmd('enterBattle')
 await wait(()=>game.player()&&!game.acting&&!game.page)
 await page.evaluate(()=>{game.b.end='loss';game.b.reason='Recover after Vermilion Gym.';game.begin()})
 await at('result')
 const review=page.locator('.retry-party')
 assert.match(await review.innerText(),/Diglett is immune to Electric moves.*win or Run/)
 for(const [width,height] of [[390,844],[320,568],[844,390],[1366,768]]){
  await page.setViewportSize({width,height})
  await el('findCounter').scrollIntoViewIfNeeded()
  await page.waitForTimeout(180)
  assert.equal(await review.evaluate(r=>r.scrollWidth<=r.clientWidth+1),true)
  if(width!==320)await snap('kanto/surge/rematch-'+width)
 }
 await el('findCounter').tap();await at('dexEntry')
 assert.match(await page.locator('.dialog-body').innerText(),/Diglett’s Cave/)
 await cmd('pinTrail:50');await cmd('result');await at('result')
 await page.reload();await ready();await at('result')
 assert.equal(await page.evaluate(()=>game.c.trail),50)
 assert.deepEqual((await team())[0].moves,chosen[0].moves)
 await cmd('regroup');await at('matchups');await cmd('orderSave');await at('brief')
 assert.match(await page.locator('.dialog-body').innerText(),/Squirtle has Mud Shot/)
 console.log('Vermilion Gym • free coverage, no premature edits, retargeting, retry, Pokédex, persistent tracking and regroup passed.')
 // Six Badges, Surge last. A single Ground move can cover all opponents
 // but it still leaves three allies exposed. Try both real recovery paths.
 const {vermilionLoss}=await import('./vermilion-retry.mjs')
 const {verify}=await import('./kanto-path.mjs')
 const loss=vermilionLoss()
 const tap=async action=>{
  const key=el(action)
  if(page.viewportSize().width>1000){await key.focus();await page.keyboard.press('Enter')}
  else await key.tap()
 }
 for(const [width,height] of [[1366,768],[320,568],[390,844],[844,390],[568,320]]){
  await page.setViewportSize({width,height})
  for(const owned of [false,true]){
   const attempt=structuredClone(loss)
   if(owned)attempt.c.bag['Moon Stone']=1
   verify(attempt.c,attempt.b,attempt.ctx)
   await page.evaluate(data=>game.load(data),attempt)
   await at('result')
   if(width===320&&!owned){await page.reload();await ready();await at('result')}
   const tip=page.locator('.retry-party'),action=el('retryStone')
   await action.scrollIntoViewIfNeeded();await page.waitForTimeout(120)
   assert.match(await tip.innerText(),/Nidorina.*Moon Stone.*Nidoqueen.*Electric.*Earthquake/)
   assert.match(await action.innerText(),owned?/Preview evolution/:/Shop · Moon Stone/)
   assert.deepEqual(await page.locator('.retry-party,.retry-actions,.dialog-body').evaluateAll(nodes=>
    nodes.filter(el=>el.scrollWidth>el.clientWidth+1).map(el=>el.className)),[])
   assert.ok(await action.evaluate(el=>{const r=el.getBoundingClientRect();return el.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2))}))
   if(!owned)await snap('kanto/surge/stone-'+width)
   const prior=await page.evaluate(()=>structuredClone(game.c))
   await tap('retryStone')
   if(owned){
    await at('evolutionPreview')
    assert.match(await page.locator('.evo-preview').innerText(),/Nidoqueen/)
    await page.keyboard.press('Escape');await at('profile')
   }else{
    await at('inventory')
    assert.ok(await el('buy:Moon Stone').isEnabled())
    await tap('back');await at('world')
   }
   const after=await page.evaluate(()=>structuredClone(game.c))
   for(const k of ['bag','coins','order','box','seen','caught','badges','done','seed'])assert.deepEqual(after[k],prior[k],k)
  }
 }
 console.log('Surge evolution advice, qualified purchase and cancel, owned stone, saved loss, five layouts, touch and keyboard passed.')
},390,844,null,true,opening)
