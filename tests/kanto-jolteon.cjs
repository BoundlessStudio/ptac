// The combat update has a new save format. Generate a current checkpoint
// and prove the retired file cannot replace it.
const replay=async guard=>{
 const {jolt}=await import('./retry-fixture.mjs')
 const {restoreSave}=await import('../src/saves.js')
 const checkpoint=jolt()
 return require('./launch.cjs')(async({page,cmd,ready,wait,assert,snap})=>{
 assert.equal(restoreSave(require('./kanto-jolteon.json')),null)
 await page.evaluate(()=>{game.settings.reduced=true;game.settings.speed=2.5})
 if(await page.locator('[data-act="enterBattle"]:visible').count())await cmd('enterBattle')
 await wait(()=>game.ready&&game.player()&&!game.acting&&!game.page)
 assert.equal(await page.evaluate(()=>game.ctx.league),4)
 // With Earthquake now safe for its user the opening exchange changed.
 // An east-facing guard keeps the alternative Trailblaze finish in play.
 if(guard){
  const turn=await page.evaluate(()=>game.b.time)
  await cmd('guard');await cmd('face:0')
  await wait(t=>game.b.time>=t&&game.player()&&!game.acting&&!game.page&&game.b.log.some(s=>s.includes('guards')),turn)
 }
 await cmd('auto')
 if(await page.locator('[data-act="approveAuto"]:visible').count())await cmd('approveAuto')
 await wait(()=>game.page==='result',null,120000)
 const {end,move,enemy,spent,opponents}=await page.evaluate(()=>{
  const b=game.b,hit=b.report[1].last
  return {end:b.end,move:hit.move,enemy:b.units.find(v=>v.uid===hit.user).id,
   spent:hit.hp,opponents:b.units.filter(u=>u.side).map(u=>u.id)}
 })
 assert.deepEqual([end,move,enemy,spent],guard?['loss','Trailblaze',135,31]:['loss','Thunderbolt',135,18],String(opponents))
 const oak=page.locator('.retry-oak')
 const text=await oak.innerText()
 if(guard)assert.match(text,/Jolteon used Trailblaze for 31 HP. Pidgeot resists it. Watch out for Thunderbolt/)
 else assert.match(text,/Jolteon used Thunderbolt for 18 HP. Pikachu resists it. Keep Pikachu ready for Jolteon/)
 assert.doesNotMatch(text,/leading|up front/)
 assert.match(await page.locator('.retry-party').innerText(),/Restart at Lorelei/)
 const {league,order,coins,bag}=await page.evaluate(()=>game.c)
 assert.ok(!league)
 assert.deepEqual(order,checkpoint.c.order)
 assert.deepEqual(bag,checkpoint.c.bag)
 assert.equal(coins,checkpoint.c.coins)
 for(const [width,height] of [[390,844],[320,568],[844,390],[1366,768]]){
  await page.setViewportSize({width,height})
  await oak.scrollIntoViewIfNeeded()
  await page.waitForTimeout(160)
  assert.deepEqual(await page.locator('.dialog-body,.retry-oak,.retry-party,.foot').evaluateAll(nodes=>nodes.filter(n=>n.scrollWidth>n.clientWidth+1).map(n=>n.className)),[])
  if(width===390||width===1366)await snap('kanto/league-retry-'+(guard?'':'auto-')+width)
 }
 await page.reload();await ready();await wait(()=>game.page==='result')
 assert.equal(await oak.innerText(),text)
 await cmd('regroup')
 await wait(()=>game.page==='matchups')
 console.log('Jolt •',move,spent,'HP, counterplay, League restore, reload and regroup passed.')
},390,844,null,true,()=>checkpoint)
}
replay(false).then(()=>replay(true))
