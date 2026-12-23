// Same-origin update test. A real pre-Kanto build, if available, creates
// an in-progress battle. A source checkout without the Sites directory
// exercises the same reset boundary with a full older collection instead.
import {chromium} from 'playwright'
import assert from 'node:assert/strict'
import {existsSync,readFileSync} from 'node:fs'
import {resolve} from 'node:path'
import {preview,publicFiles} from '../tools/server.mjs'
import {validSave} from '../src/saves.js'

const folder=resolve('.work/kanto/candidate/dist')
if(!existsSync(resolve(folder,'index.html')))throw Error('Run npm run build:candidate before testing the hosted build.')
const source=process.argv.find(s=>s.startsWith('--legacy='))?.slice(9)
const old=publicFiles(resolve(source||'sites/legends-of-the-wild/dist'))
const oldIndex=resolve(old,'index.html')
const legacyBuild=existsSync(oldIndex)&&readFileSync(oldIndex,'utf8').includes('Legends of the Wild')
if(source)assert.ok(legacyBuild,'Supply a pre-Kanto build with --legacy')
const fixture=readFileSync('tests/fixtures/v28-sunbrook.json','utf8')
const server=await preview(folder)
const url='http://127.0.0.1:'+server.address().port+'/'
const browser=await chromium.launch({channel:process.env.BROWSER||'chrome',args:['--enable-gpu','--enable-unsafe-swiftshader']})
const page=await browser.newPage({viewport:{width:1440,height:900}})
const errors=[]
page.setDefaultTimeout(22000)
page.on('pageerror',e=>errors.push(e.message))
page.on('response',r=>{if(r.status()>=400)errors.push(r.status()+' '+r.url())})
const wait=fn=>page.waitForFunction(fn,null,{timeout:40000})
const tap=key=>page.locator('[data-act="'+key+'"]:visible').last().click()
const slots=()=>page.evaluate(()=>[1,2,3].map(i=>localStorage.getItem('pwt-story-v2-'+i)))
const kanto=()=>page.evaluate(()=>Array.from({length:10},(_,i)=>JSON.parse(localStorage.getItem('ptac-kanto-3-'+(i+1)))))
try{
 if(legacyBuild){
  await page.route(url,route=>route.fulfill({path:oldIndex,contentType:'text/html; charset=utf-8'}))
  // A v1 client needs its own art, model bundles and sounds to reach the
  // first battle. Never substitute a Kanto asset into this baseline.
  await page.route(url+'assets/**',route=>{
   const f=new URL(route.request().url()).pathname
   if(!/^\/assets\/[\w./-]+$/.test(f))return route.abort()
   return route.fulfill({path:resolve(old,f.slice(1))})
  })
  await page.goto(url+'#test')
  await wait(()=>window.game?.page==='title'&&document.querySelector('#boot.gone')).catch(async error=>{
   console.error('Legacy boot',errors,await page.locator('body').innerText({timeout:5000}).then(t=>t.slice(0,230)))
   throw error
  })
  assert.match(await page.title(),/Legends of the Wild/)
  await tap('firstGame');await tap('beginJourney');await tap('storySkip');await tap('skipLesson')
  await wait(()=>game.ready&&!game.front&&!game.acting&&!game.page&&game.player())
  await tap('menu');await tap('settings');await tap('bind:move');await page.keyboard.press('o')
  await wait(()=>game.key('move')==='O')
  await tap('back');await tap('close')
  await page.evaluate(()=>{
   Object.assign(game.settings,{music:.27,ui:.43,sound:false,reduced:true,quality:'Balanced'})
   game.options();game.save()
  })
  const battle=JSON.parse((await slots())[0])
  assert.ok(battle.b&&!battle.b.end&&battle.c.box.length>1)
  await page.unrouteAll({behavior:'wait'})
  console.log('Previous build created a suspended battle and custom control settings')
 }else{
  await page.goto(url+'robots.txt')
  await page.evaluate(file=>{
   localStorage.setItem('pwt-story-v2-1',file)
   localStorage.setItem('pwt-options',JSON.stringify({music:.27,ui:.43,sound:false,reduced:true,quality:'Balanced'}))
  },fixture)
  console.log('No installed previous build. Exercising the checked-in collection fixture.')
 }
 await page.evaluate(file=>{
  localStorage.setItem('pwt-story-v2-2',file)
  localStorage.setItem('pwt-story-v2-3','{"version":2,"c":{"truncated":true}}')
  localStorage.setItem('pwt-slot','2')
 },fixture)
 const oldSlots=await slots()
 assert.ok(oldSlots.every(Boolean))
 assert.equal(JSON.parse(oldSlots[1]).c.box.length,151)
 const settings=await page.evaluate(()=>JSON.parse(localStorage.getItem('pwt-options')))
 if(legacyBuild)await page.reload()
 else await page.goto(url+'#test')
 await wait(()=>window.game?.page==='newVersion')
 assert.match(await page.title(),/The Kanto Journey/)
 assert.deepEqual(await kanto(),Array(10).fill(null))
 assert.match(await page.locator('#modal').innerText(),/fresh|new game|start again/i)
 await tap('ackReset');await wait(()=>game.page==='title')
 assert.equal(await page.locator('[data-act^="continueSlot:"]').count(),0)
 assert.deepEqual(await slots(),oldSlots)
 await page.reload()
 await wait(()=>game.page==='title')
 assert.equal(await page.locator('[data-act="ackReset"]').count(),0)
 const opts=await page.evaluate(()=>game.settings)
 for(const k of ['sound','music','quality','ui','reduced'])assert.equal(opts[k],settings[k],k)
 if(legacyBuild)assert.equal(await page.evaluate(()=>game.key('move')),'O')
 await tap('saveMenu')
 for(const raw of oldSlots.slice(0,2)){
  await page.evaluate(()=>document.querySelector('#toast').textContent='')
  await page.locator('#restore').setInputFiles({name:'old.json',mimeType:'application/json',buffer:Buffer.from(raw)})
  await wait(()=>document.querySelector('#toast').textContent.includes('cannot be imported'))
  assert.deepEqual(await kanto(),Array(10).fill(null))
 }
 await tap('mainTitle');await tap('firstGame');await tap('storySkip')
 await page.locator('#trainerName').fill('New Journey')
 await tap('meetStarters');await tap('partnerPick:7');await tap('beginJourney')
 await wait(()=>game.page==='scene'&&game.ready)
 await tap('enterBattle');await wait(()=>document.querySelector('.oak-coach'))
 const [s,...others]=await kanto()
 assert.ok(validSave(s)&&others.every(value=>value===null))
 assert.deepEqual(s.c.caught,[7]);assert.deepEqual(s.c.box.map(m=>m.id),[7])
 assert.equal(s.c.place,'pallet')
 for(const key of ['badges','tms','done','side','techniques','keyItems'])assert.deepEqual(s.c[key],[])
 for(const k of ['tower','expeditions','wins','losses','heat'])assert.equal(s.c[k],0)
 assert.ok(!s.c.ending&&!s.c.league&&!s.c.run&&!s.c.hunt)
 assert.equal(s.b.tutorial,'duel')
 await page.reload()
 await tap('continueSlot:1');await wait(()=>document.querySelector('.oak-coach'))
 assert.equal(await page.evaluate(()=>game.c.trainer.name),'New Journey')
 assert.deepEqual(await slots(),oldSlots)
 assert.deepEqual(errors,[])
 console.log('Same-origin Kanto reset, legacy imports, untouched old slots, settings, first partner, and new saves passed.')
}finally{await browser.close();server.close()}
