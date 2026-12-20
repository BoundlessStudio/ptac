import {chromium} from 'playwright'
import {createHash} from 'node:crypto'
import assert from 'node:assert/strict'
import {readFileSync,mkdirSync} from 'node:fs'
import {resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
import {unzipSync} from 'fflate'
import {staticFiles,manifestBytes} from '../tools/server.mjs'

const file='release/Pokemon-Tactics-Combat-Update.zip'
const zip=readFileSync(file)
assert.equal(createHash('sha256').update(zip).digest('hex'),readFileSync(file+'.sha256','utf8').split(' ')[0])
const dir=resolve('.work','kanto','packaged'),contents=unzipSync(zip)
assert.equal(Object.keys(contents).filter(k=>k.startsWith('assets/models/')).length,151)
assert.equal(Object.keys(JSON.parse(Buffer.from(contents['assets/manifest.json']))).length,151)
assert.ok(!contents['assets/forms.webp'])
assert.deepEqual(Object.keys(contents).sort(),[...staticFiles(undefined,{offline:true}),'PLAY.txt'].sort())
for(const [name,bytes] of Object.entries(contents)){
 assert.ok((name==='assets/manifest.json'?manifestBytes():readFileSync(name)).equals(bytes),'Stale ZIP. Repackage '+name)
 assert.ok(readFileSync(resolve(dir,name)).equals(bytes),'Extraction failed '+name)
}
const shots='.work/kanto/offline/'
mkdirSync(shots,{recursive:true})
const browser=await chromium.launch({channel:process.env.BROWSER||'chrome',args:['--enable-gpu','--enable-unsafe-swiftshader']})
const page=await browser.newPage({offline:true,viewport:{width:1680,height:1050}})
const errors=[],heard=new Set()
const cmd=name=>page.locator('[data-act="'+name+'"]:visible').last().click()
const shot=async name=>{
 await page.waitForTimeout(475)
 await page.screenshot({path:shots+name+'.png'})
}
page.on('pageerror',e=>errors.push(e.message))
page.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
const root=pathToFileURL(dir+'/').href
page.on('request',req=>{
 const url=req.url()
 if(url.startsWith(root+'assets/music/'))heard.add(url.split('/').at(-1))
 if(!url.startsWith(root)&&!/^(blob:|data:)/.test(url))errors.push('Resource outside the extracted directory '+url)
})
try{
 await page.goto(pathToFileURL(resolve(dir,'index.html')).href)
 await page.locator('.opening-menu').waitFor()
 assert.equal(heard.size,0)
 await cmd('settings')
 const sliders=page.locator('.game-settings .sound-level input')
 assert.equal(await sliders.count(),4)
 await page.locator('[data-opt="ui"]').press('Home')
 assert.equal(await page.locator('[data-opt="ui"]').getAttribute('aria-valuetext'),'0%')
 await cmd('back')
 assert.equal(heard.size,0)
 const mainMusic=page.waitForRequest(req=>req.url().endsWith('/music/route209.js'))
 await cmd('titleSound')
 await mainMusic
 await cmd('listen')
 await page.waitForFunction(()=>Number(document.querySelector('[data-opt="listenSeek"]')?.value)>.25)
 assert.equal(await page.locator('.record-label h3').innerText(),'Route 209 - Daylight')
 await cmd('listen:night')
 await page.waitForFunction(()=>Number(document.querySelector('[data-opt="listenSeek"]')?.value)>1.2)
 assert.equal(await page.locator('.record-label h3').innerText(),'Route 209 - After Dark')
 await cmd('close')
 await cmd('firstGame')
 await cmd('storyPause')
 for(let n=0;n<3;n++){
  assert.equal(await page.locator('.prologue-'+n).count(),1)
  await cmd('storyNext')
 }
 await page.locator('#trainerName').fill('Mira')
 await cmd('meetStarters');await cmd('partnerPick:4');await cmd('beginJourney')
 await cmd('enterBattle');await page.locator('.oak-coach').waitFor()
 assert.match(await page.locator('#hud').innerText(),/Our first battle/i)
 await shot('pallet')
 for(const key of ['duel','catch','catch2','relay']){
  await cmd('oakSkip');await cmd('skipOakYes:'+key)
 }
 await cmd('citySkip');await page.locator('.k-world').waitFor()
 await cmd('club:enter:gear');await cmd('club:oak');await cmd('oakLessons');await cmd('riverLesson')
 await page.locator('.lesson-guide').waitFor()
 await page.evaluate(()=>document.fonts.ready)
 assert.equal(await page.evaluate(()=>navigator.onLine),false)
 assert.equal(await page.evaluate(()=>typeof window.game),'undefined')
 assert.match(await page.locator('body').innerText(),/Route 1 practice/i)
 await shot('river-lesson')
 for(let n=1;n<=5;n++){
  await page.locator('.lesson-guide').waitFor()
  assert.match(await page.locator('.lesson-name').innerText(),new RegExp(n+'/5'))
  await cmd('lessonAim')
  if(n===2)await shot('electric-current')
  await cmd('confirm')
  if(n===3){await page.waitForTimeout(725);await page.screenshot({path:shots+'ferry.png'})}
 }
 await page.getByRole('dialog',{name:'Route 1 practice complete'}).waitFor()
 await cmd('finishMode');await page.locator('.k-world').waitFor()
 await shot('viridian')
 assert.match(await page.locator('.k-location').innerText(),/Viridian City/)
 await cmd('dex');await cmd('entry:6')
 await page.locator('.variant-lock').waitFor()
 assert.equal(await page.locator('[data-opt=dexForm],[data-act=tryForm]').count(),0)
 await page.locator('.viewer canvas').waitFor()
 await page.mouse.move(820,970)
 await shot('pokedex')
 await cmd('dex');await cmd('world')
 await page.locator('.k-world').waitFor()
 await page.mouse.move(12,12)
 await shot('world-map')
 await page.reload()
 await cmd('continueSlot:1')
 await page.locator('.k-world').waitFor()
 for(const key of ['route209','route209-night'])assert.ok(heard.has(key+'.js'),key)
 assert.deepEqual(errors,[])
 console.log('Offline release passed without the test hook. Both Route 209 recordings, Oak, practice, models, map and autosave were loaded from the extracted ZIP.')
}finally{await browser.close()}

