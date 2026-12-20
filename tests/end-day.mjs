// A sequence of taps on a fresh phone must not accidentally skip a day.
import assert from 'node:assert/strict'
import {publicJourney} from './public-journey.mjs'
import {restPlan} from '../src/campaign.js'
await publicJourney('end-day',async({page,cmd,shot,button,journey,reload,log,text,map})=>{
 const start=await journey(),plan=restPlan(start)
 await page.locator('.k-fold[data-hub="services"] summary').tap()
 assert.match(await button('rest').innerText(),/End day/)
 for(let i=0;i<5;i++){
  await cmd('rest')
  assert.match(await text('.rest-dialog h2'),new RegExp('End day '+start.day+'[?]','i'))
  const summary=await text('.rest-summary')
  assert.ok(summary.includes('Day '+start.day+' · 13:00')&&summary.includes('Day '+plan.wakeDay+' · 07:00'),summary)
  assert.ok((await text('#rest-forecast')).includes(plan.hours+' hours'))
  await cmd('cancelRest');await map()
  assert.deepEqual(await journey(),start)
 }
 await cmd('rest');await reload('.k-world')
 assert.deepEqual(await journey(),start)
 await cmd('rest')
 await page.locator('[data-act="confirmRest"]:enabled').waitFor()
 await shot('end-day-touch');await cmd('confirmRest');await map()
 const next=await journey()
 assert.equal(next.day,plan.wakeDay);assert.equal(next.hour,7)
 await cmd('rest')
 assert.match(await text('#rest-forecast'),/24 hours/)
 await cmd('cancelRest')
 await cmd('centre');await cmd('rest:dusk')
 assert.ok((await text('.rest-summary')).includes('Day '+next.day+' · 19:00'))
 await cmd('cancelRest');await cmd('world')
 await reload('.k-world')
 assert.deepEqual(await journey(),next)
 log('Five cancellations, a suspended prompt, one confirmed morning and a cancelled evening passed.')
})
