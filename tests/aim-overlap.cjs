// The target's HP bar can coincide with a different legal attack tile.
// Exercise real mouse and touch events through the battle interface.
const fs=require('node:fs')
const out='.work/review/selection-fade'
fs.mkdirSync(out,{recursive:true})
require('./launch.cjs')(async({page,assert,wait,cmd})=>{
 const {battle}=await import('../src/combat.js')
 const b=battle({map:0,team:[25,9],enemy:[19,95],level:24,weather:'Clear',manual:true,wild:false})
 const places=[35,48,37,40]
 b.units.forEach((u,i)=>{u.i=places[i];u.dir=i<2?0:2;u.at=b.time+i*9})
 b.cur=b.units[0].uid
 await page.evaluate(async b=>{
  game.settings.grid=true;game.settings.reduced=true;game.settings.quality='Balanced'
  await game.start(b,{kind:'sandbox'})
  const f=game.stage
  for(const p of [f.view,f.pose])Object.assign(p,{pitch:.53,angle:0,x:-.043,y:.025,zoom:1.45})
  f.layout()
  window.scenePick=()=>b.units.map(u=>{
   const a=f.models.get(u.uid),o=a.occlusion
   const p=f.point(b.tiles[u.i],.035),bar=a.hp.querySelector('.health').getBoundingClientRect()
   return {id:u.id,i:u.i,uid:u.uid,alpha:o.behindBox.value.w,focus:f.focusTarget,
    hp:{x:bar.x+bar.width/2,y:bar.y+bar.height/2},ring:{x:p.x,y:p.y},
    pick:f.pick(bar.x+bar.width/2,bar.y+bar.height/2,true)?.i}
  })
 },b)
 const initial=await page.evaluate(()=>JSON.stringify(game.b))
 await cmd('skills')
 await cmd('aim:Thunderbolt')
 for(const [width,height,where] of [[1440,900,'hp'],[390,844,'ring'],[844,390,'hp']]){
  await page.setViewportSize({width,height})
  await page.waitForTimeout(360)
  const scene=await page.evaluate(()=>scenePick())
  const target=scene[2]
  const {x,y}=target[where]
  assert.equal(await page.evaluate(({x,y})=>document.elementFromPoint(x,y)?.tagName,{x,y}),'CANVAS')
  assert.equal(target.pick,37)
  await page.mouse.move(x,y)
  await page.waitForTimeout(300)
  assert.equal(await page.evaluate(()=>scenePick()[1].alpha),0)
  if(width<1000)await page.touchscreen.tap(x,y)
  else await page.mouse.click(x,y)
  await wait(()=>game.target===37&&scenePick()[1].alpha>.5)
  assert.equal(await page.evaluate(()=>game.stage.focusTarget),target.uid)
  await page.screenshot({path:out+'/aim-'+width+'.png'})
  assert.equal(await page.evaluate(()=>JSON.stringify(game.b)),initial)
  await page.keyboard.press('Escape')
  await wait(()=>game.mode==='skills'&&scenePick()[1].alpha===0)
  await cmd('aim:Thunderbolt')
 }
 // The square beside Rattata is still available for ground targeting.
 await page.setViewportSize({width:1440,height:900})
 await page.waitForTimeout(300)
 const cell=await page.evaluate(()=>game.stage.point(game.b.tiles[26],.035))
 await page.mouse.click(cell.x,cell.y)
 await wait(()=>game.target===26)
 assert.equal(await page.evaluate(()=>game.stage.focusTarget),undefined)
 await page.keyboard.press('Escape')
 await cmd('aim:Thunderbolt')
 await cmd('compare')
 await wait(()=>game.positions?.options?.uid===game.b.mark&&scenePick()[1].alpha>.5)
 await cmd('compareTile')
 await wait(()=>!game.positions.options&&scenePick()[1].alpha===0)
 await page.keyboard.press('Escape')
 await wait(()=>game.mode==='aim'&&!game.positions)
 assert.equal(await page.evaluate(()=>JSON.stringify(game.b)),initial)
 console.log('Mouse hover, target locks via health bar and ring, compare and cancel passed.')
},1440,900,null,true)

