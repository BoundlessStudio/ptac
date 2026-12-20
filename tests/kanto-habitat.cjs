// Revisit an earned Route 4, then walk in from Mt. Moon. Use the same
// visible buttons as players, including real focus and touch activation.
require('node:fs').mkdirSync('.work/kanto/habitat',{recursive:true})
const scenario=async()=>{
 const {viridian,visit,clear,save,verify}=await import('./kanto-path.mjs')
 const {register}=await import('../src/campaign.js')
 const c=viridian(25,43)
 c.cityStep=5
 for(const key of ['coach0','gym0','coach1','gym1'])clear(c,key)
 visit(c,'moon')
 for(const id of [41,74,35,46,39,75,95,19])register(c,id)
 verify(c)
 return save(c)
}
require('./launch.cjs')(async({page,wait,ready,assert,snap})=>{
 const {landmarks,localPool}=await import('../src/kanto/atlas.js')
 const {save,verify}=await import('./kanto-path.mjs')
 const {register,prepareExpedition,revealExpedition}=await import('../src/campaign.js')
 const {habitats,charmParty}=await import('./kanto-fixtures.mjs')
 const original=await page.evaluate(()=>game.c)
 const mobile=()=>page.viewportSize().width<=850
 const resize=async(w,h)=>{
  await page.setViewportSize({width:w,height:h})
  await wait(([w,split])=>innerWidth===w&&(!document.querySelector('.k-world')||document.querySelector('.k-world').classList.contains('k-split')===split),[w,mobile()])
 }
 const at=n=>wait(n=>game.page===n,n)
 const pause=()=>page.evaluate(()=>new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(()=>done()))))
 const current=()=>page.evaluate(()=>game.c)
 const view=()=>page.evaluate(()=>({selected:game.mapSelected,cam:{x:game.mapCamera.x,y:game.mapCamera.y,z:game.mapCamera.z},all:game.allPlaces,requests:game.settings.mapRequests,cleared:game.settings.mapCleared}))
 const load=async c=>{verify(c);await page.evaluate(d=>game.load(d),save(c));await at('world');await pause()}
 const el=k=>page.locator('[data-act="'+k+'"]:visible').last()
 const group=page.locator('details[data-hub=wild]')
 const open=async button=>{
  await button.waitFor({timeout:7000})
  if(mobile())await button.tap({timeout:6500})
  else{await button.focus();await page.keyboard.press('Enter')}
  await pause()
 }
 const hit=k=>open(el(k))
 const back=async()=>{await page.keyboard.press('Escape');await pause()}
 const location=async()=>{if(mobile()&&!await group.isVisible())await hit('hubLocation')}
 const guide=async()=>{
  await location()
  if(!await group.evaluate(e=>e.open))await open(group.locator('summary'))
  await wait(()=>document.querySelector('.k-fold[open]')?.dataset.hub==='wild')
 }
 const ids=()=>group.locator('.k-resident:visible').evaluateAll(v=>v.map(e=>Number(e.dataset.act.split(':')[1])))
 const check=async label=>{
  const faults=await group.evaluate(el=>{
   const bad=[]
   for(const b of el.querySelectorAll('button,.k-guidebook,.k-hab-key,.k-habitat,.k-hab-unlock,.k-hab-caption')){
    const r=b.getBoundingClientRect()
    if(!r.width||!r.height)continue
    if(r.left<-1||r.right>innerWidth+1||b.scrollWidth>b.clientWidth+2)bad.push([b.className,'clip',r.left,r.right,b.scrollWidth,b.clientWidth])
    if(b.classList.contains('k-resident')){
     if(r.height<44||r.width<44||!b.getAttribute('aria-label'))bad.push([b.dataset.act,r.width,r.height])
     for(const v of b.querySelectorAll('.k-hab-lock,.k-hab-state')){
      const t=v.getBoundingClientRect()
      if(t.right>r.right+3||t.left<r.left-3)bad.push([b.dataset.act,v.textContent,t.width])
     }
    }
   }
   return bad
  })
  assert.deepEqual(faults,[],label+' '+JSON.stringify(faults))
 }
 const select=async(id,name)=>{
  await hit('destinations')
  await page.locator('#atlasFind').fill(name)
  await hit('locate:'+id)
  await at('world')
 }
 for(const [w,h]of [[1366,768],[390,844],[844,390],[320,568],[568,320],[768,1024]]){
  await resize(w,h)
  await load(original)
  await select('r4','Route 4')
  const origin=await current()
  await guide();await check('remote '+w)
  assert.deepEqual(await ids(),localPool(landmarks.r4))
  assert.equal(await group.locator('.k-wild').count(),0)
  assert.equal((await current()).place,'moon')
  assert.deepEqual(await current(),origin)
  if(mobile())await hit('hubMap')
  await hit('go:r4')
  await wait(()=>game.page==='world'&&game.c.place==='r4')
  if(w===390){
   await hit('hubPlaces');await hit('mapLegend')
   await hit('mapOption:mapRequests');await hit('mapOption:mapCleared');await hit('world')
   await hit('atlasZoom:in')
   await page.locator('.k-map').focus();await page.keyboard.press('ArrowRight');await page.waitForTimeout(180)
  }
  const before=await current(),camera=await view()
  await guide()
  assert.equal((await page.locator('[data-hub=wild]').count()),1)
  assert.deepEqual(await ids(),localPool(landmarks.r4))
  assert.match(await group.innerText(),/8\s*\/\s*11 caught/)
  assert.match(await group.innerText(),/9 available now/)
  assert.equal(await group.locator('.is-caught').count(),8)
  assert.equal(await group.locator('.is-seen').count(),1)
  assert.equal(await group.locator('.is-new').count(),2)
  assert.equal(await group.locator('.k-hab-lock').count(),2)
  assert.equal(await group.locator('.k-wild:visible').count(),1)
  await check('local '+w)
  await group.locator('.k-guidebook').scrollIntoViewIfNeeded()
  await snap('kanto/habitat/route4-'+w)
  if(!mobile()){
   await el('entry:42').hover()
   assert.match(await group.locator('.k-hab-caption').innerText(),/Golbat.*3 Badges/)
   await el('entry:36').focus()
   assert.match(await group.locator('.k-hab-caption').innerText(),/Clefable.*4 Badges/)
  }
  await hit('hubMissing')
  assert.deepEqual(await ids(),[42,36,54]);assert.equal(await el('hubMissing').getAttribute('aria-pressed'),'true')
  assert.deepEqual(await current(),before)
  assert.match(await el('entry:42').getAttribute('aria-label'),/3 Badges/)
  await hit('entry:42')
  await at('dexEntry')
  assert.match(await page.locator('#trail-box').innerText(),/3 Badges/)
  if(w===390)await resize(844,390)
  await hit('pinTrail:42')
  assert.equal((await current()).trail,42)
  await back();await at('world')
  assert.deepEqual(await ids(),[42,36,54])
  assert.ok(await group.evaluate(e=>e.open))
  if(w===390){await resize(w,h);await pause()}
  const returned=await current()
  for(const k of ['place','seed','day','hour','hunt','coins','bag','expeditions','box','order','badges'])assert.deepEqual(returned[k],before[k],k+' '+w)
  if(mobile())await hit('hubMap')
  const after=await view()
  for(const k of ['all','requests','cleared','selected'])assert.equal(after[k],camera[k])
  assert.deepEqual(after.cam,camera.cam)
  await guide()
  assert.deepEqual(await ids(),[42,36,54])
  if(w===1366||w===390||w===844){
   await page.reload();await ready();await at('world')
   assert.deepEqual(await ids(),[42,36,54])
   assert.deepEqual((await current()).hunt,before.hunt)
   assert.equal((await current()).trail,42)
  }
  await hit('hubMissing');assert.equal((await ids()).length,11)
  await hit('entry:36');await at('dexEntry')
  assert.match(await page.locator('#trail-box').innerText(),/4 Badges/)
  await back();await at('world')
  console.log(w,h,'route, locked entry, track, options, return, camera and controls OK')
 }
 const completed=await current()
 for(const id of localPool(landmarks.r4))register(completed,id)
 revealExpedition(completed,prepareExpedition(completed))
 await load(completed);await guide()
 assert.match(await group.innerText(),/All caught!/)
 assert.match(await group.innerText(),/Confirmed group/)
 assert.equal(await group.locator('.k-missing').count(),0)
 assert.equal((await ids()).length,11)
 await hit('explore');await at('brief')
 console.log('A completed habitat still displays the fixed group and the expedition action.')
 const full=charmParty()
 await resize(320,568)
 await load(full)
 const index=await page.evaluate(list=>list.map(([where,count])=>{
  game.world(where)
  const root=document.querySelector('.k-world'),buttons=root.querySelectorAll('.k-resident')
  if(buttons.length!==count)return [where,count,buttons.length]
  game.hubView('hubLocation')
  const section=root.querySelector('.k-fold[data-hub=wild]')
  section.open=true
  const table=section.querySelector('.k-habitat')
  if(table.scrollWidth>table.clientWidth+1||[...buttons].some(b=>b.offsetWidth<44||b.offsetHeight<44))return [where,'layout']
  return null
 }).filter(Boolean),habitats.map(p=>[p.id,localPool(p).length]))
 assert.deepEqual(index,[])
 console.log('All 53 resident grids fit the narrow phone with every portrait present.')
},1366,768,null,true,scenario)
