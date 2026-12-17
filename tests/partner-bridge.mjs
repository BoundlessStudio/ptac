// Exercise the actual starter party in a fresh browser. Pick the same
// campaign seed as the other catch tests so the 30% Ultra Ball throw
// succeeds. The game still rolls every catch and controls every turn.
import seeded from './seeded.cjs'
import assert from 'node:assert/strict'
import {mkdirSync} from 'node:fs'
import {resolve} from 'node:path'
import {chromium} from 'playwright'
import {preview} from '../tools/server.mjs'
const server=process.argv[2]?null:await preview(resolve('sites/legends-of-the-wild/dist'))
const url=process.argv[2]||'http://127.0.0.1:'+server.address().port+'/'
const out='.work/teamwork/'+(server?'starter':'public')
mkdirSync(out,{recursive:true})
const browser=await chromium.launch({channel:process.env.BROWSER||'chrome',args:['--enable-gpu','--enable-unsafe-swiftshader']})
const page=await browser.newPage({viewport:{width:1440,height:900},reducedMotion:'reduce'})
const errors=[]
page.on('pageerror',e=>errors.push(e.message))
page.on('response',r=>{if(r.status()>=400&&new URL(r.url()).pathname.startsWith('/assets/'))errors.push(r.url())})
const button=cmd=>page.locator('[data-act="'+cmd+'"]:visible').last()
const click=cmd=>button(cmd).click()
const shot=async key=>{
 await page.waitForTimeout(380)
 await page.screenshot({path:out+'/'+key+'.png'})
}
const text=selector=>page.locator(selector).last().innerText()
const current=async name=>{
 await page.locator('.vitals').filter({hasText:name}).first().waitFor({state:'visible',timeout:45000})
 await page.locator('.dock [data-act="skills"]:enabled').first().waitFor({state:'visible'})
}
try{
 await seeded(483)(page)
 await page.goto(url)
 await click('firstGame');await click('partnerPick:7');await click('beginJourney');await click('storySkip');await click('skipLesson')
 await current('Pikachu')
 // Step onto the path immediately behind Squirtle and catch Eevee.
 for(const key of ['ArrowLeft','ArrowDown','ArrowDown','Enter'])await page.keyboard.press(key)
 await button('move').filter({hasText:/Undo/}).waitFor({state:'visible',timeout:10000})
 await shot('step')
 await click('capture');await click('aim:Ultra Ball');await click('aimAt:7')
 assert.match(await text('#float'),/Eevee/)
 await shot('catch')
 await click('confirm')
 await current('Squirtle')
 await click('skills');await click('aim:Surf')
 await click('aimAt:5')
 const prediction=await text('#float')
 console.log('Surf',prediction.replace(/\s+/g,' '))
 assert.match(prediction,/Pikachu can use Thunderbolt/)
 await shot('surf')
 await click('confirm');await current('Pikachu')
 await click('orders')
 const setup=await text('.team-note')
 assert.match(setup,/After Surf/);assert.match(setup,/Rattata and Pidgey/)
 await shot('turn')
 await page.reload();await click('continueSlot:1')
 await current('Pikachu');await click('orders')
 assert.equal(await text('.team-note'),setup)
 await click('followMove')
 const hit=await text('#float')
 console.log('Thunderbolt',hit.replace(/\s+/g,' '))
 for(const name of ['Rattata','Pidgey'])assert.ok(hit.includes(name),name)
 await shot('bolt')
 await click('back');await click('orders')
 assert.equal(await text('.team-note'),setup)
 await click('followMove');await click('confirm')
 await page.locator('.dock [data-act="skills"]:enabled').first().waitFor({state:'visible',timeout:40000})
 await click('log')
 const report=await text('body')
 assert.match(report,/Pikachu used Thunderbolt/)
 assert.match(report,/Squirtle used Surf/)
 for(const name of ['Rattata','Pidgey'])assert.ok(report.includes(name+' lost '),name)
 await shot('result')
 assert.deepEqual(errors,[])
 console.log('Chapter 1, Squirtle lead, Surf, reload, preview, cancel, confirmed Thunderbolt against both remaining opponents after catching Eevee.',url)
}catch(e){
 console.error((await text('body')).slice(-1024));await shot('failed');throw e
}finally{await browser.close();server?.close()}

