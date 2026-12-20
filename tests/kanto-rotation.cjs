// Read the map during the browser’s pre-paint resize delivery, including
// between two widths that both use the phone layout. An extra animation
// frame leaves the old tablet transform visible after a rotation.
const start=async()=>{
 const {fieldParty}=await import('./kanto-fixtures.mjs')
 const {save}=await import('./kanto-path.mjs')
 const c=fieldParty(43,[25,16,7,69,16,1],7)
 c.cityStep=5
 return save(c)
}
require('./launch.cjs')(async({page,cmd,wait,assert})=>{
 await wait(()=>game.page==='world')
 const state=await page.evaluate(()=>game.c)
 const errors=[]
 page.on('pageerror',error=>errors.push(String(error)))
 await page.evaluate(()=>{
  const measurements=window.mapMeasurements=[]
  const map=document.querySelector('.k-map'),paper=map.querySelector('.k-paper')
  new ResizeObserver(()=>{
   const box=map.getBoundingClientRect(),p=paper.getBoundingClientRect()
   const visible=getComputedStyle(map).visibility==='visible'
   if(!box.width||!box.height||!visible)return
   const scale=Math.min(box.width/1260,box.height/840)*game.mapCamera.z
   const delta=Math.max(Math.abs(p.width-1260*scale),Math.abs(p.height-840*scale))
   measurements.push({w:innerWidth,h:innerHeight,delta})
  }).observe(map)
 })
 const size=async([width,height])=>{
  const n=await page.evaluate(()=>window.mapMeasurements.length)
  await page.setViewportSize({width,height})
  await wait(([n,w,h])=>window.mapMeasurements.slice(n).some(m=>m.w===w&&m.h===h),[n,width,height])
 }
 await wait(()=>window.mapMeasurements.length>0)
 const views=[[768,1024],[390,844],[844,390],[320,568],[568,320],[390,844]]
 for(const view of views)await size(view)
 await cmd('atlasZoom:in')
 await page.locator('.k-map').focus()
 await page.keyboard.press('ArrowRight')
 const get=()=>page.evaluate(()=>({...game.mapCamera}))
 const saved=await get()
 assert.ok(!saved.auto)
 for(let i=0;i<2;i++){
  for(const view of [...views,[1366,768],[390,844]])await size(view)
  assert.deepEqual(await get(),saved)
 }
 await cmd('hubLocation')
 await page.setViewportSize({width:844,height:390})
 await wait(()=>innerWidth===844&&document.querySelector('.k-local'))
 await cmd('hubMap')
 const error=await page.evaluate(()=>{
  const map=document.querySelector('.k-map')
  if(getComputedStyle(map).visibility!=='visible')return Infinity
  const box=map.getBoundingClientRect()
  const scale=Math.min(box.width/1260,box.height/840)*game.mapCamera.z
  return Math.abs(map.querySelector('.k-paper').getBoundingClientRect().width-1260*scale)
 })
 assert.ok(error<.1,'The crop must be current the moment the map is visible')
 await size([390,844])
 assert.deepEqual(await get(),saved)
 const samples=await page.evaluate(()=>window.mapMeasurements)
 assert.ok(samples.length>=24)
 assert.deepEqual(errors,[])
 assert.deepEqual(await page.evaluate(()=>game.c),state)
 const late=samples.filter(m=>m.delta>.1)
 console.log('Rotation •',samples.length,'visible sizes,',late.length,'late frames, saved view returned exactly')
 assert.deepEqual(late,[])
},1366,768,null,true,start)
