const openGroup=require('./kanto-open-group.cjs')
const fs=require('node:fs')
const folder='.work/kanto/field-notes'
fs.mkdirSync(folder,{recursive:true})
require('./launch.cjs')(async({page,cmd,wait,ready,cell,assert})=>{
 const {charmParty,fieldParty}=await import('./kanto-fixtures.mjs')
 const {encounter,prepareExpedition,leaveWild,settle}=await import('../src/campaign.js')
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
 // Walk into range and use the miners' only loan on a daytime Sandshrew.
 const miners=fieldParty(11)
 visit(miners,'moon')
 Object.assign(miners,{hour:12,bag:{},coins:0,cityStep:5})
 await load(miners)
 await tap('discoveries');await tap('discovery:lantern');await at('discovery')
 assert.match(await page.locator('.dialog').innerText(),/lend you one Dusk Ball/)
 await check('lantern')
 await tap('explore');await at('brief')
 const brief=await page.locator('.brief').innerText()
 assert.match(brief,/On loan · 1 Dusk Ball/)
 assert.doesNotMatch(brief,/No Poké Balls left/)
 await page.setViewportSize({width:1440,height:900})
 await tap('deploy');await wait(()=>game.player()&&!game.page&&!game.acting)
 assert.equal(await page.evaluate(()=>game.b.night),false)
 await cell(39);await wait(()=>game.mode==='skills')
 await tap('capture');await tap('aim:Dusk Ball');await tap('aimAt:5')
 await tap('catchDetails');await at('catchDetails')
 assert.match(await page.locator('.catch-subject').innerText(),/Sandshrew/)
 assert.equal(await page.locator('.catch-subject>b').innerText(),'64%')
 assert.match(await page.locator('.catch-ball').innerText(),/\+42 points.*daylight/s)
 await check('cave-odds')
 await tap('close');await tap('confirm')
 await wait(()=>game.b.captured.includes(5)&&(game.page==='firstReturn'||game.player()&&!game.page&&!game.acting))
 await tap('runWild');await tap('confirmRun');await at('result')
 assert.match(await page.locator('.result').innerText(),/Field note · By lantern light/)
 await tap('world');await reload()
 assert.equal((await state()).box.at(-1).met.ball,'Dusk Ball')
 assert.equal((await state()).bag['Dusk Ball'],undefined)
 await tap('discoveries');await tap('discovery:lantern');await tap('collectFind:lantern')
 await tap('world');await reload()
 assert.equal((await state()).bag.Revive,2)
 assert.ok((await state()).discoveries.includes('lantern'))
 // Both outcomes leave a note for the existing local collection screen.
 for(const [place,id,key,explore,services] of [['cerulean',118,'pool','Explore city','City services'],['forest',10,'bugs','Explore area','Field services']]){
  const team=fieldParty(212);team.cityStep=5;visit(team,place)
  const ctx={expedition:prepareExpedition(team)}
  ctx.expedition.enemy[0]=id
  const b=encounter(team,ctx),v=b.units.find(u=>u.side)
  Object.assign(v,{hp:0,caughtIn:key==='pool'?'Net Ball':'Poké Ball',left:true,captured:true})
  b.captured=[v.uid];b.cur=b.units[0].uid
  if(key==='pool')assert.ok(leaveWild(team,b,ctx))
  else{b.end='win';settle(team,b,ctx)}
  verify(team,b,ctx)
  await page.evaluate(d=>game.load(d),save(team,b,ctx));await at('result')
  for(const [width,height] of [[1080,810],[810,1080]]){
   await page.setViewportSize({width,height})
   const text=await page.locator('.result').innerText()
   assert.equal(text.match(/Field note ·/g)?.length,1)
   assert.equal(text.includes(explore),width<height)
   assert.ok(text.includes(services+' → Discoveries'),text)
  }
  await tap(key==='pool'?'world':'review');await at('world')
  assert.equal(await page.locator('[data-act="hubLocation"]').innerText(),explore)
  await tap('hubLocation')
  await page.locator('.k-fold[data-hub="services"] > summary').filter({hasText:services}).tap()
  await tap('discoveries');await tap('discovery:'+key)
  assert.equal(await page.locator('[data-act="collectFind:'+key+'"]').count(),1)
 }
 const c=charmParty(4114);c.order=[0,1,2,3];const order=c.order.slice();helper(c,50);c.order=order
 c.trail=19
 visit(c,'pallet')
 await load(c);await tap('discoveries');await check('home')
 assert.match(await page.locator('.post-letter').innerText(),/Rin/)
 await tap('discovery:porch');await tap('collectFind:porch');await tap('revisit');await check('revisit')
 await tap('locate:moon')
 assert.equal(await page.locator('[data-act="go:moon:fly"]').count(),0)
 await tap('go:moon');await at('world')
 assert.equal((await state()).place,'moon')
 assert.equal(await page.locator('[data-act="destinations:fly"]').count(),0)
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
