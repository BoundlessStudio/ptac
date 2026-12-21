const openGroup=require('./kanto-open-group.cjs')
const {chromium}=require('playwright')
const {pathToFileURL}=require('node:url')
const path=require('node:path')
const assert=require('node:assert/strict')
const fs=require('node:fs')
fs.mkdirSync('.work',{recursive:true})
module.exports=async function main(test,w=1500,h=920,before,touch=false,scenario){
 const browser=await chromium.launch({channel:process.env.BROWSER==='bundled'?undefined:process.env.BROWSER||'chrome',args:['--enable-gpu','--enable-unsafe-swiftshader','--disable-background-timer-throttling']})
 const context=await browser.newContext({viewport:{width:w,height:h},acceptDownloads:true,hasTouch:touch,isMobile:touch})
 const page=await context.newPage()
 const errors=[]
 const permitted=process.env.SITE_URL?new URL(process.env.SITE_URL).origin:null
 page.on('request',req=>{
  const u=new URL(req.url())
  if(/^https?:$/.test(u.protocol)&&u.origin!==permitted)errors.push('External request '+u.origin)
 })
 page.on('pageerror',e=>{console.error('error',e);errors.push(e)})
 page.on('console',e=>{if(e.type()==='error'){console.log(e.type(),e.text());errors.push(e.text())}else if(e.type()==='warning'&&!e.text().includes('GPU stall'))console.log('warning',e.text().slice(0,300))})
 page.setDefaultTimeout(10000)
 // The offline bundle loads models before the load event on a cold start.
 // Give navigation the same budget as boot without extending UI timeouts.
 page.setDefaultNavigationTimeout(30000)
 const press=el=>touch?el.tap():el.click()
 const cmd=async s=>{s=await openGroup(page,s,touch);return press(page.locator('[data-act="'+s+'"]:visible').last())}
 const wait=(fn,arg,timeout=16000)=>page.waitForFunction(fn,arg,{timeout})
 // Start a new slot through Oak or resume the real suspension.
 const ready=async()=>{
  await wait(()=>window.game&&!game.entering&&(game.ready||game.front)&&document.querySelector('#boot.gone'),null,30000)
  if(await page.evaluate(()=>game.page==='newVersion'))await cmd('ackReset')
  if(await page.evaluate(()=>game.front)){
   const resume=page.locator('.title-choice[data-act^="continueSlot:"]')
   if(await resume.count())await press(resume)
   else{
    if(await page.evaluate(()=>game.page==='title'))await cmd('firstGame')
    if(await page.evaluate(()=>game.page==='prologue'))await cmd('storySkip')
    if(await page.evaluate(()=>game.page==='name')){
     await page.locator('#trainerName').fill('Rin')
     await cmd('meetStarters')
    }
    await cmd('partnerPick:1')
    await cmd('beginJourney')
    await cmd('enterBattle')
    await wait(()=>game.ready&&game.player()&&!game.acting&&!game.page,null,30000)
   }
  }
  await wait(()=>window.game?.ready&&!game.entering&&document.querySelector('#boot.gone'),null,30000)
  await page.evaluate(()=>document.fonts.ready)
  await page.waitForTimeout(380)
 }
 const snap=async(n)=>{await page.waitForTimeout(280);await page.screenshot({path:'.work/'+n+'.png'})}
 const cell=async i=>{let p=await page.evaluate(i=>game.stage.point(game.b.tiles[i],.04),i);await (touch?page.touchscreen.tap(p.x,p.y):page.mouse.click(p.x,p.y))}
 try{
  if(before)await before(page)
  const {browserState}=await import('./browser-state.mjs')
  await page.addInitScript(state=>{
   if(sessionStorage.getItem('field-initialized'))return
   sessionStorage.setItem('field-initialized','1')
   if(!localStorage.getItem('ptac-kanto-3-1')&&!localStorage.getItem('pwt-story-v2-1')){
    localStorage.setItem('ptac-kanto-3-1',JSON.stringify(state))
    localStorage.setItem('ptac-kanto-3-slot','1')
   }
  },typeof scenario==='function'?await scenario():browserState(scenario))
  await page.goto((process.env.SITE_URL||pathToFileURL(path.resolve('index.html')).href)+'#test')
  await ready()
  await test({page,cmd,wait,ready,snap,cell,assert})
  assert.deepEqual(errors,[])
 }catch(e){console.log((await page.locator('body').innerText()).slice(0,1400));await snap('failure');console.error(e);process.exitCode=1}
 finally{await browser.close()}
}

