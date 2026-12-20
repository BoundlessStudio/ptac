// Restore the first blackout of a trainer who skipped all four lessons,
// spent every coin and is following Farfetch’d with no permanent balls.
import assert from 'node:assert/strict'
import {resolve} from 'node:path'
import {readFileSync} from 'node:fs'
import {execFileSync} from 'node:child_process'
import {publicJourney,flag} from './public-journey.mjs'
import {ballCount} from '../src/balls.js'
import {prepareExpedition} from '../src/campaign.js'
assert.ok(flag('menu'),'Use --menu to start with an empty save list.')
execFileSync(process.execPath,['tests/kanto-first-recovery.mjs','--write-checkpoint'])
const backup=resolve('.work/kanto/solo-first-loss.json')
const {c:before}=JSON.parse(readFileSync(backup,'utf8'))
assert.equal(before.losses,1)
assert.equal(before.expeditions,1)
assert.equal(before.coins,0)
assert.equal(before.trail,83)
assert.deepEqual(before.box.map(m=>m.id),[1])
await publicJourney('solo-return',async({page,cfg,cmd,journey,lessons,wait,shot,log,mobile,button})=>{
 assert.equal(cfg.partner,1)
 await cmd('saveMenu')
 const [file]=await Promise.all([page.waitForEvent('filechooser'),cmd('import:1')])
 await file.setFiles(backup)
 await cmd('restoreSlot')
 await wait('.k-world')
 // Opening the hub prepares the next encounter exactly once.
 prepareExpedition(before)
 assert.deepEqual(await journey(),before)
 await page.locator('#boot').waitFor({state:'hidden'})
 await shot('arrive-after-loss')
 if(mobile){
  assert.ok(await button('hubLocation').isVisible())
  await cmd('hubLocation')
 }
 const invitation=button('oakTrip')
 await invitation.waitFor()
 assert.match(await invitation.innerText(),/Catch a partner with Oak/)
 assert.ok(await invitation.evaluate(el=>{
  const b=el.getBoundingClientRect()
  return b.right<=innerWidth&&b.left>=0&&b.height>=40
 }))
 await shot('city-after-loss')
 await lessons(true)
 const c=await journey()
 assert.deepEqual(c.box.map(x=>x.id),[1,16,cfg.pick])
 assert.deepEqual(c.order,[0,1,2])
 assert.equal(ballCount(c.bag),0)
 assert.ok(!c.box.some(m=>m.nickname==='Oak’s Pidgey'))
 for(const k of ['coins','bag','expeditions','seed','trail','losses','day','hour','done'])assert.deepEqual(c[k],before[k],k)
 log('Free catch-up after a real defeat with no balls and no money.',c.box.map(x=>x.id),'Farfetch’d still pinned.')
})
