const openGroup=require('./kanto-open-group.cjs')
const fs=require('node:fs')
const folder='.work/kanto/field-notes'
fs.mkdirSync(folder,{recursive:true})
require('./launch.cjs')(async({page,cmd,wait,ready,assert})=>{
 const {charmParty}=await import('./kanto-fixtures.mjs')
 const {save,helper,visit,verify}=await import('./kanto-path.mjs')
 const at=k=>wait(name=>game.page===name,k)
 const pathTo=async id=>{
  const explore=page.locator('.k-explore:visible')
  if(await explore.count())await explore.tap()
  const paths=page.locator('.k-fold[data-hub="paths"]')
  if(!await paths.evaluate(el=>el.open))await paths.locator('summary').tap()
  await paths.locator('[data-act="pin:'+id+'"]').tap()
 }
 const tap=async key=>{await openGroup(page,key,true);return page.locator('[data-act="'+key+'"]:visible').last().tap()}
 const state=()=>page.evaluate(()=>game.c)
 const load=async c=>{verify(c);await page.evaluate(d=>game.load(d),save(c));await at('world')}
 const reload=async()=>{await page.reload();await ready();await at('world')}
 const sizes=[[1440,900],[844,390],[568,320],[320,568],[390,844]]
 const check=async key=>{
  for(const [width,height] of sizes){
   await page.setViewportSize({width,height});await page.waitForTimeout(90)
   const bad=await page.evaluate(()=>{
    const errors=[]
    for(const el of document.querySelectorAll('.dialog,.dialog-body,.dialog-head,.foot,.k-list,.k-board,.k-chips,.field-bounty,.tm-stock,.k-place,.dig-exit,.k-side,.k-scroll,.port-time,.k-control,.k-filter')){
     if(el.offsetWidth&&el.scrollWidth-el.clientWidth>2)errors.push(el.className+' '+el.scrollWidth+'/'+el.clientWidth)
    }
    for(const el of document.querySelectorAll('.foot button:not(:disabled)')){
     const r=el.getBoundingClientRect()
     if(!el.contains(document.elementFromPoint(r.left+r.width/2,r.top+r.height/2)))errors.push(el.dataset.act)
    }
    return errors
   })
   if(bad.length||width===390||width===844||width===1440)await page.screenshot({path:folder+'/'+key+'-'+width+'.png'})
   assert.deepEqual(bad,[],key+' '+width+' '+JSON.stringify(bad))
  }
 }
 const c=charmParty(4114);c.order=[0,1,2,3];const order=c.order.slice();helper(c,50);c.order=order
 c.trail=19
 visit(c,'pallet')
 await load(c);await tap('discoveries');await check('home')
 assert.match(await page.locator('.post-letter').innerText(),/Rin/)
 await tap('discovery:porch');await tap('collectFind:porch');await tap('revisit');await check('revisit')
 await tap('locate:moon');await tap('go:moon:fly');await at('world')
 assert.equal((await state()).place,'moon')
 await tap('discoveries');await tap('discovery:shaft');await tap('mine');await check('mine')
 for(const dir of ['right','up','right'])await tap('quarry:'+dir)
 assert.equal((await state()).quarry.stage,1)
 await reload()
 await tap('discoveries');await tap('discovery:shaft');await tap('mine')
 assert.match(await page.locator('.dialog').innerText(),/2 of 2/i)
 for(const dir of ['left','left','up'])await tap('quarry:'+dir)
 await tap('collectFind:shaft');await tap('world')
 await pathTo('r5');assert.match(await page.locator('.k-trip').innerText(),/1 h/)
 await tap('go:r5')
 assert.equal((await state()).place,'r5')
 await tap('destinations:fly');await check('flight')
 await page.locator('#atlasFind').fill('celadon')
 assert.equal(await page.locator('.k-place:visible').count(),1)
 await tap('go:celadon:fly');await tap('department');await check('store')
 await tap('reviewTM:Fire Punch');await at('departmentItem');await check('punch')
 const cost=(await state()).coins
 await tap('payTM:Fire Punch');await reload()
 assert.equal((await state()).coins,cost-180)
 assert.deepEqual((await state()).storeTMs,['Fire Punch'])
 await tap('department');await tap('reviewTM:Fire Punch')
 assert.ok(await page.locator('[data-act="payTM:Fire Punch"]').isDisabled())
 await tap('department');await tap('world')
 await tap('destinations:fly');await tap('go:vermilion:fly');await check('port')
 await pathTo('cinnabar');await check('ferry')
 assert.match(await page.locator('.k-trip').innerText(),/Ferry from Vermilion/)
 const boat=await state(),h=boat.hour
 await tap('go:cinnabar');assert.equal((await state()).hour,(h+(6-h%6)%6+1)%24)
 const found=await state()
 visit(found,'moon');found.hour=23
 await load(found);await tap('discoveries');await tap('discovery:dance');await tap('collectFind:dance');await at('fieldTrail')
 assert.equal((await state()).trail,19)
 await tap('fieldPin:dance');await at('world')
 assert.equal((await state()).trail,35)
 await tap('explore');await at('brief');await tap('deploy')
 await wait(()=>game.player()&&!game.page)
 await tap('runWild');await check('dig')
 const entrance=(await state()).entrance
 await tap('confirmRun:dig');await at('result')
 assert.equal((await state()).place,entrance)
 assert.equal((await state()).hour,0)
 await cmd('world')
 await reload()
 assert.equal((await state()).place,entrance)
 if(entrance!==(await state()).lastCenter){
  const home=(await state()).lastCenter
  await tap('go:'+home+':teleport')
  assert.equal((await state()).place,home)
 }
 console.log('Field journal, optional trails, saved multi-stage Strength puzzle, Celadon purchase, ferry, Fly, Dig and Teleport passed on five touch layouts.')
},390,844,undefined,true)
