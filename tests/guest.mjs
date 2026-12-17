// Play through the public controls in a clean context without the test hook.
import {chromium} from 'playwright'
import {mkdirSync} from 'node:fs'
import assert from 'node:assert/strict'
import {riverSteps} from '../src/lesson.js'
const url=process.argv[2]||'https://ptac.rgbknights.com/'
const browser=await chromium.launch({channel:process.env.BROWSER||'chrome',args:['--enable-gpu','--enable-unsafe-swiftshader']})
const site=await browser.newContext({viewport:{width:1536,height:947}})
const p=await site.newPage()
const errors=[]
p.on('pageerror',e=>errors.push(e.message))
p.on('response',r=>{if(r.status()>=400&&new URL(r.url()).pathname.startsWith('/assets/'))errors.push(r.url())})
const button=id=>p.locator('[data-act="'+id+'"]').last()
const tap=id=>button(id).click()
const shot=async name=>{
 await p.evaluate(()=>document.fonts.ready)
 await p.waitForTimeout(340)
 await p.screenshot({path:'preview/'+name+'.png'})
}
mkdirSync('preview',{recursive:true})
try{
 assert.deepEqual(await site.cookies(),[])
 await p.goto(url)
 await p.locator('.opening-menu').waitFor()
 await tap('firstGame');await tap('beginJourney')
 await tap('storyPause')
 for(let n=0;n<4;n++){
  assert.equal(await p.locator('.prologue-'+n).count(),1)
  await tap('storyNext')
 }
 await tap('skipLesson')
 await p.locator('.dock').waitFor()
 await tap('menu');await tap('formation');await tap('formPick:2')
 await button('formFace').waitFor()
 await tap('formFace');await button('formUndo').waitFor()
 await shot('formation')
 await tap('formUndo');await tap('formCancel')
 await p.locator('.dock').waitFor()
 await p.keyboard.press('t');await tap('scout:6')
 await shot('threats')
 await tap('back')
 await tap('menu');await tap('modes');await tap('riverLesson')
 for(const [i,[,move]] of riverSteps.entries()){
  const step=await p.locator('.lesson h3').innerText()
  assert.ok(step.includes((i+1)+'/5'),step)
  await tap('lessonAim')
  await button('confirm').waitFor()
  const text=await p.locator('#float').innerText()
  assert.ok(text.toLowerCase().includes(move.toLowerCase()),text)
  if(i<2)await shot(i?'chain-preview':'surf-preview')
  if(i===2)await p.setViewportSize({width:768,height:1024})
  await tap('confirm')
  console.log(step,move)
 }
 await p.locator('.lesson').waitFor({state:'hidden'})
 await button('lessonEnd').waitFor()
 await tap('lessonEnd')
 await button('laboratory').waitFor()
 await tap('menu');await tap('retire');await tap('leave')
 await p.locator('.dock').waitFor()
 await p.reload()
 await tap('continueSlot:1')
 await p.locator('.dock').waitFor()
 assert.ok((await p.locator('.vitals').innerText()).includes('Pikachu'))
 assert.ok((await p.locator('#hud').innerText()).includes('Sunbrook Bridge'))
 assert.deepEqual(errors,[])
 console.log('Formation, threats, all five River lesson steps and reloaded campaign passed. No test hook.')
} catch(e){
 await p.screenshot({path:'.work/review/guest-issue.png'})
 console.log((await p.locator('body').innerText()).slice(-660))
 throw e
} finally {await browser.close()}
