// Save three earned teams after Oak's guided opening. The first plays out
// its actual first loss. Then check both lessons with a compatible partner.
const fs=require('node:fs')
fs.mkdirSync('.work/kanto',{recursive:true})
async function training(first=1,gym=6){
 const {opening}=await import('./kanto-guide.mjs')
 const {visit,save,verify}=await import('./kanto-path.mjs')
 const {healAtCentre}=await import('../src/campaign.js')
 const {c}=opening(first,770,69,'Standard',true)
 c.cityStep=5
 visit(c,gym===6?'cinnabar':'vermilion',true)
 healAtCentre(c)
 verify(c)
 return save(c)
}
require('./launch.cjs')(async({page,cmd,ready,wait,assert,snap})=>{
 const {catalogByKey}=await import('../src/story.js')
 const at=k=>wait(s=>game.page===s,k)
 const el=a=>page.locator('[data-act="'+a+'"]:visible').last()
 const team=()=>page.evaluate(()=>game.c.box)
 const check=async where=>{
  for(const [width,height] of [[390,844],[320,568],[568,320],[844,390],[1366,768]]){
   await page.setViewportSize({width,height})
   await page.waitForTimeout(120)
   assert.deepEqual(await page.locator('.dialog-body,.region-title,.retry-oak,.retry-party,.foot').evaluateAll(els=>els.filter(e=>e.scrollWidth>e.clientWidth+1).map(e=>e.className)),[],where+' on '+width)
   if(where==='retry'){
    const rects=await page.locator('.retry-actions button').evaluateAll(buttons=>buttons.map(b=>{
     const panel=b.closest('.dialog-body').getBoundingClientRect()
     const r=b.getBoundingClientRect()
     return [r.top-panel.top,panel.bottom-r.bottom,r.height]
    }))
    assert.equal(rects.length,2)
    for(const [above,below,h] of rects)assert.ok(above>=-1&&below>=-1&&h>=37,'See both recovery actions without scrolling '+[width,height,above,below,h])
   }
   if(width===390||width===1366||height<=390)await snap('kanto/coach-'+where+'-'+width)
  }
  await page.setViewportSize({width:390,height:844})
 }
 await at('world')
 await page.evaluate(()=>{game.settings.reduced=true;game.settings.speed=2.5})
 await cmd('mission:coach6');await at('brief')
 const [lead,second]=await team()
 const line=await page.locator('.brief-team').innerText()
 assert.ok(line.includes('Bulbasaur Lv. '+lead.level+' & Pidgey Lv. '+second.level+' start.'))
 const opening=await page.locator('.region-title').innerText()
 assert.match(opening,/Psyduck.*Cerulean City.*Rain Dance/)
 await check('before')
 const {coins,day}=await page.evaluate(()=>game.c)
 await el('deploy').tap();await cmd('enterBattle')
 await wait(()=>game.player()&&!game.acting&&!game.page)
 assert.equal(await page.evaluate(()=>game.b.gym),false)
 await cmd('auto')
 if(await el('approveAuto').count())await cmd('approveAuto')
 await wait(()=>game.page==='result',null,90000)
 const b=await page.evaluate(()=>game.b),c=await page.evaluate(()=>game.c)
 assert.equal(b.end,'loss')
 assert.equal(c.coins,coins-Math.floor(coins/10))
 assert.ok((await page.locator('body').innerText()).includes('Blacked out · −'+(coins-c.coins)+' ₽'))
 assert.equal(c.day,day+1)
 assert.ok(!c.done.includes(catalogByKey.coach6.n)&&!c.badges.length)
 assert.match(await page.locator('.retry-party').innerText(),/Psyduck.*Rain Dance.*Fire.*Water Gun/)
 await check('retry')
 await el('findCounter').tap();await at('dexEntry')
 await cmd('pinTrail:54');await cmd('result');await at('result')
 await page.reload();await ready();await at('result')
 assert.equal(await page.evaluate(()=>game.c.trail),54)
 await cmd('regroup');await at('matchups')
 assert.equal(await page.evaluate(()=>game.lineupPreview.gymId),6)
 await cmd('orderSave');await at('brief')
 assert.equal(await page.locator('.region-title').innerText(),opening)
 // Two first-Gym saves that used to get the same ineffective advice at
 // every defeat. Use the real briefing, Auto turns and the actual result.
 for(const [id,key] of [['psyduck','coach6'],['squirtle','gym6']]){
  const campaign=JSON.parse(fs.readFileSync('tests/fixtures/cinnabar-'+id+'.json'))
  await page.evaluate(data=>game.load(data),campaign)
  await at('world')
  await cmd('mission:'+key);await at('brief')
  if(id==='psyduck'){
   assert.match(await page.locator('.region-title').innerText(),/Psyduck learns Rain Dance at Lv\. 5/)
   await check('learner')
  }
  await el('deploy').tap();await cmd('enterBattle')
  // A frail lead can faint before our first action.
  await wait(()=>!game.acting&&(game.page==='replace'||game.player()&&!game.page),null,60000)
  await cmd('auto')
  if(await el('approveAuto').count())await cmd('approveAuto')
  await wait(()=>game.page==='result',null,90000)
  const before=await page.locator('.retry-party').innerText()
  assert.match(before,id==='psyduck'?/Lv\. 5.*reserve earns EXP/:/Vulpix.*Sunny Day.*half HP/)
  assert.doesNotMatch(before,/Track Psyduck/)
  await check(id)
  await page.reload();await ready();await at('result')
  assert.equal(await page.locator('.retry-party').innerText(),before)
  await el('regroup').tap()
  await wait(()=>game.page!=='result')
  assert.deepEqual(await page.evaluate(()=>game.c.order),campaign.c.order)
 }
 for(const [gym,move] of [[6,'Rain Dance'],[2,'Mud Shot']]){
  const save=await training(7,gym)
  await page.evaluate(data=>localStorage.setItem('ptac-kanto-3-1',JSON.stringify(data)),save)
  await page.reload();await ready();await at('world')
  await cmd('mission:coach'+gym);await at('brief')
  assert.match(await page.locator('.region-title').innerText(),new RegExp('free Move Reminder.*Squirtle '+move))
  const before=await team()
  await cmd('matchups');await cmd('reminders')
  await el('comparePlan:0').tap();await at('remindCompare')
  assert.equal(await page.evaluate(()=>game.lineupPreview.tip.move.name),move)
  await cmd('stageMove');await at('matchups')
  assert.deepEqual(await team(),before)
  await cmd('orderSave');await at('brief')
  const updated=await team()
  assert.deepEqual(updated.slice(1),before.slice(1))
  assert.ok(updated[0].moves.includes(move))
  assert.equal(await page.evaluate(()=>game.c.coins),save.c.coins)
  assert.match(await page.locator('.region-title').innerText(),new RegExp('Squirtle has '+move))
 }
 console.log('Before the Badge • Cinnabar training defeat, Cerulean trail, reload, weather lesson, Ground coverage and free staging passed on the Gym trainer screen.')
},390,844,null,true,training)
