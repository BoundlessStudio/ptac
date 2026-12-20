const fs=require('node:fs')
const path=require('node:path')
const dir='.work/collection/'+(process.env.COLLECTION_RUN||'standard')+'/'
const read=k=>JSON.parse(fs.readFileSync(dir+k+'.json','utf8'))
require('./launch.cjs')(async({page,cmd,wait,cell,assert,snap,ready})=>{
 const {validSave}=await import('../src/saves.js')
 const report=read('report'),last=read('last')
 assert.ok(['guardian','wild'].includes(report.finale),'Rebuild the collection to capture its actual final turn')
 const {save,actor,target,step,ball,returnState}=read('final-turn')
 const trial=report.finale==='guardian'
 const id=save.b.units.find(v=>v.uid===target).id
 assert.deepEqual(save.ctx,last.ctx)
 assert.deepEqual(save.b.units.filter(v=>v.side&&v.index!=null).map(v=>v.id),report.visits.at(-1).group)
 assert.equal(last.c.caught.at(-1),id)
 assert.equal(!!save.b.firstEdict,trial)
 assert.equal(!!save.ctx.expedition,!trial)
 const screen=k=>wait(v=>game.page===v,k)
 const load=async(d,key)=>{
  assert.ok(validSave(d))
  await page.evaluate(async d=>{
   game.settings.speed=3;game.settings.reduced=true;await game.load(d);game.save()
  },d)
  if(key)await screen(key)
  else await wait(()=>game.player()&&game.ready&&!game.acting)
 }
 const before=save.c.coins,prior=save.c.box.length
 const pending=save.b.captured.map(uid=>save.b.units.find(u=>u.uid===uid).id)
 assert.equal(new Set([...save.c.caught,...pending]).size,150)
 assert.ok(!pending.includes(id))
 assert.ok(!save.c.caught.includes(id))
 await load(save)
 await page.reload();await ready()
 assert.equal(await page.evaluate(()=>game.b.cur),actor)
 if(!trial){
  if(step!==save.b.units.find(v=>v.uid===actor).i){
   await cell(step);await wait(()=>game.mode==='skills'&&game.player())
  }
  await cmd('capture');await cmd('aim:'+ball);await cmd('aimAt:'+target)
  assert.match(await page.locator('#float').innerText(),/New Pokédex entry/)
  await snap('collection/last-throw')
  await cmd('confirm');await wait(uid=>game.b.captured.includes(uid)&&!game.acting,target)
  assert.equal(await page.evaluate(()=>game.b.captured.at(-1)),target)
 }
 if(!await page.evaluate(()=>game.b.end))await cmd('auto')
 if(await page.evaluate(()=>game.page==='autoTrail'))await cmd('approveAuto')
 await wait(()=>game.page==='result',null,55000)
 assert.ok(await page.evaluate(()=>game.b.end==='win'&&game.c.caught.length===151))
 assert.deepEqual(await page.evaluate(n=>JSON.parse(JSON.stringify(game.c.box.slice(n))),prior),last.c.box.slice(prior))
 if(trial)assert.match(await page.locator('.prize-trial').innerText(),/Trust earned · 2\/2/)
 // The guide previously showed a retired move in this screenshot. Use the
 // battle on screen and its real actors, even when the final entry is a gift.
 const {moves}=await import('../src/rules.js')
 const victory=await page.locator('.result').innerText()
 assert.match(victory,/Pokédex complete/i)
 assert.match(victory,/151 species/i)
 assert.match(victory,/Shiny Charm/i)
 assert.doesNotMatch(victory,/Seaquake|Worldheart|River Lesson|Sunbrook|Legends of the Wild/i)
 const reports=await page.evaluate(()=>game.b.report)
 for(const side of reports)for(const attack of [side.best,side.last]){
  if(attack)assert.ok(moves[attack.move],attack.move+' must be a current battle move')
 }
 await snap('collection/complete')
 const proof=await page.evaluate(()=>({bag:game.c.bag,reward:game.b.reward.coins,coins:game.c.coins,size:game.c.box.length}))
 assert.equal(proof.coins,before+proof.reward)
 assert.equal(proof.size,prior+last.b.reward.arrivals.length)
 await cmd('diploma')
 const award=await page.locator('.diploma-art').textContent()
 assert.match(award,/THE KANTO JOURNEY/)
 assert.match(award,/151 Pokémon species\s*in the Kanto Pokédex/)
 assert.doesNotMatch(award,/LEGENDS OF THE WILD|eight regions/i)
 await snap('collection/diploma')
 const [png]=await Promise.all([page.waitForEvent('download'),cmd('saveDiploma')])
 await png.saveAs(path.join(dir,'trainer-diploma.png'))
 await page.keyboard.press('Escape');await screen('result')
 await page.reload();await ready();await screen('result')
 assert.deepEqual(await page.evaluate(()=>({bag:game.c.bag,reward:game.b.reward.coins,coins:game.c.coins,size:game.c.box.length})),proof)
 await cmd('review');await screen('world')
 await cmd('explore');await screen('brief')
 assert.match(await page.locator('.charm-note').innerText(),/Shiny Charm active/)
 assert.equal(await page.locator('.new-species').count(),0)
 await snap('collection/charm-active')
 // When the last catch ends the fight there is no open turn to Run.
 // Never substitute a stale checkpoint from a different expedition.
 if(returnState){
  assert.deepEqual(returnState.ctx,save.ctx)
  await load(returnState)
  await cmd('runWild');await cmd('confirmRun');await screen('result')
  assert.equal(await page.evaluate(()=>game.c.caught.length),151)
  assert.equal(await page.evaluate(()=>game.c.coins),before)
  await cmd('diploma');await screen('diploma')
  await cmd('result');await screen('result')
 }
 await cmd('world');await screen('world')
 await cmd('dex');await cmd('diploma');await screen('diploma')
 assert.match(await page.locator('.diploma-art').textContent(),new RegExp(save.c.trainer.name))
 await load(read('completed'),'world')
 await page.locator('[data-act=trainer]:visible').last().click()
 await snap('collection/completed-trainer')
 await cmd('diploma');await screen('diploma')
 await cmd('trainerReturn');await screen('trainer')
 await cmd('dex');await screen('dex')
 await page.locator('[data-opt=dexStatus]').selectOption('Shiny')
 assert.equal(await page.locator('.dex-card').count(),new Set(read('completed').c.box.filter(v=>v.luminous).map(v=>v.id)).size)
 await snap('collection/shiny-dex')
 console.log((trial?'Recruited '+last.b.reward.guardian:'Threw the final '+ball+(returnState?' and checked Run':' to win the battle'))+' for #'+id+'. One reward across reload, diploma and Charm on the next expedition verified.')
},1470,930)

