// End a day on a clean touch device with only the public controls.
import {chromium} from 'playwright'
import assert from 'node:assert/strict'
import {mkdirSync} from 'node:fs'
import {resolve} from 'node:path'
import {preview} from '../tools/server.mjs'
const server=process.argv[2]?null:await preview(resolve('sites/legends-of-the-wild/dist'))
const url=process.argv[2]||'http://127.0.0.1:'+server.address().port+'/'
const browser=await chromium.launch({channel:process.env.BROWSER||'chrome',args:['--enable-gpu','--enable-unsafe-swiftshader']})
const phone=await browser.newContext({viewport:{width:390,height:844},hasTouch:true,isMobile:true})
const page=await phone.newPage(),errors=[]
page.on('pageerror',e=>errors.push(e.message))
const button=id=>page.locator('[data-act="'+id+'"]').last()
const tap=id=>button(id).tap()
const time=async()=> (await page.locator('.map-box .time').textContent()).trim()
mkdirSync('.work/growth',{recursive:true})
try{
 assert.deepEqual(await phone.cookies(),[])
 await page.goto(url);await tap('firstGame');await tap('beginJourney');await tap('storySkip');await tap('skipLesson')
 await tap('menu');await tap('retire');await tap('leave')
 assert.match(await time(),/Day 1 · 09:00/)
 assert.match(await button('rest').innerText(),/End day/)
 for(let i=0;i<5;i++){
  await tap('rest')
  assert.match(await page.locator('.rest-dialog h2').innerText(),/End day 1\?/)
  assert.match(await page.locator('.rest-summary').innerText(),/Day 1 · 09:00[\s\S]+Day 2 · 07:00/)
  assert.match(await page.locator('#rest-forecast').innerText(),/22 hours/)
  await tap('cancelRest')
  assert.match(await time(),/Day 1 · 09:00/)
 }
 await tap('rest')
 await page.reload();await tap('continueSlot:1')
 assert.match(await time(),/Day 1 · 09:00/)
 await tap('rest')
 await page.waitForFunction(()=>!!document.querySelector('[data-act="confirmRest"]:enabled'))
 await page.screenshot({path:'.work/growth/end-day-touch.png'})
 await tap('confirmRest')
 assert.match(await time(),/Day 2 · 07:00/)
 await tap('rest')
 assert.match(await page.locator('#rest-forecast').innerText(),/24 hours/)
 await tap('cancelRest')
 await tap('centre');await tap('rest:dusk')
 assert.match(await page.locator('.rest-summary').innerText(),/Day 2 · 19:00/)
 await tap('cancelRest');await tap('world')
 await page.reload();await tap('continueSlot:1')
 assert.match(await time(),/Day 2 · 07:00/)
 assert.deepEqual(errors,[])
 console.log('Guest touch at '+url+' passed five cancellations, pending-prompt reload, a single confirmed day, 24-hour warning, Centre cancel and saved time. No test hook.')
}catch(e){
 console.error((await page.locator('body').innerText()).slice(-800),errors)
 await page.screenshot({path:'.work/growth/end-day-touch-fail.png'})
 throw e
}finally{await browser.close();if(server)server.close()}
