const {chromium}=require('playwright')
const {pathToFileURL}=require('node:url')
const path=require('node:path')
const assert=require('node:assert/strict')
const fs=require('node:fs')
fs.mkdirSync('.work',{recursive:true})
module.exports=async function main(test,w=1500,h=920,before,touch=false){
 const browser=await chromium.launch({channel:process.env.BROWSER||'chrome',args:['--enable-gpu','--enable-unsafe-swiftshader','--disable-background-timer-throttling']})
 const page=await browser.newPage({viewport:{width:w,height:h},acceptDownloads:true,hasTouch:touch,isMobile:touch})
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
 const cmd=(s)=>page.locator('[data-act="'+s+'"]').last().click()
 const wait=(fn,arg,timeout=16000)=>page.waitForFunction(fn,arg,{timeout})
 // Legacy battle checks start at Chapter 1. Take the real menu route on
 // a fresh slot, and Continue after reload, including suspended encounters.
 const ready=async()=>{
  await wait(()=>window.game&&!game.entering&&(game.ready||game.page==='title'||game.page==='prologue'||game.page==='register')&&document.querySelector('#boot.gone'),null,30000)
  const state=await page.evaluate(()=>game.page)
  if(state==='title'||state==='prologue'||state==='register'){
   const resume=page.locator('.title-choice[data-act^="continueSlot:"]')
   if(await resume.count())await resume.click()
   else{
    if(state==='title')await cmd('firstGame')
    if(state!=='prologue')await cmd('beginJourney')
    await cmd('storySkip')
    await cmd('skipLesson')
   }
  }
  await wait(()=>window.game?.ready&&!game.entering&&document.querySelector('#boot.gone'),null,30000)
  await page.evaluate(()=>document.fonts.ready)
  await page.waitForTimeout(380)
 }
 const snap=async(n)=>{await page.waitForTimeout(280);await page.screenshot({path:'.work/'+n+'.png'})}
 const cell=async i=>{let p=await page.evaluate(i=>game.stage.point(game.b.tiles[i],.04),i);await page.mouse.click(p.x,p.y)}
 try{
  if(before)await before(page)
  await page.goto((process.env.SITE_URL||pathToFileURL(path.resolve('index.html')).href)+'#test')
  await ready()
  await test({page,cmd,wait,ready,snap,cell,assert})
  assert.deepEqual(errors,[])
 }catch(e){console.log((await page.locator('body').innerText()).slice(0,1400));await snap('failure');console.error(e);process.exitCode=1}
 finally{await browser.close()}
}

