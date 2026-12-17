require('./launch.cjs')(async({page,cmd,snap,wait,assert,cell})=>{
 const before=await page.evaluate(()=>({b:JSON.stringify(game.b),i:game.b.units[0].i}))
 await cmd('skills');await cmd('aim:Thunderbolt')
 await snap('compare-aim')
 await cmd('compare')
 await wait(()=>game.positions?.selected)
 await snap('compare-desktop')
 const choose=await page.evaluate(()=>{
  const p=game.positions
  if(!p.options.uid||game.stage.focusTarget!==p.options.uid)throw Error('Camera lost the chosen Pokémon')
  return {picks:p.picks.map(v=>v.name),cells:p.cells}
 })
 console.log(choose)
 assert.ok(choose.picks.includes('Rattata')&&choose.cells.length>1)
 const photos=['compare-tablet','compare-phone','compare-land']
 for(const [w,h] of [[820,1180],[390,844],[844,390]]){
  await page.setViewportSize({width:w,height:h})
  await snap(photos.shift())
  const check=await page.evaluate(()=>{
   const q=document.querySelector('.position-panel'),b=q.getBoundingClientRect()
   const r=q.querySelector('[data-act="takePosition"]').getBoundingClientRect()
   const e=document.elementFromPoint(r.x+r.width/2,r.y+r.height/2)
   return {fits:b.x>=-1&&b.right<=innerWidth+1&&b.top>=-1&&b.bottom<=innerHeight+1&&q.scrollWidth<=q.clientWidth+1,button:e.closest('[data-act]')?.dataset.act}
  })
  assert.deepEqual(check,{fits:true,button:'takePosition'})
 }
 await page.setViewportSize({width:1440,height:900})
 await cmd('compareTile')
 await wait(()=>!game.positions.options)
 await page.waitForTimeout(370)
 await cell(51)
 await wait(()=>!!game.positions.options)
 const goal=await page.evaluate(()=>game.positions.selected.i)
 const alternate=await page.evaluate(goal=>game.positions.cells.find(i=>i!==goal&&i!==game.positions.from),goal)
 assert.ok(Number.isInteger(alternate))
 await cell(alternate)
 await wait(i=>game.positions.selected.i===i,alternate)
 assert.equal(await page.evaluate(()=>JSON.stringify(game.b)),before.b)
 const chosen=await page.evaluate(()=>{
  const c=game.positions.selected
  return {aim:c.aim,i:c.i,projection:c.impact}
 })
 await snap('compare-choice')
 await cmd('takePosition')
 await wait(()=>game.player()&&game.mode==='aim'&&game.b.units[0].moved&&game.target!=null)
 const after=await page.evaluate(()=>({aim:game.target,i:game.b.units[0].i,projection:game.projection}))
 assert.deepEqual(after,chosen)
 await snap('compare-after')
 assert.equal(await page.locator('[data-act="compare"]').count(),0)
 await cmd('move')
 await wait(()=>game.mode==='move')
 assert.equal(await page.evaluate(()=>game.b.units[0].i),before.i)
 await cmd('skills');await cmd('aim:Thunder Shock')
 await cell(42)
 await wait(()=>!!game.positions?.options)
 await page.keyboard.press('Escape')
 await wait(()=>game.mode==='aim'&&!game.positions)
 await cmd('compare')
 await cmd('takePosition')
 await wait(()=>game.player()&&game.mode==='aim'&&game.target!=null)
 await cmd('confirm')
 await wait(()=>!game.acting&&game.b.actions>0)
 assert.ok(await page.evaluate(()=>game.b.log.some(line=>line.includes('used Thunder Shock'))))
 console.log('Compared positions, walked, matched the full forecast, undid and completed an attack.')
},1440,900)

