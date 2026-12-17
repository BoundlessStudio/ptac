// The two campaign seeds exercise a catch and a missed throw followed by
// a knockout. All actions, rewards and saves use the normal game controls.
import seeded from './seeded.cjs'
import {chromium} from 'playwright'
import {mkdirSync} from 'node:fs'
import {resolve} from 'node:path'
import assert from 'node:assert/strict'
import {preview} from '../tools/server.mjs'
const miss=process.argv.includes('--miss')
const base=process.argv.slice(2).find(s=>s!=='--miss')
const server=base?null:await preview(resolve('sites/legends-of-the-wild/dist'))
const url=base||'http://127.0.0.1:'+server.address().port+'/'
const browser=await chromium.launch({channel:process.env.BROWSER||'chrome',args:['--enable-gpu','--enable-unsafe-swiftshader']})
const context=await browser.newContext({viewport:{width:1440,height:900}})
const page=await context.newPage(),errors=[]
page.on('pageerror',e=>errors.push(e.message))
page.on('response',r=>{if(r.status()>=400&&new URL(r.url()).pathname.startsWith('/assets/'))errors.push(r.url())})
const control=k=>page.locator('[data-act="'+k+'"]').last()
const press=k=>control(k).click()
const shot=async k=>{
 await page.waitForTimeout(320)
 await page.screenshot({path:'.work/growth/guest-'+(miss?'miss-':'')+k+'.png'})
}
const cost=async()=>await page.locator('.prizes').innerText()
mkdirSync('.work/growth',{recursive:true})
try{
 assert.deepEqual(await context.cookies(),[])
 await seeded(miss?3:483)(page)
 await page.goto(url)
 await press('firstGame');await press('beginJourney');await press('storySkip');await press('skipLesson')
 await press('capture');await press('aim:Ultra Ball');await press('aimAt:7')
 assert.match(await page.locator('#float').innerText(),/Eevee/)
 assert.match(await page.locator('#float').innerText(),/Will join your party/)
 await shot('catch')
 await press('confirm')
 await page.waitForFunction(()=>document.querySelector('.vitals')?.innerText.includes('Charmander'))
 await press('switch');await press('switchPick:3')
 assert.match(await page.locator('.switch-price').innerText(),/No Poké Ball is consumed/)
 await press('switchYes:3')
 // Rivals can knock out the lead before its next action. The replacement
 // prompt has its own Auto button and pauses the normal turn clock.
 const replacement=page.locator('.next-partner [data-act="auto"]')
 await replacement.or(page.locator('.dock [data-act="skills"]:enabled')).first().waitFor()
 if(miss){
  await replacement.waitFor()
  assert.match(await page.locator('.next-header').innerText(),/Pikachu fainted/i)
  await replacement.click()
  console.log('Auto selected a replacement after the switch.')
 }else await press('auto')
 await page.locator('.battle-report').waitFor({timeout:100000})
 if(miss)assert.equal(await page.locator('.new-partner').count(),0)
 else assert.match(await page.locator('.new-partner').innerText(),/Eevee/)
 assert.equal(await page.locator('.xp-row').count(),4)
 const reward=await cost()
 await shot('victory')
 if(!miss){
  await press('newName:4');await page.fill('#nickname','Brook');await press('catchName:4')
 }
 await press('newMove:0:Storm Bolt');await press('compareSlot:3')
 await shot('compare')
 await press('confirmTeach')
 assert.equal(await page.locator('.equipped').count(),1)
 await page.reload();await press('continueSlot:1')
 await page.locator('.battle-report').waitFor()
 assert.equal(await cost(),reward)
 if(miss)assert.equal(await page.locator('.new-partner').count(),0)
 else assert.match(await page.locator('.new-partner').innerText(),/Brook/)
 assert.match(await page.locator('.equipped').innerText(),/Storm Bolt/)
 await press('review');await press('nextLine');await press('world')
 await press('team')
 if(!miss){
  await press('detail:4')
  assert.match(await page.locator('.caught-at').innerText(),/Ultra Ball.+Sunbrook Bridge.+Day 1/)
  await shot('summary')
  await page.keyboard.press('Escape')
 }
 await press('detail:0');await press('profile:moves')
 assert.match(await page.locator('.profile-dialog').innerText(),/Storm Bolt/)
 assert.deepEqual(errors,[])
 if(miss)console.log('Missed Eevee, replaced fainted Pikachu, won and resumed with the same reward and Storm Bolt in Party.',url)
 else console.log('Fresh guest at '+url+' caught Eevee, recalled Charmander for Squirtle, won with Auto, named the catch, learned Storm Bolt and resumed with the same reward. Verified ball, location and learned move in Party.')
}catch(e){
 await shot('issue')
 console.error((await page.locator('body').innerText()).slice(-840),errors)
 throw e
}finally{
 await browser.close()
 if(server)server.close()
}
