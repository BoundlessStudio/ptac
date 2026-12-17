const {mkdirSync}=require('node:fs')
require('./launch.cjs')(async({page,cmd,wait,assert,snap})=>{
 const {cast,storyline}=await import('../src/story.js')
 const {regions}=await import('../src/boards.js')
 mkdirSync('.work/combat/regions',{recursive:true})
 await cmd('menu');await cmd('retire');await cmd('leave')
 await wait(()=>game.page==='world')
 const views=[[1440,900,'desktop'],[390,844,'phone'],[844,390,'land'],[320,625,'small'],[768,1024,'tablet']]
 const load=async(selector,src)=>{
  const img=await page.locator(selector).first().evaluate(async el=>{
   const url=getComputedStyle(el).backgroundImage.split('"')[1]
   if(!url)return {}
   const im=new Image();im.src=url;await im.decode()
   return {url,width:im.width,height:im.height}
  })
  assert.ok(img.url?.endsWith(src)&&img.width>=1200&&img.height>=900,JSON.stringify(img))
 }
 for(const [width,height,key] of views){
  await page.setViewportSize({width,height})
  await page.waitForTimeout(220)
  for(const hour of [10,22]){
   const prefix=hour===10?'day':'night',image=hour===10?'atlas.webp':'atlas-night.webp'
   await page.evaluate(hour=>{game.c.hour=hour;game.world()},hour)
   await load('.atlas',image)
   await snap('world-'+prefix+'-'+key)
   assert.equal(await page.locator('.travel-nav .map-link').evaluateAll(links=>links.some(el=>el.scrollWidth>el.clientWidth+1)),false,'Nav overflow at '+key)
   if(key==='phone')assert.ok(await page.evaluate(()=>{
    const bar=document.querySelector('.map-party'),footer=document.querySelector('.world-map .foot')
    return bar.getBoundingClientRect().bottom<=footer.getBoundingClientRect().top
   }),'Party portraits fit above the phone footer')
   const pins=await page.locator('.atlas .node').evaluateAll(nodes=>nodes.map(el=>{
    const p=el.querySelector('span').getBoundingClientRect()
    const hit=document.elementFromPoint(p.x+p.width/2,p.y+p.height/2)
    return hit?.closest('.node')?.dataset.act
   }))
   assert.deepEqual(pins,regions.map((r,i)=>'region:'+i),key+' '+hour+' · '+pins.join())
   if(key==='desktop'||key==='phone')for(let i=0;i<8;i++){
    await page.locator('.atlas .node[data-act="region:'+i+'"]').click()
    if(!i)assert.equal(await page.locator('[data-act^="travel:"]').count(),0)
    await wait(()=>game.page==='region')
    await load('.district-art',image)
    const name=await page.locator('.person').first().getAttribute('aria-label')
    assert.equal(name,cast[i][0])
    if(key==='desktop')await page.locator('.district-art').screenshot({path:'.work/combat/regions/'+prefix+i+'.png'})
    await cmd('world')
   }
  }
 }
 await page.setViewportSize({width:1440,height:900})
 await cmd('brief:main:0');await load('.person','cast.webp')
 await snap('brief-art')
 await cmd('deploy')
 await wait(()=>game.ready&&!game.page)
 const lines=cast.map((_,i)=>[i,storyline[0].talk[0][1]])
 await page.evaluate(lines=>game.conversation(lines,'enterBattle','Sunbrook Bridge'),lines)
 const slots=new Set()
 for(const [i,[name]] of cast.entries()){
  if(i)await cmd('nextLine')
  const info=await page.locator('.person').evaluate(el=>{
   const style=getComputedStyle(el)
   return {name:el.getAttribute('aria-label'),slot:style.backgroundPosition,ratio:el.offsetWidth/el.offsetHeight}
  })
  assert.equal(info.name,name);assert.equal(info.ratio,1);slots.add(info.slot)
  if(i===8){await page.waitForTimeout(450);await snap('speech-tamsin')}
 }
 assert.equal(slots.size,12)
 console.log('Verified',slots.size,'distinct portrait slots and 8 selectable map pins at five sizes in both day and night modes.')
},1440,900)
