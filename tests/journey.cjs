const openGroup=require('./kanto-open-group.cjs')
// Start with an unbadged Viridian party. Drive both battles, travel, the
// Center, journal, and retirement through the same controls as the player.
const fs=require('node:fs')
fs.mkdirSync('.work/kanto/route',{recursive:true})
require('./launch.cjs')(async({page,snap,wait,cmd,ready,assert})=>{
 const {fieldParty}=await import('./kanto-fixtures.mjs')
 const {save,verify}=await import('./kanto-path.mjs')
 const {gyms}=await import('../src/kanto/leaders.js')
 const {catalogByKey}=await import('../src/story.js')
 const at=key=>wait(k=>game.page===k,key,26000)
 const state=()=>page.evaluate(()=>game.c)
 const tap=async k=>{await openGroup(page,k,true);return page.locator('[data-act="'+k+'"]:visible').last().tap()}
 const resize=async(width,height)=>{
  await page.setViewportSize({width,height})
  await page.waitForTimeout(250)
 }
 const load=async c=>{
  await page.evaluate(async s=>{
   game.settings.reduced=true;game.settings.speed=3
   await game.load(s)
  },save(c))
  await at('world')
 }
 const select=async place=>{
  await tap('destinations');await tap('locate:'+place)
  await wait(id=>game.page==='world'&&game.mapSelected===id,place)
 }
 const go=async place=>{
  await tap('go:'+place)
  await at('world')
 }
 const home=async()=>{
  await tap('centre');await at('centre')
  const heal=page.locator('[data-act=healParty]')
  if(await heal.isEnabled())await heal.tap()
  await tap('world');await at('world')
 }
 const settle=async key=>{
  await tap('mission:'+key);await at('brief')
  const directions=await page.locator('.brief .region-title p').innerText()
  await tap('deploy');await at('scene')
  assert.ok(await page.locator('#hud').isHidden())
  const intro=await page.locator('.speech').innerText()
  assert.ok(intro.trim().length>20)
  assert.ok(directions.trim()&&!intro.includes(directions),key+' repeats its briefing on the field')
  await snap('kanto/route/'+key+'-intro')
  await tap('enterBattle')
  await wait(()=>game.ready&&!game.page&&game.player()&&!game.acting)
  assert.ok(await page.locator('#hud').isVisible())
  assert.equal(await page.evaluate(()=>game.stage.shot),null)
  assert.equal(await page.evaluate(()=>game.ctx.main),catalogByKey[key].n)
  await tap('auto')
  await wait(()=>game.page==='result',null,75000)
  assert.equal(await page.evaluate(()=>game.b.end),'win',key)
  await snap('kanto/route/'+key+'-win')
  const won=await state()
  assert.ok(won.done.includes(catalogByKey[key].n))
  verify(won)
  await page.reload();await ready();await at('result')
  assert.deepEqual(await state(),won,'Rewards changed after resuming '+key)
  await tap('review');await at('scene')
  await tap('world');await at('world')
 }
 // The two paths begin with different Gyms. Neither requires a Forest visit.
 for(const [i,place,width,height] of [[3,'celadon',390,844],[0,'pewter',844,390]]){
  const c=fieldParty(483,[25,4,7,1],9)
  await resize(width,height);await load(c)
  await tap('journal');await tap('journal:story')
  await tap('mission:coach'+i);await at('mission')
  await tap('focusMission:coach'+i);await at('world')
  assert.equal((await state()).focus,'coach'+i)
  assert.equal(await page.locator('.k-pin.target').getAttribute('data-place'),place)
  await snap('kanto/route/'+place+'-paths')
  await go(place)
  if(i===0){
   assert.equal((await state()).place,'r2')
   assert.equal((await state()).destination,'pewter')
   await page.reload();await ready()
   await page.locator('.k-continue').tap()
   await go(place)
  }
  assert.equal((await state()).place,place)
  assert.ok(!(await state()).visited.includes('forest'))
  await settle('coach'+i);await home()
  await settle('gym'+i)
  const won=await state()
  assert.deepEqual(won.badges,[i])
  assert.deepEqual(won.tms,[gyms[i].tm])
  assert.equal(won.focus,undefined)
  assert.equal(won.lastCenter,place)
  assert.ok(won.coins>c.coins)
  assert.match(await page.locator('.k-party').getAttribute('aria-label'),/Level limit 15/)
  await tap('partyHome');await at('team')
  assert.match(await page.locator('.k-party-summary').innerText(),/Badge limit · Lv. 15/)
  await tap('world');await at('world')
  await select('viridian');await go('viridian')
  assert.equal((await state()).place,'viridian')
  await select(place);await go(place)
  assert.equal((await state()).place,place)
  assert.deepEqual((await state()).badges,[i])
  await snap('kanto/route/'+place+'-badge')
 }
 // The next trainer now uses the second Badge band and the trainer can
 // return to preparation without earning prizes for a canceled battle.
 await resize(1440,900)
 await select('celadon')
 for(let j=0;j<5&&(await state()).place!=='celadon';j++){
  if(j)await select('celadon')
  await go('celadon')
 }
 await tap('mission:coach3');await tap('deploy');await at('scene')
 assert.equal(await page.evaluate(()=>game.b.level),11)
 await tap('enterBattle');await wait(()=>game.player()&&!game.acting)
 const before=await state()
 await tap('menu');await tap('retire');await tap('leave');await at('world')
 const after=await state()
 for(const k of ['box','coins','bag','badges','tms','done','side','day','hour','bond'])assert.deepEqual(after[k],before[k],k)
 console.log('Two different first Gyms, optional Forest, first arrivals, revisits, saving results, level cap and free retirement passed.')
},1440,900,null,true)
