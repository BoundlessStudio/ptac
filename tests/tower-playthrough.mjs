// Exercise a full climb through the production UI using only real controls.
// Supply a repeatable campaign seed. Never write a slot or force a result.
// Compare the application's autosaves with a separate engine playthrough.
import assert from 'node:assert/strict'
import {mkdirSync} from 'node:fs'
import {resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
import {chromium} from 'playwright'
import seeded from './seeded.cjs'
import {validSave} from '../src/saves.js'
import {climb,demoPicks} from './tower-pilot.mjs'

const touch=process.argv.includes('--touch'),seed=touch?623:535
const dir=process.argv.find(s=>s.startsWith('--dir='))?.slice(6)||'.'
const url=process.env.SITE_URL||pathToFileURL(resolve(dir,'index.html')).href
const base=new URL('.',url).href,offline=url.startsWith('file:')
const route=[]
const reference=climb(seed,{route,check:true,keep:true,pair:demoPicks(seed)})
assert.equal(reference.cleared,12)
const errors=[],view=touch?{width:390,height:844}:{width:1440,height:900}
const dest='.work/tower/playthrough-'+seed
mkdirSync(dest,{recursive:true})
const browser=await chromium.launch({channel:process.env.BROWSER||'chrome',args:['--enable-gpu','--enable-unsafe-swiftshader','--disable-background-timer-throttling']})
const page=await browser.newPage({offline,viewport:view,hasTouch:touch,isMobile:touch})
page.setDefaultTimeout(24000)
page.on('request',r=>{if(!r.url().startsWith(base)&&!/^(blob:|data:)/.test(r.url()))errors.push(r.url())})
page.on('pageerror',e=>errors.push(e.message))
page.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
const button=s=>page.locator('[data-act="'+s+'"]').last()
const tap=async s=>touch?button(s).tap():button(s).click()
const snap=async s=>{await page.waitForTimeout(200);await page.screenshot({path:dest+'/'+s+'.png'})}
const save=async()=>{
 const data=await page.evaluate(()=>JSON.parse(localStorage.getItem('pwt-story-v2-1')))
 assert.ok(validSave(data),'Invalid production autosave')
 return data
}
const resume=async s=>{
 const prior=await save()
 await page.reload();await tap('continueSlot:1')
 await button(s).waitFor()
 const after=await save()
 delete prior.saved;delete after.saved
 assert.deepEqual(after,prior)
}
try{
 await seeded(seed)(page)
 await page.goto(url)
 await page.locator('.opening-menu').waitFor()
 assert.equal(await page.evaluate(()=>typeof window.game),'undefined')
 await tap('settings')
 await page.locator('[data-opt="speed"]').selectOption('2.5')
 await tap('switch:reduced');await tap('switch:askNext');await tap('back')
 await tap('firstGame');await tap('beginJourney');await tap('storySkip');await tap('skipLesson')
 await tap('menu');await tap('modes')
 const before=await save()
 assert.equal(before.c.seed,seed)
 await tap('gameMode:tower')
 for(let i=0;i<12;i++){
  for(const action of route[i])await tap(action)
  if(i===4||i===8)await resume('startRound')
  if(touch&&[3,6,9].includes(i))await page.setViewportSize({width:i===6?390:844,height:i===6?844:390})
  await tap('startRound')
  await page.locator('[data-act="wait"]:enabled').waitFor()
  const start=await save()
  assert.equal(start.ctx.kind,'tower')
  assert.equal(start.ctx.run.n,i)
  assert.deepEqual(start.ctx.run.squad.map(m=>m.id),reference.lineups[i])
  assert.equal(start.c.coins,before.c.coins)
  if(i%4===3)await snap('guardian-'+(i+1))
  await tap('auto')
  await page.locator('.result').waitFor({timeout:180000})
  const victory=await save()
  assert.equal(victory.b.end,'win',victory.b.reason+' on floor '+(i+1))
  assert.equal(victory.c.tower,i+1)
  assert.equal(victory.c.towerEntry.cleared,i+1)
  assert.deepEqual(victory.c.bag,before.c.bag)
  assert.deepEqual(victory.c.box,before.c.box)
  await tap('advanceRound')
  console.log(victory.b.label,'· Auto victory in',victory.b.round,victory.b.round===1?'round':'rounds')
 }
 for(const action of route[12])await tap(action)
 await tap('twPrize:0');await tap('twReviewPrize');await tap('twClaim')
 await resume('finishMode')
 const claimed=await save()
 assert.equal(claimed.c.towerEntry.closed,true)
 assert.equal(claimed.c.coins,before.c.coins)
 assert.equal(claimed.c.box.length,before.c.box.length+1)
 assert.equal(claimed.c.box.at(-1).met.tower,12)
 assert.equal(claimed.c.box.at(-1).held,'')
 assert.deepEqual(claimed.c.bag,before.c.bag)
 await snap('champion')
 await tap('finishMode')
 await page.locator('[data-act="wait"]:enabled').waitFor()
 const resumed=await save()
 assert.deepEqual(resumed.b.units,before.b.units)
 assert.equal(resumed.ctx.main,before.ctx.main)
 assert.equal(resumed.c.box.length,claimed.c.box.length)
 assert.deepEqual(errors,[])
 console.log('Production Tower UI passed ·',touch?'touch':'desktop',offline?'offline':'loopback',seed,'· earned one campaign recruit and resumed the same battle')
}catch(error){
 await snap('failure')
 console.error((await page.locator('body').innerText()).slice(-1000),errors)
 throw error
}finally{await browser.close()}
