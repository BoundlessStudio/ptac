const fs=require('node:fs')
require('./launch.cjs')(async({page,cmd,wait,snap,assert})=>{
 const {lineup}=await import('./pokeball-fixture.mjs')
 fs.mkdirSync('.work/reserves',{recursive:true})
 // Hold the last frames of the hit so that the user can press the button
 // precisely after the knockout but before the acting HUD is removed.
 async function pending(rare=false,two=false,follow=false){
  const d=lineup({two,follow})
  if(follow)d.b.units[2].hp=1
  if(rare){
   d.b.wild=true
   d.b.units.filter(v=>v.side).forEach(v=>{v.wild=true;v.luminous=true})
  }
  await page.evaluate(async d=>{
   game.c=d.c;game.settings.reduced=true
   game.settings.speed=1;game.settings.askNext=true
   await game.start(d.b,d.ctx)
   const play=game.stage.animate.bind(game.stage)
   game.stage.animate=async(...args)=>{
    game.stage.animate=play
    await play(...args)
    await new Promise(resolve=>window.finishHit=resolve)
   }
  },d)
  await wait(()=>game.player()&&game.b.cur===1)
  await cmd('wait')
  await wait(()=>game.acting&&game.b.replacement&&window.finishHit)
 }
 const finish=()=>page.evaluate(()=>{window.finishHit();delete window.finishHit})
 const paused=key=>wait(k=>!game.acting&&game.page===k,key)
 const entered=(index=2)=>wait(i=>!game.acting&&game.auto&&!game.b.replacement&&!!game.b.units[i].deployed,index)
 const probe=()=>page.evaluate(()=>({
  active:game.b.units.filter(v=>!v.side&&v.hp&&!v.reserve).map(v=>v.uid),
  count:game.b.actions,auto:game.auto,choice:game.b.replacement||null
 }))
 await pending()
 await cmd('auto')
 assert.ok((await probe()).auto)
 await finish();await entered()
 assert.deepEqual((await probe()).active,[2,3])
 await cmd('auto')
 await pending()
 await cmd('auto');await cmd('auto');await finish();await paused('replace')
 assert.deepEqual(await probe(),{choice:1,count:1,active:[2],auto:false})
 await cmd('auto');await entered();await cmd('auto')
 // From the manual picker, Auto avoids a known Solar Beam knockout.
 await pending(false,false,true)
 await finish();await paused('replace')
 await cmd('auto');await entered(3)
 assert.deepEqual((await probe()).active,[2,4])
 await cmd('auto')
 await pending(false,true)
 await cmd('auto');await finish();await entered()
 assert.deepEqual((await probe()).active,[3,4])
 await cmd('auto')
 await pending(true)
 await cmd('auto');await finish();await paused('autoTrail')
 assert.match(await page.locator('.dialog').innerText(),/Shiny/)
 await snap('reserves/auto-shiny')
 await page.keyboard.press('Escape');await paused('replace')
 const old=await probe()
 assert.equal(old.auto,false)
 await cmd('auto');await paused('autoTrail')
 await page.locator('[data-act="close"].gold').click()
 await paused('replace')
 assert.deepEqual(await probe(),old)
 await cmd('auto');await cmd('approveAuto');await entered()
 assert.deepEqual((await probe()).active,[2,3])
 console.log('Auto during a knockout, toggling it back, a double knockout, Shiny confirmation, two cancellation routes and party order passed.')
})

