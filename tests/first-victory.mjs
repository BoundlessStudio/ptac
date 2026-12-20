// Clean profile, ordinary controls, both Route 1 captures and reload.
import {publicJourney} from './public-journey.mjs'
await publicJourney('first-victory',async({journey,log})=>{
 const c=await journey()
 log('Opening passed',c.place,c.box.map(m=>m.id),c.day)
})
