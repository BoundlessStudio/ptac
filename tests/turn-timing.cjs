const fs=require('node:fs')
require('./launch.cjs')(async({page,cmd,wait,assert,snap})=>{
 fs.mkdirSync('.work/initiative',{recursive:true})
 const {battlefield}=await import('./field-fixture.mjs')
 const {b,a,g,v,w}=battlefield({team:[84,50],enemy:[3,9]})
 v.moves[0]='Solar Beam';w.moves[3]='Skull Bash'
 b.casts=[
  {uid:v.uid,name:'Solar Beam',at:16,i:a.i,first:true,full:true},
  {uid:w.uid,name:'Skull Bash',at:39,i:g.i,momentum:false}
 ]
 a.moves=['Sky Attack','Peck','Quick Attack','Tailwind']
 a.speed=272;a.energy=4;a.at=0
 g.status={flinch:1};g.at=12
 w.at=49
 await page.evaluate(async b=>{game.settings.reduced=true;await game.start(b,{kind:'sandbox'})},b)
 const state=()=>page.evaluate(()=>JSON.stringify(game.b))
 const escape=()=>page.keyboard.press('Escape')
 const dialog=key=>wait(s=>game.page===s,key)
 await wait(()=>game.ready&&game.player())
 const old=await state()
 await cmd('skills');await cmd('aim:Sky Attack');await cmd('aimAt:'+v.uid)
 const turn=await page.evaluate(()=>game.projection.turn)
 const target=await page.evaluate(()=>game.target)
 assert.equal(turn.ticks,37)
 assert.deepEqual(turn.before,[])
 const readout=(await page.locator('.turn-cost').innerText()).replace(/\s+/g,' ')
 assert.match(readout,/Ready in 37 ticks/)
 assert.match(await page.locator('.turn-cost .term').last().getAttribute('data-tip'),/Recovery \+37/)
 assert.match(readout,new RegExp(turn.ep+' / '+a.cap+' EP left'))
 assert.match(await page.locator('.aim-panel').innerText(),/can act again before impact/)
 const sizes=[[1440,900],[1280,720],[768,1024],[390,844],[844,390],[568,320],[320,568]]
 const fit=async label=>{
  const errors=await page.evaluate(()=>{
   const all=document.querySelectorAll('.dialog-body,.dialog-head,.foot,.queue-view,.turn-entry,.turn-cost,.aim-panel,.tactics-scroll,.hit-row')
   return [...all].filter(el=>el.clientWidth&&el.scrollWidth>el.clientWidth+2).map(el=>[el.className,el.clientWidth,el.scrollWidth])
  })
  assert.deepEqual(errors,[],label)
 }
 for(const [width,height] of sizes){
  await page.setViewportSize({width,height});await page.waitForTimeout(140)
  await fit('cast-'+width)
  const visible=await page.locator('.hit-row strong').first().evaluate(el=>{
   const r=el.getBoundingClientRect(),box=el.closest('.tactics-scroll').getBoundingClientRect()
   return r.top>=box.top-1&&r.bottom<=box.bottom+1
  })
  assert.ok(visible,'Primary HP forecast should fit '+width)
  if(width===390||width===1440)await snap('initiative/aim-'+width)
  await cmd('orders');await dialog('orders');await fit('orders-'+width)
  assert.equal(await page.locator('.skipped-order').count(),1)
  assert.match(await page.locator('.skipped-order').innerText(),/Flinched/)
  assert.equal(await page.locator('.impact-order').count(),2)
  assert.match(await page.locator('.preview-order').innerText(),/Sky Attack/)
  if(width===390||width===1440)await snap('initiative/panel-'+width)
  const button=page.locator('.turn-entry.opposing .peek-turn').last()
  await button.scrollIntoViewIfNeeded();await page.waitForTimeout(90)
  const scroll=await page.locator('.dialog-body').evaluate(el=>el.scrollTop)
  const key=await button.getAttribute('data-act')
  await button.click();await dialog('inspect')
  await fit('inspect-'+width)
  if(width===390||width===1440){
   await cmd('inspectDex:'+key.split(':')[1]);await dialog('dexEntry')
   await cmd('dexTab:moves');await escape();await dialog('inspect')
  }
  await escape();await dialog('orders')
  const returned=await page.locator('.dialog-body').evaluate(el=>el.scrollTop)
  assert.ok(Math.abs(returned-scroll)<3,[scroll,returned])
  await escape();await dialog('')
  assert.equal(await page.evaluate(()=>game.target),target)
  assert.deepEqual(await page.evaluate(()=>game.projection.turn),turn)
  assert.equal(await state(),old)
 }
 await page.setViewportSize({width:1440,height:900})
 await cmd('confirm')
 await wait(id=>!game.acting&&game.b.cur===id&&game.b.actions>0,a.uid,25000)
 const live=await page.evaluate(()=>({time:game.b.time,ep:game.b.units[0].energy,pending:game.b.casts.map(c=>[c.uid,c.name,c.at])}))
 assert.equal(live.time,turn.ticks)
 assert.ok(live.pending.some(c=>c[0]===a.uid&&c[1]==='Sky Attack'&&c[2]===46))
 // An existing save can still have a previously queued Hydro Pump.
 // Move the Blastoise charge onto Doduo to check that warning too.
 b.casts=[{uid:w.uid,name:'Hydro Pump',at:16,i:a.i,first:true,full:true}]
 w.i=v.i+1
 await page.evaluate(async b=>game.start(b,{kind:'sandbox'}),b)
 await wait(()=>game.ready&&game.player())
 await cmd('skills');await cmd('aim:Sky Attack');await cmd('aimAt:'+v.uid)
 assert.match(await page.locator('.battle-note.risk').innerText(),/Hydro Pump in 16 ticks could break this charge/)
 assert.match(await page.locator('[data-act="confirm"]').innerText(),/Confirm risk/)
 await snap('initiative/interrupt')
 await escape()
 assert.equal(await page.evaluate(()=>game.b.actions),0)
 // The plain-language turn count includes only foes who can act, even
 // when a flinching ally appears between their portraits.
 b.casts=[]
 for(const [first,second,words] of [[5,9,'They get 2 turns before you'],[18,65,'They get 1 turn before you'],[44,72,'Go again before the next foe']]){
  v.at=first;w.at=second
  await page.evaluate(async b=>game.start(b,{kind:'sandbox'}),b)
  await wait(()=>game.ready&&game.player())
  const initial=await state()
  await cmd('skills');await cmd('aim:Quick Attack');await cmd('aimAt:'+v.uid)
  const line=page.locator('.turn-cost .term').last()
  assert.equal(await line.innerText(),words)
  assert.match(await line.getAttribute('data-tip'),/Recovery \+37 ticks/)
  for(const [width,height] of [[810,1080],[1080,810],[390,844]]){
   await page.setViewportSize({width,height});await fit(words+' '+width)
  }
  assert.equal(await state(),initial)
  await escape()
 }
 console.log('Compared a real second action before Sky Attack lands. Seven viewports, a skipped turn, two active charges and a Pokédex round trip preserved the forecast.')
},1440,900)
