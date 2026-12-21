const fs=require('node:fs')
require('./launch.cjs')(async({page,cmd,wait,assert,snap,ready})=>{
 const {health,derive}=await import('../src/roster.js')
 fs.mkdirSync('.work/trainer',{recursive:true})
 const is=key=>wait(k=>game.page===k,key)
 const snapshot=()=>page.evaluate(()=>game.c)
 const check=async function(){
  for(const [width,height] of [[1280,800],[1024,576],[844,390],[768,1024],[610,820],[568,320],[390,844],[320,568]]){
   await page.setViewportSize({width,height})
   await page.waitForTimeout(100)
   const errors=await page.evaluate(()=>{
    const report=[]
    for(const el of document.querySelectorAll('.centre-room,.dialog-body,.foot,.foot button,.centre-care,.centre-partner,.centre-partner .meter,.centre-hours,.centre-rest')){
     if(el.scrollWidth>el.clientWidth+1)report.push([el.className,el.scrollWidth,el.clientWidth])
    }
    return report
   })
   if(errors.length||[1280,390,568].includes(width))await snap('trainer/centre-'+width)
   assert.deepEqual(errors,[],width+'x'+height+' '+JSON.stringify(errors))
  }
 }
 const battle=await snapshot()
 await page.evaluate(async()=>{await game.dispatch('healParty');await game.dispatch('centre')})
 assert.deepEqual(await snapshot(),battle)
 await is('')
 await cmd('menu');await cmd('retire');await cmd('leave');await is('world')
 await page.evaluate(()=>{
  const c=game.c
  c.box.push(...c.box.slice(0,3).map(m=>structuredClone(m)))
  c.order.push(4,5)
  c.hour=17;c.day=33;c.bag['Poké Ball']=0
  c.box[1].nickname='Fireside Sparks'
  c.box[5].nickname='WWWWWWWWWWWWWWW'
  c.box.forEach((m,i)=>m.condition=[.13,.4,1,.87,0,.92,.34][i])
  game.world()
 })
 const before=await snapshot()
 await cmd('centre');await is('centre')
 const hp=await page.locator('.centre-partner .meter strong').allInnerTexts()
 assert.deepEqual(hp.map(s=>s.replace(/\s/g,'')),before.order.map(i=>health(before.box[i])+'/'+derive(before.box[i]).max))
 assert.match(await page.locator('.centre-care').innerText(),/6 Pokémon need care/)
 assert.match(await page.locator('.centre-care').innerText(),/That includes 1 in the PC\./)
 assert.match(await page.locator('.centre-hours').innerText(),/wild expeditions lend/)
 await check()
 await cmd('rest:dusk');await cmd('cancelRest')
 assert.deepEqual(await snapshot(),before)
 await cmd('healParty');await is('centre')
 const expected=structuredClone(before)
 expected.box.forEach(m=>delete m.condition)
 assert.deepEqual(await snapshot(),expected)
 assert.match(await page.locator('.centre-care').innerText(),/6 Pokémon healed/)
 assert.equal(await page.locator('[data-act="healParty"]').isDisabled(),true)
 await cmd('team:box');await is('team')
 assert.equal(await page.locator('.mon-card').count(),1)
 await page.keyboard.press('Escape');await is('centre')
 assert.match(await page.locator('.centre-care').innerText(),/full health/)
 await page.setViewportSize({width:1280,height:800})
 await cmd('team');await is('team');await page.keyboard.press('Escape');await is('centre')
 await page.reload();await ready();await is('world')
 assert.deepEqual(await snapshot(),expected)
 await cmd('centre');await cmd('rest:dusk');await cmd('confirmRest');await is('world')
 const rested=await snapshot()
 assert.equal(rested.day,33);assert.equal(rested.hour,19);assert.equal(rested.bag['Poké Ball'],0);assert.deepEqual(rested.bag,before.bag)
 console.log('Party and PC healed without changing time, seed, money or items. Confirmed rest remains separate and reload-safe. Eight viewport sizes.')
})

