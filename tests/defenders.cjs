require('./launch.cjs')(async({page,cmd,wait,snap,cell,assert})=>{
 const {battlefield}=await import('./field-fixture.mjs')
 const {at}=await import('../src/boards.js')
 const start=async b=>{
  await page.evaluate(async b=>{
   game.settings.reduced=true
   await game.start(b,{kind:'sandbox'})
  },b)
  await wait(()=>game.ready&&game.player())
 }
 const size=async (width,height)=>{await page.setViewportSize({width,height});await page.waitForTimeout(130)}
 const fit=async selector=>assert.deepEqual(await page.locator(selector).evaluateAll(els=>els.filter(el=>el.clientWidth&&el.scrollWidth>el.clientWidth+2).map(el=>[el.className,el.clientWidth,el.scrollWidth])),[])
 {
  const {b,a,g,v}=battlefield({team:[25,7],enemy:[20],objective:'guard',options:{fieldLimit:2}})
  b.goal=at(b,3,4).i
  a.i=at(b,2,4).i;g.i=at(b,1,2).i;v.i=at(b,5,4).i
  await start(b)
  const obj=page.locator('.obj')
  assert.match(await obj.innerText(),/½ damage/)
  for(const [w,h] of [[1440,900],[390,844],[844,390],[320,640]]){
   await size(w,h)
   await fit('.obj,.obj span,.field-order')
   if(w===1440||w===390)await snap('trainer/beacon-'+w)
  }
  await size(1440,900)
  await cmd('objective')
  assert.match(await page.locator('.brief').innerText(),/5 rounds/)
  assert.match(await page.locator('.brief').innerText(),/Pikachu is shielding/)
  await cmd('close')
  const dest=at(b,2,3).i
  const pos=await page.evaluate(i=>game.stage.point(game.b.tiles[i],.04),dest)
  await page.mouse.move(pos.x,pos.y)
  await wait(()=>document.querySelector('.route-cost')?.textContent.includes('Exposes beacon'))
  await cell(dest);await wait(i=>!game.acting&&game.b.units[0].i===i,dest)
  assert.match(await obj.innerText(),/Exposed/)
  await cmd('move');await wait(()=>document.querySelector('.obj').textContent.includes('½ damage'))
 }
 {
  const {b,a,g,v,w}=battlefield({team:[25,1,7],enemy:[20],objective:'sneak',options:{fieldLimit:2}})
  b.progress=2;b.goal=at(b,9,5).i
  a.i=at(b,2,3).i;w.i=at(b,5,3).i;w.dir=2;g.at=17;w.at=80
  await start(b)
  await page.keyboard.press('Space');await wait(()=>game.page==='lastAlarm')
  assert.match(await page.locator('.dialog-body').innerText(),/switch Pokémon/)
  await cmd('close');await cmd('switch');await cmd('switchPick:3')
  assert.match(await page.locator('.switch-forecast').innerText(),/avoids the third alarm/)
  assert.match(await page.locator('.hazard-readout').innerText(),/Sentries can see Squirtle/)
  for(const [width,height] of [[1440,900],[390,844],[320,640],[844,390]]){
   await size(width,height)
   await fit('.dialog-body,.switch-price,.switch-forecast,.hazard-readout,.switch-impact')
   if(width===1440||width===390)await snap('trainer/stealth-'+width)
  }
  await cmd('switchYes:3')
  await wait(()=>game.b.cur===2&&!game.acting&&game.player())
  assert.deepEqual(await page.evaluate(()=>[game.b.progress,!!game.b.end,!!game.b.units[0].reserve,!!game.b.units[2].reserve]),[2,false,true,false])
 }
 console.log('Guard HUD, mission details, beacon route preview, Undo and the last-alarm switch with an exposed partner passed.')
},1440,900)

