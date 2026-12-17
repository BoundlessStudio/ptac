const {chromium}=require('playwright')
const assert=require('node:assert/strict')
const fs=require('node:fs')
const {pathToFileURL}=require('node:url')
const url=process.argv[2]||pathToFileURL(require('node:path').resolve('sites/pokemon-field-scale/dist/index.html')).href
const out='.work/scale24'
fs.mkdirSync(out,{recursive:true})
;(async()=>{
 const browser=await chromium.launch({channel:'chrome'})
 const page=await browser.newPage({viewport:{width:1440,height:900},acceptDownloads:true})
 const errors=[]
 page.on('pageerror',err=>errors.push(err.message))
 page.on('response',res=>{if(res.status()>=400)errors.push(res.status()+' '+res.url())})
 page.setDefaultTimeout(6500)
 const click=s=>page.locator(s).first().click()
 const ready=async()=>{await page.waitForFunction(()=>document.querySelectorAll('.card').length&&Array.from(document.images).every(i=>i.complete&&i.naturalWidth),null,{timeout:30000});await page.evaluate(()=>document.fonts.ready)}
 const shot=async name=>{await ready();await page.waitForTimeout(210);await page.screenshot({path:out+'/qa-'+name+'.png'})}
 try{
  await page.goto(url+'#overview');await ready()
  assert.equal(await page.locator('.card').count(),151)
  for(const [width,height] of [[1920,1080],[1440,900],[1366,768],[1280,720],[1024,768],[820,1000],[768,1024],[390,844],[320,610]]){
   await page.setViewportSize({width,height})
   await page.waitForTimeout(100)
   const bounds=await page.evaluate(()=>({w:document.documentElement.scrollWidth,last:Math.round(document.querySelector('.card:last-child').getBoundingClientRect().bottom)}))
   assert.ok(bounds.w<=width,JSON.stringify({width,bounds}))
   if(width>=768)assert.ok(bounds.last<=height,JSON.stringify({width,height,bounds}))
   if(width===1440)await shot('all')
  }
  await page.setViewportSize({width:1440,height:920})
  await click('#open')
  assert.equal(await page.locator('.inspector').count(),5)
  for(const d of ['field','side','top']){
   await click('#detail [data-angle='+d+']')
   await shot(d)
   assert.ok((await page.locator('.inspector .picture').first().boundingBox()).height>180)
   const w=await page.locator('dialog .picture img:first-child').evaluateAll(l=>l.map(i=>i.getBoundingClientRect().width))
   assert.ok(Math.max(...w)-Math.min(...w)<.1)
  }
  await page.keyboard.press('Escape')
  await click('#overview');await click('#tools [data-angle=field]');await click('[data-size=live]');await ready()
  assert.equal(await page.locator('[data-id="6"] .measure').innerText(),'0.72')
  await click('[data-size=draft]');await ready();await shot('grid')
  for(const s of ['019','Onix','025','Charizard','130','149']){
   await page.fill('#find',s);assert.equal(await page.locator('.card').count(),1)
   await click('.pin')
  }
  await page.fill('#find','');await click('#open')
  assert.equal(await page.locator('.inspector').count(),6)
  await page.locator('#scale-95').fill('113')
  assert.equal(await page.locator('dialog [data-id="95"] .measure').innerText(),'2.40')
  const download=page.waitForEvent('download')
  await click('[data-action=download]')
  const file=await download
  assert.equal(JSON.parse(fs.readFileSync(await file.path())).adjustments[0].id,95)
  await page.keyboard.press('Escape')
  await page.goto(url);await page.reload();await ready()
  assert.equal(await page.locator('[data-id="95"] .measure').innerText(),'2.40')
  await click('#changes');await click('[data-action=reset]');await page.keyboard.press('Escape')
  await page.selectOption('#order','desc')
  assert.equal(await page.locator('.card').first().getAttribute('data-id'),'95')
  await page.setViewportSize({width:390,height:844})
  await shot('phone');await click('#open');await shot('compare-phone')
  await page.keyboard.press('Escape')
  await page.fill('#find','nonsense');assert.ok(await page.isVisible('#blank'))
  await click('#reset-search');assert.equal(await page.locator('.card').count(),151)
  await page.fill('#find','fire');assert.ok(await page.locator('.card').count()>8)
  assert.deepEqual(errors,[])
  console.log('151 cards, 3 angles, 9 viewports, old and new sizes, compare, search, sort, export, reload and reset passed')
 }catch(e){console.error(e,errors.slice(0,2));await page.screenshot({path:out+'/qa-error.png'});process.exitCode=1}
 finally{await browser.close()}
})()

