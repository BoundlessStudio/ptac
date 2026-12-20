// Use earned checkpoints for the two ends of a journey. All navigation,
// including opening the sidebar and returning to it, uses real inputs.
const start=async()=>{
 const {fieldParty}=await import('./kanto-fixtures.mjs')
 const {save,verify}=await import('./kanto-path.mjs')
 const c=fieldParty(43,[25,16,19,1])
 c.cityStep=5
 verify(c)
 return save(c)
}

require('./launch.cjs')(async({assert,page,wait,snap,ready})=>{
 const {postgame}=await import('./kanto-fixtures.mjs')
 const {save,visit,verify}=await import('./kanto-path.mjs')
 const {places}=await import('../src/kanto/atlas.js')
 const at=name=>wait(key=>game.page===key,name)
 const load=async data=>{await page.evaluate(s=>game.load(s),data);await at('world')}
 const group=k=>page.locator('.k-fold[data-hub="'+k+'"]')
 const summary=k=>group(k).locator('summary')
 const visible=k=>page.locator('[data-act="'+k+'"]:visible').last()
 const keyPress=async el=>{await el.focus();await page.keyboard.press('Enter')}
 const press=async el=>page.viewportSize().width>=1000?keyPress(el):el.tap()
 const hit=k=>press(visible(k))
 const close=async()=>{await page.keyboard.press('Escape');await at('world')}
 const locate=async()=>{if(await visible('hubLocation').count())await hit('hubLocation')}
 const groups=['services','missions','wild','paths']
 const fit=async name=>{
  const bad=await page.evaluate(()=>{
   const issues=[]
   for(const el of document.querySelectorAll('.k-scroll,.k-world,.k-side,.k-location,.k-options,.k-dock,.k-dock button,.k-fold,.k-fold summary,.k-fold[open] button,.k-priority,.k-feature,.k-trip,.k-detail,.k-fold-body,.k-services')){
    if(!el.clientWidth)continue
    if(el.scrollWidth>el.clientWidth+2)issues.push([el.className,el.textContent.slice(0,35),'clipped',el.scrollWidth,el.clientWidth])
    if(el.matches('.k-fold summary,.k-dock .k-link,.k-fold .k-chip')&&el.getBoundingClientRect().height<43.9)issues.push(['target',el.outerHTML.slice(0,90)])
   }
   for(const root of document.querySelectorAll('.k-options,.k-dock nav,.k-services')){
    const list=[...root.children].filter(el=>el.offsetWidth).map(el=>el.getBoundingClientRect())
    for(const [i,a] of list.entries())for(const b of list.slice(i+1))if(Math.min(a.right,b.right)-Math.max(a.left,b.left)>1&&Math.min(a.bottom,b.bottom)-Math.max(a.top,b.top)>1)issues.push(['overlap',root.className])
   }
   return issues
  })
  assert.deepEqual(bad,[],name+' '+JSON.stringify(bad.slice(0,4)))
 }
 const world=async()=>{
  const before=await start()
  await load(before)
  assert.equal(await page.locator('.k-fold[open]').count(),0)
  assert.equal(await page.locator('.k-options > details').count(),4)
  assert.equal(await page.locator('.k-side .k-chip:visible,.k-side .k-task:visible,.k-side .k-wild:visible').count(),0)
  assert.equal(await page.locator('.k-pin.one-sign.task-gym').count(),7)
  assert.equal(await page.locator('.k-pin.one-sign i').count(),0)
  assert.equal(await page.locator('.k-pin[aria-current=location]').getAttribute('data-place'),'viridian')
  const main=page.locator('.k-priority')
  assert.match(await main.innerText(),/Choose your first Gym/)
  assert.ok(await main.evaluate(el=>{
   const r=el.getBoundingClientRect()
   return r.top>0&&r.bottom<=innerHeight&&el.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2))
  }))
  for(const key of ['partyHome','dex','bagView'])assert.ok(await page.locator('.k-dock [data-act="'+key+'"]').evaluate(el=>{
   const r=el.getBoundingClientRect()
   return r.width>=40&&r.bottom<=innerHeight+1&&el.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2))
  }),key+' width or reachability on '+page.viewportSize().width)
 }
 const size=async(width,height)=>{await page.setViewportSize({width,height});await page.waitForTimeout(160)}
 const deep=postgame()
 visit(deep,'celadon');deep.cityStep=5;verify(deep)
 for(const [width,height] of [[1440,900],[390,844],[844,390],[320,568],[568,320],[768,1024]]){
  await size(width,height);await world()
  await fit('start '+width)
  await snap('kanto/hub/viridian-'+width)
  const original=await page.evaluate(()=>game.c)
  await locate()
  for(const key of groups){
   await press(summary(key))
   await wait(k=>document.querySelector('.k-fold[open]')?.dataset.hub===k,key)
   assert.equal(await page.locator('.k-fold[open]').count(),1)
   await fit(width+' '+key)
   assert.ok(await group(key).locator('button:visible').count())
   if(width===1440){
    await page.keyboard.press('Tab')
    assert.ok(await group(key).evaluate(el=>el.contains(document.activeElement)))
    await page.keyboard.press('Escape')
    assert.ok(await summary(key).evaluate(el=>el===document.activeElement))
   }else await press(summary(key))
   assert.equal(await page.locator('.k-fold[open]').count(),0)
  }
  assert.deepEqual(await page.evaluate(()=>game.c),original)
  await load(save(deep));await locate()
  await press(summary('services'))
  await fit('Celadon '+width)
  await snap('kanto/hub/celadon-'+width)
  assert.ok(await visible('department').count())
  await press(summary('paths'))
  assert.equal(await page.locator('.k-fold[open]').count(),1)
  assert.ok(await group('paths').evaluate(el=>el.open))
  await fit('junction '+width)
  if(![1440,390,844].includes(width))continue

  await world()
  for(const [act,name] of [['partyHome','team'],['dex','dex'],['bagView','inventory']]){
   await press(page.locator('.k-dock [data-act="'+act+'"]'));await at(name);await close()
  }
  await locate()
  for(const [key,actions] of [['services',[['centre','centre'],['shop','inventory'],['team:box','team'],['reminder','reminder']]],['missions',[['mission:viridian0','brief']]],['wild',[['explore','brief']]]]){
   if(!await group(key).evaluate(el=>el.open))await press(summary(key))
   for(const [act,name] of actions){
    await hit(act);await at(name);await close()
    console.log(width,act,await page.evaluate(()=>document.querySelector('.k-fold[open]')?.dataset.hub))
    await group(key).locator('button:visible').first().waitFor({timeout:3000})
   }
  }
  await press(summary('paths'))
  await press(group('paths').locator('[data-act="pin:r1"]'))
  assert.match(await page.locator('.k-location').innerText(),/Route 1/)
  await hit('go:r1');await at('world')
  assert.equal(await page.evaluate(()=>game.c.place),'r1')
  assert.equal(await page.locator('.k-fold[open]').count(),0)
  await hit('destinations');await hit('locate:indigo')
  assert.equal(await page.locator('[data-act="go:indigo"]').count(),0)
  assert.ok(await page.locator('.k-lock').isVisible())
  await world()
  await hit('gyms');await at('gyms')
  await hit('gymGuide:5')
  await press(page.locator('.k-return'))
  assert.match(await page.locator('.k-priority').innerText(),/Continue to Saffron City/)
  await page.reload();await ready();await at('world')
  assert.equal(await page.locator('.k-pin.target').getAttribute('data-place'),'saffron')
  assert.match(await page.locator('.k-priority').innerText(),/Continue to Saffron City/)
  assert.equal(await page.locator('.k-fold[open]').count(),0)
  console.log(width,'menus, services, quests, hunt, routes, locks, objectives and reload passed')
 }
 // Visit and open every menu, including the smallest viewport and places
 // with long names. Read real sizes after disclosure, even below the fold.
 for(const [w,h] of [[320,568],[568,320],[1440,900]]){
  await size(w,h)
  const errors=await page.evaluate(ids=>{
   const issues=[]
   const initial=structuredClone(game.c)
   for(const id of ids){
    game.c.place=id
    game.world(id)
    if(document.querySelector('.k-split:not(.k-local)'))game.hubView('hubLocation')
    for(const group of document.querySelectorAll('.k-fold')){
     group.open=true
     for(const e of document.querySelectorAll('.k-scroll,.k-world,.k-side,.k-location,.k-fold,.k-fold summary,.k-fold[open] button,.k-priority,.k-feature,.k-trip,.k-detail,.k-fold-body,.k-services')){
      if(e.clientWidth&&e.scrollWidth>e.clientWidth+2)issues.push([id,e.className,e.textContent.slice(0,28),e.scrollWidth,e.clientWidth])
     }
     group.open=false
    }
   }
   game.c=initial;game.world(initial.place)
   return issues
  },places.map(p=>p.id))
  assert.deepEqual(errors,[],w+' location checks '+JSON.stringify(errors.slice(0,5)))
  console.log(w,places.length,'location layouts passed')
 }
},1440,900,null,true,start)
