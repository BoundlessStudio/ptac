// Check public controls from a new profile, including restoration of a
// suspended field after a visit to the five-part advanced river practice.
import assert from 'node:assert/strict'
import {publicJourney} from './public-journey.mjs'
import {riverSteps} from '../src/lesson.js'
await publicJourney('guest',async({page,cmd,wait,text,shot,brief,read,reload,log})=>{
 await brief('viridian0')
 await cmd('formation');await cmd('formPick:2')
 await cmd('formFace');await wait('formUndo');await shot('formation')
 await cmd('formUndo');await cmd('formCancel')
 await cmd('deploy');await cmd('enterBattle')
 await wait('.dock')
 const d=await read(),foe=d.b.units.find(v=>v.side&&!v.reserve)
 await page.keyboard.press('t');await cmd('scout:'+foe.uid)
 await shot('threats');await cmd('back')
 await cmd('menu');await cmd('modes');await cmd('riverLesson')
 for(const [i,[,move]] of riverSteps.entries()){
  await wait('lessonAim')
  const step=await text('.lesson h3')
  assert.ok(step.includes((i+1)+'/5'),step)
  await cmd('lessonAim');await wait('confirm')
  const forecast=await text('#float')
  assert.ok(forecast.toLowerCase().includes(move.toLowerCase()),forecast)
  if(i<2)await shot(i?'chain-preview':'surf-preview')
  if(i===2)await page.setViewportSize({width:768,height:1024})
  await cmd('confirm')
  log(step,move)
 }
 await cmd('lessonEnd')
 await wait('laboratory')
 await cmd('menu');await cmd('retire');await cmd('leave')
 await wait('.dock')
 await reload('.dock')
 const after=await read()
 assert.equal(after.b.place,'viridian')
 assert.equal(after.b.label,d.b.label)
 assert.deepEqual(after.b.units,d.b.units)
 log('Fresh profile, Formation, threat preview, river practice and returning to a suspended campaign passed.')
})
