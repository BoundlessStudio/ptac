import openGroup from './kanto-open-group.cjs'
// Exercise a full climb through the production UI using only real controls.
// Supply a repeatable campaign seed. Never write a slot or force a result.
// Compare the application's autosaves with a separate engine playthrough.
import assert from 'node:assert/strict'
import {mkdirSync,writeFileSync} from 'node:fs'
import {resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
import {chromium} from 'playwright'
import seeded from './seeded.cjs'
import {validSave} from '../src/saves.js'
import {postgame} from './kanto-fixtures.mjs'
import {save as exportState} from './kanto-path.mjs'
import {climb,demoPicks,demoStyle} from './tower-pilot.mjs'

const touch=process.argv.includes('--touch'),seed=touch?623:535
const dir=process.argv.find(s=>s.startsWith('--dir='))?.slice(6)||'.'
const url=process.env.SITE_URL||pathToFileURL(resolve(dir,'index.html')).href
const base=new URL('.',url).href,offline=url.startsWith('file:')
const route=[]
const reference=climb(seed,{route,check:true,keep:true,pair:demoPicks(seed),strategy:demoStyle(seed)})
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
const tap=async s=>{await openGroup(page,s,touch);return touch?button(s).tap():button(s).click()}
const snap=async s=>{await page.waitForTimeout(200);await page.screenshot({path:dest+'/'+s+'.png'})}
const save=async()=>{
 const data=await page.evaluate(()=>JSON.parse(localStorage.getItem('ptac-kanto-3-1')))
 assert.ok(validSave(data),'Invalid production autosave')
 return data
}
// Reuse these unaltered production saves in the cross-browser handoff test.
const record=process.argv.includes('--milestones'),backups=resolve('.work/adventure/tower-'+seed)
const captured=new Set()
const remember=async id=>{
 if(!record||captured.has(id))return
 const data=await save()
 mkdirSync(backups,{recursive:true})
 writeFileSync(resolve(backups,'stage-'+id+'.json'),JSON.stringify(data))
 captured.add(id)
}
const act=async action=>{
 await tap(action)
 if(!record)return
 if(action.startsWith('twPick:'))await remember('draft')
 if(action==='twReview')await remember('ready')
 if(action.startsWith('twSupply:'))await remember('supply')
 if(action.startsWith('twTarget:'))await remember('comparison')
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
 // A new campaign cannot enter the Tower. Import an eligible journey
 // through Save files and launch the Tower from a suspended Kanto mission.
 await tap('saveMenu')
 const data=exportState(postgame(seed))
 assert.ok(validSave(data)&&data.c.ending)
 await page.locator('#restore').setInputFiles({name:'champion.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(data))})
 await tap('restoreSlot');await page.locator('.k-world').waitFor()
 await tap('mission:viridian0');await tap('deploy');await tap('enterBattle')
 await page.locator('[data-act="wait"]:enabled').waitFor()
 await tap('menu');await tap('modes')
 const before=await save()
 assert.equal(before.c.seed,seed)
 assert.ok(before.ctx.side!=null,'Suspend the Viridian request')
 await tap('gameMode:tower')
 for(let i=0;i<12;i++){
  for(const action of route[i])await act(action)
  if(i===4||i===8)await resume('startRound')
  if(i===8)await remember('rest')
  if(touch&&[3,6,9].includes(i))await page.setViewportSize({width:i===6?390:844,height:i===6?844:390})
  await tap('startRound')
  await page.locator('[data-act="wait"]:enabled').waitFor()
  const start=await save()
  assert.equal(start.ctx.kind,'tower')
  assert.equal(start.ctx.run.n,i)
  assert.deepEqual(start.ctx.run.squad.map(m=>m.id),reference.lineups[i])
  assert.equal(start.c.coins,before.c.coins)
  if(i%4===3)await snap('guardian-'+(i+1))
  if(i===3)await remember('guardian')
  await tap('auto')
  await page.locator('.result').waitFor({timeout:180000})
  const victory=await save()
  assert.equal(victory.b.end,'win',victory.b.reason+' on floor '+(i+1))
  assert.equal(victory.c.tower,i+1)
  assert.equal(victory.c.towerEntry.cleared,i+1)
  assert.deepEqual(victory.c.bag,before.c.bag)
  assert.deepEqual(victory.c.box,before.c.box)
  if(i===3)await remember('victory')
  await tap('advanceRound')
  if(i===3)await remember('recruit')
  console.log(victory.b.label,'· Auto victory in',victory.b.round,victory.b.round===1?'round':'rounds')
 }
 for(const action of route[12])await act(action)
 await tap('twPrize:0');await remember('prize')
 await tap('twReviewPrize');await tap('twClaim')
 await resume('finishMode')
 const claimed=await save()
 await remember('paid')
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
 await remember('back')
 if(record){
  console.log('Tower backups',seed,[...captured].join(','))
  assert.equal(captured.size,11)
 }
 assert.deepEqual(resumed.b.units,before.b.units)
 assert.deepEqual(resumed.ctx,before.ctx)
 assert.ok(!resumed.resume)
 assert.equal(resumed.b.cur,before.b.cur)
 assert.equal(resumed.b.time,before.b.time)
 assert.deepEqual(resumed.c.box,claimed.c.box)
 // The recruit can join the party when space is free. It must not
 // appear in or earn experience from an already active mission.
 const prize=claimed.c.box.at(-1)
 assert.equal(resumed.c.order.at(-1),resumed.c.box.length-1)
 assert.equal(resumed.b.units.filter(u=>!u.side&&!u.npc).length,before.c.order.length)
 await tap('auto');await page.locator('.result').waitFor({timeout:180000})
 const patrol=await save()
 assert.equal(patrol.b.end,'win','The resumed patrol can be completed')
 assert.deepEqual(patrol.c.side,[...before.c.side,before.ctx.side])
 assert.deepEqual(patrol.c.box.at(-1),prize)
 assert.equal(patrol.c.box.length,claimed.c.box.length)
 await page.reload();await tap('continueSlot:1')
 await page.locator('.result').waitFor()
 const settled=await save()
 assert.deepEqual(settled.c,patrol.c)
 console.log('Viridian request finished after the climb. Save and reload awarded the patrol once and preserved the recruit.')
 assert.deepEqual(errors,[])
 console.log('Production Tower UI passed ·',touch?'touch':'desktop',offline?'offline':'loopback',seed,'· earned one campaign recruit and resumed the same battle')
}catch(error){
 await snap('failure')
 console.error((await page.locator('body').innerText()).slice(-1000),errors)
 throw error
}finally{await browser.close()}
