// Exercise skip → real catch → back to Viridian without game hooks.
// The trips use separate saves with normal controls, never test rewards.
import {publicJourney} from './public-journey.mjs'
import assert from 'node:assert/strict'
if(!process.argv.includes('--late-catches'))process.argv.push('--late-catches')
await publicJourney('return-to-oak',async({journey,cfg,history})=>{
 const c=await journey()
 assert.deepEqual(c.box.map(m=>m.id),[cfg.partner,16,cfg.pick])
 assert.equal(c.expeditions,0)
 assert.equal(c.place,'viridian')
 assert.equal(history.length,0)
 console.log('Kept both missed partners. No reroll of the wild group, no cash, full bag and no extra battle reward.')
})
