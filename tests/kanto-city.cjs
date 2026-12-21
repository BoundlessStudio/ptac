// Real navigation through the shared sidebar, the split phone views
// and the same modal shortcuts while the active viewport changes.
const {mkdirSync}=require('node:fs')
mkdirSync('.work/kanto/city',{recursive:true})
const start=async()=>{
 const {fieldParty}=await import('./kanto-fixtures.mjs')
 const {save,verify}=await import('./kanto-path.mjs')
 const c=fieldParty(43,[25,16,7,69,16,1],7)
 c.cityStep=5
 Object.assign(c.box[c.order[4]],{condition:0,nickname:'Robin'})
 c.box[c.order[3]].condition=.4
 verify(c)
 return save(c)
}
require('./launch.cjs')(async({page,wait,ready,assert,snap})=>{
 const {postgame}=await import('./kanto-fixtures.mjs')
 const {save,viridian,verify,clear,visit}=await import('./kanto-path.mjs')
 const {derive,health,species}=await import('../src/roster.js')
 const {capFor}=await import('../src/kanto/progress.js')
 const {gyms}=await import('../src/kanto/leaders.js')
 const by=k=>page.locator('[data-act="'+k+'"]:visible').last()
 const fold=k=>page.locator('.k-fold[data-hub="'+k+'"]')
 const head=k=>fold(k).locator('summary')
 const split=()=>{const {width,height}=page.viewportSize();return width<=850||height>=width||height<=570&&width<=1100}
 const click=b=>b.tap()
 const go=k=>click(by(k))
 const esc=()=>page.keyboard.press('Escape')
 const at=n=>wait(n=>game.page===n,n)
 const size=async(w,h)=>{
  await page.setViewportSize({width:w,height:h})
  // Both tablet and phone use the split layout. The class alone may
  // already be set while ResizeObserver still has the old paper extent.
  await wait(([width,height,split])=>{
   const root=document.querySelector('.k-world')
   if(innerWidth!==width||innerHeight!==height||root?.classList.contains('k-split')!==split)return false
   if(root.classList.contains('k-local'))return true
   const box=root.querySelector('.k-map').getBoundingClientRect()
   const paper=root.querySelector('.k-paper').getBoundingClientRect()
   const scale=Math.min(box.width/1260,box.height/840)*game.mapCamera.z
   return Math.abs(paper.width-1260*scale)<.1&&Math.abs(paper.height-840*scale)<.1
  },[w,h,split()])
 }
 const state=()=>page.evaluate(()=>game.c)
 const put=async c=>{verify(c);await page.evaluate(d=>game.load(d),save(c));await at('world')}
 const view=()=>page.evaluate(()=>({
   ...game.mapCamera,all:game.allPlaces,to:game.mapSelected,requests:game.settings.mapRequests,
   cleared:game.settings.mapCleared,group:document.querySelector('.k-fold[open]')?.dataset.hub,
   local:document.querySelector('.k-world').classList.contains('k-local'),
   objective:document.querySelector('.k-priority,.k-first-task')?.textContent
 }))
 const same=async(expected,name)=>{
  const actual=await view()
  for(const k of ['x','y','z'])assert.ok(Math.abs(actual[k]-expected[k])<.01,name+' '+k+' '+JSON.stringify({actual,expected}))
  assert.deepEqual(actual,expected,name)
 }
 const reload=async()=>{await page.reload();await ready();await at('world')}
 const unique=async()=>{
  const c=await state()
  const dock=page.locator('.k-dock')
  assert.deepEqual(await dock.locator('button:visible').evaluateAll(list=>list.map(b=>b.dataset.act)),['partyHome','dex','bagView','journal','club:enter:gear'])
  assert.equal(await page.locator('[data-act=team]:visible,[data-act=oak]:visible').count(),0)
  assert.equal(await page.locator('.k-world [data-act=modes]').count(),0)
  assert.equal(await page.locator('.k-status [data-act=menu]:visible').count(),1)
  assert.equal(await page.locator('.k-dock [data-act=dex]:visible').count(),1)
  assert.equal(await page.locator('.k-dex').innerText(),c.caught.length+' / 151')
  assert.equal(await page.locator('.k-medals').innerText(),c.badges.length+' / 8')
  assert.match(await by('partyHome').getAttribute('aria-label'),new RegExp('Level limit '+capFor(c)+'\\b'))
  const info=await page.locator('.k-lineup .k-partner').evaluateAll(nodes=>nodes.map(el=>({
    name:el.title,bar:parseFloat(el.querySelector('i').style.getPropertyValue('--hp')),down:el.classList.contains('down'),
    image:el.querySelector('img')?.src
  })))
  assert.equal(info.length,c.order.length)
  for(const [i,slot] of c.order.entries()){
   const m=c.box[slot],max=derive(m).max,hp=health(m,max)
   assert.ok(info[i].name.startsWith((m.nickname||species[m.id].name)+' · '),info[i].name)
   assert.ok(Math.abs(info[i].bar-100*hp/max)<.001)
   assert.equal(info[i].down,hp===0)
   assert.ok(info[i].image)
   for(const [j,n] of c.order.entries())if(m.id===c.box[n].id)assert.equal(info[i].image,info[j].image)
  }
 }
 const accessible=async label=>{
  const bad=await page.evaluate(()=>{
   const issues=[]
   const q='.k-status button,.k-dock button,.k-search,.k-map-actions button,.k-map-tools button,.k-explore,.k-nav-back,.k-nav-paths,.k-side .k-priority'
   const active=[...document.querySelectorAll(q)].filter(el=>el.offsetWidth&&getComputedStyle(el).visibility!=='hidden')
   for(const el of active){
    const r=el.getBoundingClientRect(),key=el.dataset.act
    if(!el.title&&!el.getAttribute('aria-label')&&!el.innerText.trim())issues.push([key,'no label'])
    if(r.width<40||r.height<40)issues.push([key,'target',r.width,r.height])
    if(r.left<-.5||r.top<-.5||r.right>innerWidth+.5||r.bottom>innerHeight+.5)issues.push([key,'edge',r.x,r.y,r.width,r.height])
    const button=document.elementFromPoint(r.x+r.width/2,r.y+r.height/2)
    if(!el.contains(button))issues.push([key,'covered',button?.closest('button')?.dataset.act])
   }
   return issues
  })
  assert.deepEqual(bad,[],label+' '+JSON.stringify(bad))
 }
 const base=await state()
 await unique()
 for(const [w,h] of [[1366,768],[1024,768],[1024,1366],[768,1024],[390,844],[844,390],[320,568],[568,320]]){
  await size(w,h)
  const ready=await view()
  assert.equal(ready.local,false)
  assert.equal(await page.locator('.k-explore:visible').count(),Number(split()))
  assert.equal(await page.locator('.k-fold summary:visible').count(),split()?0:4)
  const box=await page.locator('.k-map').boundingBox()
  assert.ok(box.width>=w*(split()?.99:.65))
  assert.ok(box.height>=h*(split()?.50:.7))
  if(w===390)assert.ok(box.height>500)
  await accessible('map '+w)
  await unique()
  const atStart=await page.locator('.k-pin:visible').count()
  await go('hubPlaces')
  assert.ok(await page.locator('.k-pin:visible').count()>atStart)
  assert.equal(await by('hubPlaces').getAttribute('aria-pressed'),'true')
  await go('hubPlaces')
  await snap('kanto/city/map-'+w)
  if(split()){
   await go('hubLocation')
   assert.ok((await view()).local)
   assert.equal(await page.locator('.k-map:visible').count(),0)
   assert.equal(await page.locator('.k-fold summary:visible').count(),4)
   await accessible('city '+w)
   await snap('kanto/city/city-'+w)
   await go('hubPaths')
   await wait(()=>document.querySelector('.k-fold[open]')?.dataset.hub==='paths')
   assert.ok(await fold('paths').locator('button:visible').count())
   await go('hubMap');await same(ready,'map without travel '+w)
  }else{
   assert.equal(await page.locator('.k-scene:visible').count(),1)
   assert.equal(await page.locator('.k-location h2').innerText(),'Viridian City')
   assert.ok(await page.locator('.k-location span[title]').count())
  }
 }
 assert.deepEqual(await state(),base)
 await size(390,844)
 await go('hubPlaces');await go('mapLegend')
 await go('mapOption:mapCleared');await go('mapOption:mapRequests')
 await go('world')
 await go('atlasZoom:in')
 await page.locator('.k-map').focus()
 await page.keyboard.press('ArrowRight')
 await page.waitForTimeout(110)
 const camera=await view()
 assert.equal(camera.all,true);assert.equal(camera.cleared,false);assert.equal(camera.requests,false)
 await go('hubLocation')
 await click(head('services'))
 const nested=await view()
 assert.equal(nested.group,'services')
 await go('team:box');await at('team')
 await page.setViewportSize({width:844,height:390})
 await esc();await at('world')
 assert.equal((await view()).group,'services')
 assert.ok((await view()).local)
 assert.ok(await by('shop').isVisible())
 await size(390,844)
 await same(nested,'rotate during PC')
 await reload();await same(nested,'restore the open services menu')
 await go('partyHome');await at('team');await esc();await at('world')
 await same(nested,'preserve open services after Party')
 await size(1366,768)
 assert.ok(!(await view()).local)
 assert.equal((await view()).group,'services')
 await size(390,844)
 assert.equal((await view()).group,'services')
 await esc()
 assert.ok(await head('services').evaluate(el=>el===document.activeElement))
 await esc()
 assert.ok(await by('hubLocation').evaluate(el=>el===document.activeElement))
 await same(camera,'return with panning and filters after rotation')
 await go('destinations')
 await page.locator('#atlasFind').fill('indigo')
 await go('locate:indigo')
 assert.equal(await by('go:indigo').count(),0)
 assert.ok(await page.locator('.k-lock').isVisible())
 assert.equal(await by('hubLocation').innerText(),'Preview area')
 const remote=await view()
 await go('hubLocation');await size(844,390)
 assert.equal((await view()).to,'indigo')
 assert.equal((await state()).place,'viridian')
 await size(390,844);await go('hubMap')
 await same(remote,'remote preview')
 await reload();await same(remote,'restore distant selection')
 await go('menu');await go('modes');await at('modes');await esc();await at('menu')
 await esc();await at('world');await same(remote,'return from Game modes')
 await click(page.locator('.k-return'));await at('world')
 assert.equal((await state()).place,'viridian')
 assert.deepEqual(await state(),base)
 await go('menu')
 assert.equal(await by('oak').count(),0)
 const nav=await page.locator('.nav-grid .nav-btn:visible').evaluateAll(row=>row.map(el=>el.dataset.act))
 if(await page.locator('.nav-btn .k-unread').count())assert.equal(nav[1],'club:enter:gear')
 await go('modes');await at('modes');await esc();await at('menu')
 await go('world');await at('world')
 await go('club:enter:gear');await at('club-gear');await go('club:oak');await at('oak')
 await esc();await at('world')
 await go('journal');await at('journal');await esc();await at('world')
 const single=viridian(25,19)
 single.cityStep=5
 await put(single);await unique()
 assert.equal(await page.locator('.k-partner').count(),1)
 assert.equal(await by('hubLocation').innerText(),'Explore city')
 await go('hubLocation');assert.ok(await by('oakTrip').isVisible());await go('hubMap')
 const mid=structuredClone(base)
 for(const i of [3,0,2])for(const job of ['coach','gym'])clear(mid,job+i)
 visit(mid,'viridian')
 const end=postgame()
 for(const c of [mid,end]){
  await put(c);await unique()
  await go('trainer');await at('trainer')
  assert.equal(await page.locator('.badge-order').count(),c.badges.length)
  for(const [rank,i] of c.badges.entries()){
   assert.equal(await by('viewBadge:'+i).locator('.badge-order').innerText(),String(rank+1))
   await go('viewBadge:'+i)
   assert.match(await page.locator('.badge-details').innerText(),new RegExp(gyms[i].name))
   assert.ok((await page.locator('.badge-details').innerText()).includes('#'+(rank+1)))
  }
  await esc();await at('world')
 }
 visit(end,'r1')
 await put(end);await unique()
 assert.equal(await by('hubLocation').innerText(),'Explore route')
 await go('hubLocation')
 await click(head('wild'))
 assert.ok(await by('explore').isVisible())
 await go('explore');await at('brief')
 await page.setViewportSize({width:844,height:390});await esc();await at('world')
 assert.ok((await view()).local)
 assert.equal((await view()).group,'wild')
 await go('hubMap')
 console.log('City and map · 8 screen sizes, saved camera, gates, desktop and mobile return flows, keyboard, contacts, Badge order, mixed party health and Route 1 passed')
},1366,768,null,true,start)
