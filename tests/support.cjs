require('./launch.cjs')(async({cmd,page,wait,assert,snap,ready})=>{
 const [target,half]=await page.evaluate(async()=>{
  const mon=game.b.units[1]
  // Let the last two partners faint first, so Revive can fill an empty
  // field slot. Queue the enemy immediately after Charmander's return.
  for(const u of game.b.units){
   if(u.reserve){delete u.reserve;delete u.restAt;u.hp=0}
   if(u.side)u.at=game.b.time+66+u.index
  }
  mon.hp=0;await game.stage.sync();game.begin()
  return [mon.uid,Math.ceil(mon.max/2)]
 })
 await cmd('bag');await cmd('aim:Revive')
 await cmd('aimAt:'+target)
 await snap('revive')
 assert.match(await page.locator('#float').innerText(),/Charmander/)
 await cmd('confirm')
 await wait(()=>!game.acting)
 assert.deepEqual(await page.evaluate(()=>[game.b.bag.Revive,game.b.units[1].hp,game.stage.models.has(2)]),[1,half,true])
 const persisted=await page.evaluate(()=>JSON.parse(localStorage.getItem('pwt-story-v2-1')).b)
 assert.equal(persisted.units[1].hp,half)
 assert.equal(persisted.cur,target)
 await page.reload();await ready()
 assert.deepEqual(await page.evaluate(()=>[game.b.bag.Revive,game.b.units[1].hp,game.stage.models.has(2),game.b.cur]),[1,half,true,target])
 await cmd('wait')
 await wait(()=>game.player()&&game.b.cur!==2)
 assert.ok(await page.evaluate(()=>game.b.actions>2&&game.b.bag.Revive===1))
 console.log('Fainted allies can be targeted through the forecast panel and return after reload.')
})

