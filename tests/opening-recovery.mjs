// Use the production distribution on a temporary origin with simulated
// transport failures. Never write to a player's Chrome profile.
import {chromium} from 'playwright'
import {resolve} from 'node:path'
import assert from 'node:assert/strict'
import {preview} from '../tools/server.mjs'

const server=await preview(resolve('sites/legends-of-the-wild/dist'))
const base='http://127.0.0.1:'+server.address().port+'/'
const browser=await chromium.launch({channel:process.env.BROWSER||'chrome',args:['--enable-gpu','--enable-unsafe-swiftshader']})
try{
 const page=await browser.newPage({viewport:{width:390,height:844},hasTouch:true})
 page.setDefaultTimeout(16000)
 const wait=sel=>page.locator(sel).first().waitFor()
 const tap=cmd=>page.locator('[data-act="'+cmd+'"]').last().tap()
 const raw=()=>page.evaluate(()=>localStorage.getItem('pwt-story-v2-1'))
 const errors=[]
 page.on('pageerror',e=>errors.push(e.message))
 let tries=0
 await page.route('**/assets/models/025.bin',async r=>{
  tries++
  if(tries===1)return r.abort('connectionreset')
  return r.continue()
 })
 await page.goto(base)
 await wait('.opening-menu')
 assert.equal(tries,2)
 assert.equal(await raw(),null)
 await tap('firstGame');await tap('beginJourney')
 await tap('storySkip')
 await wait('.lesson-guide')
 await tap('lessonAim')
 await tap('confirm')
 await page.waitForFunction(()=>JSON.parse(localStorage.getItem('pwt-story-v2-1')).b.lesson===1)
 const before=await raw()
 console.log('Transient error recovered with one automatic retry. Saved step 2 of the River lesson.')
 await page.unroute('**/assets/models/025.bin')
 for(const [asset,expected] of [['models/025.bin',2],['game.js',1]]){
  const target=url=>url.pathname==='/assets/'+asset
  let failures=0
  await page.route(target,r=>{failures++;return r.abort('connectionreset')})
  await page.reload()
  await wait('#retryLoad')
  assert.equal(failures,expected)
  assert.equal(await raw(),before)
  await page.unroute(target)
  await page.locator('#retryLoad').tap()
  await wait('.opening-menu')
  assert.equal(await raw(),before)
  assert.match(await page.locator('[data-act="continueSlot:1"]').innerText(),/2\/5/)
  console.log(asset,'failure offered Reload game and preserved the previous turn.')
 }
 await tap('continueSlot:1')
 await wait('.lesson-guide')
 assert.match(await page.locator('.lesson-guide').innerText(),/Thunder Shock/)
 assert.deepEqual(errors,[])
 console.log('Continue resumed Thunder Shock after both failures.')
}finally{
 await browser.close()
 server.close()
}

