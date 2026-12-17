// These cases deliberately start under the archived v30 JS bundle. Only the
// campaign setup and win are staged. Both releases use real autosave storage.
import assert from 'node:assert/strict'
import {newCampaign} from '../src/campaign.js'
import {validSave} from '../src/saves.js'

export async function checkExpeditionUpgrade({page,wait,cmd,ready,loadVersion}){
 const snapshot=()=>page.evaluate(()=>JSON.parse(JSON.stringify(game.snapshot())))
 const home=async c=>{
  await page.evaluate(async c=>{
   game.settings.speed=2.5;game.settings.reduced=true
   await game.load({version:2,c,home:true})
  },c)
  await wait(()=>game.page==='world')
 }
 const text=()=>page.locator('#modal').innerText()
 const victory=async()=>{
  await wait(()=>game.ready&&!game.acting&&!game.page)
  await page.evaluate(()=>{
   game.seq++;clearTimeout(game.autoTimer)
   game.b.end='win';game.b.reason='Guardian defeated';game.begin()
  })
  await wait(()=>game.page==='result')
  const d=await snapshot()
  assert.ok(validSave(d))
  return d
 }
 await loadVersion(true)
 const c=newCampaign(350)
 c.done=Array.from({length:16},(_,i)=>i)
 c.badges=[0,1,2,3];c.visits=c.badges.slice()
 await home(c)
 await cmd('quests');await cmd('brief:side:6');await cmd('deploy')
 const old=await victory()
 assert.ok(old.c.side.includes(6)&&old.c.caught.includes(151))
 assert.ok(old.c.box.at(-1).luminous&&old.c.box.at(-1).met.guardian)
 assert.equal(old.b.reward.guardian,'Mew')
 assert.equal(old.b.reward.text,undefined)
 await loadVersion(false)
 await wait(()=>game.page==='result')
 assert.equal(await page.locator('.prize-trial').count(),0)
 assert.doesNotMatch(await text(),/Trust earned|2\/2 victories/)
 const kept=await snapshot()
 assert.deepEqual(kept.c,old.c)
 assert.deepEqual(kept.b.reward,old.b.reward)
 const mew=old.c.box.at(-1)
 // Store Mew for this fight so the original can be compared byte for byte
 // without the legitimate party EXP or bond changes after a second win.
 await home({...kept.c,region:3,order:c.order})
 await cmd('dex');await cmd('entry:151')
 assert.match(await text(),/1\/2 victories[\s\S]*Already recruited/)
 await cmd('dex');await cmd('world');await cmd('quests');await cmd('brief:side:27')
 assert.match(await text(),/Mew has already joined/)
 await cmd('deploy')
 const second=await victory()
 assert.deepEqual(second.c.box.filter(m=>m.id===151),[mew])
 assert.equal(second.c.bag['Expert Belt'],old.c.bag['Expert Belt'])
 assert.equal(second.b.reward.guardian,undefined)
 await page.reload();await ready()
 assert.deepEqual((await snapshot()).c,second.c)
 console.log('v30 first win preserved the shiny Mew, original reward, 1/2 entry and second challenge without a duplicate.')

 // Simulate the actual v30 inconsistency. Its field still marks Weedle
 // after pinning Kakuna. Only the upgraded game should repair this.
 await loadVersion(true)
 await home({...newCampaign(0),trail:13})
 await cmd('explore');await cmd('deploy')
 await wait(()=>game.player()&&!game.acting&&!game.page)
 await cmd('menu');await cmd('dex');await cmd('entry:14');await cmd('pinTrail:14')
 const stale=await snapshot()
 assert.equal(stale.c.trail,14)
 assert.equal(stale.ctx.expedition.trail,13)
 assert.equal(stale.c.hunt,undefined)
 await loadVersion(false)
 const repaired=await snapshot()
 assert.equal(repaired.ctx.expedition.trail,14)
 assert.equal(repaired.ctx.expedition.clueTarget,13)
 assert.equal(repaired.b.units.find(v=>v.uid===repaired.b.trailUid).id,14)
 assert.deepEqual(repaired.b.units,stale.b.units)
 assert.deepEqual(repaired.c.hunt.enemy,stale.ctx.expedition.enemy)
 assert.equal(repaired.c.hunt.revealed,14)
 await cmd('auto')
 assert.match(await text(),/Keep hunting Kakuna/)
 await cmd('close')
 await page.reload();await ready()
 assert.deepEqual((await snapshot()).ctx,repaired.ctx)
 console.log('v30 stale pin repaired in place. Original search, entire wild group, safety warning and reload passed.')
}
