// Use real buttons on desktop and touch layouts. Feed both command paths the
// same saved skirmish, and check actual results against the visible forecast.
const fs=require('node:fs')
const folder='kanto/stages'
fs.mkdirSync('.work/'+folder,{recursive:true})
require('./launch.cjs')(async({page,wait,assert,snap,cmd})=>{
 const {field}=await import('./combat-fixture.mjs')
 const {fieldSave}=await import('./kanto-fixtures.mjs')
 const {validSave}=await import('../src/saves.js')
 const {getLearn,createMon}=await import('../src/roster.js')
 const {preview}=await import('../src/planning.js')
 const {itemMove}=await import('../src/combat.js')
 const {moves}=await import('../src/rules.js')
 const {statSummary}=await import('../src/battle-stats.js')
 const button=key=>page.locator('[data-act="'+key+'"]:visible').last()
 const hit=async key=>{
  const el=button(key)
  await el.scrollIntoViewIfNeeded({timeout:4500})
  if(page.viewportSize().width>1000){await el.focus();await page.keyboard.press('Enter')}
  else await el.tap({timeout:4000})
 }
 const start=async(k,immune=false)=>{
  const {b,u,v,g}=field({team:[54,7,25,25],enemy:[immune?81:7,6,19],fieldLimit:2,level:55})
  u.moves=['Haze','Clear Smog','Nasty Plot','Tail Whip']
  assert.ok(u.moves.every(name=>getLearn(createMon(54,55)).includes(name)))
  u.stages={spAttack:5,defense:-2}
  g.stages={speed:3};g.at=3
  v.stages={defense:2,attack:1};v.status.paralysis=3
  if(k==='Full Restore'){
   b.bag['Full Restore']=2
   g.stages={attack:1,speed:-2}
   g.status.paralysis=3;g.hp=12
  }
  const data=fieldSave(b)
  assert.ok(validSave(data))
  await page.evaluate(async data=>{
   game.settings.reduced=true;game.settings.speed=2.5
   await game.start(data.b,data.ctx)
  },data)
  await wait(()=>game.ready&&game.player()&&!game.page&&!game.acting)
  assert.doesNotMatch(await page.locator('#toast').textContent(),/Save paused/)
  return {b,u,v,g}
 }
 const shot=async(key,width)=>{
  await page.waitForTimeout(135)
  const bad=await page.locator('.aim-panel,.hit-row,.tactics-scroll,.inspection,.stage-note,.condition-detail,.dialog,.switch-body,.switch-stats,.condition-strip,.condition-stat,.inspection .unit-card,.inspection .namebar').evaluateAll(els=>
   els.flatMap(e=>e.clientWidth&&e.scrollWidth>e.clientWidth+2?[[e.className,e.clientWidth,e.scrollWidth,e.textContent.slice(0,40)]]:[]))
  assert.deepEqual(bad,[],JSON.stringify({key,width,bad}))
  await snap(folder+'/'+key+'-'+width)
 }
 const snapshot=()=>page.evaluate(()=>JSON.stringify(game.b))
 for(const [width,height] of [[320,568],[844,390],[1366,768]]){
  await page.setViewportSize({width,height})
  await start()
  const untouched=await snapshot()
  await hit('inspect:1');await wait(()=>game.page==='inspect')
  const box=page.locator('.inspection')
  assert.match(await box.innerText(),/Defense −2/)
  assert.match(await box.innerText(),/Sp\. Atk \+5/)
  assert.match(await box.locator('.stage-note').innerText(),/−6 to \+6.*Healing keeps them.*Baton Pass.*Haze.*Clear Smog/)
  await box.locator('.stage-note').scrollIntoViewIfNeeded()
  await shot('inspect',width)
  await page.keyboard.press('Escape')
  await hit('switch');await hit('switchPick:4');await wait(()=>game.page==='switchPick')
  assert.match(await page.locator('.dialog').innerText(),/Recall resets Psyduck’s stat stages.*Def −2.*SpA \+5/)
  await shot('recall',width)
  assert.equal(await snapshot(),untouched)
  for(const k of ['Nasty Plot','Tail Whip','Clear Smog','Haze','Full Restore','Immune']){
   const name=k==='Immune'?'Clear Smog':k
   const {b,u,v,g}=await start(k,k==='Immune')
   const m=moves[name]||itemMove(name),target=m.item?g:m.r?v:u
   const check=preview(b,u,m,b.tiles[target.i]),initial=await snapshot()
   await hit(m.item?'bag':'skills')
   if(m.item&&width<1000){
    // In landscape the words "clear ailments" can land squarely under
    // a thumb. A hold explains them, while a tap should select the item.
    const term=button('aim:'+name).locator('.term').filter({hasText:'clear ailments'})
    await term.scrollIntoViewIfNeeded()
    const point=await term.evaluate(e=>{
     const r=e.getClientRects()[0]
     return {x:r.left+r.width/2,y:r.top+r.height/2}
    })
    const touch=await page.context().newCDPSession(page)
    await touch.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[point]})
    await page.waitForTimeout(650)
    assert.ok(await page.locator('.term-tip').isVisible(),'Held definition stays open')
    await touch.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]})
    await touch.detach()
    assert.match(await page.locator('.term-tip').innerText(),/Keep all stat stages/)
    assert.equal(await page.evaluate(()=>game.mode),'bag')
    assert.equal(await snapshot(),initial)
    await page.touchscreen.tap(point.x,point.y)
    await wait(()=>game.mode==='aim')
    assert.equal(await page.locator('.term-tip:visible').count(),0)
   }else await hit('aim:'+name)
   if(m.r)await hit('aimAt:'+target.uid)
   await wait(()=>game.mode==='aim'&&!!game.projection)
   const panel=page.locator('.aim-panel')
   for(const r of check.rows){
    const row=panel.locator('[data-hit="'+r.uid+'"]')
    const words=await row.innerText()
    for(const change of r.stats||[])assert.ok(words.includes(statSummary(change)),JSON.stringify([k,words,statSummary(change)]))
   }
   const txt=await panel.innerText()
   if(k==='Haze')assert.match(txt,/Clears boosts/)
   if(k==='Nasty Plot')assert.match(txt,/\+5 → \+6\) · limit/)
   if(k==='Immune'){assert.match(txt,/Immune/);assert.doesNotMatch(txt,/→ 0\) · reset/)}
   if(k==='Full Restore')assert.match(txt,/Paralysis cleared · Keeps Atk \+1 · Spe −2/)
   if(k==='Haze')assert.match(txt,/No stat stages to reset/)
   assert.equal(await snapshot(),initial)
   await shot(k.replaceAll(' ','-'),width)
   await hit('confirm')
   await wait(()=>game.b.actions===1&&!game.acting&&game.player()&&!game.page)
   const played=JSON.parse(await snapshot())
   for(const r of check.rows){
    const unit=played.units.find(a=>a.uid===r.uid)
    assert.equal(unit.hp,r.hp)
    for(const q of r.stats||[])assert.equal(unit.stages?.[q.key]||0,q.stage)
   }
   const [a,partner,,,enemy]=played.units
   if(k==='Full Restore'){
    assert.equal(partner.hp,g.max);assert.deepEqual(partner.stages,g.stages);assert.ok(!partner.status.paralysis)
   }
   assert.ok(enemy.status.paralysis)
   assert.deepEqual(a.stages,k==='Haze'?undefined:k==='Nasty Plot'?{spAttack:6,defense:-2}:u.stages)
   if(k==='Clear Smog'||k==='Haze')assert.equal(enemy.stages,undefined)
   if(k==='Immune')assert.deepEqual(enemy.stages,v.stages)
   if(k==='Haze')assert.ok(played.units.every(a=>!a.stages))
  }
  console.log(width+'×'+height+' inspection, switch, five commands and poison immunity verified')
 }
},1366,768,null,true)
