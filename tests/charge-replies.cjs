const fs=require('node:fs')
require('./launch.cjs')(async({page,cmd,wait,assert,snap})=>{
 const {repliesSetup}=await import('./charge-fixture.mjs')
 fs.mkdirSync('.work/replies',{recursive:true})
 const setup=async b=>{
  await page.evaluate(async b=>{game.settings.reduced=true;await game.start(b,{kind:'sandbox'})},b)
  await wait(()=>game.ready&&game.player()&&!game.page)
 }
 const save=()=>page.evaluate(()=>JSON.stringify(game.b))
 const fit=async()=>{
  const errors=await page.evaluate(()=>[...document.querySelectorAll('.dialog,.dialog-body,.queue-view,.turn-entry,.order-reply,.tactics-card,.possible-reply,.impact-order,.turn-summary')].filter(x=>x.scrollWidth>x.clientWidth+1).map(x=>[x.className,x.scrollWidth,x.clientWidth]))
  assert.deepEqual(errors,[])
 }
 const fixture=repliesSetup(126,'Flame Burst')
 const {b,u,ally,v}=fixture
 ally.at=3
 await setup(b)
 const before=await save()
 await cmd('skills');await cmd('aim:Solar Beam');await cmd('aimAt:'+v.uid)
 await wait(()=>game.projection?.delay===42)
 assert.match(await page.locator('.possible-reply').innerText(),/Magmar could interrupt with Flame Burst/)
 assert.equal(await page.locator('[data-act="confirm"]').innerText(),'Charge')
 for(const [width,height] of [[1440,900],[820,1180],[844,390],[568,320],[320,568],[390,844]]){
  await page.setViewportSize({width,height});await page.waitForTimeout(140)
  await fit();await cmd('orders')
  await wait(()=>game.page==='orders')
  await fit()
  const entry=page.locator('.turn-entry:has(.order-reply)').first()
  assert.match(await entry.innerText(),/\+7[\s\S]+Could interrupt Bulbasaur/)
  if(width===390)await snap('replies/order')
  await cmd('close')
 }
 assert.equal(await save(),before)
 await cmd('confirm')
 await wait(uid=>game.player()&&game.b.cur===uid,ally.uid)
 await cmd('orders')
 assert.match(await page.locator('.turn-entry:has(.order-reply)').first().innerText(),/\+4[\s\S]+Flame Burst/)
 await cmd('close')
 const {b:back,u:a,v:foe}=repliesSetup(3,'Solar Beam',25)
 foe.i=53;a.moves=['Thunder Wave','Quick Attack','Iron Tail','Agility'];foe.at=75
 back.casts.push({uid:foe.uid,name:'Solar Beam',at:30,i:a.i,first:true,full:true})
 await setup(back)
 const saved=await save()
 const go=async()=>{
  await cmd('orders');await wait(()=>game.page==='orders')
  const counter='counter:'+foe.uid
  assert.match(await page.locator('[data-act="'+counter+'"]').innerText(),/Walk then Thunder Wave/)
  await snap('replies/walk')
  await cmd(counter)
  await wait(()=>game.positions?.selected?.impact.rows.some(r=>r.interrupted))
  assert.equal(await save(),saved)
  assert.match(await page.locator('.position-panel').innerText(),/Thunder Wave can stop Solar Beam/)
  await fit()
  await snap('replies/position')
 }
 await go()
 await cmd('back')
 assert.equal(await save(),saved)
 await go()
 await cmd('takePosition');await wait(()=>game.mode==='aim'&&!game.acting&&game.projection?.rows.some(r=>r.interrupted))
 await snap('replies/confirm')
 assert.equal(await page.evaluate(()=>game.b.actions),back.actions)
 await cmd('confirm')
 await wait(()=>game.player()&&game.b.actions>0)
 assert.equal(await page.evaluate(()=>game.b.casts.length),0)
 assert.match(await page.evaluate(()=>game.b.log.join(' ')),/Venusaur lost its charge/)
 console.log('Six layouts. Replies before and after charging. Walk, cancel, preview, interrupt Solar Beam with Thunder Wave.')
},390,844)

