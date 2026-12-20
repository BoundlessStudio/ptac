// Use the production distribution on a temporary origin with simulated
// transport failures. Never write to a player's Chrome profile.
import {chromium} from 'playwright'
import {resolve} from 'node:path'
import assert from 'node:assert/strict'
import {preview} from '../tools/server.mjs'

const scripts=process.argv.includes('--scripts')
const ext=scripts?'js':'bin'
const hero='models/025.'+ext,model=url=>url.pathname==='/assets/'+hero
const server=await preview(scripts?resolve('.'):resolve(process.env.TACTICS_SITE_DIR||'.work/kanto/candidate','dist'))
const base='http://127.0.0.1:'+server.address().port+'/'
const browser=await chromium.launch({channel:process.env.BROWSER||'chrome',args:['--enable-gpu','--enable-unsafe-swiftshader']})
try{
 const page=await browser.newPage({viewport:{width:390,height:844},hasTouch:true})
 page.setDefaultTimeout(16000)
 const wait=sel=>page.locator(sel).first().waitFor()
 const tap=cmd=>page.locator('[data-act="'+cmd+'"]').last().tap()
 const raw=()=>page.evaluate(()=>localStorage.getItem('ptac-kanto-3-1'))
 const errors=[]
 page.on('pageerror',e=>errors.push(e.message))
 let tries=0
 await page.route(model,async r=>{
  tries++
  if(tries===1)return r.abort('connectionreset')
  return r.continue()
 })
 await page.goto(base)
 await wait('.opening-menu')
 assert.equal(tries,2)
 assert.equal(await raw(),null)
 await tap('firstGame');await tap('storySkip')
 await page.locator('#trainerName').fill('River')
 await tap('meetStarters');await tap('partnerPick:4');await tap('beginJourney')
 await tap('enterBattle')
 await wait('.oak-coach')
 await wait('.oak-pin')
 await page.waitForTimeout(640)
 const p=await page.locator('.oak-pin').boundingBox()
 await page.touchscreen.tap(p.x+p.width/2,p.y+p.height/2)
 await page.waitForFunction(()=>JSON.parse(localStorage.getItem('ptac-kanto-3-1'))?.b?.coach?.moved)
 const before=await raw()
 const data=JSON.parse(before)
 assert.equal(data.c.trainer.name,'River')
 assert.equal(data.b.tutorial,'duel')
 console.log('Transient error recovered with one automatic retry. Saved the first step of Oak’s lesson.')
 await page.unroute(model)
 for(const [asset,expected] of [[hero,2],['game.js',1]]){
  const target=url=>url.pathname==='/assets/'+asset
  let failures=0
  await page.route(target,r=>{failures++;return r.abort('connectionreset')})
  // Finish a second model only after the first has exhausted its retries.
  // A late success must never replace an actionable message with "75%".
  let release,delayed=false
  const pending=new Promise(r=>release=r)
  const slow=url=>url.pathname==='/assets/models/133.'+ext
  if(asset===hero)await page.route(slow,async r=>{delayed=true;await pending;return r.continue()})
  await page.reload({waitUntil:'domcontentloaded'})
  await wait('#retryLoad')
  if(asset===hero){
   assert.ok(delayed)
   const response=page.waitForResponse(r=>slow(new URL(r.url())))
   release()
   await response
   await page.waitForLoadState('load')
   await page.waitForTimeout(650)
   assert.match(await page.locator('#loadtext').innerText(),/Could not load the game/)
   assert.equal(await page.locator('#loadvalue').textContent(),'')
   await page.unroute(slow)
  }
  assert.equal(failures,expected)
  assert.equal(await raw(),before)
  await page.unroute(target)
  await page.locator('#retryLoad').tap()
  await wait('.opening-menu')
  assert.equal(await raw(),before)
  assert.ok((await page.locator('[data-act="continueSlot:1"]').innerText()).includes(data.b.label))
  console.log(asset,'failure offered Reload game and preserved the previous turn.')
 }
 await tap('continueSlot:1')
 await wait('.oak-coach')
 const after=JSON.parse(await raw())
 assert.deepEqual(after.b.coach,data.b.coach)
 assert.equal(after.b.cur,data.b.cur)
 assert.deepEqual(after.b.units.map(u=>[u.id,u.hp,u.i]),data.b.units.map(u=>[u.id,u.hp,u.i]))
 assert.deepEqual(errors,[])
 console.log('Continue resumed the player’s first move with Oak after both failures.')
}finally{
 await browser.close()
 server.close()
}

