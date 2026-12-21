const fs=require('node:fs')
const dir='.work/kanto/switch-preview'
fs.mkdirSync(dir,{recursive:true})
require('./launch.cjs')(async({page,wait,ready,assert,snap})=>{
 const {switchFixture}=await import('./switch-repro.mjs')
 const {replacements,switchPlan,active,unit}=await import('../src/combat.js')
 const at=k=>wait(k=>game.page===k&&!game.acting,k,35000)
 const player=()=>wait(()=>game.ready&&!game.acting&&game.player()&&!game.page,null,35000)
 const get=()=>page.evaluate(()=>game.b)
 const view=async(width,height)=>{await page.setViewportSize({width,height});await page.waitForTimeout(145)}
 const select=k=>page.locator('[data-act="'+k+'"]:visible').last()
 const tap=async k=>{
  const el=select(k)
  await el.waitFor({timeout:5000})
  if(page.viewportSize().width>=1100){
   await el.focus()
   await page.keyboard.press('Enter')
  }else await el.tap()
 }
 const fit=async label=>{
  assert.deepEqual(await page.evaluate(()=>{
   const errors=[]
   for(const el of document.querySelectorAll('.dialog,.dialog-body,.match-row,.match-hit,.switch-stats,.next-header,.switch-list,.switch-time,.switch-row,.foot,.foot button')){
    if(!el.clientWidth)continue
    if(el.scrollWidth>el.clientWidth+2)errors.push([el.className,el.scrollWidth,el.clientWidth])
    if(el.matches('.foot button')){
     const r=el.getBoundingClientRect()
     if(!el.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2)))errors.push(el.dataset.act)
    }
   }
   if(/Cannot read properties|undefined/.test(document.body.innerText))errors.push('error text')
   return errors
  }),[],label)
 }
 const list={replace:'replace',switch:'switch',party:'battleParty'}
 async function open(kind){
  if(kind==='party'){
   if(!await select('partyNow').count())await tap('menu')
   await tap('partyNow')
  }else if(kind==='switch')await tap('switch')
  await at(list[kind])
 }
 for(const [kind,ours,theirs,uid,width,height,rotate]of [
  ['replace','ready','empty',3,1366,768],
  ['replace','ready','empty',4,390,844,true],
  ['switch','ready','empty',4,1366,768],
  ['party','empty','ready',3,844,390,true],
  ['replace','empty','empty',3,320,568],
  ['switch','empty','empty',4,568,320],
  ['party','support','support',4,390,844],
  ['replace','transform','transform',4,844,390],
  ['switch','transform','ready',3,390,844],
  ['party','ready','transform',3,1366,768],
  ['replace','ready','ready',3,1366,768],
  ['party','ready','ready',4,320,568]
 ]){
  const forced=kind==='replace',label=[kind,ours,theirs,uid,width,height].join('-')
  console.log('Checking',label)
  await view(width,height)
  const scenario=switchFixture({ours,theirs,forced,queued:forced})
  await page.evaluate(async d=>{
   game.c=d.c;game.autosave=true;game.settings.reduced=true;game.settings.askNext=true
   await game.start(d.b,d.ctx)
  },scenario)
  await player()
  if(forced){
   await tap('wait');await at('replace')
   assert.match(await page.locator('.next-header').innerText(),/Dragonair fainted/)
   assert.equal(await page.locator('.next-partner .switch-row').count(),2)
   const paused=await get()
   assert.ok(paused.log.some(s=>s.includes('Poison.')))
   assert.equal(paused.time,8)
   if(theirs==='empty'){
    await page.reload();await ready();await at('replace')
    const resumed=await get()
    assert.deepEqual([resumed.time,resumed.round,resumed.replacement,resumed.actions,resumed.seed],
     [paused.time,paused.round,paused.replacement,paused.actions,paused.seed])
    assert.equal(resumed.units.find(t=>t.side).energy,0)
   }
  }
  await open(kind)
  const b=await get()
  await fit(label)
  const plan=forced?replacements(b).find(p=>p.uid===uid):switchPlan(b,active(b),unit(b,uid))
  for(const [i,id]of [uid,7-uid,uid].entries()){
   await tap((forced?'replacePick:':'switchPick:')+id)
   await at(forced?'replacePick':'switchPick')
   if(rotate&&i===0)await view(height,width)
   if(rotate&&i===1)await view(width,height)
   const pair=page.locator('.switch-match .match-hit')
   assert.equal(await pair.count(),2)
   await pair.first().scrollIntoViewIfNeeded()
   const labels=await pair.allInnerTexts()
   for(const [i,state]of [ours,theirs].entries()){
    if(state==='ready')assert.match(labels[i],i?/Vine Whip/:id===3?/Razor Leaf/:/Gust/)
    else assert.equal(labels[i].trim(),state==='transform'?'Transform':'No attack')
   }
   if(theirs==='ready'&&ours!=='transform')assert.match(await pair.last().getAttribute('class'),/advantage/)
   await fit(label);assert.deepEqual(await get(),b)
   if(i===2)break
   if(!i&&width===1366)await page.keyboard.press('Escape')
   else await tap(forced?'replaceList':kind==='party'?'partyNow':'switch')
   await at(list[kind])
   assert.deepEqual(await get(),b)
  }
  assert.equal(await page.locator('.switch-timing').getAttribute('open'),null)
  await page.locator('.switch-timing summary').click()
  assert.match(await page.locator('.switch-price').innerText(),forced?/No recall/:/Recall 18/)
  if(theirs==='empty')await snap('kanto/switch-preview/'+label)
  await tap((forced?'sendNext:':'switchYes:')+uid)
  await player()
  const after=await get()
  assert.equal(after.replacement,undefined)
  assert.equal(after.actions,b.actions+Number(!forced))
  assert.equal(unit(after,uid).at,b.time+plan.ticks)
  assert.equal(unit(after,uid).i,plan.i)
  assert.ok(!unit(after,uid).reserve&&unit(after,uid).hp>0)
  assert.equal(!!unit(after,1).reserve,!forced)
  assert.equal(!!unit(after,1).replaced,forced)
  assert.deepEqual(after.bag,b.bag)
  assert.equal(await page.evaluate(()=>!!game.auto),false)
  assert.equal(active(after).side,0)
  if(theirs==='empty'&&ours==='ready'){
   await page.reload();await ready();await player()
   const again=await get()
   assert.ok(!again.replacement&&!unit(again,uid).reserve)
   assert.equal(again.actions,after.actions)
   assert.equal(again.cur,after.cur)
  }
 }
 console.log('Manual switching · forced toxic KO, Switch, battle Party, exhausted, support, Transform, ready, Back, both choices, touch, keyboard, rotation, reload, action cost and resume passed')
},1366,768,undefined,true)
