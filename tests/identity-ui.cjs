const fs=require('node:fs')
fs.mkdirSync('.work/kanto/combat',{recursive:true})
require('./launch.cjs')(async({page,cmd,wait,assert,snap,ready,cell})=>{
 const {field}=await import('./combat-fixture.mjs')
 const {fieldSave}=await import('./kanto-fixtures.mjs')
 const {getLearn,createMon}=await import('../src/roster.js')
 const {validSave,restoreSave}=await import('../src/saves.js')
 const {moves}=await import('../src/rules.js')
 const {act,active,where}=await import('../src/combat.js')
 const {preview}=await import('../src/planning.js')
 const button=k=>page.locator('[data-act="'+k+'"]:visible').last()
 const start=async(id,k,configure=()=>{})=>{
  const f=field({team:[id,7,25,25,12,59],enemy:[7,6,19],fieldLimit:2,level:55})
  const {b,u,g}=f
  assert.ok(getLearn(createMon(id,55)).includes(k))
  u.moves=[k,...u.moves.filter(name=>name!==k)].slice(0,4)
  g.at=3
  configure(f)
  const data=fieldSave(b)
  assert.ok(validSave(data))
  await page.evaluate(async data=>{
   game.settings.reduced=true;game.settings.speed=2.5
   await game.start(data.b,data.ctx)
  },data)
  await wait(()=>game.ready&&game.player()&&!game.page&&!game.acting)
  assert.doesNotMatch(await page.locator('#toast').textContent(),/Save paused/)
  return f
 }
 const state=()=>page.evaluate(()=>JSON.stringify(game.b))
 const sizes=[[1366,768],[390,844],[844,390],[320,568],[568,320]]
 const aim=async(k,uid)=>{
  await cmd('skills');await cmd('aim:'+k)
  if(uid)await cmd('aimAt:'+uid)
  await wait(()=>game.mode==='aim'&&!!game.projection)
 }
 const fit=async(width,height)=>{
  await page.setViewportSize({width,height});await page.waitForTimeout(175)
  const errors=await page.locator('.tactics-scroll,.boarding,.boarding .row,.boarding button,.aim-panel').evaluateAll(list=>
   list.flatMap(el=>el.clientWidth&&el.scrollWidth>el.clientWidth+2?[[el.className,el.clientWidth,el.scrollWidth]]:[]))
  assert.deepEqual(errors,[])
 }
 const focus=async uid=>{
  const key='passenger:'+uid,el=button(key)
  await el.scrollIntoViewIfNeeded()
  if(page.viewportSize().width>1000){await el.focus();await page.keyboard.press('Enter')}
  else await el.tap()
  await wait(id=>game.projection?.turn?.pivot?.uid===id,uid)
  assert.equal(await button(key).getAttribute('aria-pressed'),'true')
  assert.equal(await page.locator('.pivot [aria-pressed=true]').count(),1)
  assert.equal(await page.locator('.pivot button').count(),4)
  assert.match(await button(key).getAttribute('aria-label'),new RegExp('Reserve '+(uid-2)+' · Pikachu · [0-9]+ HP'))
  const box=await button(key).boundingBox()
  assert.ok(box.height>=42&&box.width>=42&&box.x>=0&&box.x+box.width<=page.viewportSize().width+1)
 }
 const resumed=()=>wait(()=>game.b.actions===1&&!game.acting&&game.player()&&!game.page)
 for(const [id,k] of [[135,'Baton Pass'],[135,'Volt Switch'],[18,'U-turn']]){
  const {b,u,v}=await start(id,k,({u,b})=>{
   u.stages={attack:2};b.units[3].hp-=19
  })
  const original=await state(),target=k==='Baton Pass'?u:v
  const expected=preview(b,u,moves[k],where(b,target),4)
  const pick=moves[k].r?v.uid:null
  await aim(k,pick)
  await focus(4)
  await page.keyboard.press('Escape')
  await wait(()=>game.mode!=='aim')
  assert.equal(await state(),original)
  if(await page.evaluate(()=>game.mode==='skills'))await cmd('back')
  await aim(k,pick)
  assert.equal(await page.evaluate(()=>game.projection.turn.pivot.uid),3)
  for(const [width,height] of sizes){
   await fit(width,height)
   await focus(4)
   assert.deepEqual(await page.evaluate(()=>game.projection.turn.pivot),expected.turn.pivot)
   assert.match(await page.locator('.pivot>small').innerText(),/Acts in \d+ ticks/i)
   if(k==='Baton Pass'){
    const stat=expected.turn.pivot.stages[0]
    assert.equal(await page.locator('.pivot .relay-detail').innerText(),'Attack '+stat.before+' → '+stat.value+' (0 → +2)')
    assert.doesNotMatch(await page.locator('.tactics-scroll').innerText(),/reset|Trailblaze vs/i)
    await snap('kanto/combat/pivot-'+width)
   }
   await focus(3)
   assert.equal(await state(),original)
  }
  await focus(4);await cmd('confirm');await resumed()
  assert.ok(act(b,moves[k],target.i,4))
  const actual=await page.evaluate(()=>game.b)
  for(const member of b.units){
   const partner=actual.units.find(x=>x.uid===member.uid)
   for(const name of ['i','at','hp','energy','reserve','status','stages','turns'])assert.deepEqual(partner[name],member[name],k+' · '+member.uid+' '+name)
  }
  assert.equal(active(actual).uid,2)
  assert.ok(restoreSave(await page.evaluate(()=>game.snapshot())))
  assert.equal(actual.units[3].stages?.attack,k==='Baton Pass'?2:undefined)
  console.log(k,'duplicate reserve, cancel, one action, ticks, HP, EP and stat stages passed at all five sizes')
  await page.setViewportSize({width:1366,height:768})
 }
 const {g}=await start(133,'Wish',({g})=>{g.hp=15})
 await aim('Wish',g.uid)
 assert.match(await page.locator('.tactics-scroll').innerText(),/50 ticks/i)
 await cmd('confirm');await resumed()
 const wish=await page.evaluate(()=>game.b.wishes)
 assert.equal(wish.length,1)
 assert.deepEqual([wish[0].i,wish[0].at],[g.i,50])
 await page.reload();await ready();await wait(()=>game.player()&&!game.page)
 assert.deepEqual(await page.evaluate(()=>game.b.wishes),wish)
 assert.match(await page.locator('body').innerText(),/Wish/i)
 await snap('kanto/combat/wish')
 const blocked=await start(135,'Baton Pass',({u})=>{u.status.bind=2})
 await cmd('skills')
 const reason=page.locator('[data-unavailable]').filter({hasText:'Baton Pass'})
 assert.equal(await reason.count(),1)
 await reason.tap()
 await wait(()=>game.page==='moveGuide')
 assert.match(await page.locator('.ledger-limit').innerText(),/trap.+bind/i)
 assert.equal(await page.locator('[data-act^="guideAim:"]:visible').count(),0)
 await cmd('close')
 assert.equal(await page.evaluate(()=>game.b.actions),blocked.b.actions)
 const locked=await start(133,'Baton Pass',({u})=>{
  u.status.bind=2
  u.moves=['Baton Pass','Wish','Quick Attack','Tackle']
  u.disabled={name:'Quick Attack',duration:1}
 })
 const pinned=await state()
 await cell(locked.v.i)
 await wait(()=>game.page==='opponent')
 for(const [width,height] of sizes){
  await fit(width,height)
  for(const [slot,re] of [/Trapped/,/Choose a tile/,/Cursed Body/].entries()){
   const entry=button('tryMove:'+slot)
   assert.match(await entry.innerText(),re)
   assert.doesNotMatch(await entry.innerText(),/Need [−-]/i)
   assert.equal(await entry.isDisabled(),slot!==1)
   assert.ok(await entry.evaluate(el=>el.scrollWidth<=el.clientWidth+1))
  }
  if(width===390)await snap('kanto/combat/disabled-'+width)
 }
 assert.equal(await state(),pinned)
 await page.keyboard.press('Escape')
 await page.setViewportSize({width:1366,height:768})
 const toss=await start(68,'Seismic Toss',({v})=>{
  v.status.guard=1
  v.status.reflect=1
 })
 await cmd('skills')
 const fixed=button('aim:Seismic Toss')
 assert.match(await fixed.innerText(),/Fixed damage/)
 assert.doesNotMatch(await fixed.innerText(),/✦/)
 await cmd('aim:Seismic Toss');await cmd('aimAt:'+toss.v.uid)
 await wait(()=>game.mode==='aim'&&!!game.projection)
 for(const [width,height] of sizes){
  await fit(width,height)
  const reading=await page.locator('.tactics-scroll').innerText()
  assert.match(reading,/Fixed damage · Lv. 55/i)
  assert.doesNotMatch(reading,/Same type|Atk \d+ vs|[Gg]uard −50|Reflect −50/i)
 }
 assert.equal(await page.evaluate(id=>game.projection.rows.find(r=>r.uid===id).delta,toss.v.uid),-55)
 await cmd('confirm');await resumed()
 assert.equal(await page.evaluate(id=>game.b.units.find(v=>v.uid===id).hp,toss.v.uid),toss.v.hp-55)
 await page.setViewportSize({width:1366,height:768})
 const {u}=await start(25,'Substitute')
 await aim('Substitute')
 assert.match(await page.locator('.tactics-scroll').innerText(),/Substitute/i)
 await cmd('confirm');await resumed()
 assert.ok(await page.evaluate(hp=>game.b.units[0].decoy>0&&game.b.units[0].hp<hp,u.hp))
 console.log('Delayed Wish, reload, trapped Baton Pass, Substitute and repeat controls passed')
},1366,768,null,true)
