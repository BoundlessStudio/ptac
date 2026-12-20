require('./launch.cjs')(async({page,cmd,cell,wait,snap,assert})=>{
 const {battlefield}=await import('./field-fixture.mjs')
 const {at}=await import('../src/boards.js')
 const start=async b=>{
  await page.evaluate(async b=>{
   game.settings.reduced=true
   await game.start(b,{kind:'sandbox'})
  },b)
  await wait(()=>game.ready&&game.player())
 }
 for(const block of [false,true]){
  const {b,a,g}=battlefield({team:[25,1],enemy:[20],objective:'control'})
  a.i=b.goal;b.units[2].hp=0
  b.wave.i=at(b,8,5).i
  if(block)g.i=b.wave.i
  await start(b)
  await cmd('rally')
  await wait(()=>game.page==='rally')
  const order=await page.locator('.dialog-body').innerText()
  assert.match(order,block?/blocked/:/arriving/)
  assert.match(order,/1 of 3/)
  await cmd('close')
  assert.equal(await page.evaluate(()=>game.b.progress),0)
  await cmd('rally');await cmd('acceptRally')
  await wait(()=>!game.acting&&game.b.round===2)
  const status=await page.evaluate(()=>({held:game.b.progress,alive:game.b.units.filter(v=>v.side&&v.hp).length,end:!!game.b.end}))
  assert.deepEqual(status,{held:1,alive:block?0:1,end:false})
  await snap(block?'banner-denied':'banner-contested')
 }
 {
  const {b,a}=battlefield({team:[25],enemy:[19],objective:'escort',options:{traveler:54}})
  a.i=at(b,2,1).i
  const traveler=b.units.find(v=>v.escort)
  traveler.i=at(b,2,4).i;b.goal=at(b,9,4).i
  b.units[1].hp=0
  await start(b)
  await snap('escort-waypoints')
  await cmd('rally');await cmd('acceptRally')
  await wait(()=>game.page==='result'&&game.b.end==='win')
  assert.equal(await page.evaluate(()=>game.b.units.find(v=>v.escort).i),b.goal)
 }
 {
  const {b,a,g}=battlefield({team:[25],enemy:[20],objective:'sneak'})
  b.progress=2;b.goal=at(b,3,5).i
  a.steps=4;a.i=at(b,3,1).i;g.i=at(b,5,3).i;g.dir=2
  await start(b)
  await cell(b.goal)
  await wait(()=>game.page==='fatalMove')
  assert.match(await page.locator('h2').innerText(),/third alarm/)
  await snap('sneak-third')
  await cmd('close')
  assert.equal(await page.evaluate(()=>game.b.progress),2)
  await cell(b.goal);await cmd('acceptMove:'+b.goal)
  await wait(()=>game.page==='result'&&game.b.end==='loss')
  a.i=at(b,3,3).i;a.moves=['Thunder','Thunder Wave']
  await start(b)
  await page.keyboard.press('Space');await wait(()=>game.page==='lastAlarm')
  await cmd('close');await cmd('skills');await cmd('aim:Thunder')
  await cell(g.i)
  await wait(()=>game.projection?.alarmLoss)
  assert.match(await page.locator('[data-act="confirm"]').innerText(),/Confirm risk/)
  await page.keyboard.press('Escape');await cmd('aim:Thunder Wave');await cell(g.i)
  // Paralysis reduces Speed but the guard can still see Pikachu.
  await wait(()=>game.projection?.alarmLoss)
  assert.match(await page.locator('[data-act="confirm"]').innerText(),/Confirm risk/)
  assert.match(await page.locator('.aim-panel').innerText(),/Paralysis/)
  assert.equal(await page.evaluate(()=>game.b.progress),2)
 }
 {
  const {b,a,g}=battlefield({team:[19],enemy:[20],objective:'sneak'})
  b.progress=2;b.goal=at(b,3,5).i
  a.i=at(b,4,3).i;a.moves=['Tackle','Bite'];g.i=at(b,5,3).i;g.dir=2
  await start(b)
  await cmd('skills');await cmd('aim:Tackle');await cell(g.i)
  await wait(()=>game.projection?.alarmLoss)
  await page.keyboard.press('Escape');await cmd('aim:Bite');await cell(g.i)
  await wait(()=>game.target!=null&&game.projection&&!game.projection.alarmLoss)
  assert.match(await page.locator('.aim-panel').innerText(),/Flinch/i)
  assert.doesNotMatch(await page.locator('[data-act="confirm"]').innerText(),/risk/i)
  await cmd('confirm')
  await wait(()=>!game.acting&&game.b.actions>0)
  assert.ok(await page.evaluate(()=>game.b.progress===2&&!game.b.end&&game.b.log.some(s=>s.includes('used Bite'))))
 }
 console.log('Rallied with open and denied entries, escorted to gate and checked final-alarm warnings and a flinch escape.')
},1392,872)
