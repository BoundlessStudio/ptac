// Use real saved loss results so cold resume, controls and the PC transition
// all see the same reserve lineup that the player faced on Victory Road.
require('./launch.cjs')(async({page,wait,assert,snap,ready})=>{
 const {viridian,clear,rocketRoute,visit,save}=await import('./kanto-path.mjs')
 const {withParty}=await import('./kanto-fixtures.mjs')
 const {createMon}=await import('../src/roster.js')
 const {register}=await import('../src/campaign.js')
 const is=name=>wait(k=>game.page===k,name)
 const state=()=>page.evaluate(()=>game.c)
 const button=key=>page.locator('[data-act="'+key+'"]:visible').last()
 const hit=async key=>{
  const el=button(key)
  if(page.viewportSize().width>960)await el.click()
  else await el.tap()
 }
 const start=viridian(1,123)
 for(const i of [0,1,2,3,4,5,6])for(const k of ['coach','gym'])clear(start,k+i,{check:false})
 for(const k of [...rocketRoute,'coach7','gym7','boulder','gate'])clear(start,k,{check:false})
 visit(start,'victory')
 withParty(start,[38,103,3,71,71,45],46)
 for(const pc of [false,true]){
  const c=structuredClone(start)
  if(pc){
   c.box.push(createMon(125,5),createMon(125,46))
   register(c,125)
  }
  const {b,ctx}=clear(c,'summit',{loss:true})
  const result=save(c,b,ctx)
  for(const [width,height] of [[1440,900],[320,568],[844,390]]){
   await page.setViewportSize({width,height})
   await page.evaluate(d=>game.load(d),result)
   await is('result')
   const info=await page.locator('.retry-party').innerText()
   assert.match(info,/Charizard can hit 5 of your 6/)
   assert.match(info,pc?/PC · Electabuzz/:/Voltorb on Route 5/)
   assert.deepEqual(await state(),c)
   const issues=await page.locator('.dialog,.dialog-body,.retry-party,.retry-party button').evaluateAll(nodes=>nodes.filter(n=>n.scrollWidth>n.clientWidth+1).map(n=>n.className))
   assert.deepEqual(issues,[],width+' · '+JSON.stringify(issues))
   await button('findCounter').scrollIntoViewIfNeeded()
   await snap('rival-'+(pc?'pc':'trail')+'-'+width)
   await hit('findCounter')
   if(!pc){
    await is('dexEntry')
    assert.deepEqual(await state(),c)
    await hit('pinTrail:100')
    await hit('result')
    await is('result')
    if(width===320){await page.reload();await ready();await is('result')}
    assert.deepEqual(await state(),{...c,trail:100})
    await hit('world');await is('world')
    assert.equal((await state()).trail,100)
   }else{
    await is('profile')
    const chosen=c.box.length-1
    assert.equal(await page.evaluate(()=>game.monIndex),chosen)
    assert.deepEqual((await state()).order,c.order)
    await hit('deployMember');await is('swap')
    await hit('replace:4');await is('team')
    assert.deepEqual((await state()).order,c.order.with(4,chosen))
    assert.deepEqual((await state()).box,c.box)
    assert.equal((await state()).coins,c.coins)
   }
  }
 }
 console.log('Victory Road loss, trail, reload and full PC swap passed in desktop, portrait and landscape.')
},1440,900,null,true)
