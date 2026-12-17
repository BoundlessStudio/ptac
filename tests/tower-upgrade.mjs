import assert from 'node:assert/strict'
import {mkdirSync,readFileSync} from 'node:fs'
import {resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
import {newCampaign} from '../src/campaign.js'
import {validSave} from '../src/saves.js'

// A separate offline profile follows the tester handoff with no game globals.
// The old player had opened their Tower in the middle of a wild battle.
async function offlineRestart(browser,raw){
 const old=JSON.parse(raw),key='pwt-story-v2-3',errors=[]
 const page=await browser.newPage({offline:true,viewport:{width:390,height:844},hasTouch:true,isMobile:true})
 page.on('pageerror',e=>errors.push(e.message))
 const button=k=>page.locator('[data-act="'+k+'"]').last()
 const tap=k=>button(k).tap()
 const read=()=>page.evaluate(k=>JSON.parse(localStorage.getItem(k)),key)
 const checkHunt=d=>{
  assert.equal(d.ctx.expedition.map,old.resume.ctx.expedition.map)
  for(const k of ['units','bag','time','captured','seed'])assert.deepEqual(d.b[k],old.resume.b[k],k)
 }
 const checkCampaign=d=>{
  assert.ok(validSave(d))
  for(const k of ['tower','box','bag','order','coins','seed'])assert.deepEqual(d.c[k],old.c[k],k)
 }
 try{
  await page.goto(pathToFileURL(resolve(process.env.TOWER_PLAYTEST_DIR||'.','index.html')).href)
  await tap('saveMenu')
  const [picker]=await Promise.all([page.waitForEvent('filechooser'),tap('import:3')])
  await picker.setFiles({name:'Tower-backup.json',mimeType:'application/json',buffer:Buffer.from(raw)})
  await tap('restoreSlot')
  await button('twRestart').waitFor()
  assert.equal(await read(),null)
  await tap('twRestart')
  await button('twPick:0').waitFor()
  const draft=await read()
  checkCampaign(draft);checkHunt(draft)
  assert.equal(draft.c.towerEntry,undefined)
  assert.deepEqual(draft.towerDraft,{picks:[],preview:false})
  await page.reload()
  await tap('continueSlot:3')
  await tap('twPick:0');await tap('twPick:1');await tap('twReview');await tap('startRound')
  await button('menu').waitFor()
  const fresh=await read()
  checkCampaign(fresh);checkHunt(fresh.resume)
  assert.equal(fresh.ctx.run.squad.length,2)
  assert.deepEqual(fresh.c.towerEntry,{id:1,cleared:0,closed:false})
  await tap('menu');await tap('retire');await tap('leave')
  await page.waitForFunction(k=>JSON.parse(localStorage.getItem(k))?.ctx?.expedition!=null,key)
  await page.reload();await tap('continueSlot:3');await button('menu').waitFor()
  const back=await read()
  checkCampaign(back);checkHunt(back)
  assert.ok(back.c.towerEntry.closed&&!back.towerDraft&&!back.towerReset&&!back.resume)
  assert.ok(await page.evaluate(()=>!window.game&&![1,2].some(i=>localStorage.getItem('pwt-story-v2-'+i))))
  assert.deepEqual(errors,[])
  console.log('Offline mobile import, restart, reload, free first entry and withdrawal returned to the exact v30 wild encounter.')
 }finally{await page.close()}
}

// Create the save via the actual v30 runtime. Load the new bundle on the
// same local origin with the old browser storage, once at camp and once
// during combat over a suspended expedition.
export async function checkTowerUpgrade({page,wait,cmd,loadVersion}){
 const snapshot=()=>page.evaluate(()=>JSON.parse(JSON.stringify(game.snapshot())))
 const slot=()=>page.evaluate(()=>localStorage.getItem('pwt-story-v2-1'))
 for(const paused of [false,true]){
  await loadVersion(true)
  const c=newCampaign(483);c.tower=7;c.coins=231
  await page.evaluate(async c=>{
   game.settings.speed=2.5;game.settings.reduced=true
   await game.load({version:2,c,home:true})
  },c)
  await wait(()=>game.page==='world')
  if(paused){
   await cmd('explore');await cmd('deploy')
   await wait(()=>game.player()&&!game.acting&&!game.page)
   await cmd('menu')
  }
  await cmd('modes');await cmd('gameMode:tower')
  await wait(()=>game.page==='run')
  assert.equal(await page.locator('.crew').count(),6)
  await cmd('startRound');await wait(()=>game.ready&&!game.acting&&game.player())
  if(!paused){
   await page.evaluate(()=>{game.b.end='win';game.b.reason='Trial complete';game.begin()})
   await cmd('advanceRound')
   await cmd('lead:2')
  }
  const prior=await snapshot()
  const untouched=await slot()
  assert.equal(JSON.parse(untouched).ctx.kind,'tower')
  assert.equal(prior.ctx.run.recoveries,2)
  assert.equal(!!prior.resume,paused)
  await loadVersion(false)
  await wait(()=>game.page==='towerReset')
  const restored=await snapshot()
  assert.ok(validSave(restored))
  assert.equal(restored.home,!paused)
  if(paused){
   assert.equal(restored.ctx.expedition.map,prior.resume.ctx.expedition.map)
   assert.deepEqual(restored.b.units,prior.resume.b.units)
   assert.deepEqual(restored.b.bag,prior.resume.b.bag)
   assert.equal(restored.b.time,prior.resume.b.time)
   assert.deepEqual(restored.b.captured,prior.resume.b.captured)
  }
  for(const k of ['tower','box','bag','order','seen','caught','coins','seed'])assert.deepEqual(restored.c[k],prior.c[k],k)
  assert.equal(restored.c.towerEntry,undefined)
  assert.match(await page.locator('#modal').innerText(),/first attempt is free/i)
  if(!paused){
   mkdirSync('preview',{recursive:true})
   for(const [width,height] of [[320,568],[390,844],[844,390],[1440,900]]){
    await page.setViewportSize({width,height})
    await page.evaluate(()=>document.fonts.ready)
    await page.waitForTimeout(120)
    const clipped=await page.locator('.tower-room').evaluate(el=>[el,...el.querySelectorAll('.foot,.dialog-body,button')].some(node=>{
     const r=node.getBoundingClientRect()
     return node.scrollWidth>node.clientWidth+2||r.x<0||r.y<0||r.right>innerWidth+1||r.bottom>innerHeight+1
    }))
    assert.ok(!clipped,'Tower restart prompt at '+width+' × '+height)
    if(width===390)await page.screenshot({path:'preview/tower-restart.png'})
   }
  }
  assert.equal(await slot(),untouched)
  await cmd('returnTitle');await wait(()=>game.page==='title')
  assert.equal(await slot(),untouched)
  if(!paused){
   // A tester can export the unconverted save and try the new rules on a
   // copy. Neither previewing the import nor accepting it touches slot 1.
   const second=()=>page.evaluate(()=>localStorage.getItem('pwt-story-v2-2'))
   assert.equal(await second(),null)
   await cmd('saveMenu')
   const [download]=await Promise.all([page.waitForEvent('download'),cmd('export:1')])
   const backup=readFileSync(await download.path())
   assert.deepEqual(JSON.parse(backup),JSON.parse(untouched))
   const [picker]=await Promise.all([page.waitForEvent('filechooser'),cmd('import:2')])
   await picker.setFiles({name:download.suggestedFilename(),mimeType:'application/json',buffer:backup})
   await cmd('restoreSlot');await wait(()=>game.page==='towerReset'&&!game.entering)
   assert.equal(await second(),null)
   assert.equal(await slot(),untouched)
   await cmd('twResume');await wait(()=>game.page==='world')
   const imported=JSON.parse(await second())
   assert.ok(validSave(imported))
   assert.ok(imported.home&&!imported.towerReset&&!imported.c.towerEntry)
   for(const k of ['box','order','bag','coins','seed','tower'])assert.deepEqual(imported.c[k],prior.c[k])
   assert.equal(await slot(),untouched)
   console.log('v30 Tower export and import kept slot 1 unchanged while retiring the run in slot 2.')
   await cmd('menu');await cmd('returnTitle');await wait(()=>game.page==='title')
   await cmd('saveMenu');await cmd('continueSlot:1')
  }else await loadVersion(false)
  await wait(()=>game.page==='towerReset'&&!game.entering)
  assert.equal(await slot(),untouched)
  if(paused){
   await cmd('twResume');await wait(()=>!game.page&&game.player())
   assert.notEqual(await slot(),untouched)
   await loadVersion(false)
   assert.equal((await snapshot()).ctx.expedition.map,prior.resume.ctx.expedition.map)
   assert.equal((await snapshot()).towerReset,undefined)
   const original=await slot()
   await offlineRestart(page.context().browser(),untouched)
   assert.equal(await slot(),original)
  }else{
   await cmd('twRestart');await wait(()=>game.page==='towerDraft')
   assert.notEqual(await slot(),untouched)
   await loadVersion(false);await wait(()=>game.page==='towerDraft')
   await cmd('twPick:0');await cmd('twPick:1');await cmd('twReview');await cmd('startRound')
   await wait(()=>game.ctx.kind==='tower'&&game.ready&&!game.acting)
   const fresh=await snapshot()
   assert.equal(fresh.ctx.run.format,2)
   assert.equal(fresh.ctx.run.n,0)
   assert.equal(fresh.ctx.run.squad.length,2)
   assert.equal(fresh.c.coins,prior.c.coins)
   assert.equal(fresh.c.tower,prior.c.tower)
   assert.equal(fresh.c.towerEntry.id,1)
   // The v30 bundle cannot read the new draft schema.
   await page.evaluate(async c=>game.load({version:2,c,home:true}),c)
  }
  console.log('v30 Tower reset preserved the campaign, money, supplies, best floor and '+(paused?'paused hunt':'free entry'))
 }
}
