import assert from 'node:assert/strict'
import {pathToFileURL} from 'node:url'
import {resolve} from 'node:path'
import {mkdirSync} from 'node:fs'
import {chromium} from 'playwright'

const browser=await chromium.launch({channel:process.env.BROWSER||'chrome'})
const page=await browser.newPage({offline:true,hasTouch:true})
const errors=[]
mkdirSync('.work/tower',{recursive:true})
page.on('request',r=>{if(/^https?:/.test(r.url()))errors.push(r.url())})
page.on('pageerror',e=>errors.push(e.message))
try{
 await page.goto(pathToFileURL(resolve('feedback/Battle-Tower-Playtest.html')).href)
 await page.evaluate(()=>document.fonts.ready)
 const shots=page.locator('.shot')
 assert.equal(await shots.count(),5)
 assert.ok(await page.evaluate(()=>Array.from(document.querySelectorAll('main img')).every(e=>e.complete&&e.naturalWidth>0)))
 for(const [width,height] of [[1440,940],[1024,768],[861,640],[768,1024],[640,360],[390,844],[320,568]]){
  await page.setViewportSize({width,height})
  await page.evaluate(()=>scrollTo(0,0))
  if([390,1440].includes(width))await page.screenshot({path:'.work/tower/guide-'+width+'.png'})
  const issues=await page.evaluate(()=>[...document.querySelectorAll('body,.wrap,.cards,article,article div,h3,p,button')].filter(e=>e.scrollWidth-e.clientWidth>2).map(e=>e.className||e.nodeName))
  assert.deepEqual(issues,[],width+'px')
  await page.locator('summary').tap()
  assert.ok(await page.locator('details[open] img').evaluate(e=>e.naturalWidth>0&&e.width<=innerWidth))
  await page.locator('summary').tap()
  for(let k=0;k<5;k++){
   await shots.nth(k).tap()
   await page.locator('dialog[open]').waitFor()
   assert.ok(await page.locator('dialog img').evaluate(e=>e.naturalWidth>0&&e.width<=innerWidth&&e.height<=innerHeight))
   if(k%2)await page.keyboard.press('Escape')
   else await page.locator('dialog button').tap()
   await page.locator('dialog').waitFor({state:'hidden'})
  }
 }
 assert.deepEqual(errors,[])
 console.log('Self-contained Tower playtest guide passed at seven sizes. All six screenshots open and close offline.')
}finally{await browser.close()}
