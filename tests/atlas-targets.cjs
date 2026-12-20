// A label belongs to a button. A town name over a different stop used to
// redirect taps, even though the marker underneath was still visible.
require('./launch.cjs')(async({page,cmd,wait,assert})=>{
 const {places}=await import('../src/kanto/atlas.js')
 await cmd('menu');await cmd('retire');await cmd('leave')
 await wait(()=>game.page==='world')
 const verify=async(width,height,all,detailed)=>{
  await page.setViewportSize({width,height})
  await page.waitForTimeout(170)
  if((await page.locator('.k-all').getAttribute('aria-pressed')==='true')!==detailed)await cmd('hubPlaces')
  await cmd('atlasZoom:fit')
  await page.mouse.move(0,0)
  const {failures,checks,hubs}=await page.evaluate(({ids,all})=>{
   const failures=[],checks={pins:0,names:0},backup=structuredClone(game.c)
   const cross=(a,b)=>Math.min(a.right,b.right)-Math.max(a.left,b.left)>1&&Math.min(a.bottom,b.bottom)-Math.max(a.top,b.top)>1
   function inspect(key,zoom=false){
    const root=document.querySelector('.k-map'),box=root.getBoundingClientRect()
    const marks=[],labels=[],towns=[]
    const blocked=[...root.querySelectorAll('.k-map-actions,.k-search,.k-scale,.k-map-tools')].filter(el=>el.offsetWidth).map(e=>e.getBoundingClientRect())
    const fail=(id,reason)=>{if(failures.length<10)failures.push([key,zoom?'detail':'overview',id,reason])}
    for(const el of root.querySelectorAll('.k-pin')){
     const id=el.dataset.place
     if(zoom&&id!==key)continue
     const p=el.getBoundingClientRect()
     if(!p.width){
      if(id===key||el.classList.contains('here'))fail(id,'missing')
      continue
     }
     const mark=el.querySelector('.pin-mark').getBoundingClientRect()
     function hit(rect,dx=0,dy=0){
      const x=rect.x+rect.width/2+dx,y=rect.y+rect.height/2+dy
      const owner=document.elementFromPoint(x,y)
      if(!el.contains(owner))fail(id,'tap opens '+owner?.closest('button')?.dataset.act)
     }
     // A marker must keep a clear 24 px touch target, even when the
     // neighboring town has a flag or its name extends over the coast.
     for(const dx of [-11.75,0,11.75])for(const dy of [-11.75,0,11.75])hit(p,dx,dy)
     checks.pins++
     marks.push({id,mark})
     if(el.classList.contains('caption')){
      const caption=el.querySelector('b')
      const r=caption.getBoundingClientRect()
      if(!r.width||getComputedStyle(caption).visibility!=='visible')fail(id,'invisible label')
      if(r.left<box.left||r.top<box.top||r.right>box.right||r.bottom>box.bottom)fail(id,'clipped label')
      if(blocked.some(t=>cross(t,r)))fail(id,'label under controls')
      if(labels.some(t=>cross(t.r,r)))fail(id,'overlapping names')
      hit(r);checks.names++
      labels.push({id,r})
      if(el.classList.contains('hub'))towns.push(id)
     }else if(zoom)fail(id,'missing name at destination')
    }
    for(const {id,r} of labels)for(const {id:other,mark} of marks){
     if(id!==other&&cross(r,mark))fail(id,'covers '+other)
    }
    return towns
   }
   game.world('viridian')
   const hubs=inspect('viridian')
   if(all){
    // Change only the map context in this isolated slot, so the visibility
    // check includes every combination of neighbours and nearby landmarks.
    for(const id of ids){game.world(id);inspect(id)}
    // Never persist artificial teleports. A remote station with Viridian’s
    // prepared hunt is an invalid save. Real navigation above and below
    // still writes and validates every checkpoint.
    const save=game.autosave,c=game.c
    try{
     game.autosave=false
     game.c=structuredClone(c)
     game.lastJourney=game.c
     for(const id of ids){
      game.c.place=id
      game.world(id);inspect(id)
     }
    }finally{
     game.autosave=save
     game.lastJourney=game.c=c
    }
    for(const id of ids){game.world(id,true);inspect(id,true)}
    game.c=backup
    game.world('viridian')
   }
   return {failures,checks,hubs}
  },{ids:places.map(p=>p.id),all})
  assert.deepEqual(failures,[],width+'×'+height+' '+JSON.stringify(failures))
  assert.ok(hubs.length>=5,width+' too few town names')
  if(detailed&&(width===390||width===844))assert.ok(hubs.length>=9,'Unreadable region in phone orientation')
  console.log(width+'×'+height,detailed?'all':'nearby',hubs.length+' hubs',checks)
 }
 for(const size of [[320,568,true],[375,667],[390,844,true],[430,932],[568,320],[667,375],[844,390,true],[780,1024],[1024,768,true],[1440,900,true],[1920,1080]]){
  const [w,h,all]=size
  await verify(w,h,all,false)
  await verify(w,h,all,true)
  // Loading a separate save clears per-run filters. Return to the full
  // overview before tapping destinations outside the nearby group.
  if(await page.locator('.k-all').getAttribute('aria-pressed')!=='true')await cmd('hubPlaces')
  await cmd('atlasZoom:fit')
  const [width]=size
  if(width===320||width===390||width===844){
   // A tall Seafoam helper used to reduce the map to 195px, stacking
   // Routes 1 and 2. Check the actual hit and the expanded PC directions.
   const pin=id=>page.locator('.k-pin[data-place="'+id+'"]')
   const tap=async id=>{
    await pin(id).tap()
    assert.equal(await page.evaluate(()=>game.mapSelected),id)
   }
   const selectIslands=async()=>{
    await cmd('destinations')
    await page.locator('#atlasFind').fill('seafoam')
    await page.locator('.k-place:visible').tap()
    await wait(()=>game.page==='world'&&game.mapSelected==='seafoam')
    await cmd('atlasZoom:fit')
   }
   await selectIslands()
   assert.ok(await page.evaluate(()=>game.autosave&&game.save()===true&&!game.invalidSnapshot))
   assert.match(await page.locator('.k-lock:visible').first().innerText(),/Surf.*Safari Zone/s)
   if(width===320){
    assert.ok((await page.locator('.k-map').boundingBox()).height>=245)
    await page.screenshot({path:'.work/map-locked-seafoam.png'})
   }
   await tap('r1')
   await selectIslands()
   await cmd('hubLocation')
   const helper=page.locator('.k-trip .task-helper:visible')
   assert.match(await helper.innerText(),/Surf.*PC.*No battle move slot needed/s)
   if(width===320)await page.screenshot({path:'.work/map-preview-seafoam.png'})
   await cmd('hubMap')
   assert.equal(await page.evaluate(()=>game.mapSelected),'seafoam')
   assert.ok(await page.evaluate(()=>!game.invalidSnapshot&&game.c.place==='viridian'&&game.save()===true))
   await tap('viridian')
  }
  if([320,390,568,844,1024].includes(width)){
   for(const [id,byName] of [['meadow',false],['indigo',false],['pallet',false],['pewter',true],['viridian',false]]){
    const el=page.locator('.k-pin[data-place="'+id+'"]'+(byName?' b':''))
    // A caption hidden to make room for another pin still has a
    // layout box. Zoom for a visible label before trying a name tap.
    if(byName&&!await el.isVisible()){
     await cmd('atlasZoom:here')
     const frame=page.locator('.k-map')
     await frame.focus()
     // Pewter is north of Viridian. Pan until its name is visible,
     // keeping the fingertip on an actual label and off the toolbar.
     for(let n=0;n<5&&!await el.isVisible();n++)await page.keyboard.press('ArrowUp')
    }
    assert.ok(await el.isVisible(),width+' '+id+' marker or name missing')
    const r=await el.boundingBox()
    assert.ok(r)
    assert.ok(await el.evaluate(v=>{const r=v.getBoundingClientRect();return v.closest('button').contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2))}),width+' '+id+' direct tap target')
    if(byName)assert.ok(await el.evaluate(e=>e.closest('button').classList.contains('caption')))
    await page.touchscreen.tap(r.x+r.width/2,r.y+r.height/2)
    assert.equal(await page.evaluate(()=>game.mapSelected),id,width+' actual tap selected another point')
    if(byName)await cmd('atlasZoom:fit')
   }
  }
 }
 console.log('Overview controls, every current and selected destination, map captions, touch hits and detail views passed.')
},390,844,null,true)
