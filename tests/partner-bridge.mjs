// A fresh player can discover the coordinated attack lesson on a walk to
// the Forest and perform it with no specific catches or equipped moves.
import assert from 'node:assert/strict'
import {publicJourney} from './public-journey.mjs'
await publicJourney('forest-pair',async({page,journey,cmd,shot,visit,brief,wait,reload,map,read,log})=>{
 await visit('forest')
 const own=await journey()
 await brief('forestClinic')
 await cmd('rehearse:forest');await cmd('enterBattle')
 for(const name of ['Tail Whip','Quick Attack']){
  if(name==='Quick Attack')await reload('.oak-coach')
  await cmd('skills')
  const cue=()=>page.locator('.oak-coach').getAttribute('data-cue')
  assert.equal(await cue(),'aim:'+name)
  await cmd('aim:'+name)
  const target=await cue()
  assert.match(target,/^aimAt:/)
  await cmd(target)
  await wait('confirm')
  assert.match(await page.locator('.oak-coach').innerText(),/Defense/)
  await shot(name.replace(' ','-'))
  await cmd('confirm')
  await wait(name==='Quick Attack'?'finishPractice':'skills')
 }
 const d=await read()
 assert.ok(d.b.pairHit&&d.b.end==='win')
 await cmd('finishPractice');await wait('deploy')
 await cmd('world');await map()
 assert.deepEqual(await journey(),own)
 log('Oak’s combination, live targeting, reload after Tail Whip and party preservation passed.')
})
