// Optional check against an earned Firefox championship backup. The test
// can be rerun locally with the original file, which stays out of Git.
import assert from 'node:assert/strict'
import {mkdirSync,readFileSync} from 'node:fs'
import {resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
import {chromium,firefox,webkit} from 'playwright'
import {preview} from '../tools/server.mjs'
import {validSave} from '../src/saves.js'
import {auto} from '../src/ai.js'
import {settle} from '../src/campaign.js'
import {counterOption} from '../src/matchup-ui.js'

const file=resolve('.work/adventure/fern-research/stage-championship.json')
const backup=JSON.parse(readFileSync(file,'utf8'))
assert.ok(validSave(backup))
const {c,b,ctx}=backup
assert.equal(ctx.league,4)
assert.equal(c.trainer.first,1)
assert.deepEqual(c.order.map(i=>c.box[i].id),[119,70,90,18,3,130])
for(let i=0;!b.end&&i<500;i++){auto(b);b.events=[]}
assert.equal(b.end,'loss')
settle(c,b,ctx)
assert.ok(validSave(backup))
const tip=counterOption(c,b)
assert.equal(tip.id,101)
assert.equal(tip.place,'plant')
assert.equal(tip.move,'Thunder')
const dist=process.argv.includes('--distribution')
const dir='.work/kanto/fern-proof'
mkdirSync(dir,{recursive:true})
const server=await preview(dist?resolve('.work/kanto/candidate/dist'):undefined)
const online='http://127.0.0.1:'+server.address().port+'/'
const offline=pathToFileURL(resolve(dist?'.work/kanto/packaged/index.html':'index.html')).href
try{
 for(const [engine,url,width,height] of [[firefox,online,1360,816],[chromium,offline,320,568],[webkit,online,844,390]]){
  const mobile=width<900
  const browser=await engine.launch(engine===chromium?{channel:process.env.BROWSER||'chrome',args:['--enable-gpu','--enable-unsafe-swiftshader']}:undefined)
  const page=await browser.newPage({offline:url===offline,hasTouch:mobile,isMobile:mobile,viewport:{width,height},reducedMotion:'reduce'})
  const errors=[]
  page.on('pageerror',e=>errors.push(e.message))
  page.setDefaultTimeout(55000)
  const btn=k=>page.locator('[data-act="'+k+'"]:visible').last()
  const press=k=>btn(k)[mobile?'tap':'click']()
  const state=()=>page.evaluate(()=>JSON.parse(localStorage.getItem('ptac-kanto-3-1')))
  try{
   await page.goto(url)
   await press('settings')
   await page.locator('[data-opt="speed"]').selectOption('2.5')
   await press('switch:reduced')
   await press('switch:askNext')
   await press('back')
   await press('saveMenu')
   const [picker]=await Promise.all([page.waitForEvent('filechooser'),press('import:1')])
   await picker.setFiles(file)
   await press('restoreSlot')
   await press('auto')
   await btn('findCounter').waitFor({timeout:180000})
   const result=await state()
   assert.equal(result.b.end,b.end)
   assert.equal(result.b.round,b.round)
   assert.deepEqual(result.c,c)
   const assertPair=async()=>{
    const text=await page.locator('.retry-party').innerText()
    assert.match(text,/Electrode \(Power Plant\) can learn Thunder.+Gyarados.+Abyss.+Alakazam/s)
    assert.doesNotMatch(text,/Caterpie/)
    await btn('findCounter').scrollIntoViewIfNeeded()
    assert.deepEqual(await page.locator('.retry-party,.retry-actions,.dialog-body,.dialog').evaluateAll(nodes=>nodes.filter(n=>n.scrollWidth>n.clientWidth+1).map(n=>n.className)),[])
   }
   await assertPair()
   await page.screenshot({path:dir+'/retry-'+width+'.png'})
   await press('findCounter')
   await btn('pinTrail:101').waitFor()
   assert.match(await page.locator('.dialog').last().innerText(),/Electrode/)
   await press('result')
   await btn('findCounter').waitFor()
   await page.reload()
   await press('continueSlot:1')
   await btn('findCounter').waitFor()
   await assertPair()
   assert.deepEqual((await state()).c,c)
   assert.deepEqual(errors,[])
   console.log(engine.name(),width,height,'real file, sixth-round defeat, Thunder, Abyss, Electrode entry, return, reload and intact campaign passed.')
  }catch(error){
   await page.screenshot({path:dir+'/fail-'+width+'.png'}).catch(()=>{})
   throw error
  }finally{await browser.close()}
 }
}finally{server.close()}
