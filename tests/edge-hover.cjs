// Make sure a pointer at the bottom of a button stays inside the hitbox.
// A moving confirmation used to oscillate between hovered and unhovered.
require('./launch.cjs')(async({page,cmd,wait,assert})=>{
 async function edge(selector){
  const target=page.locator(selector).first()
  await page.mouse.move(2,2)
  await target.scrollIntoViewIfNeeded()
  await page.waitForTimeout(250)
  const box=await target.boundingBox()
  const x=Math.round(box.x+box.width/2),y=Math.floor(box.y+box.height-1)
  await page.mouse.move(x,y)
  const samples=await target.evaluate(async(e,[x,y])=>{
   const list=[]
   for(let i=0;i<14;i++){
    await new Promise(requestAnimationFrame)
    const r=e.getBoundingClientRect()
    list.push({y:r.y,hit:e.contains(document.elementFromPoint(x,y))})
   }
   return list
  },[x,y])
  assert.ok(samples.every(p=>p.hit&&Math.abs(p.y-box.y)<.1),selector+' moved away from the pointer '+JSON.stringify(samples))
  console.log(selector,'stable')
 }
 await page.emulateMedia({reducedMotion:'reduce'})
 await page.evaluate(()=>{game.settings.reduced=true;game.options()})
 await edge('.command:enabled:not(.selected)')
 await edge('.end-turn:enabled')
 await cmd('menu');await cmd('retire');await cmd('leave')
 await wait(()=>game.page==='world')
 await cmd('partyHome')
 await edge('.mon-card')
 await cmd('world')
 await cmd('mission:viridian0')
 await edge('[data-act="deploy"]')
 await cmd('matchups')
 await edge('[data-act="orderSave"]')
 await cmd('orderSave')
 await wait(()=>game.page==='brief')
},1366,768)
