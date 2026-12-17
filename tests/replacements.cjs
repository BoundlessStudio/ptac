const fs=require('node:fs')
require('./launch.cjs')(async({page,cmd,wait,ready,snap,assert})=>{
 const {lineup}=await import('./pokeball-fixture.mjs')
 fs.mkdirSync('.work/reserves',{recursive:true})
 const start=async options=>{
  await page.evaluate(async d=>{
   game.c=d.c;game.autosave=true;game.settings.reduced=true
   await game.start(d.b,d.ctx)
  },lineup(options))
  await wait(()=>game.ready&&game.player())
 }
 const pick=name=>wait(key=>game.page===key,name)
 const field=()=>page.evaluate(()=>JSON.stringify(game.b))
 const front=()=>page.evaluate(()=>game.b.units.filter(v=>!v.side&&v.hp&&!v.reserve).map(v=>v.uid))
 const esc=()=>page.keyboard.press('Escape')
 const sizes=async group=>{
  for(const [width,height] of [[1440,900],[844,390],[820,1180],[568,320],[412,892],[390,844],[320,568]]){
   await page.setViewportSize({width,height});await page.waitForTimeout(125)
   const issues=await page.evaluate(()=>{
    const errors=[...document.querySelectorAll('.dialog,.dialog-body,.dialog-head,.switch-row,.switch-edges,.next-header,.switch-time,.switch-types,.switch-stats,.switch-price,.switch-forecast,.switch-impact,.switch-match,.foot,.foot button')].filter(el=>el.clientWidth&&el.scrollWidth>el.clientWidth+2).map(el=>[el.className,el.clientWidth,el.scrollWidth])
    for(const f of document.querySelectorAll('.dialog .face')){
     if(f.offsetWidth!==f.offsetHeight)errors.push(['portrait',f.offsetWidth,f.offsetHeight])
    }
    for(const el of document.querySelectorAll('.foot button')){
     const r=el.getBoundingClientRect()
     if(!el.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2)))errors.push(el.dataset.act)
    }
    return errors
   })
   if(issues.length||[1440,390,320].includes(width))await snap('reserves/'+group+'-'+width)
   assert.deepEqual(issues,[],group+' '+width+' '+JSON.stringify(issues))
  }
  await page.setViewportSize({width:1440,height:900})
 }
 await start({follow:true})
 await cmd('wait');await pick('replace')
 assert.equal(await page.locator('.next-partner .switch-row').count(),4)
 assert.match(await page.locator('.next-header').innerText(),/Pikachu fainted/)
 assert.equal(await page.evaluate(()=>game.b.time),14)
 const frozen=await field()
 await esc();await page.keyboard.press('1');await page.keyboard.press('Space')
 await pick('replace')
 await sizes('list')
 await cmd('replacePick:4');await pick('replacePick')
 assert.match(await page.locator('.switch-price').innerText(),/No recall/)
 assert.match(await page.locator('.switch-forecast').innerText(),/Hydro Pump/)
 await sizes('incoming')
 await esc();await pick('replace')
 assert.equal(await field(),frozen)
 await page.reload();await ready();await pick('replace')
 assert.equal(await field(),frozen)
 await cmd('replacePick:4');await cmd('sendNext:4')
 await wait(()=>game.ready&&!game.acting&&game.player())
 assert.deepEqual(await front(),[2,4])
 assert.equal(await page.evaluate(()=>game.b.actions),1)
 assert.equal(await page.evaluate(()=>game.b.casts.length),0)
 assert.equal(await page.evaluate(()=>game.b.units[3].hp<game.b.units[3].max),true)
 await start({two:true})
 await cmd('wait');await pick('replace')
 assert.deepEqual(await front(),[])
 await cmd('replacePick:6');await cmd('sendNext:6');await pick('replace')
 assert.deepEqual(await front(),[6])
 assert.match(await page.locator('.next-header').innerText(),/Charmander fainted/)
 assert.equal(await page.evaluate(()=>game.b.time),14)
 await page.reload();await ready();await pick('replace')
 assert.deepEqual(await front(),[6])
 await cmd('replacePick:4');await cmd('sendNext:4');await wait(()=>game.player())
 assert.deepEqual(await front(),[4,6])
 assert.equal(await page.evaluate(()=>game.b.actions),1)
 await cmd('menu');await cmd('settings');await cmd('switch:askNext')
 assert.equal(await page.evaluate(()=>game.settings.askNext),false)
 await page.reload();await ready();assert.equal(await page.evaluate(()=>game.settings.askNext),false)
 await start({follow:true})
 await cmd('wait');await wait(()=>game.b.time>22&&!game.acting)
 assert.deepEqual(await front(),[2,3])
 assert.equal(await page.evaluate(()=>game.b.replacement),undefined)
 console.log('Bench choice, incoming Hydro Pump, reload, tied knockouts, two send-outs, seven layouts and party-order preference passed.')
})

