// Start with a Viridian request and a repeatable Pidgey catch. Keep copies
// of that hunt for each exit. A second campaign tests a full party.
const fs=require('node:fs')
require('./launch.cjs')(async({page,cmd,wait,ready,assert,snap,cell})=>{
 fs.mkdirSync('.work/wild31',{recursive:true})
 const {fieldParty}=await import('./kanto-fixtures.mjs')
 const {save}=await import('./kanto-path.mjs')
 const town=seed=>{
  const c=fieldParty(seed,[4,7,25,1])
  c.cityStep=5;c.order=[3,1,2,0]
  return c
 }
 const {validSave}=await import('../src/saves.js')
 const screen=name=>wait(n=>game.page===n,name)
 const manual=()=>wait(()=>game.ready&&game.player()&&!game.page&&!game.acting)
 const state=()=>page.evaluate(()=>game.snapshot())
 const copy=d=>JSON.parse(JSON.stringify(d))
 const restore=async d=>{
  assert.ok(validSave(d))
  await page.evaluate(async data=>{await game.load(data);game.save()},d)
  await ready()
 }
 const home=async c=>{await restore(save(c));await screen('world')}
 const reload=async()=>{await page.reload();await ready()}
 const text=()=>page.locator('#modal').innerText()
 const testWidth=async(w,h)=>{
  await page.setViewportSize({width:w,height:h})
  await page.waitForTimeout(125)
  const problems=await page.evaluate(()=>{
   const issues=[]
   for(const el of document.querySelectorAll('.dialog,.dialog-body,.foot,.hunt-exit,.wild-lineup,.out-of-balls,.enemy-moves,.enemy-moves>span')){
    if(el.clientWidth&&el.scrollWidth>el.clientWidth+2)issues.push(el.className+' '+el.scrollWidth+' > '+el.clientWidth)
   }
   for(const e of document.querySelectorAll('.foot button')){
    const r=e.getBoundingClientRect()
    if(!e.offsetWidth)continue
    const point=document.elementFromPoint(r.x+r.width/2,r.y+r.height/2)
    if(!e.contains(point))issues.push(e.dataset.act+' is covered')
   }
   return issues
  })
  assert.deepEqual(problems,[],w+'×'+h+' '+problems.join(', '))
 }
 const layouts=async name=>{
  for(const [w,h] of [[390,844],[844,390],[320,568],[568,320],[768,1024],[1440,900]]){
   await testWidth(w,h)
   if([390,844,1440].includes(w))await snap('wild31/'+name+'-'+w)
  }
 }
 const enterWild=async()=>{await cmd('menu');await cmd('modes');await cmd('gameMode:wild');await screen('huntExit')}
 const pin=async id=>{
  await cmd('menu');await cmd('dex');await cmd('entry:'+id);await cmd('pinTrail:'+id)
  const note=await page.locator('#trail-box').innerText()
  await cmd('dex');await cmd('menu');await cmd('close');await manual()
  return note
 }
 const speed=async()=>page.evaluate(()=>{game.settings.speed=2.5;game.settings.reduced=true})
 await speed()
 await cmd('menu');await cmd('retire');await cmd('leave');await screen('world')
 await cmd('explore');await cmd('deploy');await manual()
 await cell(60);await wait(()=>game.mode==='skills'&&!game.acting)
 await cmd('capture');await cmd('aim:Ultra Ball');await cmd('aimAt:7');await cmd('confirm')
 await screen('firstReturn');await cmd('back');await manual()
 const caught=copy(await state())
 assert.equal(caught.b.captured.length,1)
 assert.equal(caught.b.bag['Ultra Ball'],0)
 const checkRun=async()=>{
  await screen('result')
  for(const reloaded of [false,true]){
   if(reloaded){await reload();await screen('result')}
   const {b,c,resume}=await state()
   assert.equal(b.end,'escaped')
   assert.equal(c.box.filter(m=>m.id===16).length,1)
   assert.equal(c.bag['Ultra Ball'],0)
   assert.equal(c.expeditions,1)
   assert.equal(c.hour,10)
   assert.ok(!resume)
  }
 }
 await enterWild()
 assert.match(await text(),/lose all catches/)
 assert.match(await text(),/Pidgey/)
 assert.equal(await page.evaluate(()=>document.activeElement.dataset.act),'close')
 await page.keyboard.press('Enter');await manual()
 assert.deepEqual(copy((await state()).b),caught.b)
 await enterWild()
 await layouts('discard')
 await cmd('runWild');await screen('runWild')
 assert.match(await text(),/Pidgey/)
 await cmd('confirmRun');await checkRun()
 await restore(caught)
 await cmd('menu');await cmd('modes');await cmd('gameMode:sandbox');await cmd('launchCustom');await ready()
 await reload()
 const sandbox=copy(await state())
 assert.deepEqual(sandbox.resume.b.captured,caught.b.captured)
 await enterWild()
 assert.match(await text(),/paused hunt/i)
 assert.match(await text(),/Pidgey/)
 assert.equal(await page.evaluate(()=>document.activeElement.dataset.act),'restoreStory')
 await cmd('runWild');await screen('runWild')
 await page.keyboard.press('Escape');await screen('modes')
 assert.equal((await state()).resume.b.captured.length,1)
 await cmd('gameMode:wild');await cmd('restoreStory');await manual()
 assert.equal((await state()).b.captured.length,1)
 await restore(sandbox)
 await enterWild();await cmd('runWild');await cmd('confirmRun');await checkRun()
 await restore(sandbox);await enterWild();await cmd('wildDepart');await screen('brief')
 await reload();await screen('world')
 const discarded=await state()
 assert.ok(!discarded.c.caught.includes(16)&&!discarded.resume)
 assert.equal(discarded.c.bag['Ultra Ball'],1)
 assert.equal(discarded.c.expeditions,0)
 const full=town(12981)
 const {createMon}=await import('../src/roster.js')
 for(const id of [15,23]){
  full.order.push(full.box.length)
  full.box.push(createMon(id))
  full.caught.push(id);full.seen.push(id)
 }
 await home(full);await cmd('explore');await cmd('deploy');await manual()
 const star=(await state()).b.units.find(v=>v.wild&&v.luminous)
 assert.equal(star.name,'Spearow')
 await cell(60);await wait(()=>game.mode==='skills'&&!game.acting)
 await cmd('capture');await cmd('aim:Ultra Ball');await cmd('aimAt:'+star.uid);await cmd('confirm')
 await wait(()=>game.player()&&!game.acting&&game.b.captured.length===1)
 assert.equal(await page.evaluate(()=>game.page),'','Do not repeat Oak’s return prompt in the same browser')
 await cmd('menu');await cmd('retire')
 assert.match(await text(),/✦ Spearow/)
 await cmd('close');await manual()
 await enterWild();assert.match(await text(),/✦ Spearow/)
 await cmd('runWild');await cmd('confirmRun');await screen('result')
 await reload();await screen('result')
 const kept=(await state()).c
 assert.deepEqual(kept.order,full.order)
 assert.equal(kept.box.length,7)
 assert.equal(kept.bag['Ultra Ball'],0)
 for(const k of ['id','level','luminous','iv','moves','nature'])assert.deepEqual(kept.box[6][k],star[k])
 console.log('Active and suspended discard, safe default, shiny Spearow sent to the PC, Run review, cancellation, resume and reload passed.')

 const poor=town(7160)
 for(const key of ['Poké Ball','Great Ball','Ultra Ball'])poor.bag[key]=0
 await home(poor)
 await cmd('explore')
 assert.match(await text(),/No Poké Balls left/)
 assert.doesNotMatch(await text(),/Capture new partners|then use Catch|Defeat or catch|then throw|cover your throws/i)
 poor.trail=19
 await home(poor)
 await cmd('explore')
 assert.match(await text(),/No Poké Balls left/)
 assert.match(await text(),/Defeat all the wild Pokémon\./)
 assert.doesNotMatch(await text(),/then use Catch|weaken it|then throw|cover your throws/i)
 assert.match(await text(),/move and attack right away/)
 assert.match(await text(),/WILD · LV\. 4–5/i)
 assert.deepEqual(await page.locator('.wild-intro small').allTextContents(),['Lv. 5 · New','Lv. 4 · New','Lv. 5 · New'])
 await layouts('empty')
 await cmd('shop:Supplies');await cmd('buy:Poké Ball');await cmd('back');await screen('brief')
 assert.equal(await page.locator('.out-of-balls').count(),0)
 assert.match(await text(),/then use Catch/)
 assert.match(await text(),/weaken it, then throw/)
 await cmd('matchups')
 const match=await page.evaluate(()=>game.lineupPreview.other.map(x=>x.moves))
 for(const [j,keys] of match.entries()){
  await cmd('compareFoe:'+j)
  assert.deepEqual(await page.locator('.enemy-moves>span').allTextContents(),keys)
 }
 await wait(()=>!document.querySelector('#toast.on'))
 await layouts('moves')
 await cmd('orderSave');await cmd('deploy');await manual()
 assert.ok(await page.locator('[data-act="capture"]').isEnabled())
 await home(poor);await cmd('explore');await cmd('deploy');await manual()
 assert.ok(await page.locator('[data-act="capture"]').isDisabled())
 await cmd('objective');await screen('mission')
 assert.match(await text(),/No Poké Balls/)
 assert.doesNotMatch(await text(),/then use Catch|then throw|Try a ball|Visit the Poké Mart|cover your throws/i)
 await cmd('close')
 await page.keyboard.press('3')
 assert.notEqual(await page.evaluate(()=>game.mode),'capture')
 await cmd('auto');await screen('autoTrail')
 assert.match(await text(),/no Poké Balls left/i)
 assert.doesNotMatch(await text(),/use Catch/)
 await cmd('close')
 await home({...poor,bond:{...poor.bond,Research:3}})
 await cmd('explore')
 assert.equal(await page.locator('.out-of-balls').count(),0)
 assert.match(await text(),/loaned Great Balls|Great Balls for this encounter/i)
 assert.match(await text(),/weaken it, then throw/)
 await cmd('deploy');await manual()
 assert.ok(await page.locator('[data-act="capture"]').isEnabled())
 console.log('Actual opposing levels, equipped moves, all-empty bag, Mart return, loan balls and disabled Catch passed.')

 await testWidth(390,844)
 await home(town(7160))
 await cmd('explore');await cmd('deploy');await manual()
 assert.match(await pin(19),/counts toward Rattata/)
 const checkPin=async name=>{
  const {c,ctx,b}=await state()
  assert.equal(ctx.expedition.trail,c.trail)
  assert.equal(b.units.find(v=>v.uid===b.trailUid)?.name,name)
  await wait(()=>document.querySelector('#tags')?.innerText.includes('Tracked'))
  await cmd('auto');await screen('autoTrail')
  assert.ok((await text()).includes('Keep hunting '+name+'?'))
  await cmd('close');await manual()
 }
 await checkPin('Rattata')
 await reload();await manual();await checkPin('Rattata')
 assert.match(await pin(16),/counts toward Rattata.*warnings follow Pidgey/s)
 await checkPin('Pidgey')
 await pin(16)
 assert.equal((await state()).b.trailUid,undefined)
 assert.doesNotMatch(await page.locator('#tags').innerText(),/Tracked/)
 await pin(16)
 await reload();await manual();await checkPin('Pidgey')
 // Exercise the original clue credit when Auto defeats the new pin without catching it.
 await page.evaluate(()=>{game.settings.autoCatch='Off'})
 await cmd('auto');await cmd('approveAuto');await wait(()=>game.page==='result',null,85000)
 const won=await state()
 assert.equal(won.b.end,'win')
 assert.equal(won.c.clues[19],2)
 assert.equal(won.c.clues[16],undefined)
 assert.equal(won.c.trail,16)
 assert.match(await text(),/Rattata.*Trail complete/s)
 console.log('Touch pinning, retargeting, unpinning, immediate tags, reload, Auto and original credit passed.')

 await testWidth(1440,900)
 await home(town(7160))
 await require('./kanto-open-group.cjs')(page,'explore')
 assert.equal(await page.locator('[data-act="explore"]:visible b').innerText(),'Tracks of Rattata')
 await cmd('explore')
 const original=(await state()).c.hunt
 await cmd('team')
 for(const idx of [3,2,1]){await cmd('detail:'+idx);await cmd('store')}
 await cmd('back');await screen('brief')
 for(let i=0;i<2;i++){
  await cmd('entry:32');await cmd('pinTrail:32');await cmd('returnBrief')
  assert.deepEqual(await page.locator('.wild-intro b').allTextContents(),['Rattata','Nidoran♂','Pidgey'])
  assert.deepEqual((await state()).c.hunt,original)
 }
 await cmd('matchups');await cmd('orderSave');await cmd('formation')
 await wait(()=>game.formation&&game.ready&&!game.acting)
 await cmd('formStart');await manual()
 assert.equal((await state()).b.id,4)
 assert.deepEqual((await state()).b.units.filter(v=>v.wild).map(v=>v.id),[19,32,16])
 console.log('Four partners to one kept Rattata, the two other opponents and the Viridian battlefield through Formation and deployment.')

 // A natural shiny Spearow and a complete Rattata trail, earned on an
 // earlier expedition. Neither pin changes nor discard can swap its color.
 const late={...town(12981),clues:{19:2}}
 await home(late)
 const view=()=>page.evaluate(()=>game.b.units.filter(v=>v.wild).map(v=>[v.name,v.luminous,v.level,v.nature,v.iv,v.moves]))
 await cmd('explore');await cmd('formation');await wait(()=>game.formation&&game.ready&&!game.acting)
 const locked=await view()
 assert.deepEqual(locked.at(-1).slice(0,2),['Spearow',true])
 await cmd('formCancel');await cmd('world');await cmd('dex');await cmd('entry:19');await cmd('pinTrail:19')
 await cmd('dex');await cmd('world')
 assert.match(await page.locator('.k-trail').innerText(),/Next group/)
 await reload();await screen('world');await cmd('explore')
 assert.match(await text(),/already scouted/)
 await cmd('deploy');await manual()
 assert.deepEqual(await view(),locked)
 await cmd('menu');await cmd('retire');await cmd('leave');await screen('world')
 await reload();await screen('world')
 await cmd('explore');await cmd('deploy');await manual()
 assert.deepEqual(await view(),locked)
 await cmd('runWild');await cmd('confirmRun');await screen('result')
 await cmd('world');await cmd('explore')
 assert.ok((await page.locator('.wild-intro b').allTextContents()).includes('Rattata'))
 console.log('Formation lock, shiny identity, discard, reload, next hunt and completed trail guarantee passed.')
},1440,900,null,true,67)
