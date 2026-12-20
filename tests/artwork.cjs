const {mkdirSync}=require('node:fs')
require('./launch.cjs')(async({page,cmd,wait,assert,snap})=>{
 const {cast,storyline}=await import('../src/story.js')
 const {places,routes,gymPlaces}=await import('../src/kanto/atlas.js')
 mkdirSync('.work/combat/regions',{recursive:true})
 await cmd('menu');await cmd('retire');await cmd('leave')
 await wait(()=>game.page==='world')
 const views=[[1440,900,'desktop'],[390,844,'phone'],[844,390,'land'],[320,625,'small'],[768,1024,'tablet']]
 const load=async(selector,src)=>{
  const img=await page.locator(selector).first().evaluate(async el=>{
   const url=el.querySelector('img.sheet-image')?.src||getComputedStyle(el).backgroundImage.split('"')[1]
   if(!url)return {}
   const im=new Image();im.src=url;await im.decode()
   return {url,width:im.width,height:im.height}
  })
  assert.ok(img.url&&new URL(img.url).pathname.endsWith(src)&&img.width>=1200&&img.height>=900,JSON.stringify(img))
 }
 for(const [width,height,key] of views){
  await page.setViewportSize({width,height})
  await page.waitForTimeout(220)
  for(const hour of [10,22]){
   const prefix=hour===10?'day':'night',image=hour===10?'atlas.webp':'atlas-night.webp'
   await page.evaluate(hour=>{game.c.hour=hour;game.world()},hour)
   await load('.k-geography',width<=860?'atlas-night.webp':'atlas.webp')
   assert.equal(await page.locator('.k-map.k-night').count(),Number(hour===22))
   assert.equal(await page.locator('.k-pin').count(),places.length)
   assert.equal(await page.locator('.k-roads path').count(),routes.length)
   assert.equal(await page.locator('.k-pin[aria-current=location]').getAttribute('data-place'),'viridian')
   await cmd('atlasZoom:fit')
   await snap('world-'+prefix+'-'+key)
   const issues=await page.evaluate(()=>{
    const failures=[]
    for(const el of document.querySelectorAll('.k-status,.k-dock,.k-location,.k-scroll,.k-section,.k-wild,.k-link,.k-lineup')){
     if(el.clientWidth&&el.scrollWidth>el.clientWidth+1)failures.push(['overflow',el.className,el.clientWidth,el.scrollWidth])
    }
    for(const el of document.querySelectorAll('.k-dock button,.k-badges button,.k-status button,.k-search,.k-map-actions button')){
     const r=el.getBoundingClientRect()
     if(!r.width)continue
     if(!el.contains(document.elementFromPoint(r.left+r.width/2,r.top+r.height/2)))failures.push(['missed control',el.dataset.act])
    }
    return failures
   })
   assert.deepEqual(issues,[],key+' '+hour+' '+JSON.stringify(issues))
   // Every first Gym is selectable with the actual map at overview scale.
   for(const id of gymPlaces){
    const pin=page.locator('.k-pin[data-place="'+id+'"]')
    const rect=await pin.boundingBox()
    const x=rect.x+rect.width/2,y=rect.y+rect.height/2
    if(key==='desktop')await page.mouse.click(x,y)
    else await page.touchscreen.tap(x,y)
    assert.equal(await page.evaluate(()=>game.mapSelected),id,key+' · '+id+' · '+hour)
   }
   await cmd('destinations')
   assert.equal(await page.locator('.k-place').count(),places.length)
   assert.deepEqual(await page.locator('.k-place').evaluateAll(items=>items.map(el=>el.dataset.act)),places.map(p=>'locate:'+p.id))
   await cmd('locate:indigo')
   assert.match(await page.locator('.k-location h2').innerText(),/Indigo Plateau/)
   await cmd('atlasZoom:here')
   assert.equal(await page.evaluate(()=>game.c.place===game.mapSelected),true)
  }
  // At maximum detail, each map pin must be individually clickable even
  // beside the search affordance or the four persistent zoom controls.
  const obscured=await page.evaluate(ids=>{
   const failures=[]
   game.mapCamera.z=30
   for(const id of ids){
    game.world(id,true)
    const el=document.querySelector('.k-pin.focus'),r=el.getBoundingClientRect(),x=r.left+r.width/2,y=r.top+r.height/2
    if(el.dataset.place!==id||!el.contains(document.elementFromPoint(x,y)))failures.push(id)
   }
   return failures
  },places.map(p=>p.id))
  assert.deepEqual(obscured,[],key+' hidden pins '+obscured.join(', '))
  await cmd('atlasZoom:fit')
  await cmd('atlasZoom:here')
 }
 await page.setViewportSize({width:1440,height:900})
 await cmd('mission:viridian0');await load('.person','cast.webp')
 await snap('brief-art')
 await cmd('deploy')
 await wait(()=>game.ready&&game.page==='scene')
 const lines=cast.map((_,i)=>[i,storyline[0].talk[0][1]])
 await page.evaluate(lines=>game.conversation(lines,'enterBattle','Pallet Town'),lines)
 const slots=new Set()
 for(const [i,[name]] of cast.entries()){
  if(i)await cmd('nextLine')
  const info=await page.locator('.person').evaluate(async el=>{
   const im=el.querySelector('.sheet-image')
   await im.decode()
   return {name:el.getAttribute('aria-label'),ratio:el.offsetWidth/el.offsetHeight,
    col:-im.offsetLeft/el.clientWidth,row:-im.offsetTop/el.clientHeight,
    width:im.offsetWidth/el.clientWidth,height:im.offsetHeight/el.clientHeight,
    image:new URL(im.src).pathname.split('/').pop(),crop:getComputedStyle(el).overflow}
  })
  assert.equal(info.name,name)
  assert.equal(info.ratio,1)
  assert.equal(info.image,'cast.webp')
  assert.match(info.crop,/hidden|clip/)
  assert.ok(Math.abs(info.width-6)<.08&&Math.abs(info.height-4)<.08,JSON.stringify(info))
  assert.ok(Math.abs(info.col-i%6)<.08&&Math.abs(info.row-Math.floor(i/6))<.08,JSON.stringify(info))
  slots.add(info.col+','+info.row)
  if(i===8){await page.waitForTimeout(450);await snap('speech-koga')}
 }
 assert.equal(slots.size,cast.length)
 console.log('Verified',slots.size,'distinct portrait slots and all Kanto map pins at five sizes in both day and night modes.')
},1440,900,null,true)
