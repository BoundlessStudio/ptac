const fs=require('node:fs')
fs.mkdirSync('.work/kanto/practice',{recursive:true})
require('./launch.cjs')(async({page,cmd,ready,wait,assert})=>{
 const {save,verify,viridian}=await import('./kanto-path.mjs')
 const start=viridian(4,431)
 let c
 const state=()=>page.evaluate(()=>game.c)
 const at=key=>wait(k=>game.page===k&&game.ready&&!game.acting,key)
 const tap=key=>page.locator('[data-act="'+key+'"]:visible').last().tap()
 const reload=async()=>{await page.reload();await ready();await at('drill')}
 const fit=async key=>{
  for(const [width,height] of [[1440,900],[844,390],[568,320],[320,568],[390,844]]){
   await page.setViewportSize({width,height});await page.waitForTimeout(215)
   const bad=await page.evaluate(()=>{
    const issues=[]
    for(const sel of ['.dialog','.dialog-body','.lab-board','.lab-voice','.lab-choices','.lab-choice']){
     for(const el of document.querySelectorAll(sel))if(el.offsetWidth&&el.scrollWidth>el.clientWidth+1)issues.push([el.className,el.scrollWidth,el.clientWidth])
    }
    if(game.page==='drill'){
     const r=document.querySelector('.dialog').getBoundingClientRect()
     for(const v of game.b.units){
      const p=game.stage.point(game.b.tiles[v.i],.45)
      if(p.x<10||p.x>=innerWidth-10||p.y<14||p.y>=innerHeight-14||p.x>=r.left&&p.y>=r.top&&p.x<=r.right&&p.y<=r.bottom)issues.push([v.name,p.x,p.y])
     }
    }
    return issues
   })
   if(bad.length||[390,568,1440].includes(width))await page.screenshot({path:'.work/kanto/practice/'+key+'-'+width+'.png'})
   assert.deepEqual(bad,[],key+' '+width+' '+JSON.stringify(bad))
  }
 }
 const show=async key=>{await tap('labOpen:'+key);await at('drill');await wait(k=>game.ctx.lab?.key===k&&game.ctx.lab.actions.length===0,key)}
 const choose=async (action,text)=>{
  const before=await page.evaluate(()=>game.ctx.lab.actions.length)
  await tap('labUse:'+action);await at('drill')
  await wait(n=>game.ctx.lab.actions.length===n+1,before)
  assert.match(await page.locator('.lab-voice').innerText(),text)
  const snap=await page.evaluate(()=>game.snapshot())
  verify(snap.c,snap.b,snap.ctx)
  assert.deepEqual(snap.c,c)
 }
 await page.evaluate(d=>game.load(d),save(start));await at('world')
 c=await state()
 await tap('club:enter:gear');await tap('club:oak');await tap('labList');await fit('choices')
 await show('power');await fit('ratio')
 await choose('Ice Punch',/would hit harder/);await show('power')
 await choose('Ice Beam',/stronger hit/)
 await show('immune');await fit('immune')
 await choose('Thunderbolt',/lost no HP/)
 await show('immune');await choose('Quick Attack',/ticks/)
 await show('charge');await fit('interrupt')
 await reload();assert.equal(await page.evaluate(()=>game.b.casts.length),1)
 await choose('guard',/in half/);await show('charge')
 await choose('dodge',/moved clear/);await show('charge')
 await choose('Air Slash',/lost the attack/)
 await show('sun');await choose('Solar Beam',/instant/)
 await show('recharge');await choose('Hyper Beam',/must recharge/)
 await reload();await fit('reply')
 await choose('Water Gun',/another turn/);await fit('done')
 await tap('labExit');await at('labList')
 await wait(()=>document.querySelectorAll('.k-task small').length>=5)
 assert.equal(((await page.locator('.dialog').innerText()).match(/practiced/gi)||[]).length,5)
 await tap('world');await at('world')
 assert.deepEqual(await state(),c)
 await page.reload();await ready();await at('world')
 await tap('club:enter:gear');await tap('club:oak');await tap('oakLessons');await tap('labList')
 await show('recharge');await page.keyboard.press('Escape');await at('labList')
 await cmd('world');await at('world')
 assert.deepEqual(await state(),c)
 console.log('Five 3D exercises, all nine choices, ten player actions checked and two mid-exercise reloads passed, including touch, rotation, exit and campaign isolation.')
},390,844,undefined,true)
