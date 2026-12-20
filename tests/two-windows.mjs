// Simulate a real new journey selected from two windows of the same browser.
// A second empty slot may still be used. Don't overwrite an existing journey.
import {chromium,firefox,webkit} from 'playwright'
import assert from 'node:assert/strict'
import {preview} from '../tools/server.mjs'
import {validSave} from '../src/saves.js'
import {readFileSync} from 'node:fs'

const host=await preview(process.argv.includes('--distribution')?'.work/kanto/candidate/dist':undefined)
const site='http://127.0.0.1:'+host.address().port+'/#test'
const only=process.argv.find(o=>o.startsWith('--engine='))?.split('=')[1]
const engines=[chromium,firefox,webkit].filter(e=>!only||e.name()===only)
const key='ptac-kanto-3-1'
const get=(p,k=key)=>p.evaluate(k=>JSON.parse(localStorage.getItem(k)),k)
const button=(p,k)=>p.locator('[data-act="'+k+'"]:visible').last()
async function pick(p,name,id){
 await p.bringToFront()
 for(const b of ['firstGame','storySkip'])await button(p,b).click()
 await p.locator('#trainerName').fill(name)
 await button(p,'meetStarters').click()
 await button(p,'partnerPick:'+id).click()
 await p.waitForFunction(()=>game.pendingStart?.slot===1)
}
async function run(engine){
 const browser=await engine.launch(engine===chromium?{channel:process.env.BROWSER||'chrome',args:['--enable-gpu','--enable-unsafe-swiftshader']}:{}),errors=[]
 try{
  const ctx=await browser.newContext({viewport:engine===firefox?{width:1260,height:740}:{width:390,height:844},hasTouch:engine!==firefox,reducedMotion:'reduce',acceptDownloads:true})
  ctx.setDefaultTimeout(45000)
  const pages=[await ctx.newPage(),await ctx.newPage()]
  for(const page of pages){
   page.on('pageerror',e=>errors.push(e.message))
   page.on('response',r=>{if(r.status()>=400)errors.push(r.url()+' '+r.status())})
   await page.goto(site)
  }
  const [a,b]=pages
  await pick(a,'Rowan',1)
  await pick(b,'Maple',7)
  await a.bringToFront()
  await button(a,'beginJourney').click()
  await a.waitForFunction(()=>game.ready&&!game.entering&&game.page!=='loading')
  const first=await get(a)
  assert.ok(validSave(first))
  assert.equal(first.c.trainer.name,'Rowan')
  await b.bringToFront()
  await button(b,'beginJourney').click()
  await button(b,'continueSlot:1').waitFor()
  assert.match(await b.locator('#toast').textContent(),/save changed/)
  assert.deepEqual(await get(b),first)
  await button(b,'continueSlot:1').click()
  await b.waitForFunction(()=>game.ready&&!game.entering)
  assert.equal(await b.evaluate(()=>game.c.trainer.name),'Rowan')
  assert.ok(await b.evaluate(()=>{
   game.c.trainer.name='Willow'
   return game.save()
  }))
  await a.bringToFront()
  await a.waitForFunction(()=>game.slotConflict&&!game.autosave)
  await a.evaluate(()=>{game.save();game.saveMenu()})
  assert.equal((await get(a)).c.trainer.name,'Willow')
  const [file]=await Promise.all([a.waitForEvent('download'),button(a,'exportCurrent').click()])
  const backup=JSON.parse(readFileSync(await file.path(),'utf8'))
  assert.ok(validSave(backup))
  assert.equal(backup.c.trainer.name,'Rowan')
  await button(a,'copy:2').click()
  assert.equal((await get(b,key.slice(0,-1)+'2')).c.trainer.name,'Rowan')
  assert.equal((await get(a)).c.trainer.name,'Willow')
  assert.deepEqual(errors,[])
  await ctx.close()
  console.log(engine.name(),'· overlapping starter choices, Continue, cross-window pause, playable backup and independent copy passed')
 }finally{await browser.close()}
}
try{
 assert.ok(engines.length)
 for(const engine of engines)await run(engine)
}finally{host.close();host.closeAllConnections()}
