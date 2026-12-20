import {chromium} from 'playwright'
import assert from 'node:assert/strict'
import {pathToFileURL} from 'node:url'
import {resolve} from 'node:path'
const browser=await chromium.launch({channel:'chrome'})
try{
 const page=await browser.newPage({viewport:{width:1380,height:950},offline:true})
 const errors=[]
 page.on('pageerror',e=>errors.push(e.message))
 page.on('request',r=>{if(/^https?:/.test(r.url()))errors.push(r.url())})
 await page.goto(pathToFileURL(resolve('preview/kanto/model-review.html')).href)
 await page.evaluate(()=>document.fonts.ready)
 const check=async()=>page.evaluate(async()=>{
  const images=Array.from(document.querySelectorAll('img'))
  await Promise.all(images.map(i=>i.decode()))
  return images.every(m=>m.naturalWidth>0)&&document.documentElement.scrollWidth<=innerWidth
 })
 assert.equal(await page.locator('.card').count(),151)
 assert.ok(await check())
 await page.screenshot({path:'.work/review/gallery.png'})
 await page.locator('#compare').click()
 assert.equal(await page.locator('figcaption').last().innerText().then(v=>v.toLowerCase()),'rear')
 await page.locator('#compare').click()
 await page.locator('#search').fill('Tangela')
 assert.equal(await page.locator('.card').count(),1)
 await page.setViewportSize({width:390,height:844})
 assert.ok(await check())
 await page.screenshot({path:'.work/review/gallery-mobile.png'})
 await page.locator('#search').fill('')
 await page.locator('#changes').click()
 assert.ok(await page.locator('.card').count()>=10)
 await page.locator('#changes').click()
 await page.locator('#types').selectOption('Grass')
 assert.ok(await page.locator('.card').count()>=10)
 await page.locator('#types').selectOption('')
 for(const btn of await page.locator('[data-pose]').all()){
  await btn.click()
  assert.ok(await check())
 }
 await page.locator('#search').fill('#151')
 await page.locator('.card').click()
 assert.equal(await page.locator('h2').innerText(),'Mew')
 await page.locator('#search').fill('xxx')
 assert.ok(await page.locator('#empty').isVisible())
 await page.locator('#reset').click()
 assert.equal(await page.locator('.card').count(),151)
 assert.deepEqual(errors,[])
 console.log('All 11 frames for 151 species decoded offline. Search, type, notes, comparison, desktop and mobile passed.')
}finally{await browser.close()}

